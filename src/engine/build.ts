// Floor plans and building work. Every home you own has a real plan — a grid
// of one-metre cells per floor — laid out from its rooms the first time you
// look. Draw new rooms, convert or knock down old ones, dig a basement, add a
// storey, extend into the garden, or buy an empty plot and design a house
// from nothing. Structural work needs planning permission and builders, and
// is finished by the end of the year (usually over budget).
import type { GameState, Person, Asset } from './types.js';
import type { Place, FloorPlan, PlanRoom } from './itypes.js';
import { R, newId, log, pay, price, money, stat, ext, counter, ageOf, use, useCount } from './core.js';
import { homePlace, addRoom, homeKindOf } from './places.js';
import { itemsAt, move, spawn } from './items.js';
import { itemDef } from '../content/items.js';
import { itemAllowed } from './tech.js';
import { ROOM_KINDS, roomKind, PLOTS, PLOT_SALES, LAYOUT_WEIGHT, type RoomKindDef } from '../content/rooms.js';

export const PERMIT_USD = 600;
export const permitFee = (s: GameState, p: Person) => price(s, p.country, PERMIT_USD);
const area = (r: { w: number; h: number }) => r.w * r.h;
const isPlot = (a: Asset) => a.defId.startsWith('plot_');

// ------------------------------------------------------------ which places you can build on
export interface BuildTarget { asset: Asset; place: Place; plan: FloorPlan; living: boolean }

/** The homes and plots you can work on: the owned home you live in, and any building plots. */
export function buildTargets(s: GameState, p: Person): BuildTarget[] {
  if (s.era !== 'modern') return [];
  const out: BuildTarget[] = [];
  for (const a of p.assets) {
    if (a.kind !== 'home') continue;
    const living = p.home.kind === 'owned' && p.home.assetId === a.id;
    if (!living && !isPlot(a)) continue;
    const place = living ? homePlace(s, p) : plotPlace(s, p, a);
    const plan = planOf(s, p, a, place);
    if (plan) out.push({ asset: a, place, plan, living });
  }
  return out;
}
export function buildLock(s: GameState, p: Person): string | undefined {
  if (s.era !== 'modern') return 'Building work in this era is a different story.';
  if (p.home.kind === 'prison') return 'You are in prison.';
  if (ageOf(s, p) < 18) return 'You need to be an adult to commission building work.';
  if (!buildTargets(s, p).length) return p.home.kind === 'owned' ? (plotOf(p) ?? 'There is nothing to build on here.') : 'You can only build on a home you own and live in — or on a plot of land you buy.';
  return undefined;
}
function plotOf(p: Person): string | undefined {
  const a = p.assets.find((x) => x.id === p.home.assetId);
  return a ? PLOTS[a.defId]?.none : undefined;
}
function plotPlace(s: GameState, p: Person, a: Asset): Place {
  const key = `owned|${a.id}|${a.name}`;
  const found = Object.values(s.world.places).find((x) => x.key === key);
  if (found) return found;
  const pl: Place = { id: newId(s, 'pl'), kind: 'home', name: a.name, era: 'modern', ownerId: p.id, country: p.country, city: p.city, rooms: [], created: s.year, key };
  s.world.places[pl.id] = pl;
  return pl;
}

// ------------------------------------------------------------ laying out an existing home
function slice(x: number, y: number, w: number, h: number, items: { id: string; wt: number }[], out: Map<string, { x: number; y: number; w: number; h: number }>): void {
  if (!items.length) return;
  if (items.length === 1 || (w < 2 && h < 2)) { out.set(items[0]!.id, { x, y, w, h }); for (const it of items.slice(1)) out.set(it.id, { x, y, w: 0, h: 0 }); return; }
  const total = items.reduce((t, i) => t + i.wt, 0);
  let acc = 0; let cut = 1; let best = Infinity;
  for (let i = 1; i < items.length; i++) { acc += items[i - 1]!.wt; const d = Math.abs(acc - total / 2); if (d < best) { best = d; cut = i; } }
  const a = items.slice(0, cut); const b = items.slice(cut);
  const share = a.reduce((t, i) => t + i.wt, 0) / total;
  if (w >= h) { const wa = Math.max(1, Math.min(w - 1, Math.round(w * share))); slice(x, y, wa, h, a, out); slice(x + wa, y, w - wa, h, b, out); }
  else { const ha = Math.max(1, Math.min(h - 1, Math.round(h * share))); slice(x, y, w, ha, a, out); slice(x, y + ha, w, h - ha, b, out); }
}
const UPPER = new Set(['bedroom', 'bathroom', 'nursery', 'dressing', 'attic']);
function floorFor(kind: string, def: { floors: number; basement?: boolean; flat?: boolean }, i: number): number {
  if (def.flat || def.floors <= 1) return 0;
  if (kind === 'cellar') return def.basement ? -1 : 0;
  if (kind === 'attic') return def.floors - 1;
  if (UPPER.has(kind)) return def.floors >= 3 ? 1 + (i % (def.floors - 1)) : 1;
  return 0;
}
/** The home's floor plan, laid out from its rooms the first time anyone looks. */
export function planOf(s: GameState, p: Person, a: Asset, place: Place): FloorPlan | undefined {
  if (place.plan) return place.plan;
  const defId = isPlot(a) ? a.defId : (PLOTS[a.defId] ? a.defId : homeKindOf(s, p));
  const d = PLOTS[defId];
  if (!d || d.none || !d.w) return undefined;
  const fx = d.flat ? 0 : Math.floor((d.w - d.fw) / 2);
  const fy = d.flat ? 0 : Math.min(2, d.h - d.fh);
  const plan: FloorPlan = { plot: defId, w: d.w, h: d.h, fx, fy, fw: d.fw, fh: d.fh, floors: d.floors, max: d.max, basement: false, ...(d.flat ? { flat: true } : {}), ...(d.listed ? { listed: true } : {}), rooms: [], asset: a.id };
  // lay out the rooms the home already has
  // upper floors of a house get a landing at the top of the stairs
  if (!d.flat && d.floors >= 2 && place.rooms.length) for (let f = 1; f < d.floors; f++) addRoom(s, place, f === 1 ? 'Landing' : `Landing (floor ${f + 1})`, 'hall', []);
  const rooms = place.rooms.map((id) => s.world.rooms[id]).filter((r): r is NonNullable<typeof r> => !!r && r.kind !== 'garden');
  const byFloor = new Map<number, typeof rooms>();
  let bi = 0;
  let li = 1;
  for (const r of rooms) { const f = r.kind === 'hall' && /^Landing/.test(r.name) ? li++ : floorFor(r.kind, d, r.kind === 'bedroom' ? bi++ : 0); byFloor.set(f, [...(byFloor.get(f) ?? []), r]); }
  for (const [f, rs] of byFloor) {
    const rects = new Map<string, { x: number; y: number; w: number; h: number }>();
    slice(fx, fy, d.fw, d.fh, rs.map((r) => ({ id: r.id, wt: LAYOUT_WEIGHT[r.kind] ?? 1 })), rects);
    for (const r of rs) { const q = rects.get(r.id)!; if (q.w && q.h) plan.rooms.push({ id: newId(s, 'pr'), room: r.id, kind: r.kind, name: r.name, x: q.x, y: q.y, w: q.w, h: q.h, f, state: 'built' }); }
    if (f === -1) plan.basement = true;
  }
  place.plan = plan;
  return plan;
}
export function builtArea(plan: FloorPlan): number { return plan.rooms.filter((r) => r.state === 'built').reduce((t, r) => t + area(r), 0); }
/** What a square metre of this home is worth, for working out what building adds. */
export function valuePerM2(s: GameState, p: Person, t: { asset: Asset; plan: FloorPlan }): number {
  const ref = price(s, p.country, 2600);
  if (isPlot(t.asset)) return ref;
  const a = builtArea(t.plan);
  return a >= 20 ? Math.max(Math.round(ref * 0.5), Math.round(t.asset.value / a)) : ref;
}

// ------------------------------------------------------------ checking a design
export interface Draft { kind: string; f: number; x: number; y: number; w: number; h: number }
export interface DraftCheck { lock?: string; cost: number; permit: boolean; struct?: PlanRoom['struct']; area: number }
const cellsOverlap = (a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
function covered(plan: FloorPlan, f: number, r: Draft): boolean {
  const below = plan.rooms.filter((x) => x.f === f);
  for (let x = r.x; x < r.x + r.w; x++) for (let y = r.y; y < r.y + r.h; y++) if (!below.some((b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h)) return false;
  return true;
}
const insideFootprint = (plan: FloorPlan, r: Draft) => r.x >= plan.fx && r.y >= plan.fy && r.x + r.w <= plan.fx + plan.fw && r.y + r.h <= plan.fy + plan.fh;
export function floorsInUse(plan: FloorPlan): number { return Math.max(plan.floors, ...plan.rooms.filter((r) => r.f >= 0).map((r) => r.f + 1)); }

export function checkDraft(s: GameState, p: Person, t: BuildTarget, d: Draft): DraftCheck {
  const k = ROOM_KINDS.find((x) => x.id === d.kind && !x.legacy);
  const a = Math.max(0, d.w) * Math.max(0, d.h);
  const res = (lock: string): DraftCheck => ({ lock, cost: 0, permit: false, area: a });
  if (!k) return res('Choose what kind of room to build.');
  const { plan } = t;
  if (d.w < 1 || d.h < 1 || d.x < 0 || d.y < 0 || d.x + d.w > plan.w || d.y + d.h > plan.h) return res('That’s outside the plot.');
  if (a < k.min) return res(`Too small for a ${k.name.toLowerCase()} (at least ${k.min} m²).`);
  if (a > k.max) return res(`Too big for a ${k.name.toLowerCase()} (at most ${k.max} m²).`);
  if (Math.min(d.w, d.h) < 2 && k.id !== 'hall') return res('Rooms need to be at least two metres wide.');
  const top = floorsInUse(plan);
  if (plan.flat && (d.f !== 0 || !insideFootprint(plan, d))) return res('You own the flat, not the building: you can only change things inside it.');
  if (d.f < -1) return res('One basement is enough.');
  if (d.f > top) return res('Build the floor below first.');
  if (d.f === top && top >= plan.max) return res(plan.max <= 1 ? 'You can’t build upwards here.' : `${plan.max} floors is as high as the planners will allow here.`);
  if (plan.rooms.some((r) => r.f === d.f && cellsOverlap(r, d))) return res('Something is already there.');
  if (k.floor === 'ground' && d.f !== 0) return res(`A ${k.name.toLowerCase()} has to be on the ground floor.`);
  if (k.floor === 'basement' && d.f !== -1) return res(`A ${k.name.toLowerCase()} has to be in the basement.`);
  if (k.floor === 'groundOrBasement' && d.f > 0) return res(`A ${k.name.toLowerCase()} has to be on the ground floor or in the basement.`);
  if (k.floor === 'top' && d.f !== Math.max(0, top - 1) && d.f !== top) return res('Loft storage goes on the top floor.');
  if (d.f >= 1 && !covered(plan, d.f - 1, d)) return res('There’s nothing underneath to hold it up.');
  if (d.f === -1 && !covered(plan, 0, d)) return res('A basement has to be dug under the house.');
  // what it costs, and whether the council has a say
  let usd = a * k.cost * (d.f === -1 ? 1.2 : 1);
  let struct: PlanRoom['struct'];
  if (plan.fw === 0) { struct = d.f === 0 ? 'newbuild' : 'storey'; usd += a * (d.f === 0 ? 700 : 450); }
  else if (d.f === 0 && !insideFootprint(plan, d)) { struct = 'extension'; usd += a * 700; }
  else if (d.f >= plan.floors && d.f >= 1) { struct = 'storey'; usd += a * 450; }
  else if (d.f === -1 && !plan.basement) { struct = 'basement'; usd += a * 2600; }
  const permit = !!struct || !!plan.listed;
  return { cost: price(s, p.country, Math.round(usd)), permit, ...(struct ? { struct } : {}), area: a };
}

// ------------------------------------------------------------ changing the plan
function target(s: GameState, p: Person, assetId: string): BuildTarget | string {
  const lock = s.era !== 'modern' ? 'Not in this era.' : undefined;
  if (lock) return lock;
  const t = buildTargets(s, p).find((x) => x.asset.id === assetId);
  return t ?? 'You can’t build there.';
}
function roomName(t: BuildTarget, k: RoomKindDef): string {
  const same = t.plan.rooms.filter((r) => r.kind === k.id).length;
  return same ? `${k.name} ${same + 1}` : k.name;
}
export function planRoom(s: GameState, p: Person, assetId: string, d: Draft): string {
  const t = target(s, p, assetId);
  if (typeof t === 'string') return t;
  const c = checkDraft(s, p, t, d);
  if (c.lock) return c.lock;
  const k = roomKind(d.kind);
  t.plan.rooms.push({ id: newId(s, 'pr'), kind: k.id, name: roomName(t, k), x: d.x, y: d.y, w: d.w, h: d.h, f: d.f, state: 'planned', cost: c.cost, ...(c.permit ? { permit: true } : {}), ...(c.struct ? { struct: c.struct } : {}) });
  return `Added a ${c.area} m² ${k.name.toLowerCase()} to the plan (${money(s, c.cost)}).`;
}
export function unplan(s: GameState, p: Person, assetId: string, planId: string): string {
  const t = target(s, p, assetId);
  if (typeof t === 'string') return t;
  const r = t.plan.rooms.find((x) => x.id === planId && x.state === 'planned');
  if (!r) return 'Not in the plan.';
  // anything planned on top of it goes too
  const drop = new Set([r.id]);
  for (let changed = true; changed;) { changed = false; for (const x of t.plan.rooms) if (x.state === 'planned' && !drop.has(x.id) && [...drop].some((id) => { const y = t.plan.rooms.find((z) => z.id === id)!; return (x.f === y.f + 1 || (y.f === 0 && x.f === -1)) && cellsOverlap(x, y); })) { drop.add(x.id); changed = true; } }
  t.plan.rooms = t.plan.rooms.filter((x) => !drop.has(x.id));
  return drop.size > 1 ? `Took ${r.name.toLowerCase()} and what was planned on it off the plan.` : `Took the ${r.name.toLowerCase()} off the plan.`;
}
export function plannedCost(s: GameState, p: Person, t: BuildTarget): { works: number; permit: number; total: number; needsPermit: boolean } {
  const pl = t.plan.rooms.filter((r) => r.state === 'planned');
  const works = pl.reduce((a, r) => a + (r.cost ?? 0), 0);
  const needsPermit = pl.some((r) => r.permit);
  const permit = needsPermit ? price(s, p.country, PERMIT_USD) : 0;
  return { works, permit, total: works + permit, needsPermit };
}

/** Send the plans to the council (if needed) and hire the builders. Works finish by the end of the year. */
export function commitWorks(s: GameState, p: Person, assetId: string): string {
  const t = target(s, p, assetId);
  if (typeof t === 'string') return t;
  const pl = t.plan.rooms.filter((r) => r.state === 'planned');
  if (!pl.length) return 'There’s nothing on the plan yet.';
  const c = plannedCost(s, p, t);
  if (p.cash < c.total) return `The works and fees come to ${money(s, c.total)}.`;
  const rng = R(s);
  const lines: string[] = [];
  let refused: PlanRoom[] = [];
  if (c.needsPermit) {
    pay(s, p, -c.permit, 'Property', `Planning application — ${t.asset.name}`);
    const big = pl.filter((r) => r.permit).reduce((a, r) => a + area(r), 0);
    const chance = Math.max(0.15, (t.plan.listed ? 0.45 : 0.82) - (big > 60 ? 0.15 : 0) - (pl.some((r) => r.struct === 'storey') ? 0.08 : 0) - (useCount(s, `permit:${t.asset.id}`) ? 0.1 : 0));
    use(s, `permit:${t.asset.id}`);
    const ok = isPlot(t.asset) && t.plan.fw === 0 && builtArea(t.plan) === 0 ? rng.chance(Math.max(chance, 0.75)) : rng.chance(chance);
    (t.plan.permits ??= []).push({ y: s.year, ok });
    if (ok) lines.push('The council granted planning permission.');
    else {
      refused = pl.filter((r) => r.permit);
      lines.push(t.plan.listed ? 'The council refused permission: the building is listed, and the conservation officer said no.' : `The council refused permission (${rng.pick(['the neighbours objected', 'it would be overbearing', 'it’s out of keeping with the street', 'loss of light next door'])}).`);
    }
  }
  const go = pl.filter((r) => !refused.includes(r));
  // anything planned on top of a refused room can't be built either
  const blocked = go.filter((r) => refused.some((x) => (r.f === x.f + 1 || (x.f === 0 && r.f === -1)) && cellsOverlap(r, x)));
  for (const r of blocked) refused.push(r);
  const build = go.filter((r) => !blocked.includes(r));
  t.plan.rooms = t.plan.rooms.filter((r) => !refused.includes(r));
  if (!build.length) { log(s, `My plans for ${t.asset.name} were refused.`, 'bad'); return lines.join(' '); }
  const cost = build.reduce((a, r) => a + (r.cost ?? 0), 0);
  pay(s, p, -cost, 'Property', `Building work — ${t.asset.name}`);
  for (const r of build) r.state = 'building';
  const builder = rng.pick(['Hughes & Sons', 'Northgate Builders', 'A. Kowalski Construction', 'Brickwise', 'Davies Brothers', 'Cornerstone Homes', 'M. Okafor & Co']);
  lines.push(`${builder} started work: ${build.map((r) => r.name.toLowerCase()).join(', ')} (${money(s, cost)}). They say it’ll be done by the end of the year.`);
  ext(p, 'stress', 4);
  log(s, `I hired builders for work on ${t.asset.name}: ${build.length} room${build.length > 1 ? 's' : ''}, ${money(s, cost)}.`, 'neutral');
  return lines.join(' ');
}

/** Change what a room is for. A refit, done in weeks. */
export function convertRoom(s: GameState, p: Person, assetId: string, planId: string, kind: string): string {
  const t = target(s, p, assetId);
  if (typeof t === 'string') return t;
  const r = t.plan.rooms.find((x) => x.id === planId && x.state === 'built');
  const k = ROOM_KINDS.find((x) => x.id === kind && !x.legacy);
  if (!r || !r.room) return 'You can only convert a finished room.';
  if (!k) return 'Unknown room type.';
  if (r.kind === k.id) return `It already is a ${k.name.toLowerCase()}.`;
  const a = area(r);
  if (a < k.min) return `Too small for a ${k.name.toLowerCase()} (at least ${k.min} m²).`;
  if (a > k.max) return `Too big for a ${k.name.toLowerCase()} (at most ${k.max} m²).`;
  if (k.floor === 'ground' && r.f !== 0) return `A ${k.name.toLowerCase()} has to be on the ground floor.`;
  if (k.floor === 'basement' && r.f !== -1) return `A ${k.name.toLowerCase()} has to be in the basement.`;
  if (k.floor === 'groundOrBasement' && r.f > 0) return `A ${k.name.toLowerCase()} has to be on the ground floor or in the basement.`;
  const cost = price(s, p.country, a * k.refit + 400);
  if (p.cash < cost) return `The refit costs ${money(s, cost)}.`;
  pay(s, p, -cost, 'Property', `Converting a room — ${t.asset.name}`);
  const room = s.world.rooms[r.room]!;
  const old = roomKind(r.kind);
  // storage that doesn't belong in the new room comes out; its contents go on the floor
  const keep = new Set(k.containers.map(([, ck]) => ck));
  for (const c of [...room.containers]) {
    if (keep.has(c.kind)) continue;
    for (const it of itemsAt(s, 'c:' + c.id)) move(s, it.id, it.qty, 'r:' + room.id);
    room.containers = room.containers.filter((x) => x !== c);
  }
  for (const [n, ck, cap] of k.containers) if (!room.containers.some((x) => x.kind === ck)) room.containers.push({ id: newId(s, 'ct'), name: n, kind: ck, cap });
  const vm = valuePerM2(s, p, t);
  t.asset.value = Math.max(1, Math.round(t.asset.value + a * (k.value - old.value) * vm * 0.8));
  r.kind = k.id; r.name = roomName({ ...t, plan: { ...t.plan, rooms: t.plan.rooms.filter((x) => x !== r) } }, k);
  room.kind = k.id; room.name = r.name;
  counter(s, 'roomsConverted');
  return `The ${old.name.toLowerCase()} is now a ${k.name.toLowerCase()} (${money(s, cost)}).`;
}

/** Knock a room down. What was in it goes to another room — including anything hidden in the walls. */
export function demolishRoom(s: GameState, p: Person, assetId: string, planId: string): string {
  const t = target(s, p, assetId);
  if (typeof t === 'string') return t;
  const r = t.plan.rooms.find((x) => x.id === planId && x.state === 'built');
  if (!r || !r.room) return 'You can only knock down a finished room.';
  const above = t.plan.rooms.find((x) => x !== r && (x.f === r.f + 1 || (r.f === 0 && x.f === -1)) && cellsOverlap(x, r));
  if (above) return `The ${above.name.toLowerCase()} ${above.f > r.f ? 'above' : 'below'} depends on it.`;
  const others = t.plan.rooms.filter((x) => x !== r && x.state === 'built' && x.room);
  if (!others.length) return 'That’s the last room in the house.';
  const to = (others.find((x) => x.f === r.f) ?? others[0]!).room!;
  const cost = price(s, p.country, area(r) * 150 + 500);
  if (p.cash < cost) return `Knocking it down costs ${money(s, cost)}.`;
  pay(s, p, -cost, 'Property', `Demolition — ${t.asset.name}`);
  const room = s.world.rooms[r.room]!;
  const found: string[] = [];
  for (const loc of ['r:' + room.id, ...room.containers.map((c) => 'c:' + c.id), 'h:' + room.id]) {
    for (const it of itemsAt(s, loc)) { if (loc.startsWith('h:')) found.push(itemDef(it.def).name.toLowerCase()); move(s, it.id, it.qty, 'r:' + to); }
  }
  delete s.world.rooms[room.id];
  t.place.rooms = t.place.rooms.filter((id) => id !== room.id);
  t.plan.rooms = t.plan.rooms.filter((x) => x !== r);
  const vm = valuePerM2(s, p, t);
  t.asset.value = Math.max(1, Math.round(t.asset.value - area(r) * roomKind(r.kind).value * vm * 0.7));
  const toName = s.world.rooms[to]?.name.toLowerCase() ?? 'another room';
  return `The ${r.name.toLowerCase()} came down (${money(s, cost)}). Everything in it is now in the ${toName}.${found.length ? ` Behind the plaster, the builders found ${found.join(', ')}!` : ''}`;
}

// ------------------------------------------------------------ land
export function plotsForSale(s: GameState, p: Person) {
  return PLOT_SALES.map((x) => ({ ...x, cost: price(s, p.country, x.usd), lock: ageOf(s, p) < 18 ? 'You need to be an adult.' : s.era !== 'modern' ? 'Not in this era.' : p.home.kind === 'prison' ? 'You are in prison.' : p.cash < price(s, p.country, x.usd) ? `Costs ${money(s, price(s, p.country, x.usd))}.` : undefined }));
}
export function buyPlot(s: GameState, p: Person, plotId: string): string {
  const o = plotsForSale(s, p).find((x) => x.id === plotId);
  if (!o) return 'Not for sale.';
  if (o.lock) return o.lock;
  pay(s, p, -o.cost, 'Property', `${o.name} in ${p.city}`);
  const a: Asset = { id: newId(s, 'a'), kind: 'home', defId: o.id, name: `${o.name}, ${p.city}`, value: o.cost, paid: o.cost, year: s.year, condition: 100, upkeep: Math.round(o.cost * 0.004) };
  p.assets.push(a);
  plotPlace(s, p, a);
  log(s, `I bought a ${o.m2} m² building plot in ${p.city} for ${money(s, o.cost)}. Time to design a house.`, 'good');
  return `I bought a ${o.m2} m² plot of land in ${p.city} for ${money(s, o.cost)}. Now design a house on it — it needs at least a kitchen, a bathroom and a bedroom before you can move in.`;
}
/** Why nobody can live here yet (for plots), or undefined. */
export function uninhabitable(s: GameState, a: Asset): string | undefined {
  if (!isPlot(a)) return undefined;
  const pl = Object.values(s.world.places).find((x) => x.key === `owned|${a.id}|${a.name}`);
  const built = new Set((pl?.plan?.rooms ?? []).filter((r) => r.state === 'built').map((r) => r.kind));
  const missing = ['kitchen', 'bathroom', 'bedroom'].filter((k) => !built.has(k));
  return missing.length ? `There’s no house to live in yet — it still needs ${missing.map((m) => `a ${m}`).join(', ')}.` : undefined;
}

// ------------------------------------------------------------ the year
/** Builders finish, budgets overrun, the house is worth more, and the rooms you live with do you good. */
export function buildYearTick(s: GameState, p: Person): void {
  if (s.era !== 'modern' || !p.alive) return;
  const rng = R(s);
  for (const a of p.assets) {
    if (a.kind !== 'home') continue;
    const pl = Object.values(s.world.places).find((x) => x.plan?.asset === a.id);
    const plan = pl?.plan;
    if (!pl || !plan) continue;
    const doing = plan.rooms.filter((r) => r.state === 'building');
    if (!doing.length) continue;
    const t = { asset: a, place: pl, plan, living: p.home.assetId === a.id };
    const vm = valuePerM2(s, p, t);
    const cost = doing.reduce((x, r) => x + (r.cost ?? 0), 0);
    const lines: string[] = [];
    if (rng.chance(0.3)) { const extra = Math.round(cost * rng.float(0.08, 0.4)); pay(s, p, -extra, 'Property', `Building work overran — ${a.name}`); lines.push(`The job went ${money(s, extra)} over budget (${rng.pick(['rotten joists', 'the steel was late', 'an unexpected drain', 'the scaffolders went bust', 'subsidence'])}).`); }
    if (rng.chance(0.06)) { a.condition = Math.max(0, a.condition - 15); lines.push('The finish was shoddy: cracks in the plaster and a door that won’t shut.'); }
    let added = 0;
    for (const r of doing) {
      const k = roomKind(r.kind);
      const room = addRoom(s, pl, r.name, k.id, k.containers);
      r.room = room.id; r.state = 'built';
      added += area(r) * k.value * vm;
      if (r.f === -1 && rng.chance(0.2)) {
        const find = rng.pick(['roman_coin', 'old_coins', 'fossil', 'old_coins']);
        if (!itemAllowed(s, itemDef(find))) { spawn(s, find, 1, p.id, 'h:' + room.id, { q: rng.int(30, 90), cond: rng.int(30, 80), made: s.year - rng.int(80, 1800), prov: 'Dug up when the basement was excavated' }); lines.push('The diggers turned something up in the basement — the builders left it where they found it.'); }
      }
      if (r.struct) counter(s, 'extensionsBuilt');
      counter(s, 'roomsBuilt');
    }
    plan.floors = floorsInUse(plan);
    plan.basement = plan.rooms.some((r) => r.f === -1);
    a.value = Math.round(a.value + added);
    const names = doing.map((r) => r.name.toLowerCase());
    let head = `The builders finished at ${a.name}: ${names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]}. It’s worth ${money(s, Math.round(added))} more.`;
    if (isPlot(a) && !uninhabitable(s, a)) {
      // a house now stands on the plot
      const old = `owned|${a.id}|${a.name}`;
      a.name = `Self-built house, ${pl.city}`;
      pl.name = a.name;
      if (pl.key === old) pl.key = `owned|${a.id}|${a.name}`;
      head += ' The house is finished — you can move in.';
    }
    log(s, `${head} ${lines.join(' ')}`.trim(), 'good');
  }
  // living with the rooms you made
  if (p.home.kind === 'owned') {
    const pl = Object.values(s.world.places).find((x) => x.plan?.asset === p.home.assetId);
    const kinds = new Set((pl?.plan?.rooms ?? []).filter((r) => r.state === 'built').map((r) => r.kind));
    for (const k of kinds) {
      const perk = roomKind(k).perk;
      if (!perk) continue;
      if (perk.stat === 'fitness' || perk.stat === 'stress') ext(p, perk.stat, perk.n); else stat(p, perk.stat, perk.n);
    }
  }
}
export { area as roomArea };
