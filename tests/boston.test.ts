// Colonial Boston from 1760: lawful money, slavery and the freedom suits, the
// Latin School and Harvard, the town meeting, the side you took in 1774, the
// evacuation, whaling and the Lowell looms and the wars played as cards.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newBsGame, BSS, bsActions, bsAct, bsYear, careerRank, freeholder } from '../src/engine/boston/life.js';
import { shiftView, shiftChoose, finishShift } from '../src/engine/shifts.js';
import { player, ageOf, money } from '../src/engine/core.js';
import { applyPreset } from '../src/engine/cheats.js';
import { eligibleHeirs, continueAs } from '../src/engine/sim.js';
import { LM, BS_WARS, BS_CHRONICLE, BS_START, BOSTON, FARM, NANTUCKET, HALIFAX, LOWELL, slavery } from '../src/content/boston.js';
import { SHIFT_CARDS } from '../src/content/shifts.js';
import { HIST_EVENTS } from '../src/content/histevents.js';
import { isEligible } from '../src/engine/events.js';
import { ACHIEVEMENTS } from '../src/content/achievements.js';
import type { GameState } from '../src/engine/types.js';

const play = (s: GameState) => {
  const p = player(s);
  for (let i = 0; i < 8 && s.shift; i++) { const v = shiftView(s, p); if (!v || v.done || !v.card) break; shiftChoose(s, p, 0); }
  return s.shift ? finishShift(s, p) : '';
};
const lock = (s: GameState, id: string) => bsActions(s, player(s)).find((a) => a.id === id)?.locked ?? '';
const has = (s: GameState, id: string) => bsActions(s, player(s)).some((a) => a.id === id);
const turn = (s: GameState, to: number) => { while (s.year < to && player(s).alive) { bsYear(s); s.pending = []; } };
const at = (s: GameState, y: number, age = 25) => { s.year = y; player(s).birthYear = y - age; };
const ev = (id: string) => HIST_EVENTS.find((d) => d.id === id)!;

test('a Boston life begins in 1760, counted in pounds, lawful money', () => {
  const s = newBsGame({ seed: 1, cls: 'artisan', start: 'youth', gender: 'male' });
  assert.equal(s.era, 'boston');
  assert.equal(s.year, BS_START);
  assert.equal(ageOf(s, player(s)), 16);
  assert.equal(BSS(s).place, BOSTON);
  assert.equal(BSS(s).trade?.id, 'silversmith');
  assert.equal(money(s, LM(1)), '£1');
  assert.ok(BSS(s).news.some((n) => /Brazen Head/.test(n)));
  const f = newBsGame({ seed: 2, cls: 'farmer', start: 'adult', gender: 'female' });
  assert.equal(BSS(f).place, FARM);
  const e = newBsGame({ seed: 3, cls: 'enslaved', start: 'adult', gender: 'male' });
  assert.equal(BSS(e).enslaved, true);
  assert.equal(player(e).flags.bsBlack, 1);
  assert.ok(slavery(1782) && !slavery(1783));
});

test('every war has its battle card; the chronicle stays in the period; the decks are real', () => {
  for (const w of BS_WARS) assert.ok(SHIFT_CARDS.some((c) => c.id === `bs_named.${w.card}`), w.id);
  assert.ok(SHIFT_CARDS.some((c) => c.id === 'bs_named.alt'));
  for (const c of BS_CHRONICLE) assert.ok(c.y >= 1760 && c.y <= 1840, c.id);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'bs_whaler').length >= 6);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'bs_loom').length >= 6);
  assert.equal(ACHIEVEMENTS.filter((a) => a.cat === 'Boston').length, 10);
});

test('slavery and freedom: the freedom suit, buying freedom, and 1783', () => {
  const s = newBsGame({ seed: 4, cls: 'enslaved', start: 'adult', gender: 'female' });
  applyPreset(s, 'Immortal Life');
  assert.ok(has(s, 'b_serve'));
  assert.match(lock(s, 'b_tavern'), /master/);
  assert.match(freeholder(s, player(s)) ?? '', /not free/);
  player(s).cash = LM(100);
  bsAct(s, player(s), 'b_buy');
  assert.equal(BSS(s).enslaved, undefined);
  assert.equal(player(s).flags.bsFree, 1);
  const t = newBsGame({ seed: 5, cls: 'enslaved', start: 'born', gender: 'male' });
  applyPreset(t, 'Immortal Life');
  turn(t, 1783);
  assert.equal(BSS(t).enslaved, undefined);
  assert.equal(player(t).flags.bsFree, 1);
});

test('the Latin School, Harvard, and the town meeting', () => {
  const s = newBsGame({ seed: 6, cls: 'artisan', start: 'born', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  turn(s, BS_START + 7);
  bsAct(s, player(s), 'b_latin');
  assert.equal(BSS(s).latin, true);
  turn(s, BS_START + 14);
  for (const id of player(s).parents) s.people[id]!.cash = LM(200);
  player(s).cash = LM(200);
  assert.equal(lock(s, 'b_harvard'), '');
  bsAct(s, player(s), 'b_harvard');
  turn(s, BS_START + 18);
  assert.equal(BSS(s).learned, true);
  assert.equal(player(s).flags.bsHarvard, 1);
  const g = newBsGame({ seed: 7, cls: 'artisan', start: 'born', gender: 'female' });
  applyPreset(g, 'Immortal Life');
  turn(g, BS_START + 8);
  assert.equal(has(g, 'b_latin'), false);
  const w = newBsGame({ seed: 8, cls: 'farmer', start: 'adult', gender: 'female' });
  assert.match(freeholder(w, player(w)) ?? '', /Women/);
  const m = newBsGame({ seed: 9, cls: 'farmer', start: 'adult', gender: 'male' });
  m.year = 1761;
  assert.equal(freeholder(m, player(m)), undefined);
});

test('choosing a side: the Tea Party, Lexington, and the loyalists to Halifax', () => {
  const s = newBsGame({ seed: 10, cls: 'merchant', faith: 'anglican', start: 'adult', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  at(s, 1774);
  assert.ok(has(s, 'b_side:loyalist'));
  bsAct(s, player(s), 'b_side:loyalist');
  turn(s, 1776);
  assert.equal(BSS(s).place, HALIFAX);
  assert.equal(player(s).flags.bsHalifax, 1);
  assert.match(lock(s, 'b_toboston'), /war/);
  const t = newBsGame({ seed: 11, cls: 'sailor', start: 'adult', gender: 'male' });
  at(t, 1773);
  assert.equal(isEligible(t, ev('bs_tea')), true);
  const l = newBsGame({ seed: 12, cls: 'farmer', start: 'adult', gender: 'male' });
  at(l, 1775);
  assert.equal(isEligible(l, ev('bs_lexington')), true);
  BSS(l).side = 'loyalist';
  assert.equal(isEligible(l, ev('bs_lexington')), false);
});

test('whaling, the looms and the wars, played as cards', () => {
  const s = newBsGame({ seed: 13, cls: 'sailor', start: 'adult', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  player(s).cash = LM(50);
  bsAct(s, player(s), 'b_tonantucket');
  assert.equal(BSS(s).place, NANTUCKET);
  for (let i = 0; i < 5; i++) { assert.equal(bsAct(s, player(s), 'b_whale'), 'WHALER'); play(s); s.yearUse = {}; }
  assert.equal(player(s).flags.bsWhaler, 1);
  const m = newBsGame({ seed: 14, cls: 'farmer', start: 'adult', gender: 'female' });
  applyPreset(m, 'Immortal Life');
  at(m, 1830, 18);
  player(m).cash = LM(50);
  bsAct(m, player(m), 'b_tolowell');
  assert.equal(BSS(m).place, LOWELL);
  bsAct(m, player(m), 'b_trade:millgirl');
  assert.equal(bsAct(m, player(m), 'b_loom'), 'LOOM');
  play(m);
  assert.equal(BSS(m).shifts, 1);
  m.year = 1834;
  assert.equal(isEligible(m, ev('bs_turnout')), true);
  const b = newBsGame({ seed: 15, cls: 'farmer', start: 'adult', gender: 'male' });
  applyPreset(b, 'Immortal Life');
  at(b, 1775);
  bsAct(b, player(b), 'b_army');
  assert.equal(bsAct(b, player(b), 'b_campaign'), 'REGIMENT');
  play(b);
  assert.equal(player(b).flags.bsBunker, 1);
  const n = newBsGame({ seed: 16, cls: 'sailor', start: 'adult', gender: 'male' });
  applyPreset(n, 'Immortal Life');
  at(n, 1812);
  bsAct(n, player(n), 'b_navy');
  assert.equal(bsAct(n, player(n), 'b_campaign'), 'REGIMENT');
  play(n);
  assert.equal(player(n).flags.bsIronsides, 1);
  const k = newBsGame({ seed: 17, cls: 'enslaved', start: 'adult', gender: 'male' });
  at(k, 1800);
  turn(k, 1801);
  if (player(k).alive) assert.match(lock(k, 'b_army'), /white men/);
});

test('the road to Governor', () => {
  const s = newBsGame({ seed: 18, cls: 'merchant', start: 'adult', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  at(s, 1790, 30);
  player(s).cash = LM(500);
  BSS(s).standing = 30;
  bsAct(s, player(s), 'b_town');
  assert.equal(careerRank(BSS(s))?.id, 'freeholder');
  BSS(s).standing = 99; player(s).stats.smarts = 90;
  for (let i = 0; i < 80 && !player(s).flags.bsGovernor; i++) { BSS(s).career!.since = s.year - 10; bsAct(s, player(s), 'b_promote'); s.yearUse = {}; }
  assert.equal(player(s).flags.bsGovernor, 1);
  const r = newBsGame({ seed: 19, cls: 'merchant', start: 'adult', gender: 'male' });
  r.year = 1770;
  player(r).cash = LM(500);
  bsAct(r, player(r), 'b_town');
  BSS(r).career = { track: 'town', rank: 3, since: 1700 };
  BSS(r).career = { track: 'town', rank: 2, since: 1700 };
  assert.match(lock(r, 'b_promote'), /Senate|standing/);
});

test('sixty years run cleanly for every family, and an heir carries on', () => {
  for (const cls of ['sailor', 'artisan', 'merchant', 'farmer', 'enslaved'] as const) {
    for (const gender of ['male', 'female'] as const) {
      const g = newBsGame({ seed: 21, cls, start: 'adult', gender });
      bsAct(g, player(g), 'b_marry');
      for (let i = 0; i < 60 && player(g).alive; i++) {
        const me = player(g);
        const acts = bsActions(g, me).filter((a) => !a.locked && !a.id.startsWith('b_trade') && a.id !== 'b_continue' && a.id !== 'b_leavecareer' && a.id !== 'b_quit' && !a.id.startsWith('b_to'));
        for (const a of acts.slice(0, 7)) { const r = bsAct(g, me, a.id); if (r === 'WHALER' || r === 'LOOM' || r === 'REGIMENT') play(g); }
        bsYear(g);
        g.pending = [];
        assert.ok(Number.isFinite(player(g).cash), `${cls} money`);
      }
      const heirs = eligibleHeirs(g);
      if (!player(g).alive && heirs.length) { continueAs(g, heirs[0]!.id); assert.equal(g.era, 'boston'); assert.ok(player(g).alive); }
    }
  }
});
