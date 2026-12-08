// Florence from 1490: lire and soldi, the guilds, dowries and convents, the
// bottega, the bank and the wars played as cards, the parties, exile and the rope,
// the Signoria and the chancery, the ghetto, Galileo, and Italy.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newFlGame, FS, flActions, flAct, flYear, careerRank, rankTitle, canVote, placeName } from '../src/engine/florence/life.js';
import { shiftView, shiftChoose, finishShift } from '../src/engine/shifts.js';
import { player, ageOf, money } from '../src/engine/core.js';
import { applyPreset } from '../src/engine/cheats.js';
import { eligibleHeirs, continueAs } from '../src/engine/sim.js';
import { LIR, FL_WARS, FL_CHRONICLE, FL_START, CITY, EXILE } from '../src/content/florence.js';
import { SHIFT_CARDS } from '../src/content/shifts.js';
import { ACHIEVEMENTS } from '../src/content/achievements.js';
import type { GameState } from '../src/engine/types.js';

const play = (s: GameState) => {
  const p = player(s);
  for (let i = 0; i < 8 && s.shift; i++) { const v = shiftView(s, p); if (!v || v.done || !v.card) break; shiftChoose(s, p, 0); }
  return s.shift ? finishShift(s, p) : '';
};
const lock = (s: GameState, id: string) => flActions(s, player(s)).find((a) => a.id === id)?.locked ?? '';
const has = (s: GameState, id: string) => flActions(s, player(s)).some((a) => a.id === id);
const turn = (s: GameState, to: number) => { while (s.year < to && player(s).alive) { flYear(s); s.pending = []; } };

test('a Florentine life begins in 1490, counted in lire and soldi', () => {
  const s = newFlGame({ seed: 1, cls: 'artisan', start: 'youth', gender: 'male' });
  assert.equal(s.era, 'florence');
  assert.equal(s.year, FL_START);
  assert.equal(ageOf(s, player(s)), 16);
  assert.equal(FS(s).place, CITY);
  assert.equal(money(s, 75), '15 soldi');
  assert.equal(money(s, 5), '1 soldo');
  assert.equal(money(s, 350), '3.5 lire');
  assert.equal(money(s, LIR(1)), '1 lira');
  assert.equal(money(s, LIR(1200)), '1,200 lire');
  assert.ok(FS(s).news.some((n) => /Savonarola/.test(n)));
  const v = newFlGame({ seed: 2, cls: 'peasant', start: 'adult' });
  assert.equal(FS(v).place, 'a farm in the Mugello');
  assert.equal(FS(v).trade?.id, 'mezzadro');
  const j = newFlGame({ seed: 3, cls: 'patrician', faith: 'jewish', start: 'adult', gender: 'male' });
  assert.equal(FS(j).cls, 'merchant');
  assert.equal(FS(j).trade?.id, 'pawnbroker');
});

test('every war has its battle card; the chronicle stays in the period; the decks are real', () => {
  for (const w of FL_WARS) assert.ok(SHIFT_CARDS.some((c) => c.id === `fl_named.${w.card}`), w.id);
  assert.ok(SHIFT_CARDS.some((c) => c.id === 'fl_named.alt'));
  for (const c of FL_CHRONICLE) assert.ok(c.y >= 1490 && c.y <= 1871, c.id);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'fl_bottega').length >= 6);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'fl_banco').length >= 6);
  assert.equal(ACHIEVEMENTS.filter((a) => a.cat === 'Florence').length, 11);
});

test('the rules of the time: guilds, women, Jews, the councils and the vote', () => {
  const w = newFlGame({ seed: 4, cls: 'merchant', start: 'adult', gender: 'female' });
  assert.match(lock(w, 'f_office'), /Women/);
  assert.match(lock(w, 'f_church'), /veil/);
  assert.ok(has(w, 'f_convent'));
  assert.match(flActions(w, player(w)).find((a) => a.id === 'f_marry')?.hint ?? '', /dowry/);
  const c = newFlGame({ seed: 5, cls: 'ciompi', start: 'adult', gender: 'male' });
  c.year = 1500; player(c).birthYear = 1470;
  assert.match(lock(c, 'f_office'), /guildsmen/);
  const j = newFlGame({ seed: 6, cls: 'artisan', faith: 'jewish', start: 'adult', gender: 'male' });
  flAct(j, player(j), 'f_quit');
  assert.match(lock(j, 'f_trade:shoemaker'), /guilds/);
  assert.equal(lock(j, 'f_trade:rigattiere'), '');
  j.year = 1580;
  assert.equal(placeName(j, FS(j)), 'Florence (the Ghetto)');
  j.year = 1865; player(j).birthYear = 1830;
  assert.equal(placeName(j, FS(j)), 'Florence');
  assert.notEqual(lock(j, 'f_trade:shoemaker'), 'Jews could not join the guilds.');
  const v = newFlGame({ seed: 7, cls: 'merchant', start: 'adult', gender: 'male' });
  v.year = 1860; player(v).birthYear = 1830;
  assert.equal(canVote(v, player(v)), undefined);
  v.year = 1861;
  FS(v).cls = 'ciompi';
  assert.match(canVote(v, player(v)) ?? '', /read/);
});

test('the bottega, the bank and the war, played as cards', () => {
  const s = newFlGame({ seed: 8, cls: 'artisan', start: 'adult', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  const p = player(s);
  p.stats.smarts = 70;
  flAct(s, p, 'f_quit');
  flAct(s, p, 'f_trade:painter');
  assert.equal(flAct(s, p, 'f_shift'), 'BOTTEGA');
  assert.ok(shiftView(s, p)?.card);
  play(s);
  assert.equal(FS(s).shifts, 1);
  FS(s).trade!.skill = 79;
  flAct(s, p, 'f_work');
  assert.equal(p.flags.flMaster, 1);
  const b = newFlGame({ seed: 9, cls: 'merchant', start: 'adult', gender: 'male' });
  applyPreset(b, 'Immortal Life');
  assert.equal(flAct(b, player(b), 'f_deal'), 'BANCO');
  play(b);
  assert.equal(FS(b).deals, 1);
  flAct(b, player(b), 'f_quit');
  flAct(b, player(b), 'f_army');
  turn(b, 1495);
  if (FS(b).career?.track !== 'army') FS(b).career = { track: 'army', rank: 0, since: 1495 };
  assert.equal(flAct(b, player(b), 'f_campaign'), 'GUERRA');
  play(b);
  assert.equal(FS(b).campaigns, 1);
});

test('the parties: the fall of the Medici, the friar, the rope and exile, and the book', () => {
  let tortured = false;
  for (let seed = 10; seed < 40 && !tortured; seed++) {
    const s = newFlGame({ seed, cls: 'merchant', start: 'born', gender: 'male' });
    applyPreset(s, 'Immortal Life');
    turn(s, 1511);
    const p = player(s);
    FS(s).learned = true; delete FS(s).faction; delete FS(s).exile; FS(s).place = CITY;
    FS(s).career = { track: 'chancery', rank: 2, since: 1498 };
    turn(s, 1512);
    assert.ok(FS(s).career?.track !== 'chancery', 'the chancery men lose their posts');
    if (p.flags.flStrappado) {
      tortured = true;
      assert.equal(FS(s).place, EXILE);
      assert.ok(has(s, 'f_write'));
      flAct(s, p, 'f_write');
      assert.equal(p.flags.flPrince, 1);
    }
  }
  assert.ok(tortured, 'somebody was given the rope in 1512');
  const s = newFlGame({ seed: 41, cls: 'patrician', start: 'born', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  turn(s, 1511);
  delete FS(s).exile; FS(s).place = CITY; FS(s).faction = 'palleschi';
  FS(s).career = { track: 'office', rank: 0, since: 1510 };
  turn(s, 1512);
  assert.equal(careerRank(FS(s))?.id, 'prior', 'the Medici remember their friends');
  turn(s, 1531);
  delete FS(s).exile; FS(s).place = CITY; FS(s).career = { track: 'office', rank: 1, since: 1531 };
  turn(s, 1532);
  assert.equal(rankTitle(s, careerRank(FS(s))!), 'Senator of the Forty-Eight');
});

test('the siege, the convent and Galileo', () => {
  const s = newFlGame({ seed: 42, cls: 'patrician', start: 'born', gender: 'female' });
  applyPreset(s, 'Immortal Life');
  turn(s, 1528);
  delete FS(s).exile; FS(s).place = CITY; delete FS(s).faction;
  turn(s, 1530);
  assert.equal(player(s).flags.flSiege, 1);
  const n = newFlGame({ seed: 43, cls: 'merchant', start: 'youth', gender: 'female' });
  assert.ok(has(n, 'f_convent'));
  flAct(n, player(n), 'f_convent');
  assert.equal(careerRank(FS(n))?.id, 'novice');
  turn(n, 1492);
  assert.equal(careerRank(FS(n))?.id, 'nun');
  assert.match(lock(n, 'f_marry'), /vows/);
  const g = newFlGame({ seed: 44, cls: 'patrician', start: 'born', gender: 'male' });
  applyPreset(g, 'Immortal Life');
  turn(g, 1612);
  delete FS(g).exile; FS(g).place = CITY; FS(g).learned = true;
  flAct(g, player(g), 'f_telescope');
  assert.equal(player(g).flags.flGalileo, 1);
});

test('sixty years run cleanly for every family and faith, and an heir carries on', () => {
  for (const cls of ['peasant', 'ciompi', 'artisan', 'merchant', 'patrician'] as const) {
    for (const faith of ['catholic', 'jewish'] as const) {
      const g = newFlGame({ seed: 15, cls, faith, start: 'adult', gender: 'male' });
      flAct(g, player(g), 'f_marry');
      for (let i = 0; i < 60 && player(g).alive; i++) {
        const me = player(g);
        const acts = flActions(g, me).filter((a) => !a.locked && !a.id.startsWith('f_trade') && a.id !== 'f_continue' && a.id !== 'f_leavecareer' && a.id !== 'f_quit' && a.id !== 'f_tolivorno');
        for (const a of acts.slice(0, 7)) { const r = flAct(g, me, a.id); if (r === 'BOTTEGA' || r === 'BANCO' || r === 'GUERRA') play(g); }
        flYear(g);
        g.pending = [];
        assert.ok(Number.isFinite(player(g).cash), `${cls} ${faith} money`);
      }
      const heirs = eligibleHeirs(g);
      if (!player(g).alive && heirs.length) { continueAs(g, heirs[0]!.id); assert.equal(g.era, 'florence'); assert.ok(player(g).alive); }
    }
  }
});
