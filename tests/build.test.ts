// Floor plans and building work: layouts of existing homes, drawing rooms,
// planning permission, builders, conversions, demolition, and self-builds.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, advanceYear } from '../src/engine/sim.js';
import { player, price } from '../src/engine/core.js';
import { autoResolve } from '../src/engine/events.js';
import { homePlace } from '../src/engine/places.js';
import { spawn, itemsAt } from '../src/engine/items.js';
import { moveInto, rentOut } from '../src/engine/finance.js';
import { buildTargets, buildLock, checkDraft, planRoom, unplan, commitWorks, convertRoom, demolishRoom, buyPlot, uninhabitable, builtArea } from '../src/engine/build.js';
import { checkInvariants } from './invariants.js';

function owner(seed: number, defId = 'detached') {
  const s = newGame({ seed, startAge: 35, country: 'gb' });
  autoResolve(s, true);
  const p = player(s);
  if (p.home.kind === 'prison') p.home = { kind: 'rent', rent: 0, label: 'Flat' };
  p.cash += price(s, 'gb', 5_000_000);
  const id = 'a_' + defId;
  p.assets.push({ id, kind: 'home', defId, name: `Home, ${p.city}`, value: price(s, 'gb', 560_000), paid: 0, year: s.year, condition: 90, upkeep: 0 });
  p.home = { kind: 'owned', rent: 0, label: `Home, ${p.city}`, assetId: id };
  return { s, p, id };
}
const settle = (s: ReturnType<typeof newGame>) => { autoResolve(s); };
const year = (s: ReturnType<typeof newGame>) => { settle(s); advanceYear(s); settle(s); };
/** Commit until the council says yes (permission is a gamble), re-drawing what was refused. */
function commitUntilBuilt(s: ReturnType<typeof newGame>, p: ReturnType<typeof player>, id: string, drafts: Parameters<typeof planRoom>[3][]) {
  for (let i = 0; i < 12; i++) {
    const t = buildTargets(s, p).find((x) => x.asset.id === id)!;
    for (const d of drafts) if (!t.plan.rooms.some((r) => r.x === d.x && r.y === d.y && r.f === d.f)) planRoom(s, p, id, d);
    const r = commitWorks(s, p, id);
    if (/started work/.test(r)) return r;
  }
  assert.fail('the council never said yes');
}

test('an existing home is laid out on a floor plan without overlaps', () => {
  const { s, p } = owner(1);
  const t = buildTargets(s, p)[0]!;
  const rooms = t.plan.rooms;
  assert.ok(rooms.length >= 8);
  for (const a of rooms) {
    assert.ok(a.x >= t.plan.fx && a.y >= t.plan.fy && a.x + a.w <= t.plan.fx + t.plan.fw && a.y + a.h <= t.plan.fy + t.plan.fh, `${a.name} inside the footprint`);
    for (const b of rooms) if (a !== b && a.f === b.f) assert.ok(!(a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h), `${a.name} overlaps ${b.name}`);
    assert.ok(s.world.rooms[a.room!], 'each drawn room is a real room');
  }
  assert.ok(rooms.some((r) => r.f === 1 && r.kind === 'bedroom'), 'bedrooms upstairs');
  assert.ok(rooms.some((r) => r.f === 0 && r.kind === 'kitchen'), 'kitchen downstairs');
  assert.equal(builtArea(t.plan), t.plan.fw * t.plan.fh * 2);
});

test('the rules of drawing a room', () => {
  const { s, p } = owner(2);
  const t = buildTargets(s, p)[0]!;
  const { fx, fy, fh } = t.plan;
  assert.match(checkDraft(s, p, t, { kind: 'bedroom', f: 0, x: fx, y: fy, w: 3, h: 3 }).lock ?? '', /already there/);
  assert.match(checkDraft(s, p, t, { kind: 'bedroom', f: 0, x: 14, y: 14, w: 4, h: 4 }).lock ?? '', /outside the plot/);
  assert.match(checkDraft(s, p, t, { kind: 'bedroom', f: 0, x: fx, y: fy + fh, w: 2, h: 2 }).lock ?? '', /Too small/);
  assert.match(checkDraft(s, p, t, { kind: 'garage', f: 2, x: fx, y: fy, w: 4, h: 4 }).lock ?? '', /ground floor/);
  assert.match(checkDraft(s, p, t, { kind: 'bedroom', f: 1, x: fx, y: fy + fh, w: 3, h: 3 }).lock ?? '', /nothing underneath/);
  const ext = checkDraft(s, p, t, { kind: 'conservatory', f: 0, x: fx, y: fy + fh, w: 5, h: 3 });
  assert.equal(ext.lock, undefined); assert.equal(ext.struct, 'extension'); assert.ok(ext.permit); assert.ok(ext.cost > 0);
  const loft = checkDraft(s, p, t, { kind: 'bedroom', f: 2, x: fx, y: fy, w: 4, h: 4 });
  assert.equal(loft.struct, 'storey');
  assert.match(checkDraft(s, p, t, { kind: 'bedroom', f: 3, x: fx, y: fy, w: 4, h: 4 }).lock ?? '', /floor below first/);
  const inside = checkDraft(s, p, t, { kind: 'cinema', f: -1, x: fx, y: fy, w: 4, h: 4 });
  assert.equal(inside.struct, 'basement');
  assert.ok(inside.cost > checkDraft(s, p, t, { kind: 'cinema', f: 0, x: fx, y: fy + fh, w: 4, h: 4 }).cost * 0.9, 'digging is expensive');
  // a flat: inside only
  const flat = owner(3, 'flat2');
  const ft = buildTargets(flat.s, flat.p)[0]!;
  assert.ok(ft.plan.flat);
  assert.match(checkDraft(flat.s, flat.p, ft, { kind: 'bedroom', f: 1, x: 0, y: 0, w: 3, h: 3 }).lock ?? '', /not the building/);
  // a caravan: nothing
  const car = owner(4, 'caravan');
  assert.match(buildLock(car.s, car.p) ?? '', /caravan/);
});

test('builders finish by the end of the year; the house is worth more and the rooms are real', () => {
  const { s, p, id } = owner(5);
  const t = buildTargets(s, p)[0]!;
  const { fx, fy, fh } = t.plan;
  const v0 = t.asset.value;
  const rooms0 = t.place.rooms.length;
  const r = commitUntilBuilt(s, p, id, [{ kind: 'bedroom', f: 0, x: fx, y: fy + fh, w: 4, h: 4 }, { kind: 'gym', f: 2, x: fx, y: fy, w: 4, h: 4 }]);
  assert.match(r, /end of the year/);
  assert.ok(t.plan.rooms.some((x) => x.state === 'building'));
  const fit0 = p.ext.fitness;
  year(s);
  assert.ok(t.plan.rooms.filter((x) => x.kind === 'gym' || (x.kind === 'bedroom' && x.y === fy + fh)).every((x) => x.state === 'built'));
  assert.equal(t.place.rooms.length, rooms0 + 2);
  assert.ok(t.asset.value > v0, 'the extension added value');
  assert.equal(t.plan.floors, 3);
  const gym = t.plan.rooms.find((x) => x.kind === 'gym')!;
  assert.ok(s.world.rooms[gym.room!]);
  year(s);
  assert.ok(p.ext.fitness >= fit0, 'the home gym gets used');
  assert.ok((p.flags.extensionsBuilt ?? 0) >= 1);
  assert.deepEqual(checkInvariants(s), []);
});

test('converting keeps your things; demolishing moves them and finds what was hidden', () => {
  const { s, p, id } = owner(6);
  const t = buildTargets(s, p)[0]!;
  const garage = t.plan.rooms.find((r) => r.kind === 'garage')!;
  const room = s.world.rooms[garage.room!]!;
  const bench = room.containers.find((c) => c.kind === 'bench')!;
  spawn(s, 'drill', 1, p.id, 'c:' + bench.id, { q: 60, cond: 90, made: s.year, prov: 'test' });
  assert.match(convertRoom(s, p, id, garage.id, 'office'), /now a home office/);
  assert.equal(room.kind, 'office');
  assert.ok(itemsAt(s, 'r:' + room.id).some((i) => i.def === 'drill'), 'the drill came out of the workbench onto the floor');
  assert.ok(room.containers.some((c) => c.kind === 'desk'));
  // something hidden in a ground-floor room's walls (one with nothing above it)
  const hall = t.plan.rooms.find((r) => r.f === 0 && !t.plan.rooms.some((x) => x.f === 1 && x.x < r.x + r.w && r.x < x.x + x.w && x.y < r.y + r.h && r.y < x.y + x.h));
  const target = hall ?? t.plan.rooms.find((r) => r.kind === 'attic')!;
  spawn(s, 'old_coins', 1, p.id, 'h:' + target.room!, { q: 50, cond: 50, made: 1900, prov: 'hidden' });
  const upstairs = t.plan.rooms.find((r) => r.f === 0 && t.plan.rooms.some((x) => x.f === 1 && x.x < r.x + r.w && r.x < x.x + x.w && x.y < r.y + r.h && r.y < x.y + x.h))!;
  assert.match(demolishRoom(s, p, id, upstairs.id), /depends on it/);
  const out = demolishRoom(s, p, id, target.id);
  assert.match(out, /came down/);
  assert.match(out, /found/);
  assert.equal(s.world.rooms[target.room!], undefined);
  assert.deepEqual(checkInvariants(s), []);
});

test('taking a room off the plan takes what was planned on top of it', () => {
  const { s, p, id } = owner(7);
  const t = buildTargets(s, p)[0]!;
  const { fx, fy, fh } = t.plan;
  planRoom(s, p, id, { kind: 'living', f: 0, x: fx, y: fy + fh, w: 5, h: 3 });
  assert.match(planRoom(s, p, id, { kind: 'bedroom', f: 1, x: fx, y: fy + fh, w: 4, h: 3 }), /Added/);
  const base = t.plan.rooms.find((r) => r.state === 'planned' && r.f === 0)!;
  assert.match(unplan(s, p, id, base.id), /planned on it/);
  assert.equal(t.plan.rooms.filter((r) => r.state === 'planned').length, 0);
});

test('a self-build: buy a plot, design a house, wait for the builders, move in', () => {
  const s = newGame({ seed: 8, startAge: 35, country: 'gb' });
  autoResolve(s, true);
  const p = player(s);
  if (p.home.kind === 'prison') p.home = { kind: 'rent', rent: 0, label: 'Flat' };
  p.cash += price(s, 'gb', 5_000_000);
  assert.match(buyPlot(s, p, 'plot_m'), /plot of land/);
  const a = p.assets.find((x) => x.defId === 'plot_m')!;
  assert.match(uninhabitable(s, a) ?? '', /kitchen/);
  assert.match(moveInto(s, p, a.id), /no house/);
  assert.match(rentOut(s, p, a.id), /no house/);
  const t = buildTargets(s, p).find((x) => x.asset.id === a.id)!;
  assert.equal(t.plan.rooms.length, 0);
  commitUntilBuilt(s, p, a.id, [
    { kind: 'kitchen', f: 0, x: 2, y: 2, w: 4, h: 4 }, { kind: 'living', f: 0, x: 6, y: 2, w: 5, h: 4 },
    { kind: 'bathroom', f: 0, x: 2, y: 6, w: 2, h: 3 }, { kind: 'bedroom', f: 0, x: 4, y: 6, w: 4, h: 4 },
  ]);
  year(s);
  assert.equal(uninhabitable(s, a), undefined);
  assert.match(a.name, /Self-built house/);
  assert.match(moveInto(s, p, a.id), /built myself/);
  const home = homePlace(s, p);
  assert.equal(home.id, t.place.id, 'you move into the house you built, with its rooms');
  assert.ok(home.rooms.length >= 4);
  assert.equal(p.flags.selfBuilt, 1);
  assert.deepEqual(checkInvariants(s), []);
});

test('a home you own keeps its rooms while you live elsewhere', () => {
  const { s, p, id } = owner(9);
  const pl = homePlace(s, p);
  const t = buildTargets(s, p)[0]!;
  const rooms = t.place.rooms.length;
  p.home = { kind: 'rent', rent: 0, label: 'Studio Apartment' };
  homePlace(s, p);
  assert.match(moveInto(s, p, id), /moved into/);
  const back = homePlace(s, p);
  assert.equal(back.id, pl.id);
  assert.equal(back.rooms.length, rooms);
  assert.ok(back.plan);
});
