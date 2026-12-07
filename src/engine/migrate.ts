// Versioned save migration. Every future schema change adds a step here so
// older saves keep loading.
import type { GameState } from './types.js';
import { SAVE_VERSION } from './sim.js';
import { emptyWorld, emptyCheats, emptyChrono } from './init.js';

export function migrate(raw: GameState): GameState {
  const s = raw;
  if (typeof s.v !== 'number') s.v = 0;
  // v0 -> v1: fill fields that were optional in pre-release builds
  if (s.v < 1) {
    s.yearUse ??= {};
    s.cooldowns ??= {};
    s.ledger ??= [];
    s.lineage ??= [];
    s.achievements ??= {};
    s.generation ??= 1;
    s.sandboxUsed ??= false;
    s.headlinesSeen ??= 0;
    s.opts ??= { mode: 'classic', difficulty: 'normal', gambling: true, crime: true };
    for (const pet of Object.values(s.pets ?? {})) { pet.breed ??= pet.species; pet.tricks ??= 0; }
    for (const p of Object.values(s.people)) {
      p.flags ??= {}; p.skills ??= {}; p.licenses ??= []; p.shares ??= {}; p.assets ??= []; p.loans ??= []; p.jobs ??= [];
      p.justice ??= { record: [], heat: 0, probation: 0 };
      p.ext ??= { fitness: 40, stress: 20, fame: 0, karma: 50, discipline: 50, confidence: 50 };
    }
    s.v = 1;
  }
  // v1 -> v2: businesses, challenges, mods
  if (s.v < 2) {
    s.businesses ??= {};
    s.mods ??= [];
    s.v = 2;
  }
  // v2 -> v3: Project Infinity — persistent world objects, Infinity Mode, Time Machine.
  // Nothing existing is changed; the new parts start empty and fill in as you play.
  if (s.v < 3) {
    s.era ??= 'modern';
    s.world ??= emptyWorld();
    s.cheats ??= emptyCheats();
    s.chrono ??= emptyChrono();
    s.sandboxAch ??= {};
    s.ledgerCount ??= s.ledger.length;
    s.v = 3;
  }
  // tolerate partial v3 objects from development builds
  s.world = { ...emptyWorld(), ...s.world };
  s.cheats = { ...emptyCheats(), ...s.cheats };
  s.chrono = { ...emptyChrono(), ...s.chrono };
  if (s.v > SAVE_VERSION) throw new Error(`This save was made by a newer version of BL (format ${s.v}). Please update the game.`);
  return s;
}
