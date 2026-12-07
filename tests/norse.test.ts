// Viking Life: Scandinavia from AD 860, a year at a time.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newNorseGame, NS, norseActions, norseAct, norseYear, raidFor, patronymic, norseView } from '../src/engine/norse/life.js';
import { shiftView, shiftChoose, finishShift } from '../src/engine/shifts.js';
import { player, ageOf, money, person } from '../src/engine/core.js';
import { applyPreset } from '../src/engine/cheats.js';
import { eligibleHeirs, continueAs } from '../src/engine/sim.js';
import { NORSE_RAIDS, NORSE_CHRONICLE } from '../src/content/norse.js';
import { SHIFT_CARDS } from '../src/content/shifts.js';
import type { GameState } from '../src/engine/types.js';

const play = (s: GameState, pick: (n: number) => number) => {
  const p = player(s);
  for (let i = 0; i < 8 && s.shift; i++) { const v = shiftView(s, p); if (!v || v.done || !v.card) break; shiftChoose(s, p, pick(v.choices.length)); }
  return s.shift ? finishShift(s, p) : '';
};

test('a Viking life begins in 860 with a farm, a family named for its father, and silver', () => {
  const s = newNorseGame({ seed: 1, cls: 'bondi', start: 'youth', gender: 'female' });
  const p = player(s);
  assert.equal(s.era, 'viking');
  assert.equal(s.year, 860);
  assert.equal(ageOf(s, p), 16);
  const father = person(s, p.parents.find((id) => person(s, id)?.gender === 'male'));
  assert.equal(p.last, patronymic(father, 'female'));
  assert.match(p.last, /dóttir$/);
  assert.ok(NS(s).farm > 0 && NS(s).cattle > 0);
  assert.match(money(s, 450), /2.3 marks of silver/);
  assert.match(money(s, 150), /150 g silver/);
});

test('every raid has its decisive card; the chronicle is in range', () => {
  for (const r of NORSE_RAIDS) assert.ok(SHIFT_CARDS.some((c) => c.id === `vik_named.${r.card}`), r.id);
  for (const id of ['vinland', 'kleidion', 'sicily', 'isles', 'wends', 'monastery']) assert.ok(SHIFT_CARDS.some((c) => c.id === `vik_named.${id}`), id);
  for (const c of NORSE_CHRONICLE) assert.ok(c.y >= 860 && c.y <= 1070, c.id);
});

test('the farm feeds the household; a hard winter without silver means hunger', () => {
  const s = newNorseGame({ seed: 2, cls: 'bondi', start: 'adult', gender: 'male' });
  const p = player(s);
  const n = NS(s);
  norseAct(s, p, 'n_farm');
  norseYear(s);
  assert.equal(s.year, 861);
  assert.ok(n.stores >= 0);
  assert.ok(n.news[0]!.includes('harvest'));
  n.farm = 0; n.cattle = 0; n.sheep = 0; n.stores = 0; p.cash = 0;
  const h0 = p.stats.health;
  norseYear(s);
  if (p.alive) assert.ok(p.stats.health < h0 + 5, 'hunger hurts');
});

test('going a-viking: a raid in the right place for the year, plunder and honour', () => {
  const s = newNorseGame({ seed: 3, cls: 'bondi', start: 'adult', gender: 'male' });
  const p = player(s);
  applyPreset(s, 'Immortal Life');
  s.year = 867;
  assert.equal(raidFor(s)?.id, 'ireland');
  s.year = 870;
  const r = raidFor(s)!;
  assert.ok(['ireland', 'greatarmy'].includes(r.id));
  const cash = p.cash;
  assert.equal(norseAct(s, p, 'n_raid'), 'RAID');
  assert.equal(s.shift?.kind, 'raid');
  assert.ok(s.shift!.cards.includes(`vik_named.${r.card}`));
  play(s, (k) => k - 1);
  assert.equal(s.shift, undefined);
  assert.equal(NS(s).raids, 1);
  assert.ok(p.cash >= cash);
  assert.equal(norseActions(s, p).find((a) => a.id === 'n_raid')!.locked, 'Done this year.');
});

test('a trading voyage turns goods into silver; a ship of your own makes you a captain', () => {
  const s = newNorseGame({ seed: 4, cls: 'jarl', start: 'adult', gender: 'male' });
  const p = player(s);
  applyPreset(s, 'Immortal Life');
  const n = NS(s);
  assert.ok(n.ship, 'a chieftain’s family has a ship');
  const before = p.cash;
  assert.equal(norseAct(s, p, 'n_trade:hedeby'), 'RAID');
  assert.ok(p.cash < before, 'goods bought');
  play(s, () => 0);
  assert.equal(n.voyages, 1);
  norseYear(s);
  assert.equal(norseAct(s, p, 'n_raid'), 'RAID');
  assert.equal(s.shift!.camp!.captain, true);
  play(s, (k) => k - 1);
});

test('feuds: wergild, the Thing, revenge — and Iceland leaves them behind', () => {
  const s = newNorseGame({ seed: 5, cls: 'bondi', start: 'adult', gender: 'male' });
  const p = player(s);
  applyPreset(s, 'Immortal Life');
  const n = NS(s);
  const foe = Object.values(s.people).find((x) => x.alive && x.id !== p.id && p.rels[x.id]?.kind === 'friend')!;
  n.feuds.push({ with: foe.id, family: `${foe.first}’s kin`, since: s.year, heat: 2, theirDead: 1, ourDead: 0 });
  const ids = norseActions(s, p).map((a) => a.id);
  for (const k of ['n_wergild', 'n_thing', 'n_revenge']) assert.ok(ids.includes(`${k}:${foe.id}`), k);
  p.cash = 100000;
  norseAct(s, p, `n_wergild:${foe.id}`);
  assert.equal(n.feuds.length, 0);
  n.feuds.push({ with: foe.id, family: 'them', since: s.year, heat: 1, theirDead: 0, ourDead: 0 });
  s.year = 880;
  norseAct(s, p, 'n_iceland');
  assert.equal(n.region, 'Iceland');
  assert.equal(n.feuds.length, 0);
  assert.equal(p.city, 'Iceland');
});

test('the Varangian Guard: years away, gold saved, home rich', () => {
  const s = newNorseGame({ seed: 6, cls: 'bondi', start: 'adult', gender: 'male' });
  const p = player(s);
  applyPreset(s, 'Immortal Life');
  s.year = 990; p.birthYear = 965;
  norseAct(s, p, 'n_varangian');
  assert.ok(NS(s).varangian);
  assert.deepEqual(norseActions(s, p).map((a) => a.id), ['n_guard', 'n_home']);
  norseYear(s); norseYear(s);
  const v = NS(s).varangian!;
  assert.ok(v.years >= 2 && v.gold > 0);
  const cash = p.cash;
  norseAct(s, p, 'n_home');
  assert.equal(NS(s).varangian, undefined);
  assert.ok(p.cash > cash);
});

test('the old gods and the new; skaldic verse; marriage', () => {
  const s = newNorseGame({ seed: 7, cls: 'bondi', start: 'adult', gender: 'male' });
  const p = player(s);
  p.stats.smarts = 80;
  norseAct(s, p, 'n_blot');
  norseAct(s, p, 'n_poem');
  norseAct(s, p, 'n_marry');
  assert.ok(p.spouseId);
  assert.match(person(s, p.spouseId)!.last, /dóttir$/);
  s.year = 1000;
  norseAct(s, p, 'n_baptise');
  assert.equal(NS(s).faith, 'christian');
  assert.ok(!norseActions(s, p).some((a) => a.id === 'n_blot'));
});

test('a family line runs for decades; heirs carry it on', () => {
  const s = newNorseGame({ seed: 8, cls: 'smith', start: 'adult', gender: 'male' });
  const p = player(s);
  norseAct(s, p, 'n_marry');
  let g = 0;
  while (p.alive && g++ < 80) {
    for (const a of norseActions(s, p)) if (!a.locked && ['n_farm', 'n_work', 'n_blot'].includes(a.id)) norseAct(s, p, a.id);
    if (s.year % 3 === 0) { const r = norseActions(s, p).find((a) => a.id === 'n_raid' && !a.locked); if (r) { norseAct(s, p, r.id); play(s, (k) => k - 1); } }
    if (p.alive) norseYear(s);
  }
  assert.ok(!p.alive);
  const heirs = eligibleHeirs(s);
  if (heirs.length) {
    assert.match(continueAs(s, heirs[0]!.id), /Now playing/);
    for (let i = 0; i < 5 && player(s).alive; i++) norseYear(s);
  }
  assert.ok(Number.isSafeInteger(player(s).cash));
  assert.ok(norseView(s).king.length > 0);
});

test('immortal Norse see Hafrsfjord, Iceland, Greenland and Stamford Bridge', () => {
  const s = newNorseGame({ seed: 9, cls: 'bondi', start: 'adult', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  while (s.year < 1067) norseYear(s);
  for (const id of ['hafrsfjord', 'iceland', 'greenland', 'varangian', 'olaf', 'stamford']) assert.ok(NS(s).seen.includes(id), id);
  assert.ok(player(s).alive);
  assert.ok(Number.isSafeInteger(player(s).cash));
});
