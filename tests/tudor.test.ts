// Tudor London from 1530: pounds, shillings and pence, the Crown's changing faith
// and the burnings, apprenticeship and the freedom of the City, the playhouse and
// the voyage and the wars played as cards, the Fleet, the Civil War, the Fire.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newTdGame, TS, tdActions, tdAct, tdYear, crownFaith, careerRank, canVote } from '../src/engine/tudor/life.js';
import { shiftView, shiftChoose, finishShift } from '../src/engine/shifts.js';
import { player, ageOf, money } from '../src/engine/core.js';
import { applyPreset } from '../src/engine/cheats.js';
import { eligibleHeirs, continueAs } from '../src/engine/sim.js';
import { PND, TD_WARS, TD_CHRONICLE, TD_START, CITY, SOUTHWARK, FARM, GENEVA, NEWENGLAND, officialFaith, playhousesOpen } from '../src/content/tudor.js';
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
const lock = (s: GameState, id: string) => tdActions(s, player(s)).find((a) => a.id === id)?.locked ?? '';
const has = (s: GameState, id: string) => tdActions(s, player(s)).some((a) => a.id === id);
const turn = (s: GameState, to: number) => { while (s.year < to && player(s).alive) { tdYear(s); s.pending = []; } };

test('a Tudor life begins in London in 1530, counted in pounds, shillings and pence', () => {
  const s = newTdGame({ seed: 1, cls: 'craftsman', start: 'youth', gender: 'male' });
  assert.equal(s.era, 'tudor');
  assert.equal(s.year, TD_START);
  assert.equal(ageOf(s, player(s)), 16);
  assert.equal(TS(s).place, CITY);
  assert.equal(TS(s).trade?.id, 'cordwainer');
  assert.equal(money(s, PND(1)), '£1');
  assert.equal(money(s, 48), '1s');
  assert.equal(crownFaith(s), 'catholic');
  assert.equal(officialFaith(1550), 'protestant');
  assert.equal(officialFaith(1555), 'catholic');
  assert.equal(officialFaith(1600), 'protestant');
  const l = newTdGame({ seed: 2, cls: 'labourer', start: 'adult', gender: 'female' });
  assert.equal(TS(l).place, SOUTHWARK);
  assert.equal(TS(l).trade?.id, 'alewife');
  const y = newTdGame({ seed: 3, cls: 'yeoman', start: 'adult' });
  assert.equal(TS(y).place, FARM);
  const g = newTdGame({ seed: 4, cls: 'gentry', start: 'adult', gender: 'male' });
  assert.equal(TS(g).learned, true);
});

test('every war has its battle card; the chronicle stays in the period; the decks are real', () => {
  for (const w of TD_WARS) assert.ok(SHIFT_CARDS.some((c) => c.id === `td_named.${w.card}`), w.id);
  assert.ok(SHIFT_CARDS.some((c) => c.id === 'td_named.alt'));
  for (const c of TD_CHRONICLE) assert.ok(c.y >= 1530 && c.y <= 1720, c.id);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'td_playhouse').length >= 6);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'td_voyage').length >= 6);
  assert.equal(ACHIEVEMENTS.filter((a) => a.cat === 'Tudor').length, 10);
  assert.equal(playhousesOpen(1560), 'There are no playhouses yet.');
  assert.match(playhousesOpen(1650) ?? '', /Parliament/);
  assert.equal(playhousesOpen(1600), undefined);
});

test('the rules of the time: guilds, apprentices, women’s work, Latin and the vote', () => {
  const s = newTdGame({ seed: 5, cls: 'labourer', start: 'youth', gender: 'male' });
  tdAct(s, player(s), 't_quit');
  tdAct(s, player(s), 't_tocity');
  assert.equal(TS(s).place, CITY);
  assert.match(lock(s, 't_trade:baker'), /freedom of the City/);
  player(s).cash = PND(10);
  assert.equal(lock(s, 't_apprentice:baker'), '');
  tdAct(s, player(s), 't_apprentice:baker');
  assert.equal(TS(s).apprentice?.until, 1537);
  assert.match(lock(s, 't_marry'), /Apprentices/);
  applyPreset(s, 'Immortal Life');
  turn(s, 1537);
  assert.equal(TS(s).freeman, true);
  assert.equal(TS(s).trade?.id, 'baker');
  const w = newTdGame({ seed: 6, cls: 'craftsman', start: 'adult', gender: 'female' });
  tdAct(w, player(w), 't_quit');
  assert.match(lock(w, 't_trade:cordwainer'), /Men’s work/);
  assert.match(lock(w, 't_inns'), /Women/);
  w.year = 1600;
  assert.match(lock(w, 't_trade:actress'), /1660/);
  w.year = 1661;
  assert.equal(lock(w, 't_trade:actress'), '');
  const c = newTdGame({ seed: 7, cls: 'craftsman', start: 'adult', gender: 'male' });
  assert.match(lock(c, 't_orders'), /Latin/);
  c.year = 1559;
  assert.match(canVote(c, player(c)) ?? '', /liverymen/);
  const g = newTdGame({ seed: 8, cls: 'gentry', start: 'adult', gender: 'male' });
  g.year = 1559;
  assert.equal(canVote(g, player(g)), undefined);
});

test('the Crown’s faith: the burnings, Geneva, recusants and the Vicar of Bray', () => {
  const p = newTdGame({ seed: 9, cls: 'craftsman', faith: 'protestant', start: 'born', gender: 'male' });
  applyPreset(p, 'Immortal Life');
  turn(p, 1554);
  if (TS(p).faith === 'protestant') {
    player(p).cash = PND(50);
    assert.ok(has(p, 't_geneva'));
    tdAct(p, player(p), 't_geneva');
    assert.equal(TS(p).place, GENEVA);
    turn(p, 1559);
    assert.equal(TS(p).place, CITY);
    assert.equal(player(p).flags.ttExile, 1);
  }
  const v = newTdGame({ seed: 10, cls: 'gentry', start: 'adult', gender: 'male' });
  applyPreset(v, 'Immortal Life');
  v.year = 1540;
  tdAct(v, player(v), 't_orders');
  assert.equal(TS(v).career?.track, 'church');
  turn(v, 1548);
  assert.ok(has(v, 't_conform'));
  tdAct(v, player(v), 't_conform');
  turn(v, 1554);
  tdAct(v, player(v), 't_conform');
  assert.equal(TS(v).faith, 'catholic');
  turn(v, 1559);
  assert.equal(player(v).flags.ttBray, 1);
  assert.equal(TS(v).career?.track, 'church');
  const r = newTdGame({ seed: 11, cls: 'merchant', start: 'adult', gender: 'male' });
  r.year = 1582;
  player(r).birthYear = 1555;
  tdYear(r);
  assert.ok(r.ledger.some((x) => /recusancy/.test(x.d)));
});

test('the playhouse, the voyage and the Armada, played as cards', () => {
  const s = newTdGame({ seed: 12, cls: 'craftsman', start: 'adult', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  s.year = 1600; player(s).birthYear = 1575;
  tdAct(s, player(s), 't_quit');
  tdAct(s, player(s), 't_trade:player');
  assert.equal(tdAct(s, player(s), 't_perform'), 'PLAYHOUSE');
  play(s);
  assert.equal(TS(s).shows, 1);
  assert.equal(player(s).flags.ttGlobe, 1);
  const m = newTdGame({ seed: 13, cls: 'labourer', start: 'adult', gender: 'male' });
  applyPreset(m, 'Immortal Life');
  m.year = 1577; player(m).birthYear = 1550;
  tdAct(m, player(m), 't_quit');
  tdAct(m, player(m), 't_trade:mariner');
  assert.equal(tdAct(m, player(m), 't_voyage'), 'VOYAGE');
  play(m);
  assert.equal(TS(m).voyages, 1);
  assert.equal(player(m).flags.ttDrake, 1);
  const a = newTdGame({ seed: 14, cls: 'labourer', start: 'adult', gender: 'male' });
  applyPreset(a, 'Immortal Life');
  a.year = 1588; player(a).birthYear = 1565;
  tdAct(a, player(a), 't_navy');
  assert.equal(TS(a).career?.track, 'navy');
  assert.equal(tdAct(a, player(a), 't_campaign'), 'MUSTER');
  play(a);
  assert.equal(player(a).flags.ttArmada, 1);
  assert.equal(TS(a).campaigns, 1);
});

test('the Fleet, the Civil War, the King’s head, the Fire and New England', () => {
  const d = newTdGame({ seed: 15, cls: 'craftsman', start: 'adult', gender: 'male' });
  applyPreset(d, 'Immortal Life');
  player(d).cash = -PND(100);
  tdYear(d);
  assert.ok(TS(d).prison);
  assert.ok(has(d, 't_grate'));
  tdAct(d, player(d), 't_grate');
  assert.equal(player(d).flags.ttFleet, 1);
  tdYear(d);
  assert.equal(TS(d).prison, undefined);
  const c = newTdGame({ seed: 16, cls: 'craftsman', start: 'born', gender: 'male' });
  applyPreset(c, 'Immortal Life');
  c.year = 1642;
  player(c).birthYear = 1615;
  assert.ok(has(c, 't_side:parliament'));
  tdAct(c, player(c), 't_side:parliament');
  assert.equal(TS(c).career?.track, 'army');
  assert.equal(tdAct(c, player(c), 't_campaign'), 'MUSTER');
  play(c);
  turn(c, 1649);
  TS(c).place = CITY;
  assert.equal(isEligible(c, HIST_EVENTS.find((d) => d.id === 'td_regicide')!), true);
  turn(c, 1667);
  if (TS(c).place === CITY) assert.equal(player(c).flags.ttFire, 1);
  const n = newTdGame({ seed: 17, cls: 'yeoman', faith: 'protestant', start: 'adult', gender: 'male' });
  applyPreset(n, 'Immortal Life');
  n.year = 1630;
  player(n).birthYear = 1605;
  tdAct(n, player(n), 't_godly');
  assert.equal(TS(n).faith, 'puritan');
  player(n).cash = PND(100);
  tdAct(n, player(n), 't_newengland');
  assert.equal(TS(n).place, NEWENGLAND);
  assert.equal(player(n).flags.ttNewEngland, 1);
});

test('the City and the law: livery to Lord Mayor, the Inns to the bar', () => {
  const s = newTdGame({ seed: 18, cls: 'merchant', start: 'adult', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  assert.equal(TS(s).freeman, true);
  TS(s).standing = 30;
  tdAct(s, player(s), 't_livery');
  assert.equal(careerRank(TS(s))?.id, 'liveryman');
  TS(s).standing = 99; player(s).stats.smarts = 90;
  assert.match(lock(s, 't_promote'), /only since/);
  for (let i = 0; i < 80 && !player(s).flags.ttMayor; i++) { TS(s).career!.since = s.year - 10; tdAct(s, player(s), 't_promote'); s.yearUse = {}; }
  assert.equal(player(s).flags.ttMayor, 1);
  const l = newTdGame({ seed: 19, cls: 'gentry', start: 'adult', gender: 'male' });
  applyPreset(l, 'Immortal Life');
  tdAct(l, player(l), 't_inns');
  assert.equal(TS(l).career?.track, 'law');
  turn(l, 1535);
  assert.equal(careerRank(TS(l))?.id, 'barrister');
});

test('sixty years run cleanly for every family and faith, and an heir carries on', () => {
  for (const cls of ['labourer', 'craftsman', 'merchant', 'yeoman', 'gentry'] as const) {
    for (const faith of ['catholic', 'protestant'] as const) {
      for (const gender of ['male', 'female'] as const) {
        const g = newTdGame({ seed: 21, cls, faith, start: 'adult', gender });
        tdAct(g, player(g), 't_marry');
        for (let i = 0; i < 60 && player(g).alive; i++) {
          const me = player(g);
          const acts = tdActions(g, me).filter((a) => !a.locked && !a.id.startsWith('t_trade') && !a.id.startsWith('t_apprentice') && a.id !== 't_continue' && a.id !== 't_leavecareer' && a.id !== 't_quit' && a.id !== 't_newengland' && a.id !== 't_geneva');
          for (const a of acts.slice(0, 7)) { const r = tdAct(g, me, a.id); if (r === 'PLAYHOUSE' || r === 'VOYAGE' || r === 'MUSTER') play(g); }
          tdYear(g);
          g.pending = [];
          assert.ok(Number.isFinite(player(g).cash), `${cls} ${faith} money`);
        }
        const heirs = eligibleHeirs(g);
        if (!player(g).alive && heirs.length) { continueAs(g, heirs[0]!.id); assert.equal(g.era, 'tudor'); assert.ok(player(g).alive); }
      }
    }
  }
});
