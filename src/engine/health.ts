// Health, ageing, illness, treatment and mortality.
import { clamp } from './rng.js';
import type { GameState, Person } from './types.js';
import { R, ageOf, bioAgeOf, stat, ext, mod, log, price, pay, money } from './core.js';
import { CONDITIONS, CONDITION_BY_ID } from '../content/catalog.js';
import { country } from '../content/world.js';

/** Typical health for someone of this age with average habits. */
export function typicalHealth(age: number): number {
  return 88 - Math.max(0, age - 30) * 0.52 - Math.max(0, age - 72) * 0.8;
}

export function conditionPenalty(p: Person): number {
  let pen = 0;
  for (const c of p.conditions) pen += (CONDITION_BY_ID[c.id]?.healthHit ?? 0) * 1.8 * (0.5 + c.severity / 100);
  return pen;
}

export function ageingTick(s: GameState, p: Person): void {
  const rng = R(s);
  const age = bioAgeOf(s, p);
  // health moves toward a target set by age, lifestyle and illness (homeostasis model)
  if (p.flags.vampire !== undefined) {
    // vampires do not age; thirst is their only weakness
    p.flags.thirst = Math.min(150, (p.flags.thirst ?? 0) + 30);
    const t2 = 92 - (p.flags.thirst > 90 ? (p.flags.thirst - 90) : 0) - conditionPenalty(p);
    stat(p, 'health', (t2 - p.stats.health) * 0.3);
    if (p.flags.thirst >= 100 && p.id === s.playerId) { stat(p, 'happiness', -8); log(s, 'The thirst is unbearable. I need to feed.', 'bad'); }
    ext(p, 'stress', -2);
    return;
  }
  const target = typicalHealth(age) + (p.ext.fitness - 30) * 0.12 + mod(p, 'health') * 8 - Math.max(0, p.ext.stress - 50) * 0.15 - (p.flags.smoker ? 8 : 0) - conditionPenalty(p);
  stat(p, 'health', (target - p.stats.health) * 0.2 + rng.normal(0, 1.5));
  // looks
  if (age > 35) stat(p, 'looks', -rng.float(0, 0.9 + (age - 35) * 0.02));
  else if (age >= 12 && age <= 20) stat(p, 'looks', rng.int(-2, 3));
  // fitness drifts down unless maintained
  ext(p, 'fitness', -(age > 40 ? 3 : 2) + mod(p, 'fitness') * 2);
  // stress relaxes slightly, happiness drifts to a personal baseline
  ext(p, 'stress', -4 - mod(p, 'stress') * -3);
  const base = 55 + mod(p, 'happy') * 30 - p.ext.stress * 0.15 + (p.stats.health - 50) * 0.1;
  stat(p, 'happiness', (base - p.stats.happiness) * 0.15 + rng.normal(0, 3));
  if (age >= 55 && !p.look.balding && p.gender !== 'female' && rng.chance(0.06)) p.look.balding = true;
  if (p.ext.stress > 85 && age >= 18 && !p.conditions.some((c) => c.id === 'burnout') && rng.chance(0.35)) {
    p.conditions.push({ id: 'burnout', since: s.year, severity: 50, diagnosed: true });
    if (p.id === s.playerId) log(s, 'Months of relentless stress caught up with me. I am burned out.', 'bad');
  }
}

export function conditionTick(s: GameState, p: Person): void {
  const rng = R(s);
  if (p.flags.vampire !== undefined) { p.conditions = p.conditions.filter((c) => CONDITION_BY_ID[c.id]?.kind === 'mental'); return; }
  const age = bioAgeOf(s, p);
  const isPlayer = p.id === s.playerId;
  // progress existing
  for (const c of [...p.conditions]) {
    const def = CONDITION_BY_ID[c.id];
    if (!def) continue;
    stat(p, 'happiness', -def.happyHit * 0.5);
    if (rng.chance(def.selfResolve)) {
      p.conditions.splice(p.conditions.indexOf(c), 1);
      if (isPlayer && def.kind !== 'acute') log(s, `My ${def.name.toLowerCase()} cleared up on its own.`, 'good');
      continue;
    }
    c.severity = Math.round(clamp(c.severity + (def.kind === 'terminal' ? rng.int(4, 14) : rng.int(-4, 6))));
  }
  // new conditions
  const risk = 1 + (60 - p.stats.health) / 80 + (p.ext.stress - 40) / 120 - p.ext.fitness / 250;
  for (const def of CONDITIONS) {
    if (age < def.minAge || age > def.maxAge || def.rate === 0) continue;
    if (p.conditions.some((c) => c.id === def.id)) continue;
    let r = def.rate * Math.max(0.2, risk);
    if (def.kind === 'terminal' || def.id === 'heartdisease' || def.id === 'dementia') r *= Math.max(0.3, (age - 30) / 25);
    if (def.kind === 'mental' && p.stats.happiness < 30) r *= 2.5;
    if (rng.chance(r)) {
      const diagnosed = def.kind === 'acute' || def.kind === 'injury' || rng.chance(0.4);
      p.conditions.push({ id: def.id, since: s.year, severity: rng.int(20, 60), diagnosed });
      if ((def.kind === 'acute' || def.kind === 'injury') && def.lethal >= 0.03) {
        // emergencies are treated straight away
        const bill = treatmentCost(s, p, def.treatCost);
        if (age >= 18) pay(s, p, -bill, 'Healthcare', `Emergency treatment — ${def.name}`);
        if (rng.chance(0.93)) p.conditions.pop();
        if (isPlayer) log(s, `I was rushed to hospital with ${def.name.toLowerCase()}${age >= 18 && bill ? ` (bill: ${money(s, bill)})` : ''}. ${p.conditions.some((c) => c.id === def.id) ? 'I am still recovering.' : 'The doctors fixed me up.'}`, 'bad');
        continue;
      }
      if (isPlayer) {
        if (diagnosed) log(s, def.kind === 'injury' ? `I suffered a ${def.name.toLowerCase()}.` : `I was diagnosed with ${def.name.toLowerCase()}.`, 'bad');
        else log(s, 'I have not been feeling quite right lately.', 'bad');
      }
      if (p.conditions.length > 4) break;
    }
  }
}

export function annualDeathChance(s: GameState, p: Person): number {
  const age = bioAgeOf(s, p);
  if (p.flags.vampire !== undefined) return clamp(0.001 + Math.max(0, (p.flags.thirst ?? 0) - 100) * 0.004, 0, 0.5);
  let q = age < 1 ? 0.002 : age < 15 ? 0.0003 : 0.000022 * Math.exp(0.092 * age);
  q *= clamp(Math.exp((typicalHealth(age) - p.stats.health) / 22), 0.4, 6);
  for (const c of p.conditions) q += (CONDITION_BY_ID[c.id]?.lethal ?? 0) * (0.5 + c.severity / 100);
  if (s.opts.difficulty === 'easy' && p.id === s.playerId) q *= 0.6;
  if (s.opts.difficulty === 'hard' && p.id === s.playerId) q *= 1.3;
  return clamp(q, 0, 0.95);
}

export function deathCause(s: GameState, p: Person): string {
  const rng = R(s);
  if (p.flags.vampire !== undefined) return (p.flags.thirst ?? 0) > 100 ? 'Wasted away from thirst' : rng.pick(['Caught by the sunrise', 'Destroyed by vampire hunters', 'A stake through the heart']);
  const lethal = p.conditions.filter((c) => (CONDITION_BY_ID[c.id]?.lethal ?? 0) > 0).sort((a, b) => (CONDITION_BY_ID[b.id]!.lethal * b.severity) - (CONDITION_BY_ID[a.id]!.lethal * a.severity));
  if (lethal.length && rng.chance(0.75)) return `Complications of ${CONDITION_BY_ID[lethal[0]!.id]!.name.toLowerCase()}`;
  const age = bioAgeOf(s, p);
  if (age >= 75) return rng.pick(['Old age', 'Old age', 'Peacefully in their sleep', 'Heart failure', 'Natural causes']);
  if (age < 1) return 'Complications shortly after birth';
  return rng.pick(['Heart attack', 'Sudden cardiac arrest', 'Road accident', 'Stroke', 'An undiagnosed illness', 'A tragic accident at home']);
}

// ------------------------------------------------------------ treatment
export function treatmentCost(s: GameState, p: Person, usd: number): number {
  const c = country(p.country);
  const full = price(s, p.country, usd);
  if (c.universalHealth) return Math.round(full * 0.04);
  if (p.flags.insured) return Math.round(full * 0.2);
  return full;
}

export function seeDoctor(s: GameState, p: Person): string {
  const cost = treatmentCost(s, p, 150);
  if (p.cash < cost && ageOf(s, p) >= 18) return `A check-up costs ${money(s, cost)}, which you cannot afford.`;
  if (ageOf(s, p) >= 18) pay(s, p, -cost, 'Healthcare', 'GP appointment');
  const found = p.conditions.filter((c) => !c.diagnosed);
  for (const c of found) c.diagnosed = true;
  stat(p, 'health', 2);
  if (found.length) return `The doctor ran some tests and diagnosed me with ${found.map((c) => CONDITION_BY_ID[c.id]?.name.toLowerCase()).join(' and ')}.`;
  if (!p.conditions.length) return 'The doctor gave me a clean bill of health.';
  return 'The doctor reviewed my existing conditions and suggested I keep up treatment.';
}

export function treat(s: GameState, p: Person, condId: string, method: 'standard' | 'specialist' | 'alternative'): string {
  const c = p.conditions.find((x) => x.id === condId);
  const def = CONDITION_BY_ID[condId];
  if (!c || !def) return 'You do not have that condition.';
  if (!c.diagnosed) return 'This condition has not been diagnosed yet. See a doctor first.';
  const key = 'treat:' + condId;
  const n = (s.yearUse[key] = (s.yearUse[key] ?? 0) + 1);
  if (n > 3) return 'Your doctors say there is nothing more they can do this year.';
  const usd = def.treatCost * (method === 'specialist' ? 2.5 : method === 'alternative' ? 0.3 : 1);
  const cost = method === 'alternative' ? price(s, p.country, usd) : treatmentCost(s, p, usd);
  const age = ageOf(s, p);
  if (age >= 18 && p.cash < cost) return `Treatment costs ${money(s, cost)}, which you cannot afford.`;
  if (age >= 18) pay(s, p, -cost, 'Healthcare', `Treatment — ${def.name}`);
  const rng = R(s);
  const chance = def.cure * (method === 'specialist' ? 1.25 : method === 'alternative' ? 0.15 : 1) * (1 - c.severity / 250) / (n > 1 ? 1.5 : 1);
  if (rng.chance(clamp(chance, 0.01, 0.98))) {
    p.conditions.splice(p.conditions.indexOf(c), 1);
    stat(p, 'health', 4);
    stat(p, 'happiness', 6);
    p.flags.cured = (p.flags.cured ?? 0) + 1;
    return `The treatment worked — my ${def.name.toLowerCase()} is gone!`;
  }
  c.severity = Math.round(clamp(c.severity - rng.int(5, 15)));
  return `The treatment for my ${def.name.toLowerCase()} helped a little, but I am not cured yet.`;
}

export function toggleInsurance(s: GameState, p: Person): string {
  if (country(p.country).universalHealth) return 'Your country provides universal healthcare.';
  if (p.flags.insured) { p.flags.insured = 0; return 'I cancelled my health insurance.'; }
  if (ageOf(s, p) < 18) return 'You are covered by your parents.';
  p.flags.insured = 1;
  return `I signed up for health insurance (${money(s, price(s, p.country, 5500))} a year).`;
}

export function insuranceTick(s: GameState, p: Person): void {
  if (p.flags.insured && p.id === s.playerId) pay(s, p, -price(s, p.country, 5500), 'Healthcare', 'Health insurance premium');
}
