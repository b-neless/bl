import { cheatOn } from './cheatflags.js';
import { addFact } from './worldtick.js';
// Fictional, abstract crime-and-justice simulation. Outcomes are probability
// rolls against character stats — the game never describes how to commit crimes.
import { clamp } from './rng.js';
import type { GameState, Person } from './types.js';
import { R, ageOf, log, stat, ext, mod, price, pay, money, relate, fullName } from './core.js';
import { makeNPC } from './people.js';
import { endJob } from './career.js';
import { startTrial } from './shifts.js';
import { openInvestigation } from './investigations.js';
import { country } from '../content/world.js';

export interface CrimeDef { id: string; name: string; minAge: number; base: number; heat: number; reward: [number, number]; sentence: [number, number]; karma: number; needsJob?: boolean; desc: string }

export const CRIMES: CrimeDef[] = [
  { id: 'shoplift', name: 'Shoplifting', minAge: 10, base: 0.75, heat: 12, reward: [10, 300], sentence: [0, 1], karma: -3, desc: 'Pocket something small from a shop.' },
  { id: 'vandalism', name: 'Vandalism', minAge: 10, base: 0.75, heat: 10, reward: [0, 0], sentence: [0, 1], karma: -3, desc: 'Spray-paint an unauthorised mural.' },
  { id: 'pickpocket', name: 'Pickpocketing', minAge: 12, base: 0.6, heat: 15, reward: [20, 600], sentence: [0, 2], karma: -5, desc: 'Lift a wallet in a crowd.' },
  { id: 'burglary', name: 'Burglary', minAge: 16, base: 0.5, heat: 25, reward: [500, 9000], sentence: [1, 5], karma: -10, desc: 'Break into an empty house.' },
  { id: 'cartheft', name: 'Vehicle Theft', minAge: 16, base: 0.45, heat: 30, reward: [2000, 15000], sentence: [1, 6], karma: -10, desc: 'Steal a parked car and sell it on.' },
  { id: 'fraud', name: 'Fraud', minAge: 18, base: 0.55, heat: 25, reward: [3000, 60000], sentence: [2, 8], karma: -12, desc: 'Run a fictional investment scam.' },
  { id: 'embezzle', name: 'Embezzlement', minAge: 18, base: 0.5, heat: 30, reward: [5000, 120000], sentence: [2, 10], karma: -12, needsJob: true, desc: 'Skim money from your employer.' },
  { id: 'heist', name: 'Bank Heist', minAge: 21, base: 0.18, heat: 60, reward: [80000, 2500000], sentence: [8, 25], karma: -25, desc: 'Join a crew for one big score.' },
];

export function crimeLock(s: GameState, p: Person, c: CrimeDef): string | undefined {
  if (!s.opts.crime) return 'Crime content is turned off in settings.';
  if (ageOf(s, p) < c.minAge) return `Available from age ${c.minAge}.`;
  if (p.home.kind === 'prison') return 'You are already in prison.';
  if (c.needsJob && !p.job) return 'You need a job to do this.';
  return undefined;
}

export function commitCrime(s: GameState, p: Person, id: string): { text: string; arrested: boolean } {
  const c = CRIMES.find((x) => x.id === id);
  if (!c) return { text: 'Unknown crime.', arrested: false };
  const lock = crimeLock(s, p, c);
  if (lock) return { text: lock, arrested: false };
  const rng = R(s);
  const n = (s.yearUse['crime'] = (s.yearUse['crime'] ?? 0) + 1);
  const chance = clamp(c.base + (p.stats.smarts - 50) / 250 + mod(p, 'risk') * 0.05 - p.justice.heat / 250 - (n - 1) * 0.08, 0.03, 0.92);
  ext(p, 'karma', c.karma);
  p.flags.crimes = (p.flags.crimes ?? 0) + 1;
  if (cheatOn(s, 'noArrest') || rng.chance(chance)) {
    const loot = price(s, p.country, rng.int(c.reward[0], c.reward[1]));
    if (loot > 0) pay(s, p, loot, 'Other', `Proceeds of ${c.name.toLowerCase()}`);
    p.justice.heat = Math.round(clamp(p.justice.heat + c.heat * 0.4));
    stat(p, 'happiness', 2);
    if (id === 'embezzle' && p.job) p.flags.embezzled = (p.flags.embezzled ?? 0) + loot;
    addFact(s, p.id, 'crime', `got away with ${c.name.toLowerCase()}`, false, [], 8);
    openInvestigation(s, p, CRIMES.indexOf(c));
    return { text: `${c.name}: I got away with it${loot ? ` and came away with ${money(s, loot)}` : ''}. My conscience is a little heavier.`, arrested: false };
  }
  p.justice.heat = Math.round(clamp(p.justice.heat + c.heat));
  if (rng.chance(0.75)) {
    addFact(s, p.id, 'crime', `was arrested for ${c.name.toLowerCase()}`, true, [], 9);
    const t = arrest(s, p, c);
    return { text: t, arrested: true };
  }
  return { text: `${c.name}: it went wrong and I fled empty-handed. The police are looking for a suspect matching my description.`, arrested: false };
}

function arrest(s: GameState, p: Person, c: CrimeDef): string {
  p.flags.arrests = (p.flags.arrests ?? 0) + 1;
  p.flags.pendingTrial = CRIMES.indexOf(c) + 1;
  p.justice.case = { crime: CRIMES.indexOf(c), evidence: R(s).int(70, 92) }; // caught in the act
  stat(p, 'happiness', -10);
  for (const [id, r] of Object.entries(p.rels)) {
    if (['parent', 'spouse', 'partner', 'fiance', 'child'].includes(r.kind)) {
      const o = s.people[id];
      const back = o?.rels[p.id];
      if (back) { back.aff = Math.round(clamp(back.aff - 10)); back.trust = Math.round(clamp(back.trust - 15)); back.mem.push({ y: s.year, t: `was arrested for ${c.name.toLowerCase()}`, w: -8 }); }
    }
  }
  return `${c.name}: the police caught me in the act and I was arrested. I will have to face the court.`;
}

export interface TrialOption { id: string; label: string; cost: number; locked?: string }
export function trialOptions(s: GameState, p: Person): TrialOption[] {
  const o: TrialOption[] = [
    { id: 'guilty', label: 'Plead guilty (reduced sentence)', cost: 0 },
    { id: 'public', label: 'Plead not guilty with a public defender', cost: 0 },
    { id: 'lawyer', label: 'Hire a solid defence lawyer', cost: price(s, p.country, 12000) },
    { id: 'elite', label: 'Hire an elite defence team', cost: price(s, p.country, 90000) },
  ];
  for (const x of o) if (x.cost > p.cash) x.locked = `Costs ${money(s, x.cost)}.`;
  return o;
}

export function trial(s: GameState, p: Person, choice: string): string {
  const idx = (p.flags.pendingTrial ?? 0) - 1;
  const c = CRIMES[idx];
  if (!c) return 'You have no pending trial.';
  const rng = R(s);
  const opt = trialOptions(s, p).find((x) => x.id === choice) ?? trialOptions(s, p)[1]!;
  if (opt.locked) return opt.locked;
  delete p.flags.pendingTrial;
  if (opt.cost) pay(s, p, -opt.cost, 'Legal', `Defence — ${opt.label}`);
  if (choice === 'guilty') {
    delete p.justice.case;
    const years = Math.max(0, Math.round((rng.int(c.sentence[0], c.sentence[1]) + Math.min(4, p.justice.record.length)) * 0.6));
    return convict(s, p, c, years, 'I pleaded guilty');
  }
  // a not-guilty plea goes to trial: played out in court (src/engine/shifts.ts)
  const tier = { public: 35, lawyer: 62, elite: 85 }[choice] ?? 35;
  startTrial(s, p, idx, tier);
  return `I pleaded not guilty to ${c.name.toLowerCase()}. ${choice === 'public' ? 'A public defender took my case.' : choice === 'lawyer' ? 'I hired a solid defence lawyer.' : 'I hired the best defence team money can buy.'} The trial begins.`;
}

/** Sentence someone who was found (or pleaded) guilty. */
export function convict(s: GameState, p: Person, c: CrimeDef, years: number, lead: string): string {
  const rng = R(s);
  const age = ageOf(s, p);
  p.justice.record.push({ crime: c.name, year: s.year, outcome: years ? `${years} year${years > 1 ? 's' : ''} in custody` : 'Community sentence' });
  addFact(s, p.id, 'crime', `was convicted of ${c.name.toLowerCase()}`, true, [], 9);
  if (years === 0 || (age < 18 && rng.chance(0.5))) {
    p.justice.probation = 2;
    const fine = price(s, p.country, rng.int(200, 3000));
    if (age >= 18) pay(s, p, -fine, 'Legal', 'Court fine');
    return `${lead}. Convicted of ${c.name.toLowerCase()} and sentenced to probation${age >= 18 ? ` and a fine of ${money(s, fine)}` : ''}.`;
  }
  imprison(s, p, c.name, years);
  return `${lead}. Convicted of ${c.name.toLowerCase()} and sentenced to ${years} year${years > 1 ? 's' : ''} ${age < 18 ? 'in juvenile detention' : 'in prison'}.`;
}

export function imprison(s: GameState, p: Person, crime: string, years: number): void {
  const rng = R(s);
  if (p.job) endJob(s, p, 'Imprisoned');
  if (p.edu.current && p.edu.current.kind !== 'secondary') p.edu.current = undefined;
  const prevHome = p.home;
  p.flags.prevHomeRent = prevHome.kind === 'rent' ? 1 : 0;
  p.home = { kind: 'prison', rent: 0, label: 'Prison' };
  p.justice.prison = {
    crime, sentence: years, served: 0, behaviour: 50, escapeTries: 0, appealed: false,
    facility: `${rng.pick(['Blackmoor', 'Greystone', 'Iron Ridge', 'Harrowgate', 'Saltmarsh', 'Stonehill'])} ${ageOf(s, p) < 18 ? 'Youth Centre' : 'Correctional Facility'}`,
  };
  p.flags.prisonTerms = (p.flags.prisonTerms ?? 0) + 1;
  const cell = makeNPC(s, { minAge: Math.max(16, ageOf(s, p) - 8), maxAge: ageOf(s, p) + 20, country: p.country, gender: p.gender === 'female' ? 'female' : 'male' });
  relate(s, p, cell, 'cellmate', 'cellmate', rng.int(25, 55), rng.int(25, 55));
}

export function release(s: GameState, p: Person, how: string): void {
  const pr = p.justice.prison;
  if (!pr) return;
  delete p.justice.prison;
  p.home = ageOf(s, p) >= 18 ? { kind: 'parents', rent: 0, label: "Parents' home" } : { kind: 'parents', rent: 0, label: 'Family home' };
  if (!p.parents.some((id) => s.people[id]?.alive)) p.home = { kind: 'rent', rent: price(s, p.country, 7800), label: 'Room in a Shared House' };
  p.justice.heat = 0;
  p.justice.probation = how === 'parole' ? 2 : 0;
  for (const [id, r] of Object.entries(p.rels)) if (r.kind === 'cellmate' && r.aff < 70) { delete p.rels[id]; delete s.people[id]?.rels[p.id]; } else if (r.kind === 'cellmate') r.kind = 'friend';
  log(s, how === 'parole' ? 'I was granted parole and released from prison.' : how === 'escape' ? 'I am out — but I am a fugitive now.' : how === 'appeal' ? 'My conviction was overturned on appeal. I am free!' : `I was released from ${pr.facility} after serving my sentence.`, 'big');
}

export function prisonTick(s: GameState, p: Person): void {
  const pr = p.justice.prison;
  if (!pr) {
    if (p.justice.heat > 0) p.justice.heat = Math.max(0, p.justice.heat - 15);
    if (p.justice.probation > 0) p.justice.probation -= 1;
    if (p.flags.fugitive && R(s).chance(0.25)) {
      delete p.flags.fugitive;
      log(s, 'The police tracked me down. I was sent back to prison with extra time added.', 'bad');
      imprison(s, p, 'Escaping custody', R(s).int(3, 6));
    }
    return;
  }
  const rng = R(s);
  pr.served += 1;
  stat(p, 'happiness', -rng.int(3, 8));
  ext(p, 'stress', 4);
  if (rng.chance(0.12)) {
    stat(p, 'health', -rng.int(5, 15));
    log(s, 'Another inmate started a fight with me in the yard.', 'bad');
  }
  if (pr.served >= pr.sentence) { release(s, p, 'served'); return; }
  if (pr.served >= Math.ceil(pr.sentence / 2) && pr.behaviour >= 70 && rng.chance(0.35)) release(s, p, 'parole');
}

export function prisonAction(s: GameState, p: Person, id: string): string {
  const pr = p.justice.prison;
  if (!pr) return 'You are not in prison.';
  const rng = R(s);
  const n = (s.yearUse['prison:' + id] = (s.yearUse['prison:' + id] ?? 0) + 1);
  const d = n === 1 ? 1 : n === 2 ? 0.5 : 0.15;
  switch (id) {
    case 'behave': pr.behaviour = Math.round(clamp(pr.behaviour + 10 * d)); return 'I kept my head down and followed every rule.';
    case 'workout': stat(p, 'health', 3 * d); p.ext.fitness = Math.round(clamp(p.ext.fitness + 5 * d)); return 'I worked out in the prison yard.';
    case 'library': stat(p, 'smarts', 2 * d); return 'I spent hours in the prison library.';
    case 'study': {
      if (p.edu.degrees.some((x) => x.kind === 'secondary')) return 'You already have a secondary school diploma.';
      if (rng.chance(0.35 * d + p.stats.smarts / 400)) { p.edu.degrees.push({ kind: 'secondary', school: `${pr.facility} Education Unit`, year: s.year, gpa: 280, honors: false }); return 'I earned my secondary school equivalency diploma while inside!'; }
      return 'I studied for my equivalency diploma. Not there yet.';
    }
    case 'job': { const w = price(s, p.country, 400); pay(s, p, Math.round(w * d), 'Salary', 'Prison kitchen work'); pr.behaviour = Math.round(clamp(pr.behaviour + 3)); return 'I worked shifts in the prison kitchen for a tiny wage.'; }
    case 'appeal': {
      if (pr.appealed) return 'Your appeal has already been heard.';
      pr.appealed = true;
      const cost = price(s, p.country, 6000);
      if (p.cash < cost) return `An appeal lawyer costs ${money(s, cost)}.`;
      pay(s, p, -cost, 'Legal', 'Appeal');
      if (rng.chance(0.15)) { p.justice.record.pop(); release(s, p, 'appeal'); return 'My appeal succeeded!'; }
      return 'My appeal was rejected.';
    }
    case 'riot': {
      pr.behaviour = Math.round(clamp(pr.behaviour - 30));
      stat(p, 'health', -rng.int(3, 12));
      if (rng.chance(0.4)) { pr.sentence += 2; return 'I joined a riot. The guards restored order and I got two extra years.'; }
      return 'I joined a riot in the cell block. Chaos — but nobody pinned it on me.';
    }
    case 'parole': {
      if (pr.served < Math.ceil(pr.sentence / 3)) return 'You have not served enough of your sentence to apply.';
      if (n > 1) return 'The parole board will only hear you once a year.';
      if (rng.chance(clamp((pr.behaviour - 40) / 80, 0.03, 0.75))) { release(s, p, 'parole'); return 'The parole board granted my release.'; }
      return 'The parole board denied my application.';
    }
  }
  return 'Nothing happened.';
}

/** Escape result from the maze minigame (score 0-1). */
export function attemptEscape(s: GameState, p: Person, score: number): string {
  const pr = p.justice.prison;
  if (!pr) return 'You are not in prison.';
  if ((s.yearUse['escape'] ?? 0) > 0) return 'Security is too tight after your last attempt. Wait until next year.';
  s.yearUse['escape'] = 1;
  pr.escapeTries += 1;
  const rng = R(s);
  if (score >= 1 && rng.chance(0.7)) {
    release(s, p, 'escape');
    p.flags.fugitive = 1;
    p.flags.escapes = (p.flags.escapes ?? 0) + 1;
    p.justice.heat = 100;
    return 'I escaped from prison!';
  }
  pr.sentence += rng.int(1, 3);
  pr.behaviour = Math.round(clamp(pr.behaviour - 25));
  return 'Guards caught me trying to escape. Years were added to my sentence.';
}

export function lawyerNameFor(p: Person): string { return fullName(p); }
export function jurisdiction(p: Person): string { return country(p.country).name; }
