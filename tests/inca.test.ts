// Cusco from 1500: no money, the storehouses, the royal road; war and the chasqui
// played as cards; the aclla and the quipus; Cajamarca, the siege, and Potosí.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newIncaGame, IS, incaActions, incaAct, incaYear, incaView, careerRank } from '../src/engine/inca/life.js';
import { shiftView, shiftChoose, finishShift } from '../src/engine/shifts.js';
import { player, ageOf, money } from '../src/engine/core.js';
import { applyPreset } from '../src/engine/cheats.js';
import { eligibleHeirs, continueAs } from '../src/engine/sim.js';
import { CL, INCA_WARS, INCA_CHRONICLE, INCA_START } from '../src/content/inca.js';
import { SHIFT_CARDS } from '../src/content/shifts.js';
import { ACHIEVEMENTS } from '../src/content/achievements.js';
import type { GameState } from '../src/engine/types.js';

const play = (s: GameState) => {
  const p = player(s);
  for (let i = 0; i < 8 && s.shift; i++) { const v = shiftView(s, p); if (!v || v.done || !v.card) break; shiftChoose(s, p, 0); }
  return s.shift ? finishShift(s, p) : '';
};
const lock = (s: GameState, id: string) => incaActions(s, player(s)).find((a) => a.id === id)?.locked ?? '';

test('a life in Cusco begins in 1500, counted in cloth and maize', () => {
  const s = newIncaGame({ seed: 1, cls: 'herder', start: 'youth', gender: 'female' });
  const p = player(s);
  assert.equal(s.era, 'inca');
  assert.equal(s.year, INCA_START);
  assert.equal(ageOf(s, p), 16);
  assert.equal(IS(s).trade?.id, 'herder');
  assert.match(money(s, 8), /^8 measures of maize$/);
  assert.match(money(s, CL(3) + 5), /^3 bolts, 5 measures$/);
  assert.match(money(s, CL(40)), /^40 bolts of cloth$/);
  assert.match(p.last, /^of /);
  assert.ok(IS(s).news.some((n) => /Huayna Capac/.test(n)));
});

test('every war has its battle card; the chronicle stays in the period; the decks are real', () => {
  for (const w of INCA_WARS) assert.ok(SHIFT_CARDS.some((c) => c.id === `ic_named.${w.card}`), w.id);
  for (const c of INCA_CHRONICLE) assert.ok(c.y >= 1500 && c.y <= 1660, c.id);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'ic_chasqui').length >= 6);
  assert.ok(ACHIEVEMENTS.filter((a) => a.cat === 'Inca').length >= 9);
});

test('who may do what: war, the quipus, the aclla, and trades that wait for the Spaniards', () => {
  const w = newIncaGame({ seed: 2, cls: 'farmer', start: 'adult', gender: 'female' });
  assert.match(lock(w, 'i_army'), /did not fight/);
  assert.match(lock(w, 'i_quipu'), /quipu-keepers were men/);
  incaAct(w, player(w), 'i_quit');
  assert.match(lock(w, 'i_trade:trader'), /Not yet/);
  const g = newIncaGame({ seed: 3, cls: 'farmer', start: 'born', gender: 'female' });
  applyPreset(g, 'Immortal Life');
  while (ageOf(g, player(g)) < 11) incaYear(g);
  g.pending = [];
  incaAct(g, player(g), 'i_aclla');
  assert.equal(careerRank(IS(g))?.id, 'aclla');
  assert.equal(incaActions(g, player(g)).find((a) => a.id === 'i_marry'), undefined);
});

test('war and the royal road, played as cards', () => {
  const s = newIncaGame({ seed: 4, cls: 'farmer', start: 'adult', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  const p = player(s);
  assert.equal(incaAct(s, p, 'i_chasqui'), 'CHASQUI');
  assert.ok(shiftView(s, p)?.card);
  play(s);
  assert.equal(IS(s).runs, 1);
  incaAct(s, p, 'i_army');
  while (s.year < 1504) { incaYear(s); s.pending = []; }
  assert.equal(incaAct(s, p, 'i_campaign'), 'AWQA');
  assert.ok(shiftView(s, p)?.card);
  assert.match(play(s), /Back from the war/);
});

test('the plague, the conquest, baptism and the mine draft', () => {
  const s = newIncaGame({ seed: 5, cls: 'farmer', start: 'born', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  const p = player(s);
  while (s.year < 1535) { incaYear(s); s.pending = []; }
  assert.ok(IS(s).seen.includes('smallpox') && IS(s).seen.includes('cajamarca'));
  assert.equal(p.flags.icConquest, 1);
  assert.ok(incaView(s).spanish);
  incaAct(s, p, 'i_baptism');
  assert.match(p.first, / /);
  s.year = 1580; p.birthYear = 1550;
  for (let i = 0; i < 40 && !p.flags.icPotosi; i++) { incaYear(s); s.pending = []; s.year = Math.min(s.year, 1590); }
  assert.equal(p.flags.icPotosi, 1);
});

test('eighty years run cleanly in every family, and an heir carries on', () => {
  for (const cls of ['farmer', 'herder', 'artisan', 'kuraka', 'noble'] as const) {
    for (const gender of ['male', 'female'] as const) {
      const g = newIncaGame({ seed: 9, cls, start: 'adult', gender });
      incaAct(g, player(g), 'i_marry');
      for (let i = 0; i < 80 && player(g).alive; i++) {
        const me = player(g);
        const acts = incaActions(g, me).filter((a) => !a.locked && !a.id.startsWith('i_trade') && a.id !== 'i_continue' && a.id !== 'i_leavecareer' && a.id !== 'i_quit');
        for (const a of acts.slice(0, 6)) { const r = incaAct(g, me, a.id); if (r === 'AWQA' || r === 'CHASQUI') play(g); }
        incaYear(g);
        g.pending = [];
        assert.ok(Number.isFinite(player(g).cash), `${cls} money`);
      }
      const heirs = eligibleHeirs(g);
      if (!player(g).alive && heirs.length) { continueAs(g, heirs[0]!.id); assert.equal(g.era, 'inca'); assert.ok(player(g).alive); }
    }
  }
});
