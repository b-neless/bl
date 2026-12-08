// Qing Canton from 1840: taels, the examinations and the river and the wars played
// as cards, bought degrees and offices, the queue and bound feet, the Taipings,
// the revolution, Gold Mountain, and the banner stipends.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newQgGame, QS, qgActions, qgAct, qgYear, careerRank } from '../src/engine/qing/life.js';
import { shiftView, shiftChoose, finishShift } from '../src/engine/shifts.js';
import { player, ageOf, money, fullName } from '../src/engine/core.js';
import { applyPreset } from '../src/engine/cheats.js';
import { eligibleHeirs, continueAs } from '../src/engine/sim.js';
import { TAEL, QG_WARS, QG_CHRONICLE, QG_START, provincialYear } from '../src/content/qing.js';
import { SHIFT_CARDS } from '../src/content/shifts.js';
import { ACHIEVEMENTS } from '../src/content/achievements.js';
import type { GameState } from '../src/engine/types.js';

const play = (s: GameState) => {
  const p = player(s);
  for (let i = 0; i < 8 && s.shift; i++) { const v = shiftView(s, p); if (!v || v.done || !v.card) break; shiftChoose(s, p, 0); }
  return s.shift ? finishShift(s, p) : '';
};
const lock = (s: GameState, id: string) => qgActions(s, player(s)).find((a) => a.id === id)?.locked ?? '';
const turn = (s: GameState, to: number) => { while (s.year < to && player(s).alive) { qgYear(s); s.pending = []; } };

test('a Qing life begins in Canton in 1840, counted in taels, family name first', () => {
  const s = newQgGame({ seed: 1, cls: 'artisan', start: 'youth', gender: 'male' });
  assert.equal(s.era, 'qing');
  assert.equal(s.year, QG_START);
  assert.equal(ageOf(s, player(s)), 16);
  assert.equal(QS(s).trade?.id, 'weaver');
  assert.equal(QS(s).queue, true);
  assert.equal(money(s, TAEL(1200)), '1,200 taels');
  assert.equal(money(s, 350), '3.5 taels');
  assert.equal(money(s, 100), '1 tael');
  assert.equal(fullName(player(s)), `${player(s).last} ${player(s).first}`);
  assert.ok(QS(s).news.some((n) => /Commissioner Lin/.test(n)));
  const g = newQgGame({ seed: 2, cls: 'gentry', start: 'adult', gender: 'female' });
  assert.equal(QS(g).bound, true, 'a gentry girl of a Cantonese family');
  const m = newQgGame({ seed: 3, people: 'manchu', start: 'adult', gender: 'male' });
  assert.equal(QS(m).stipend, 24);
  assert.equal(careerRank(QS(m))?.id, 'brave');
});

test('every war has its battle card; the chronicle stays in the period; the decks are real', () => {
  for (const w of QG_WARS) assert.ok(SHIFT_CARDS.some((c) => c.id === `qg_named.${w.card}`), w.id);
  for (const id of ['sanyuanli', 'tianjing', 'huanghuagang', 'alt']) assert.ok(SHIFT_CARDS.some((c) => c.id === `qg_named.${id}`), id);
  for (const c of QG_CHRONICLE) assert.ok(c.y >= 1840 && c.y <= 1950, c.id);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'qg_exam').length >= 6);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'qg_river').length >= 6);
  assert.ok(ACHIEVEMENTS.filter((a) => a.cat === 'Qing').length >= 10);
});

test('the rules of the time: the examinations, the queue, bound feet and the banners', () => {
  const b = newQgGame({ seed: 4, cls: 'boat', start: 'adult', gender: 'male' });
  assert.match(lock(b, 'q_exam'), /Tanka/);
  assert.match(lock(b, 'q_queue'), /rebellion/);
  const w = newQgGame({ seed: 5, cls: 'merchant', start: 'adult', gender: 'female' });
  assert.match(lock(w, 'q_exam'), /Women/);
  assert.match(lock(w, 'q_unbind'), /1890s/);
  qgAct(w, player(w), 'q_quit');
  assert.match(lock(w, 'q_trade:farmer'), /bound feet/);
  w.year = 1896;
  qgAct(w, player(w), 'q_unbind');
  assert.equal(QS(w).bound, undefined);
  const m = newQgGame({ seed: 6, people: 'manchu', start: 'adult', gender: 'male' });
  applyPreset(m, 'Immortal Life');
  turn(m, 1913);
  assert.equal(QS(m).stipend, undefined, 'the stipends end with the dynasty');
  const e = newQgGame({ seed: 7, cls: 'gentry', start: 'adult', gender: 'male' });
  e.year = 1906;
  assert.match(lock(e, 'q_exam'), /abolished/);
});

test('the examinations, played as cards: a degree, and an office bought', () => {
  let juren = false;
  for (let seed = 10; seed < 60 && !juren; seed++) {
    const s = newQgGame({ seed, cls: 'gentry', start: 'adult', gender: 'male' });
    applyPreset(s, 'Immortal Life');
    const p = player(s);
    p.stats.smarts = 95;
    for (let i = 0; i < 15 && QS(s).degree !== 'juren'; i++) {
      if (provincialYear(s.year)) { qgAct(s, p, 'q_exam'); play(s); }
      qgYear(s); s.pending = [];
    }
    juren = QS(s).degree === 'juren';
  }
  assert.ok(juren, 'someone passes the provincial examination');
  const o = newQgGame({ seed: 8, cls: 'merchant', start: 'adult', gender: 'male' });
  const q = player(o);
  q.cash = TAEL(10000);
  qgAct(o, q, 'q_buydegree');
  assert.equal(QS(o).degree, 'jiansheng');
  o.year = 1860;
  assert.equal(lock(o, 'q_buyoffice'), '');
  qgAct(o, q, 'q_buyoffice');
  assert.equal(careerRank(QS(o))?.id, 'magistrate');
});

test('the river and the wars, played as cards; the Taipings; the revolution; Gold Mountain', () => {
  const r = newQgGame({ seed: 9, cls: 'boat', start: 'adult', gender: 'female' });
  assert.equal(qgAct(r, player(r), 'q_river'), 'CHUAN');
  play(r);
  const v = newQgGame({ seed: 11, cls: 'peasant', start: 'youth', gender: 'male' });
  applyPreset(v, 'Immortal Life');
  turn(v, 1841);
  assert.equal(qgAct(v, player(v), 'q_militia'), 'BING');
  play(v);
  assert.equal(player(v).flags.qgSanyuanli, 1);
  turn(v, 1852);
  qgAct(v, player(v), 'q_taiping');
  assert.equal(QS(v).taiping, true);
  assert.equal(QS(v).queue, false);
  assert.equal(qgAct(v, player(v), 'q_campaign'), 'BING');
  play(v);
  turn(v, 1865);
  assert.equal(QS(v).taiping, undefined);
  assert.equal(QS(v).place, 'the Nanyang');
  const x = newQgGame({ seed: 12, cls: 'artisan', start: 'born', gender: 'male' });
  applyPreset(x, 'Immortal Life');
  turn(x, 1857);
  player(x).cash = TAEL(500);
  if (QS(x).career) delete QS(x).career;
  qgAct(x, player(x), 'q_goldmountain');
  assert.equal(QS(x).place, 'Gold Mountain');
});

test('sixty years run cleanly for every family and people, and an heir carries on', () => {
  for (const cls of ['boat', 'peasant', 'artisan', 'merchant', 'gentry'] as const) {
    for (const people of ['punti', 'hakka', 'manchu'] as const) {
      const g = newQgGame({ seed: 13, cls, people, start: 'adult', gender: 'male' });
      qgAct(g, player(g), 'q_marry');
      for (let i = 0; i < 60 && player(g).alive; i++) {
        const me = player(g);
        const acts = qgActions(g, me).filter((a) => !a.locked && !a.id.startsWith('q_trade') && a.id !== 'q_continue' && a.id !== 'q_leavecareer' && a.id !== 'q_quit' && a.id !== 'q_sellland' && a.id !== 'q_opium');
        for (const a of acts.slice(0, 7)) { const r = qgAct(g, me, a.id); if (r === 'KAOSHI' || r === 'CHUAN' || r === 'BING') play(g); }
        qgYear(g);
        g.pending = [];
        assert.ok(Number.isFinite(player(g).cash), `${cls} ${people} money`);
      }
      const heirs = eligibleHeirs(g);
      if (!player(g).alive && heirs.length) { continueAs(g, heirs[0]!.id); assert.equal(g.era, 'qing'); assert.ok(player(g).alive); }
    }
  }
});
