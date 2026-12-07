// Fame in several dimensions, and the fans.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, advanceYear } from '../src/engine/sim.js';
import { player, price } from '../src/engine/core.js';
import { autoResolve } from '../src/engine/events.js';
import { startFame } from '../src/engine/fame.js';
import { celebOf, celebYear, celebActions, celebAct, totalFans, isFamous } from '../src/engine/celebrity.js';
import { checkInvariants } from './invariants.js';

function star(seed: number) {
  const s = newGame({ seed, startAge: 25, country: 'gb' });
  autoResolve(s);
  const p = player(s);
  if (p.home.kind === 'prison') p.home = { kind: 'rent', rent: 0, label: 'Flat' };
  startFame(s, p, 'musician');
  p.fameCareer!.fans = 2_000_000;
  p.ext.fame = 65;
  p.cash += price(s, p.country, 500000);
  return { s, p };
}

test('nobody is a celebrity until people know them', () => {
  const s = newGame({ seed: 1, startAge: 25, country: 'gb' });
  const p = player(s);
  p.ext.fame = 5; delete p.fameCareer;
  assert.equal(isFamous(p), false);
  assert.equal(celebOf(s, p), undefined);
  assert.equal(celebActions(s, p).length, 0);
});

test('fans split into superfans, loyal, casual — and haters grow with scandal', () => {
  const { s, p } = star(2);
  const c = celebOf(s, p)!;
  celebYear(s, p);
  const sum = c.fans.superfans + c.fans.loyal + c.fans.casual;
  assert.equal(sum, totalFans(p));
  assert.ok(c.fans.loyal > c.fans.superfans);
  const haters = c.fans.haters;
  c.notoriety = 80; c.image = -50;
  celebYear(s, p);
  assert.ok(c.fans.haters > haters, 'scandal brings haters');
});

test('apologies, interviews and charity move the public image', () => {
  const { s, p } = star(3);
  const c = celebOf(s, p)!;
  const before = c.image;
  celebAct(s, p, 'c_charity');
  assert.ok(c.image > before);
  c.scandalY = s.year;
  assert.ok(celebActions(s, p).some((a) => a.id === 'c_apologise'));
  celebAct(s, p, 'c_apologise');
  assert.equal(celebActions(s, p).find((a) => a.id === 'c_apologise')!.locked, 'Done this year.');
});

test('brands make offers to well-liked stars, and pay when you sign', () => {
  const { s, p } = star(4);
  const c = celebOf(s, p)!;
  c.image = 40;
  for (let i = 0; i < 6 && !c.offers.some((o) => o.y === s.year); i++) celebYear(s, p);
  const offer = c.offers.find((o) => o.y === s.year);
  assert.ok(offer, 'an offer came');
  const cash = p.cash;
  celebAct(s, p, `c_deal:${offer!.brand}`);
  assert.equal(p.cash, cash + offer!.fee);
  assert.equal(c.deals, 1);
});

test('a press tour breaks you into other countries; restraining orders deal with stalkers', () => {
  const { s, p } = star(5);
  const c = celebOf(s, p)!;
  celebAct(s, p, 'c_tour');
  assert.ok(Object.keys(c.abroad).length >= 3);
  c.stalker = { name: 'A. Fan', since: s.year, level: 1 };
  let tries = 0;
  while (c.stalker && tries++ < 10) { s.yearUse = {}; celebAct(s, p, 'c_order'); }
  assert.equal(c.stalker, undefined);
});

test('ten years in the public eye run cleanly', () => {
  const { s, p } = star(6);
  for (let i = 0; i < 10 && p.alive; i++) { autoResolve(s); advanceYear(s); autoResolve(s); for (const a of celebActions(s, p).filter((x) => !x.locked).slice(0, 3)) celebAct(s, p, a.id); }
  assert.deepEqual(checkInvariants(s), []);
  assert.ok(Number.isSafeInteger(p.cash));
});
