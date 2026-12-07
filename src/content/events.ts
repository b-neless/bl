// Original narrative events. Every event reads the live world state, binds to
// real people where relevant, and applies consequences through engine helpers.
import type { EventDef, EvCtx } from '../engine/events.js';
import type { Person, RelKind, StatKey, ExtKey } from '../engine/types.js';
import { stat, ext, feel, remember, price, pay, money, relate, fullName, heShe, hisHer, cap, ageOf, counter, person } from '../engine/core.js';
import { makeNPC } from '../engine/people.js';
import { adoptPet, myPets } from '../engine/pets.js';
import { startDating, isRomantic } from '../engine/relationships.js';
import { track } from './careers.js';
import { affairsOn, hardOn } from '../engine/content.js';

// ---------------------------------------------------------------- helpers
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
const hasRel = (kinds: RelKind[], f?: (c: EvCtx, o: Person) => boolean) => (c: EvCtx) => !!rel(c, kinds, f ? (o) => f(c, o) : undefined);
const O = (c: EvCtx) => c.o!;
function fresh(c: EvCtx, min: number, max: number, kind: RelKind, back: RelKind = kind, aff = 50): Person {
  const o = makeNPC(c.s, { minAge: min, maxAge: max, country: c.p.country, city: c.p.city });
  relate(c.s, c.p, o, kind, back, aff, aff);
  return o;
}
const employedIn = (...fams: string[]) => (c: EvCtx) => !!c.p.job && fams.includes(track(c.p.job.trackId).family);
const perf = (c: EvCtx, d: number) => { if (c.p.job) c.p.job.perf = Math.max(0, Math.min(100, c.p.job.perf + d)); };
const inSchool = (c: EvCtx) => !!c.p.edu.current;
const schoolPerf = (c: EvCtx, d: number) => { if (c.p.edu.current) c.p.edu.current.perf = Math.max(0, Math.min(100, c.p.edu.current.perf + d)); };
const parentsFeel = (c: EvCtx, d: number, mem?: string, w = 0) => { for (const id of c.p.parents) { const par = c.s.people[id]; if (par?.alive) feel(c.s, par, c.p, d, 0, 0, mem ? { t: mem, w } : undefined); } };
const notPrison = (c: EvCtx) => c.p.home.kind !== 'prison';

export const EVENTS: EventDef[] = [
  // ================================================================ early childhood
  { id: 'first_word', title: 'First Words', cat: 'childhood', min: 1, max: 2, once: true, weight: 6,
    text: () => 'Everyone is gathered round, waiting. You open your mouth to say your very first word…',
    choices: [
      { label: (c) => { const m = rel(c, ['parent'], (o) => o.gender === 'female'); return m ? `"${m.gender === 'female' ? 'Mama' : 'Dada'}!"` : '"Mama!"'; }, run: (c) => { parentsFeel(c, 8, 'said my name as their first word', 6); return 'I said my first word. My parents were over the moon.'; } },
      { label: '"Doggy!"', run: (c) => { fx(c, { happiness: 3 }); return 'My first word was "doggy". Everybody laughed.'; } },
      { label: '"No!"', run: (c) => { fx(c, { confidence: 3 }); return 'My first word was a very firm "No!". This child has opinions.'; } },
    ] },
  { id: 'toddler_tantrum', title: 'Supermarket Showdown', cat: 'childhood', min: 2, max: 4, weight: 3,
    text: () => 'Your parent refused to buy you a giant lollipop at the supermarket checkout.',
    choices: [
      { label: 'Throw a legendary tantrum', run: (c) => { parentsFeel(c, -4); fx(c, { stress: 2 }); return 'I threw a tantrum so loud the whole shop stopped to stare.'; } },
      { label: 'Give them puppy-dog eyes', run: (c) => { if (c.rng.chance(0.5)) { fx(c, { happiness: 4 }); return 'My puppy-dog eyes worked. Lollipop acquired.'; } return 'The puppy-dog eyes failed. I sulked all the way home.'; } },
      { label: 'Accept your fate', run: (c) => { parentsFeel(c, 3); fx(c, { discipline: 2 }); return 'I accepted that I could not have the lollipop. My parent was impressed.'; } },
    ] },
  { id: 'imaginary_friend', title: 'Imaginary Friend', cat: 'childhood', min: 3, max: 6, once: true, weight: 2,
    text: () => 'You have started talking to an imaginary friend who lives behind the sofa.',
    choices: [
      { label: 'Name them Captain Wobbles', run: (c) => { fx(c, { happiness: 4, creative: 0 } as Fx); c.p.skills.creativity = (c.p.skills.creativity ?? 0) + 3; return 'Captain Wobbles and I had grand adventures all year.'; } },
      { label: 'Tell your parents about them', run: (c) => { parentsFeel(c, 2); return 'My parents set an extra place at dinner for my imaginary friend.'; } },
    ] },

  // ================================================================ childhood
  { id: 'bully', title: 'Playground Bully', cat: 'school', min: 6, max: 14, cooldown: 4, weight: 4, when: (c) => hardOn(c.s) && inSchool(c),
    who: (c) => fresh(c, Math.max(5, c.age - 1), c.age + 1, 'classmate', 'classmate', 20),
    text: (c) => `${fullName(O(c))} has been picking on you at school and just snatched your lunch.`,
    choices: [
      { label: 'Stand up for yourself', run: (c) => { if (c.rng.chance(0.4 + c.p.ext.confidence / 200)) { fx(c, { confidence: 6, happiness: 4 }); feel(c.s, O(c), c.p, 10, 0, 15); return `I stood up to ${O(c).first}. ${cap(heShe(O(c)))} backed off and actually started respecting me.`; } fx(c, { happiness: -6, health: -3 }); c.p.rels[O(c).id]!.kind = 'rival'; return `I stood up to ${O(c).first}, but it went badly. We are now bitter rivals.`; } },
      { label: 'Tell a teacher', run: (c) => { feel(c.s, O(c), c.p, -8, 0, 0, { t: 'got me in trouble with a teacher', w: -4 }); fx(c, { happiness: 2 }); return `I told a teacher. ${O(c).first} got detention.`; } },
      { label: 'Try to befriend them', run: (c) => { if (c.rng.chance(0.35)) { c.p.rels[O(c).id]!.kind = 'friend'; if (O(c).rels[c.p.id]) O(c).rels[c.p.id]!.kind = 'friend'; feel(c.s, O(c), c.p, 30); return `I shared my snacks with ${O(c).first}. Turns out ${heShe(O(c))} was just lonely. We're friends now!`; } fx(c, { happiness: -3 }); return `I tried to befriend ${O(c).first}. ${cap(heShe(O(c)))} laughed in my face.`; } },
      { label: 'Ignore it', run: (c) => { fx(c, { happiness: -4, stress: 3 }); return 'I ignored the bullying and hoped it would stop.'; } },
    ] },
  { id: 'found_money', title: 'Found Money', cat: 'random', min: 6, cooldown: 10, weight: 2,
    text: (c) => `You spot ${M(c, $(c, c.age < 14 ? 20 : 120))} lying on the pavement. Nobody is around.`,
    choices: [
      { label: 'Pocket it', run: (c) => { earn(c, c.age < 14 ? 20 : 120, 'Other', 'Found money'); fx(c, { happiness: 3, karma: -1 }); return 'I pocketed the cash. Finders keepers.'; } },
      { label: 'Hand it in', run: (c) => { fx(c, { karma: 4, happiness: 2 }); return 'I handed the money in. It felt like the right thing to do.'; } },
      { label: 'Give it to a charity box', run: (c) => { fx(c, { karma: 5, happiness: 3 }); return 'I dropped the money into a charity collection box.'; } },
    ] },
  { id: 'school_play', title: 'The School Play', cat: 'school', min: 6, max: 13, cooldown: 3, weight: 2, when: inSchool,
    text: () => 'Auditions are open for the lead role in the school play.',
    choices: [
      { label: 'Audition for the lead', run: (c) => { const ok = c.rng.chance(0.3 + c.p.ext.confidence / 200 + c.p.stats.looks / 400); c.p.skills.acting = (c.p.skills.acting ?? 0) + (ok ? 8 : 3); fx(c, ok ? { happiness: 8, confidence: 6 } : { happiness: -2 }); if (ok) parentsFeel(c, 5, 'starred in the school play', 4); return ok ? 'I got the lead role and the audience gave me a standing ovation!' : 'I was cast as Tree #3. I was the best tree I could be.'; } },
      { label: 'Volunteer backstage', run: (c) => { fx(c, { happiness: 3, discipline: 2 }); return 'I helped paint the scenery and run the lights.'; } },
      { label: 'Skip it', run: () => 'I decided theatre was not for me.' },
    ] },
  { id: 'science_fair', title: 'Science Fair', cat: 'school', min: 8, max: 15, cooldown: 3, weight: 2, when: inSchool,
    text: () => 'The annual science fair is coming up. What will your project be?',
    choices: [
      { label: 'Baking-soda volcano', run: (c) => { fx(c, { smarts: 1, happiness: 2 }); return 'My volcano erupted beautifully. I got an honourable mention.'; } },
      { label: 'Homemade solar oven', run: (c) => { const win = c.rng.chance(c.p.stats.smarts / 140); fx(c, { smarts: 2, happiness: win ? 6 : 2 }); if (win) counter(c.s, 'scienceFairWins'); schoolPerf(c, win ? 5 : 2); return win ? 'My solar oven won first prize!' : 'My solar oven only melted one marshmallow, but the judges liked the idea.'; } },
      { label: 'Robot that waters plants', run: (c) => { const win = c.rng.chance(c.p.stats.smarts / 120 - 0.15); c.p.skills.coding = (c.p.skills.coding ?? 0) + 4; fx(c, { smarts: 3 }); if (win) counter(c.s, 'scienceFairWins'); return win ? 'My plant-watering robot won the whole fair!' : 'My robot watered the judges instead of the plants.'; } },
    ] },
  { id: 'lost_tooth', title: 'Wobbly Tooth', cat: 'childhood', min: 5, max: 8, once: true, weight: 3,
    text: () => 'Your front tooth is hanging by a thread.',
    choices: [
      { label: 'Leave it for the tooth fairy', run: (c) => { const a = earn(c, 2, 'Gifts received', 'Tooth fairy'); fx(c, { happiness: 4 }); return `The tooth fairy left me ${M(c, a)} under my pillow.`; } },
      { label: 'Keep it in a jar', run: (c) => { fx(c, { happiness: 1 }); return 'I kept my tooth in a jar. A little weird, but it is mine.'; } },
    ] },
  { id: 'want_pet', title: 'Please Can We Have a Pet?', cat: 'family', min: 5, max: 13, cooldown: 4, weight: 2, when: (c) => myPets(c.s, c.p).length === 0 && c.p.parents.some((id) => c.s.people[id]?.alive),
    text: () => 'You have been begging your parents for a pet for weeks.',
    choices: [
      { label: 'Ask for a puppy', run: (c) => (c.rng.chance(0.4) ? adoptPet(c.s, c.p, 'Dog', 'free').replace('I took in', 'My parents gave in and we adopted') : 'My parents said a dog was too much responsibility.') },
      { label: 'Ask for a kitten', run: (c) => (c.rng.chance(0.45) ? adoptPet(c.s, c.p, 'Cat', 'free').replace('I took in', 'My parents agreed and we adopted') : 'My parents said maybe next year.') },
      { label: 'Ask for a hamster', run: (c) => (c.rng.chance(0.7) ? adoptPet(c.s, c.p, 'Hamster', 'free').replace('I took in', 'We brought home') : 'Even a hamster was a no.') },
    ] },
  { id: 'sleepover', title: 'Sleepover Invitation', cat: 'social', min: 7, max: 13, cooldown: 3, weight: 2,
    who: (c) => rel(c, ['classmate', 'friend']) ?? fresh(c, c.age - 1, c.age + 1, 'classmate'),
    text: (c) => `${O(c).first} has invited you to a sleepover this weekend.`,
    choices: [
      { label: 'Go and stay up all night', run: (c) => { feel(c.s, O(c), c.p, 12, 3, 0, { t: 'had an epic sleepover', w: 4 }); fx(c, { happiness: 6, health: -1 }); return `${O(c).first} and I stayed up until 4am telling ghost stories.`; } },
      { label: 'Go, but sleep early', run: (c) => { feel(c.s, O(c), c.p, 6); fx(c, { happiness: 3 }); return `I went to ${O(c).first}'s sleepover and was the first to fall asleep.`; } },
      { label: 'Decline', run: (c) => { feel(c.s, O(c), c.p, -4); return `I told ${O(c).first} I could not make it.`; } },
    ] },
  { id: 'broken_window', title: 'Smash!', cat: 'childhood', min: 7, max: 14, cooldown: 5, weight: 2,
    text: () => "Your football just sailed straight through a neighbour's window.",
    choices: [
      { label: 'Knock on their door and confess', run: (c) => { fx(c, { karma: 4 }); parentsFeel(c, 3, 'owned up to breaking a window', 3); return 'I confessed. The neighbour was grumpy but appreciated my honesty.'; } },
      { label: 'Run!', run: (c) => { fx(c, { karma: -3 }); if (c.rng.chance(0.4)) { parentsFeel(c, -8, 'broke a window and ran', -4); return 'I ran — but the neighbour saw me. My parents had to pay, and I was grounded for a month.'; } return 'I ran away and nobody ever found out.'; } },
    ] },
  { id: 'sibling_fight', title: 'Sibling Squabble', cat: 'family', min: 4, max: 17, cooldown: 3, weight: 3, when: hasRel(['sibling'], (c, o) => Math.abs(ageOf(c.s, o) - c.age) < 8),
    who: (c) => rel(c, ['sibling'], (o) => Math.abs(ageOf(c.s, o) - c.age) < 8),
    text: (c) => `Your ${O(c).gender === 'female' ? 'sister' : O(c).gender === 'male' ? 'brother' : 'sibling'} ${O(c).first} borrowed your favourite thing without asking — and broke it.`,
    choices: [
      { label: 'Get revenge', run: (c) => { feel(c.s, O(c), c.p, -10, -5, 0, { t: 'took revenge on me', w: -4 }); fx(c, { happiness: 2 }); return `I got my revenge on ${O(c).first}. The war continues.`; } },
      { label: 'Tell your parents', run: (c) => { feel(c.s, O(c), c.p, -5); return `I told on ${O(c).first}. ${cap(heShe(O(c)))} was grounded.`; } },
      { label: 'Forgive them', run: (c) => { feel(c.s, O(c), c.p, 10, 5, 0, { t: 'forgave me when I broke their things', w: 5 }); fx(c, { karma: 2 }); return `I forgave ${O(c).first}. ${cap(heShe(O(c)))} promised to make it up to me.`; } },
    ] },
  { id: 'stray_cat', title: 'A Furry Follower', cat: 'random', min: 6, cooldown: 12, weight: 1, when: (c) => myPets(c.s, c.p).length < 4 && notPrison(c),
    text: () => 'A scruffy stray cat has followed you home and is sitting on the doorstep.',
    choices: [
      { label: 'Take it in', run: (c) => adoptPet(c.s, c.p, 'Cat', 'free') },
      { label: 'Take it to a shelter', run: (c) => { fx(c, { karma: 2 }); return 'I took the stray cat to a local shelter.'; } },
      { label: 'Shoo it away', run: (c) => { fx(c, { karma: -1 }); return 'I shooed the cat away. It looked offended.'; } },
    ] },
  { id: 'instrument', title: 'Music Lessons?', cat: 'childhood', min: 6, max: 14, once: true, weight: 2, when: (c) => c.p.parents.some((id) => c.s.people[id]?.alive),
    text: () => 'Your parents offer to pay for music lessons.',
    choices: [
      { label: 'Piano', run: (c) => { c.p.skills.music = (c.p.skills.music ?? 0) + 12; fx(c, { discipline: 3, smarts: 1 }); return 'I started piano lessons. My scales are getting smoother.'; } },
      { label: 'Guitar', run: (c) => { c.p.skills.music = (c.p.skills.music ?? 0) + 12; fx(c, { confidence: 3 }); return 'I started guitar lessons. My fingertips hurt but I love it.'; } },
      { label: 'Drums', run: (c) => { c.p.skills.music = (c.p.skills.music ?? 0) + 10; fx(c, { happiness: 4 }); parentsFeel(c, -2); return 'I started drum lessons. The neighbours are thrilled. (They are not.)'; } },
      { label: 'No thanks', run: () => 'I turned down music lessons.' },
    ] },
  { id: 'summer_camp', title: 'Summer Camp', cat: 'childhood', min: 8, max: 15, cooldown: 3, weight: 2, when: (c) => c.p.wealthClass >= 1,
    text: () => 'Your parents found a summer camp by a lake. Do you want to go?',
    choices: [
      { label: 'Adventure camp', run: (c) => { fx(c, { fitness: 5, confidence: 4, happiness: 5 }); const f = fresh(c, c.age - 1, c.age + 1, 'friend', 'friend', 60); return `I went canoeing, climbing and camping — and made a new friend, ${f.first}.`; } },
      { label: 'Coding camp', run: (c) => { c.p.skills.coding = (c.p.skills.coding ?? 0) + 8; fx(c, { smarts: 3 }); return 'I learned to build my first video game at coding camp.'; } },
      { label: 'Stay home', run: (c) => { fx(c, { happiness: -1 }); return 'I spent the summer at home.'; } },
    ] },
  { id: 'talent_show', title: 'Talent Show', cat: 'school', min: 8, max: 17, cooldown: 3, weight: 2, when: inSchool,
    text: () => 'The school talent show is next week.',
    choices: [
      { label: 'Sing', run: (c) => { const g = (c.p.skills.music ?? 0) + c.p.ext.confidence / 2 + c.rng.int(0, 40); fx(c, g > 60 ? { happiness: 8, confidence: 6 } : { happiness: -4, confidence: -4 }); return g > 60 ? 'I sang my heart out and won the talent show!' : 'My voice cracked on the high note. Everyone will remember that.'; } },
      { label: 'Do a comedy routine', run: (c) => { const ok = c.rng.chance(0.4 + (c.p.traits.includes('funny') ? 0.35 : 0)); fx(c, ok ? { happiness: 7, confidence: 5 } : { happiness: -3 }); return ok ? 'My jokes brought the house down!' : 'Tough crowd. Very tough crowd.'; } },
      { label: 'Watch from the audience', run: () => 'I cheered on my classmates from the audience.' },
    ] },

  // ================================================================ teenage years
  { id: 'peer_pressure', title: 'Peer Pressure', cat: 'teen', min: 13, max: 17, cooldown: 3, weight: 2,
    text: () => 'Some older kids are trying to get you to smoke behind the bike sheds.',
    choices: [
      { label: 'Say no and walk away', run: (c) => { fx(c, { confidence: 3, karma: 1 }); return 'I said no and walked away. Easy.'; } },
      { label: 'Give in to fit in', run: (c) => { fx(c, { health: -4, happiness: 1 }); c.p.flags.smoker = 1; return 'I gave in. It tasted awful, and I worry it could become a habit.'; } },
    ] },
  { id: 'crush', title: 'Butterflies', cat: 'teen', min: 12, max: 17, cooldown: 3, weight: 3, when: (c) => !Object.values(c.p.rels).some((r) => isRomantic(r.kind)),
    who: (c) => rel(c, ['classmate', 'friend'], (o) => Math.abs(ageOf(c.s, o) - c.age) <= 1) ?? fresh(c, c.age, c.age, 'classmate'),
    text: (c) => `You can't stop thinking about ${fullName(O(c))}.`,
    choices: [
      { label: 'Confess your feelings', run: (c) => { if (c.rng.chance(0.35 + c.p.stats.looks / 300 + c.p.ext.confidence / 400)) { startDating(c.s, c.p, O(c)); fx(c, { happiness: 10 }); return `I told ${O(c).first} how I felt — and ${heShe(O(c))} feels the same! We're dating.`; } fx(c, { happiness: -8, confidence: -5 }); return `I confessed to ${O(c).first}. ${cap(heShe(O(c)))} just wants to be friends.`; } },
      { label: 'Write an anonymous note', run: (c) => { fx(c, { happiness: 2 }); return `I slipped an anonymous note into ${O(c).first}'s locker. The mystery continues.`; } },
      { label: 'Admire from afar', run: () => 'I admired them from afar. Maybe one day.' },
    ] },
  { id: 'house_party', title: 'House Party', cat: 'teen', min: 14, max: 19, cooldown: 2, weight: 3, when: notPrison,
    text: () => "A classmate's parents are away for the weekend and there's a huge party.",
    choices: [
      { label: 'Go and dance all night', run: (c) => { fx(c, { happiness: 7 }); if (c.rng.chance(0.25)) { parentsFeel(c, -6, 'snuck out to a party', -3); return 'I had a blast — but got caught sneaking back in at 3am. Grounded.'; } const f = fresh(c, c.age - 1, c.age + 1, 'friend', 'friend', 55); return `The party was legendary. I met ${f.first}, who is now a friend.`; } },
      { label: 'Stay home', run: (c) => { fx(c, { discipline: 2 }); return 'I stayed home and watched films instead.'; } },
      { label: 'Tell your parents', run: (c) => { parentsFeel(c, 4); fx(c, { happiness: -3 }); return 'I told my parents. They were proud; my classmates were less impressed.'; } },
    ] },
  { id: 'exam_cheat', title: 'The Answer Sheet', cat: 'school', min: 12, max: 24, cooldown: 3, weight: 2, when: inSchool,
    text: () => 'Someone is passing around the answers to tomorrow’s exam.',
    choices: [
      { label: 'Use the answers', run: (c) => { fx(c, { karma: -4 }); if (c.rng.chance(0.25)) { schoolPerf(c, -15); parentsFeel(c, -10, 'was caught cheating', -6); return 'I was caught cheating. I got a zero and a meeting with the head teacher.'; } schoolPerf(c, 8); return 'I aced the exam. My conscience did not.'; } },
      { label: 'Study honestly', run: (c) => { schoolPerf(c, 3); fx(c, { karma: 2, smarts: 1 }); return 'I ignored the answers and studied the honest way.'; } },
      { label: 'Report it', run: (c) => { fx(c, { karma: 3 }); schoolPerf(c, 2); return 'I reported the leak. The exam was rewritten — and some classmates are furious with me.'; } },
    ] },
  { id: 'lawn_job', title: 'Odd Job', cat: 'teen', min: 12, max: 17, cooldown: 3, weight: 2,
    text: (c) => `A neighbour offers you ${M(c, $(c, 60))} to wash their car and mow the lawn.`,
    choices: [
      { label: 'Do a great job', run: (c) => { earn(c, 60, 'Salary', 'Odd job for a neighbour'); fx(c, { discipline: 2 }); return 'I washed the car and mowed the lawn. The neighbour tipped me extra!'; } },
      { label: 'Rush it', run: (c) => { earn(c, 30, 'Salary', 'Odd job for a neighbour'); return 'I rushed it. The neighbour paid me half.'; } },
      { label: 'Turn it down', run: () => 'I turned down the job.' },
    ] },
  { id: 'embarrassing_photo', title: 'Online Embarrassment', cat: 'teen', min: 13, max: 22, cooldown: 4, weight: 2,
    text: () => 'Someone posted an embarrassing photo of you online, and it is spreading around school.',
    choices: [
      { label: 'Laugh it off publicly', run: (c) => { const ok = c.rng.chance(0.55); fx(c, ok ? { confidence: 5, happiness: 2 } : { happiness: -5 }); return ok ? 'I posted a joke about it. People loved that I could laugh at myself.' : 'I tried to laugh it off, but the jokes kept coming.'; } },
      { label: 'Report it to the platform', run: (c) => { fx(c, { happiness: 1 }); return 'I reported the post and it was taken down.'; } },
      { label: 'Delete all my accounts', run: (c) => { fx(c, { happiness: -2, stress: -4 }); return 'I deleted my social media. Honestly? Peaceful.'; } },
    ] },
  { id: 'curfew', title: 'Curfew', cat: 'teen', min: 13, max: 17, cooldown: 3, weight: 2, when: (c) => c.p.parents.some((id) => c.s.people[id]?.alive),
    who: (c) => rel(c, ['parent']),
    text: (c) => `${O(c).first} has set a strict 9pm curfew.`,
    choices: [
      { label: 'Respect it', run: (c) => { feel(c.s, O(c), c.p, 5, 5); fx(c, { discipline: 2 }); return 'I respected my curfew. My parent started trusting me more.'; } },
      { label: 'Negotiate', run: (c) => { if (c.rng.chance(0.5 + c.p.ext.confidence / 300)) { feel(c.s, O(c), c.p, 2, 0, 4); return 'I negotiated an extra hour. Diplomacy wins.'; } return 'My attempt at negotiation failed.'; } },
      { label: 'Sneak out anyway', run: (c) => { fx(c, { happiness: 4 }); if (c.rng.chance(0.4)) { feel(c.s, O(c), c.p, -10, -12, 0, { t: 'snuck out at night', w: -5 }); return 'I snuck out — and got caught climbing back through the window.'; } return 'I snuck out and back without anyone noticing.'; } },
    ] },
  { id: 'sports_trial', title: 'Team Trials', cat: 'school', min: 11, max: 17, cooldown: 2, weight: 2, when: (c) => inSchool(c) && !(c.p.edu.current?.clubs.length ?? 0),
    text: () => 'The school teams are holding trials this week.',
    choices: [
      { label: 'Try out for football', run: (c) => { const ok = c.rng.chance(c.p.ext.fitness / 90); if (ok) { c.p.edu.current!.clubs.push('football'); fx(c, { fitness: 6, happiness: 5 }); } return ok ? 'I made the football team!' : 'I did not make the cut this time.'; } },
      { label: 'Try out for athletics', run: (c) => { const ok = c.rng.chance(c.p.ext.fitness / 85); if (ok) { c.p.edu.current!.clubs.push('athletics'); fx(c, { fitness: 6, happiness: 4 }); } return ok ? 'I made the athletics team!' : 'I came last in the trial sprint.'; } },
      { label: 'Not for me', run: () => 'I skipped the trials.' },
    ] },
  { id: 'hair_dye', title: 'Bold New Look', cat: 'teen', min: 13, max: 25, cooldown: 5, weight: 1,
    text: () => 'You are thinking of dyeing your hair a wild colour.',
    choices: [
      { label: 'Electric blue!', run: (c) => { c.p.look.hairColor = 7; fx(c, { happiness: 5, confidence: 3 }); return 'I dyed my hair electric blue. I love it.'; } },
      { label: 'Fiery red', run: (c) => { c.p.look.hairColor = 3; fx(c, { happiness: 4 }); return 'I went fiery red. Turning heads everywhere.'; } },
      { label: 'Keep it natural', run: () => 'I kept my natural colour.' },
    ] },
  { id: 'prom', title: 'Prom Night', cat: 'school', min: 16, max: 18, once: true, weight: 5, when: (c) => c.p.edu.current?.kind === 'secondary',
    text: () => 'Prom is coming up. Who are you going with?',
    choices: [
      { label: (c) => { const pt = rel(c, ['partner']); return pt ? `Go with ${pt.first}` : 'Ask someone special'; }, run: (c) => { const pt = rel(c, ['partner']); if (pt) { feel(c.s, pt, c.p, 10, 0, 0, { t: 'our prom night', w: 8 }); fx(c, { happiness: 10 }); return `${pt.first} and I danced the night away at prom.`; } if (c.rng.chance(0.5 + c.p.stats.looks / 300)) { const d = fresh(c, c.age, c.age, 'friend', 'friend', 60); fx(c, { happiness: 8 }); return `I asked ${d.first} to prom and ${heShe(d)} said yes. What a night!`; } fx(c, { happiness: -5 }); return 'I asked someone to prom and was turned down. I went with my friends instead.'; } },
      { label: 'Go with friends', run: (c) => { fx(c, { happiness: 7 }); return 'I went to prom with my friends. We had the best time.'; } },
      { label: 'Skip it', run: () => 'I skipped prom. Not my scene.' },
    ] },
  { id: 'career_advice', title: 'Careers Adviser', cat: 'school', min: 15, max: 17, once: true, weight: 3, when: inSchool,
    text: () => 'The careers adviser asks what you want to do with your life.',
    choices: [
      { label: 'Something in science or medicine', run: (c) => { c.p.flags.goal_stem = 1; schoolPerf(c, 2); return 'I told the adviser I want a career in science or medicine. They suggested working on my grades.'; } },
      { label: 'Something creative', run: (c) => { c.p.flags.goal_creative = 1; c.p.skills.creativity = (c.p.skills.creativity ?? 0) + 3; return 'I said I want a creative career. The adviser gave me a list of art schools.'; } },
      { label: 'Start working straight away', run: (c) => { c.p.flags.goal_work = 1; return 'I said I want to start earning as soon as possible. The adviser mentioned apprenticeships.'; } },
      { label: 'No idea', run: () => 'I shrugged. The adviser sighed.' },
    ] },
  { id: 'volunteer_drive', title: 'Food Bank Volunteers', cat: 'social', min: 13, cooldown: 6, weight: 1, when: notPrison,
    text: () => 'The local food bank is short of volunteers this winter.',
    choices: [
      { label: 'Volunteer every weekend', run: (c) => { fx(c, { karma: 6, happiness: 4 }); counter(c.s, 'volunteered'); return 'I volunteered at the food bank every weekend this winter.'; } },
      { label: 'Donate instead', lock: afford(40), run: (c) => { spend(c, 40, 'Charity', 'Food bank donation'); fx(c, { karma: 3 }); return 'I made a donation to the food bank.'; } },
      { label: 'Not this time', run: () => 'I did not get involved.' },
    ] },

  // ================================================================ adulthood: everyday life
  { id: 'roommate', title: 'Roommate Trouble', cat: 'home', min: 18, max: 35, cooldown: 4, weight: 2, when: (c) => c.p.home.kind === 'rent' && /Room|Shared/.test(c.p.home.label),
    text: () => 'Your housemate keeps eating your food and never washes up.',
    choices: [
      { label: 'Have a calm chat', run: (c) => { fx(c, { stress: -2 }); return c.rng.chance(0.6) ? 'We had a calm chat and agreed a chore rota. Peace returns.' : 'We talked. Nothing changed.'; } },
      { label: 'Leave passive-aggressive notes', run: (c) => { fx(c, { stress: 3 }); return 'The fridge is now 40% sticky notes.'; } },
      { label: 'Label everything and buy a lock', lock: afford(30), run: (c) => { spend(c, 30, 'Housing', 'Fridge lock'); return 'I bought a lock for my food shelf. Problem solved.'; } },
    ] },
  { id: 'credit_card', title: 'Pre-Approved!', cat: 'money', min: 18, max: 30, once: true, weight: 2,
    text: () => 'A bank has sent you a pre-approved credit card with a generous limit.',
    choices: [
      { label: 'Use it responsibly', run: (c) => { c.p.flags.credit = Math.min(850, (c.p.flags.credit ?? 650) + 30); return 'I used the card for small purchases and paid it off monthly. My credit score improved.'; } },
      { label: 'Treat yourself!', run: (c) => { fx(c, { happiness: 6 }); const amt = $(c, 2500); c.p.loans.push({ id: 'cc' + c.s.year, kind: 'debt', desc: 'Credit card balance', balance: amt, rate: 0.22, payment: Math.round(amt * 0.25) }); return `I went on a shopping spree and ran up ${M(c, amt)} on the card.`; } },
      { label: 'Cut it up', run: () => 'I cut the card into tiny pieces.' },
    ] },
  { id: 'friend_startup', title: 'Startup Pitch', cat: 'money', min: 20, max: 60, cooldown: 8, weight: 1,
    who: (c) => rel(c, ['friend', 'bestfriend', 'sibling']) ?? fresh(c, c.age - 5, c.age + 5, 'friend'),
    text: (c) => `${O(c).first} is launching a startup that makes ${c.rng.pick(['smart plant pots', 'eco-friendly trainers', 'an app for dog walkers', 'artisan hot sauce', 'AI-powered recipe boxes'])} and asks you to invest ${M(c, $(c, 5000))}.`,
    choices: [
      { label: 'Invest', lock: afford(5000), run: (c) => { spend(c, 5000, 'Investments', `Investment in ${O(c).first}'s startup`); feel(c.s, O(c), c.p, 10, 8, 0, { t: 'believed in my startup', w: 7 }); const r = c.rng.next(); if (r < 0.55) return `${O(c).first}'s startup folded within a year. My investment is gone.`; if (r < 0.9) { const a = earn(c, 5000 * c.rng.float(1.2, 3), 'Investments', 'Startup payout'); return `The startup was acquired! My share paid out ${M(c, a)}.`; } const a = earn(c, 5000 * c.rng.float(15, 40), 'Investments', 'Startup payout'); counter(c.s, 'startupJackpot'); return `${O(c).first}'s startup became a unicorn! My stake is worth ${M(c, a)}!`; } },
      { label: 'Politely decline', run: (c) => { feel(c.s, O(c), c.p, -3); return `I told ${O(c).first} I could not invest right now.`; } },
    ] },
  { id: 'wedding_invite', title: 'Destination Wedding', cat: 'social', min: 21, max: 70, cooldown: 4, weight: 2,
    who: (c) => rel(c, ['friend', 'bestfriend', 'sibling']),
    text: (c) => `${O(c).first} is getting married abroad and really wants you there. Flights and hotel will cost about ${M(c, $(c, 1800))}.`,
    choices: [
      { label: 'Go and celebrate', lock: afford(1800), run: (c) => { spend(c, 1800, 'Travel', `${O(c).first}'s wedding`); feel(c.s, O(c), c.p, 15, 5, 0, { t: 'came all the way to my wedding', w: 9 }); fx(c, { happiness: 8 }); return `I travelled to ${O(c).first}'s wedding. I gave a toast that made everyone cry.`; } },
      { label: 'Send a gift instead', lock: afford(100), run: (c) => { spend(c, 100, 'Gifts', 'Wedding gift'); feel(c.s, O(c), c.p, -4, 0, 0, { t: 'missed my wedding', w: -4 }); return `I sent ${O(c).first} a gift but missed the wedding.`; } },
    ] },
  { id: 'new_year', title: 'New Year, New Me', cat: 'health', min: 16, cooldown: 3, weight: 2,
    text: () => 'It is January 1st. Time for a resolution.',
    choices: [
      { label: 'Get fit', run: (c) => { const stuck = c.rng.chance(0.3 + c.p.ext.discipline / 200); fx(c, stuck ? { fitness: 10, health: 4, happiness: 3 } : { fitness: 2 }); return stuck ? 'I actually stuck to my fitness resolution all year!' : 'I went to the gym twice and then forgot it existed.'; } },
      { label: 'Read more books', run: (c) => { fx(c, { smarts: 3, happiness: 2 }); return 'I read a book a month this year.'; } },
      { label: 'Save money', run: (c) => { const a = Math.max(0, Math.round(c.p.cash * 0.1)); if (a > 0) { c.p.cash -= a; c.p.savings += a; c.s.ledger.push({ y: c.s.year, amt: -a, cat: 'Transfer', d: 'Resolution: moved to savings' }); } fx(c, { discipline: 3 }); return 'I started saving 10% of everything I earn.'; } },
      { label: 'No resolutions', run: () => 'I refused to make resolutions. I am perfect already.' },
    ] },
  { id: 'headhunter', title: 'A Recruiter Calls', cat: 'work', min: 24, max: 62, cooldown: 4, weight: 2, when: (c) => !!c.p.job && !track(c.p.job.trackId).partTime && c.p.job.perf > 55,
    text: (c) => `A recruiter offers you a similar role at a rival firm for about 18% more than your current ${M(c, c.p.job!.salary)}.`,
    choices: [
      { label: 'Take the offer', run: (c) => { const j = c.p.job!; j.salary = Math.round(j.salary * 1.18); j.employer = c.rng.pick(['Summit', 'Vista', 'Northline', 'Cobalt', 'Juniper']) + ' ' + c.rng.pick(['Group', 'Partners', 'Holdings']); j.perf = 55; j.years = 0; for (const [id, r] of Object.entries(c.p.rels)) if (r.kind === 'coworker' || r.kind === 'boss') { delete c.p.rels[id]; delete c.s.people[id]?.rels[c.p.id]; } delete j.bossId; return `I accepted the offer and moved to ${j.employer}.`; } },
      { label: 'Use it to negotiate a raise', run: (c) => { if (c.rng.chance(0.55)) { c.p.job!.salary = Math.round(c.p.job!.salary * 1.1); return 'My employer matched part of the offer — a 10% raise!'; } perf(c, -5); return 'My boss called my bluff. Awkward.'; } },
      { label: 'Stay loyal', run: (c) => { perf(c, 3); return 'I turned down the recruiter. I like where I am.'; } },
    ] },
  { id: 'backpacking', title: 'Backpacking Trip', cat: 'travel', min: 18, max: 32, cooldown: 5, weight: 1, when: notPrison,
    text: (c) => `Some friends are going backpacking for a month. It will cost about ${M(c, $(c, 2500))}.`,
    choices: [
      { label: 'Go!', lock: afford(2500), run: (c) => { spend(c, 2500, 'Travel', 'Backpacking trip'); fx(c, { happiness: 12, stress: -10, confidence: 4 }); counter(c.s, 'trips'); return `I went backpacking through ${c.rng.pick(['South-East Asia', 'South America', 'Eastern Europe', 'the Balkans', 'Central America', 'New Zealand'])}. Life-changing.`; } },
      { label: 'Stay and work', run: (c) => { perf(c, 2); return 'I stayed home and worked. Responsible, but a little jealous of the photos.'; } },
    ] },
  { id: 'jury_duty', title: 'Jury Summons', cat: 'civic', min: 18, max: 75, cooldown: 10, weight: 1, when: (c) => c.p.justice.record.length === 0 && notPrison(c),
    text: () => 'You have been summoned for jury duty in a fraud trial.',
    choices: [
      { label: 'Serve diligently', run: (c) => { fx(c, { smarts: 1, karma: 2 }); perf(c, -2); return `I served on the jury. After long deliberations, we found the defendant ${c.rng.chance(0.6) ? 'guilty' : 'not guilty'}.`; } },
      { label: 'Ask to be excused', run: (c) => (c.rng.chance(0.5) ? 'My request to be excused was granted.' : 'My request was refused. I served anyway, grumbling.') },
    ] },
  { id: 'car_breakdown', title: 'Breakdown', cat: 'money', min: 17, cooldown: 3, weight: 2, when: (c) => c.p.assets.some((a) => a.kind === 'vehicle' && a.condition < 70),
    text: () => 'Your vehicle broke down on the motorway. The mechanic says the repair will be expensive.',
    choices: [
      { label: 'Pay for the repair', run: (c) => { const v = c.p.assets.find((a) => a.kind === 'vehicle' && a.condition < 70)!; const cost = Math.round(v.paid * 0.08); pay(c.s, c.p, -cost, 'Vehicles', `Repair — ${v.name}`); v.condition = 85; return `I paid ${M(c, cost)} to fix my ${v.name}.`; } },
      { label: 'Scrap it', run: (c) => { const v = c.p.assets.find((a) => a.kind === 'vehicle' && a.condition < 70)!; c.p.assets.splice(c.p.assets.indexOf(v), 1); const a = Math.round(v.value * 0.1); pay(c.s, c.p, a, 'Sale', `Scrapped ${v.name}`); return `I scrapped my ${v.name} for ${M(c, a)}.`; } },
    ] },
  { id: 'phone_scam', title: 'Suspicious Call', cat: 'money', min: 18, cooldown: 6, weight: 2,
    text: () => 'Someone claiming to be from your bank calls. They say your account is compromised and ask you to read out your security code.',
    choices: [
      { label: 'Hang up and call the bank directly', run: (c) => { fx(c, { smarts: 1 }); counter(c.s, 'scamsAvoided'); return 'I hung up and called my bank using the number on my card. It was a scam — the bank thanked me.'; } },
      { label: 'Read out the code', run: (c) => { const loss = Math.min(c.p.cash, $(c, 1500)); if (loss > 0) pay(c.s, c.p, -loss, 'Other', 'Lost to a phone scam'); fx(c, { happiness: -8, stress: 6 }); return `It was a scam. ${M(c, loss)} vanished from my account. Lesson learned: banks never ask for codes.`; } },
    ] },
  { id: 'noisy_neighbour', title: 'Noisy Neighbours', cat: 'home', min: 18, cooldown: 5, weight: 2, when: (c) => c.p.home.kind !== 'prison' && c.p.home.kind !== 'parents',
    who: (c) => fresh(c, 20, 60, 'friend', 'friend', 35),
    text: (c) => `Your neighbour ${fullName(O(c))} has been playing loud music until 3am all week.`,
    choices: [
      { label: 'Knock and ask nicely', run: (c) => { if (c.rng.chance(0.65)) { feel(c.s, O(c), c.p, 10); return `${O(c).first} apologised and turned it down. We are on good terms now.`; } feel(c.s, O(c), c.p, -8); return `${O(c).first} slammed the door in my face.`; } },
      { label: 'Complain to the council', run: (c) => { feel(c.s, O(c), c.p, -15, -10, 0, { t: 'reported me to the council', w: -6 }); return 'I complained to the council. The music stopped — and so did the friendly waves.'; } },
      { label: 'Join the party', run: (c) => { feel(c.s, O(c), c.p, 15, 0, 0, { t: 'partied with me until dawn', w: 5 }); fx(c, { happiness: 5, health: -1 }); return `I knocked on ${O(c).first}'s door — and ended up dancing until dawn.`; } },
    ] },
  { id: 'old_friend', title: 'A Blast from the Past', cat: 'social', min: 25, cooldown: 8, weight: 2,
    who: (c) => fresh(c, c.age - 1, c.age + 1, 'friend', 'friend', 45),
    text: (c) => `${fullName(O(c))}, who you knew as a kid, sent you a message out of the blue: "Is that really you?! Coffee?"`,
    choices: [
      { label: 'Meet up', run: (c) => { feel(c.s, O(c), c.p, 18, 5, 0, { t: 'reconnected after years apart', w: 6 }); fx(c, { happiness: 6 }); return `${O(c).first} and I met for coffee and talked for five hours.`; } },
      { label: 'Leave them on read', run: (c) => { delete c.p.rels[O(c).id]; delete O(c).rels[c.p.id]; return 'I left the message unanswered.'; } },
    ] },
  { id: 'sibling_loan', title: 'A Favour', cat: 'family', min: 18, cooldown: 4, weight: 2, when: hasRel(['sibling', 'friend', 'bestfriend'], (c, o) => ageOf(c.s, o) >= 18),
    who: (c) => rel(c, ['sibling', 'friend', 'bestfriend'], (o) => ageOf(c.s, o) >= 18),
    text: (c) => `${O(c).first} is behind on rent and asks to borrow ${M(c, $(c, 1200))}. ${cap(heShe(O(c)))} swears ${heShe(O(c))}'ll pay you back.`,
    choices: [
      { label: 'Lend the money', lock: afford(1200), run: (c) => { spend(c, 1200, 'Gifts', `Loan to ${O(c).first}`); feel(c.s, O(c), c.p, 14, 8, 0, { t: 'helped me make rent', w: 9 }); if (c.rng.chance(0.55)) { earn(c, 1200, 'Gifts received', `${O(c).first} repaid loan`); return `I lent ${O(c).first} the money — and ${heShe(O(c))} paid me back in full!`; } return `I lent ${O(c).first} the money. ${cap(heShe(O(c)))} has not mentioned paying it back.`; } },
      { label: 'Say no', run: (c) => { feel(c.s, O(c), c.p, -10, -5, 0, { t: 'refused to help me with rent', w: -6 }); return `I told ${O(c).first} I could not help. ${cap(heShe(O(c)))} was hurt.`; } },
    ] },
  { id: 'parent_health', title: 'Worrying News', cat: 'family', min: 25, cooldown: 6, weight: 2, when: hasRel(['parent'], (c, o) => ageOf(c.s, o) >= 60),
    who: (c) => rel(c, ['parent'], (o) => ageOf(c.s, o) >= 60),
    text: (c) => `${O(c).first} has been unwell and has a hospital appointment next week. ${cap(heShe(O(c)))} sounds scared on the phone.`,
    choices: [
      { label: 'Go with them', run: (c) => { feel(c.s, O(c), c.p, 15, 8, 4, { t: 'held my hand at the hospital', w: 10 }); perf(c, -2); return `I drove ${O(c).first} to the hospital and held ${hisHer(O(c))} hand. ${c.rng.chance(0.7) ? 'The news was better than feared.' : 'The doctors want to run more tests.'}`; } },
      { label: 'Call to check in', run: (c) => { feel(c.s, O(c), c.p, 4); return `I called ${O(c).first} after the appointment.`; } },
      { label: 'Too busy', run: (c) => { feel(c.s, O(c), c.p, -12, -6, 0, { t: 'was too busy when I was ill', w: -9 }); return `I was too busy to help. ${O(c).first} went alone.`; } },
    ] },
  { id: 'distant_inheritance', title: 'A Letter from a Solicitor', cat: 'money', min: 20, once: true, weight: 1,
    text: () => 'A great-aunt you barely remember has passed away and named you in her will.',
    choices: [
      { label: 'Accept the inheritance', run: (c) => { const a = earn(c, c.rng.int(3000, 60000), 'Inheritance', 'Inheritance from a great-aunt'); fx(c, { happiness: 5 }); return `I inherited ${M(c, a)} from my great-aunt's estate.`; } },
      { label: 'Donate it to her favourite charity', run: (c) => { fx(c, { karma: 8, happiness: 3 }); return 'I donated my inheritance to the animal sanctuary she loved.'; } },
    ] },
  { id: 'tax_audit', title: 'Tax Audit', cat: 'money', min: 22, cooldown: 12, weight: 1, when: (c) => !!c.p.job || !!c.p.fameCareer,
    text: () => 'The tax authority has selected your return for an audit.',
    choices: [
      { label: 'Hire an accountant', lock: afford(800), run: (c) => { spend(c, 800, 'Legal', 'Accountant fees'); return 'My accountant sorted everything out. No penalties.'; } },
      { label: 'Handle it yourself', run: (c) => { if (c.rng.chance(0.3 + c.p.stats.smarts / 300)) return 'I handled the audit myself. All clear!'; const f = spend(c, 2000, 'Tax', 'Audit penalty'); fx(c, { stress: 8 }); return `I made a mistake on the paperwork and was fined ${M(c, f)}.`; } },
    ] },
  { id: 'credit_stolen', title: 'Credit Thief', cat: 'work', min: 21, max: 66, cooldown: 4, weight: 2, when: hasRel(['coworker']),
    who: (c) => rel(c, ['coworker']),
    text: (c) => `${fullName(O(c))} presented your project to senior management as ${hisHer(O(c))} own work.`,
    choices: [
      { label: 'Confront them privately', run: (c) => { feel(c.s, O(c), c.p, -8, 0, 6, { t: 'called me out for taking credit', w: -3 }); if (c.rng.chance(0.5)) { perf(c, 6); return `I confronted ${O(c).first}, who sheepishly corrected the record with management.`; } return `${O(c).first} denied everything.`; } },
      { label: 'Go to your boss', run: (c) => { feel(c.s, O(c), c.p, -15, -10, 0, { t: 'reported me to the boss', w: -8 }); perf(c, c.rng.chance(0.6) ? 8 : -3); c.p.rels[O(c).id]!.kind = 'rival'; return `I told my boss the truth. ${O(c).first} is now my workplace rival.`; } },
      { label: 'Let it go', run: (c) => { fx(c, { happiness: -4, stress: 4 }); return 'I let it go. It still stings.'; } },
    ] },
  { id: 'office_romance', title: 'Office Chemistry', cat: 'work', min: 21, max: 55, cooldown: 5, weight: 1, when: (c) => hasRel(['coworker'])(c) && !Object.values(c.p.rels).some((r) => isRomantic(r.kind)),
    who: (c) => rel(c, ['coworker'], (o) => Math.abs(ageOf(c.s, o) - c.age) < 10 && !o.spouseId && !o.partnerId),
    text: (c) => `You and ${fullName(O(c))} keep finding excuses to talk by the coffee machine.`,
    choices: [
      { label: 'Ask them out', run: (c) => { if (c.rng.chance(0.45 + c.p.stats.looks / 300)) { startDating(c.s, c.p, O(c)); return `I asked ${O(c).first} out — and ${heShe(O(c))} said yes!`; } feel(c.s, O(c), c.p, -6); fx(c, { happiness: -4 }); return `${O(c).first} said ${heShe(O(c))} doesn't date coworkers. Awkward coffee breaks ahead.`; } },
      { label: 'Keep it professional', run: () => 'I decided to keep things strictly professional.' },
    ] },
  { id: 'found_wallet', title: 'Lost Wallet', cat: 'random', min: 12, cooldown: 8, weight: 2,
    text: (c) => `You find a wallet with ${M(c, $(c, 180))} in cash and an ID card inside.`,
    choices: [
      { label: 'Return it to the owner', run: (c) => { fx(c, { karma: 6, happiness: 4 }); if (c.rng.chance(0.35)) { const r = earn(c, 50, 'Gifts received', 'Reward for returning a wallet'); return `I returned the wallet. The grateful owner gave me ${M(c, r)} as a reward.`; } return 'I returned the wallet to its owner, who nearly cried with relief.'; } },
      { label: 'Keep the cash', run: (c) => { earn(c, 180, 'Other', 'Cash from a found wallet'); fx(c, { karma: -6 }); return 'I kept the cash and dropped the wallet in a postbox.'; } },
    ] },
  { id: 'marathon', title: 'Charity Marathon', cat: 'health', min: 18, max: 70, cooldown: 4, weight: 1,
    text: () => 'A friend is organising a charity marathon team.',
    choices: [
      { label: 'Train and run it', run: (c) => { const ok = c.rng.chance(c.p.ext.fitness / 80 + 0.1); fx(c, ok ? { fitness: 8, happiness: 8, karma: 4 } : { fitness: 4, health: -3, happiness: -2 }); if (ok) counter(c.s, 'marathons'); return ok ? `I finished the marathon in ${c.rng.int(3, 5)} hours ${c.rng.int(1, 59)} minutes and raised money for charity!` : 'I hit the wall at mile 18 and limped to a first-aid tent.'; } },
      { label: 'Sponsor them instead', lock: afford(50), run: (c) => { spend(c, 50, 'Charity', 'Marathon sponsorship'); fx(c, { karma: 2 }); return 'I sponsored the team instead.'; } },
    ] },
  { id: 'lost_hiking', title: 'Lost on the Trail', cat: 'random', min: 14, max: 75, cooldown: 10, weight: 1,
    text: () => 'Fog rolled in while you were hiking and you have lost the trail. Your phone has 4% battery.',
    choices: [
      { label: 'Call emergency services now', run: (c) => { fx(c, { stress: 5 }); return 'I called for help while I still had battery. Mountain rescue found me within two hours.'; } },
      { label: 'Stay put and wait', run: (c) => { fx(c, { health: -3, stress: 6 }); return 'I stayed put. A park ranger found me the next morning, cold but safe.'; } },
      { label: 'Try to find the way yourself', run: (c) => { if (c.rng.chance(0.5)) { fx(c, { confidence: 5 }); return 'I followed a stream downhill and found the trail again.'; } fx(c, { health: -12, stress: 10 }); return 'I slipped on wet rocks and twisted my ankle before rescuers found me.'; } },
    ] },
  { id: 'mentor', title: 'A Mentor', cat: 'work', min: 20, max: 40, once: true, weight: 2, when: (c) => !!c.p.job && !track(c.p.job.trackId).partTime,
    who: (c) => fresh(c, 45, 65, 'friend', 'friend', 55),
    text: (c) => `${fullName(O(c))}, a respected senior figure in your field, offers to mentor you.`,
    choices: [
      { label: 'Accept gratefully', run: (c) => { perf(c, 10); fx(c, { confidence: 4, discipline: 3 }); remember(c.s, O(c), c.p.id, 'became my protégé', 6); c.p.flags.mentored = 1; return `${O(c).first} became my mentor. My career instincts are sharpening.`; } },
      { label: 'Decline politely', run: () => 'I thanked them but declined.' },
    ] },
  { id: 'side_hustle', title: 'Side Hustle', cat: 'money', min: 16, max: 65, cooldown: 6, weight: 1,
    text: () => 'You have an idea for a side hustle in your spare time.',
    choices: [
      { label: 'Sell handmade crafts online', run: (c) => { const a = earn(c, c.rng.int(100, 3000) * (1 + (c.p.skills.creativity ?? 0) / 50), 'Business', 'Craft shop sales'); return `My online craft shop made ${M(c, a)} this year.`; } },
      { label: 'Freelance in the evenings', run: (c) => { const a = earn(c, c.rng.int(500, 6000) * (0.5 + c.p.stats.smarts / 100), 'Business', 'Freelance work'); fx(c, { stress: 6 }); return `I freelanced most evenings and earned ${M(c, a)}.`; } },
      { label: 'Flip second-hand furniture', run: (c) => { const r = c.rng.chance(0.6); const a = r ? earn(c, c.rng.int(200, 2500), 'Business', 'Furniture flipping') : -spend(c, 300, 'Business', 'Furniture flipping losses'); return r ? `Flipping furniture made me ${M(c, a)}.` : `My furniture flipping lost ${M(c, -a)}. Nobody wanted a mustard sofa.`; } },
      { label: 'Not now', run: () => 'I decided to focus on other things.' },
    ] },
  { id: 'viral_post', title: 'Gone Viral', cat: 'random', min: 14, max: 70, cooldown: 12, weight: 1,
    text: () => 'A silly video you posted of your attempt at cooking has been viewed two million times.',
    choices: [
      { label: 'Lean into it — post more!', run: (c) => { ext(c.p, 'fame', 8); counter(c.s, 'viral'); if (c.p.fameCareer?.kind === 'creator') c.p.fameCareer.fans += 50000; return 'I leaned into my viral moment. I have a few thousand new followers.'; } },
      { label: 'Delete it', run: () => 'I deleted the video. The internet never forgets, though.' },
    ] },
  { id: 'friend_crash', title: 'Couch Surfer', cat: 'social', min: 20, max: 60, cooldown: 6, weight: 1, when: (c) => c.p.home.kind === 'rent' || c.p.home.kind === 'owned',
    who: (c) => rel(c, ['friend', 'bestfriend', 'sibling'], (o) => ageOf(c.s, o) >= 18),
    text: (c) => `${O(c).first} just went through a break-up and asks to stay on your sofa for a few weeks.`,
    choices: [
      { label: 'Of course', run: (c) => { feel(c.s, O(c), c.p, 15, 10, 0, { t: 'let me stay when I had nowhere to go', w: 10 }); fx(c, { stress: 4 }); return `${O(c).first} stayed for a month. ${cap(heShe(O(c)))} cooked dinner every night as a thank-you.`; } },
      { label: 'Help them find somewhere else', run: (c) => { feel(c.s, O(c), c.p, 3); return `I helped ${O(c).first} find a short-term let.`; } },
      { label: 'Say no', run: (c) => { feel(c.s, O(c), c.p, -10, -4, 0, { t: 'turned me away', w: -6 }); return `I told ${O(c).first} it was not a good time.`; } },
    ] },
  { id: 'partner_kids', title: 'The Big Question', cat: 'love', min: 24, max: 44, cooldown: 4, weight: 2, when: (c) => !c.p.children.length && hasRel(['spouse', 'partner', 'fiance'])(c),
    who: (c) => rel(c, ['spouse', 'partner', 'fiance']),
    text: (c) => `${O(c).first} says ${heShe(O(c))} has been thinking about starting a family.`,
    choices: [
      { label: "Let's do it", run: (c) => { feel(c.s, O(c), c.p, 10, 5, 0, { t: 'agreed to start a family', w: 8 }); const f = [c.p, O(c)].find((x) => x.gender === 'female'); if (f && c.p.gender !== O(c).gender && ageOf(c.s, f) < 45 && !c.p.pregnancy && c.rng.chance(0.55)) { c.p.pregnancy = { due: c.s.year + 1, otherParent: O(c).id }; return 'We decided to start a family — and we are expecting a baby!'; } return 'We decided to start trying for a family.'; } },
      { label: 'Not yet', run: (c) => { feel(c.s, O(c), c.p, -4); return `I told ${O(c).first} I'm not ready yet.`; } },
      { label: 'I never want children', run: (c) => { feel(c.s, O(c), c.p, -14, -5, 0, { t: 'said they never want children', w: -8 }); return `I told ${O(c).first} I never want kids. ${cap(heShe(O(c)))} went very quiet.`; } },
    ] },
  { id: 'npc_proposal', title: 'A Question', cat: 'love', min: 20, weight: (c) => (c.p.flags.npcProposal ? 60 : 0), cooldown: 1, when: (c) => !!c.p.flags.npcProposal && hasRel(['partner'])(c),
    who: (c) => rel(c, ['partner']),
    text: (c) => `Over dinner, ${O(c).first} suddenly gets down on one knee and opens a small box…`,
    choices: [
      { label: 'Yes!', run: (c) => { delete c.p.flags.npcProposal; c.p.rels[O(c).id]!.kind = 'fiance'; if (O(c).rels[c.p.id]) O(c).rels[c.p.id]!.kind = 'fiance'; remember(c.s, O(c), c.p.id, 'said yes to my proposal', 12); fx(c, { happiness: 14 }); return `${O(c).first} proposed and I said YES! We're engaged.`; } },
      { label: 'I need more time', run: (c) => { delete c.p.flags.npcProposal; feel(c.s, O(c), c.p, -12, 0, 0, { t: 'turned down my proposal', w: -8 }); return `I told ${O(c).first} I needed more time. ${cap(heShe(O(c)))} was heartbroken.`; } },
      { label: 'No — and end it', run: (c) => { delete c.p.flags.npcProposal; c.p.rels[O(c).id]!.kind = 'ex'; if (O(c).rels[c.p.id]) O(c).rels[c.p.id]!.kind = 'ex'; delete c.p.partnerId; delete O(c).partnerId; return `I said no and ended the relationship with ${O(c).first}.`; } },
    ] },
  { id: 'affair_suspicion', title: 'Late Nights', cat: 'love', min: 22, cooldown: 6, weight: 2, when: (c) => affairsOn(c.s) && hasRel(['spouse', 'partner'], (c2, o) => (o.rels[c2.p.id]?.aff ?? 60) < 45)(c),
    who: (c) => rel(c, ['spouse', 'partner'], (o) => (o.rels[c.p.id]?.aff ?? 60) < 45),
    text: (c) => `${O(c).first} has been coming home late and guarding ${hisHer(O(c))} phone.`,
    choices: [
      { label: 'Talk about it openly', run: (c) => { if (c.rng.chance(0.6)) { feel(c.s, O(c), c.p, 10, 6, 0, { t: 'talked through a hard time honestly', w: 6 }); return `${O(c).first} admitted ${heShe(O(c))} had been feeling distant. We agreed to make more time for each other.`; } feel(c.s, O(c), c.p, -4); return `${O(c).first} got defensive and changed the subject.`; } },
      { label: 'Snoop through their phone', run: (c) => { if (c.rng.chance(0.35)) { fx(c, { happiness: -12 }); return `I found messages proving ${O(c).first} has been seeing someone else.`; } feel(c.s, O(c), c.p, -12, -12, 0, { t: 'went through my phone', w: -8 }); return `I found nothing — and ${O(c).first} caught me snooping.`; } },
      { label: 'Ignore it', run: (c) => { fx(c, { stress: 6 }); return 'I chose not to think about it.'; } },
    ] },
  { id: 'child_trouble', title: 'A Call from School', cat: 'parenting', min: 22, cooldown: 3, weight: 2, when: hasRel(['child'], (c, o) => ageOf(c.s, o) >= 6 && ageOf(c.s, o) <= 17),
    who: (c) => rel(c, ['child'], (o) => ageOf(c.s, o) >= 6 && ageOf(c.s, o) <= 17),
    text: (c) => `${O(c).first}'s school called: ${heShe(O(c))} ${c.rng.pick(['got into a fight at break time', 'has been skipping lessons', 'was caught drawing on a desk', 'talked back to a teacher'])}.`,
    choices: [
      { label: 'Ground them', run: (c) => { feel(c.s, O(c), c.p, -6, 0, 4); ext(O(c), 'discipline', 4); return `I grounded ${O(c).first} for two weeks.`; } },
      { label: 'Have a heart-to-heart', run: (c) => { feel(c.s, O(c), c.p, 8, 6, 2, { t: 'listened instead of shouting', w: 6 }); return `I sat down with ${O(c).first} and listened. ${cap(heShe(O(c)))} opened up about what's been going on.`; } },
      { label: 'Take their side', run: (c) => { feel(c.s, O(c), c.p, 5, 0, -6); ext(O(c), 'discipline', -4); return `I took ${O(c).first}'s side against the school.`; } },
    ] },
  { id: 'adult_child_money', title: 'Bank of Mum and Dad', cat: 'parenting', min: 40, cooldown: 4, weight: 2, when: hasRel(['child'], (c, o) => ageOf(c.s, o) >= 18),
    who: (c) => rel(c, ['child'], (o) => ageOf(c.s, o) >= 18),
    text: (c) => `${O(c).first} asks for help with a deposit on ${hisHer(O(c))} first home — ${M(c, $(c, 15000))}.`,
    choices: [
      { label: 'Help them out', lock: afford(15000), run: (c) => { const a = spend(c, 15000, 'Gifts', `House deposit for ${O(c).first}`); O(c).cash += a; feel(c.s, O(c), c.p, 15, 8, 0, { t: 'helped me buy my first home', w: 12 }); return `I gave ${O(c).first} the money. ${cap(heShe(O(c)))} sent me a photo holding the keys.`; } },
      { label: 'Offer a smaller amount', lock: afford(3000), run: (c) => { const a = spend(c, 3000, 'Gifts', `Gift to ${O(c).first}`); O(c).cash += a; feel(c.s, O(c), c.p, 5); return `I gave ${O(c).first} ${M(c, a)} towards the deposit.`; } },
      { label: 'They need to learn to save', run: (c) => { feel(c.s, O(c), c.p, -8, 0, 0, { t: 'refused to help with my house deposit', w: -5 }); return `I told ${O(c).first} to keep saving.`; } },
    ] },
  { id: 'grandkids_visit', title: 'Grandchildren', cat: 'family', min: 50, cooldown: 3, weight: 2, when: hasRel(['grandchild'], (c, o) => ageOf(c.s, o) < 14),
    who: (c) => rel(c, ['grandchild'], (o) => ageOf(c.s, o) < 14),
    text: (c) => `${O(c).first} is staying with you for the weekend.`,
    choices: [
      { label: 'Spoil them rotten', run: (c) => { feel(c.s, O(c), c.p, 12, 0, 0, { t: 'spoiled me with sweets and stories', w: 7 }); fx(c, { happiness: 8 }); return `I spoiled ${O(c).first} with ice cream and silly stories.`; } },
      { label: 'Teach them a skill', run: (c) => { feel(c.s, O(c), c.p, 8, 0, 4, { t: `taught me ${c.rng.pick(['to fish', 'to bake bread', 'to play chess', 'to plant tomatoes'])}`, w: 6 }); stat(O(c), 'smarts', 2); fx(c, { happiness: 6 }); return `I spent the weekend teaching ${O(c).first} something new.`; } },
    ] },
  { id: 'midlife', title: 'Midlife Reflections', cat: 'life', min: 40, max: 55, once: true, weight: 3,
    text: () => 'You wake up on your birthday and wonder where the years went.',
    choices: [
      { label: 'Buy a sports car', run: (c) => { const ok = c.p.cash > $(c, 60000); if (ok) { spend(c, 60000, 'Vehicles', 'Midlife sports car'); c.p.assets.push({ id: 'mid' + c.s.year, kind: 'vehicle', defId: 'sable-strike-sports-car', name: 'Sable Strike Sports Car', value: $(c, 55000), paid: $(c, 60000), year: c.s.year, condition: 100, upkeep: $(c, 5000) }); fx(c, { happiness: 10 }); return 'I bought a bright red sports car. No regrets. Some regrets.'; } fx(c, { happiness: -2 }); return 'I priced up sports cars and then went home and had a cup of tea.'; } },
      { label: 'Learn something completely new', run: (c) => { fx(c, { smarts: 4, happiness: 6 }); c.p.skills.languages = (c.p.skills.languages ?? 0) + 10; return 'I started learning a new language and took up pottery.'; } },
      { label: 'Plan a big adventure', run: (c) => { fx(c, { happiness: 8, stress: -8 }); counter(c.s, 'trips'); return 'I booked a month-long trip to somewhere I had always dreamed of.'; } },
      { label: 'Talk to a therapist', run: (c) => { fx(c, { happiness: 6, stress: -12 }); return 'I started seeing a therapist. It helped more than I expected.'; } },
    ] },
  { id: 'reunion', title: 'School Reunion', cat: 'social', min: 28, max: 70, cooldown: 10, weight: 1,
    text: (c) => `Your ${Math.round((c.age - 18) / 5) * 5}-year school reunion is this weekend.`,
    choices: [
      { label: 'Go and catch up', run: (c) => { const f = fresh(c, c.age, c.age, 'friend', 'friend', 55); fx(c, { happiness: 5 }); return `I went to the reunion and reconnected with ${fullName(f)}. ${c.rng.pick(['The class clown is now a judge.', 'Someone brought baby photos.', 'The punch was suspiciously strong.'])}`; } },
      { label: 'Skip it', run: () => 'I skipped the reunion.' },
    ] },
  { id: 'elder_fall', title: 'A Fall', cat: 'health', min: 70, cooldown: 4, weight: 2,
    text: () => 'You slipped on the kitchen floor and cannot get up easily.',
    choices: [
      { label: 'Call for help immediately', run: (c) => { fx(c, { health: -4 }); return 'I called for help. The paramedics checked me over — just bruises.'; } },
      { label: 'Get a personal alarm installed', lock: afford(150), run: (c) => { spend(c, 150, 'Healthcare', 'Personal alarm'); fx(c, { health: -3, stress: -4 }); c.p.flags.alarm = 1; return 'After the fall, I had a personal alarm installed. Peace of mind.'; } },
      { label: 'Tough it out', run: (c) => { fx(c, { health: -10 }); return 'I hauled myself up and told nobody. My hip has not been the same.'; } },
    ] },
  { id: 'memoir', title: 'Your Story', cat: 'life', min: 62, once: true, weight: 2,
    text: () => 'Your family keeps saying you should write down your life story.',
    choices: [
      { label: 'Write a memoir', run: (c) => { fx(c, { happiness: 8, smarts: 2 }); counter(c.s, 'memoir'); if (c.p.ext.fame > 40) { const a = earn(c, 20000 * c.p.ext.fame / 20, 'Royalties', 'Memoir book deal'); return `I wrote my memoir. Because people know my name, it became a bestseller (${M(c, a)}).`; } return 'I wrote my memoir and gave copies to the family.'; } },
      { label: 'Record stories for the grandchildren', run: (c) => { fx(c, { happiness: 6 }); return 'I recorded hours of stories for future generations.'; } },
    ] },
  { id: 'will_prompt', title: 'Estate Planning', cat: 'money', min: 55, cooldown: 10, weight: 2, when: (c) => !c.p.will,
    text: () => 'A financial adviser suggests you make a will.',
    choices: [
      { label: 'Leave everything to my family', lock: afford(300), run: (c) => { spend(c, 300, 'Legal', 'Will drafting'); c.p.will = { heirs: [...c.p.children, ...(c.p.spouseId ? [c.p.spouseId] : [])].filter((id) => c.s.people[id]?.alive) }; return 'I made a will leaving my estate to my family.'; } },
      { label: 'Leave a large gift to charity', lock: afford(300), run: (c) => { spend(c, 300, 'Legal', 'Will drafting'); c.p.will = { heirs: [...c.p.children, ...(c.p.spouseId ? [c.p.spouseId] : [])].filter((id) => c.s.people[id]?.alive) }; c.p.flags.charityBequest = 1; fx(c, { karma: 6 }); return 'I made a will that leaves a quarter of my estate to charity.'; } },
      { label: 'Not yet', run: () => 'I put it off for another year.' },
    ] },
  { id: 'flood', title: 'Storm Warning', cat: 'world', min: 16, cooldown: 15, weight: 1, when: (c) => c.p.assets.some((a) => a.kind === 'home'),
    text: () => 'A severe storm is forecast. Your area is at risk of flooding.',
    choices: [
      { label: 'Sandbag the house and evacuate', lock: afford(200), run: (c) => { spend(c, 200, 'Property', 'Flood defences'); return 'I sandbagged the doors and stayed with friends. The house escaped with minor damage.'; } },
      { label: 'Ride it out', run: (c) => { if (c.rng.chance(0.5)) { const h = c.p.assets.find((a) => a.kind === 'home')!; h.condition = Math.max(0, h.condition - 35); h.value = Math.round(h.value * 0.93); fx(c, { stress: 10 }); return `The water came in. My ${h.name} suffered serious flood damage.`; } return 'The storm passed without the river breaking its banks.'; } },
    ] },
  { id: 'flu_season', title: 'Flu Season', cat: 'health', min: 0, cooldown: 3, weight: 1,
    text: () => 'A nasty flu is sweeping through town. A free vaccine clinic has opened.',
    choices: [
      { label: 'Get vaccinated', run: (c) => { c.p.flags.vaccinated = c.s.year; return 'I got my flu jab. Sore arm, but protected.'; } },
      { label: 'Skip it', run: (c) => { if (c.rng.chance(0.4)) { c.p.conditions.push({ id: 'flu', since: c.s.year, severity: 40, diagnosed: true }); return 'I skipped the vaccine — and caught the flu a month later.'; } return 'I skipped the vaccine and got lucky.'; } },
    ] },
  { id: 'busker', title: 'Street Performer', cat: 'random', min: 6, cooldown: 6, weight: 1,
    text: () => 'A busker is playing a beautiful song outside the station.',
    choices: [
      { label: 'Leave a generous tip', lock: afford(10), run: (c) => { spend(c, 10, 'Charity', 'Tip for a busker'); fx(c, { happiness: 3, karma: 2 }); return 'I dropped a note into the guitar case. The busker winked and played my request.'; } },
      { label: 'Stop and listen', run: (c) => { fx(c, { happiness: 2, stress: -2 }); return 'I stopped and listened for a while. Lovely.'; } },
      { label: 'Walk past', run: () => 'I hurried past.' },
    ] },
  { id: 'pet_sick', title: 'Poorly Pet', cat: 'pets', min: 6, cooldown: 3, weight: 2, when: (c) => myPets(c.s, c.p).length > 0,
    text: (c) => `${myPets(c.s, c.p)[0]!.name} has stopped eating and seems very unwell.`,
    choices: [
      { label: 'Rush to the vet', run: (c) => { const pet = myPets(c.s, c.p)[0]!; const cost = c.age >= 18 ? spend(c, 600, 'Pets', `Emergency vet — ${pet.name}`) : 0; pet.health = Math.min(100, pet.health + 30); pet.aff = Math.min(100, pet.aff + 10); return `The vet treated ${pet.name}${cost ? ` (${M(c, cost)})` : ''}. ${pet.name} is on the mend.`; } },
      { label: 'Wait and see', run: (c) => { const pet = myPets(c.s, c.p)[0]!; pet.health = Math.max(0, pet.health - 25); return `I waited. ${pet.name} is getting weaker.`; } },
    ] },
  { id: 'fence', title: 'Fence Repairs', cat: 'home', min: 18, cooldown: 6, weight: 1, when: (c) => c.p.home.kind === 'owned',
    who: (c) => fresh(c, 30, 80, 'friend', 'friend', 45),
    text: (c) => `A storm knocked down the fence between your garden and ${fullName(O(c))}'s.`,
    choices: [
      { label: 'Fix it together', run: (c) => { feel(c.s, O(c), c.p, 15, 8, 0, { t: 'rebuilt the fence together', w: 6 }); fx(c, { fitness: 2, happiness: 3 }); return `${O(c).first} and I spent a Saturday rebuilding the fence. We're good friends now.`; } },
      { label: 'Split the cost of a contractor', lock: afford(400), run: (c) => { spend(c, 400, 'Property', 'Fence repair (half)'); feel(c.s, O(c), c.p, 5); return `${O(c).first} and I split the cost of a new fence.`; } },
      { label: 'Argue about whose fence it is', run: (c) => { feel(c.s, O(c), c.p, -18, -10, 0, { t: 'argued about the fence', w: -7 }); c.p.rels[O(c).id]!.kind = 'rival'; return `${O(c).first} and I had a furious argument about property lines. We are now mortal enemies.`; } },
    ] },
  { id: 'stranger_help', title: 'Excuse Me…', cat: 'random', min: 10, cooldown: 5, weight: 1,
    text: () => 'An elderly tourist looks lost and asks you for directions.',
    choices: [
      { label: 'Walk them there', run: (c) => { fx(c, { karma: 4, happiness: 3 }); return 'I walked the tourist all the way to their hotel. They gave me a big hug.'; } },
      { label: 'Point the way', run: (c) => { fx(c, { karma: 1 }); return 'I pointed them in the right direction.'; } },
      { label: 'Pretend not to hear', run: (c) => { fx(c, { karma: -2 }); return 'I put my headphones in and kept walking.'; } },
    ] },
  { id: 'attic_find', title: 'Treasure in the Attic', cat: 'rare', min: 18, once: true, weight: 0.3, when: (c) => c.p.home.kind === 'owned',
    text: () => 'Clearing out the attic, you find a dusty painting wrapped in old newspaper.',
    choices: [
      { label: 'Get it appraised', run: (c) => { if (c.rng.chance(0.3)) { const v = $(c, c.rng.int(20000, 400000)); c.p.assets.push({ id: 'attic' + c.s.year, kind: 'item', defId: 'painting1', name: 'Rediscovered Old Master (fictional)', value: v, paid: 0, year: c.s.year, condition: 80, upkeep: 0 }); counter(c.s, 'rareFinds'); return `The appraiser gasped. It is a lost work by a celebrated painter, worth around ${M(c, v)}!`; } return 'The appraiser said it was a pleasant amateur painting. Worth about the frame.'; } },
      { label: 'Hang it in the hallway', run: (c) => { fx(c, { happiness: 2 }); return 'I hung the painting in the hallway. It has character.'; } },
    ] },
  { id: 'meet_celebrity', title: 'Starstruck', cat: 'rare', min: 10, once: true, weight: 0.4,
    text: () => 'You recognise a famous actor sitting alone in a quiet café.',
    choices: [
      { label: 'Ask for a selfie', run: (c) => (c.rng.chance(0.6) ? (fx(c, { happiness: 6 }), 'They happily posed for a selfie. My friends are SO jealous.') : (fx(c, { happiness: -2 }), 'They politely declined. Fair enough.')) },
      { label: 'Leave them in peace', run: (c) => { fx(c, { karma: 2 }); return 'I let them enjoy their coffee in peace. A small nod of thanks as they left.'; } },
    ] },
  { id: 'meteor', title: 'Night Sky', cat: 'rare', min: 6, once: true, weight: 0.3,
    text: () => 'The news says a spectacular meteor shower will be visible tonight.',
    choices: [
      { label: 'Drive out to a dark field', run: (c) => { fx(c, { happiness: 8, stress: -6 }); return 'I lay on a blanket and counted 63 shooting stars. I made a wish on every single one.'; } },
      { label: 'Watch from the window', run: (c) => { fx(c, { happiness: 3 }); return 'I saw a few streaks between the streetlights.'; } },
    ] },
  { id: 'downsizing', title: 'Too Much House', cat: 'home', min: 65, once: true, weight: 1, when: (c) => c.p.home.kind === 'owned',
    text: () => 'The house feels big and quiet now. Your family suggests downsizing.',
    choices: [
      { label: 'Stay — too many memories', run: (c) => { fx(c, { happiness: 3 }); return 'I am staying put. This house holds my life.'; } },
      { label: 'Think about it', run: () => 'I said I would think about it. (You can sell property from the Assets screen.)' },
    ] },
  { id: 'recession_rumours', title: 'Layoff Rumours', cat: 'work', min: 18, cooldown: 3, weight: (c) => (c.s.econ.phase === 'recession' || c.s.econ.phase === 'slowdown' ? 4 : 0), when: (c) => !!c.p.job,
    text: () => 'Rumours are spreading that your employer is planning cuts.',
    choices: [
      { label: 'Work twice as hard', run: (c) => { perf(c, 10); fx(c, { stress: 8 }); return 'I made sure management knew exactly how valuable I am.'; } },
      { label: 'Quietly look for other jobs', run: (c) => { fx(c, { stress: 3 }); c.p.flags.jobHunting = c.s.year; return 'I polished my CV and started browsing listings.'; } },
      { label: 'Build an emergency fund', run: (c) => { const a = Math.max(0, Math.round(c.p.cash * 0.2)); if (a > 0) { c.p.cash -= a; c.p.savings += a; c.s.ledger.push({ y: c.s.year, amt: -a, cat: 'Transfer', d: 'Emergency fund' }); } return 'I moved money into an emergency fund, just in case.'; } },
    ] },

  // ================================================================ university
  { id: 'all_nighter', title: 'Finals Week', cat: 'school', min: 17, max: 40, cooldown: 2, weight: 2, when: (c) => !!c.p.edu.current && c.p.edu.current.kind !== 'primary' && c.p.edu.current.kind !== 'secondary',
    text: () => 'Final exams start tomorrow and you have barely opened your notes.',
    choices: [
      { label: 'Pull an all-nighter', run: (c) => { schoolPerf(c, c.rng.int(-2, 8)); fx(c, { health: -2, stress: 6 }); return 'I studied through the night, powered by instant noodles.'; } },
      { label: 'Sleep and hope for the best', run: (c) => { schoolPerf(c, c.rng.int(-6, 3)); return 'I got a full night of sleep and winged it.'; } },
      { label: 'Join a study group', run: (c) => { schoolPerf(c, c.rng.int(2, 7)); const f = fresh(c, c.age - 2, c.age + 2, 'classmate', 'classmate', 55); return `I joined a study group and clicked with ${f.first}.`; } },
    ] },
  { id: 'research_assistant', title: 'Research Opportunity', cat: 'school', min: 18, max: 40, once: true, weight: 2, when: (c) => c.p.edu.current?.kind === 'university' && c.p.edu.current.perf > 65,
    text: () => 'A professor invites you to be a research assistant on their project.',
    choices: [
      { label: 'Accept', run: (c) => { schoolPerf(c, 6); fx(c, { smarts: 3, stress: 4 }); c.p.flags.researchAssistant = 1; return 'I joined the research project. My name will be on a published paper!'; } },
      { label: 'Decline', run: () => 'I declined. My schedule is already full.' },
    ] },
  { id: 'student_society', title: 'Freshers’ Fair', cat: 'school', min: 17, max: 30, once: true, weight: 3, when: (c) => c.p.edu.current?.kind === 'university',
    text: () => 'Hundreds of student societies are trying to recruit you at the freshers’ fair.',
    choices: [
      { label: 'Join the debating society', run: (c) => { fx(c, { confidence: 5, smarts: 2 }); return 'I joined the debating society.'; } },
      { label: 'Join a sports club', run: (c) => { fx(c, { fitness: 6 }); fresh(c, c.age - 1, c.age + 2, 'friend', 'friend', 55); return 'I joined a sports club and made a friend on day one.'; } },
      { label: 'Join the student newspaper', run: (c) => { c.p.skills.writing = (c.p.skills.writing ?? 0) + 8; return 'I started writing for the student newspaper.'; } },
      { label: 'Just take the free pizza', run: (c) => { fx(c, { happiness: 3 }); return 'I collected free pizza from every stall.'; } },
    ] },

  // ================================================================ workplace scenarios
  { id: 'w_health_angry', title: 'Night Shift', cat: 'work', min: 18, cooldown: 2, weight: 3, when: employedIn('health'),
    text: () => 'The waiting room is overflowing and a patient’s relative is shouting at the front desk.',
    choices: [
      { label: 'Calmly explain and reassure', run: (c) => { perf(c, 5); fx(c, { stress: 3 }); return 'I explained the triage process calmly. The relative apologised later.'; } },
      { label: 'Call security', run: (c) => { perf(c, 1); return 'Security escorted them outside. The shift carried on.'; } },
      { label: 'Stay late to clear the queue', run: (c) => { perf(c, 8); fx(c, { stress: 7, health: -2 }); return 'I stayed three extra hours. Every patient was seen.'; } },
    ] },
  { id: 'w_surgery', title: 'A Difficult Case', cat: 'work', min: 25, cooldown: 2, weight: 3, when: (c) => !!c.p.job && ['surgeon', 'physician', 'vet', 'dentist'].includes(c.p.job.trackId),
    text: () => 'A complex case lands on your desk. A risky procedure could fix the problem; a conservative plan is safer but slower.',
    choices: [
      { label: 'Attempt the complex procedure', run: (c) => { const ok = c.rng.chance(0.45 + c.p.stats.smarts / 250 + c.p.job!.level * 0.05); perf(c, ok ? 12 : -10); fx(c, ok ? { confidence: 5, happiness: 5 } : { stress: 10, happiness: -6 }); return ok ? 'The procedure was a textbook success. Colleagues are talking about it.' : 'There were complications. The patient will recover, but a review board wants to talk to me.'; } },
      { label: 'Take the conservative approach', run: (c) => { perf(c, 3); return 'I chose the conservative plan. Slow and steady.'; } },
      { label: 'Refer to a specialist colleague', run: (c) => { perf(c, -1); return 'I referred the case to a colleague with more experience.'; } },
    ] },
  { id: 'w_tech_outage', title: '2 a.m. Alert', cat: 'work', min: 18, cooldown: 2, weight: 3, when: employedIn('tech'),
    text: () => 'Your phone explodes with alerts: the main service is down and customers are noticing.',
    choices: [
      { label: 'Jump on and lead the fix', run: (c) => { const ok = c.rng.chance(0.5 + c.p.stats.smarts / 250); perf(c, ok ? 12 : 4); fx(c, { stress: 6 }); return ok ? 'I found the bug and had everything back up in 40 minutes. Legend.' : 'It took until sunrise, but we got there together.'; } },
      { label: 'Wake up the on-call lead', run: (c) => { perf(c, 1); return 'I escalated to the on-call lead and helped where I could.'; } },
      { label: 'Mute notifications and sleep', run: (c) => { perf(c, -12); return 'I muted my phone. The post-mortem mentioned my name. Repeatedly.'; } },
    ] },
  { id: 'w_tech_deadline', title: 'Ship It?', cat: 'work', min: 18, cooldown: 2, weight: 2, when: employedIn('tech', 'creative'),
    text: () => 'The launch deadline is tomorrow. You can ship on time with known rough edges, or ask for a delay.',
    choices: [
      { label: 'Ship on time', run: (c) => (c.rng.chance(0.6) ? (perf(c, 8), 'We shipped on time and users loved it.') : (perf(c, -6), 'We shipped on time… and spent the next week firefighting bugs.')) },
      { label: 'Ask for a one-week delay', run: (c) => (c.rng.chance(0.5) ? (perf(c, 5), 'Management agreed. The polished launch went perfectly.') : (perf(c, -3), 'Management refused and was annoyed I asked.')) },
    ] },
  { id: 'w_business_ethics', title: 'Massaging the Numbers', cat: 'work', min: 21, cooldown: 4, weight: 2, when: employedIn('business'),
    text: () => 'A senior manager hints that you should present this quarter’s figures “more optimistically”.',
    choices: [
      { label: 'Refuse — report the real numbers', run: (c) => { fx(c, { karma: 5 }); perf(c, c.rng.chance(0.5) ? 4 : -6); return 'I presented the honest figures. Integrity intact.'; } },
      { label: 'Go along with it', run: (c) => { fx(c, { karma: -6, stress: 5 }); perf(c, 6); if (c.rng.chance(0.15)) { const t = c.p.job ? track(c.p.job.trackId).levels[c.p.job.level]?.title : ''; c.p.flags.fired = (c.p.flags.fired ?? 0) + 1; c.p.jobs.push({ title: t ?? '', employer: c.p.job!.employer, trackId: c.p.job!.trackId, level: c.p.job!.level, from: c.s.year - c.p.job!.years, to: c.s.year, reason: 'Dismissed' }); c.p.job = undefined; return 'An audit uncovered the misreporting. I was dismissed.'; } return 'I adjusted the figures. Nobody noticed. Yet.'; } },
      { label: 'Blow the whistle', run: (c) => { fx(c, { karma: 8, stress: 10 }); counter(c.s, 'whistleblower'); return 'I reported the pressure to the regulator. It got messy, but it was right.'; } },
    ] },
  { id: 'w_law_client', title: 'Privileged Information', cat: 'work', min: 24, cooldown: 3, weight: 3, when: (c) => !!c.p.job && ['lawyer', 'defender', 'prosecutor', 'judge', 'paralegal'].includes(c.p.job.trackId),
    text: () => 'A high-profile case has landed on your desk and the press is camped outside the courthouse.',
    choices: [
      { label: 'Prepare relentlessly', run: (c) => { const ok = c.rng.chance(0.4 + c.p.stats.smarts / 200); perf(c, ok ? 12 : 2); fx(c, { stress: 6 }); if (ok) counter(c.s, 'casesWon'); return ok ? 'My preparation paid off — the court ruled in our favour.' : 'Despite my best efforts, the ruling went against us.'; } },
      { label: 'Give a statement to the press', run: (c) => { ext(c.p, 'fame', 3); perf(c, c.rng.chance(0.5) ? 4 : -5); return 'My statement led the evening news.'; } },
    ] },
  { id: 'w_safety_call', title: 'Emergency Call', cat: 'work', min: 18, cooldown: 2, weight: 3, when: employedIn('safety', 'military'),
    text: () => 'A serious emergency call comes in. Backup is ten minutes away.',
    choices: [
      { label: 'Assess carefully and wait for backup', run: (c) => { perf(c, 4); return 'I secured the area and waited for backup. Everyone went home safe.'; } },
      { label: 'Act immediately', run: (c) => { if (c.rng.chance(0.65)) { perf(c, 12); counter(c.s, 'commendations'); ext(c.p, 'fame', 2); return 'I acted fast and helped everyone to safety. I received a commendation.'; } stat(c.p, 'health', -15); perf(c, 2); return 'I acted fast and helped, but I was injured in the process.'; } },
    ] },
  { id: 'w_trades_cash', title: 'Cash-in-Hand', cat: 'work', min: 18, cooldown: 3, weight: 3, when: employedIn('trades'),
    text: () => 'A customer offers you cash-in-hand for a big job if you skip the paperwork and safety certificate.',
    choices: [
      { label: 'Do it properly, with paperwork', run: (c) => { perf(c, 4); fx(c, { karma: 2 }); return 'I did the job by the book. The customer grumbled but paid.'; } },
      { label: 'Take the cash and cut corners', run: (c) => { earn(c, 1500, 'Other', 'Undeclared cash job'); fx(c, { karma: -5 }); if (c.rng.chance(0.2)) { perf(c, -15); return 'An inspector found the uncertified work. My employer was furious.'; } return 'I took the cash. Easy money — this time.'; } },
    ] },
  { id: 'w_pilot_weather', title: 'Storm at the Destination', cat: 'work', min: 21, cooldown: 2, weight: 3, when: (c) => c.p.job?.trackId === 'pilot',
    text: () => 'Severe crosswinds are reported at your destination airport.',
    choices: [
      { label: 'Divert to the alternate airport', run: (c) => { perf(c, 5); return 'I diverted safely. Passengers were annoyed, but airline management praised the call.'; } },
      { label: 'Hold and try the approach', run: (c) => { if (c.rng.chance(0.75)) { perf(c, 8); return 'I held for 20 minutes, then made a smooth landing as the wind eased. Applause from the cabin!'; } perf(c, -4); fx(c, { stress: 10 }); return 'I aborted the approach and diverted after all. Long day.'; } },
    ] },
  { id: 'w_creative_client', title: 'Client Feedback', cat: 'work', min: 18, cooldown: 2, weight: 3, when: employedIn('creative'),
    text: () => 'The client hates your design and wants it to “pop more”.',
    choices: [
      { label: 'Defend your vision', run: (c) => (c.rng.chance(0.45) ? (perf(c, 8), 'I explained my reasoning. The client came round — and loved it.') : (perf(c, -6), 'The client escalated to my boss.')) },
      { label: 'Make it pop', run: (c) => { perf(c, 3); return 'I made everything bigger and more orange. The client was thrilled.'; } },
    ] },
  { id: 'w_chef_critic', title: 'The Critic', cat: 'work', min: 18, cooldown: 2, weight: 3, when: (c) => !!c.p.job && ['chef', 'baker', 'waiter', 'bartender', 'hotel'].includes(c.p.job.trackId),
    text: () => 'A famous food critic has just been seated, unannounced.',
    choices: [
      { label: 'Cook a bold signature dish', run: (c) => { const ok = c.rng.chance(0.5 + (c.p.skills.cooking ?? 0) / 200); perf(c, ok ? 14 : -6); if (ok) ext(c.p, 'fame', 3); return ok ? 'The review called my dish “a revelation”. Bookings are full for months.' : 'The review called my dish “ambitious, but confused”.'; } },
      { label: 'Play it safe with a classic', run: (c) => { perf(c, 4); return 'The review was warm, if unremarkable.'; } },
    ] },
  { id: 'w_teacher_student', title: 'After the Bell', cat: 'work', min: 21, cooldown: 2, weight: 3, when: employedIn('education'),
    text: () => 'A struggling student asks whether you could help after school.',
    choices: [
      { label: 'Tutor them every week', run: (c) => { perf(c, 6); fx(c, { karma: 4, happiness: 4, stress: 3 }); return 'I tutored the student all term. Their grades jumped two levels.'; } },
      { label: 'Point them to resources', run: (c) => { perf(c, 1); return 'I gave the student a list of revision resources.'; } },
    ] },
  { id: 'w_teacher_class', title: 'Chaos in Class', cat: 'work', min: 21, cooldown: 2, weight: 2, when: (c) => !!c.p.job && ['teacher', 'ta', 'nursery'].includes(c.p.job.trackId),
    text: () => 'Your class is out of control today.',
    choices: [
      { label: 'Turn the lesson into a game', run: (c) => (c.rng.chance(0.6) ? (perf(c, 6), 'I turned the lesson into a quiz game. Total engagement!') : (perf(c, -2), 'The game made things even rowdier.')) },
      { label: 'Firm discipline', run: (c) => { perf(c, 2); fx(c, { stress: 3 }); return 'I laid down the law. The class settled.'; } },
    ] },
  { id: 'w_farm_drought', title: 'Dry Season', cat: 'work', min: 18, cooldown: 3, weight: 3, when: employedIn('outdoors'),
    text: () => 'A long drought is threatening this year’s crops and animals.',
    choices: [
      { label: 'Invest in irrigation', lock: afford(2000), run: (c) => { spend(c, 2000, 'Business', 'Irrigation equipment'); perf(c, 10); return 'The irrigation saved the season.'; } },
      { label: 'Pray for rain', run: (c) => (c.rng.chance(0.4) ? (perf(c, 4), 'The rains came just in time.') : (perf(c, -10), 'The rains never came. A brutal year.')) },
    ] },
  { id: 'w_science_conflict', title: 'Unexpected Results', cat: 'work', min: 22, cooldown: 3, weight: 3, when: employedIn('science'),
    text: () => 'Your results contradict your supervisor’s favourite theory.',
    choices: [
      { label: 'Publish the truth', run: (c) => { perf(c, c.rng.chance(0.6) ? 10 : -4); fx(c, { karma: 3 }); counter(c.s, 'papers'); return 'I published my findings. It caused a stir in the field.'; } },
      { label: 'Run the experiment again', run: (c) => { perf(c, 3); return 'I re-ran the experiment to be sure. Same result.'; } },
      { label: 'Bury the data', run: (c) => { fx(c, { karma: -6 }); perf(c, 2); return 'I quietly shelved the data. It still bothers me.'; } },
    ] },
  { id: 'w_care_call', title: 'Out of Hours', cat: 'work', min: 21, cooldown: 2, weight: 3, when: employedIn('care'),
    text: () => 'A vulnerable client calls you late at night in distress.',
    choices: [
      { label: 'Talk them through it and arrange help', run: (c) => { perf(c, 7); fx(c, { karma: 5, stress: 5 }); return 'I stayed on the phone until help arrived. They are safe.'; } },
      { label: 'Direct them to the out-of-hours line', run: (c) => { perf(c, 2); return 'I gave them the out-of-hours number. Boundaries matter too.'; } },
    ] },
  { id: 'w_customer', title: 'Difficult Customer', cat: 'work', min: 13, cooldown: 2, weight: 3, when: employedIn('starter', 'hospitality'),
    text: () => 'A customer is yelling that their order is wrong and demanding the manager.',
    choices: [
      { label: 'Apologise and fix it', run: (c) => { perf(c, 5); return 'I apologised, fixed the order and threw in a free cookie. Crisis averted.'; } },
      { label: 'Get the manager', run: (c) => { perf(c, 1); return 'I fetched the manager.'; } },
      { label: 'Yell back', run: (c) => { perf(c, -14); fx(c, { happiness: 3 }); return 'I yelled back. It felt amazing. My manager disagreed.'; } },
    ] },
  { id: 'w_office_party', title: 'Office Party', cat: 'work', min: 18, cooldown: 1, weight: 2, when: (c) => !!c.p.job,
    text: () => 'It is the annual office party.',
    choices: [
      { label: 'Network with the bosses', run: (c) => { perf(c, 4); const b = person(c.s, c.p.job?.bossId); if (b) feel(c.s, b, c.p, 6); return 'I chatted with the senior team all evening.'; } },
      { label: 'Dance like nobody is watching', run: (c) => { fx(c, { happiness: 6 }); for (const [id, r] of Object.entries(c.p.rels)) if (r.kind === 'coworker') { const o = c.s.people[id]; if (o) feel(c.s, o, c.p, 6, 0, 0, { t: 'danced at the office party', w: 3 }); } return 'Everybody is still talking about my dance moves.'; } },
      { label: 'Skip it', run: () => 'I skipped the office party.' },
    ] },

  // ================================================================ prison
  { id: 'p_protection', title: 'Protection', cat: 'prison', min: 14, cooldown: 2, weight: (c) => (c.p.justice.prison ? 6 : 0), when: (c) => !!c.p.justice.prison,
    text: () => 'An intimidating inmate offers you “protection” in exchange for favours.',
    choices: [
      { label: 'Accept', run: (c) => { c.p.justice.prison!.behaviour = Math.max(0, c.p.justice.prison!.behaviour - 10); fx(c, { stress: -4 }); return 'I accepted. Nobody bothers me now — but I owe people.'; } },
      { label: 'Refuse', run: (c) => (c.rng.chance(0.5) ? (fx(c, { confidence: 5 }), 'I refused. They respected my nerve.') : (fx(c, { health: -8 }), 'I refused. I had a rough week afterwards.')) },
    ] },
  { id: 'p_chess', title: 'Prison Chess Tournament', cat: 'prison', min: 14, cooldown: 2, weight: (c) => (c.p.justice.prison ? 4 : 0), when: (c) => !!c.p.justice.prison,
    text: () => 'The prison is holding a chess tournament.',
    choices: [
      { label: 'Enter', run: (c) => { const win = c.rng.chance(c.p.stats.smarts / 130); fx(c, { smarts: 2, happiness: win ? 6 : 1 }); if (win) c.p.justice.prison!.behaviour += 5; return win ? 'I won the prison chess tournament!' : 'I was knocked out in the second round.'; } },
      { label: 'Watch', run: () => 'I watched from the sidelines.' },
    ] },
];
