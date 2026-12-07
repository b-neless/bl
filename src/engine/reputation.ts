// Reputation: what people know about you, and how it follows you around —
// into job interviews, first impressions and the dating app. Built from real
// public facts (convictions, scandals, viral moments, awards), your criminal
// record and your karma. Old news fades; famous people can't escape it.
import { clamp } from './rng.js';
import type { GameState, Person } from './types.js';
import type { Fact } from './itypes.js';

const KIND_W: Record<string, number> = { crime: -2.2, scandal: -2, job: -1, health: -0.4, news: 0.6, love: 0, money: 0.2, family: 0.2 };

export interface RepItem { text: string; y: number; good: boolean; weight: number }

function factWeight(s: GameState, f: Fact): number {
  const age = s.year - f.y;
  const fade = f.w >= 8 ? (age > 30 ? 0.5 : 1) : age > 20 ? 0.25 : age > 10 ? 0.5 : 1;
  return (KIND_W[f.kind] ?? 0) * f.w * fade;
}

/** -100 (notorious) … +100 (beloved). */
export function reputationOf(s: GameState, p: Person): number {
  let r = (p.ext.karma - 50) / 2.5;
  for (const f of s.world?.facts ?? []) if (f.about === p.id && f.pub) r += factWeight(s, f);
  for (const c of p.justice.record) { const age = s.year - c.year; r -= age > 20 ? 2 : age > 10 ? 4 : 8; }
  if (p.flags.struckOff !== undefined || p.flags.disbarred !== undefined || p.flags.policeBanned !== undefined) r -= 10;
  r += Math.min(12, (p.flags.commendations ?? 0) * 4);
  // fame makes everything louder
  const loud = 1 + p.ext.fame / 100;
  return Math.round(clamp(r * loud, -100, 100));
}

export function repLabel(r: number): string {
  return r >= 45 ? 'Pillar of the community' : r >= 18 ? 'Well regarded' : r > -15 ? 'Unremarkable' : r > -45 ? 'Bad reputation' : 'Notorious';
}

/** What people say about you, most damaging or impressive first. */
export function repItems(s: GameState, p: Person): RepItem[] {
  const out: RepItem[] = [];
  for (const f of s.world?.facts ?? []) {
    if (f.about !== p.id || !f.pub) continue;
    const w = factWeight(s, f);
    if (Math.abs(w) < 1) continue;
    out.push({ text: f.text, y: f.y, good: w > 0, weight: Math.abs(w) });
  }
  for (const c of p.justice.record) out.push({ text: `has a conviction for ${c.crime.toLowerCase()}`, y: c.year, good: false, weight: 8 });
  return out.sort((a, b) => b.weight - a.weight).slice(0, 8);
}

/** How much your reputation shifts a hiring decision (added to the hire chance). */
export function repHireMod(s: GameState, p: Person): number { return clamp(reputationOf(s, p) / 400, -0.2, 0.1); }
/** How warmly strangers greet you (added to a new acquaintance's opinion of you). */
export function repFirstImpression(s: GameState, p: Person): number { return Math.round(clamp(reputationOf(s, p) / 6, -15, 10)); }
