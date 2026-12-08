// Vijayanagara from 1509: crafts, land, horses and diamonds; the army, the accounts
// and the temples; the court of poets; Raichur; and the fall of the city in 1565.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newVijGame, VS, vijActions, vijAct, vijYear, vijView, warFor, careerRank, yearLabel } from '../src/engine/vijayanagara/life.js';
import { shiftView, shiftChoose, finishShift } from '../src/engine/shifts.js';
import { player, ageOf, money } from '../src/engine/core.js';
import { applyPreset } from '../src/engine/cheats.js';
import { eligibleHeirs, continueAs } from '../src/engine/sim.js';
import { VAR, VIJ_WARS, VIJ_CHRONICLE, VIJ_START, HORSE_PRICE } from '../src/content/vijayanagara.js';
import { SHIFT_CARDS } from '../src/content/shifts.js';
import { ACHIEVEMENTS } from '../src/content/achievements.js';
import type { GameState } from '../src/engine/types.js';

const play = (s: GameState) => {
  const p = player(s);
  for (let i = 0; i < 8 && s.shift; i++) { const v = shiftView(s, p); if (!v || v.done || !v.card) break; shiftChoose(s, p, 0); }
  return s.shift ? finishShift(s, p) : '';
};

test('a life in Vijayanagara begins in 1509, counted in varahas and fanams', () => {
  const s = newVijGame({ seed: 1, cls: 'artisan', start: 'youth', gender: 'female' });
  const p = player(s);
  assert.equal(s.era, 'vijayanagara');
  assert.equal(s.year, VIJ_START);
  assert.equal(yearLabel(s.year), 'AD 1509');
  assert.equal(ageOf(s, p), 16);
  assert.equal(VS(s).trade?.id, 'weaver');
  assert.match(money(s, 7), /7 fanams/);
  assert.match(money(s, VAR(12) + 4), /12 varahas 4 fn/);
  assert.ok(VS(s).news.some((n) => /Krishnadevaraya/.test(n)));
});

test('every war has its battle card; the chronicle stays in the period; the decks are real', () => {
  for (const w of VIJ_WARS) assert.ok(SHIFT_CARDS.some((c) => c.id === `vj_named.${w.card}`), w.id);
  for (const c of VIJ_CHRONICLE) assert.ok(c.y >= 1509 && c.y <= 1615, c.id);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'vj_sabha').length >= 5);
  assert.ok(ACHIEVEMENTS.filter((a) => a.cat === 'Vijayanagara').length >= 8);
});

test('who may do what: temple priests, the army, and the palace accounts', () => {
  const f = newVijGame({ seed: 2, cls: 'farmer', start: 'adult', gender: 'male' });
  vijAct(f, player(f), 'v_quit');
  assert.match(vijActions(f, player(f)).find((a) => a.id === 'v_temple')!.locked ?? '', /Brahmin families/);
  const b = newVijGame({ seed: 3, cls: 'brahmin', start: 'adult', gender: 'male' });
  assert.equal(VS(b).career?.track, 'temple');
  const w = newVijGame({ seed: 4, cls: 'brahmin', start: 'adult', gender: 'female' });
  const wa = vijActions(w, player(w));
  assert.match(wa.find((a) => a.id === 'v_army')!.locked ?? '', /did not march/);
  const m = newVijGame({ seed: 5, cls: 'farmer', start: 'adult', gender: 'male', faith: 'muslim' });
  vijAct(m, player(m), 'v_quit');
  assert.equal(vijActions(m, player(m)).find((a) => a.id === 'v_army')!.locked, undefined, 'Muslim soldiers served the Raya');
});

test('Raichur, 1520: buy a horse, ride with the Raya', () => {
  const s = newVijGame({ seed: 6, cls: 'merchant', start: 'adult', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  const p = player(s);
  vijAct(s, p, 'v_quit');
  vijAct(s, p, 'v_army');
  assert.equal(careerRank(VS(s))?.id, 'foot');
  p.cash = VAR(HORSE_PRICE + 50);
  vijAct(s, p, 'v_horse');
  assert.equal(careerRank(VS(s))?.id, 'horse');
  while (s.year < 1520) vijYear(s);
  assert.equal(warFor(s)?.id, 'raichur');
  assert.equal(vijAct(s, p, 'v_campaign'), 'YUDDHA');
  assert.ok(shiftView(s, p)?.card);
  assert.match(play(s), /Back from the war/);
  assert.equal(p.flags.raichur, 1);
});

test('the court of poets rewards a good verse', () => {
  let won = false;
  for (let seed = 10; seed < 30 && !won; seed++) {
    const s = newVijGame({ seed, cls: 'brahmin', start: 'adult', gender: 'male' });
    const p = player(s);
    p.stats.smarts = 85; VS(s).poetry = 70;
    assert.equal(vijAct(s, p, 'v_sabha'), 'SABHA');
    assert.ok(shiftView(s, p)?.card, 'the court opens on a real card');
    play(s);
    won = VS(s).sabha > 0;
  }
  assert.ok(won);
});

test('Talikota, 1565: the city falls and the family starts again at Penukonda', () => {
  const s = newVijGame({ seed: 7, cls: 'merchant', start: 'born', gender: 'female' });
  applyPreset(s, 'Immortal Life');
  const p = player(s);
  p.cash = VAR(1000);
  while (s.year < 1566) vijYear(s);
  for (const id of ['goa', 'raichur', 'paes', 'krishnadies', 'ramaraya', 'talikota']) assert.ok(VS(s).seen.includes(id), id);
  assert.ok(VS(s).fled);
  assert.equal(VS(s).quarter, 'Penukonda');
  assert.equal(p.flags.fledHampi, 1);
  assert.ok(vijView(s).fled);
  assert.equal(vijActions(s, p).find((a) => a.id === 'v_mahanavami'), undefined, 'no festival in the ruined city');
});

test('eighty years run cleanly in every family and faith, and an heir carries on', () => {
  for (const cls of ['farmer', 'artisan', 'merchant', 'brahmin', 'nayaka'] as const) {
    for (const faith of ['hindu', 'jain', 'muslim'] as const) {
      const g = newVijGame({ seed: 9, cls, faith, start: 'adult', gender: 'male' });
      vijAct(g, player(g), 'v_marry');
      for (let i = 0; i < 80 && player(g).alive; i++) {
        const me = player(g);
        const acts = vijActions(g, me).filter((a) => !a.locked && !a.id.startsWith('v_trade') && a.id !== 'v_continue' && a.id !== 'v_leavecareer' && a.id !== 'v_quit');
        for (const a of acts.slice(0, 5)) { const r = vijAct(g, me, a.id); if (r === 'YUDDHA' || r === 'SABHA') play(g); }
        vijYear(g);
        assert.ok(Number.isFinite(player(g).cash), `${cls} ${faith} money`);
      }
      const heirs = eligibleHeirs(g);
      if (!player(g).alive && heirs.length) { continueAs(g, heirs[0]!.id); assert.equal(g.era, 'vijayanagara'); assert.ok(player(g).alive); }
    }
  }
});
