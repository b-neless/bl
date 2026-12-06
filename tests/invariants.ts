// World-state invariants checked after every simulated year in the test-suite.
import type { GameState } from '../src/engine/types.js';
import { allEvents } from '../src/engine/events.js';

export function checkInvariants(s: GameState): string[] {
  const errs: string[] = [];
  const isInt = (v: number) => Number.isFinite(v) && Math.round(v) === v;
  const pl = s.people[s.playerId];
  if (!pl) errs.push('player missing');
  if (s.rng.length !== 4 || s.rng.some((x) => !isInt(x))) errs.push('bad rng state');
  if (!Number.isFinite(s.econ.priceLevel) || s.econ.priceLevel <= 0) errs.push('bad price level');
  for (const c of s.econ.companies) if (!isInt(c.price) || c.price < 1) errs.push(`bad share price ${c.id}`);
  const eventIds = new Set(allEvents().map((e) => e.id));
  for (const e of s.pending) if (!eventIds.has(e.tid)) errs.push('unknown pending event ' + e.tid);
  for (const p of Object.values(s.people)) {
    const tag = `${p.first} ${p.last} (${p.id})`;
    for (const [k, v] of Object.entries(p.stats)) if (!isInt(v) || v < 0 || v > 100) errs.push(`${tag} stat ${k}=${v}`);
    for (const [k, v] of Object.entries(p.ext)) if (!isInt(v) || v < 0 || v > 100) errs.push(`${tag} ext ${k}=${v}`);
    if (!isInt(p.cash)) errs.push(`${tag} cash not integer: ${p.cash}`);
    if (!isInt(p.savings) || p.savings < 0) errs.push(`${tag} savings ${p.savings}`);
    if (p.id === s.playerId && p.cash < 0) errs.push(`${tag} negative cash ${p.cash} after year end`);
    for (const l of p.loans) if (!isInt(l.balance) || l.balance < 0 || !isInt(l.payment)) errs.push(`${tag} loan ${l.desc} ${l.balance}`);
    for (const a of p.assets) if (!isInt(a.value) || a.value < 0) errs.push(`${tag} asset ${a.name} value ${a.value}`);
    for (const [id, n] of Object.entries(p.shares)) if (!isInt(n) || n <= 0) errs.push(`${tag} shares ${id}=${n}`);
    if (p.birthYear > s.year) errs.push(`${tag} born in the future`);
    if (!p.alive && (p.deathYear === undefined || p.deathYear < p.birthYear)) errs.push(`${tag} bad death year`);
    if (p.alive && p.deathYear !== undefined) errs.push(`${tag} alive with death year`);
    if (p.rels[p.id]) errs.push(`${tag} has a relationship with themself`);
    for (const id of Object.keys(p.rels)) if (!s.people[id]) errs.push(`${tag} rel to missing person ${id}`);
    for (const pid of p.parents) {
      const par = s.people[pid];
      if (par && par.birthYear > p.birthYear - 12) errs.push(`${tag} parent ${par.first} too young (${par.birthYear} vs ${p.birthYear})`);
      if (par && !par.children.includes(p.id)) errs.push(`${tag} parent link not mirrored`);
    }
    if (p.job && !p.alive) errs.push(`${tag} dead but employed`);
    if (p.spouseId) {
      const sp = s.people[p.spouseId];
      if (sp && sp.alive && p.alive && sp.spouseId !== p.id) errs.push(`${tag} spouse link not mirrored`);
      if (p.spouseId === p.id) errs.push(`${tag} married to self`);
    }
    // ancestry must be acyclic
    const seen = new Set<string>();
    const stack = [...p.parents];
    let guard = 0;
    while (stack.length && guard++ < 500) {
      const id = stack.pop()!;
      if (id === p.id) { errs.push(`${tag} is their own ancestor`); break; }
      if (seen.has(id)) continue;
      seen.add(id);
      stack.push(...(s.people[id]?.parents ?? []));
    }
  }
  for (const b of Object.values(s.businesses ?? {})) {
    const tag = `business ${b.name}`;
    for (const k of ['cash', 'debt', 'valuation', 'invested'] as const) if (!isInt(b[k])) errs.push(`${tag} ${k} not integer: ${b[k]}`);
    if (b.debt < 0 || b.valuation < 0) errs.push(`${tag} negative debt/valuation`);
    if (!b.closed && b.staff < 1) errs.push(`${tag} has no staff`);
    if (!b.closed && !s.people[b.ownerId]) errs.push(`${tag} owner missing`);
    if (!b.closed && s.people[b.ownerId] && !s.people[b.ownerId]!.alive) errs.push(`${tag} owned by a dead person`);
    for (const k of ['quality', 'reputation', 'morale'] as const) if (b[k] < 0 || b[k] > 100) errs.push(`${tag} ${k} out of range`);
  }
  let lastAge = -1;
  for (const y of s.journal) { if (y.age < lastAge) errs.push('journal ages go backwards'); lastAge = y.age; }
  return errs;
}
