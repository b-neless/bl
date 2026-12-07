import { cheatOn } from './cheatflags.js';
import { HABITS, HABIT_KEYS, LEVEL_LABEL, habitLevel, useHabit, quitHabit, quitLock, worstHabit, meetingLock, supportMeeting, rehabLock, goToRehab, medicationLock, startMedication, stopMedication } from './habits.js';
// The activity library. Every activity validates age, money, location and
// state before running, and explains exactly why it is locked when it is.
import { clamp } from './rng.js';
import type { GameState, Person, Outcome, HabitKey } from './types.js';
import { R, ageOf, stat, ext, mod, price, pay, money, use, diminish, counter, fullName, log } from './core.js';
import { makeFriend, datingCandidates, adoptChild } from './relationships.js';
import { seeDoctor, toggleInsurance } from './health.js';
import { adoptPet } from './pets.js';
import { CRIMES, commitCrime, crimeLock } from './justice.js';
import { FAME, fameLock, startFame, SPORTS, PARTIES } from './fame.js';
import { country, COUNTRIES } from '../content/world.js';
import { PETS } from '../content/catalog.js';
import { SUBSTANCE_HABITS, substancesOn, OFF } from './content.js';

export interface SubOption { id: string; label: string; detail?: string; locked?: string }
export interface Activity {
  id: string;
  cat: string;
  label: string;
  desc: string;
  min: number;
  max?: number;
  minigame?: string;
  lock?: (s: GameState, p: Person) => string | undefined;
  options?: (s: GameState, p: Person) => SubOption[];
  run: (s: GameState, p: Person, arg?: string, score?: number) => Outcome;
}

const ok = (text: string, tone: Outcome['tone'] = 'good'): Outcome => ({ text, tone });
/** Age and legality gates for vices. */
const vice = (s: GameState, p: Person, k: HabitKey): string | undefined => {
  const d = HABITS[k];
  if (SUBSTANCE_HABITS.has(k) && !substancesOn(s)) return OFF.substances;
  const age = ageOf(s, p);
  if (age < d.minAge) return 'You are too young.';
  if (k === 'alcohol' && age < Math.min(16, country(p.country).drinkAge) ) return 'You are too young.';
  if (d.illegal && !s.opts.crime) return 'Illegal drugs are turned off in settings (crime content).';
  return undefined;
};
const notPrison = (s: GameState, p: Person) => (p.home.kind === 'prison' ? 'Not available in prison.' : undefined);
const cost = (usd: number) => (s: GameState, p: Person) => (ageOf(s, p) >= 16 && p.cash < price(s, p.country, usd) ? `Costs ${money(s, price(s, p.country, usd))}.` : undefined);
const all = (...fs: ((s: GameState, p: Person) => string | undefined)[]) => (s: GameState, p: Person) => { for (const f of fs) { const r = f(s, p); if (r) return r; } return undefined; };
function charge(s: GameState, p: Person, usd: number, cat: string, d: string): number {
  if (ageOf(s, p) < 16) return 0;
  const c = price(s, p.country, usd);
  pay(s, p, -c, cat, d);
  return c;
}
function rep(s: GameState, id: string): number { return diminish(use(s, 'act:' + id)); }

function simple(id: string, cat: string, label: string, desc: string, min: number, usd: number, eff: (s: GameState, p: Person, d: number) => string, max?: number, extraLock?: (s: GameState, p: Person) => string | undefined): Activity {
  return {
    id, cat, label, desc, min, ...(max !== undefined ? { max } : {}),
    lock: all(notPrison, usd ? cost(usd) : () => undefined, extraLock ?? (() => undefined)),
    run: (s, p) => { const d = rep(s, id); if (usd) charge(s, p, usd, cat === 'Entertainment' || cat === 'Social' ? 'Leisure' : cat === 'Appearance' ? 'Personal care' : 'Leisure', label); return ok(eff(s, p, d), d < 0.5 ? 'neutral' : 'good'); },
  };
}

export const ACTIVITIES: Activity[] = [
  // ---------------------------------------------------------------- mind & body
  simple('gym', 'Mind & Body', 'Go to the gym', 'Build fitness and health.', 13, 15, (s, p, d) => { const r = R(s); const g = Math.round(r.int(3, 7) * d * (1 + mod(p, 'fitness'))); ext(p, 'fitness', g); stat(p, 'health', Math.round(2 * d)); ext(p, 'stress', -2); stat(p, 'looks', d > 0.5 && r.chance(0.3) ? 1 : 0); return d < 0.3 ? 'I went to the gym again, but my muscles need rest.' : r.pick(['I lifted weights until I could barely stand.', 'I did an hour of cardio and a spin class.', 'I hit a new personal best on the bench press!', 'I tried a brutal circuit class.']); }),
  simple('run', 'Mind & Body', 'Go for a run', 'Free cardio that clears the mind.', 8, 0, (s, p, d) => { ext(p, 'fitness', Math.round(4 * d)); stat(p, 'health', Math.round(2 * d)); ext(p, 'stress', -3); return R(s).pick(['I went for a 5k run around the park.', 'I ran along the river at sunrise.', 'I ran in the rain. Strangely joyful.']); }),
  simple('swim', 'Mind & Body', 'Go swimming', 'Low-impact exercise.', 5, 6, (s, p, d) => { ext(p, 'fitness', Math.round(3 * d)); stat(p, 'health', Math.round(2 * d)); stat(p, 'happiness', Math.round(2 * d)); return 'I swam lengths at the local pool.'; }),
  simple('yoga', 'Mind & Body', 'Take a yoga class', 'Flexibility and calm.', 10, 15, (s, p, d) => { ext(p, 'stress', -Math.round(6 * d)); ext(p, 'fitness', Math.round(2 * d)); stat(p, 'happiness', Math.round(3 * d)); return 'I flowed through a yoga class and left feeling lighter.'; }),
  simple('meditate', 'Mind & Body', 'Meditate', 'Reduce stress, find focus.', 8, 0, (s, p, d) => { ext(p, 'stress', -Math.round(8 * d)); stat(p, 'happiness', Math.round(3 * d)); ext(p, 'discipline', d > 0.5 ? 1 : 0); return R(s).pick(['I meditated for twenty minutes. My mind went quiet.', 'I tried meditating but kept thinking about lunch.', 'I sat by a window and focused on my breathing.']); }),
  simple('martial', 'Mind & Body', 'Martial arts class', 'Discipline, fitness and confidence.', 6, 20, (s, p, d) => { ext(p, 'fitness', Math.round(4 * d)); ext(p, 'discipline', Math.round(3 * d)); ext(p, 'confidence', Math.round(3 * d)); p.skills.martial = Math.min(100, (p.skills.martial ?? 0) + Math.round(5 * d)); return `I trained at the dojo. My technique is improving (skill ${p.skills.martial}).`; }),
  simple('library', 'Mind & Body', 'Visit the library', 'Read and learn.', 5, 0, (s, p, d) => { stat(p, 'smarts', Math.round(R(s).int(1, 3) * d * (1 + mod(p, 'study')))); stat(p, 'happiness', 1); return R(s).pick(['I read a gripping history book.', 'I lost an afternoon in the science section.', 'I borrowed a stack of novels.', 'I studied quietly in the reading room.']); }),
  { id: 'language', cat: 'Mind & Body', label: 'Study a language', desc: 'Vocabulary lesson — a translation mini-game.', min: 8, minigame: 'language',
    run: (s, p, _a, score = 0.5) => { const d = rep(s, 'language'); const g = Math.round((2 + score * 6) * d); p.skills.languages = Math.min(100, (p.skills.languages ?? 0) + g); stat(p, 'smarts', score > 0.7 && d > 0.5 ? 1 : 0); return ok(`I studied a language (${Math.round(score * 100)}% in the lesson). Fluency: ${p.skills.languages}/100.`); } },
  { id: 'puzzles', cat: 'Mind & Body', label: 'Do puzzles', desc: 'Number-sequence puzzles — a pattern mini-game.', min: 6, minigame: 'pattern',
    run: (s, p, _a, score = 0.5) => { const d = rep(s, 'puzzles'); stat(p, 'smarts', Math.round(score * 3 * d)); ext(p, 'stress', -2); return ok(`I worked through a book of logic puzzles (${Math.round(score * 100)}%).`); } },
  { id: 'football', cat: 'Mind & Body', label: 'Play football', desc: 'Kick-about in the park — a penalty shoot-out.', min: 5, minigame: 'penalty', lock: notPrison,
    run: (s, p, _a, score = 0.5) => { const d = rep(s, 'football'); ext(p, 'fitness', Math.round((2 + score * 4) * d)); stat(p, 'happiness', Math.round((2 + score * 4) * d)); p.skills.sport = Math.min(100, (p.skills.sport ?? 0) + Math.round(score * 4 * d)); return ok(score >= 0.8 ? 'I scored a hat-trick in the park!' : score >= 0.4 ? 'A fun game of football with friends.' : 'I spent most of the game chasing the ball.'); } },
  simple('walk', 'Mind & Body', 'Walk in nature', 'Fresh air and perspective.', 3, 0, (s, p, d) => { stat(p, 'happiness', Math.round(3 * d)); ext(p, 'stress', -Math.round(4 * d)); stat(p, 'health', 1); return R(s).pick(['I walked through the woods and spotted a deer.', 'I took a long coastal walk.', 'I walked up a hill to watch the sunset.']); }),
  { id: 'memorygame', cat: 'Mind & Body', label: 'Brain training (memory challenge)', desc: 'Play the memory sequence game to sharpen your mind.', min: 6, minigame: 'memory',
    run: (s, p, _a, score = 0.5) => { const d = rep(s, 'memorygame'); stat(p, 'smarts', Math.round(score * 4 * d)); if (score >= 1) counter(s, 'memoryPerfect'); return ok(`I completed a memory challenge (${Math.round(score * 100)}%).${score >= 1 ? ' Perfect recall!' : ''}`); } },

  // ---------------------------------------------------------------- health
  { id: 'doctor', cat: 'Health', label: 'See a doctor', desc: 'Get a check-up and diagnoses.', min: 0, lock: notPrison, run: (s, p) => ok(seeDoctor(s, p), 'neutral') },
  simple('dentist', 'Health', 'Visit the dentist', 'Clean teeth, fix cavities.', 2, 120, (s, p) => { const i = p.conditions.findIndex((c) => c.id === 'dentalcavity'); if (i >= 0) { p.conditions.splice(i, 1); return 'The dentist filled my cavity.'; } stat(p, 'looks', 1); return 'The dentist said my teeth look great.'; }),
  simple('optician', 'Health', 'Visit the optician', 'Eye tests and glasses.', 4, 80, (s, p) => { const i = p.conditions.findIndex((c) => c.id === 'poorvision'); if (i >= 0) { p.conditions.splice(i, 1); p.look.glasses = true; return 'I got new glasses. Everything is so sharp!'; } return 'My eyesight is perfect.'; }),
  simple('therapy', 'Health', 'See a therapist', 'Talk things through with a professional.', 10, 120, (s, p, d) => { ext(p, 'stress', -Math.round(10 * d)); stat(p, 'happiness', Math.round(6 * d)); const m = p.conditions.find((c) => ['depression', 'anxiety', 'burnout', 'insomnia'].includes(c.id)); if (m && R(s).chance(0.3)) { p.conditions.splice(p.conditions.indexOf(m), 1); return 'Therapy has really helped — I feel like myself again.'; } return 'I had a session with my therapist. It helped to talk.'; }),
  { id: 'insurance', cat: 'Health', label: 'Health insurance', desc: 'Sign up or cancel private health insurance.', min: 18, lock: (s, p) => (country(p.country).universalHealth ? 'Your country has universal healthcare.' : undefined), run: (s, p) => ok(toggleInsurance(s, p), 'neutral') },
  simple('diet', 'Health', 'Start a healthy diet', 'Eat better for a year.', 12, 0, (s, p, d) => { stat(p, 'health', Math.round(3 * d)); stat(p, 'looks', d > 0.5 ? 1 : 0); stat(p, 'happiness', -1); return R(s).pick(['I swapped takeaways for home-cooked vegetables.', 'I cut out sugary drinks.', 'I started meal-prepping on Sundays.']); }),
  { id: 'quit', cat: 'Health', label: 'Quit a habit', desc: 'Drinking, smoking, drugs, gambling or screens — willpower, with or without help.', min: 10,
    lock: (s, p) => (worstHabit(p) ? undefined : 'You have no habits to quit.'),
    options: (s, p) => HABIT_KEYS.filter((k) => (p.habits?.[k]?.dep ?? 0) >= 5).map((k) => ({ id: k, label: `Quit ${HABITS[k].noun} (${LEVEL_LABEL[habitLevel(p.habits?.[k])].toLowerCase()})`, ...(quitLock(s, p, k) ? { locked: quitLock(s, p, k)! } : {}) })),
    run: (s, p, arg) => { const k = (arg ?? worstHabit(p)?.[0]) as HabitKey | undefined; if (!k) return ok('Nothing to quit.', 'neutral'); const r = quitHabit(s, p, k); return ok(r, /quit /.test(r) && !/tried/.test(r) ? 'good' : 'bad'); } },
  { id: 'meeting', cat: 'Health', label: 'Go to a support group', desc: 'Free meetings with people who understand. Regular attendance helps you stay clean.', min: 12, lock: (s, p) => meetingLock(s, p), run: (s, p) => ok(supportMeeting(s, p), 'neutral') },
  { id: 'rehab', cat: 'Health', label: 'Check into rehab', desc: 'A month of residential treatment for a serious addiction.', min: 14, lock: (s, p) => rehabLock(s, p), run: (s, p) => ok(goToRehab(s, p), 'big') },
  { id: 'meds', cat: 'Health', label: 'Ask about medication', desc: 'For diagnosed depression or anxiety, a doctor may prescribe medication.', min: 12, lock: (s, p) => (p.mind?.meds ? undefined : medicationLock(s, p)),
    run: (s, p) => ok(p.mind?.meds ? stopMedication(s, p) : startMedication(s, p), 'neutral') },
  // ---------------------------------------------------------------- vices (real habits: see engine/habits.ts)
  { id: 'v_drink', cat: 'Vices', label: 'Have a few drinks', desc: 'Takes the edge off. Too often, and it takes over.', min: 14, lock: (s, p) => notPrison(s, p) ?? vice(s, p, 'alcohol') ?? cost(15)(s, p),
    run: (s, p) => { charge(s, p, 15, 'Leisure', 'Drinks'); const extra = useHabit(s, p, 'alcohol', 1); return ok(R(s).pick(['A couple of pints and a good laugh.', 'Wine on the sofa. Bliss.', 'One drink turned into four.']) + extra, 'neutral'); } },
  { id: 'v_binge', cat: 'Vices', label: 'Get drunk', desc: 'A big night. Expect a bigger morning.', min: 14, lock: (s, p) => notPrison(s, p) ?? vice(s, p, 'alcohol') ?? cost(40)(s, p),
    run: (s, p) => { const r = R(s); charge(s, p, 40, 'Leisure', 'A big night out'); const extra = useHabit(s, p, 'alcohol', 2); stat(p, 'health', -2); if (r.chance(0.12)) { stat(p, 'health', -6); return ok('I woke up with no memory of the night and a bruise I can’t explain.' + extra, 'bad'); } return ok(r.pick(['Best night in ages. Worst morning in ages.', 'I danced on a table. There is video.', 'I don’t remember getting home.']) + extra, 'neutral'); } },
  { id: 'v_smoke', cat: 'Vices', label: 'Have a cigarette', desc: 'Calms the nerves. Cigarettes are the most addictive thing here.', min: 12, lock: (s, p) => notPrison(s, p) ?? vice(s, p, 'nicotine') ?? cost(8)(s, p),
    run: (s, p) => { charge(s, p, 8, 'Leisure', 'Cigarettes'); return ok('I had a cigarette.' + useHabit(s, p, 'nicotine', 1), 'neutral'); } },
  { id: 'v_vape', cat: 'Vices', label: 'Vape', desc: 'Not as bad as smoking. Still nicotine.', min: 12, lock: (s, p) => (s.year < 2008 ? 'Vapes don’t exist yet.' : notPrison(s, p) ?? vice(s, p, 'nicotine') ?? cost(6)(s, p)),
    run: (s, p) => { charge(s, p, 6, 'Leisure', 'Vape'); return ok('Mango ice, apparently.' + useHabit(s, p, 'nicotine', 0.6), 'neutral'); } },
  { id: 'v_weed', cat: 'Vices', label: 'Smoke weed', desc: 'Illegal in most places. Mellow — and habit-forming for some.', min: 14, lock: (s, p) => notPrison(s, p) ?? vice(s, p, 'cannabis') ?? cost(20)(s, p),
    run: (s, p) => { charge(s, p, 20, 'Leisure', 'Weed'); return ok(R(s).pick(['Everything was hilarious for an hour.', 'I ate an entire family-size bag of crisps.', 'I felt paranoid and wanted to go home.']) + useHabit(s, p, 'cannabis', 1), 'neutral'); } },
  { id: 'v_party', cat: 'Vices', label: 'Take party drugs', desc: 'Illegal and dangerous. People die from this.', min: 16, lock: (s, p) => notPrison(s, p) ?? vice(s, p, 'stimulants') ?? cost(60)(s, p),
    run: (s, p) => { charge(s, p, 60, 'Leisure', 'A night out'); const extra = useHabit(s, p, 'stimulants', 1); return ok((extra ? 'The night went very wrong.' : R(s).pick(['I felt incredible — then awful for three days.', 'I danced until sunrise and couldn’t sleep for two days.', 'The comedown was brutal.'])) + extra, extra ? 'bad' : 'neutral'); } },
  { id: 'v_bet', cat: 'Vices', label: 'Bet on sport', desc: 'A flutter on the weekend’s games. The odds are never yours.', min: 18, lock: (s, p) => (!s.opts.gambling ? 'Gambling content is turned off in settings.' : notPrison(s, p) ?? vice(s, p, 'gambling') ?? cost(50)(s, p)),
    run: (s, p) => { const r = R(s); const stake = price(s, p.country, 50); const win = r.chance(0.42); pay(s, p, win ? Math.round(stake * r.float(0.6, 2.5)) : -stake, 'Gambling', win ? 'Bet won' : 'Bet lost'); useHabit(s, p, 'gambling', 1); return ok(win ? 'My team came through. I won!' : 'Lost again. Next week, surely.', win ? 'good' : 'bad'); } },
  { id: 'v_scroll', cat: 'Vices', label: 'Doomscroll for hours', desc: 'It feels like rest. It isn’t.', min: 8, lock: (s, p) => (s.year < 2007 ? 'Smartphones don’t exist yet.' : notPrison(s, p)),
    run: (s, p) => { ext(p, 'stress', 2); useHabit(s, p, 'screens', 1); return ok(R(s).pick(['Three hours vanished.', 'I learned everything about a stranger’s divorce.', 'It was 3 a.m. somehow.']), 'neutral'); } },
  simple('cosmetic', 'Health', 'Cosmetic treatment', 'Optional cosmetic procedure. Results vary.', 18, 6000, (s, p) => { const r = R(s); if (r.chance(0.8)) { stat(p, 'looks', r.int(4, 10)); return 'The cosmetic treatment went well. I love the result.'; } stat(p, 'looks', -r.int(3, 8)); stat(p, 'happiness', -6); return 'The cosmetic treatment did not go as planned.'; }),

  // ---------------------------------------------------------------- appearance
  { id: 'haircut', cat: 'Appearance', label: 'Change hairstyle', desc: 'New cut, new you.', min: 4, lock: all(notPrison, cost(40)),
    options: () => ['Short crop', 'Long & flowing', 'Curly', 'Buzz cut', 'Ponytail', 'Undercut', 'Bob', 'Braids'].map((x, i) => ({ id: String(i), label: x })),
    run: (s, p, a) => { charge(s, p, 40, 'Personal care', 'Haircut'); p.look.hairStyle = Number(a ?? 0) % 8; p.flags.hairPicked = 1; stat(p, 'looks', R(s).int(0, 2)); stat(p, 'happiness', 2); return ok('I got a fresh new hairstyle.'); } },
  { id: 'haircolour', cat: 'Appearance', label: 'Dye your hair', desc: 'Change your hair colour.', min: 12, lock: all(notPrison, cost(70)),
    options: () => ['Black', 'Dark brown', 'Light brown', 'Red', 'Blonde', 'Grey', 'White', 'Electric blue', 'Pastel pink'].map((x, i) => ({ id: String(i), label: x })),
    run: (s, p, a) => { charge(s, p, 70, 'Personal care', 'Hair dye'); p.look.hairColor = Number(a ?? 0); stat(p, 'happiness', 2); return ok('I dyed my hair. Bold choice.'); } },
  simple('skincare', 'Appearance', 'Skincare routine', 'Look after your skin.', 12, 30, (s, p, d) => { stat(p, 'looks', d > 0.5 ? 1 : 0); stat(p, 'happiness', 1); return 'I invested in a proper skincare routine.'; }),
  simple('clothes', 'Appearance', 'Go clothes shopping', 'Refresh your wardrobe.', 10, 200, (s, p, d) => { stat(p, 'looks', Math.round(R(s).int(0, 2) * d)); stat(p, 'happiness', Math.round(4 * d)); return R(s).pick(['I bought a sharp new outfit.', 'I found a great jacket in a vintage shop.', 'I refreshed my whole wardrobe.']); }),
  simple('spa', 'Appearance', 'Spa day', 'Massage, sauna, total relaxation.', 16, 180, (s, p, d) => { ext(p, 'stress', -Math.round(12 * d)); stat(p, 'happiness', Math.round(6 * d)); stat(p, 'looks', d > 0.5 ? 1 : 0); return 'I spent a blissful day at the spa.'; }),

  // ---------------------------------------------------------------- entertainment
  simple('cinema', 'Entertainment', 'Go to the cinema', 'Catch the latest film.', 5, 15, (s, p, d) => { stat(p, 'happiness', Math.round(4 * d)); return `I watched ${R(s).pick(['a heist thriller', 'a space opera', 'an animated comedy', 'a heartbreaking drama', 'a horror film', 'a musical'])} at the cinema. ${R(s).pick(['Five stars.', 'It was fine.', 'I cried.', 'The popcorn was the highlight.'])}`; }),
  simple('concert', 'Entertainment', 'Go to a concert', 'Live music!', 10, 80, (s, p, d) => { stat(p, 'happiness', Math.round(7 * d)); ext(p, 'stress', -3); return `I went to a ${R(s).pick(['rock', 'pop', 'jazz', 'classical', 'electronic', 'folk'])} concert. Incredible atmosphere.`; }),
  simple('theatre', 'Entertainment', 'See a show', 'Theatre, musicals, opera.', 6, 70, (s, p, d) => { stat(p, 'happiness', Math.round(5 * d)); stat(p, 'smarts', d > 0.5 ? 1 : 0); return `I saw ${R(s).pick(['a West End-style musical', 'a Shakespeare revival', 'an avant-garde play', 'an opera', 'a ballet'])}.`; }),
  simple('museum', 'Entertainment', 'Visit a museum', 'Art, history and science.', 4, 10, (s, p, d) => { stat(p, 'smarts', Math.round(R(s).int(1, 2) * d)); stat(p, 'happiness', 2); return `I visited the ${R(s).pick(['natural history museum', 'modern art gallery', 'science museum', 'maritime museum', 'city history museum'])}.`; }),
  simple('themepark', 'Entertainment', 'Amusement park', 'Rollercoasters and candyfloss.', 5, 70, (s, p, d) => { stat(p, 'happiness', Math.round(8 * d)); return R(s).pick(['I rode the biggest rollercoaster in the park — twice!', 'I won a giant teddy bear at the ring toss.', 'I screamed my lungs out on the drop tower.']); }),
  simple('gaming', 'Entertainment', 'Play video games', 'Unwind with a game.', 4, 0, (s, p, d) => { stat(p, 'happiness', Math.round(4 * d)); ext(p, 'stress', -3); ext(p, 'fitness', -1); return `I played ${R(s).pick(['a sprawling fantasy RPG', 'a competitive shooter', 'a cosy farming sim', 'a puzzle game', 'a racing game', 'an indie platformer'])} for hours.`; }),
  simple('festival', 'Entertainment', 'Go to a festival', 'A weekend of music in a field.', 16, 250, (s, p, d) => { stat(p, 'happiness', Math.round(10 * d)); stat(p, 'health', -2); return 'I spent a muddy, magical weekend at a music festival.'; }),
  simple('comedy', 'Entertainment', 'Comedy club', 'Laugh until it hurts.', 18, 25, (s, p, d) => { stat(p, 'happiness', Math.round(6 * d)); ext(p, 'stress', -4); return 'I laughed so hard at the comedy club my face hurt.'; }),

  // ---------------------------------------------------------------- social
  { id: 'meetpeople', cat: 'Social', label: 'Meet new people', desc: 'Join a club or community group to make friends.', min: 6, lock: notPrison,
    options: (s, p) => (ageOf(s, p) < 18 ? ['an after-school club', 'the park', 'a youth group'] : ['a book club', 'a running club', 'a board-game café', 'a community choir', 'a pub quiz', 'an evening class']).map((x) => ({ id: x, label: x.charAt(0).toUpperCase() + x.slice(1) })),
    run: (s, p, a) => { use(s, 'act:meetpeople'); if ((s.yearUse['act:meetpeople'] ?? 0) > 3) return ok('I have met enough new people this year.', 'neutral'); return ok(makeFriend(s, p, a ?? 'a local club')); } },
  simple('nightclub', 'Social', 'Go clubbing', 'Dance the night away.', 18, 40, (s, p, d) => { stat(p, 'happiness', Math.round(6 * d)); stat(p, 'health', -1); const r = R(s); if (r.chance(0.3 * d)) return makeFriend(s, p, 'a nightclub'); return 'I danced until the lights came on.'; }),
  simple('party', 'Social', 'Throw a party', 'Invite everyone over.', 14, 150, (s, p, d) => { stat(p, 'happiness', Math.round(7 * d)); for (const [id, r] of Object.entries(p.rels)) if (['friend', 'bestfriend'].includes(r.kind)) { const o = s.people[id]; const b = o?.rels[p.id]; if (b) { b.aff = Math.min(100, b.aff + 4); b.last = s.year; } r.last = s.year; } return 'I threw a party. All my friends came and it was a great night.'; }),
  simple('volunteer', 'Social', 'Volunteer', 'Give your time to a good cause.', 10, 0, (s, p, d) => { ext(p, 'karma', Math.round(4 * d)); stat(p, 'happiness', Math.round(3 * d)); counter(s, 'volunteered'); return `I volunteered at ${R(s).pick(['an animal shelter', 'a soup kitchen', 'a hospice', 'a literacy charity', 'a beach clean-up'])}.`; }),
  simple('donate', 'Social', 'Donate to charity', 'Give money to a cause you care about.', 12, 100, (s, p, d) => { ext(p, 'karma', Math.round(4 * d)); stat(p, 'happiness', 2); return `I donated to ${R(s).pick(['a children’s hospital', 'a wildlife fund', 'a homelessness charity', 'disaster relief', 'cancer research'])}.`; }),
  { id: 'pubquiz', cat: 'Social', label: 'Pub quiz night', desc: 'Team trivia — 8 questions.', min: 18, minigame: 'trivia', lock: all(notPrison, cost(10)),
    run: (s, p, _a, score = 0.5) => { charge(s, p, 10, 'Leisure', 'Pub quiz entry'); stat(p, 'happiness', 4); if (score >= 0.85) { const w = price(s, p.country, 100); pay(s, p, w, 'Other', 'Pub quiz winnings'); return ok(`Our team won the pub quiz and ${money(s, w)}!`, 'big'); } if (R(s).chance(0.3)) return ok(makeFriend(s, p, 'a pub quiz')); return ok(`We came ${score >= 0.6 ? 'second' : 'mid-table'} at the pub quiz.`); } },
  simple('networking', 'Social', 'Networking event', 'Meet people who could help your career.', 18, 30, (s, p, d) => { if (p.job) p.job.perf = Math.round(clamp(p.job.perf + 3 * d)); ext(p, 'confidence', Math.round(2 * d)); if (R(s).chance(0.3)) return makeFriend(s, p, 'a networking event'); return 'I swapped business cards with half the room.'; }),

  // ---------------------------------------------------------------- love
  { id: 'findlove', cat: 'Love', label: 'Look for love', desc: 'Meet potential partners.', min: 14, lock: (s, p) => notPrison(s, p) ?? (Object.values(p.rels).some((r) => ['partner', 'fiance', 'spouse'].includes(r.kind)) ? 'You are already in a relationship.' : undefined),
    options: () => [{ id: 'any', label: 'Anyone' }, { id: 'female', label: 'Women' }, { id: 'male', label: 'Men' }],
    run: (s, p, a) => { const n = use(s, 'act:findlove'); if (n > 3) return ok('I have been on enough first dates this year.', 'neutral'); const cands = datingCandidates(s, p, (a as 'any' | 'male' | 'female') ?? 'any'); return { text: `I met some people: ${cands.map((c) => `${fullName(c)} (${ageOf(s, c)})`).join(', ')}.`, tone: 'neutral', minigame: 'dating:' + cands.map((c) => c.id).join(',') }; } },
  { id: 'adopt', cat: 'Love', label: 'Adopt a child', desc: 'Grow your family through adoption.', min: 21, lock: all(notPrison, cost(15000)), run: (s, p) => ok(adoptChild(s, p), 'big') },

  // ---------------------------------------------------------------- travel
  { id: 'vacation', cat: 'Travel', label: 'Quick holiday', desc: 'A package trip without the planning. (Menu → Travel plans the real thing.)', min: 16, lock: notPrison,
    options: (s, p) => [
      { id: 'local', label: 'Weekend road trip', detail: money(s, price(s, p.country, 400)), ...(p.cash < price(s, p.country, 400) ? { locked: 'Cannot afford.' } : {}) },
      { id: 'abroad', label: 'Week abroad', detail: money(s, price(s, p.country, 2000)), ...(p.cash < price(s, p.country, 2000) ? { locked: 'Cannot afford.' } : {}) },
      { id: 'cruise', label: 'Two-week cruise', detail: money(s, price(s, p.country, 5000)), ...(p.cash < price(s, p.country, 5000) ? { locked: 'Cannot afford.' } : {}) },
      { id: 'luxury', label: 'Luxury island resort', detail: money(s, price(s, p.country, 25000)), ...(p.cash < price(s, p.country, 25000) ? { locked: 'Cannot afford.' } : {}) },
    ],
    run: (s, p, a) => {
      const r = R(s);
      const opt = { local: [400, 6], abroad: [2000, 10], cruise: [5000, 12], luxury: [25000, 16] }[a ?? 'local'] ?? [400, 6];
      charge(s, p, opt[0]!, 'Travel', 'Holiday');
      const d = rep(s, 'vacation');
      stat(p, 'happiness', Math.round(opt[1]! * d)); ext(p, 'stress', -Math.round(opt[1]! * d));
      counter(s, 'trips');
      const dest = r.pick(COUNTRIES.filter((c) => c.id !== p.country)).name;
      const place = a === 'local' ? `the ${r.pick(['coast', 'mountains', 'lakes', 'countryside'])}` : a === 'cruise' ? `the ${r.pick(['Mediterranean', 'Caribbean', 'Norwegian fjords', 'Pacific islands'])}` : dest;
      return ok(`I went on holiday to ${place}. ${r.pick(['Unforgettable.', 'I came back with a tan and too many souvenirs.', 'It rained the whole time, but I loved it.', 'I tried every local dish I could find.'])}`);
    } },
  { id: 'emigrate', cat: 'Travel', label: 'Emigrate', desc: 'Move to another country for good.', min: 18, lock: (s, p) => notPrison(s, p) ?? (p.justice.prison ? 'Not possible.' : undefined),
    options: (s, p) => COUNTRIES.filter((c) => c.id !== p.country).map((c) => ({ id: c.id, label: c.name, detail: c.currency })),
    run: (s, p, a) => {
      const c = COUNTRIES.find((x) => x.id === a);
      if (!c) return ok('Unknown destination.', 'bad');
      const r = R(s);
      if ((s.yearUse['emigrate'] ?? 0) > 0) return ok('You already applied for a visa this year.', 'neutral');
      s.yearUse['emigrate'] = 1;
      const chance = clamp(0.3 + p.stats.smarts / 300 + (p.edu.degrees.length >= 3 ? 0.2 : 0) + (p.job ? 0.1 : 0) - p.justice.record.length * 0.15, 0.05, 0.9);
      if (!r.chance(chance)) return ok(`My visa application for ${c.name} was rejected.`, 'bad');
      const old = country(p.country);
      const conv = (v: number) => Math.round(v / old.fx * c.fx);
      p.cash = conv(p.cash); p.savings = conv(p.savings);
      for (const l of p.loans) { l.balance = conv(l.balance); l.payment = conv(l.payment); }
      for (const x of p.assets) { x.value = conv(x.value); x.paid = conv(x.paid); x.upkeep = conv(x.upkeep); if (x.tenant) x.tenant.rent = conv(x.tenant.rent); }
      if (p.job) { log(s, `I left my job as part of the move.`); p.jobs.push({ title: 'Role abroad', employer: p.job.employer, trackId: p.job.trackId, level: p.job.level, from: p.job.started, to: s.year, reason: 'Emigrated' }); p.job = undefined; }
      if (p.edu.current) p.edu.current = undefined;
      p.country = c.id; p.city = r.pick(c.cities);
      if (p.home.kind === 'rent') p.home = { kind: 'rent', rent: price(s, c.id, 13200), label: 'Studio Apartment' };
      else if (p.home.kind === 'parents' || p.home.kind === 'owned') p.home = { kind: 'rent', rent: price(s, c.id, 13200), label: 'Studio Apartment' };
      const pt = Object.entries(p.rels).find(([, x]) => x.kind === 'spouse');
      if (pt) { const sp = s.people[pt[0]]; if (sp) { sp.country = c.id; sp.city = p.city; } }
      counter(s, 'emigrated');
      stat(p, 'happiness', 6);
      return ok(`I emigrated to ${p.city}, ${c.name}! My money was converted to ${c.currency}.`, 'big');
    } },

  // ---------------------------------------------------------------- food & hobbies
  { id: 'cook', cat: 'Food & Hobbies', label: 'Cook a meal', desc: 'Follow a recipe — a cooking mini-game.', min: 8, minigame: 'cooking', lock: all(notPrison, cost(10)),
    run: (s, p, _a, score = 0.5) => { charge(s, p, 10, 'Leisure', 'Ingredients'); const d = rep(s, 'cook'); p.skills.cooking = Math.min(100, (p.skills.cooking ?? 0) + Math.round((1 + score * 6) * d)); stat(p, 'happiness', score > 0.6 ? 3 : 0); return ok(score >= 0.8 ? `Delicious! Cooking skill: ${p.skills.cooking}.` : score >= 0.4 ? `Edible, mostly. Cooking skill: ${p.skills.cooking}.` : `I set off the smoke alarm. Cooking skill: ${p.skills.cooking}.`, score >= 0.4 ? 'good' : 'neutral'); } },
  simple('bake', 'Food & Hobbies', 'Bake', 'Bread, cakes and pastries.', 8, 8, (s, p, d) => { p.skills.cooking = Math.min(100, (p.skills.cooking ?? 0) + Math.round(3 * d)); stat(p, 'happiness', 3); return `I baked ${R(s).pick(['sourdough', 'a lemon drizzle cake', 'croissants (ambitious)', 'cinnamon rolls', 'a birthday cake'])}.`; }),
  simple('restaurant', 'Food & Hobbies', 'Try a new restaurant', 'Treat yourself.', 12, 60, (s, p, d) => { stat(p, 'happiness', Math.round(5 * d)); return `I tried a new ${R(s).pick(['Ethiopian', 'Peruvian', 'Japanese', 'Lebanese', 'Georgian', 'Korean', 'Mexican', 'Thai'])} restaurant. ${R(s).pick(['Delicious.', 'New favourite!', 'A bit too spicy.'])}`; }),
  { id: 'instrument', cat: 'Food & Hobbies', label: 'Practise an instrument', desc: 'Keep time — a rhythm mini-game.', min: 5, minigame: 'rhythm',
    run: (s, p, _a, score = 0.5) => { const d = rep(s, 'instrument'); p.skills.music = Math.min(100, (p.skills.music ?? 0) + Math.round((1 + score * 6) * d * (1 + mod(p, 'creative')))); stat(p, 'happiness', 2); if (p.fameCareer?.kind === 'musician') p.fameCareer.skill = Math.min(100, p.fameCareer.skill + Math.round(score * 3)); return ok(`I practised for hours (${Math.round(score * 100)}% in time). Music skill: ${p.skills.music}/100.`); } },
  simple('paint', 'Food & Hobbies', 'Paint or draw', 'Express yourself.', 3, 0, (s, p, d) => { p.skills.art = Math.min(100, (p.skills.art ?? 0) + Math.round(5 * d * (1 + mod(p, 'creative')))); stat(p, 'happiness', 3); ext(p, 'stress', -2); return `I painted ${R(s).pick(['a landscape', 'a self-portrait', 'an abstract piece', 'my pet', 'a city skyline'])}. Art skill: ${p.skills.art}/100.`; }),
  { id: 'write', cat: 'Food & Hobbies', label: 'Write', desc: 'Work on stories — maybe a novel.', min: 8, lock: () => undefined,
    run: (s, p) => {
      const d = rep(s, 'write'); const r = R(s);
      p.skills.writing = Math.min(100, (p.skills.writing ?? 0) + Math.round(5 * d * (1 + mod(p, 'creative'))));
      p.flags.novelProgress = (p.flags.novelProgress ?? 0) + Math.round(20 * d);
      if (p.flags.novelProgress >= 100 && ageOf(s, p) >= 14) {
        p.flags.novelProgress = 0;
        const title = `${r.pick(['The', 'A', 'Our', 'No'])} ${r.pick(['Silent', 'Last', 'Hidden', 'Paper', 'Winter', 'Burning', 'Lonely'])} ${r.pick(['Garden', 'Lighthouse', 'Orchard', 'Letters', 'Tide', 'Kingdom', 'Hours'])}`;
        const quality = (p.skills.writing ?? 0) + r.int(-20, 30);
        if (quality > 60 && r.chance(0.6)) { const adv = price(s, p.country, 2000 + quality * quality * 3); pay(s, p, adv, 'Royalties', `Book deal — ${title}`); counter(s, 'novels'); p.ext.fame = Math.min(100, p.ext.fame + 5); return ok(`I finished my novel "${title}" and a publisher bought it for ${money(s, adv)}!`, 'big'); }
        return ok(`I finished my novel "${title}". Publishers passed, so I self-published it. A few dozen people read it.`, 'neutral');
      }
      return ok(`I wrote for hours. Novel progress: ${Math.min(100, p.flags.novelProgress)}%. Writing skill: ${p.skills.writing}.`);
    } },
  { id: 'code', cat: 'Food & Hobbies', label: 'Learn to code', desc: 'Build something — a typing sprint.', min: 9, minigame: 'typing',
    run: (s, p, _a, score = 0.5) => { const d = rep(s, 'code'); p.skills.coding = Math.min(100, (p.skills.coding ?? 0) + Math.round((1 + score * 6) * d)); stat(p, 'smarts', score > 0.6 && d > 0.5 ? 1 : 0); return ok(`I built a small ${R(s).pick(['website', 'game', 'chatbot', 'budgeting app'])}. Coding skill: ${p.skills.coding}.`); } },
  { id: 'garden', cat: 'Food & Hobbies', label: 'Gardening', desc: 'Keep your plants alive — a quick-reaction mini-game.', min: 5, minigame: 'gardening', lock: notPrison,
    run: (s, p, _a, score = 0.5) => { const d = rep(s, 'garden'); stat(p, 'happiness', Math.round((1 + score * 4) * d)); ext(p, 'stress', -3); p.skills.gardening = Math.min(100, (p.skills.gardening ?? 0) + Math.round(score * 5 * d)); return ok(score >= 0.7 ? `My garden is thriving — ${R(s).pick(['tomatoes', 'sunflowers', 'herbs', 'roses'])} everywhere.` : 'A few plants did not make it, but the garden is coming along.'); } },
  { id: 'fishing', cat: 'Food & Hobbies', label: 'Go fishing', desc: 'Patience and timing — a reaction game.', min: 6, minigame: 'reaction', lock: notPrison,
    run: (s, p, _a, score = 0.5) => { stat(p, 'happiness', 3); ext(p, 'stress', -4); const fish = score > 0.85 ? 'a monster pike' : score > 0.6 ? 'a decent trout' : score > 0.3 ? 'a tiny perch' : 'nothing but an old boot'; return ok(`I went fishing and caught ${fish}.`); } },
  simple('chess', 'Food & Hobbies', 'Play chess', 'Strategy and patience.', 6, 0, (s, p, d) => { p.skills.chess = Math.min(100, (p.skills.chess ?? 0) + Math.round(4 * d)); stat(p, 'smarts', d > 0.5 && R(s).chance(0.5) ? 1 : 0); return `I played chess ${R(s).chance(0.5) ? 'and won' : 'and lost'}. Rating: ${800 + (p.skills.chess ?? 0) * 15}.`; }),
  { id: 'photo', cat: 'Food & Hobbies', label: 'Photography', desc: 'Capture the perfect shot — a timing mini-game.', min: 8, minigame: 'photo', lock: notPrison,
    run: (s, p, _a, score = 0.5) => { const d = rep(s, 'photo'); p.skills.photography = Math.min(100, (p.skills.photography ?? 0) + Math.round((1 + score * 5) * d)); if (score >= 0.95 && R(s).chance(0.3) && ageOf(s, p) >= 16) { const w = price(s, p.country, 300); pay(s, p, w, 'Other', 'Photo competition prize'); return ok(`One of my shots won a photo competition (${money(s, w)})!`, 'big'); } return ok(`I spent a day shooting ${R(s).pick(['street portraits', 'wildlife', 'architecture', 'sunsets'])}. Photography skill: ${p.skills.photography}.`); } },
  { id: 'metaldetect', cat: 'Food & Hobbies', label: 'Go metal detecting', desc: 'Hunt for buried treasure — a hot/cold mini-game.', min: 10, minigame: 'treasure', lock: notPrison,
    run: (s, p, _a, score = 0.1) => { const r = R(s); if (score < 0.5) return ok('I found bottle caps, a spoon and a lot of mud.', 'neutral'); const rare = r.chance(0.08 * score); const usd = rare ? r.int(5000, 80000) : r.int(5, 300); const v = price(s, p.country, usd); p.assets.push({ id: 'md' + s.year + r.int(0, 9999), kind: 'item', defId: 'coin', name: rare ? 'Hoard of Ancient Coins' : r.pick(['Old Silver Coin', 'Brass Buckle', 'Victorian Button', 'Antique Ring']), value: v, paid: 0, year: s.year, condition: 60, upkeep: 0 }); if (rare) counter(s, 'rareFinds'); return ok(rare ? `I found a hoard of ancient coins worth about ${money(s, v)}!` : `I dug up a small find worth about ${money(s, v)}.`, rare ? 'big' : 'good'); } },
  { id: 'mystery', cat: 'Food & Hobbies', label: 'Solve a mystery puzzle', desc: 'A whodunnit logic puzzle.', min: 8, minigame: 'detective',
    run: (s, p, _a, score = 0.5) => { stat(p, 'smarts', score >= 1 ? 2 : 0); stat(p, 'happiness', 2); return ok(score >= 1 ? 'I cracked the case before the final chapter!' : 'I accused the wrong person. The twist got me.', score >= 1 ? 'good' : 'neutral'); } },
  { id: 'cardgame', cat: 'Food & Hobbies', label: 'Play a memory card game', desc: 'Matching pairs.', min: 3, minigame: 'pairs',
    run: (s, p, _a, score = 0.5) => { stat(p, 'happiness', 3); stat(p, 'smarts', score > 0.7 && rep(s, 'cardgame') > 0.5 ? 1 : 0); return ok(`I played a card-matching game (${Math.round(score * 100)}%).`); } },
  simple('dance', 'Food & Hobbies', 'Dance class', 'Salsa, ballet, hip-hop…', 5, 15, (s, p, d) => { ext(p, 'fitness', Math.round(3 * d)); ext(p, 'confidence', Math.round(2 * d)); stat(p, 'happiness', 3); return `I took a ${R(s).pick(['salsa', 'ballet', 'hip-hop', 'swing', 'tap'])} class.`; }),

  // ---------------------------------------------------------------- licences
  { id: 'drivepractice', cat: 'Licences', label: 'Driving practice', desc: 'Practise parking with an instructor — improves your test chances this year.', min: 15, minigame: 'parking', lock: all(notPrison, cost(40), (s, p) => (p.licenses.includes('driver') ? 'You already have a licence.' : undefined)),
    run: (s, p, _a, score = 0.5) => { charge(s, p, 40, 'Education', 'Driving lesson'); p.flags.drivePractice = Math.max(p.flags.drivePractice ?? 0, Math.round(score * 100)); p.flags.drivePracticeYear = s.year; ext(p, 'confidence', 1); return ok(`I had a driving lesson (${Math.round(score * 100)}% parking accuracy).`); } },
  { id: 'drivetest', cat: 'Licences', label: 'Take a driving test', desc: 'Theory quiz, then a practical test.', min: 16, minigame: 'driving',
    lock: (s, p) => notPrison(s, p) ?? (ageOf(s, p) < country(p.country).driveAge ? `The driving age in ${country(p.country).name} is ${country(p.country).driveAge}.` : p.licenses.includes('driver') ? 'You already have a licence.' : (s.yearUse['act:drivetest'] ?? 0) >= 2 ? 'You can only book two tests a year.' : undefined),
    run: (s, p, _a, score = 0.5) => { use(s, 'act:drivetest'); charge(s, p, 90, 'Education', 'Driving test fee'); const r = R(s); const practice = p.flags.drivePracticeYear === s.year ? (p.flags.drivePractice ?? 0) / 500 : 0;
      if (score >= 0.7 && r.chance(0.5 + score * 0.3 + p.ext.confidence / 400 + practice)) { p.licenses.push('driver'); stat(p, 'happiness', 8); return ok('I passed my driving test!', 'big'); } return ok(score < 0.7 ? 'I failed the theory test.' : 'I passed the theory but failed the practical. I clipped a kerb.', 'bad'); } },
  { id: 'boatlicence', cat: 'Licences', label: 'Get a boating licence', desc: 'Required for sailboats and yachts.', min: 16, lock: all(notPrison, cost(600), (s, p) => (p.licenses.includes('boat') ? 'Already licensed.' : undefined)),
    run: (s, p) => { charge(s, p, 600, 'Education', 'Boating course'); if (R(s).chance(0.75)) { p.licenses.push('boat'); return ok('I passed my boating licence.'); } return ok('I failed my boating exam. Port and starboard confuse me.', 'bad'); } },
  { id: 'pilotlicence', cat: 'Licences', label: 'Get a private pilot licence', desc: 'Required to fly your own aircraft.', min: 17, lock: all(notPrison, cost(15000), (s, p) => (p.licenses.includes('pilot') ? 'Already licensed.' : p.stats.smarts < 45 ? 'Requires smarts of 45+.' : undefined)),
    run: (s, p) => { charge(s, p, 15000, 'Education', 'Flight training'); if (R(s).chance(0.55 + p.stats.smarts / 300)) { p.licenses.push('pilot'); stat(p, 'happiness', 8); return ok('I earned my private pilot licence!', 'big'); } return ok('I failed my flight check. I can retake it next year.', 'bad'); } },

  // ---------------------------------------------------------------- money & gambling
  { id: 'lottery', cat: 'Money', label: 'Buy a lottery ticket', desc: 'Simulated money only. Very long odds.', min: 18, lock: (s, p) => (!s.opts.gambling ? 'Gambling content is turned off in settings.' : notPrison(s, p) ?? cost(2)(s, p)),
    run: (s, p) => { const n = use(s, 'act:lottery'); if (n > 10) return ok('You have bought enough tickets this year.', 'neutral'); charge(s, p, 2, 'Gambling', 'Lottery ticket'); const r = cheatOn(s, 'luckyLottery') ? 0 : R(s).next(); if (r < 0.00002) { const w = price(s, p.country, 25000000); pay(s, p, w, 'Gambling', 'LOTTERY JACKPOT'); counter(s, 'lotteryJackpot'); return ok(`I WON THE LOTTERY JACKPOT: ${money(s, w)}!!!`, 'big'); } if (r < 0.002) { const w = price(s, p.country, 1000); pay(s, p, w, 'Gambling', 'Lottery prize'); return ok(`I matched four numbers and won ${money(s, w)}.`); } if (r < 0.03) { const w = price(s, p.country, 10); pay(s, p, w, 'Gambling', 'Lottery prize'); return ok(`I won ${money(s, w)}. Basically broke even.`, 'neutral'); } return ok('No luck with the lottery.', 'neutral'); } },
  { id: 'roulette', cat: 'Money', label: 'Play roulette at the casino', desc: 'Simulated money only.', min: 18, minigame: 'roulette', lock: (s, p) => (!s.opts.gambling ? 'Gambling content is turned off in settings.' : notPrison(s, p) ?? (p.cash < price(s, p.country, 20) ? 'You need some cash to play.' : undefined)),
    run: () => ok('I left the roulette table.', 'neutral') },
  { id: 'casino', cat: 'Money', label: 'Play blackjack at the casino', desc: 'A card game played with simulated money.', min: 18, minigame: 'blackjack', lock: (s, p) => (!s.opts.gambling ? 'Gambling content is turned off in settings.' : notPrison(s, p) ?? (p.cash < price(s, p.country, 20) ? 'You need some cash to play.' : undefined)),
    run: (s) => ok(`I left the casino. ${R(s).pick(['The house always wins.', 'The lights and noise were overwhelming.', 'I promised myself I would stop while I was ahead.'])}`, 'neutral') },

  // ---------------------------------------------------------------- pets
  { id: 'adoptpet', cat: 'Pets', label: 'Adopt a pet', desc: 'Visit a shelter or breeder.', min: 10, lock: notPrison,
    options: (s, p) => PETS.flatMap((d) => [{ id: `${d.species}|shelter`, label: `${d.species} — animal shelter`, detail: money(s, price(s, p.country, d.fee)) }, ...(d.species === 'Dog' || d.species === 'Cat' || d.species === 'Horse' ? [{ id: `${d.species}|breeder`, label: `${d.species} — breeder`, detail: money(s, price(s, p.country, d.fee * 4)) }] : [])]),
    run: (s, p, a) => { const [sp, src] = (a ?? 'Dog|shelter').split('|') as [string, 'shelter' | 'breeder']; return ok(adoptPet(s, p, sp, src)); } },

  // ---------------------------------------------------------------- supernatural (optional mode)
  { id: 'feed', cat: 'Supernatural', label: 'Feed (blood bank, abstract)', desc: 'Quench the thirst. Only for vampires.', min: 0, lock: (s, p) => (!s.opts.supernatural ? 'Supernatural mode is off.' : p.flags.vampire === undefined ? 'Only vampires can do this.' : undefined),
    run: (s, p) => { if (p.cash >= price(s, p.country, 200)) charge(s, p, 200, 'Other', 'Blood bank (supernatural)'); p.flags.thirst = 0; stat(p, 'health', 8); stat(p, 'happiness', 4); return ok('I slipped into the night and quenched my thirst. I feel alive again — so to speak.'); } },
  { id: 'nightwalk', cat: 'Supernatural', label: 'Walk the city at night', desc: 'The night belongs to you.', min: 0, lock: (s, p) => (!s.opts.supernatural ? 'Supernatural mode is off.' : p.flags.vampire === undefined ? 'Only vampires can do this.' : undefined),
    run: (s, p) => { stat(p, 'happiness', 4); return ok(R(s).pick(['I watched the city lights from a rooftop until dawn crept close.', 'I wandered empty streets, remembering how they looked a century ago.', 'I listened to a late-night jazz band from the shadows.'])); } },
  { id: 'cure', cat: 'Supernatural', label: 'Seek a cure for vampirism', desc: 'Rumours speak of an ancient remedy. You would start ageing again.', min: 0, lock: (s, p) => (!s.opts.supernatural ? 'Supernatural mode is off.' : p.flags.vampire === undefined ? 'You are not a vampire.' : cost(25000)(s, p)),
    run: (s, p) => { charge(s, p, 25000, 'Other', 'Ancient remedy'); if (R(s).chance(0.35)) { delete p.flags.vampire; delete p.flags.thirst; return ok('The remedy worked. My heart beats again — and I will grow old like everyone else.', 'big'); } return ok('The remedy did nothing but give me a headache.', 'bad'); } },

  // ---------------------------------------------------------------- crime (abstract)
  ...CRIMES.map((c): Activity => ({
    id: 'crime:' + c.id, cat: 'Crime', label: c.name, desc: `${c.desc} (Abstract risk roll — consequences are serious.)`, min: c.minAge,
    lock: (s, p) => crimeLock(s, p, c),
    run: (s, p) => { const r = commitCrime(s, p, c.id); return { text: r.text, tone: r.arrested ? 'bad' : 'neutral' }; },
  })),

  // ---------------------------------------------------------------- special careers
  ...(['actor', 'musician', 'athlete', 'politician', 'creator'] as const).map((k): Activity => ({
    id: 'fame:' + k, cat: 'Special Careers', label: `Pursue ${FAME[k].name.toLowerCase()}`, desc: FAME[k].blurb, min: FAME[k].minAge,
    lock: (s, p) => fameLock(s, p, k),
    ...(k === 'athlete' ? { options: () => SPORTS.map((x) => ({ id: x, label: x })) } : k === 'politician' ? { options: () => PARTIES.map((x) => ({ id: x, label: x })) } : k === 'musician' ? { options: () => ['Pop', 'Rock', 'Hip-Hop', 'Jazz', 'Electronic', 'Folk', 'R&B', 'Classical', 'Country', 'Metal'].map((x) => ({ id: x, label: x })) } : k === 'creator' ? { options: () => ['Gaming', 'Comedy', 'Education', 'Cooking', 'Fitness', 'Travel', 'Music', 'Tech Reviews', 'Lifestyle'].map((x) => ({ id: x, label: x })) } : {}),
    run: (s, p, a) => ok(startFame(s, p, k, a), 'big'),
  })),
];

export const ACTIVITY_BY_ID: Record<string, Activity> = Object.fromEntries(ACTIVITIES.map((a) => [a.id, a]));

export function activityLock(s: GameState, p: Person, a: Activity): string | undefined {
  const age = ageOf(s, p);
  if (age < a.min) return `Available from age ${a.min}.`;
  if (a.max !== undefined && age > a.max) return `Only available up to age ${a.max}.`;
  return a.lock?.(s, p);
}

export function runActivity(s: GameState, p: Person, id: string, arg?: string, score?: number): Outcome {
  const a = ACTIVITY_BY_ID[id];
  if (!a) return { text: 'Unknown activity.', tone: 'bad' };
  const lock = activityLock(s, p, a);
  if (lock) return { text: lock, tone: 'bad' };
  if (a.options && arg) {
    const opt = a.options(s, p).find((o) => o.id === arg);
    if (opt?.locked) return { text: opt.locked, tone: 'bad' };
  }
  const out = a.run(s, p, arg, score);
  const drinks: Record<string, number> = { nightclub: 1.5, party: 1, pubquiz: 0.6 };
  if (drinks[id] && ageOf(s, p) >= 16 && s.era === 'modern') useHabit(s, p, 'alcohol', drinks[id]!, true);
  if ((id === 'casino' || id === 'roulette') && !out.minigame) useHabit(s, p, 'gambling', 1, true);
  if (out.text && !out.minigame) log(s, out.text, out.tone);
  return out;
}
