// Tiny dependency-free accessors for Infinity Mode switches, so any system can
// check a cheat without import cycles. Cheats only ever affect the player
// (or the player's family where stated) — NPCs keep their own agency.
import type { GameState } from './types.js';

export function cheatOn(s: GameState, id: string): boolean {
  const v = s.cheats?.on[id];
  return v === true || (typeof v === 'number' && v > 0);
}
export function cheatVal(s: GameState, id: string): number | undefined {
  const v = s.cheats?.on[id];
  return typeof v === 'number' ? v : undefined;
}
