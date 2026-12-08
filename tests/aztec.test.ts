// Tenochtitlan from 1500: warriors who rise by captives, the ball game, the
// pochteca; the New Fire, the strangers, the fall of 1521, and Mexico City.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newAztecGame, AS, azActions, azAct, azYear, azView, careerRank } from '../src/engine/aztec/life.js';
import { shiftView, shiftChoose, finishShift } from '../src/engine/shifts.js';
import { player, ageOf, money } from '../src/engine/core.js';
import { applyPreset } from '../src/engine/cheats.js';
import { eligibleHeirs, continueAs } from '../src/engine/sim.js';
import { QU, AZ_WARS, AZ_CHRONICLE, AZ_START } from '../src/content/aztec.js';
import { SHIFT_CARDS } from '../src/content/shifts.js';
import { ACHIEVEMENTS } from '../src/content/achievements.js';
import type { GameState } from '../src/engine/types.js';

const play = (s: GameState) => {
  const p = player(s);
  for (let i = 0; i < 8 && s.shift; i++) { const v = shiftView(s, p); if (!v || v.done || !v.card) break; shiftChoose(s, p, 0); }
  return s.shift ? finishShift(s, p) : '';
};
const lock = (s: GameState, id: string) => azActions(s, player(s)).find((a) => a.id === id)?.locked ?? '';

test('a life in Tenochtitlan begins in 1500, counted in cloaks and cacao beans', () => {
  const s = newAztecGame({ seed: 1, cls: 'farmer', start: 'youth', gender: 'female' });
  const p = player(s);
  assert.equal(s.era, 'aztec');
  assert.equal(s.year, AZ_START);
  assert.equal(ageOf(s, p), 16);
  assert.equal(AS(s).trade?.id, 'farmer');
  assert.match(money(s, 65), /^65 cacao beans$/);
  assert.match(money(s, QU(3) + 40), /^3 cloaks 40 beans$/);
  assert.match(money(s, QU(120)), /^120 cloaks$/);
  assert.match(p.last, /^of (Moyotlan|Teopan|Atzacoalco|Cuepopan)$/);
  assert.ok(AS(s).news.some((n) => /Ahuitzotl/.test(n)));
});

test('every war has its battle card; the chronicle stays in the period; the decks are real', () => {
  for (const w of AZ_WARS) assert.ok(SHIFT_CARDS.some((c) => c.id === `az_named.${w.card}`), w.id);
  for (const c of AZ_CHRONICLE) assert.ok(c.y >= 1500 && c.y <= 1630, c.id);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'az_ball').length >= 6);
  assert.ok(ACHIEVEMENTS.filter((a) => a.cat === 'Aztec').length >= 9);
});

test('who may do what: war, weaving, nobles and merchants', () => {
  const w = newAztecGame({ seed: 2, cls: 'farmer', start: 'adult', gender: 'female' });
  assert.match(lock(w, 'a_warrior'), /Women did not go to war/);
  azAct(w, player(w), 'a_quit');
  assert.equal(lock(w, 'a_trade:weaver'), '');
  const m = newAztecGame({ seed: 3, cls: 'fisher', start: 'adult', gender: 'male' });
  azAct(m, player(m), 'a_quit');
  assert.match(lock(m, 'a_trade:weaver'), /women’s work/);
  const n = newAztecGame({ seed: 4, cls: 'noble', start: 'adult', gender: 'male' });
  assert.match(lock(n, 'a_pochteca'), /Nobles did not trade/);
  const t = newAztecGame({ seed: 5, cls: 'merchant', start: 'adult', gender: 'male' });
  assert.equal(careerRank(AS(t))?.id, 'merchant');
  assert.match(azAct(t, player(t), 'a_caravan'), /Xicalanco|Bandits|cacao/);
});

test('a warrior rises by captives, in battles played as cards', () => {
  const s = newAztecGame({ seed: 6, cls: 'farmer', start: 'adult', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  const p = player(s);
  azAct(s, p, 'a_warrior');
  assert.equal(careerRank(AS(s))?.id, 'novice');
  assert.equal(azAct(s, p, 'a_campaign'), 'YAOYOTL');
  assert.ok(shiftView(s, p)?.card);
  AS(s).captives = 4; AS(s).career!.rank = 1;
  play(s);
  assert.equal(careerRank(AS(s))?.id, 'tequihua');
  assert.equal(p.flags.azFour, 1);
});

test('the ball game, played as cards', () => {
  const s = newAztecGame({ seed: 7, cls: 'noble', start: 'adult', gender: 'male' });
  const p = player(s);
  assert.equal(azAct(s, p, 'a_ball'), 'OLLAMA');
  assert.ok(shiftView(s, p)?.card);
  assert.match(play(s), /won|lost/);
});

test('the New Fire, the fall of Tenochtitlan, and Mexico City', () => {
  const s = newAztecGame({ seed: 8, cls: 'farmer', start: 'youth', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  const p = player(s);
  p.cash = QU(1000);
  while (s.year < 1522) azYear(s);
  assert.equal(p.flags.azNewFire, 1);
  assert.equal(p.flags.azFall, 1);
  assert.match(AS(s).calpulli, /^San|^Santa|^Santiago/);
  assert.equal(azView(s).city, 'Mexico City');
  assert.match(lock(s, 'a_warrior'), /forbidden/);
  while (s.year < 1524) azYear(s);
  azAct(s, p, 'a_baptism');
  assert.ok(AS(s).baptised);
  assert.match(p.first, / /);
});

test('eighty years run cleanly in every family, and an heir carries on', () => {
  for (const cls of ['farmer', 'fisher', 'artisan', 'merchant', 'noble'] as const) {
    for (const gender of ['male', 'female'] as const) {
      const g = newAztecGame({ seed: 9, cls, start: 'adult', gender });
      azAct(g, player(g), 'a_marry');
      for (let i = 0; i < 80 && player(g).alive; i++) {
        const me = player(g);
        const acts = azActions(g, me).filter((a) => !a.locked && !a.id.startsWith('a_trade') && a.id !== 'a_continue' && a.id !== 'a_leavecareer' && a.id !== 'a_quit');
        for (const a of acts.slice(0, 6)) { const r = azAct(g, me, a.id); if (r === 'YAOYOTL' || r === 'OLLAMA') play(g); }
        azYear(g);
        g.pending = [];
        assert.ok(Number.isFinite(player(g).cash), `${cls} money`);
      }
      const heirs = eligibleHeirs(g);
      if (!player(g).alive && heirs.length) { continueAs(g, heirs[0]!.id); assert.equal(g.era, 'aztec'); assert.ok(player(g).alive); }
    }
  }
});
