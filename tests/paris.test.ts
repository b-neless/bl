// Revolutionary Paris from 1780: livres and sous, then francs; the price of bread;
// the guilds, the Terror, the émigrés and the conscription; the barricades, the
// kitchen and the Grande Armée played as cards; the road to Marshal and minister.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newPaGame, PAS, paActions, paAct, paYear, careerRank, canStand } from '../src/engine/paris/life.js';
import { shiftView, shiftChoose, finishShift } from '../src/engine/shifts.js';
import { player, ageOf, money } from '../src/engine/core.js';
import { applyPreset } from '../src/engine/cheats.js';
import { eligibleHeirs, continueAs } from '../src/engine/sim.js';
import { LV, PA_WARS, PA_CHRONICLE, PA_START, PA_C2, PARIS, VILLAGE, KOBLENZ, bread, guilds, franchise } from '../src/content/paris.js';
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
const lock = (s: GameState, id: string) => paActions(s, player(s)).find((a) => a.id === id)?.locked ?? '';
const has = (s: GameState, id: string) => paActions(s, player(s)).some((a) => a.id === id);
const turn = (s: GameState, to: number) => { while (s.year < to && player(s).alive) { paYear(s); s.pending = []; } };
const at = (s: GameState, y: number, age = 25) => { s.year = y; player(s).birthYear = y - age; };
const ev = (id: string) => HIST_EVENTS.find((d) => d.id === id)!;

test('a Paris life begins in 1780, counted in livres and sous — then francs', () => {
  const s = newPaGame({ seed: 1, cls: 'menu', start: 'youth', gender: 'male' });
  assert.equal(s.era, 'paris');
  assert.equal(s.year, PA_START);
  assert.equal(ageOf(s, player(s)), 16);
  assert.equal(PAS(s).place, PARIS);
  assert.equal(money(s, 9), '9 sous');
  assert.equal(money(s, LV(3) + 5), '3 livres 5 sous');
  assert.equal(money(s, LV(1200)), '1,200 livres');
  assert.equal(bread(1789), 14.5);
  assert.ok(guilds(1790) && !guilds(1791));
  assert.equal(franchise(1785), 'none');
  assert.equal(franchise(1850), 'all');
  applyPreset(s, 'Immortal Life');
  turn(s, 1795);
  if (player(s).alive) {
    assert.equal(player(s).country, PA_C2);
    assert.equal(money(s, LV(3.25)), '3.25 francs');
  }
  const v = newPaGame({ seed: 2, cls: 'peasant', start: 'adult', gender: 'female' });
  assert.equal(PAS(v).place, VILLAGE);
  const n = newPaGame({ seed: 3, cls: 'noble', start: 'adult', gender: 'male' });
  assert.equal(PAS(n).learned, true);
});

test('every war has its battle card; the chronicle stays in the period; the decks are real', () => {
  for (const w of PA_WARS) assert.ok(SHIFT_CARDS.some((c) => c.id === `pa_named.${w.card}`), w.id);
  assert.ok(SHIFT_CARDS.some((c) => c.id === 'pa_named.alt'));
  for (const c of PA_CHRONICLE) assert.ok(c.y >= 1780 && c.y <= 1880, c.id);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'pa_barricade').length >= 6);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'pa_cuisine').length >= 6);
  assert.equal(ACHIEVEMENTS.filter((a) => a.cat === 'Paris').length, 10);
});

test('the rules of the time: the guilds, the officers, the franchise', () => {
  const s = newPaGame({ seed: 4, cls: 'menu', start: 'adult', gender: 'male' });
  paAct(s, player(s), 'pa_quit');
  assert.match(lock(s, 'pa_trade:baker'), /master/);
  s.year = 1792;
  assert.equal(lock(s, 'pa_trade:baker'), '');
  const w = newPaGame({ seed: 5, cls: 'menu', start: 'adult', gender: 'female' });
  assert.match(canStand(w, player(w)) ?? '', /Women/);
  const m = newPaGame({ seed: 6, cls: 'menu', start: 'adult', gender: 'male' });
  player(m).birthYear = 1750;
  assert.match(canStand(m, player(m)) ?? '', /King/);
  const a = newPaGame({ seed: 7, cls: 'menu', start: 'adult', gender: 'male' });
  paAct(a, player(a), 'pa_army');
  PAS(a).career!.rank = 2; PAS(a).career!.since = 1700; PAS(a).standing = 90;
  assert.match(lock(a, 'pa_promote'), /Ségur/);
  a.year = 1790;
  assert.doesNotMatch(lock(a, 'pa_promote'), /Ségur/);
});

test('the Revolution: the Bastille, the émigrés, the Terror and Thermidor', () => {
  const s = newPaGame({ seed: 8, cls: 'menu', start: 'adult', gender: 'female' });
  at(s, 1789);
  assert.equal(isEligible(s, ev('pa_bastille')), true);
  assert.equal(isEligible(s, ev('pa_versailles')), true);
  const e = newPaGame({ seed: 9, cls: 'noble', start: 'adult', gender: 'male' });
  applyPreset(e, 'Immortal Life');
  at(e, 1790);
  assert.ok(has(e, 'pa_emigrate'));
  paAct(e, player(e), 'pa_emigrate');
  assert.equal(PAS(e).place, KOBLENZ);
  e.yearUse = {};
  assert.match(lock(e, 'pa_return'), /death/);
  turn(e, 1802);
  e.yearUse = {};
  assert.equal(lock(e, 'pa_return'), '');
  let suspects = 0;
  for (let seed = 10; seed < 30 && !suspects; seed++) {
    const t = newPaGame({ seed, cls: 'noble', start: 'adult', gender: 'female' });
    applyPreset(t, 'Immortal Life');
    at(t, 1792);
    turn(t, 1795);
    if (player(t).flags.paSuspect) { suspects++; turn(t, 1796); assert.equal(player(t).flags.paPrison, 1); }
  }
  assert.ok(suspects > 0, 'the Terror takes nobles');
});

test('the barricades, the kitchen and the Grande Armée, played as cards', () => {
  const b = newPaGame({ seed: 31, cls: 'menu', start: 'adult', gender: 'male' });
  applyPreset(b, 'Immortal Life');
  at(b, 1830);
  assert.equal(paAct(b, player(b), 'pa_barricade'), 'BARRICADE');
  play(b);
  assert.equal(player(b).flags.paBarricade, 1);
  const c = newPaGame({ seed: 32, cls: 'menu', start: 'adult', gender: 'female' });
  applyPreset(c, 'Immortal Life');
  at(c, 1805);
  paAct(c, player(c), 'pa_quit');
  player(c).stats.smarts = 70;
  paAct(c, player(c), 'pa_trade:cook');
  assert.equal(paAct(c, player(c), 'pa_cook'), 'CUISINE');
  play(c);
  assert.equal(PAS(c).services, 1);
  const a = newPaGame({ seed: 33, cls: 'peasant', start: 'adult', gender: 'male' });
  applyPreset(a, 'Immortal Life');
  at(a, 1805);
  paAct(a, player(a), 'pa_army');
  assert.equal(paAct(a, player(a), 'pa_campaign'), 'GROGNARD');
  play(a);
  assert.equal(player(a).flags.paAusterlitz, 1);
  a.year = 1812; a.yearUse = {};
  assert.equal(paAct(a, player(a), 'pa_campaign'), 'GROGNARD');
  play(a);
  assert.equal(player(a).flags.paBerezina, 1);
  const k = newPaGame({ seed: 34, cls: 'menu', start: 'adult', gender: 'male' });
  at(k, 1800, 20);
  assert.equal(isEligible(k, ev('pa_conscript')), true);
});

test('the road to Marshal and to the ministry', () => {
  const s = newPaGame({ seed: 35, cls: 'peasant', start: 'adult', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  at(s, 1795);
  paAct(s, player(s), 'pa_army');
  PAS(s).standing = 99; player(s).stats.smarts = 90; PAS(s).career!.rank = 2;
  for (let i = 0; i < 80 && !player(s).flags.paMarshal; i++) { PAS(s).career!.since = s.year - 10; paAct(s, player(s), 'pa_promote'); s.yearUse = {}; if (careerRank(PAS(s))?.id === 'general' && s.year < 1804) s.year = 1805; }
  assert.equal(player(s).flags.paMarshal, 1);
  const m = newPaGame({ seed: 36, cls: 'bourgeois', start: 'adult', gender: 'male' });
  applyPreset(m, 'Immortal Life');
  at(m, 1850, 30);
  PAS(m).career = undefined;
  paAct(m, player(m), 'pa_politics');
  assert.equal(careerRank(PAS(m))?.id, 'citizen');
  PAS(m).standing = 99; player(m).stats.smarts = 90;
  for (let i = 0; i < 80 && !player(m).flags.paMinister; i++) { PAS(m).career!.since = m.year - 10; paAct(m, player(m), 'pa_promote'); m.yearUse = {}; }
  assert.equal(player(m).flags.paMinister, 1);
});

test('sixty years run cleanly for every family, and an heir carries on', () => {
  for (const cls of ['menu', 'artisan', 'bourgeois', 'noble', 'peasant'] as const) {
    for (const gender of ['male', 'female'] as const) {
      const g = newPaGame({ seed: 21, cls, start: 'adult', gender });
      paAct(g, player(g), 'pa_marry');
      for (let i = 0; i < 60 && player(g).alive; i++) {
        const me = player(g);
        const acts = paActions(g, me).filter((a) => !a.locked && !a.id.startsWith('pa_trade') && a.id !== 'pa_continue' && a.id !== 'pa_leavecareer' && a.id !== 'pa_quit' && a.id !== 'pa_emigrate');
        for (const a of acts.slice(0, 8)) { const r = paAct(g, me, a.id); if (r === 'BARRICADE' || r === 'CUISINE' || r === 'GROGNARD') play(g); }
        paYear(g);
        g.pending = [];
        assert.ok(Number.isFinite(player(g).cash), `${cls} money`);
      }
      const heirs = eligibleHeirs(g);
      if (!player(g).alive && heirs.length) { continueAs(g, heirs[0]!.id); assert.equal(g.era, 'paris'); assert.ok(player(g).alive); }
    }
  }
});
