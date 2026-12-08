// Heian-kyō from AD 990: rice in shō, to and koku; the court ranks and the Spring
// Appointments; poetry contests, kemari and the warriors' wars played as cards; the
// closed directions; the empresses' ladies; the tonsure.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newHnGame, HNS, hnActions, hnAct, hnYear, careerRank } from '../src/engine/heian/life.js';
import { shiftView, shiftChoose, finishShift } from '../src/engine/shifts.js';
import { player, ageOf, money } from '../src/engine/core.js';
import { applyPreset } from '../src/engine/cheats.js';
import { eligibleHeirs, continueAs } from '../src/engine/sim.js';
import { KK, HN_WARS, HN_CHRONICLE, HN_START, SAKYO, UKYO, PROVINCE, ESTATE } from '../src/content/heian.js';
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
const lock = (s: GameState, id: string) => hnActions(s, player(s)).find((a) => a.id === id)?.locked ?? '';
const at = (s: GameState, y: number, age = 25) => { s.year = y; player(s).birthYear = y - age; };
const ev = (id: string) => HIST_EVENTS.find((d) => d.id === id)!;

test('a Heian life begins in AD 990, counted in rice', () => {
  const s = newHnGame({ seed: 1, cls: 'zuryo', start: 'youth', gender: 'female' });
  assert.equal(s.era, 'heian');
  assert.equal(s.year, HN_START);
  assert.equal(ageOf(s, player(s)), 16);
  assert.equal(HNS(s).place, SAKYO);
  assert.equal(HNS(s).trade?.id, 'nyobo');
  assert.equal(money(s, 6), '6 shō');
  assert.equal(money(s, 35), '3.5 to');
  assert.equal(money(s, KK(12)), '12 koku');
  const k = newHnGame({ seed: 2, cls: 'kuge', start: 'adult', gender: 'male' });
  assert.equal(careerRank(HNS(k))?.id, 'fifth');
  const b = newHnGame({ seed: 3, cls: 'bushi', start: 'adult', gender: 'male' });
  assert.equal(HNS(b).place, PROVINCE);
  assert.ok(HNS(s).taboo && HNS(s).taboo !== HNS(s).place);
});

test('every war has its battle card; the chronicle stays in the period; the decks are real', () => {
  for (const w of HN_WARS) assert.ok(SHIFT_CARDS.some((c) => c.id === `hn_named.${w.card}`), w.id);
  assert.ok(SHIFT_CARDS.some((c) => c.id === 'hn_named.alt'));
  for (const c of HN_CHRONICLE) assert.ok(c.y >= 990 && c.y <= 1100, c.id);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'hn_utaawase').length >= 6);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'hn_kemari').length >= 6);
  assert.equal(ACHIEVEMENTS.filter((a) => a.cat === 'Heian').length, 10);
});

test('the rules: rank is birth, office is for men, the directions are closed', () => {
  const z = newHnGame({ seed: 4, cls: 'zuryo', start: 'adult', gender: 'male' });
  hnAct(z, player(z), 'hn_court');
  HNS(z).career!.rank = 3; HNS(z).career!.since = 900; HNS(z).standing = 99; player(z).stats.smarts = 90;
  assert.match(lock(z, 'hn_promote'), /middle rank/);
  const w = newHnGame({ seed: 5, cls: 'kuge', start: 'adult', gender: 'female' });
  assert.match(lock(w, 'hn_court'), /Women do not hold office/);
  const f = newHnGame({ seed: 6, cls: 'farmer', start: 'adult', gender: 'male' });
  assert.match(lock(f, 'hn_court'), /families of rank/);
  const t = newHnGame({ seed: 7, cls: 'artisan', start: 'adult', gender: 'male' });
  const closed = HNS(t).taboo!;
  const id = closed === SAKYO ? 'hn_tosakyo' : closed === UKYO ? 'hn_toukyo' : closed === ESTATE ? 'hn_toestate' : 'hn_toprovince';
  assert.match(lock(t, id), /direction is closed/);
});

test('poetry contests and kemari, played as cards', () => {
  const s = newHnGame({ seed: 8, cls: 'kuge', start: 'adult', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  player(s).stats.smarts = 95; player(s).ext.fitness = 95;
  for (let i = 0; i < 20 && !player(s).flags.hnPoet; i++) { assert.equal(hnAct(s, player(s), 'hn_poetry'), 'UTAAWASE'); play(s); s.yearUse = {}; }
  assert.equal(player(s).flags.hnPoet, 1);
  for (let i = 0; i < 20 && !player(s).flags.hnKemari; i++) { assert.equal(hnAct(s, player(s), 'hn_kemari'), 'KEMARI'); play(s); s.yearUse = {}; }
  assert.equal(player(s).flags.hnKemari, 1);
});

test('the court ranks, the Spring Appointments and the tonsure', () => {
  const s = newHnGame({ seed: 9, cls: 'kuge', start: 'adult', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  HNS(s).standing = 99; player(s).stats.smarts = 90;
  for (let i = 0; i < 60 && !player(s).flags.hnMinister; i++) { HNS(s).career!.since = s.year - 10; hnAct(s, player(s), 'hn_promote'); s.yearUse = {}; }
  assert.equal(player(s).flags.hnKugyo, 1);
  assert.equal(player(s).flags.hnMinister, 1);
  for (let i = 0; i < 40 && !player(s).flags.hnZuryo; i++) { hnAct(s, player(s), 'hn_governor'); s.yearUse = {}; }
  assert.equal(player(s).flags.hnZuryo, 1);
  const cash = player(s).cash;
  hnYear(s); s.pending = [];
  assert.ok(player(s).cash > cash);
  at(s, s.year, 45);
  hnAct(s, player(s), 'hn_tonsure');
  assert.equal(HNS(s).tonsure, true);
  assert.equal(HNS(s).career, undefined);
  assert.equal(player(s).flags.hnTonsure, 1);
});

test('the warriors: from retainer to Pacification General, and Kuriyagawa', () => {
  const k = newHnGame({ seed: 10, cls: 'bushi', start: 'adult', gender: 'male' });
  applyPreset(k, 'Immortal Life');
  hnAct(k, player(k), 'hn_warrior');
  assert.equal(careerRank(HNS(k))?.id, 'mounted');
  at(k, 1062);
  assert.match(lock(k, 'hn_leavecareer'), /war/);
  assert.equal(hnAct(k, player(k), 'hn_campaign'), 'YUMIYA');
  play(k);
  assert.equal(player(k).flags.hnKuriyagawa, 1);
  HNS(k).career!.rank = 2; HNS(k).standing = 99; player(k).stats.smarts = 90;
  for (let i = 0; i < 60 && !player(k).flags.hnChinjufu; i++) { HNS(k).career!.since = k.year - 10; hnAct(k, player(k), 'hn_promote'); k.yearUse = {}; }
  assert.equal(player(k).flags.hnChinjufu, 1);
});

test('the life events: the snow on Kōro Peak, the tale', () => {
  const s = newHnGame({ seed: 11, cls: 'zuryo', start: 'adult', gender: 'female' });
  at(s, 994, 22);
  assert.equal(isEligible(s, ev('hn_koro')), true);
  at(s, 1010, 38);
  assert.equal(isEligible(s, ev('hn_genji')), true);
  const f = newHnGame({ seed: 12, cls: 'farmer', start: 'adult', gender: 'female' });
  at(f, 1010, 38);
  assert.equal(isEligible(f, ev('hn_genji')), false);
});

test('sixty years run cleanly for every family, and an heir carries on', () => {
  for (const cls of ['kuge', 'zuryo', 'bushi', 'artisan', 'farmer'] as const) {
    for (const gender of ['male', 'female'] as const) {
      const g = newHnGame({ seed: 21, cls, start: 'adult', gender });
      hnAct(g, player(g), 'hn_marry');
      for (let i = 0; i < 60 && player(g).alive; i++) {
        const me = player(g);
        const acts = hnActions(g, me).filter((a) => !a.locked && !a.id.startsWith('hn_trade') && !['hn_continue', 'hn_leavecareer', 'hn_quit', 'hn_tonsure'].includes(a.id) && !a.id.startsWith('hn_to'));
        for (const a of acts.slice(0, 8)) { const r = hnAct(g, me, a.id); if (r === 'UTAAWASE' || r === 'KEMARI' || r === 'YUMIYA') play(g); }
        hnYear(g);
        g.pending = [];
        assert.ok(Number.isFinite(player(g).cash), `${cls} money`);
      }
      const heirs = eligibleHeirs(g);
      if (!player(g).alive && heirs.length) { continueAs(g, heirs[0]!.id); assert.equal(g.era, 'heian'); assert.ok(player(g).alive); }
    }
  }
});
