// Third batch of original events (0.23.0): everyday life at every age. Each one
// reads the live state, binds to real people where it can, is gated by year where
// technology matters, and respects the content & maturity switches.
import type { EventDef, EvCtx } from '../engine/events.js';
import type { Person, RelKind, StatKey, ExtKey } from '../engine/types.js';
import type { Rng } from '../engine/rng.js';
import { stat, ext, feel, price, pay, money, relate, heShe, hisHer, cap, counter } from '../engine/core.js';
import { makeNPC } from '../engine/people.js';
import { track } from './careers.js';
import { substancesOn, affairsOn, hardOn } from '../engine/content.js';

type Fx = Partial<Record<StatKey | ExtKey, number>>;
function fx(c: EvCtx, e: Fx): void {
  for (const [k, v] of Object.entries(e)) {
    if (k === 'happiness' || k === 'health' || k === 'smarts' || k === 'looks') stat(c.p, k, v!);
    else ext(c.p, k as ExtKey, v!);
  }
}
const $ = (c: EvCtx, usd: number) => price(c.s, c.p.country, usd);
const M = (c: EvCtx, cents: number) => money(c.s, cents);
function spend(c: EvCtx, usd: number, cat: string, d: string): number { const a = $(c, usd); pay(c.s, c.p, -a, cat, d); return a; }
function earn(c: EvCtx, usd: number, cat: string, d: string): number { const a = $(c, usd); pay(c.s, c.p, a, cat, d); return a; }
const afford = (usd: number) => (c: EvCtx) => (c.p.cash >= $(c, usd) ? undefined : `You need ${M(c, $(c, usd))}.`);
function rel(c: EvCtx, kinds: RelKind[], f?: (o: Person) => boolean): Person | undefined {
  const opts = Object.entries(c.p.rels).filter(([, r]) => kinds.includes(r.kind)).map(([id]) => c.s.people[id]).filter((o): o is Person => !!o && o.alive && (!f || f(o)));
  return opts.length ? c.rng.pick(opts) : undefined;
}
const O = (c: EvCtx) => c.o!;
const like = (c: EvCtx, d: number, mem?: string, w = 0) => { if (c.o) feel(c.s, c.o, c.p, d, 0, 0, mem ? { t: mem, w } : undefined); };
const fresh = (c: EvCtx, min: number, max: number, kind: RelKind, back: RelKind = kind, aff = 50): Person => {
  const o = makeNPC(c.s, { minAge: min, maxAge: max, country: c.p.country, city: c.p.city });
  relate(c.s, c.p, o, kind, back, aff, aff);
  return o;
};
const employed = (c: EvCtx) => !!c.p.job;
const inFamily = (...fams: string[]) => (c: EvCtx) => !!c.p.job && fams.includes(track(c.p.job.trackId).family);
const trackLike = (re: RegExp) => (c: EvCtx) => !!c.p.job && re.test(track(c.p.job.trackId).name);
const perf = (c: EvCtx, d: number) => { if (c.p.job) c.p.job.perf = Math.max(0, Math.min(100, c.p.job.perf + d)); };
const school = (c: EvCtx) => c.p.edu.current?.kind === 'primary' || c.p.edu.current?.kind === 'secondary';
const uni = (c: EvCtx) => c.p.edu.current?.kind === 'university' || c.p.edu.current?.kind === 'community' || c.p.edu.current?.kind === 'grad';
const schoolPerf = (c: EvCtx, d: number) => { if (c.p.edu.current) c.p.edu.current.perf = Math.max(0, Math.min(100, c.p.edu.current.perf + d)); };
const parentsFeel = (c: EvCtx, d: number, mem?: string, w = 0) => { for (const id of c.p.parents) { const par = c.s.people[id]; if (par?.alive) feel(c.s, par, c.p, d, 0, 0, mem ? { t: mem, w } : undefined); } };
const since = (y: number) => (c: EvCtx) => c.s.year >= y;
const owns = (c: EvCtx) => c.p.home.kind === 'owned';
const rents = (c: EvCtx) => c.p.home.kind === 'rent';
const atHome = (c: EvCtx) => c.p.home.kind === 'parents';
const partnered = (c: EvCtx) => !!(c.p.spouseId || c.p.partnerId);
const partner = (c: EvCtx) => rel(c, ['spouse', 'partner', 'fiance']);
const kidsUnder = (age: number) => (c: EvCtx) => c.p.children.some((id) => { const k = c.s.people[id]; return !!k?.alive && c.s.year - k.birthYear < age; });
const kidUnder = (c: EvCtx, age: number, min = 0) => { const ks = c.p.children.map((id) => c.s.people[id]).filter((k): k is Person => !!k && k.alive && c.s.year - k.birthYear < age && c.s.year - k.birthYear >= min); return ks.length ? c.rng.pick(ks) : undefined; };
const ill = (c: EvCtx, id: string, severity: number) => { if (!c.p.conditions.some((x) => x.id === id)) c.p.conditions.push({ id, since: c.s.year, severity, diagnosed: true }); };
const phoneEra = since(2008);
const webEra = since(1997);
const socialEra = since(2006);
const appEra = since(2012);
const mob = (c: EvCtx) => (c.s.year >= 2008 ? 'phone' : c.s.year >= 1997 ? 'mobile' : 'landline');

const RAW: EventDef[] = [
  // ================================================================ early childhood (0–6)
  { id: 'e3_first_steps', title: 'First Steps', cat: 'childhood', min: 1, max: 1, once: true, weight: 5,
    text: () => 'You are holding on to the edge of the coffee table. Everyone has gone very quiet.',
    choices: [
      { label: 'Let go and walk', run: (c) => { if (c.rng.chance(0.6)) { parentsFeel(c, 6, 'saw me take my first steps', 5); fx(c, { confidence: 3 }); return 'I let go and took four wobbly steps before sitting down hard. Everyone cheered.'; } fx(c, { happiness: -1 }); return 'I let go, took one step and sat straight down on my nappy. Next time.'; } },
      { label: 'Crawl instead — it’s faster', run: (c) => { fx(c, { happiness: 2 }); return 'Why walk when crawling works perfectly well? I shot across the room on my knees.'; } },
    ] },
  { id: 'e3_crayon_wall', title: 'A Masterpiece', cat: 'childhood', min: 2, max: 5, cooldown: 4, weight: 3,
    text: () => 'You have found the crayons — and a big, clean, white wall in the hallway.',
    choices: [
      { label: 'Draw the whole family on it', run: (c) => { parentsFeel(c, c.rng.chance(0.5) ? 2 : -3); fx(c, { happiness: 4 }); return c.rng.chance(0.5) ? 'I drew everyone on the hallway wall. My parents were furious, then took a photo of it before painting over it.' : 'I drew everyone on the wall. My parents scrubbed it for an hour and I lost the crayons for a week.'; } },
      { label: 'Ask for paper', run: (c) => { parentsFeel(c, 3); fx(c, { discipline: 2 }); return 'I asked for paper instead. My drawing went on the fridge.'; } },
    ] },
  { id: 'e3_bath_flood', title: 'Bath Time', cat: 'childhood', min: 2, max: 6, cooldown: 4, weight: 2,
    text: () => 'Bath time. The water is already quite high, and you have a cup.',
    choices: [
      { label: 'Make a wave machine', run: (c) => { parentsFeel(c, -3); fx(c, { happiness: 4 }); return 'I made waves until half the bath was on the floor. Worth it.'; } },
      { label: 'Wash your own hair', run: (c) => { parentsFeel(c, 3); fx(c, { confidence: 2 }); return 'I washed my own hair, mostly. Soap in the eyes, but I did it myself.'; } },
    ] },
  { id: 'e3_nursery_bite', title: 'Nursery Trouble', cat: 'childhood', min: 2, max: 4, once: true, weight: 2,
    text: () => 'Another child at nursery has taken the red tricycle. The red one is the best one.',
    choices: [
      { label: 'Wait your turn', run: (c) => { fx(c, { discipline: 3 }); return 'I waited my turn for the red tricycle. It took forever, and the teacher gave me a sticker.'; } },
      { label: 'Take it back', run: (c) => { fx(c, { confidence: 2, karma: -2 }); parentsFeel(c, -2); return 'I took the tricycle back. There were tears, and my parents got a note.'; } },
      { label: 'Find something better', run: (c) => { fx(c, { smarts: 2 }); return 'I found the dressing-up box instead and spent the morning as a firefighter.'; } },
    ] },
  { id: 'e3_lost_toy', title: 'Lost Teddy', cat: 'childhood', min: 2, max: 6, once: true, weight: 3,
    text: () => 'Your favourite cuddly toy is missing. Bedtime is in ten minutes.',
    choices: [
      { label: 'Search everywhere', run: (c) => { if (c.rng.chance(0.7)) { fx(c, { happiness: 3 }); return 'Found him in the washing basket. Crisis over.'; } fx(c, { happiness: -5 }); return 'He was never found. I still think about him sometimes.'; } },
      { label: 'Cry until a parent helps', run: (c) => { parentsFeel(c, -1); fx(c, { happiness: 2 }); return 'Mum and Dad turned the house upside down and found him under the car seat.'; } },
    ] },
  { id: 'e3_vegetables', title: 'The Broccoli Standoff', cat: 'childhood', min: 3, max: 7, cooldown: 3, weight: 3,
    text: () => 'There is broccoli on your plate. Nobody leaves the table until it’s gone.',
    choices: [
      { label: 'Eat it', run: (c) => { fx(c, { health: 2, discipline: 2 }); parentsFeel(c, 2); return 'I ate the broccoli. It was not as bad as I’d feared.'; } },
      { label: 'Hide it', run: (c) => { if (c.rng.chance(0.5)) { fx(c, { karma: -1 }); return 'I slipped the broccoli under the table when no one was looking. Nobody found out.'; } parentsFeel(c, -2); return 'I tried to hide the broccoli in my sleeve and got caught.'; } },
      { label: 'Sit there all evening', run: (c) => { fx(c, { confidence: 2, happiness: -2 }); return 'I sat at the table until bedtime. The broccoli and I were both still there.'; } },
    ] },
  { id: 'e3_hospital_stitches', title: 'Stitches', cat: 'childhood', min: 3, max: 9, once: true, weight: 2,
    text: () => 'You were jumping on the bed and caught your chin on the headboard. There is a lot of blood.',
    choices: [
      { label: 'Be brave at the hospital', run: (c) => { fx(c, { confidence: 4, health: -2 }); parentsFeel(c, 3); return 'Three stitches in my chin and not a single tear. The nurse gave me a sticker that said BRAVE.'; } },
      { label: 'Scream the place down', run: (c) => { fx(c, { health: -2 }); return 'Three stitches and a lot of screaming. I still have the scar.'; } },
    ] },
  { id: 'e3_new_sibling', title: 'A New Baby', cat: 'childhood', min: 2, max: 9, cooldown: 3, weight: 3,
    when: (c) => c.p.parents.some((pid) => { const par = c.s.people[pid]; return !!par && par.children.some((k) => k !== c.p.id && c.s.people[k]?.birthYear === c.s.year); }),
    text: () => 'There is a new baby in the house, and suddenly nobody is looking at you.',
    choices: [
      { label: 'Help with the baby', run: (c) => { parentsFeel(c, 4, 'helped with the new baby', 3); fx(c, { karma: 2 }); return 'I fetched nappies and sang to the baby. My parents said I was the best big sibling.'; } },
      { label: 'Act up for attention', run: (c) => { parentsFeel(c, -3); fx(c, { happiness: -2 }); return 'I started acting like a baby myself. It got attention, just not the good kind.'; } },
    ] },
  { id: 'e3_grandparent_story', title: 'When I Was Your Age', cat: 'childhood', min: 4, max: 12, cooldown: 5, weight: 2,
    who: (c) => rel(c, ['grandparent']),
    text: (c) => `${O(c).first}, your grandparent, has settled into the armchair. “Did I ever tell you about when I was your age?”`,
    choices: [
      { label: 'Listen to the whole story', run: (c) => { like(c, 6, 'listened to my old stories', 4); fx(c, { smarts: 2, happiness: 2 }); return `${O(c).first} told me about growing up in ${O(c).birthYear < 1950 ? 'the war years' : 'a house with no television'}. I didn’t want it to end.`; } },
      { label: 'Ask to play outside', run: (c) => { like(c, -2); return 'I asked if I could go and play instead. Maybe next time.'; } },
    ] },
  { id: 'e3_swimming_lessons', title: 'Swimming Lessons', cat: 'childhood', min: 4, max: 9, once: true, weight: 3,
    text: () => 'It’s your first swimming lesson. The water smells of chlorine and looks very deep.',
    choices: [
      { label: 'Jump straight in', run: (c) => { fx(c, { fitness: 4, confidence: 3 }); counter(c.s, 'swimmer'); c.p.skills.swimming = Math.max(c.p.skills.swimming ?? 0, 20); return 'I jumped in, went under, came up spluttering — and was swimming a width by the end of term.'; } },
      { label: 'Keep the armbands on', run: (c) => { fx(c, { fitness: 2 }); c.p.skills.swimming = Math.max(c.p.skills.swimming ?? 0, 8); return 'I kept my armbands on all term. Slowly, I got there.'; } },
      { label: 'Refuse to get in', run: (c) => { fx(c, { confidence: -2 }); return 'I sat on the edge with my feet in and would not budge.'; } },
    ] },
  { id: 'e3_tooth_fairy_doubt', title: 'The Tooth Fairy', cat: 'childhood', min: 6, max: 9, once: true, weight: 2,
    text: () => 'You woke up in the night and saw your parent creeping into your room with a coin.',
    choices: [
      { label: 'Pretend you saw nothing', run: (c) => { fx(c, { smarts: 2 }); earn(c, 2, 'Gifts', 'The tooth fairy'); return 'I kept my eyes shut and kept the secret. The coins kept coming.'; } },
      { label: '“I knew it!”', run: (c) => { parentsFeel(c, 1); fx(c, { smarts: 3, happiness: -1 }); return 'I sat up and caught them in the act. We both laughed, but something magic was gone.'; } },
    ] },
  { id: 'e3_learn_bike', title: 'Learning to Ride', cat: 'childhood', min: 4, max: 9, once: true, weight: 3,
    text: () => 'The stabilisers are off. A parent is holding the back of the saddle. Or are they?',
    choices: [
      { label: 'Pedal hard', run: (c) => { if (c.rng.chance(0.65)) { fx(c, { confidence: 5, fitness: 2 }); parentsFeel(c, 4, 'taught me to ride a bike', 4); return 'I pedalled all the way to the end of the road before I realised nobody was holding on.'; } fx(c, { health: -2 }); return 'I wobbled into a hedge. Grazed knees, but I got back on.'; } },
      { label: '“Don’t let go!”', run: (c) => { fx(c, { fitness: 1 }); return 'I made them hold on the whole time. It took another summer.'; } },
    ] },

  // ================================================================ school age (6–12)
  { id: 'e3_spelling_bee', title: 'Spelling Bee', cat: 'school', min: 7, max: 12, cooldown: 4, weight: 2, when: school,
    text: () => 'You have made it to the final round of the school spelling bee. Your word is “necessary”.',
    choices: [
      { label: 'Spell it carefully', run: (c) => { if (c.rng.chance(0.3 + c.p.stats.smarts / 200)) { fx(c, { confidence: 5, smarts: 2 }); schoolPerf(c, 5); parentsFeel(c, 3); return 'N-E-C-E-S-S-A-R-Y. One collar, two sleeves. I won the spelling bee.'; } fx(c, { confidence: -2 }); return 'I put two Cs. Second place — still a certificate.'; } },
      { label: 'Ask for it in a sentence', run: (c) => { fx(c, { smarts: 1 }); return 'I asked for it in a sentence to buy time. I got it wrong anyway, but it felt professional.'; } },
    ] },
  { id: 'e3_school_trip', title: 'School Trip', cat: 'school', min: 6, max: 13, cooldown: 3, weight: 2, when: school,
    text: (c) => `The class is going to ${c.rng.pick(['the natural history museum', 'a farm', 'the zoo', 'a castle', 'the science centre'])}. You need a signed form and some money for the gift shop.`,
    choices: [
      { label: 'Spend it all in the gift shop', run: (c) => { fx(c, { happiness: 4 }); return 'I came home with a pencil, a rubber shaped like a dinosaur and a fridge magnet. No regrets.'; } },
      { label: 'Ask the guide questions', run: (c) => { fx(c, { smarts: 4 }); schoolPerf(c, 3); return 'I asked the guide so many questions that she let me hold something from behind the rope.'; } },
      { label: 'Mess around at the back', run: (c) => { fx(c, { happiness: 2, discipline: -2 }); schoolPerf(c, -3); return 'I spent the trip messing around at the back of the coach and got my name read out.'; } },
    ] },
  { id: 'e3_class_pet', title: 'The Class Hamster', cat: 'school', min: 6, max: 10, once: true, weight: 2, when: school,
    text: () => 'It’s your turn to take the class hamster home for the holidays.',
    choices: [
      { label: 'Look after it perfectly', run: (c) => { fx(c, { discipline: 3, karma: 2 }); return 'The hamster went back to school fat and happy. The teacher said it had never looked better.'; } },
      { label: 'Let it run round the house', run: (c) => { if (c.rng.chance(0.4)) { fx(c, { happiness: -5 }); parentsFeel(c, -2); return 'It got behind the skirting board for three days. We found it in the end, and nobody at school ever knew.'; } fx(c, { happiness: 4 }); return 'It ran round in its ball all holiday. Best fortnight of its life.'; } },
    ] },
  { id: 'e3_playground_game', title: 'Playground Politics', cat: 'school', min: 6, max: 11, cooldown: 3, weight: 2, when: school,
    text: () => 'Two groups in the playground both want you on their team, and you can only pick one.',
    choices: [
      { label: 'Join the popular kids', run: (c) => { fx(c, { confidence: 3, looks: 1 }); return 'I joined the popular kids. They let me be goalkeeper, which is something.'; } },
      { label: 'Stick with your friends', run: (c) => { const f = rel(c, ['friend', 'bestfriend', 'classmate']); if (f) feel(c.s, f, c.p, 6, 4, 0, { t: 'stuck with me in the playground', w: 3 }); fx(c, { karma: 2 }); return 'I stuck with my friends. We lost every game and laughed the whole time.'; } },
      { label: 'Start your own game', run: (c) => { fx(c, { confidence: 4 }); return 'I invented my own game with rules nobody else understood. By Friday half the playground was playing it.'; } },
    ] },
  { id: 'e3_book_report', title: 'Book Report', cat: 'school', min: 8, max: 13, cooldown: 3, weight: 2, when: school,
    text: () => 'Your book report is due tomorrow. You have read the back cover.',
    choices: [
      { label: 'Read it tonight', run: (c) => { fx(c, { smarts: 3, stress: 3 }); schoolPerf(c, 4); return 'I read the whole book by torchlight and actually loved it.'; } },
      { label: 'Wing it', run: (c) => { if (c.rng.chance(0.4)) { fx(c, { confidence: 2 }); return 'I bluffed my way through the report. The teacher wrote “interesting interpretation”.'; } schoolPerf(c, -4); return 'I bluffed. The teacher asked one question and it all fell apart.'; } },
      { label: 'Watch the film instead', run: (c) => { schoolPerf(c, -1); return 'I watched the film. My report had a character in it who isn’t in the book.'; } },
    ] },
  { id: 'e3_lunch_swap', title: 'Lunch Trade', cat: 'school', min: 6, max: 12, cooldown: 4, weight: 2, when: school,
    text: () => 'Someone at lunch wants to swap their chocolate bar for your sandwich.',
    choices: [
      { label: 'Deal', run: (c) => { fx(c, { happiness: 3, health: -1 }); return 'I swapped my sandwich for a chocolate bar. Very hungry by three o’clock.'; } },
      { label: 'Drive a harder bargain', run: (c) => { fx(c, { smarts: 2, confidence: 2 }); c.p.skills.negotiation = (c.p.skills.negotiation ?? 0) + 2; return 'I held out for the chocolate bar AND their crisps. A businessperson is born.'; } },
      { label: 'No thanks', run: () => 'I kept my sandwich.' },
    ] },
  { id: 'e3_sports_day', title: 'Sports Day', cat: 'school', min: 6, max: 12, cooldown: 2, weight: 2, when: school,
    text: () => 'Sports Day. You are entered in the egg-and-spoon race and the 100 metres.',
    choices: [
      { label: 'Go all out in the sprint', run: (c) => { const win = c.rng.chance(0.15 + c.p.ext.fitness / 200); fx(c, win ? { confidence: 5, fitness: 2 } : { fitness: 2 }); return win ? 'I won the 100 metres and got a ribbon. My parents cheered louder than anyone.' : 'I came fourth in the sprint, but I ran it as hard as I could.'; } },
      { label: 'Concentrate on the egg', run: (c) => { fx(c, { discipline: 2, happiness: 2 }); return 'Slow and steady. I didn’t drop the egg once and came second.'; } },
      { label: 'Sit with friends in the shade', run: (c) => { fx(c, { happiness: 2 }); return 'I spent Sports Day in the shade eating ice lollies. Excellent day.'; } },
    ] },
  { id: 'e3_nativity', title: 'The School Show', cat: 'school', min: 5, max: 9, cooldown: 2, weight: 2, when: school,
    text: () => 'You have been given a part in the school show: you are “Third Sheep”.',
    choices: [
      { label: 'Give it everything', run: (c) => { fx(c, { confidence: 4, looks: 1 }); parentsFeel(c, 3, 'watched me steal the school show', 3); return 'My “baa” got a laugh from the whole hall. The best Third Sheep in the history of the school.'; } },
      { label: 'Wave at your family', run: (c) => { parentsFeel(c, 4); return 'I spent the whole show waving at my family. They waved back.'; } },
    ] },
  { id: 'e3_first_phone', title: 'Everyone Has a Phone', cat: 'school', min: 9, max: 13, once: true, weight: 3, when: (c) => phoneEra(c) && !c.p.flags.e3phone,
    text: () => 'Everyone in your class seems to have a phone except you.',
    choices: [
      { label: 'Beg for one', run: (c) => { if (c.rng.chance(0.5 + c.p.wealthClass * 0.1)) { c.p.flags.e3phone = 1; fx(c, { happiness: 6 }); return 'After weeks of campaigning, I got a phone — with strict rules about screen time.'; } fx(c, { happiness: -3 }); return 'The answer was “not until secondary school”.'; } },
      { label: 'Save up for it', run: (c) => { fx(c, { discipline: 4 }); c.p.flags.e3phone = 1; return 'I saved birthday money for a year and bought a second-hand phone myself.'; } },
      { label: 'Don’t care', run: (c) => { fx(c, { confidence: 2 }); return 'I didn’t really care. I had a bike.'; } },
    ] },
  { id: 'e3_after_school_club', title: 'After-School Club', cat: 'school', min: 7, max: 12, cooldown: 4, weight: 2, when: school,
    text: () => 'There are sign-up sheets for after-school clubs on the noticeboard.',
    choices: [
      { label: 'Coding club', lock: (c) => (webEra(c) ? undefined : 'The school doesn’t have the computers for it yet.'), run: (c) => { fx(c, { smarts: 4 }); c.p.skills.programming = (c.p.skills.programming ?? 0) + 6; return 'I joined coding club and made a game where a cat dodges asteroids.'; } },
      { label: 'Chess club', run: (c) => { fx(c, { smarts: 4, discipline: 1 }); c.p.skills.chess = (c.p.skills.chess ?? 0) + 6; return 'I joined chess club. I lost every game for a month, then started winning.'; } },
      { label: 'Football', run: (c) => { fx(c, { fitness: 4, confidence: 1 }); return 'Football after school, three times a week. Muddy and happy.'; } },
      { label: 'Gardening club', run: (c) => { fx(c, { happiness: 3, karma: 1 }); c.p.skills.gardening = (c.p.skills.gardening ?? 0) + 6; return 'I grew a sunflower taller than the teacher.'; } },
    ] },
  { id: 'e3_lemonade', title: 'Lemonade Stand', cat: 'school', min: 7, max: 12, once: true, weight: 2,
    text: () => 'It’s a hot weekend. You could set up a lemonade stand at the end of the road.',
    choices: [
      { label: 'Go big — signs and cups', run: (c) => { const n = c.rng.int(4, 25); earn(c, n, 'Side hustle', 'Lemonade stand'); fx(c, { confidence: 3 }); return `I made a sign, bought cups, and sold out by lunchtime. ${M(c, $(c, n))} profit.`; } },
      { label: 'Give it away free', run: (c) => { fx(c, { karma: 4, happiness: 3 }); return 'I gave the lemonade away for free. The neighbours still talk about it.'; } },
      { label: 'Drink it yourself', run: (c) => { fx(c, { happiness: 2 }); return 'I made a jug of lemonade and drank all of it.'; } },
    ] },

  // ================================================================ teen (13–17)
  { id: 'e3_first_job_teen', title: 'Saturday Job', cat: 'teen', min: 14, max: 17, once: true, weight: 3, when: (c) => !employed(c),
    text: () => 'The café on the high street has a sign in the window: “Saturday help wanted”.',
    choices: [
      { label: 'Apply', run: (c) => { if (c.rng.chance(0.6 + c.p.ext.confidence / 300)) { const n = c.rng.int(600, 1500); earn(c, n, 'Wages', 'Saturday job'); fx(c, { discipline: 4, confidence: 3 }); return `I got the Saturday job — washing up and clearing tables. Over the year I earned ${M(c, $(c, n))}.`; } fx(c, { confidence: -2 }); return 'They gave it to someone with experience. Everyone needs experience to get experience.'; } },
      { label: 'Not yet', run: () => 'I decided my Saturdays were mine for now.' },
    ] },
  { id: 'e3_driving_lessons', title: 'Learner Driver', cat: 'teen', min: 16, max: 19, once: true, weight: 2, when: (c) => !c.p.licenses.includes('driver'),
    text: (c) => { const par = rel(c, ['parent']); return `${par ? par.first : 'A parent'} has offered to take you out driving in the car park on Sunday.`; },
    choices: [
      { label: 'Go for it', run: (c) => { const par = rel(c, ['parent']); if (c.rng.chance(0.5)) { if (par) feel(c.s, par, c.p, 4, 0, 0, { t: 'taught me to drive', w: 3 }); fx(c, { confidence: 3 }); return 'I stalled four times, then got it. We drove round the car park until it got dark.'; } if (par) feel(c.s, par, c.p, -2); fx(c, { stress: 3 }); return 'We had a row about the handbrake and drove home in silence.'; } },
      { label: 'Pay for a proper instructor', lock: afford(300), run: (c) => { spend(c, 300, 'Education', 'Driving lessons'); fx(c, { confidence: 2 }); return 'I booked ten lessons with an instructor who had the patience of a saint.'; } },
    ] },
  { id: 'e3_group_chat', title: 'The Group Chat', cat: 'teen', min: 12, max: 17, cooldown: 3, weight: 3, when: phoneEra,
    text: () => 'Someone in the class group chat has posted an unflattering photo of a classmate.',
    choices: [
      { label: 'Tell them to delete it', run: (c) => { fx(c, { karma: 4, confidence: 2 }); return 'I said it wasn’t funny and asked them to take it down. They did — eventually.'; } },
      { label: 'React with a laughing emoji', run: (c) => { fx(c, { karma: -4 }); return 'I added a laughing emoji. It felt bad afterwards.'; } },
      { label: 'Message the classmate privately', run: (c) => { fx(c, { karma: 5 }); const o = fresh(c, c.p.edu.current ? 13 : 14, 17, 'friend', 'friend', 55); return `I messaged ${o.first} to check ${heShe(o)} was OK. We’ve been friends ever since.`; } },
    ] },
  { id: 'e3_exam_stress', title: 'Exam Season', cat: 'teen', min: 15, max: 18, cooldown: 2, weight: 3, when: school,
    text: () => 'Exams start in three weeks. Your revision timetable is colour-coded and completely ignored.',
    choices: [
      { label: 'Study every evening', run: (c) => { fx(c, { smarts: 4, stress: 6, happiness: -2 }); schoolPerf(c, 8); return 'I revised every evening for three weeks. Exhausted, but ready.'; } },
      { label: 'Form a study group', run: (c) => { fx(c, { smarts: 3, happiness: 2 }); schoolPerf(c, 5); return 'Four of us revised together. Half of it was snacks; the other half actually helped.'; } },
      { label: 'Cram the night before', run: (c) => { fx(c, { stress: 4 }); schoolPerf(c, c.rng.chance(0.4) ? 2 : -4); return 'I crammed the night before every exam. It was a gamble.'; } },
    ] },
  { id: 'e3_teen_concert', title: 'The Concert', cat: 'teen', min: 13, max: 18, cooldown: 3, weight: 2,
    text: () => 'Your favourite band is playing the city arena. Tickets are expensive and your parents say you’re too young to go alone.',
    choices: [
      { label: 'Go with a parent', lock: afford(60), run: (c) => { spend(c, 60, 'Entertainment', 'Concert tickets'); parentsFeel(c, 4, 'took me to my first concert', 4); fx(c, { happiness: 6 }); return 'I went with my parent, who danced embarrassingly and knew all the words. Brilliant night.'; } },
      { label: 'Sneak out and go anyway', run: (c) => { fx(c, { happiness: 5, discipline: -3 }); if (c.rng.chance(0.5)) { parentsFeel(c, -8, 'sneaked out to a concert', -4); return 'I sneaked out to the concert. Got home at 1 a.m. to find every light in the house on.'; } return 'I sneaked out to the concert and back in again. Nobody ever knew.'; } },
      { label: 'Watch it online', lock: (c) => (webEra(c) ? undefined : 'There’s no way to watch it from home.'), run: (c) => { fx(c, { happiness: 2 }); return 'I watched shaky videos of it online until 2 a.m.'; } },
    ] },
  { id: 'e3_skipping_school', title: 'Bunking Off', cat: 'teen', min: 13, max: 17, cooldown: 3, weight: 2, when: school,
    text: () => 'A couple of friends are skipping the afternoon to go to the park. They want you to come.',
    choices: [
      { label: 'Go with them', run: (c) => { fx(c, { happiness: 4, discipline: -3 }); schoolPerf(c, -5); if (c.rng.chance(0.3)) { parentsFeel(c, -5); return 'We spent the afternoon in the park — and the school rang home.'; } return 'A whole afternoon in the park in the sun. School never noticed.'; } },
      { label: 'Stay in class', run: (c) => { fx(c, { discipline: 2 }); schoolPerf(c, 1); return 'I stayed. Double maths. They said I missed a great afternoon.'; } },
    ] },
  { id: 'e3_teen_style', title: 'A New Look', cat: 'teen', min: 13, max: 17, cooldown: 3, weight: 2,
    text: () => 'You want to change your style completely before the new school year.',
    choices: [
      { label: 'Go goth', run: (c) => { fx(c, { confidence: 3 }); parentsFeel(c, -1); return 'Black everything. My grandparents asked if someone had died.'; } },
      { label: 'Sporty', run: (c) => { fx(c, { fitness: 2, looks: 2 }); return 'Trainers, tracksuit, the lot. I even started going running.'; } },
      { label: 'Charity-shop vintage', run: (c) => { fx(c, { looks: 3, karma: 1 }); return 'I built a whole new wardrobe from charity shops for next to nothing.'; } },
      { label: 'Stay as I am', run: (c) => { fx(c, { confidence: 1 }); return 'I decided I liked myself as I was.'; } },
    ] },
  { id: 'e3_teen_volunteer', title: 'Volunteering', cat: 'teen', min: 14, max: 18, once: true, weight: 2,
    text: () => 'The local care home is looking for young volunteers to spend time with residents.',
    choices: [
      { label: 'Sign up', run: (c) => { fx(c, { karma: 6, happiness: 3, smarts: 1 }); const o = fresh(c, 80, 95, 'friend', 'friend', 70); return `I spent Sunday afternoons with ${o.first}, who was ninety and had been everywhere. ${cap(heShe(o))} taught me to play cribbage.`; } },
      { label: 'Not for me', run: () => 'I didn’t sign up.' },
    ] },
  { id: 'e3_teen_argument', title: 'Slammed Doors', cat: 'teen', min: 13, max: 18, cooldown: 2, weight: 3, when: atHome,
    who: (c) => rel(c, ['parent']),
    text: (c) => `${O(c).first} wants you home by ten. Everyone else is allowed out until midnight.`,
    choices: [
      { label: 'Negotiate calmly', run: (c) => { if (c.rng.chance(0.55)) { like(c, 4); fx(c, { confidence: 2 }); return `I made my case calmly. ${O(c).first} agreed to eleven, with a text when I got there.`; } return `I made my case calmly. ${O(c).first} said no calmly.`; } },
      { label: 'Shout and slam the door', run: (c) => { like(c, -6, 'slammed the door on me', -3); fx(c, { stress: 3 }); return 'I shouted that it wasn’t fair and slammed my bedroom door so hard a picture fell off the wall.'; } },
      { label: 'Agree, then stay out late', run: (c) => { like(c, -4); fx(c, { discipline: -2, happiness: 2 }); return 'I agreed and came back at midnight anyway. Grounded for a fortnight.'; } },
    ] },
  { id: 'e3_teen_party_drink', title: 'A Bottle Going Round', cat: 'teen', min: 15, max: 17, cooldown: 3, weight: 2, when: (c) => substancesOn(c.s),
    text: () => 'At a friend’s party, someone is passing round a bottle of vodka.',
    choices: [
      { label: 'Have some', run: (c) => { fx(c, { happiness: 3, health: -3 }); if (c.rng.chance(0.3)) { parentsFeel(c, -6); return 'I had far too much and was sick in the garden. My parent had to come and get me.'; } return 'I had a few sips and felt very grown up, then very tired.'; } },
      { label: 'Pass it on', run: (c) => { fx(c, { discipline: 2, confidence: 2 }); return 'I passed it on and stuck to cola. Nobody cared as much as I thought they would.'; } },
    ] },
  { id: 'e3_gap_year_plan', title: 'What Next?', cat: 'teen', min: 17, max: 18, once: true, weight: 3,
    text: () => 'Everyone keeps asking what you’re going to do after school.',
    choices: [
      { label: '“University, obviously.”', run: (c) => { fx(c, { smarts: 2, stress: 2 }); return 'I said university. Saying it out loud made it feel real.'; } },
      { label: '“Get a job and earn money.”', run: (c) => { fx(c, { discipline: 2, confidence: 2 }); return 'I said I wanted to work and earn. My grandparents approved.'; } },
      { label: '“Travel.”', run: (c) => { fx(c, { happiness: 3 }); return 'I said I wanted to see the world first. My parents exchanged a look.'; } },
      { label: '“No idea.”', run: (c) => { fx(c, { stress: 3 }); return 'I said I had no idea, which was the truth.'; } },
    ] },

  // ================================================================ young adult (18–30)
  { id: 'e3_freshers', title: 'Freshers’ Week', cat: 'school', min: 17, max: 30, once: true, weight: 5, when: (c) => c.p.edu.current?.kind === 'university' && c.p.edu.current.done <= 1,
    text: () => 'Freshers’ week. Halls are loud, the stalls want your email address, and everyone is trying very hard to make friends.',
    choices: [
      { label: 'Go to everything', run: (c) => { fx(c, { happiness: 5, health: -2 }); fresh(c, 18, 21, 'friend', 'friend', 55); fresh(c, 18, 21, 'friend', 'friend', 50); return 'I went to everything. I can’t remember most of it, but I made two friends who stuck.'; } },
      { label: 'Join a society', run: (c) => { fx(c, { happiness: 3, confidence: 2 }); fresh(c, 18, 22, 'friend', 'friend', 55); return `I joined the ${c.rng.pick(['hiking', 'film', 'debating', 'climbing', 'student radio', 'board games'])} society. My people, found.`; } },
      { label: 'Stay in and unpack', run: (c) => { fx(c, { happiness: -2, discipline: 2 }); return 'I unpacked and organised my room perfectly. It was a lonely week.'; } },
    ] },
  { id: 'e3_dissertation', title: 'The Dissertation', cat: 'school', min: 20, max: 40, cooldown: 3, weight: 3, when: (c) => uni(c) && !!c.p.edu.current && c.p.edu.current.done >= c.p.edu.current.length - 1,
    text: () => 'Your dissertation is due in a month. You have a title, a bibliography and four hundred words.',
    choices: [
      { label: 'Library every day', run: (c) => { fx(c, { smarts: 5, stress: 6 }); schoolPerf(c, 8); return 'I lived in the library for a month and handed it in with an hour to spare.'; } },
      { label: 'Ask your supervisor for help', run: (c) => { fx(c, { smarts: 3 }); schoolPerf(c, 5); return 'My supervisor helped me cut it down to one clear argument. Everything got easier.'; } },
      { label: 'Write it all in the last weekend', run: (c) => { fx(c, { stress: 8, health: -2 }); schoolPerf(c, c.rng.chance(0.4) ? 2 : -6); return 'Ten thousand words in one weekend, fuelled by coffee and fear.'; } },
    ] },
  { id: 'e3_student_money', title: 'Running Out of Money', cat: 'money', min: 18, max: 30, cooldown: 2, weight: 2, when: (c) => uni(c) && c.p.cash < $(c, 300),
    text: () => 'There are three weeks until the next loan payment and you have almost nothing left.',
    choices: [
      { label: 'Pick up bar shifts', run: (c) => { earn(c, 400, 'Wages', 'Bar shifts'); fx(c, { stress: 3 }); schoolPerf(c, -2); return 'I picked up bar shifts. Tired in lectures, but I could eat.'; } },
      { label: 'Ask your parents', run: (c) => { const par = rel(c, ['parent'], (o) => o.cash > $(c, 300)); if (par) { pay(c.s, par, -$(c, 200), 'Family', 'Helped my child'); earn(c, 200, 'Family', 'From my parents'); feel(c.s, par, c.p, -1); return `${par.first} sent some money, with a short lecture about budgeting.`; } fx(c, { stress: 4 }); return 'My parents couldn’t help. Pasta and toast for three weeks.'; } },
      { label: 'Live on pasta', run: (c) => { fx(c, { health: -2, discipline: 3 }); return 'Pasta, beans and the reduced shelf. I became a master of the reduced shelf.'; } },
    ] },
  { id: 'e3_flatmate_dishes', title: 'The Washing-Up', cat: 'home', min: 18, max: 35, cooldown: 3, weight: 3, when: rents,
    text: () => 'The sink has been full of your flatmate’s dishes for a week. Something is growing in a saucepan.',
    choices: [
      { label: 'Leave a passive-aggressive note', run: (c) => { fx(c, { stress: 2 }); return 'I left a note: “Some of us like to use plates :)”. The dishes stayed. The atmosphere got worse.'; } },
      { label: 'Talk to them', run: (c) => { if (c.rng.chance(0.6)) { fx(c, { confidence: 2 }); return 'I asked them nicely. They apologised and drew up a rota. It lasted a month.'; } fx(c, { stress: 3 }); return 'I asked nicely. They said they were “getting to it”.'; } },
      { label: 'Just wash them yourself', run: (c) => { fx(c, { karma: 2, stress: 1 }); return 'I washed them all myself. Again.'; } },
    ] },
  { id: 'e3_deposit_dispute', title: 'The Deposit', cat: 'money', min: 19, max: 45, cooldown: 5, weight: 2, when: (c) => rents(c) || owns(c),
    text: () => 'Your old landlord is keeping most of your deposit, for “cleaning” and a “stain” that was there when you moved in.',
    choices: [
      { label: 'Fight it with your photos', run: (c) => { if (c.rng.chance(0.65)) { const n = earn(c, c.rng.int(400, 1200), 'Refund', 'Deposit returned'); fx(c, { confidence: 4 }); return `I sent the dated photos from move-in day to the deposit scheme. ${M(c, n)} came back.`; } fx(c, { stress: 4 }); return 'I disputed it, but without photos it was my word against theirs. I lost.'; } },
      { label: 'Let it go', run: (c) => { fx(c, { stress: 2, happiness: -2 }); return 'I let it go. Life is too short — but it still annoys me.'; } },
    ] },
  { id: 'e3_first_payslip', title: 'Your First Payslip', cat: 'money', min: 16, max: 26, once: true, weight: 3, when: employed,
    text: () => 'Your first proper payslip has arrived. Tax, insurance, pension… it’s a lot less than you expected.',
    choices: [
      { label: 'Start saving some each month', run: (c) => { const n = Math.round(c.p.cash * 0.1); if (n > 0) { c.p.cash -= n; c.p.savings += n; } fx(c, { discipline: 4 }); return `I set up a standing order into savings${n > 0 ? ` and moved ${M(c, n)} straight away` : ''}. Future me says thanks.`; } },
      { label: 'Treat yourself', lock: afford(150), run: (c) => { spend(c, 150, 'Shopping', 'First-payday treat'); fx(c, { happiness: 5 }); return 'I bought myself something nice. I earned it.'; } },
      { label: 'Ask what all the deductions are', run: (c) => { fx(c, { smarts: 3 }); return 'I sat down and worked out every line of my payslip. Nobody at school ever taught us this.'; } },
    ] },
  { id: 'e3_wedding_season', title: 'Wedding Season', cat: 'social', min: 24, max: 40, cooldown: 3, weight: 2,
    who: (c) => rel(c, ['friend', 'bestfriend']),
    text: (c) => `${O(c).first} is getting married — abroad. The flights, the hotel and the stag/hen weekend will cost a fortune.`,
    choices: [
      { label: 'Go to all of it', lock: afford(1200), run: (c) => { spend(c, 1200, 'Travel', 'Destination wedding'); like(c, 10, 'came all the way to my wedding', 6); fx(c, { happiness: 5 }); return `I went to all of it. ${O(c).first} cried during my toast.`; } },
      { label: 'Wedding only', lock: afford(600), run: (c) => { spend(c, 600, 'Travel', 'Destination wedding'); like(c, 5); fx(c, { happiness: 3 }); return 'I skipped the stag/hen but made it to the wedding. A perfect day.'; } },
      { label: 'Send a gift and apologies', run: (c) => { spend(c, 80, 'Gifts', 'Wedding gift'); like(c, -4); return `I sent a gift and my apologies. ${O(c).first} said ${heShe(O(c))} understood. I’m not sure ${heShe(O(c))} did.`; } },
    ] },
  { id: 'e3_online_course', title: 'Learn Something New', cat: 'life', min: 18, max: 70, cooldown: 5, weight: 2, when: webEra,
    text: () => 'An online course has caught your eye. Evenings for twelve weeks.',
    choices: [
      { label: 'Learn a language', run: (c) => { fx(c, { smarts: 4, discipline: 2 }); c.p.skills.languages = (c.p.skills.languages ?? 0) + 10; return 'Twelve weeks of evenings, and I can now order dinner and apologise in another language.'; } },
      { label: 'Learn to code', run: (c) => { fx(c, { smarts: 5, stress: 2 }); c.p.skills.programming = (c.p.skills.programming ?? 0) + 10; return 'I learned to code. My first program said “Hello”. My second one broke my laptop.'; } },
      { label: 'Learn to cook properly', run: (c) => { fx(c, { health: 3, happiness: 2 }); c.p.skills.cooking = (c.p.skills.cooking ?? 0) + 10; return 'I learned knife skills, sauces and bread. Dinner parties are now a thing I do.'; } },
      { label: 'Sign up and never start', run: (c) => { fx(c, { happiness: -1 }); return 'I paid, logged in once and never went back. Classic.'; } },
    ] },
  { id: 'e3_dating_app_fail', title: 'The Date', cat: 'love', min: 19, max: 45, cooldown: 3, weight: 2, when: (c) => appEra(c) && !partnered(c),
    text: () => 'Your date looks nothing like their photos, and has been talking about crypto for forty minutes.',
    choices: [
      { label: 'Fake an emergency', run: (c) => { fx(c, { karma: -1, happiness: 2 }); return 'A friend “called with an emergency”. I was home in time for the second half of the match.'; } },
      { label: 'Stay and make the best of it', run: (c) => { fx(c, { karma: 2 }); if (c.rng.chance(0.25)) { const o = fresh(c, Math.max(18, c.age - 4), c.age + 4, 'friend', 'friend', 55); return `I stayed. Once ${o.first} stopped talking about crypto, ${heShe(o)} was actually funny. We became friends.`; } return 'I stayed for dessert. I now know a lot about crypto.'; } },
      { label: 'Be honest', run: (c) => { fx(c, { confidence: 3 }); return 'I said it wasn’t working for me, paid my half, and left. Liberating.'; } },
    ] },
  { id: 'e3_lost_luggage', title: 'Lost Luggage', cat: 'travel', min: 18, cooldown: 4, weight: 1, when: (c) => Object.keys(c.p.visited ?? {}).length > 0,
    text: () => 'Your suitcase didn’t arrive. The carousel has stopped. It’s just you and a pushchair nobody claimed.',
    choices: [
      { label: 'File a claim and buy basics', run: (c) => { spend(c, 120, 'Travel', 'Emergency clothes'); if (c.rng.chance(0.7)) { return 'The case turned up two days later, having had a holiday of its own in Frankfurt.'; } fx(c, { happiness: -4 }); return 'The case never turned up. The airline paid out eventually — about half of what was in it.'; } },
      { label: 'Laugh it off', run: (c) => { fx(c, { confidence: 2, happiness: 1 }); return 'I spent the first day of my holiday in the same clothes and decided not to care.'; } },
    ] },
  { id: 'e3_moving_day', title: 'Moving Day', cat: 'home', min: 18, max: 60, cooldown: 4, weight: 1, when: (c) => rents(c) || owns(c),
    text: () => 'You promised a friend you’d help them move this weekend. They live on the fourth floor. No lift.',
    choices: [
      { label: 'Show up and carry the sofa', run: (c) => { fx(c, { fitness: 2, karma: 3, health: -1 }); const f = rel(c, ['friend', 'bestfriend']); if (f) feel(c.s, f, c.p, 8, 4, 0, { t: 'carried my sofa up four flights', w: 5 }); return 'We got the sofa round the bend in the stairs on the ninth attempt. Pizza and beer after.'; } },
      { label: 'Suddenly develop a bad back', run: (c) => { fx(c, { karma: -3 }); const f = rel(c, ['friend', 'bestfriend']); if (f) feel(c.s, f, c.p, -6, -4); return 'I texted that my back had gone. Nobody believed me.'; } },
    ] },
  { id: 'e3_gym_membership', title: 'New Year, New Me', cat: 'health', min: 18, max: 70, cooldown: 4, weight: 2,
    text: () => 'The gym has a January offer: a year’s membership at half price.',
    choices: [
      { label: 'Sign up and actually go', lock: afford(200), run: (c) => { spend(c, 200, 'Health', 'Gym membership'); if (c.rng.chance(0.4 + c.p.ext.discipline / 250)) { fx(c, { fitness: 10, health: 4, looks: 2, happiness: 3 }); return 'I signed up and went three times a week all year. Stronger than I’ve ever been.'; } fx(c, { fitness: 2, happiness: -1 }); return 'I went every day in January and twice in February. Then never again.'; } },
      { label: 'Run in the park for free', run: (c) => { fx(c, { fitness: 5, health: 2 }); return 'I took up running instead. Free, and the park is lovely in the mornings.'; } },
      { label: 'Not this year', run: () => 'Not this year.' },
    ] },
  { id: 'e3_noise_complaint', title: 'Thin Walls', cat: 'home', min: 18, cooldown: 4, weight: 2, when: (c) => rents(c) || owns(c),
    text: () => 'The neighbour has knocked on your door. They say your music is too loud — at 7 p.m.',
    choices: [
      { label: 'Apologise and turn it down', run: (c) => { fx(c, { karma: 2 }); return 'I turned it down and apologised. We nod politely on the stairs now.'; } },
      { label: 'Point out the time', run: (c) => { fx(c, { confidence: 2, stress: 2 }); return 'I pointed out it was seven in the evening. The cold war has lasted three years.'; } },
      { label: 'Invite them in', run: (c) => { fx(c, { happiness: 3 }); const o = fresh(c, 25, 70, 'friend', 'friend', 50); return `I invited ${o.first} in for a drink instead. Turns out ${heShe(o)} likes the same bands.`; } },
    ] },
  { id: 'e3_side_project', title: 'The Side Project', cat: 'work', min: 20, max: 55, cooldown: 6, weight: 2, when: employed,
    text: () => 'You’ve had an idea for a small side project — something you could build or make in the evenings.',
    choices: [
      { label: 'Build it', run: (c) => { fx(c, { stress: 4, smarts: 3 }); if (c.rng.chance(0.25)) { const n = earn(c, c.rng.int(500, 6000), 'Side hustle', 'Side project'); fx(c, { confidence: 5 }); return `I built it over the winter. People actually paid for it — ${M(c, n)} in the first year.`; } return 'I built it. Eleven people used it. I learned a lot.'; } },
      { label: 'Keep it in the notebook', run: () => 'It went in the notebook with all the other ideas.' },
    ] },
  { id: 'e3_parent_visit', title: 'The Parents Are Coming', cat: 'family', min: 19, max: 45, cooldown: 3, weight: 2, when: (c) => !atHome(c),
    who: (c) => rel(c, ['parent']),
    text: (c) => `${O(c).first} is coming to stay for the weekend and has opinions about how you live.`,
    choices: [
      { label: 'Clean everything first', run: (c) => { like(c, 4); fx(c, { stress: 2 }); return `I cleaned the place top to bottom. ${O(c).first} still rearranged my kitchen cupboards.`; } },
      { label: 'Take them out for the weekend', lock: afford(150), run: (c) => { spend(c, 150, 'Entertainment', 'Weekend out with a parent'); like(c, 8, 'showed me round their city', 5); fx(c, { happiness: 4 }); return `I showed ${O(c).first} my favourite places. A really good weekend.`; } },
      { label: 'Let them take you as you are', run: (c) => { like(c, c.rng.chance(0.5) ? 2 : -3); return `I didn’t tidy at all. ${O(c).first} said nothing, very loudly.`; } },
    ] },

  // ================================================================ work
  { id: 'e3_reply_all', title: 'Reply All', cat: 'work', min: 18, max: 70, cooldown: 5, weight: 2, when: (c) => employed(c) && webEra(c),
    text: () => 'You’ve just sent a sarcastic comment about the new policy — to the whole company, not your friend.',
    choices: [
      { label: 'Own it with an apology', run: (c) => { perf(c, -2); fx(c, { confidence: 2, karma: 2 }); return 'I sent a short apology to everyone. A few people told me privately they agreed.'; } },
      { label: 'Ask IT to recall it', run: (c) => { if (c.rng.chance(0.3)) return 'IT recalled it before most people opened it. I owe them biscuits forever.'; perf(c, -5); fx(c, { stress: 6 }); return 'The recall failed. The recall message just made more people read it.'; } },
    ] },
  { id: 'e3_meeting_overrun', title: 'The Meeting', cat: 'work', min: 20, max: 70, cooldown: 3, weight: 2, when: inFamily('business', 'tech', 'law', 'science'),
    text: () => 'A meeting scheduled for thirty minutes has reached its second hour. Nothing has been decided.',
    choices: [
      { label: 'Propose a decision', run: (c) => { if (c.rng.chance(0.5)) { perf(c, 5); fx(c, { confidence: 3 }); return 'I proposed we decide by Friday and assigned owners. Everyone looked relieved. My boss noticed.'; } perf(c, -1); return 'I proposed a decision. Someone proposed a follow-up meeting to discuss it.'; } },
      { label: 'Quietly answer emails', run: (c) => { fx(c, { discipline: -1 }); return 'I cleared my inbox under the table. Most productive meeting of the year.'; } },
    ] },
  { id: 'e3_new_manager', title: 'New Manager', cat: 'work', min: 18, max: 70, cooldown: 5, weight: 2, when: employed,
    text: () => 'You have a new manager. In the first week they’ve already changed three processes.',
    choices: [
      { label: 'Get on board early', run: (c) => { perf(c, 4); fx(c, { stress: 1 }); return 'I volunteered to try the new process first. My manager remembered.'; } },
      { label: 'Push back on what doesn’t work', run: (c) => { if (c.rng.chance(0.5)) { perf(c, 4); fx(c, { confidence: 3 }); return 'I explained why one of the changes would break things. They listened and changed it back.'; } perf(c, -4); fx(c, { stress: 3 }); return 'I pushed back. They took it as resistance. Awkward few months.'; } },
      { label: 'Keep your head down', run: () => 'I kept my head down and waited to see how it played out.' },
    ] },
  { id: 'e3_credit_stolen', title: 'Credit Where It’s Due', cat: 'work', min: 20, max: 70, cooldown: 5, weight: 2, when: employed,
    who: (c) => rel(c, ['coworker']),
    text: (c) => `In the team meeting, ${O(c).first} presented your idea as ${hisHer(O(c))} own.`,
    choices: [
      { label: 'Speak up in the meeting', run: (c) => { like(c, -8, 'called me out in front of everyone', -4); perf(c, 3); fx(c, { confidence: 3 }); return `I said, “Glad you liked my idea, ${O(c).first}.” The room went quiet.`; } },
      { label: 'Raise it with your manager', run: (c) => { perf(c, 2); like(c, -3); return 'I showed my manager the email where I’d first suggested it. They quietly noted it.'; } },
      { label: 'Let it go', run: (c) => { fx(c, { stress: 3, happiness: -2 }); return 'I let it go. It still annoys me.'; } },
    ] },
  { id: 'e3_wfh', title: 'Working From Home', cat: 'work', min: 18, max: 70, cooldown: 4, weight: 2, when: (c) => since(2010)(c) && inFamily('business', 'tech', 'law', 'creative', 'science')(c),
    text: () => 'Your company now lets people work from home two days a week.',
    choices: [
      { label: 'Work from home as much as you can', run: (c) => { fx(c, { happiness: 4, stress: -3, fitness: -1 }); return 'I work from home whenever I can. The commute I don’t miss; the office gossip I slightly do.'; } },
      { label: 'Stay in the office', run: (c) => { perf(c, 2); return 'I kept going into the office. Quieter than ever, and the boss sees who’s there.'; } },
    ] },
  { id: 'e3_conference', title: 'The Conference', cat: 'work', min: 22, max: 65, cooldown: 4, weight: 2, when: (c) => employed(c) && (c.p.job?.level ?? 0) >= 1,
    text: () => 'Work is sending you to a conference. Three days of talks, lanyards and hotel breakfasts.',
    choices: [
      { label: 'Network hard', run: (c) => { fx(c, { confidence: 3 }); perf(c, 3); const o = fresh(c, 25, 60, 'friend', 'friend', 45); return `I talked to everyone. ${o.first}, who works for a competitor, became a useful friend.`; } },
      { label: 'Go to every talk', run: (c) => { fx(c, { smarts: 4 }); perf(c, 2); return 'I took notes at every talk and came back with ideas for the team.'; } },
      { label: 'Enjoy the hotel', run: (c) => { fx(c, { happiness: 4, stress: -3 }); return 'I went to the keynote and spent the rest of it at the hotel pool.'; } },
    ] },
  { id: 'e3_lunch_thief', title: 'The Office Fridge', cat: 'work', min: 18, max: 70, cooldown: 4, weight: 1, when: employed,
    text: () => 'For the third time this month, someone has eaten the lunch you left in the office fridge.',
    choices: [
      { label: 'Put up a sign', run: (c) => { fx(c, { stress: 1 }); return 'I put up a sign. Someone added a smiley face to it.'; } },
      { label: 'Set a trap with chilli', run: (c) => { fx(c, { karma: -2, happiness: 3 }); return 'I made the hottest curry of my life and left it in the fridge. The thief was off sick the next day.'; } },
      { label: 'Eat out instead', run: (c) => { spend(c, 60, 'Food', 'Lunches out'); return 'I started buying lunch. Expensive, but nobody steals it.'; } },
    ] },
  { id: 'e3_pay_rise_ask', title: 'Asking for a Rise', cat: 'work', min: 21, max: 65, cooldown: 4, weight: 2, when: (c) => employed(c) && (c.p.job?.years ?? 0) >= 2,
    text: () => 'You’ve been in this role two years without a pay rise. Your annual review is tomorrow.',
    choices: [
      { label: 'Ask, with evidence', run: (c) => { const j = c.p.job!; if (c.rng.chance(0.3 + j.perf / 200)) { j.salary = Math.round(j.salary * 1.08); fx(c, { confidence: 5, happiness: 4 }); return `I brought numbers and asked for 8%. I got it — my salary is now ${M(c, j.salary)}.`; } fx(c, { confidence: 1 }); return 'I made my case. They said “not this year, but next”. At least they know.'; } },
      { label: 'Mention you’ve had another offer', run: (c) => { const j = c.p.job!; if (c.rng.chance(0.4)) { j.salary = Math.round(j.salary * 1.12); return `It worked — a 12% rise. Salary now ${M(c, j.salary)}.`; } perf(c, -6); fx(c, { stress: 5 }); return '“Then perhaps you should take it,” my manager said. Things have been frosty since.'; } },
      { label: 'Say nothing', run: (c) => { fx(c, { happiness: -2 }); return 'I said nothing. Another year at the same pay.'; } },
    ] },
  { id: 'e3_whistleblow', title: 'Something Isn’t Right', cat: 'work', min: 22, max: 70, cooldown: 12, weight: 1, when: (c) => employed(c) && (c.p.job?.totalYears ?? 0) >= 2,
    text: () => 'You’ve found records showing your employer has been quietly cutting corners on safety.',
    choices: [
      { label: 'Report it to the regulator', run: (c) => { fx(c, { karma: 10, stress: 8 }); if (c.rng.chance(0.4)) { perf(c, -20); return 'I reported it. The company was fined and fixed it. Nobody at work has spoken to me properly since.'; } fx(c, { fame: 2 }); return 'I reported it. The company was fined and fixed the problem, and a journalist called me brave.'; } },
      { label: 'Raise it internally', run: (c) => { fx(c, { karma: 4 }); if (c.rng.chance(0.5)) { perf(c, 3); return 'I took it to my manager. They took it seriously and the problem was fixed.'; } perf(c, -5); return 'I raised it internally. I was told it was “being looked at”. Nothing happened.'; } },
      { label: 'Stay out of it', run: (c) => { fx(c, { karma: -5, stress: 3 }); return 'I put the files back and said nothing. It sits badly.'; } },
    ] },
  { id: 'e3_teacher_inspection', title: 'Inspection Week', cat: 'work', min: 22, max: 68, cooldown: 4, weight: 2, when: inFamily('education'),
    text: () => 'The inspectors are coming on Thursday. They’ll be sitting at the back of your lesson.',
    choices: [
      { label: 'Plan the lesson of your life', run: (c) => { fx(c, { stress: 6 }); perf(c, c.rng.chance(0.7) ? 8 : -2); return 'I planned every minute. The class behaved like angels. Rated outstanding.'; } },
      { label: 'Teach as normal', run: (c) => { perf(c, c.rng.chance(0.5) ? 3 : -3); return 'I taught as I always do. The inspector said it was “solid”.'; } },
    ] },
  { id: 'e3_nurse_double', title: 'Short-Staffed', cat: 'work', min: 20, max: 68, cooldown: 3, weight: 2, when: inFamily('health', 'care'),
    text: () => 'The ward is short-staffed again. Your manager asks if you can stay for a double shift.',
    choices: [
      { label: 'Stay', run: (c) => { perf(c, 5); fx(c, { stress: 8, health: -2, karma: 3 }); earn(c, 200, 'Wages', 'Overtime'); return 'I stayed for the double. Sixteen hours on my feet; I slept for twelve.'; } },
      { label: 'Say no, you need rest', run: (c) => { fx(c, { stress: -2 }); return 'I said no. It’s not my job to fix the rota by breaking myself.'; } },
    ] },
  { id: 'e3_trades_quote', title: 'The Quote', cat: 'work', min: 18, max: 70, cooldown: 3, weight: 2, when: inFamily('trades'),
    text: () => 'A customer wants a quote for a big job — and says they’ll “pay cash, no paperwork”.',
    choices: [
      { label: 'Do it properly, with an invoice', run: (c) => { earn(c, 1500, 'Wages', 'A big job'); fx(c, { karma: 2 }); perf(c, 3); return 'I quoted properly and invoiced it. Good job, good review, more work from it.'; } },
      { label: 'Take the cash', lock: (c) => (c.s.opts.crime === false ? 'Off in your content settings.' : undefined), run: (c) => { earn(c, 1800, 'Cash in hand', 'A big job'); fx(c, { karma: -3 }); return 'I took the cash. A good month — as long as nobody asks.'; } },
    ] },
  { id: 'e3_chef_burn', title: 'Service', cat: 'work', min: 18, max: 65, cooldown: 3, weight: 2, when: inFamily('hospitality'),
    text: () => 'Friday night, a full restaurant, and the head chef has just walked out.',
    choices: [
      { label: 'Take charge of the pass', run: (c) => { if (c.rng.chance(0.5 + c.p.ext.confidence / 300)) { perf(c, 12); fx(c, { confidence: 6, stress: 5 }); return 'I took over the pass. Every plate went out. The owner bought the whole kitchen a drink.'; } perf(c, -3); fx(c, { stress: 8 }); return 'I tried to run the pass. Tickets piled up, tables walked out. A brutal night.'; } },
      { label: 'Keep your own section running', run: (c) => { perf(c, 3); fx(c, { stress: 4 }); return 'I kept my section perfect and let someone else run the pass.'; } },
    ] },
  { id: 'e3_retail_rush', title: 'The Sale', cat: 'work', min: 16, max: 70, cooldown: 3, weight: 2, when: trackLike(/Supermarket|Retail|Shop|Store|Cashier|Sales Assistant/),
    text: () => 'It’s the first morning of the big sale. There’s a queue round the block and only three of you on the tills.',
    choices: [
      { label: 'Keep calm and keep scanning', run: (c) => { perf(c, 6); fx(c, { stress: 5, discipline: 2 }); return 'I scanned for nine hours without a break. The manager said I was a machine.'; } },
      { label: 'Call in sick', run: (c) => { perf(c, -8); fx(c, { stress: -2, karma: -2 }); return 'I called in sick. Everyone knew.'; } },
    ] },
  { id: 'e3_police_choice', title: 'A Kid Shoplifting', cat: 'work', min: 18, max: 65, cooldown: 4, weight: 2, when: trackLike(/Police|Security|Correctional/),
    text: () => 'You’ve caught a twelve-year-old shoplifting a sandwich. The shopkeeper wants to press charges.',
    choices: [
      { label: 'Talk to the shopkeeper', run: (c) => { fx(c, { karma: 5 }); return 'I paid for the sandwich and talked the shopkeeper round. I took the kid home and had a word with the family.'; } },
      { label: 'Follow procedure', run: (c) => { perf(c, 2); fx(c, { karma: -1 }); return 'I followed procedure. It’s the job. It didn’t feel good.'; } },
    ] },
  { id: 'e3_creative_block', title: 'Creative Block', cat: 'work', min: 18, max: 75, cooldown: 4, weight: 2, when: inFamily('creative'),
    text: () => 'The deadline is in a week, and you haven’t had a single good idea in a month.',
    choices: [
      { label: 'Go for a long walk', run: (c) => { fx(c, { stress: -3, happiness: 2 }); perf(c, c.rng.chance(0.6) ? 6 : 0); return 'I walked for three hours without my phone. The idea arrived halfway up a hill.'; } },
      { label: 'Grind it out', run: (c) => { fx(c, { stress: 5 }); perf(c, 3); return 'I sat at the desk every day until something came. It wasn’t my best, but it was done.'; } },
      { label: 'Ask for an extension', run: (c) => { perf(c, -3); return 'I asked for another week. They gave it, with a sigh.'; } },
    ] },

  // ================================================================ love & partners
  { id: 'e3_anniversary', title: 'Anniversary', cat: 'love', min: 18, cooldown: 3, weight: 2, when: partnered,
    who: partner,
    text: (c) => `It’s your anniversary with ${O(c).first}. You remembered — just.`,
    choices: [
      { label: 'Book somewhere special', lock: afford(200), run: (c) => { spend(c, 200, 'Love', 'Anniversary dinner'); like(c, 8, 'took me somewhere special for our anniversary', 5); fx(c, { happiness: 4 }); return `I booked the restaurant from our first date. ${O(c).first} was speechless.`; } },
      { label: 'Cook at home', run: (c) => { like(c, 5, 'cooked for our anniversary', 3); fx(c, { happiness: 3 }); return 'I cooked dinner and we ate it on the floor of the living room, like we did in our first flat.'; } },
      { label: 'Write a letter', run: (c) => { like(c, 7, 'wrote me a letter for our anniversary', 6); return `I wrote ${O(c).first} a letter about everything I love about us. ${cap(heShe(O(c)))} keeps it in a drawer.`; } },
    ] },
  { id: 'e3_partner_snore', title: 'The Snoring', cat: 'love', min: 20, cooldown: 4, weight: 2, when: partnered,
    who: partner,
    text: (c) => `${O(c).first} has started snoring like a chainsaw. You haven’t slept properly in weeks.`,
    choices: [
      { label: 'Buy earplugs', run: (c) => { spend(c, 15, 'Health', 'Earplugs'); fx(c, { health: 2 }); return 'Earplugs. Problem solved. Romance survives.'; } },
      { label: 'Suggest seeing a doctor', run: (c) => { like(c, 2); fx(c, { karma: 1 }); return `${O(c).first} saw the doctor. It was something fixable, and now we both sleep.`; } },
      { label: 'Move to the spare room', run: (c) => { like(c, -4); fx(c, { health: 3 }); return 'I moved to the spare room. Better sleep; slightly sad.'; } },
    ] },
  { id: 'e3_moving_in', title: 'Moving In Together', cat: 'love', min: 19, cooldown: 6, weight: 2, when: (c) => !!c.p.partnerId && !c.p.spouseId,
    who: partner,
    text: (c) => `${O(c).first} has asked whether you should move in together.`,
    choices: [
      { label: '“Yes!”', run: (c) => { like(c, 8, 'said yes to moving in', 6); fx(c, { happiness: 5 }); return `We found a place together. Arguing about where the sofa goes is somehow romantic.`; } },
      { label: '“Not yet.”', run: (c) => { like(c, -5); return `I said I wasn’t ready yet. ${O(c).first} said ${heShe(O(c))} understood, and looked hurt.`; } },
    ] },
  { id: 'e3_in_laws', title: 'The In-Laws', cat: 'family', min: 20, cooldown: 4, weight: 2, when: (c) => !!c.p.spouseId,
    who: partner,
    text: (c) => `${O(c).first}’s parents are coming for Sunday lunch. Last time, ${hisHer(O(c))} mother criticised the gravy.`,
    choices: [
      { label: 'Go all out', run: (c) => { like(c, 4); fx(c, { stress: 3 }); return c.rng.chance(0.6) ? 'Roast, three veg, homemade gravy. Not one criticism. A triumph.' : 'I went all out. The gravy was criticised again.'; } },
      { label: 'Book a restaurant', lock: afford(180), run: (c) => { spend(c, 180, 'Food', 'Lunch with the in-laws'); like(c, 3); return 'I booked a restaurant. Nobody could criticise my gravy.'; } },
      { label: 'Let your partner handle it', run: (c) => { like(c, -3); return `${O(c).first} handled it. I was “very busy” in the garden.`; } },
    ] },
  { id: 'e3_partner_job_offer', title: 'A Job Far Away', cat: 'love', min: 22, max: 60, cooldown: 8, weight: 1, when: partnered,
    who: partner,
    text: (c) => `${O(c).first} has been offered ${hisHer(O(c))} dream job — in another city.`,
    choices: [
      { label: 'Move together', run: (c) => { like(c, 10, 'moved city for my dream job', 8); fx(c, { stress: 5, happiness: 2 }); return `We packed up and moved. ${O(c).first} has never been happier at work.`; } },
      { label: 'Try long distance', run: (c) => { like(c, 2); fx(c, { stress: 4, happiness: -2 }); return 'We tried long distance. Weekends together, weekdays on the phone. Hard, but we’re managing.'; } },
      { label: 'Ask them not to take it', run: (c) => { like(c, -10, 'asked me to turn down my dream job', -6); return `${O(c).first} turned it down. ${cap(heShe(O(c)))} says it’s fine. It isn’t, quite.`; } },
    ] },
  { id: 'e3_ex_text', title: 'A Message from an Ex', cat: 'love', min: 18, cooldown: 5, weight: 1, when: (c) => mob(c) !== 'landline' && affairsOn(c.s),
    who: (c) => rel(c, ['ex']),
    text: (c) => `A message from ${O(c).first}, your ex: “Hey. Been thinking about you. Drink sometime?”`,
    choices: [
      { label: 'Ignore it', run: (c) => { fx(c, { discipline: 2 }); return 'I left it on read. Some doors are shut for a reason.'; } },
      { label: 'Meet up as friends', run: (c) => { if (partnered(c)) { const pt = partner(c); if (pt && c.rng.chance(0.3)) feel(c.s, pt, c.p, -8, -8, 0, { t: 'met up with an ex', w: -4 }); } fx(c, { happiness: 2 }); return 'We met for a coffee. It was nice, and a bit sad, and that was that.'; } },
      { label: 'Reply kindly but no', run: (c) => { fx(c, { karma: 2 }); return 'I wrote back that I hope they’re well, but no.'; } },
    ] },

  // ================================================================ parenting
  { id: 'e3_kid_sleep', title: 'Three A.M.', cat: 'parenting', min: 18, cooldown: 2, weight: 3, when: kidsUnder(2),
    text: () => 'The baby has been awake since two. You have work in five hours.',
    choices: [
      { label: 'Walk them round the house', run: (c) => { fx(c, { health: -2, stress: 4, karma: 2 }); return 'I walked the hallway humming until the sun came up. Somewhere around five, the baby slept on my shoulder.'; } },
      { label: 'Take turns with your partner', lock: (c) => (partnered(c) ? undefined : 'You’re doing this on your own.'), run: (c) => { const pt = partner(c); if (pt) feel(c.s, pt, c.p, 4); fx(c, { stress: 2 }); return 'We took shifts. Teamwork, of the most exhausted kind.'; } },
    ] },
  { id: 'e3_kid_school_run', title: 'The School Run', cat: 'parenting', min: 20, cooldown: 2, weight: 2,
    who: (c) => kidUnder(c, 11, 5),
    text: (c) => `${O(c).first} can’t find ${hisHer(O(c))} other shoe, the car keys are missing, and the bell goes in ten minutes.`,
    choices: [
      { label: 'Stay calm and find the shoe', run: (c) => { like(c, 3); fx(c, { stress: 2 }); return 'Found the shoe in the fridge. Don’t ask. We made it with a minute to spare.'; } },
      { label: 'Shout', run: (c) => { like(c, -3); fx(c, { stress: 4 }); return 'I shouted, everyone cried, and we were late anyway.'; } },
    ] },
  { id: 'e3_kid_homework', title: 'Homework Help', cat: 'parenting', min: 25, cooldown: 2, weight: 2,
    who: (c) => kidUnder(c, 16, 7),
    text: (c) => `${O(c).first} needs help with ${hisHer(O(c))} maths homework. You do not remember how to do long division.`,
    choices: [
      { label: 'Work it out together', run: (c) => { like(c, 5, 'helped me with my homework', 3); fx(c, { smarts: 2 }); return 'We worked it out together from a video. I learned it properly for the first time.'; } },
      { label: '“Ask your teacher.”', run: (c) => { like(c, -2); return '“Ask your teacher tomorrow.” Not my finest parenting.'; } },
    ] },
  { id: 'e3_kid_first_day', title: 'The First Day', cat: 'parenting', min: 22, cooldown: 3, weight: 3,
    who: (c) => kidUnder(c, 6, 4),
    text: (c) => `${O(c).first} starts school today, in a uniform that’s slightly too big.`,
    choices: [
      { label: 'Take a photo at the door', run: (c) => { like(c, 4, 'took my photo on the first day of school', 4); fx(c, { happiness: 4 }); return `I took the photo by the front door. ${O(c).first} walked in without looking back. I cried in the car.`; } },
      { label: 'Stay until they settle', run: (c) => { like(c, 5); return 'I stayed in the playground until the bell. Then I went to work, and checked my phone every ten minutes.'; } },
    ] },
  { id: 'e3_kid_screen_time', title: 'Screen Time', cat: 'parenting', min: 25, cooldown: 3, weight: 2, when: phoneEra,
    who: (c) => kidUnder(c, 15, 6),
    text: (c) => `${O(c).first} has been on a tablet for five hours today.`,
    choices: [
      { label: 'Set firm limits', run: (c) => { like(c, -3); const k = O(c); stat(k, 'smarts', 2); return 'One hour a day, then outside. There were tantrums for a week. Then they found the garden.'; } },
      { label: 'Play the game with them', run: (c) => { like(c, 6, 'played my video game with me', 4); return 'I sat down and played with them. I was terrible. They loved it.'; } },
      { label: 'Let it slide', run: () => 'I let it slide. It’s been a long week for everyone.' },
    ] },
  { id: 'e3_kid_pet_request', title: '“Can We Get a Dog?”', cat: 'parenting', min: 25, cooldown: 4, weight: 2,
    who: (c) => kidUnder(c, 14, 5),
    text: (c) => `${O(c).first} has made a slideshow presentation about why the family should get a dog.`,
    choices: [
      { label: 'Be impressed and say yes', lock: afford(300), run: (c) => { spend(c, 300, 'Pets', 'A rescue dog'); like(c, 10, 'said yes to the dog', 8); fx(c, { happiness: 3 }); return 'The presentation was very persuasive. We adopted a rescue dog called Biscuit.'; } },
      { label: 'Say “when you’re older”', run: (c) => { like(c, -4); return '“When you’re older.” The slideshow will be updated annually.'; } },
    ] },
  { id: 'e3_teen_child_trouble', title: 'A Call from School', cat: 'parenting', min: 30, cooldown: 3, weight: 2, when: (c) => substancesOn(c.s) && since(2014)(c),
    who: (c) => kidUnder(c, 18, 12),
    text: (c) => `The head teacher has rung. ${O(c).first} was caught vaping in the toilets.`,
    choices: [
      { label: 'Talk honestly about it', run: (c) => { like(c, 3); return 'We talked, properly. I told them about my own mistakes at that age. I think it landed.'; } },
      { label: 'Ground them for a month', run: (c) => { like(c, -6); return 'Grounded for a month. They didn’t speak to me for most of it.'; } },
    ] },
  { id: 'e3_kid_leaves_home', title: 'An Empty Room', cat: 'parenting', min: 36, cooldown: 3, weight: 3,
    who: (c) => { const ks = c.p.children.map((id) => c.s.people[id]).filter((k): k is Person => !!k && k.alive && c.s.year - k.birthYear === 18); return ks.length ? c.rng.pick(ks) : undefined; },
    text: (c) => `${O(c).first} is leaving home. The car is packed.`,
    choices: [
      { label: 'Hug them and let them go', run: (c) => { like(c, 6, 'let me go with a hug', 6); fx(c, { happiness: -3 }); return `I hugged ${O(c).first} for a long time, and waved until the car turned the corner. The house is very quiet.`; } },
      { label: 'Pack them a food parcel', run: (c) => { spend(c, 80, 'Family', 'Food parcel'); like(c, 5); return 'I packed enough food for a month. They rang a week later asking how to cook pasta.'; } },
    ] },

  // ================================================================ money
  { id: 'e3_boiler', title: 'The Boiler', cat: 'money', min: 20, cooldown: 6, weight: 2, when: owns,
    text: () => 'The boiler has died. In January.',
    choices: [
      { label: 'Replace it', lock: afford(2800), run: (c) => { spend(c, 2800, 'Home', 'New boiler'); fx(c, { stress: 3 }); return 'A new boiler. Painful, but warm.'; } },
      { label: 'Patch it up', run: (c) => { spend(c, 250, 'Home', 'Boiler repair'); if (c.rng.chance(0.5)) return 'The repair held. For now.'; fx(c, { health: -2, happiness: -3 }); return 'The repair lasted three weeks. Cold showers until spring.'; } },
    ] },
  { id: 'e3_landlord_sells', title: 'Notice to Quit', cat: 'home', min: 18, cooldown: 6, weight: 1, when: rents,
    text: () => 'Your landlord is selling the flat. You have two months to find somewhere else.',
    choices: [
      { label: 'Look for something similar', run: (c) => { spend(c, 400, 'Home', 'Moving costs'); fx(c, { stress: 5 }); return 'Two months of viewings. I found somewhere — a bit smaller, a bit dearer.'; } },
      { label: 'Ask to buy it yourself', lock: afford(20000), run: (c) => { fx(c, { stress: 3 }); return c.rng.chance(0.3) ? 'I asked. The landlord was tempted, but took a higher offer.' : 'I asked. They wanted far more than I could borrow.'; } },
    ] },
  { id: 'e3_subscription_creep', title: 'Subscriptions', cat: 'money', min: 18, cooldown: 5, weight: 2, when: since(2012),
    text: () => 'You’ve just noticed you’re paying for seven streaming services, a meal kit and a gym you never visit.',
    choices: [
      { label: 'Cancel the lot', run: (c) => { earn(c, 400, 'Savings', 'Cancelled subscriptions'); fx(c, { discipline: 3 }); return 'I cancelled everything I hadn’t used in a month. Saved a fortune.'; } },
      { label: 'Keep them — you might watch something', run: (c) => { spend(c, 200, 'Entertainment', 'Subscriptions'); return 'I kept them. There is definitely a documentary I’ll get round to.'; } },
    ] },
  { id: 'e3_parking_fine', title: 'Parking Ticket', cat: 'money', min: 17, cooldown: 3, weight: 2, when: (c) => c.p.licenses.includes('driver'),
    text: () => 'A parking ticket. You were four minutes over.',
    choices: [
      { label: 'Pay it', run: (c) => { spend(c, 70, 'Fines', 'Parking ticket'); return 'I paid it. Four minutes.'; } },
      { label: 'Appeal', run: (c) => { if (c.rng.chance(0.35)) { fx(c, { confidence: 3 }); return 'I appealed — the sign was hidden behind a tree. Cancelled.'; } spend(c, 140, 'Fines', 'Parking ticket (doubled)'); return 'Appeal refused. The fine doubled.'; } },
    ] },
  { id: 'e3_friend_borrow', title: 'Can I Borrow…', cat: 'money', min: 18, cooldown: 5, weight: 2,
    who: (c) => rel(c, ['friend', 'bestfriend']),
    text: (c) => `${O(c).first} needs to borrow ${M(c, $(c, 500))} until the end of the month.`,
    choices: [
      { label: 'Lend it', lock: afford(500), run: (c) => { spend(c, 500, 'Loans to friends', `Lent to ${O(c).first}`); if (c.rng.chance(0.6)) { earn(c, 500, 'Loans to friends', `${O(c).first} paid me back`); like(c, 6, 'lent me money when I needed it', 5); return `${O(c).first} paid me back on the 30th, to the day.`; } like(c, 2); return `${O(c).first} never paid it back, and neither of us mentions it.`; } },
      { label: 'Say no', run: (c) => { like(c, -5); return 'I said no. Money and friendship don’t mix — but it was awkward.'; } },
    ] },
  { id: 'e3_pension_letter', title: 'Your Pension', cat: 'money', min: 30, max: 55, cooldown: 8, weight: 2, when: employed,
    text: () => 'A letter about your pension says that at this rate you’ll retire on rather less than you’d like.',
    choices: [
      { label: 'Pay in more each month', run: (c) => { const n = Math.round(Math.max(0, c.p.cash) * 0.08); c.p.cash -= n; c.p.savings += n; fx(c, { discipline: 3, stress: -1 }); return `I raised my contributions and moved ${M(c, n)} into savings. Boring and sensible.`; } },
      { label: 'Worry about it later', run: (c) => { fx(c, { stress: 2 }); return 'I put the letter in a drawer. Future me can deal with it.'; } },
    ] },
  { id: 'e3_scratch_card', title: 'A Scratch Card', cat: 'money', min: 18, cooldown: 4, weight: 1, when: (c) => c.s.opts.gambling !== false,
    text: () => 'There’s a scratch card by the till. It’s a rollover week.',
    choices: [
      { label: 'Buy one', run: (c) => { spend(c, 2, 'Gambling', 'Scratch card'); if (c.rng.chance(0.03)) { const n = earn(c, 1000, 'Gambling', 'Scratch card win'); fx(c, { happiness: 8 }); return `I scratched it in the car park and won ${M(c, n)}!`; } return 'I scratched it in the car park. Nothing. As usual.'; } },
      { label: 'Not today', run: () => 'Not today.' },
    ] },

  // ================================================================ health
  { id: 'e3_dentist', title: 'The Dentist', cat: 'health', min: 6, cooldown: 3, weight: 2,
    text: () => 'Your dentist appointment is tomorrow. You haven’t been flossing.',
    choices: [
      { label: 'Floss furiously tonight', run: (c) => { fx(c, { health: 1 }); return 'I flossed until my gums bled. The dentist could tell anyway.'; } },
      { label: 'Go and be honest', run: (c) => { if (c.rng.chance(0.3)) { ill(c, 'dentalcavity', 30); return 'One small filling. The lecture was the worst part.'; } return 'All clear. The dentist gave me a look, though.'; } },
      { label: 'Cancel', run: (c) => { if (c.rng.chance(0.3)) ill(c, 'dentalcavity', 40); return 'I cancelled. I’ll go next year.'; } },
    ] },
  { id: 'e3_back_twinge', title: 'Your Back Goes', cat: 'health', min: 28, cooldown: 4, weight: 2,
    text: () => 'You bent down to pick up a sock and your back went. You are now lying on the floor.',
    choices: [
      { label: 'See a physio', lock: afford(150), run: (c) => { spend(c, 150, 'Health', 'Physiotherapy'); fx(c, { health: 2 }); return 'Six physio sessions and some exercises I actually did. Fixed.'; } },
      { label: 'Wait for it to pass', run: (c) => { if (c.rng.chance(0.4)) ill(c, 'backpain', 30); fx(c, { happiness: -2 }); return 'I lay on the floor for two days. It got better, mostly.'; } },
    ] },
  { id: 'e3_eye_test', title: 'Squinting', cat: 'health', min: 10, cooldown: 6, weight: 2, when: (c) => !c.p.conditions.some((x) => x.id === 'poorvision'),
    text: () => 'You’ve started squinting at signs and holding your phone further away.',
    choices: [
      { label: 'Get your eyes tested', run: (c) => { if (c.rng.chance(0.6)) { spend(c, 120, 'Health', 'Glasses'); fx(c, { looks: c.rng.chance(0.5) ? 2 : -1 }); return 'I needed glasses. The world is now in high definition. Trees have leaves!'; } return 'My eyes were fine. Just tired.'; } },
      { label: 'Ignore it', run: (c) => { ill(c, 'poorvision', 25); return 'I kept squinting. Headaches followed.'; } },
    ] },
  { id: 'e3_burnout_warning', title: 'Running on Empty', cat: 'health', min: 22, max: 70, cooldown: 4, weight: (c) => (c.p.ext.stress > 70 ? 6 : 0), when: employed,
    text: () => 'You haven’t had a day off in months. You cried in the car park this morning and you’re not sure why.',
    choices: [
      { label: 'Book a week off', run: (c) => { fx(c, { stress: -15, happiness: 5 }); perf(c, -2); return 'I booked a week off and switched my phone off. I slept for most of it, and it helped.'; } },
      { label: 'Talk to a doctor', run: (c) => { fx(c, { stress: -10 }); return 'I went to the doctor and said it out loud. It turns out this is common, and there’s help.'; } },
      { label: 'Push through', run: (c) => { fx(c, { stress: 6, health: -4 }); if (c.rng.chance(0.4)) ill(c, 'burnout', 50); return 'I pushed through. It caught up with me.'; } },
    ] },
  { id: 'e3_sun', title: 'Sunburn', cat: 'health', min: 4, cooldown: 3, weight: 1,
    text: () => 'A heatwave, and you fell asleep in the garden. You are now the colour of a tomato.',
    choices: [
      { label: 'Aloe vera and regret', run: (c) => { fx(c, { health: -2, looks: -1 }); return 'Two days of aloe vera and lying very still. Lesson learned.'; } },
      { label: 'Ignore it', run: (c) => { fx(c, { health: -3 }); if (c.rng.chance(0.03)) ill(c, 'cancer_skin', 15); return 'It peeled for a week.'; } },
    ] },
  { id: 'e3_health_check', title: 'The Health Check', cat: 'health', min: 40, cooldown: 5, weight: 2,
    text: () => 'Your doctor has invited you for a routine health check.',
    choices: [
      { label: 'Go', run: (c) => { for (const x of c.p.conditions) x.diagnosed = true; fx(c, { health: 2 }); return c.p.conditions.length ? 'I went. They picked up a couple of things early and gave me a plan.' : 'I went. Blood pressure fine, cholesterol fine. Keep doing what you’re doing.'; } },
      { label: 'Skip it', run: () => 'I didn’t go. I feel fine.' },
    ] },
  { id: 'e3_quit_smoking', title: 'Giving Up', cat: 'health', min: 18, cooldown: 4, weight: (c) => (c.p.habits?.nicotine ? 4 : 0), when: (c) => substancesOn(c.s) && !!c.p.habits?.nicotine,
    text: () => 'You coughed for a full minute climbing the stairs this morning.',
    choices: [
      { label: 'Quit with patches', lock: afford(100), run: (c) => { spend(c, 100, 'Health', 'Nicotine patches'); if (c.rng.chance(0.45)) { delete c.p.habits!.nicotine; fx(c, { health: 5, happiness: 2 }); return 'Patches, then nothing. Three months without a cigarette. I can taste food again.'; } fx(c, { stress: 4 }); return 'I lasted eleven days.'; } },
      { label: 'Cut down', run: (c) => { fx(c, { health: 1 }); return 'I cut down to five a day. Then seven. Then ten.'; } },
    ] },

  // ================================================================ social & neighbourhood
  { id: 'e3_book_club', title: 'Book Club', cat: 'social', min: 25, cooldown: 5, weight: 2,
    text: () => 'A neighbour has invited you to join their monthly book club.',
    choices: [
      { label: 'Join, read the books', run: (c) => { fx(c, { smarts: 4, happiness: 3 }); const o = fresh(c, 30, 75, 'friend', 'friend', 55); return `I joined and read every book. ${o.first} and I argue about endings every month.`; } },
      { label: 'Join for the wine', lock: (c) => (substancesOn(c.s) ? undefined : 'Off in your content settings.'), run: (c) => { fx(c, { happiness: 4 }); return 'I joined. I have read none of the books. It’s my favourite night of the month.'; } },
      { label: 'Decline politely', run: () => 'I said I didn’t have time. I do, a bit.' },
    ] },
  { id: 'e3_street_party', title: 'Street Party', cat: 'social', min: 5, cooldown: 6, weight: 2,
    text: () => 'The street is closed for a party. Bunting, trestle tables and someone’s uncle on a barbecue.',
    choices: [
      { label: 'Bring a dish and stay all day', run: (c) => { fx(c, { happiness: 5, karma: 2 }); fresh(c, 20, 80, 'friend', 'friend', 45); return 'I brought a cake and stayed until the last song. I know everyone’s names now.'; } },
      { label: 'Pop out for an hour', run: (c) => { fx(c, { happiness: 2 }); return 'I popped out, ate a burger and said hello. Nice.'; } },
    ] },
  { id: 'e3_lost_friend', title: 'Drifting Apart', cat: 'social', min: 20, cooldown: 5, weight: 2,
    who: (c) => rel(c, ['friend', 'bestfriend'], (o) => (c.p.rels[o.id]?.aff ?? 0) < 45),
    text: (c) => `You realise you haven’t spoken to ${O(c).first} in over a year.`,
    choices: [
      { label: 'Call them now', run: (c) => { like(c, 10, 'rang me out of the blue', 5); fx(c, { happiness: 4 }); return `I rang ${O(c).first}. We talked for two hours like no time had passed.`; } },
      { label: 'Let it fade', run: (c) => { like(c, -5); return 'Some friendships are for a season. I let it go.'; } },
    ] },
  { id: 'e3_charity_run', title: 'The Charity Run', cat: 'social', min: 16, max: 75, cooldown: 5, weight: 2,
    text: () => 'A friend is running 10K for charity and wants you to run it with them.',
    choices: [
      { label: 'Train and run it', run: (c) => { fx(c, { fitness: 6, karma: 4, confidence: 3 }); return 'Eight weeks of training. I finished in under an hour and raised money for the hospice.'; } },
      { label: 'Sponsor them instead', run: (c) => { spend(c, 30, 'Charity', 'Sponsorship'); fx(c, { karma: 2 }); return 'I sponsored them and stood at the finish line with a sign.'; } },
    ] },
  { id: 'e3_neighbour_parcel', title: 'The Neighbour’s Parcel', cat: 'home', min: 18, cooldown: 4, weight: 2, when: (c) => webEra(c) && !atHome(c),
    text: () => 'The courier left your neighbour’s parcel with you. It’s been three days and they haven’t collected it.',
    choices: [
      { label: 'Take it round', run: (c) => { fx(c, { karma: 2 }); const o = fresh(c, 25, 80, 'friend', 'friend', 40); return `I took it round. ${o.first} invited me in for a cup of tea.`; } },
      { label: 'Wait for them', run: () => 'I left it by the door. They came for it eventually.' },
    ] },
  { id: 'e3_found_kitten', title: 'A Kitten in the Rain', cat: 'pets', min: 8, cooldown: 8, weight: 1,
    text: () => 'There is a tiny, soaking kitten mewing under a parked car.',
    choices: [
      { label: 'Take it to the vet', run: (c) => { spend(c, 60, 'Pets', 'Vet check'); fx(c, { karma: 5, happiness: 3 }); return 'I took it to the vet. It had no chip; the rescue centre found it a family within a week.'; } },
      { label: 'Leave it', run: (c) => { fx(c, { karma: -3 }); return 'I walked on. I thought about it all evening.'; } },
    ] },
  { id: 'e3_power_outage', title: 'Blackout', cat: 'home', min: 4, cooldown: 6, weight: 1,
    text: () => 'The power has gone off across the whole street. It’s dark and it might be hours.',
    choices: [
      { label: 'Candles and board games', run: (c) => { fx(c, { happiness: 4 }); return 'Candles, a board game nobody remembered the rules of, and a lot of laughing.'; } },
      { label: 'Go to bed early', run: (c) => { fx(c, { health: 2 }); return 'I went to bed at eight. Best sleep in months.'; } },
    ] },
  { id: 'e3_snow_day', title: 'Snow Day', cat: 'random', min: 4, cooldown: 4, weight: 1,
    text: () => 'Heavy snow overnight. Everything is closed.',
    choices: [
      { label: 'Build a snowman', run: (c) => { fx(c, { happiness: 5, fitness: 1 }); return 'I built a snowman with a carrot nose and a scarf. It lasted four days.'; } },
      { label: 'Go sledging', run: (c) => { if (c.rng.chance(0.1)) { ill(c, 'sprain', 30); return 'I went sledging, hit a tree and sprained my wrist. Still worth it.'; } fx(c, { happiness: 6 }); return 'Sledging until my hands went numb. Brilliant.'; } },
      { label: 'Stay in by the fire', run: (c) => { fx(c, { stress: -3 }); return 'Blankets, hot chocolate and a film. Perfect.'; } },
    ] },
  { id: 'e3_wrong_number', title: 'Wrong Number', cat: 'random', min: 12, cooldown: 6, weight: 1,
    text: (c) => `Your ${mob(c)} rings. A stranger is very upset that you’re not “Gary”.`,
    choices: [
      { label: 'Help them find Gary', run: (c) => { fx(c, { karma: 2 }); return 'We worked out that Gary had changed his number. They found him. I felt oddly proud.'; } },
      { label: 'Pretend to be Gary', run: (c) => { fx(c, { happiness: 2, karma: -1 }); return 'I was Gary for three minutes. Gary owes someone a lawnmower.'; } },
    ] },
  { id: 'e3_traffic_jam', title: 'Gridlock', cat: 'random', min: 17, cooldown: 4, weight: 1, when: (c) => c.p.licenses.includes('driver'),
    text: () => 'There’s been an accident on the motorway. You haven’t moved in an hour.',
    choices: [
      { label: 'Sing along to the radio', run: (c) => { fx(c, { happiness: 2 }); return 'I sang my way through a whole album. The man in the next car joined in.'; } },
      { label: 'Fume', run: (c) => { fx(c, { stress: 4 }); return 'I fumed for two hours and arrived furious.'; } },
    ] },
  { id: 'e3_good_samaritan', title: 'Someone Collapses', cat: 'random', min: 14, cooldown: 8, weight: 1,
    text: () => 'A man has collapsed on the pavement in front of you. People are walking round him.',
    choices: [
      { label: 'Stop and help', run: (c) => { fx(c, { karma: 8, confidence: 3 }); return 'I knelt down, put him in the recovery position and called an ambulance. The paramedics said I did everything right.'; } },
      { label: 'Call for help and stay', run: (c) => { fx(c, { karma: 6 }); return 'I called an ambulance and stayed with him until it came.'; } },
      { label: 'Walk on', run: (c) => { fx(c, { karma: -6, happiness: -2 }); return 'I walked on like everyone else. I still think about him.'; } },
    ] },
  { id: 'e3_viral_review', title: 'A Bad Review', cat: 'random', min: 16, cooldown: 6, weight: 1, when: socialEra,
    text: () => 'A restaurant gave you food poisoning. You could leave a review.',
    choices: [
      { label: 'Write a fair review', run: (c) => { fx(c, { karma: 1 }); return 'I wrote a calm, honest review. The owner replied, apologised and offered a free meal.'; } },
      { label: 'Write a savage review', run: (c) => { fx(c, { karma: -2, happiness: 2 }); if (c.rng.chance(0.2)) { fx(c, { fame: 3 }); return 'My review was so savage it went viral. Fifteen minutes of fame, mostly about the word “gelatinous”.'; } return 'I wrote a savage review. It felt great for about an hour.'; } },
    ] },
  { id: 'e3_power_tool', title: 'DIY', cat: 'home', min: 20, cooldown: 4, weight: 2, when: owns,
    text: () => 'You’ve decided to put up some shelves yourself. How hard can it be?',
    choices: [
      { label: 'Watch a video and do it properly', run: (c) => { fx(c, { confidence: 3 }); c.p.skills.diy = (c.p.skills.diy ?? 0) + 6; return 'I measured twice and drilled once. The shelves are perfectly level. I keep looking at them.'; } },
      { label: 'Eyeball it', run: (c) => { if (c.rng.chance(0.4)) { spend(c, 200, 'Home', 'Plasterer'); return 'I drilled through a pipe. A plumber, a plasterer and a long weekend later, there are still no shelves.'; } return 'The shelves are slightly wonky. I tell people it’s a design choice.'; } },
      { label: 'Pay someone', lock: afford(150), run: (c) => { spend(c, 150, 'Home', 'Handyman'); return 'I paid someone. It took them twenty minutes.'; } },
    ] },
  { id: 'e3_garden', title: 'The Garden', cat: 'home', min: 25, cooldown: 4, weight: 2, when: owns,
    text: () => 'Spring has arrived, and so have the weeds.',
    choices: [
      { label: 'Grow vegetables', run: (c) => { fx(c, { health: 2, happiness: 3 }); c.p.skills.gardening = (c.p.skills.gardening ?? 0) + 6; return 'I grew tomatoes, courgettes and more runner beans than any family could eat.'; } },
      { label: 'Plant flowers for the bees', run: (c) => { fx(c, { happiness: 3, karma: 2 }); return 'Lavender, foxgloves and a wildflower patch. The garden hums all summer.'; } },
      { label: 'Pave it over', run: (c) => { spend(c, 900, 'Home', 'Paving'); fx(c, { karma: -1 }); return 'I paved it. No more weeding. No more anything.'; } },
    ] },

  // ================================================================ later life
  { id: 'e3_retirement_hobby', title: 'Time on Your Hands', cat: 'life', min: 62, cooldown: 6, weight: 2, when: (c) => !employed(c),
    text: () => 'Retirement has given you more time than you know what to do with.',
    choices: [
      { label: 'Take up painting', run: (c) => { fx(c, { happiness: 5, smarts: 1 }); c.p.skills.painting = (c.p.skills.painting ?? 0) + 10; return 'I joined a watercolour class. My lakes are getting quite good; my people still look like potatoes.'; } },
      { label: 'Volunteer', run: (c) => { fx(c, { happiness: 4, karma: 6 }); return 'Two days a week at the food bank. I’ve never felt more useful.'; } },
      { label: 'Travel', lock: afford(2000), run: (c) => { spend(c, 2000, 'Travel', 'Retirement trip'); fx(c, { happiness: 7 }); return 'I finally took the trip I’d talked about for forty years.'; } },
      { label: 'Join a walking group', run: (c) => { fx(c, { fitness: 4, happiness: 3 }); fresh(c, 60, 80, 'friend', 'friend', 55); return 'A walking group every Tuesday — ten miles and a pub lunch.'; } },
    ] },
  { id: 'e3_grandchild_born', title: 'A Grandchild', cat: 'family', min: 40, cooldown: 2, weight: 4,
    when: (c) => c.p.children.some((id) => c.s.people[id]?.children.some((g) => c.s.people[g]?.birthYear === c.s.year)),
    text: () => 'Your child has had a baby. You are a grandparent.',
    choices: [
      { label: 'Visit straight away', run: (c) => { fx(c, { happiness: 8 }); return 'I drove through the night. Holding my grandchild for the first time, I understood my own parents a little better.'; } },
      { label: 'Send a gift and give them space', run: (c) => { spend(c, 100, 'Gifts', 'For the new baby'); fx(c, { happiness: 5 }); return 'I sent a hand-knitted blanket and waited to be invited. They invited me the next week.'; } },
    ] },
  { id: 'e3_tech_help', title: 'The New Phone', cat: 'life', min: 65, cooldown: 4, weight: 2, when: phoneEra,
    text: () => 'Your new phone keeps asking for a password you never set.',
    choices: [
      { label: 'Ask a grandchild', run: (c) => { const g = rel(c, ['grandchild']); if (g) feel(c.s, g, c.p, 4); fx(c, { happiness: 2 }); return 'My grandchild fixed it in eleven seconds and showed me how to send a thumbs-up.'; } },
      { label: 'Figure it out yourself', run: (c) => { fx(c, { smarts: 3, stress: 3 }); return 'Three hours and one helpline later, I did it myself. I am now unstoppable.'; } },
    ] },
  { id: 'e3_old_letters', title: 'Old Letters', cat: 'life', min: 55, once: true, weight: 2,
    text: () => 'Clearing out a cupboard, you’ve found a box of old letters and photographs.',
    choices: [
      { label: 'Read them all', run: (c) => { fx(c, { happiness: 3, stress: -2 }); return 'I sat on the floor all afternoon reading them. I laughed and I cried. So many people I loved.'; } },
      { label: 'Scan them for the family', run: (c) => { fx(c, { happiness: 2, karma: 2 }); return 'I scanned every photo and sent them to the family. My children had never seen most of them.'; } },
    ] },
  { id: 'e3_downsizing_talk', title: 'Too Many Stairs', cat: 'life', min: 70, cooldown: 6, weight: 2, when: owns,
    text: () => 'The stairs are getting harder. Your family has started dropping hints about a bungalow.',
    choices: [
      { label: 'Consider it', run: (c) => { fx(c, { stress: 2 }); return 'I agreed to look. Leaving the house where I raised a family won’t be easy.'; } },
      { label: '“I’m not going anywhere.”', run: (c) => { fx(c, { confidence: 3 }); return 'I told them they’d carry me out of this house. They stopped dropping hints.'; } },
    ] },
  { id: 'e3_old_friend_funeral', title: 'A Funeral', cat: 'life', min: 60, cooldown: 4, weight: 2, when: (c) => hardOn(c.s),
    text: () => 'Another old friend has died. The funeral is on Thursday.',
    choices: [
      { label: 'Go and speak', run: (c) => { fx(c, { happiness: -4, karma: 3 }); return 'I spoke at the funeral about the summer we hitch-hiked to the coast. People laughed. It felt right.'; } },
      { label: 'Go quietly', run: (c) => { fx(c, { happiness: -3 }); return 'I sat at the back and said goodbye quietly.'; } },
    ] },
  { id: 'e3_memory_slip', title: 'Where Are the Keys?', cat: 'health', min: 68, cooldown: 4, weight: 2,
    text: () => 'You’ve lost your keys again. They were in your hand.',
    choices: [
      { label: 'Laugh about it', run: (c) => { fx(c, { happiness: 1 }); return 'In my hand all along. I laughed at myself for a full minute.'; } },
      { label: 'Do puzzles every day', run: (c) => { fx(c, { smarts: 3 }); return 'I started doing the crossword and a sudoku every morning. Sharp as ever.'; } },
    ] },

  // ================================================================ world & era
  { id: 'e3_y2k', title: 'The Millennium Bug', cat: 'world', min: 10, once: true, weight: 20, when: (c) => c.s.year === 1999,
    text: () => 'The news says computers might stop working at midnight on New Year’s Eve, when 99 becomes 00.',
    choices: [
      { label: 'Stock up on tins', run: (c) => { spend(c, 80, 'Food', 'Millennium supplies'); return 'I bought forty tins of beans. At midnight the lights stayed on. I ate beans until March.'; } },
      { label: 'Party like it’s 1999', run: (c) => { fx(c, { happiness: 6 }); return 'I partied like it was 1999, because it was. Nothing broke.'; } },
    ] },
  { id: 'e3_first_email', title: 'You’ve Got Mail', cat: 'world', min: 12, once: true, weight: 6, when: (c) => c.s.year >= 1996 && c.s.year <= 2002,
    text: () => 'A friend has set you up with your first email address. You need to choose a name.',
    choices: [
      { label: 'Something sensible', run: (c) => { fx(c, { smarts: 1 }); return `I chose ${c.p.first.toLowerCase()}.${c.p.last.toLowerCase().replace(/[^a-z]/g, '')}. Still using it.`; } },
      { label: 'Something you’ll regret', run: (c) => { fx(c, { happiness: 3 }); return 'I chose an address with “sk8r” and three exclamation marks in it. It is still on my CV.'; } },
    ] },
  { id: 'e3_smartphone_arrives', title: 'The Smartphone', cat: 'world', min: 14, once: true, weight: 6, when: (c) => c.s.year >= 2008 && c.s.year <= 2012,
    text: () => 'Everyone is getting a smartphone with a touch screen and apps.',
    choices: [
      { label: 'Get one', lock: afford(400), run: (c) => { spend(c, 400, 'Shopping', 'Smartphone'); fx(c, { happiness: 3 }); return 'I got one. Within a month I couldn’t remember how I’d lived without it.'; } },
      { label: 'Keep the old phone', run: (c) => { fx(c, { confidence: 2 }); return 'I kept my old phone. The battery lasts a week.'; } },
    ] },
  { id: 'e3_lockdown', title: 'Lockdown', cat: 'world', min: 3, once: true, weight: 30, when: (c) => c.s.year === 2020,
    text: () => 'A pandemic. Everyone has been told to stay at home.',
    choices: [
      { label: 'Bake bread', run: (c) => { fx(c, { happiness: 3 }); c.p.skills.cooking = (c.p.skills.cooking ?? 0) + 6; return 'I learned to bake sourdough, like everyone else. The starter is called Doughvid.'; } },
      { label: 'Exercise every day', run: (c) => { fx(c, { fitness: 6, health: 2 }); return 'My daily walk became the best part of my day. I know every tree in the park.'; } },
      { label: 'Video-call everyone', run: (c) => { fx(c, { happiness: 3 }); return 'Quizzes on video calls every Friday. Grandparents learned to unmute.'; } },
      { label: 'Struggle', run: (c) => { fx(c, { stress: 8, happiness: -6 }); return 'It was hard. The days blurred into each other, and I missed people more than I can say.'; } },
    ] },
  { id: 'e3_moon_landing', title: 'One Small Step', cat: 'world', min: 3, once: true, weight: 30, when: (c) => c.s.year === 1969,
    text: () => 'Men are walking on the Moon, live on television.',
    choices: [
      { label: 'Stay up to watch', run: (c) => { fx(c, { happiness: 6, smarts: 2 }); return 'I stayed up and watched the grainy pictures with the whole family. I will never forget it.'; } },
      { label: 'Go out and look at the Moon', run: (c) => { fx(c, { happiness: 5 }); return 'I went outside and looked up at the Moon, knowing there were people on it.'; } },
    ] },
  { id: 'e3_wall_falls', title: 'The Wall Comes Down', cat: 'world', min: 6, once: true, weight: 20, when: (c) => c.s.year === 1989,
    text: () => 'On the news, crowds are climbing the Berlin Wall and chipping pieces off it.',
    choices: [
      { label: 'Watch all night', run: (c) => { fx(c, { happiness: 4, smarts: 2 }); return 'I watched the coverage all night. History happening on our television.'; } },
      { label: 'Go to Berlin', lock: afford(500), run: (c) => { spend(c, 500, 'Travel', 'Berlin'); fx(c, { happiness: 8 }); return 'I got on a train to Berlin and came home with a piece of the Wall in my pocket.'; } },
    ] },
  { id: 'e3_eclipse', title: 'Eclipse', cat: 'world', min: 5, once: true, weight: 10, when: (c) => c.s.year === 1999 || c.s.year === 2017 || c.s.year === 2024,
    text: () => 'There’s a total solar eclipse today. The birds are already going quiet.',
    choices: [
      { label: 'Watch with proper glasses', run: (c) => { fx(c, { happiness: 6, smarts: 1 }); return 'Through cardboard glasses I watched the Sun disappear. Darkness at midday; the temperature dropped. Unforgettable.'; } },
      { label: 'Miss it — you’re at work', run: (c) => { fx(c, { happiness: -1 }); return 'I was in a meeting. It got slightly darker outside.'; } },
    ] },
];

/** Picks the first candidate, so “is there anyone to bind?” can be asked without using up randomness. */
const FIRST = { pick: <T>(a: readonly T[]) => a[0] } as unknown as Rng;
/** Everything in this batch is ordinary life: nothing fires in prison, and an event
 *  about someone (a child, a friend, a partner) is only eligible when that someone exists. */
export const EVENTS3: EventDef[] = RAW.map((d) => ({ ...d, when: (c: EvCtx) => c.p.home.kind !== 'prison' && (d.when ? d.when(c) : true) && (!d.who || !!d.who({ ...c, rng: FIRST })) }));
