// Living day by day in modern life (optional — the year button still works).
// A day has four parts; what you do in each changes your needs (food, energy,
// social, fun, hygiene), and your needs, the weather and your habits shape how
// you feel. Small daily gains add up — within sensible yearly limits.
import { clamp } from './rng.js';
import type { GameState, Person, DayNeeds, HabitKey } from './types.js';
import { R, ageOf, stat, ext, pay, price, feel, use, useCount } from './core.js';
import { isRomantic } from './relationships.js';
import { todayWeather, type Weather } from './weather.js';
import { useHabit, HABITS, HABIT_KEYS } from './habits.js';
import { myPhone } from './phone.js';
import { track } from '../content/careers.js';
import { country } from '../content/world.js';
import { SUBSTANCE_HABITS, substancesOn } from './content.js';

export const SLOTS = ['Morning', 'Afternoon', 'Evening', 'Night'] as const;
const WEEKDAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function dateOf(year: number, doy: number): { weekday: string; label: string; weekend: boolean; month: number; day: number } {
  const first = new Date(Date.UTC(Math.max(100, Math.min(275000, year)), 0, 1)).getUTCDay();
  const wd = (first + doy - 1) % 7;
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const lengths = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  let m = 0; let left = doy;
  while (m < 11 && left > lengths[m]!) { left -= lengths[m]!; m++; }
  return { weekday: WEEKDAY[wd]!, label: `${WEEKDAY[wd]!.slice(0, 3)} ${left} ${MONTH[m]}`, weekend: wd === 0 || wd === 6, month: m, day: left };
}

export function dayLock(s: GameState, p: Person): string | undefined {
  if (s.era !== 'modern') return s.era === 'medieval' ? 'Medieval Life already runs day by day.' : 'Not in this era.';
  if (!p.alive) return 'Not possible.';
  if (p.home.kind === 'prison') return 'Days in prison all look the same.';
  if (ageOf(s, p) < 5) return 'You are too young to plan your own days.';
  if (s.pending.length) return 'Respond to the events first.';
  return undefined;
}

export function needsOf(p: Person): DayNeeds { return (p.dayNeeds ??= { food: 70, energy: 75, social: 60, fun: 60, hygiene: 70 }); }

function bump(n: DayNeeds, d: Partial<DayNeeds>): void {
  for (const k of Object.keys(d) as (keyof DayNeeds)[]) n[k] = Math.round(clamp(n[k] + (d[k] ?? 0)));
}

/** Fractional daily progress that turns into real stat points (capped per year). */
const CAPS: Record<string, number> = { fitness: 10, smarts: 6, looks: 3, health: 6, perf: 12, karma: 4 };
function acc(s: GameState, p: Person, key: 'fitness' | 'smarts' | 'looks' | 'health' | 'perf' | 'karma', amt: number): void {
  const k = `acc:${key}`;
  let v = (p.flags[k] ?? 0) + amt;
  while (Math.abs(v) >= 1) {
    const step = v > 0 ? 1 : -1;
    if (step > 0 && useCount(s, `daygain:${key}`) >= (CAPS[key] ?? 5)) { v = 0; break; }
    if (step > 0) use(s, `daygain:${key}`);
    if (key === 'fitness') ext(p, 'fitness', step);
    else if (key === 'karma') ext(p, 'karma', step);
    else if (key === 'perf') { if (p.job) p.job.perf = Math.round(clamp(p.job.perf + step * 2)); if (p.edu.current) p.edu.current.perf = Math.round(clamp(p.edu.current.perf + step * 2)); }
    else stat(p, key, step);
    v -= step;
  }
  p.flags[k] = Math.round(v * 100) / 100;
}

function cost(s: GameState, p: Person, usd: number, what: string): boolean {
  if (ageOf(s, p) < 16 || p.home.kind === 'parents' && ageOf(s, p) < 18) return true; // parents pay
  const c = price(s, p.country, usd);
  if (p.cash < c) return false;
  pay(s, p, -c, 'Daily life', what);
  return true;
}

export interface DayOption { id: string; label: string; emoji: string; desc: string; locked?: string; slots?: number }

function partnerOf(s: GameState, p: Person): Person | undefined {
  const e = Object.entries(p.rels).find(([id, r]) => isRomantic(r.kind) && s.people[id]?.alive);
  return e ? s.people[e[0]] : undefined;
}
function friendToSee(s: GameState, p: Person): Person | undefined {
  let best: Person | undefined; let score = -1e9;
  for (const [id, r] of Object.entries(p.rels)) {
    const o = s.people[id];
    if (!o?.alive || !['friend', 'bestfriend', 'sibling', 'coworker', 'classmate'].includes(r.kind) || Math.abs(ageOf(s, o) - ageOf(s, p)) > 25) continue;
    const sc = r.aff + (s.year - r.last) * 15;
    if (sc > score) { score = sc; best = o; }
  }
  return best;
}
function cravingOf(s: GameState, p: Person): HabitKey | undefined {
  return HABIT_KEYS.find((k) => (p.habits?.[k]?.dep ?? 0) >= 35 && !(s.today ?? []).some((t) => t.startsWith(`#${k}`)));
}

export function dayOptions(s: GameState, p: Person): DayOption[] {
  const slot = s.slot ?? 0;
  const age = ageOf(s, p);
  const date = dateOf(s.year, s.doy ?? 1);
  const w = todayWeather(s, p);
  const out: DayOption[] = [];
  const add = (o: DayOption) => out.push(o);
  const badWeather = w.sky === 'storm' || w.sky === 'snow';
  const job = p.job;
  const partTime = job ? track(job.trackId).partTime : false;
  const ed = p.edu.current;
  const holiday = (date.month === 11 && date.day === 25) || (date.month === 0 && date.day === 1);
  const workday = !date.weekend && !holiday;
  const adultCash = age >= 16;
  if (slot === 0) {
    if (job && workday) add({ id: 'work', label: partTime ? 'Go to work (part-time)' : 'Go to work', emoji: '💼', desc: `A day as ${track(job.trackId).levels[job.level]?.title ?? 'staff'}. Takes the morning and afternoon.`, slots: 2 });
    if (ed && workday) add({ id: 'school', label: ed.kind === 'university' || ed.kind === 'grad' ? 'Go to lectures' : 'Go to school', emoji: '🎒', desc: 'Takes the morning and afternoon.', slots: 2 });
    if ((job || ed) && workday) add({ id: 'skip', label: job ? 'Call in sick' : 'Skip school', emoji: '🤒', desc: job ? 'A day off you shouldn’t take.' : 'You might get caught.' });
    add({ id: 'breakfast', label: 'Have breakfast', emoji: '🥣', desc: 'The most important meal, apparently.' });
    add({ id: 'run', label: 'Go for a run', emoji: '🏃', desc: `${w.emoji} ${w.temp}°C outside.`, ...(badWeather ? { locked: `It’s ${w.label.toLowerCase()} outside.` } : age < 8 ? { locked: 'You are a bit young to go running alone.' } : {}) });
    add({ id: 'shower', label: 'Shower and get ready', emoji: '🚿', desc: 'Feel human again.' });
    if (!workday || (!job && !ed)) add({ id: 'liein', label: 'Lie in', emoji: '😴', desc: 'Nowhere to be.' });
  } else if (slot === 1) {
    add({ id: 'lunch', label: 'Make lunch', emoji: '🥪', desc: 'Cheap and cheerful.' });
    if (adultCash) add({ id: 'lunchout', label: 'Lunch out', emoji: '🍜', desc: 'Treat yourself.' });
    const f = friendToSee(s, p);
    add({ id: 'friend', label: f ? `See ${f.first}` : 'See a friend', emoji: '☕', desc: f ? `${w.sky === 'sunny' ? 'A walk in the park' : 'Coffee'} with ${f.first}.` : 'You need friends first.', ...(f ? {} : { locked: 'You don’t have friends to see.' }) });
    add({ id: 'gym', label: 'Gym session', emoji: '🏋️', desc: 'Sweat it out indoors.', ...(age < 14 ? { locked: 'Gyms are for 14 and over.' } : {}) });
    add({ id: 'read', label: 'Read a book', emoji: '📖', desc: 'Quiet and good for you.' });
    add({ id: 'chores', label: 'Clean and tidy', emoji: '🧽', desc: 'Your space, your mood.' });
    add({ id: 'nap', label: 'Have a nap', emoji: '💤', desc: 'Recharge.' });
    if (adultCash) add({ id: 'shop', label: 'Go shopping', emoji: '🛍️', desc: 'Browse, buy, regret.' });
  } else if (slot === 2) {
    add({ id: 'cook', label: 'Cook dinner', emoji: '🍲', desc: 'Healthy and cheap.' });
    if (adultCash) add({ id: 'takeaway', label: 'Order a takeaway', emoji: '🍕', desc: 'Easy. Not so healthy.' });
    if (adultCash) add({ id: 'dinnerout', label: 'Dinner out', emoji: '🍽️', desc: 'A proper evening.' });
    const pt = partnerOf(s, p);
    if (pt) add({ id: 'partner', label: `Evening with ${pt.first}`, emoji: '❤️', desc: 'Just the two of you.' });
    if (age >= Math.max(16, country(p.country).drinkAge) || !substancesOn(s)) add({ id: 'pub', label: substancesOn(s) ? 'Drinks with friends' : 'Coffee with friends', emoji: substancesOn(s) ? '🍻' : '☕', desc: substancesOn(s) ? 'A few drinks, a lot of laughs.' : 'Cake, gossip and a lot of laughs.', ...(friendToSee(s, p) ? {} : { locked: 'You don’t have friends to go with.' }) });
    add({ id: 'tv', label: 'TV or games', emoji: '🎮', desc: 'Switch off.' });
    if (ed) add({ id: 'study', label: 'Study', emoji: '📚', desc: 'Homework, revision, coursework.' });
    if (myPhone(s, p)) add({ id: 'scroll', label: 'Scroll your phone', emoji: '📱', desc: 'Just five minutes…' });
    const k = cravingOf(s, p);
    if (k && (!SUBSTANCE_HABITS.has(k) || substancesOn(s))) add({ id: `crave:${k}`, label: `Give in to the craving`, emoji: '🫠', desc: `You really want to ${HABITS[k].verb}.` });
  } else {
    add({ id: 'bedearly', label: 'Go to bed early', emoji: '🛌', desc: 'Nine hours. Bliss.' });
    add({ id: 'bed', label: 'Go to bed', emoji: '🌙', desc: 'A normal night.' });
    add({ id: 'late', label: 'Stay up late', emoji: '🦉', desc: 'Just one more episode.' });
    if (date.weekend && age >= 16) add({ id: 'party', label: 'Go out partying', emoji: '🪩', desc: 'The night is young.' });
  }
  return out;
}

const SLOT_DECAY: Partial<DayNeeds> = { food: -12, energy: -9, social: -5, fun: -6, hygiene: -6 };

/** Do something with this part of the day. Returns what happened, and whether the day is over. */
export function dayAction(s: GameState, p: Person, id: string): { text: string; dayOver: boolean; yearOver: boolean } {
  const lock = dayLock(s, p);
  if (lock) return { text: lock, dayOver: false, yearOver: false };
  s.doy ??= 1; s.slot ??= 0; s.today ??= [];
  const opt = dayOptions(s, p).find((o) => o.id === id);
  if (!opt) return { text: 'Not now.', dayOver: false, yearOver: false };
  if (opt.locked) return { text: opt.locked, dayOver: false, yearOver: false };
  const n = needsOf(p);
  const rng = R(s);
  const w = todayWeather(s, p);
  let t = '';
  let sleep = 0;
  switch (id) {
    case 'work': {
      bump(n, { energy: -22, social: 8, fun: -10, food: -8 });
      acc(s, p, 'perf', n.energy < 25 ? -0.3 : 0.4);
      t = rng.pick(['A long day at work.', 'Meetings, emails, coffee. Repeat.', 'Busy, but I got things done.', 'The day dragged.', 'A good day at work, actually.']);
      if (n.energy < 20) t += ' I was running on empty.';
      break;
    }
    case 'school': bump(n, { energy: -18, social: 12, fun: -4, food: -8 }); acc(s, p, 'smarts', 0.18); acc(s, p, 'perf', 0.3); t = rng.pick(['Lessons, lunch, more lessons.', 'I actually learned something today.', 'Long day of classes.']); break;
    case 'skip': {
      bump(n, { fun: 15, energy: 6 });
      acc(s, p, 'perf', -1.2);
      if (p.edu.current && !p.job && rng.chance(0.25)) {
        for (const pid of p.parents) { const o = s.people[pid]; if (o?.alive) feel(s, o, p, -4, -4, 0, { t: 'caught me skipping school', w: -3 }); }
        t = 'I skipped school — and the school called home.';
      } else t = p.job ? 'I called in sick and spent the day on the sofa.' : 'I skipped school. Nobody noticed. This time.';
      break;
    }
    case 'breakfast': cost(s, p, 2, 'Breakfast'); bump(n, { food: 30, energy: 5 }); t = 'Breakfast. A good start.'; break;
    case 'run': bump(n, { energy: -18, hygiene: -25, fun: 6 }); acc(s, p, 'fitness', 0.5); acc(s, p, 'health', 0.1); ext(p, 'stress', -1); t = w.sky === 'rain' ? 'A run in the rain. Soaked, but alive.' : w.sky === 'heatwave' ? 'A run in the heat — I should have gone earlier.' : 'A good run.'; if (w.sky === 'heatwave') stat(p, 'health', -1); break;
    case 'shower': bump(n, { hygiene: 60, fun: 2 }); t = 'Shower, clean clothes, ready.'; break;
    case 'liein': bump(n, { energy: 22, fun: 6 }); t = 'A glorious lie-in.'; break;
    case 'lunch': cost(s, p, 4, 'Lunch'); bump(n, { food: 40 }); t = 'A sandwich at home.'; break;
    case 'lunchout': if (!cost(s, p, 15, 'Lunch out')) return { text: 'You can’t afford it.', dayOver: false, yearOver: false }; bump(n, { food: 45, fun: 10 }); t = 'Lunch out. Delicious.'; break;
    case 'friend': {
      const f = friendToSee(s, p)!;
      cost(s, p, 8, `Coffee with ${f.first}`);
      feel(s, f, p, rng.int(2, 4), 1);
      p.rels[f.id]!.last = s.year;
      bump(n, { social: 40, fun: 18 });
      t = `${w.sky === 'sunny' ? 'A walk in the sunshine' : 'Coffee'} with ${f.first}. ${rng.pick(['We caught up on everything.', 'We laughed a lot.', 'Just what I needed.'])}`;
      break;
    }
    case 'gym': if (!cost(s, p, 8, 'Gym')) return { text: 'You can’t afford the gym.', dayOver: false, yearOver: false }; bump(n, { energy: -20, hygiene: -25, fun: 4 }); acc(s, p, 'fitness', 0.6); t = 'A solid gym session.'; break;
    case 'read': bump(n, { fun: 8 }); acc(s, p, 'smarts', 0.2); t = 'A few chapters of a good book.'; break;
    case 'chores': bump(n, { hygiene: 15, fun: -5 }); ext(p, 'stress', -1); t = 'Hoovered, washed up, sorted. The place feels better.'; break;
    case 'nap': bump(n, { energy: 20 }); t = 'A nap. Heaven.'; break;
    case 'shop': cost(s, p, 30, 'Shopping'); bump(n, { fun: 12, energy: -6 }); t = 'A wander round the shops.'; break;
    case 'cook': cost(s, p, 5, 'Groceries'); bump(n, { food: 50, fun: 3 }); acc(s, p, 'health', 0.08); t = rng.pick(['Home-cooked dinner.', 'I tried a new recipe. Not bad!', 'Pasta again.']); break;
    case 'takeaway': if (!cost(s, p, 18, 'Takeaway')) return { text: 'You can’t afford a takeaway.', dayOver: false, yearOver: false }; bump(n, { food: 55, fun: 10 }); acc(s, p, 'health', -0.08); t = 'Takeaway on the sofa.'; break;
    case 'dinnerout': if (!cost(s, p, 35, 'Dinner out')) return { text: 'You can’t afford it.', dayOver: false, yearOver: false }; bump(n, { food: 55, social: 20, fun: 15 }); t = 'Dinner out. Lovely evening.'; break;
    case 'partner': { const pt = partnerOf(s, p)!; feel(s, pt, p, rng.int(3, 5), 1); p.rels[pt.id]!.last = s.year; bump(n, { social: 40, fun: 15 }); t = `A quiet evening with ${pt.first}.`; break; }
    case 'pub': {
      if (!cost(s, p, 25, 'Drinks')) return { text: 'You can’t afford a round.', dayOver: false, yearOver: false };
      const f = friendToSee(s, p);
      if (f) { feel(s, f, p, 2); p.rels[f.id]!.last = s.year; }
      if (substancesOn(s)) { useHabit(s, p, 'alcohol', 0.5, true); s.today.push('#alcohol'); }
      bump(n, { social: 35, fun: 22, energy: -10 });
      t = substancesOn(s) ? `Drinks${f ? ` with ${f.first}` : ''}. ${rng.pick(['Good times.', 'One became five.', 'We closed the place.'])}` : `Coffee${f ? ` with ${f.first}` : ''}. ${rng.pick(['Good times.', 'Two hours of gossip.', 'We stayed until they stacked the chairs.'])}`;
      break;
    }
    case 'tv': bump(n, { fun: 25, energy: 4 }); useHabit(s, p, 'screens', 0.1, true); t = rng.pick(['A whole season in one evening.', 'Gaming till late.', 'A good film.']); break;
    case 'study': bump(n, { fun: -10, energy: -8 }); acc(s, p, 'smarts', 0.3); acc(s, p, 'perf', 0.4); t = 'An evening of studying.'; break;
    case 'scroll': bump(n, { fun: 8, energy: -3 }); useHabit(s, p, 'screens', 0.15, true); s.today.push('#screens'); t = 'Five minutes became two hours.'; break;
    case 'bedearly': sleep = 9; break;
    case 'bed': sleep = 7.5; break;
    case 'late': bump(n, { fun: 15 }); sleep = 5; t = 'One more episode. Then another.'; break;
    case 'party': if (!cost(s, p, 40, 'A night out')) return { text: 'You can’t afford a night out.', dayOver: false, yearOver: false }; if (substancesOn(s)) { useHabit(s, p, 'alcohol', 1, true); s.today.push('#alcohol'); } bump(n, { social: 35, fun: 40, energy: -15 }); sleep = 4; t = substancesOn(s) ? 'A massive night out.' : 'We danced until the lights came on.'; break;
    default: {
      if (id.startsWith('crave:')) {
        const k = id.slice(6) as HabitKey;
        useHabit(s, p, k, 0.5, true);
        s.today.push(`#${k}`);
        bump(n, { fun: 10 });
        ext(p, 'stress', -2);
        t = `I gave in and ${k === 'alcohol' ? 'had a drink' : k === 'nicotine' ? 'had a cigarette' : k === 'gambling' ? 'placed a bet' : k === 'screens' ? 'scrolled for hours' : 'used'}.`;
        if (k === 'gambling' && adultCashOf(s, p)) { const stake = price(s, p.country, 20); const win = rng.chance(0.4); pay(s, p, win ? stake : -stake, 'Gambling', win ? 'Small win' : 'Lost a bet'); }
      }
    }
  }
  if (t) s.today.push(t);
  // time passes
  const slots = opt.slots ?? 1;
  for (let i = 0; i < slots; i++) bump(n, SLOT_DECAY);
  s.slot = (s.slot ?? 0) + slots;
  if (sleep || s.slot >= SLOTS.length) {
    const end = endDay(s, p, sleep || 6);
    return { text: [t, end.text].filter(Boolean).join(' '), dayOver: true, yearOver: end.yearOver };
  }
  return { text: t, dayOver: false, yearOver: false };
}
function adultCashOf(s: GameState, p: Person): boolean { return ageOf(s, p) >= 18; }

export function endDay(s: GameState, p: Person, sleep: number): { text: string; yearOver: boolean } {
  const n = needsOf(p);
  const w: Weather = todayWeather(s, p);
  const notes: string[] = [];
  if (n.food < 25) { acc(s, p, 'health', -0.4); stat(p, 'happiness', -1); notes.push('I went to bed hungry.'); }
  if (n.energy < 15) { ext(p, 'stress', 2); notes.push('I was exhausted.'); }
  if (n.hygiene < 25) { acc(s, p, 'looks', -0.3); notes.push('I really needed a shower.'); }
  if (n.social < 25) { stat(p, 'happiness', -1); p.flags.lonelyDays = (p.flags.lonelyDays ?? 0) + 1; notes.push('I felt lonely.'); }
  if (n.fun < 25) ext(p, 'stress', 1);
  const good = n.food >= 55 && n.energy >= 35 && n.social >= 50 && n.fun >= 50 && n.hygiene >= 50;
  if (good) { stat(p, 'happiness', 1); ext(p, 'stress', -1); }
  if (w.sky === 'sunny' && (s.today ?? []).some((x) => /walk|run|park/i.test(x))) stat(p, 'happiness', 1);
  // cravings you resisted all day slowly lose their grip
  for (const k of HABIT_KEYS) {
    const h = p.habits?.[k];
    if (!h || h.dep < 35 || (s.today ?? []).some((x) => x.startsWith(`#${k}`))) continue;
    ext(p, 'stress', 1);
    p.flags[`resist:${k}`] = (p.flags[`resist:${k}`] ?? 0) + 1;
    if ((p.flags[`resist:${k}`] ?? 0) % 5 === 0) h.dep = Math.max(0, h.dep - 1);
  }
  // sleep
  n.energy = Math.round(clamp(n.energy * 0.35 + sleep * 9.5));
  bump(n, { food: -15, hygiene: -10, social: -6, fun: -4 });
  if (sleep < 6) acc(s, p, 'health', -0.15);
  const summary = good ? 'A good day.' : notes.join(' ');
  s.doy = (s.doy ?? 1) + 1;
  s.slot = 0;
  s.today = [];
  return { text: summary, yearOver: (s.doy ?? 1) > 365 };
}

export interface DayView { doy: number; date: string; weekday: string; slot: string; slotIndex: number; weather: Weather; needs: DayNeeds; today: string[]; options: DayOption[] }
export function dayView(s: GameState, p: Person): DayView {
  s.doy ??= 1; s.slot ??= 0; s.today ??= [];
  const d = dateOf(s.year, s.doy);
  return { doy: s.doy, date: d.label, weekday: d.weekday, slot: SLOTS[Math.min(3, s.slot)]!, slotIndex: s.slot, weather: todayWeather(s, p), needs: { ...needsOf(p) }, today: s.today.filter((x) => !x.startsWith('#')), options: dayOptions(s, p) };
}
