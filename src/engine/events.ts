// Random & story events. Templates live in content/events.ts; this module
// chooses which fire, binds them to real people, and resolves choices.
import type { Rng } from './rng.js';
import type { GameState, Person, PendingEvent } from './types.js';
import type { Era } from './itypes.js';
import { R, ageOf, log, newId, player, person } from './core.js';

export interface EvCtx {
  s: GameState;
  p: Person;
  o?: Person;
  rng: Rng;
  age: number;
}

export interface EventChoice {
  label: string | ((c: EvCtx) => string);
  lock?: (c: EvCtx) => string | undefined;
  run: (c: EvCtx) => string;
}

export interface EventDef {
  id: string;
  title: string;
  cat: string;
  /** the eras it can happen in (modern life when absent) */
  era?: Era | Era[];
  min?: number;
  max?: number;
  weight?: number | ((c: EvCtx) => number);
  cooldown?: number;
  once?: boolean;
  when?: (c: EvCtx) => boolean;
  who?: (c: EvCtx) => Person | undefined;
  text: (c: EvCtx) => string;
  choices: EventChoice[];
}

let REGISTRY: EventDef[] = [];
export function registerEvents(defs: EventDef[]): void {
  const ids = new Set(REGISTRY.map((d) => d.id));
  for (const d of defs) {
    if (ids.has(d.id)) throw new Error('Duplicate event id ' + d.id);
    ids.add(d.id);
    REGISTRY.push(d);
  }
}
export function allEvents(): EventDef[] { return REGISTRY; }

function eligible(c: EvCtx, d: EventDef): boolean {
  const eras = d.era === undefined ? ['modern'] : Array.isArray(d.era) ? d.era : [d.era];
  if (!eras.includes(c.s.era)) return false;
  if (d.min !== undefined && c.age < d.min) return false;
  if (d.max !== undefined && c.age > d.max) return false;
  const last = c.s.cooldowns[d.id];
  if (last !== undefined) {
    if (d.once) return false;
    if (c.s.year - last < (d.cooldown ?? 6)) return false;
  }
  try {
    return d.when ? d.when(c) : true;
  } catch {
    return false;
  }
}

export function isEligible(s: GameState, d: EventDef): boolean {
  const p = player(s);
  return eligible({ s, p, rng: R(s), age: ageOf(s, p) }, d);
}

export function rollEvents(s: GameState, count: number): void {
  const p = player(s);
  if (!p.alive) return;
  const rng = R(s);
  const base: EvCtx = { s, p, rng, age: ageOf(s, p) };
  const picked = new Set<string>();
  for (let i = 0; i < count; i++) {
    const pool = REGISTRY.filter((d) => !picked.has(d.id) && eligible(base, d));
    const d = rng.weighted(pool, (x) => (typeof x.weight === 'function' ? x.weight(base) : x.weight ?? 1));
    if (!d) break;
    picked.add(d.id);
    // an event about someone who isn't there (no child, no coworker) gives its slot to another
    if (!queueEvent(s, d)) i--;
  }
}

export function queueEvent(s: GameState, d: EventDef): boolean {
  const p = player(s);
  const ctx: EvCtx = { s, p, rng: R(s), age: ageOf(s, p) };
  if (d.who) {
    const o = d.who(ctx);
    if (!o) return false;
    ctx.o = o;
  }
  s.cooldowns[d.id] = s.year;
  const ev: PendingEvent = {
    uid: newId(s, 'e'),
    tid: d.id,
    title: d.title,
    text: d.text(ctx),
    binds: ctx.o ? { o: ctx.o.id } : {},
    choices: d.choices.map((ch) => {
      const label = typeof ch.label === 'function' ? ch.label(ctx) : ch.label;
      const lock = ch.lock?.(ctx);
      return lock ? { label, locked: lock } : { label };
    }),
  };
  s.pending.push(ev);
  return true;
}

export function queueById(s: GameState, id: string): boolean {
  const d = REGISTRY.find((x) => x.id === id);
  return d ? queueEvent(s, d) : false;
}

export function resolveEvent(s: GameState, uid: string, choice: number): { title: string; text: string } | undefined {
  const idx = s.pending.findIndex((e) => e.uid === uid);
  if (idx < 0) return undefined;
  const ev = s.pending[idx]!;
  const d = REGISTRY.find((x) => x.id === ev.tid);
  s.pending.splice(idx, 1);
  const p = player(s);
  if (!d || !p.alive) return undefined;
  const ctx: EvCtx = { s, p, rng: R(s), age: ageOf(s, p) };
  if (ev.binds.o) {
    const o = person(s, ev.binds.o);
    if (!o || !o.alive || !p.rels[o.id]) return { title: ev.title, text: 'The moment passed.' };
    ctx.o = o;
  }
  const ch = d.choices[choice];
  if (!ch) return undefined;
  let still = true;
  try { still = d.when ? d.when(ctx) : true; } catch { still = false; }
  if (!still) return { title: ev.title, text: 'Circumstances changed — the moment passed.' };
  const lock = ch.lock?.(ctx);
  if (lock) {
    // circumstances changed since the event was shown: refresh every choice's lock, and let the moment pass if none is left open
    ev.choices = ev.choices.map((c, i) => { let l: string | undefined; try { l = d.choices[i]?.lock?.(ctx) || undefined; } catch { l = 'Not possible right now.'; } const { locked: _old, ...rest } = c; void _old; return l ? { ...rest, locked: l } : rest; });
    if (ev.choices.every((c) => c.locked)) return { title: ev.title, text: `${lock} The moment passed.` };
    s.pending.splice(idx, 0, ev);
    return { title: ev.title, text: lock };
  }
  const text = ch.run(ctx);
  log(s, text, 'neutral');
  return { title: ev.title, text };
}

/** Pick the first available choice — used by fast-forward and simulations. */
export function autoResolve(s: GameState, random = false): void {
  let guard = 0;
  while (s.pending.length && guard++ < 20) {
    const ev = s.pending[0]!;
    const open = ev.choices.map((c, i) => ({ c, i })).filter((x) => !x.c.locked);
    if (!open.length) { s.pending.shift(); continue; }
    const pick = random ? open[R(s).int(0, open.length - 1)]!.i : open[0]!.i;
    resolveEvent(s, ev.uid, pick);
  }
}

/** The year-by-year historical eras: a life event with choices most years, sometimes two. */
export function rollEraEvents(s: GameState): void {
  const rng = R(s);
  const n = rng.chance(0.15) ? 2 : rng.chance(0.55) ? 1 : 0;
  if (n) rollEvents(s, n);
}
