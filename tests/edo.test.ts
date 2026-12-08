// Edo Japan from 1700: the fire brigade and the kabuki stage played as cards; the
// shogun’s service, the merchant houses; the 47 rōnin, Perry and the Meiji years.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newEdoGame, ES, edoActions, edoAct, edoYear, edoView, careerRank } from '../src/engine/edo/life.js';
import { shiftView, shiftChoose, finishShift } from '../src/engine/shifts.js';
import { player, ageOf, money, fullName } from '../src/engine/core.js';
import { applyPreset } from '../src/engine/cheats.js';
import { eligibleHeirs, continueAs } from '../src/engine/sim.js';
import { RYO, EDO_CHRONICLE, EDO_START } from '../src/content/edo.js';
import { SHIFT_CARDS } from '../src/content/shifts.js';
import { ACHIEVEMENTS } from '../src/content/achievements.js';
import type { GameState } from '../src/engine/types.js';

const play = (s: GameState) => {
  const p = player(s);
  for (let i = 0; i < 8 && s.shift; i++) { const v = shiftView(s, p); if (!v || v.done || !v.card) break; shiftChoose(s, p, 0); }
  return s.shift ? finishShift(s, p) : '';
};
const lock = (s: GameState, id: string) => edoActions(s, player(s)).find((a) => a.id === id)?.locked ?? '';

test('a life in Edo begins in 1700, counted in ryō, bu and mon, family name first', () => {
  const s = newEdoGame({ seed: 1, cls: 'merchant', start: 'youth', gender: 'female' });
  const p = player(s);
  assert.equal(s.era, 'edo');
  assert.equal(s.year, EDO_START);
  assert.equal(ageOf(s, p), 16);
  assert.equal(ES(s).trade?.id, 'bathhouse');
  assert.match(money(s, 650), /^650 mon$/);
  assert.match(money(s, RYO(0.5)), /^2 bu$/);
  assert.match(money(s, RYO(3) + 1000), /^3 ryō 1 bu$/);
  assert.match(money(s, RYO(120)), /^120 ryō$/);
  assert.equal(fullName(p), `${p.last} ${p.first}`);
  assert.ok(ES(s).news.some((n) => /Dog Shogun/.test(n)));
});

test('the chronicle stays in the period; the decks and achievements are real', () => {
  for (const c of EDO_CHRONICLE) assert.ok(c.y >= 1700 && c.y <= 1880, c.id);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'ed_fire').length >= 6);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'ed_stage').length >= 6);
  assert.ok(ACHIEVEMENTS.filter((a) => a.cat === 'Edo').length >= 9);
});

test('who may do what: samurai, women, rōnin and the stage', () => {
  const w = newEdoGame({ seed: 2, cls: 'merchant', start: 'adult', gender: 'female' });
  edoAct(w, player(w), 'e_quit');
  assert.match(lock(w, 'e_kabuki'), /1629/);
  assert.match(lock(w, 'e_service'), /inner palace/);
  assert.match(lock(w, 'e_brigade'), /buckets/);
  const sm = newEdoGame({ seed: 3, cls: 'samurai', start: 'adult', gender: 'male' });
  assert.equal(careerRank(ES(sm))?.id, 'gokenin');
  assert.equal(ES(sm).stipend, 12);
  edoAct(sm, player(sm), 'e_leavecareer');
  assert.match(lock(sm, 'e_kabuki'), /disown/);
  assert.match(lock(sm, 'e_house'), /counting coins/);
  assert.match(lock(sm, 'e_trade:soba'), /umbrellas/);
  assert.equal(lock(sm, 'e_trade:teacher'), '', 'a samurai may teach');
  const r = newEdoGame({ seed: 4, cls: 'ronin', start: 'adult', gender: 'male' });
  assert.match(lock(r, 'e_service'), /rōnin/);
});

test('the fire brigade: turn out for a fire, played as cards', () => {
  const s = newEdoGame({ seed: 5, cls: 'artisan', start: 'adult', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  const p = player(s);
  edoAct(s, p, 'e_brigade');
  assert.ok(ES(s).brigade);
  for (let i = 0; i < 30 && !ES(s).fire; i++) edoYear(s);
  assert.ok(ES(s).fire, 'Edo burns');
  assert.equal(edoAct(s, p, 'e_fire'), 'HIKESHI');
  assert.ok(shiftView(s, p)?.card);
  play(s);
  assert.equal(ES(s).fires, 1);
  assert.equal(p.flags.edoFires, 1);
});

test('the kabuki stage and the merchant house', () => {
  const k = newEdoGame({ seed: 6, cls: 'artisan', start: 'youth', gender: 'male' });
  applyPreset(k, 'Immortal Life');
  edoAct(k, player(k), 'e_quit');
  edoAct(k, player(k), 'e_kabuki');
  assert.equal(edoAct(k, player(k), 'e_stage'), 'BUTAI');
  assert.ok(shiftView(k, player(k))?.card);
  play(k);
  assert.equal(ES(k).performances, 1);
  const m = newEdoGame({ seed: 7, cls: 'merchant', start: 'youth', gender: 'male' });
  edoAct(m, player(m), 'e_quit');
  edoAct(m, player(m), 'e_house');
  assert.equal(careerRank(ES(m))?.id, 'detchi');
  ES(m).standing = 40;
  for (let i = 0; i < 20 && careerRank(ES(m))?.id === 'detchi'; i++) { edoAct(m, player(m), 'e_promote'); edoYear(m); }
  assert.equal(careerRank(ES(m))?.id, 'tedai');
});

test('the 47 rōnin, the black ships, the end of the shogunate and of the stipends', () => {
  const s = newEdoGame({ seed: 8, cls: 'samurai', start: 'adult', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  const p = player(s);
  while (s.year < 1704) edoYear(s);
  assert.equal(p.flags.edoRonin, 1);
  s.year = 1852;
  while (s.year < 1869) edoYear(s);
  assert.equal(p.flags.edoPerry, 1);
  assert.notEqual(ES(s).career?.track, 'service', 'the shogunate is gone');
  assert.equal(edoView(s).city, 'Tokyo');
  while (s.year < 1877) edoYear(s);
  assert.equal(ES(s).stipend, 0);
});

test('eighty years run cleanly in every family and faith, and an heir carries on', () => {
  for (const cls of ['farmer', 'artisan', 'merchant', 'samurai', 'ronin'] as const) {
    for (const faith of ['pureland', 'nichiren', 'hidden'] as const) {
      const g = newEdoGame({ seed: 9, cls, faith, start: 'adult', gender: 'male' });
      edoAct(g, player(g), 'e_marry');
      for (let i = 0; i < 80 && player(g).alive; i++) {
        const me = player(g);
        const acts = edoActions(g, me).filter((a) => !a.locked && !a.id.startsWith('e_trade') && a.id !== 'e_continue' && a.id !== 'e_leavecareer' && a.id !== 'e_quit' && a.id !== 'e_leavebrigade');
        for (const a of acts.slice(0, 6)) { const r = edoAct(g, me, a.id); if (r === 'HIKESHI' || r === 'BUTAI') play(g); }
        edoYear(g);
        g.pending = [];
        assert.ok(Number.isFinite(player(g).cash), `${cls} ${faith} money`);
      }
      const heirs = eligibleHeirs(g);
      if (!player(g).alive && heirs.length) { continueAs(g, heirs[0]!.id); assert.equal(g.era, 'edo'); assert.ok(player(g).alive); }
    }
  }
});
