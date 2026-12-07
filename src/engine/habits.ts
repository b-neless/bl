// Habits, addiction and mental health. Drinking, smoking, drugs, gambling and
// screens build dependence; dependence costs money, health, work and
// relationships, brings cravings and withdrawal, and can be beaten — with
// willpower, support groups, therapy or rehab — and relapsed into.
// Mental health responds to what is actually happening in your life.
import { clamp } from './rng.js';
import type { GameState, Person, Habit, HabitKey } from './types.js';
import { R, ageOf, log, stat, ext, pay, price, money, feel, use, useCount, counter } from './core.js';
import { country } from '../content/world.js';
import { endJob } from './career.js';
import { addFact } from './worldtick.js';
import { cheatOn } from './cheatflags.js';
import { SUBSTANCE_HABITS, substancesOn, hardOn } from './content.js';

export const HABITS: Record<HabitKey, { name: string; noun: string; verb: string; illegal: boolean; minAge: number; gain: number; usd: number }> = {
  alcohol: { name: 'Alcohol', noun: 'drinking', verb: 'have a drink', illegal: false, minAge: 16, gain: 5, usd: 900 },
  nicotine: { name: 'Nicotine', noun: 'smoking', verb: 'smoke', illegal: false, minAge: 14, gain: 9, usd: 1800 },
  cannabis: { name: 'Cannabis', noun: 'smoking weed', verb: 'smoke weed', illegal: true, minAge: 15, gain: 5, usd: 1100 },
  stimulants: { name: 'Party drugs', noun: 'taking drugs', verb: 'take something', illegal: true, minAge: 16, gain: 10, usd: 4500 },
  gambling: { name: 'Gambling', noun: 'gambling', verb: 'bet', illegal: false, minAge: 18, gain: 6, usd: 3000 },
  screens: { name: 'Screens', noun: 'doomscrolling', verb: 'scroll', illegal: false, minAge: 8, gain: 4, usd: 0 },
};
export const HABIT_KEYS = Object.keys(HABITS) as HabitKey[];

export function habitLevel(h: Habit | undefined): 'none' | 'occasional' | 'regular' | 'dependent' | 'addicted' | 'severe' {
  if (!h || h.dep < 5) return 'none';
  return h.dep >= 85 ? 'severe' : h.dep >= 60 ? 'addicted' : h.dep >= 35 ? 'dependent' : h.dep >= 15 ? 'regular' : 'occasional';
}
export const LEVEL_LABEL: Record<ReturnType<typeof habitLevel>, string> = { none: '', occasional: 'Occasional', regular: 'Regular', dependent: 'Dependent', addicted: 'Addicted', severe: 'Severe addiction' };

function habit(s: GameState, p: Person, k: HabitKey): Habit {
  p.habits ??= {};
  return (p.habits[k] ??= { dep: 0, uses: 0, since: s.year, last: s.year, clean: 0, quits: 0 });
}

function syncFlags(p: Person): void {
  // older systems read these flags (health, pledges): keep them truthful
  const on = (k: HabitKey) => (p.habits?.[k]?.dep ?? 0) >= 25 && !p.habits?.[k]?.recovering;
  if (on('nicotine')) p.flags.smoker = 1; else delete p.flags.smoker;
  if (on('alcohol')) p.flags.drinker = 1; else delete p.flags.drinker;
  if (on('gambling')) p.flags.gambler = 1; else delete p.flags.gambler;
}

/** One use. Returns a short sentence; may have consequences on the spot. */
export function useHabit(s: GameState, p: Person, k: HabitKey, n = 1, quiet = false): string {
  const d = HABITS[k];
  if (SUBSTANCE_HABITS.has(k) && !substancesOn(s)) return '';
  const h = habit(s, p, k);
  const rng = R(s);
  const before = habitLevel(h);
  const stressy = p.ext.stress > 70 ? 1.3 : 1;
  const prone = (p.traits.includes('impulsive') ? 1.2 : 1) * (p.traits.includes('disciplined') ? 0.8 : 1);
  h.dep = Math.round(clamp(h.dep + d.gain * n * (1 - h.dep / 130) * stressy * prone));
  h.uses += n;
  h.last = s.year;
  h.clean = 0;
  if (h.recovering) { delete h.recovering; h.relapses = (h.relapses ?? 0) + 1; if (!quiet) log(s, `I relapsed — back to ${d.noun}.`, 'bad'); }
  let out = '';
  switch (k) {
    case 'alcohol': stat(p, 'happiness', 2); ext(p, 'stress', -3); if (n >= 2) stat(p, 'health', -1); break;
    case 'nicotine': ext(p, 'stress', -2); break;
    case 'cannabis': ext(p, 'stress', -4); stat(p, 'happiness', 2); break;
    case 'stimulants': {
      stat(p, 'happiness', 5); stat(p, 'health', -3);
      if (hardOn(s) && rng.chance(0.012 + h.dep / 1800)) {
        stat(p, 'health', -28); ext(p, 'stress', 15);
        pay(s, p, -price(s, p.country, country(p.country).universalHealth ? 0 : 3500), 'Health', 'Emergency treatment');
        counter(s, 'overdoses');
        log(s, 'I collapsed after taking something at a party and woke up in hospital. It was very nearly the end.', 'bad');
        out = ' I ended up in A&E.';
      }
      break;
    }
    case 'screens': stat(p, 'happiness', 1); break;
    case 'gambling': break;
  }
  if (d.illegal && s.opts.crime && rng.chance(k === 'stimulants' ? 0.03 : 0.012)) {
    p.justice.record.push({ crime: `Possession (${d.name.toLowerCase()})`, year: s.year, outcome: 'Caution' });
    p.justice.heat = Math.min(100, p.justice.heat + 10);
    addFact(s, p.id, 'crime', `was caught with drugs`, true, [], 5);
    log(s, 'The police searched me and found drugs. I got a formal caution — it’s on my record now.', 'bad');
    out += ' The police caught me with it.';
  }
  const after = habitLevel(h);
  if (!quiet && after !== before && (after === 'dependent' || after === 'addicted')) log(s, after === 'addicted' ? `I think I’m addicted to ${d.noun}.` : `${d.noun.charAt(0).toUpperCase() + d.noun.slice(1)} has become a habit I struggle to skip.`, 'bad');
  syncFlags(p);
  return out;
}

// ------------------------------------------------------------ quitting
export function quitLock(s: GameState, p: Person, k: HabitKey): string | undefined {
  const h = p.habits?.[k];
  if (!h || h.dep < 5) return `You don’t have a ${HABITS[k].noun} habit.`;
  if (h.recovering === s.year) return 'You are already trying to stay clean this year.';
  if (useCount(s, `quit:${k}`) >= 1) return 'You already tried this year.';
  return undefined;
}

export function quitHabit(s: GameState, p: Person, k: HabitKey): string {
  const lock = quitLock(s, p, k);
  if (lock) return lock;
  use(s, `quit:${k}`);
  const h = habit(s, p, k);
  const rng = R(s);
  h.quits += 1;
  const support = (useCount(s, 'meeting') * 0.04) + (useCount(s, 'act:therapy') ? 0.12 : 0) + (h.rehab === s.year ? 0.3 : 0);
  const chance = clamp(0.25 + p.ext.discipline / 250 - h.dep / 260 + support + (k === 'nicotine' ? -0.08 : 0), 0.05, 0.9);
  if (rng.chance(chance)) {
    h.dep = Math.round(clamp(h.dep * 0.6 - 8));
    h.recovering = s.year;
    h.uses = 0;
    ext(p, 'stress', 6);
    syncFlags(p);
    return `I quit ${HABITS[k].noun}. The first weeks were brutal — but I’m doing it.`;
  }
  ext(p, 'stress', 5); stat(p, 'happiness', -3);
  return `I tried to quit ${HABITS[k].noun}. I lasted ${rng.pick(['three days', 'a week', 'nine days', 'nearly a month'])}.`;
}

export function rehabLock(s: GameState, p: Person): string | undefined {
  const worst = worstHabit(p);
  if (!worst || worst[1].dep < 35) return 'You don’t need rehab.';
  if (p.home.kind === 'prison') return 'You are in prison.';
  if (worst[1].rehab === s.year) return 'You have already been to rehab this year.';
  const cost = rehabCost(s, p);
  if (p.cash < cost) return `Rehab costs ${money(s, cost)}.`;
  return undefined;
}
export function rehabCost(s: GameState, p: Person): number { return price(s, p.country, country(p.country).universalHealth ? 2500 : 14000); }
export function worstHabit(p: Person): [HabitKey, Habit] | undefined {
  let best: [HabitKey, Habit] | undefined;
  for (const k of HABIT_KEYS) { const h = p.habits?.[k]; if (h && h.dep >= 5 && (!best || h.dep > best[1].dep)) best = [k, h]; }
  return best;
}

export function goToRehab(s: GameState, p: Person): string {
  const lock = rehabLock(s, p);
  if (lock) return lock;
  const [k, h] = worstHabit(p)!;
  const rng = R(s);
  pay(s, p, -rehabCost(s, p), 'Health', 'Residential rehab');
  h.rehab = s.year;
  h.dep = Math.round(clamp(h.dep - rng.int(40, 60)));
  h.recovering = s.year;
  h.uses = 0;
  if (p.job) p.job.perf = Math.round(clamp(p.job.perf - 8)); // a month away from work
  stat(p, 'happiness', 6); stat(p, 'health', 6); ext(p, 'stress', -6);
  for (const [id, r] of Object.entries(p.rels)) if (['spouse', 'partner', 'parent', 'child', 'sibling'].includes(r.kind)) { const o = s.people[id]; if (o?.alive) feel(s, o, p, 6, 6, 4, { t: 'got help for their addiction', w: 6 }); }
  counter(s, 'rehab');
  syncFlags(p);
  log(s, `I spent a month in rehab for ${HABITS[k].noun}. I came out with tools, a sponsor and a lot to think about.`, 'big');
  return `Rehab for ${HABITS[k].noun}: four weeks, hard truths, and a fresh start.`;
}

export function meetingLock(s: GameState, p: Person): string | undefined {
  if (!worstHabit(p)) return 'You don’t have a habit to work on.';
  if (useCount(s, 'meeting') >= 12) return 'You have been to plenty of meetings this year.';
  return undefined;
}
export function supportMeeting(s: GameState, p: Person): string {
  const lock = meetingLock(s, p);
  if (lock) return lock;
  const n = use(s, 'meeting');
  const [k, h] = worstHabit(p)!;
  h.dep = Math.round(clamp(h.dep - (h.recovering ? 3 : 1)));
  ext(p, 'stress', -2); stat(p, 'happiness', 1);
  return n === 1 ? `I went to my first support group for ${HABITS[k].noun}. I didn’t say anything. Everyone understood.` : `Another meeting. Hearing other people’s stories helps.`;
}

// ------------------------------------------------------------ mental health care
export function medicationLock(s: GameState, p: Person): string | undefined {
  const c = p.conditions.find((x) => (x.id === 'depression' || x.id === 'anxiety') && x.diagnosed);
  if (!c) return 'A doctor would only prescribe this for a diagnosed condition. See a doctor first.';
  if (p.mind?.meds) return 'You are already on medication.';
  return undefined;
}
export function startMedication(s: GameState, p: Person): string {
  const lock = medicationLock(s, p);
  if (lock) return lock;
  p.mind = { ...(p.mind ?? {}), meds: s.year };
  pay(s, p, -price(s, p.country, country(p.country).universalHealth ? 20 : 240), 'Health', 'Prescription');
  return 'My doctor prescribed medication. It takes a few weeks to work, she said.';
}
export function stopMedication(s: GameState, p: Person): string {
  if (!p.mind?.meds) return 'You are not on medication.';
  const short = s.year - p.mind.meds < 1;
  delete p.mind.meds;
  if (short) { ext(p, 'stress', 8); stat(p, 'happiness', -5); return 'I stopped my medication suddenly. I felt awful for weeks.'; }
  return 'I came off my medication slowly, with my doctor’s help.';
}

/** Close, warm relationships — the strongest protection there is. */
function closeTies(s: GameState, p: Person): number {
  let n = 0;
  for (const [id, r] of Object.entries(p.rels)) { const o = s.people[id]; if (o?.alive && r.aff >= 60 && ['spouse', 'partner', 'fiance', 'parent', 'child', 'sibling', 'bestfriend', 'friend', 'grandparent'].includes(r.kind)) n++; }
  return n;
}

function recentLoss(s: GameState, p: Person): boolean {
  for (const [id, r] of Object.entries(p.rels)) {
    const o = s.people[id];
    if (o && !o.alive && o.deathYear !== undefined && o.deathYear >= s.year - 1 && ['spouse', 'partner', 'parent', 'child', 'sibling', 'bestfriend', 'grandparent'].includes(r.kind)) return true;
  }
  return false;
}

// ------------------------------------------------------------ the year
export function habitsYearTick(s: GameState, p: Person): void {
  if (s.era !== 'modern' || !p.alive) return;
  const rng = R(s);
  const age = ageOf(s, p);
  if (cheatOn(s, 'noAddiction')) { delete p.habits; syncFlags(p); }
  // migrate the old smoking flag into a real habit
  if (p.flags.smoker && !p.habits?.nicotine) habit(s, p, 'nicotine').dep = 45;
  for (const k of HABIT_KEYS) {
    const h = p.habits?.[k];
    if (!h) continue;
    if (SUBSTANCE_HABITS.has(k) && !substancesOn(s)) continue; // switched off: no cravings, bills or withdrawal
    const d = HABITS[k];
    const used = h.uses > 0;
    // cravings: skipping a year when you're hooked is hard
    if (!used && h.dep >= 30) {
      const pull = (h.dep / 100) * (1 - p.ext.discipline / 160) * (0.5 + p.ext.stress / 100) * (h.recovering ? 0.75 : 1) * (1 - Math.min(0.5, (s.prevUse?.meeting ?? 0) * 0.04));
      if (rng.chance(clamp(pull, 0.03, 0.9))) {
        useHabit(s, p, k, Math.max(1, Math.round(h.dep / 15)), true);
        log(s, h.recovering === undefined && (h.relapses ?? 0) > 0 ? `I relapsed and went back to ${d.noun}.` : `I couldn’t stay away from ${d.noun}.`, 'bad');
      } else {
        ext(p, 'stress', Math.round(h.dep / 8)); stat(p, 'happiness', -Math.round(h.dep / 12));
        if (h.dep >= 50) log(s, `Withdrawal from ${d.noun} was rough, but I didn’t give in.`, 'neutral');
      }
    }
    const nowUsed = h.uses > 0;
    if (nowUsed) {
      // the bill
      const cost = Math.round(price(s, p.country, d.usd * (0.15 + h.dep / 60) * (k === 'gambling' ? rng.float(0.4, 1.8) : 1)));
      if (cost > 0) pay(s, p, -cost, 'Habits', k === 'gambling' ? 'Gambling losses' : `${d.name} (a year of ${d.noun})`);
      // the body
      if (k === 'alcohol' && h.dep > 45) { stat(p, 'health', -Math.round((h.dep - 40) / 9)); if (age > 35 && rng.chance(0.02 + h.dep / 1500) && !p.conditions.some((c) => c.id === 'hypertension')) p.conditions.push({ id: 'hypertension', since: s.year, severity: 30, diagnosed: false }); }
      if (k === 'nicotine') {
        stat(p, 'health', -Math.round(h.dep / 30));
        if (age > 40 && rng.chance(0.006 * h.dep / 50) && !p.conditions.some((c) => c.id === 'copd')) p.conditions.push({ id: 'copd', since: s.year, severity: 25, diagnosed: false });
        if (age > 45 && rng.chance(0.002 * h.dep / 50) && !p.conditions.some((c) => c.id === 'cancer_lung')) p.conditions.push({ id: 'cancer_lung', since: s.year, severity: 20, diagnosed: false });
      }
      if (k === 'stimulants') { stat(p, 'health', -Math.round(h.dep / 12)); stat(p, 'looks', -Math.round(h.dep / 40)); }
      if (k === 'cannabis' && h.dep > 50 && age < 25) stat(p, 'smarts', -1);
      if (k === 'screens' && h.dep > 50) { ext(p, 'fitness', -2); stat(p, 'happiness', -2); }
      // work
      if (p.job && h.dep >= 60 && k !== 'screens') {
        p.job.perf = Math.round(clamp(p.job.perf - (h.dep - 50) / 4));
        if (h.dep >= 85 && (k === 'alcohol' || k === 'stimulants') && rng.chance(0.18)) {
          endJob(s, p, 'Fired');
          stat(p, 'happiness', -10);
          log(s, k === 'alcohol' ? 'I turned up to work drunk one too many times. I was fired.' : 'My drug use caught up with me at work. I was fired.', 'bad');
          addFact(s, p.id, 'job', k === 'alcohol' ? 'was fired for drinking at work' : 'was fired over drugs', true, [], 5);
        }
      }
      // the people who love you
      if (h.dep >= 50 && k !== 'screens') {
        for (const [id, r] of Object.entries(p.rels)) {
          if (!['spouse', 'partner', 'fiance', 'parent', 'child'].includes(r.kind)) continue;
          const o = s.people[id];
          if (!o?.alive) continue;
          feel(s, o, p, -Math.round(h.dep / 14), -Math.round(h.dep / 12), -2, rng.chance(0.4) ? { t: `worries about my ${d.noun}`, w: -4 } : undefined);
        }
        if (h.dep >= 75) addFact(s, p.id, 'health', `has a problem with ${d.noun}`, false, Object.keys(p.rels).filter((id) => ['spouse', 'partner', 'parent', 'sibling', 'bestfriend'].includes(p.rels[id]!.kind)), 4);
      }
      h.clean = 0;
    } else {
      h.clean += 1;
      h.dep = Math.round(clamp(h.dep - 10 - h.clean * 3 - (h.recovering ? 5 : 0)));
      if (h.recovering !== undefined && h.clean >= 1 && h.dep < 15 && !p.flags[`sober_${k}`]) { p.flags[`sober_${k}`] = s.year; log(s, `A full year free of ${d.noun}. I’m proud of myself.`, 'big'); counter(s, 'soberYears'); }
    }
    h.uses = 0;
    if (h.dep < 3 && h.clean >= 2) delete p.habits![k];
  }
  syncFlags(p);
  mindYearTick(s, p);
}

/** What is happening in your life shapes your mood — and your risk of depression and anxiety. */
function mindYearTick(s: GameState, p: Person): void {
  const age = ageOf(s, p);
  if (age < 10) return;
  const rng = R(s);
  const ties = closeTies(s, p);
  const lonely = ties < 2;
  const worst = worstHabit(p);
  let risk = 0.006;
  if (lonely) risk += 0.04;
  if (age >= 18 && !p.job && !p.edu.current && !p.flags.retired && p.fameCareer === undefined) risk += 0.03;
  if (worst && worst[1].dep >= 60) risk += 0.04;
  if (p.ext.stress > 75) risk += 0.05;
  if (recentLoss(s, p)) risk += 0.06;
  if (p.conditions.some((c) => ['cancer_lung', 'cancer_breast', 'cancer_bowel', 'leukemia', 'copd', 'heartdisease', 'dementia'].includes(c.id))) risk += 0.02;
  if (p.ext.fitness > 60) risk -= 0.02;
  if ((s.prevUse?.['act:therapy'] ?? 0) > 0) risk -= 0.03;
  if (ties >= 4) risk -= 0.02;
  risk = clamp(risk, 0.002, 0.4);
  const has = (id: string) => p.conditions.find((c) => c.id === id);
  if (!has('depression') && rng.chance(risk)) {
    p.conditions.push({ id: 'depression', since: s.year, severity: rng.int(25, 55), diagnosed: false });
    log(s, lonely ? 'Everything started to feel grey. I stopped wanting to see anyone.' : 'A heavy low mood settled over me and wouldn’t lift.', 'bad');
  }
  if (!has('anxiety') && rng.chance(risk * 0.7 + (p.ext.stress > 85 ? 0.04 : 0))) {
    p.conditions.push({ id: 'anxiety', since: s.year, severity: rng.int(20, 50), diagnosed: false });
    log(s, 'My heart started racing for no reason. The worry wouldn’t switch off.', 'bad');
  }
  // treatment and support help
  for (const c of p.conditions) {
    if (c.id !== 'depression' && c.id !== 'anxiety') continue;
    let d = 0;
    if (p.mind?.meds) d -= 9;
    if ((s.prevUse?.['act:therapy'] ?? 0) > 0) d -= 6 * Math.min(3, s.prevUse!['act:therapy']!);
    if (ties >= 3) d -= 3;
    if (p.ext.fitness > 60) d -= 2;
    if (lonely) d += 4;
    if (worst && worst[1].dep >= 60) d += 4;
    c.severity = Math.round(clamp(c.severity + d));
    if (c.severity >= 50) { stat(p, 'happiness', -4); if (p.job) p.job.perf = Math.round(clamp(p.job.perf - 3)); }
  }
  p.conditions = p.conditions.filter((c) => !((c.id === 'depression' || c.id === 'anxiety') && c.severity <= 4 && (log(s, c.id === 'depression' ? 'The fog lifted. I feel like myself again.' : 'The constant worry has finally eased.', 'good'), true)));
  if (p.mind?.meds && !p.conditions.some((c) => c.id === 'depression' || c.id === 'anxiety') && rng.chance(0.4)) { delete p.mind.meds; log(s, 'With my doctor, I came off my medication. I’m doing well.', 'good'); }
}

