// Constantinople from AD 527: a year at a time — trades, estates and the sea trade,
// the Blues and the Greens, the races, the imperial service, the army and the Church,
// and the history of the age as it happened.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newByzGame, BS, byzActions, byzAct, byzYear, byzView, warFor, careerRank, yearLabel } from '../src/engine/byzantine/life.js';
import { shiftView, shiftChoose, finishShift } from '../src/engine/shifts.js';
import { player, ageOf, money } from '../src/engine/core.js';
import { applyPreset } from '../src/engine/cheats.js';
import { eligibleHeirs, continueAs } from '../src/engine/sim.js';
import { SOL, BYZ_WARS, BYZ_CHRONICLE, BYZ_START } from '../src/content/byzantine.js';
import { SHIFT_CARDS } from '../src/content/shifts.js';
import { ACHIEVEMENTS } from '../src/content/achievements.js';
import type { GameState } from '../src/engine/types.js';

const play = (s: GameState) => {
  const p = player(s);
  for (let i = 0; i < 8 && s.shift; i++) { const v = shiftView(s, p); if (!v || v.done || !v.card) break; shiftChoose(s, p, 0); }
  return s.shift ? finishShift(s, p) : '';
};

test('a life in Constantinople begins in AD 527, in solidi and folles, with a faction', () => {
  const s = newByzGame({ seed: 1, cls: 'artisan', start: 'youth', gender: 'male', faction: 'green' });
  const p = player(s);
  assert.equal(s.era, 'byzantine');
  assert.equal(s.year, BYZ_START);
  assert.equal(yearLabel(s.year), 'AD 527');
  assert.equal(ageOf(s, p), 16);
  assert.equal(BS(s).faction, 'green');
  assert.equal(BS(s).trade?.id, 'baker');
  assert.match(money(s, SOL(12) + 40), /12 sol 40 f/);
  assert.match(money(s, SOL(720)), /720 sol/);
  assert.match(money(s, SOL(72 * 200)), /200 lb of gold/);
  assert.ok(BS(s).news.some((n) => /Justinian/.test(n)), 'the news of 527');
});

test('every war has its battle card; the chronicle stays inside the period', () => {
  for (const w of BYZ_WARS) assert.ok(SHIFT_CARDS.some((c) => c.id === `bz_named.${w.card}`), w.id);
  assert.ok(SHIFT_CARDS.some((c) => c.id === 'bz_named.alt'));
  for (const c of BYZ_CHRONICLE) assert.ok(c.y >= 527 && c.y <= 640, c.id);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'bz_race').length >= 5);
  assert.ok(ACHIEVEMENTS.filter((a) => a.cat === 'Byzantine').length >= 8);
});

test('who may do what: women and office, the army, deaconesses at forty', () => {
  const s = newByzGame({ seed: 2, cls: 'official', start: 'adult', gender: 'female' });
  const p = player(s);
  const acts = byzActions(s, p);
  assert.match(acts.find((a) => a.id === 'b_civil')!.locked ?? '', /Women could not hold office/);
  assert.match(acts.find((a) => a.id === 'b_enlist')!.locked ?? '', /Women did not serve/);
  assert.match(acts.find((a) => a.id === 'b_ordain')!.locked ?? '', /forty/);
  assert.match(acts.find((a) => a.id === 'b_trade:advocate')!.locked ?? '', /Women could not plead/);
  assert.equal(acts.find((a) => a.id === 'b_trade:silk')!.locked, undefined, 'women ran silk workshops');
});

test('the Vandal War: enlist, march with Belisarius, come home paid', () => {
  const s = newByzGame({ seed: 3, cls: 'poor', start: 'adult', gender: 'male' });
  const p = player(s);
  applyPreset(s, 'Immortal Life');
  p.ext.fitness = 60;
  assert.equal(byzAct(s, p, 'b_enlist').length > 10, true);
  assert.equal(BS(s).career?.track, 'army');
  while (s.year < 533) byzYear(s);
  const w = warFor(s)!;
  assert.equal(w.id, 'vandal');
  const c0 = p.cash;
  assert.equal(byzAct(s, p, 'b_campaign'), 'TAGMA');
  assert.ok(s.shift?.cards.includes('bz_named.decimum'));
  assert.ok(shiftView(s, p)?.card, 'the campaign opens on a real card');
  const out = play(s);
  assert.match(out, /Back from the war/);
  assert.equal(p.flags.vandalWar, 1);
  assert.ok(p.cash > c0, 'paid a donative');
  assert.equal(BS(s).campaigns, 1);
});

test('the Hippodrome: join a faction, drive, and sometimes win', () => {
  let won = false;
  for (let seed = 10; seed < 40 && !won; seed++) {
    const s = newByzGame({ seed, cls: 'artisan', start: 'adult', gender: 'male', faction: 'blue' });
    const p = player(s);
    applyPreset(s, 'Immortal Life');
    p.ext.fitness = 90;
    assert.equal(byzAct(s, p, 'b_race'), 'CIRCUS');
    assert.ok(shiftView(s, p)?.card, 'the race opens on a real card');
    play(s);
    won = BS(s).wins > 0;
    if (won) assert.equal(p.flags.charioteer, 1);
  }
  assert.ok(won, 'someone wins a race');
});

test('the imperial service: buy a clerkship, climb with standing and fees', () => {
  const s = newByzGame({ seed: 5, cls: 'merchant', start: 'adult', gender: 'male' });
  const p = player(s);
  applyPreset(s, 'Immortal Life');
  p.stats.smarts = 80; BS(s).study = 4;
  byzAct(s, p, 'b_quit');
  p.cash = SOL(5000);
  byzAct(s, p, 'b_civil');
  assert.equal(careerRank(BS(s))?.id, 'clerk');
  BS(s).standing = 60;
  let rank = 0;
  for (let i = 0; i < 12 && rank < 2; i++) { byzAct(s, p, 'b_promote'); rank = BS(s).career!.rank; byzYear(s); p.cash = Math.max(p.cash, SOL(5000)); }
  assert.ok(rank >= 2, `rank ${rank}`);
  assert.match(byzView(s).career ?? '', /notary|Silentiary/i);
});

test('the history arrives in its year: Nika in 532, Hagia Sophia in 537, the plague in 542', () => {
  const s = newByzGame({ seed: 6, cls: 'artisan', start: 'youth', gender: 'female', faction: 'blue' });
  applyPreset(s, 'Immortal Life');
  while (s.year < 542) byzYear(s);
  const g = BS(s);
  for (const id of ['nika', 'hagia_begin', 'africa', 'darkness', 'hagia_done', 'plague']) assert.ok(g.seen.includes(id), id);
  assert.ok(byzView(s).plague);
  assert.equal(player(s).flags.dedication, 1);
});

test('an heir carries on the household; eighty years run cleanly in every rank', () => {
  for (const cls of ['poor', 'artisan', 'merchant', 'official', 'senator'] as const) {
    const s = newByzGame({ seed: 7, cls, start: 'adult', gender: 'male' });
    const p = player(s);
    byzAct(s, p, 'b_marry');
    for (let i = 0; i < 80 && player(s).alive; i++) {
      const me = player(s);
      const acts = byzActions(s, me).filter((a) => !a.locked && !a.id.startsWith('b_trade') && !a.id.startsWith('b_faction') && a.id !== 'b_continue' && a.id !== 'b_monk' && a.id !== 'b_leavecareer' && a.id !== 'b_quit');
      for (const a of acts.slice(0, 5)) { const r = byzAct(s, me, a.id); if (r === 'TAGMA' || r === 'CIRCUS') play(s); }
      byzYear(s);
      assert.ok(Number.isFinite(player(s).cash), `${cls} money`);
    }
    const heirs = eligibleHeirs(s);
    if (!player(s).alive && heirs.length) {
      continueAs(s, heirs[0]!.id);
      assert.equal(s.era, 'byzantine');
      assert.ok(player(s).alive);
      assert.equal(BS(s).career, undefined);
    }
  }
});
