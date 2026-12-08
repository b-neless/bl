// St Petersburg from 1861: rubles, gendered surnames, the factory, the underground
// and the wars played as cards, the Pale, the Table of Ranks, 1917 and "former
// people", exile and the camps, and the siege.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newRuGame, RS, ruActions, ruAct, ruYear, careerRank, canVote, placeName } from '../src/engine/russia/life.js';
import { shiftView, shiftChoose, finishShift } from '../src/engine/shifts.js';
import { player, ageOf, money, person } from '../src/engine/core.js';
import { applyPreset } from '../src/engine/cheats.js';
import { eligibleHeirs, continueAs } from '../src/engine/sim.js';
import { RUB, RU_WARS, RU_CHRONICLE, RU_START, gendered } from '../src/content/russia.js';
import { SHIFT_CARDS } from '../src/content/shifts.js';
import { ACHIEVEMENTS } from '../src/content/achievements.js';
import type { GameState } from '../src/engine/types.js';

const play = (s: GameState) => {
  const p = player(s);
  for (let i = 0; i < 8 && s.shift; i++) { const v = shiftView(s, p); if (!v || v.done || !v.card) break; shiftChoose(s, p, 0); }
  return s.shift ? finishShift(s, p) : '';
};
const lock = (s: GameState, id: string) => ruActions(s, player(s)).find((a) => a.id === id)?.locked ?? '';
const turn = (s: GameState, to: number) => { while (s.year < to && player(s).alive) { ruYear(s); s.pending = []; } };

test('a Petersburg life begins in 1861, counted in rubles, with surnames that change with gender', () => {
  const s = newRuGame({ seed: 1, cls: 'townsman', start: 'youth', gender: 'female' });
  assert.equal(s.era, 'russia');
  assert.equal(s.year, RU_START);
  assert.equal(ageOf(s, player(s)), 16);
  const p = player(s);
  const father = person(s, p.parents[0])!;
  assert.equal(gendered(father.last, true), p.last, `${father.last} → ${p.last}`);
  assert.equal(money(s, 45), '45 kopecks');
  assert.equal(money(s, 350), '3.5 rubles');
  assert.equal(money(s, RUB(1200)), '1,200 rubles');
  assert.equal(gendered('Obolensky', true), 'Obolenskaya');
  assert.ok(RS(s).news.some((n) => /serfs are free/.test(n)));
  const v = newRuGame({ seed: 2, cls: 'peasant', start: 'adult' });
  assert.equal(RS(v).place, 'a village near Novgorod');
  assert.equal(player(v).flags.rsFree, 1);
  const j = newRuGame({ seed: 3, faith: 'jewish', start: 'adult' });
  assert.equal(RS(j).place, 'Vilna');
  assert.equal(placeName(j, RS(j)), 'Vilna');
});

test('every war has its battle card; the chronicle stays in the period; the decks are real', () => {
  for (const w of RU_WARS) assert.ok(SHIFT_CARDS.some((c) => c.id === `ru_named.${w.card}`), w.id);
  assert.ok(SHIFT_CARDS.some((c) => c.id === 'ru_named.alt'));
  for (const c of RU_CHRONICLE) assert.ok(c.y >= 1861 && c.y <= 1960, c.id);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'ru_factory').length >= 6);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'ru_underground').length >= 6);
  assert.ok(ACHIEVEMENTS.filter((a) => a.cat === 'Russia').length >= 10);
});

test('the rules of the time: the Pale, the Table of Ranks, women, and the vote', () => {
  const j = newRuGame({ seed: 4, faith: 'jewish', start: 'adult', gender: 'male' });
  assert.match(lock(j, 'r_tocity'), /Pale of Settlement/);
  assert.match(lock(j, 'r_chin'), /Jews may not enter state service/);
  assert.match(lock(j, 'r_junker'), /officers/);
  const w = newRuGame({ seed: 5, cls: 'merchant', start: 'adult', gender: 'female' });
  assert.match(lock(w, 'r_chin'), /Women/);
  w.year = 1906;
  assert.match(canVote(w, player(w)) ?? '', /Women cannot vote/);
  w.year = 1917;
  assert.equal(canVote(w, player(w)), undefined, 'everyone votes for the Constituent Assembly');
  const n = newRuGame({ seed: 6, cls: 'noble', start: 'born', gender: 'male' });
  applyPreset(n, 'Immortal Life');
  turn(n, 1918);
  assert.equal(RS(n).former, true);
  assert.match(canVote(n, player(n)) ?? '', /former person/);
  assert.equal(placeName(n, RS(n)), 'Petrograd');
});

test('the factory and the underground, played as cards; exile; the war', () => {
  const s = newRuGame({ seed: 7, cls: 'townsman', start: 'adult', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  const p = player(s);
  ruAct(s, p, 'r_quit');
  ruAct(s, p, 'r_trade:factory');
  assert.equal(ruAct(s, p, 'r_shift'), 'ZAVOD');
  assert.ok(shiftView(s, p)?.card);
  play(s);
  assert.equal(RS(s).shifts, 1);
  ruAct(s, p, 'r_underground');
  assert.equal(ruAct(s, p, 'r_leaflets'), 'PODPOLYE');
  play(s);
  assert.equal(RS(s).leaflets, 1);
  let exiled = false;
  for (let i = 0; i < 15 && !exiled; i++) { RS(s).heat = 100; ruYear(s); s.pending = []; exiled = !!RS(s).exile; }
  assert.ok(exiled, 'the Okhrana catches up with you');
  assert.ok(ruActions(s, p).every((a) => a.group === 'Exile'));
  const a = newRuGame({ seed: 8, cls: 'peasant', start: 'born', gender: 'male' });
  applyPreset(a, 'Immortal Life');
  turn(a, 1877);
  RS(a).career = { track: 'army', rank: 0, since: 1877 };
  assert.equal(ruAct(a, player(a), 'r_campaign'), 'SOLDAT');
  play(a);
  assert.equal(player(a).flags.rsShipka, 1);
});

test('1917 turns the world over: the banks, the ranks and the Old Bolsheviks', () => {
  const s = newRuGame({ seed: 9, cls: 'merchant', start: 'born', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  const p = player(s);
  turn(s, 1900);
  ruAct(s, p, 'r_underground');
  turn(s, 1916);
  if (RS(s).exile) { RS(s).exile = 1; turn(s, 1917); }
  p.cash = RUB(50000);
  turn(s, 1918);
  assert.ok(p.cash < RUB(50000), 'the banks are nationalised');
  assert.equal(RS(s).former, true);
  if (!RS(s).exile) assert.equal(careerRank(RS(s))?.id, 'member', 'an Old Bolshevik');
});

test('sixty years run cleanly for every family and faith, and an heir carries on', () => {
  for (const cls of ['peasant', 'townsman', 'merchant', 'clergy', 'noble'] as const) {
    for (const faith of ['orthodox', 'jewish', 'lutheran'] as const) {
      const g = newRuGame({ seed: 11, cls, faith, start: 'adult', gender: 'male' });
      ruAct(g, player(g), 'r_marry');
      for (let i = 0; i < 60 && player(g).alive; i++) {
        const me = player(g);
        const acts = ruActions(g, me).filter((a) => !a.locked && !a.id.startsWith('r_trade') && a.id !== 'r_continue' && a.id !== 'r_leavecareer' && a.id !== 'r_quit' && a.id !== 'r_emigrate');
        for (const a of acts.slice(0, 7)) { const r = ruAct(g, me, a.id); if (r === 'ZAVOD' || r === 'PODPOLYE' || r === 'SOLDAT') play(g); }
        ruYear(g);
        g.pending = [];
        assert.ok(Number.isFinite(player(g).cash), `${cls} ${faith} money`);
      }
      const heirs = eligibleHeirs(g);
      if (!player(g).alive && heirs.length) { continueAs(g, heirs[0]!.id); assert.equal(g.era, 'russia'); assert.ok(player(g).alive); }
    }
  }
});
