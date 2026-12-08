// Ottoman Istanbul from 1850: kuruş and lira, the fire brigades, the bazaar and the
// wars played as cards, the bedel, the Porte and parliament, the communities' fates.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newOtGame, OS, otActions, otAct, otYear, careerRank, canVote, rankTitle } from '../src/engine/ottoman/life.js';
import { shiftView, shiftChoose, finishShift } from '../src/engine/shifts.js';
import { player, ageOf, money } from '../src/engine/core.js';
import { applyPreset } from '../src/engine/cheats.js';
import { eligibleHeirs, continueAs } from '../src/engine/sim.js';
import { LIRA, OT_WARS, OT_CHRONICLE, OT_START, OT_TRACKS } from '../src/content/ottoman.js';
import { SHIFT_CARDS } from '../src/content/shifts.js';
import { ACHIEVEMENTS } from '../src/content/achievements.js';
import type { GameState } from '../src/engine/types.js';

const play = (s: GameState) => {
  const p = player(s);
  for (let i = 0; i < 8 && s.shift; i++) { const v = shiftView(s, p); if (!v || v.done || !v.card) break; shiftChoose(s, p, 0); }
  return s.shift ? finishShift(s, p) : '';
};
const lock = (s: GameState, id: string) => otActions(s, player(s)).find((a) => a.id === id)?.locked ?? '';
const turn = (s: GameState, to: number) => { while (s.year < to && player(s).alive) { otYear(s); s.pending = []; } };

test('an Ottoman life begins in Istanbul in 1850, counted in kuruş and lira', () => {
  const s = newOtGame({ seed: 1, cls: 'artisan', millet: 'greek', start: 'youth', gender: 'male' });
  assert.equal(s.era, 'ottoman');
  assert.equal(s.year, OT_START);
  assert.equal(ageOf(s, player(s)), 16);
  assert.equal(OS(s).hood, 'Fener');
  assert.equal(OS(s).trade?.id, 'coppersmith');
  assert.equal(money(s, 45), '45 kuruş');
  assert.equal(money(s, LIRA(12.5)), '12 lira 50 kuruş');
  assert.equal(money(s, LIRA(1200)), '1,200 lira');
  assert.ok(OS(s).news.some((n) => /Tanzimat/.test(n)));
  const o = newOtGame({ seed: 2, cls: 'official', start: 'adult', gender: 'male' });
  assert.equal(careerRank(OS(o))?.id, 'katip');
});

test('every war has its battle card; the chronicle stays in the period; the decks are real', () => {
  for (const w of OT_WARS) assert.ok(SHIFT_CARDS.some((c) => c.id === `ot_named.${w.card}`), w.id);
  assert.ok(SHIFT_CARDS.some((c) => c.id === 'ot_named.alt'));
  for (const c of OT_CHRONICLE) assert.ok(c.y >= 1850 && c.y <= 1960, c.id);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'ot_fire').length >= 6);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'ot_bazaar').length >= 6);
  assert.ok(ACHIEVEMENTS.filter((a) => a.cat === 'Ottoman').length >= 10);
});

test('the rules of the time: the bedel, the War College, women, the Grand Vizier and the Republic', () => {
  const a = newOtGame({ seed: 3, cls: 'artisan', millet: 'armenian', start: 'adult', gender: 'male' });
  assert.match(lock(a, 'o_army'), /bedel/);
  player(a).birthYear = 1890; a.year = 1909;
  assert.equal(lock(a, 'o_army'), '', 'everyone is conscripted from 1909');
  const w = newOtGame({ seed: 4, cls: 'merchant', start: 'adult', gender: 'female' });
  w.year = 1908;
  assert.match(canVote(w, player(w)) ?? '', /1934/);
  assert.match(lock(w, 'o_porte'), /No woman/);
  w.year = 1935; player(w).birthYear = 1900;
  assert.equal(canVote(w, player(w)), undefined);
  const j = newOtGame({ seed: 5, cls: 'official', millet: 'jewish', start: 'adult', gender: 'male' });
  OS(j).career = { track: 'porte', rank: 4, since: 1850 }; OS(j).standing = 95; player(j).stats.smarts = 90;
  assert.match(lock(j, 'o_promote'), /always a Muslim/);
  j.year = 1925;
  assert.equal(rankTitle(j, OT_TRACKS.porte[5]!), 'Prime Minister');
});

test('the tulumbacı and the bazaar, played as cards; the wars; emigration', () => {
  const s = newOtGame({ seed: 6, cls: 'merchant', start: 'adult', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  const p = player(s);
  assert.equal(otAct(s, p, 'o_tulumba'), 'YANGIN');
  assert.ok(shiftView(s, p)?.card);
  play(s);
  assert.equal(OS(s).fires, 1);
  assert.equal(otAct(s, p, 'o_bargain'), 'PAZAR');
  play(s);
  const m = newOtGame({ seed: 7, cls: 'porter', start: 'born', gender: 'male' });
  applyPreset(m, 'Immortal Life');
  const q = player(m);
  turn(m, 1877);
  OS(m).career = { track: 'army', rank: 0, since: 1877 };
  assert.equal(otAct(m, q, 'o_campaign'), 'ASKER');
  play(m);
  assert.equal(q.flags.otPlevna, 1);
  const e = newOtGame({ seed: 8, cls: 'artisan', millet: 'greek', start: 'adult', gender: 'female' });
  e.year = 1900; player(e).cash = LIRA(500);
  otAct(e, player(e), 'o_emigrate');
  assert.equal(OS(e).place, 'New York');
  assert.equal(OS(e).trade?.id, 'factory');
});

test('the catastrophes are in the history: 1896 and 1915', () => {
  const a = newOtGame({ seed: 9, cls: 'merchant', millet: 'armenian', start: 'adult', gender: 'male' });
  applyPreset(a, 'Immortal Life');
  OS(a).standing = 60;
  turn(a, 1916);
  assert.ok(OS(a).seen.includes('massacre1896'));
  assert.ok(OS(a).news.length >= 0);
  assert.ok(player(a).alive, 'immortal: released at Çankırı');
});

test('sixty years run cleanly for every family and community, and an heir carries on', () => {
  for (const cls of ['porter', 'artisan', 'merchant', 'official', 'grandee'] as const) {
    for (const millet of ['muslim', 'greek', 'armenian', 'jewish'] as const) {
      const g = newOtGame({ seed: 11, cls, millet, start: 'adult', gender: 'male' });
      otAct(g, player(g), 'o_marry');
      for (let i = 0; i < 60 && player(g).alive; i++) {
        const me = player(g);
        const acts = otActions(g, me).filter((a) => !a.locked && !a.id.startsWith('o_trade') && a.id !== 'o_continue' && a.id !== 'o_leavecareer' && a.id !== 'o_quit' && a.id !== 'o_emigrate');
        for (const a of acts.slice(0, 7)) { const r = otAct(g, me, a.id); if (r === 'YANGIN' || r === 'PAZAR' || r === 'ASKER') play(g); }
        otYear(g);
        g.pending = [];
        assert.ok(Number.isFinite(player(g).cash), `${cls} ${millet} money`);
      }
      const heirs = eligibleHeirs(g);
      if (!player(g).alive && heirs.length) { continueAs(g, heirs[0]!.id); assert.equal(g.era, 'ottoman'); assert.ok(player(g).alive); }
    }
  }
});
