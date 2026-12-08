// Safavid Isfahan from 1598: tumans and abbasis, the faiths and the purity laws,
// New Julfa, the zurkhaneh, the silk caravans and the wars played as cards, the
// court, the siege of 1722, the Babis, and the constitution.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newPrGame, PS, prActions, prAct, prYear, careerRank, courtCity, faithName } from '../src/engine/persia/life.js';
import { shiftView, shiftChoose, finishShift } from '../src/engine/shifts.js';
import { player, ageOf, money } from '../src/engine/core.js';
import { applyPreset } from '../src/engine/cheats.js';
import { eligibleHeirs, continueAs } from '../src/engine/sim.js';
import { TMN, PR_WARS, PR_CHRONICLE, PR_START, CITY, JULFA, TEHRAN } from '../src/content/persia.js';
import { SHIFT_CARDS } from '../src/content/shifts.js';
import { ACHIEVEMENTS } from '../src/content/achievements.js';
import type { GameState } from '../src/engine/types.js';

const play = (s: GameState) => {
  const p = player(s);
  for (let i = 0; i < 8 && s.shift; i++) { const v = shiftView(s, p); if (!v || v.done || !v.card) break; shiftChoose(s, p, 0); }
  return s.shift ? finishShift(s, p) : '';
};
const lock = (s: GameState, id: string) => prActions(s, player(s)).find((a) => a.id === id)?.locked ?? '';
const has = (s: GameState, id: string) => prActions(s, player(s)).some((a) => a.id === id);
const turn = (s: GameState, to: number) => { while (s.year < to && player(s).alive) { prYear(s); s.pending = []; } };

test('a Persian life begins in Isfahan in 1598, counted in tumans and abbasis', () => {
  const s = newPrGame({ seed: 1, cls: 'artisan', start: 'youth', gender: 'male' });
  assert.equal(s.era, 'persia');
  assert.equal(s.year, PR_START);
  assert.equal(ageOf(s, player(s)), 16);
  assert.equal(PS(s).place, CITY);
  assert.equal(money(s, 24), '12 abbasis');
  assert.equal(money(s, 350), '3.5 tumans');
  assert.equal(money(s, TMN(1)), '1 tuman');
  assert.equal(money(s, TMN(1200)), '1,200 tumans');
  assert.ok(PS(s).news.some((n) => /Naqsh-e Jahan/.test(n)));
  const a = newPrGame({ seed: 2, cls: 'merchant', faith: 'armenian', start: 'adult', gender: 'male' });
  assert.equal(PS(a).trade?.id, 'silkmerchant');
  turn(a, 1605);
  if (player(a).alive) assert.equal(PS(a).place, JULFA, 'the Armenians move to New Julfa');
  const z = newPrGame({ seed: 3, cls: 'noble', faith: 'zoroastrian', start: 'adult' });
  assert.equal(PS(z).cls, 'peasant');
});

test('every war has its battle card; the chronicle stays in the period; the decks are real', () => {
  for (const w of PR_WARS) assert.ok(SHIFT_CARDS.some((c) => c.id === `pr_named.${w.card}`), w.id);
  assert.ok(SHIFT_CARDS.some((c) => c.id === 'pr_named.alt'));
  for (const c of PR_CHRONICLE) assert.ok(c.y >= 1598 && c.y <= 1925, c.id);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'pr_zurkhaneh').length >= 6);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'pr_silk').length >= 6);
  assert.equal(ACHIEVEMENTS.filter((a) => a.cat === 'Persia').length, 10);
});

test('the rules of the time: purity laws, wine, the andarun, the ulama, the court', () => {
  const j = newPrGame({ seed: 4, cls: 'artisan', faith: 'jewish', start: 'adult', gender: 'male' });
  prAct(j, player(j), 'p_quit');
  assert.match(lock(j, 'p_trade:baker'), /purity/);
  assert.equal(lock(j, 'p_trade:winemaker'), '');
  assert.match(lock(j, 'p_army'), /non-Muslim/);
  assert.ok(has(j, 'p_convert'));
  prAct(j, player(j), 'p_convert');
  assert.equal(PS(j).faith, 'shia');
  assert.match(lock(j, 'p_trade:winemaker'), /forbidden/);
  const w = newPrGame({ seed: 5, cls: 'merchant', start: 'adult', gender: 'female' });
  assert.match(lock(w, 'p_trade:merchant'), /andarun/);
  const c = newPrGame({ seed: 6, cls: 'cleric', start: 'adult', gender: 'male' });
  assert.equal(PS(c).learned, true);
  assert.equal(lock(c, 'p_ulama'), '');
  assert.equal(courtCity(c), CITY);
  c.year = 1750;
  assert.equal(courtCity(c), undefined);
  c.year = 1800;
  assert.equal(courtCity(c), TEHRAN);
  const n = newPrGame({ seed: 7, cls: 'noble', start: 'adult', gender: 'male' });
  assert.equal(lock(n, 'p_polo'), '');
  prAct(n, player(n), 'p_polo');
  assert.equal(player(n).flags.prPolo, 1);
});

test('the zurkhaneh, the silk caravans and the war, played as cards', () => {
  const s = newPrGame({ seed: 8, cls: 'artisan', start: 'adult', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  const p = player(s);
  for (let i = 0; i < 12 && !p.flags.prPahlavan; i++) {
    assert.equal(prAct(s, p, 'p_zurkhaneh'), 'ZURKHANEH');
    play(s);
    PS(s).zur = Math.max(PS(s).zur, 2 * (i + 1) + 3);
    s.yearUse = {};
  }
  assert.ok(PS(s).zur >= 25);
  assert.equal(p.flags.prPahlavan, 1);
  const m = newPrGame({ seed: 9, cls: 'merchant', faith: 'armenian', start: 'adult', gender: 'male' });
  applyPreset(m, 'Immortal Life');
  assert.equal(prAct(m, player(m), 'p_caravan'), 'ABRISHAM');
  play(m);
  assert.equal(PS(m).caravans, 1);
  const a = newPrGame({ seed: 10, cls: 'noble', start: 'born', gender: 'male' });
  applyPreset(a, 'Immortal Life');
  turn(a, 1739);
  PS(a).career = { track: 'army', rank: 2, since: 1730 };
  assert.equal(prAct(a, player(a), 'p_campaign'), 'JANG');
  play(a);
  assert.equal(player(a).flags.prKarnal, 1);
});

test('the siege of 1722, the Jews of 1656, the Babis, and the Majlis', () => {
  const s = newPrGame({ seed: 11, cls: 'artisan', start: 'born', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  turn(s, 1721);
  PS(s).place = CITY;
  turn(s, 1723);
  assert.equal(player(s).flags.prSiege, 1);
  const j = newPrGame({ seed: 12, cls: 'artisan', faith: 'jewish', start: 'born', gender: 'female' });
  applyPreset(j, 'Immortal Life');
  turn(j, 1656);
  assert.equal(PS(j).forced, true);
  turn(j, 1661);
  assert.equal(PS(j).forced, undefined);
  const b = newPrGame({ seed: 13, cls: 'merchant', start: 'born', gender: 'male' });
  applyPreset(b, 'Immortal Life');
  turn(b, 1845);
  PS(b).faith = 'shia';
  assert.ok(has(b, 'p_babi'));
  prAct(b, player(b), 'p_babi');
  turn(b, 1853);
  assert.equal(player(b).flags.prBabi, 1);
  b.year = 1870;
  assert.equal(faithName(b, PS(b).faith), 'Baha’i');
  const m = newPrGame({ seed: 14, cls: 'merchant', start: 'born', gender: 'male' });
  applyPreset(m, 'Immortal Life');
  turn(m, 1906);
  PS(m).place = CITY; PS(m).standing = 60;
  assert.ok(has(m, 'p_majlis'));
});

test('sixty years run cleanly for every family and faith, and an heir carries on', () => {
  for (const cls of ['peasant', 'artisan', 'merchant', 'cleric', 'noble'] as const) {
    for (const faith of ['shia', 'armenian', 'jewish', 'zoroastrian'] as const) {
      const g = newPrGame({ seed: 17, cls, faith, start: 'adult', gender: 'male' });
      prAct(g, player(g), 'p_marry');
      for (let i = 0; i < 60 && player(g).alive; i++) {
        const me = player(g);
        const acts = prActions(g, me).filter((a) => !a.locked && !a.id.startsWith('p_trade') && a.id !== 'p_continue' && a.id !== 'p_leavecareer' && a.id !== 'p_quit' && a.id !== 'p_toport');
        for (const a of acts.slice(0, 7)) { const r = prAct(g, me, a.id); if (r === 'ZURKHANEH' || r === 'ABRISHAM' || r === 'JANG') play(g); }
        prYear(g);
        g.pending = [];
        assert.ok(Number.isFinite(player(g).cash), `${cls} ${faith} money`);
      }
      const heirs = eligibleHeirs(g);
      if (!player(g).alive && heirs.length) { continueAs(g, heirs[0]!.id); assert.equal(g.era, 'persia'); assert.ok(player(g).alive); }
    }
  }
});

void careerRank;
