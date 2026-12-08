// Persistent items: every physical thing a person owns is an Item with a stable
// id, an owner, a location and a provenance trail. All transfers go through
// these functions so quantities are conserved and nothing is duplicated.
import type { GameState, Person, StatKey, ExtKey } from './types.js';
import type { Item, ItemDef, Slot } from './itypes.js';
import { itemDef, ITEM_DEFS } from '../content/items.js';
import { itemAllowed } from './tech.js';
import { newId, price, stat, ext, money, log, fullName, feel, player, R, ageOf, currencyOf, fmtMoney } from './core.js';
import { country } from '../content/world.js';
import { clamp } from './rng.js';
import { substancesOn } from './content.js';

export const SLOTS: Slot[] = ['head', 'body', 'outer', 'legs', 'feet', 'hands', 'acc', 'bag', 'tool'];
export const SLOT_NAME: Record<Slot, string> = { head: 'Head', body: 'Body', outer: 'Outerwear', legs: 'Legs', feet: 'Feet', hands: 'Hands', acc: 'Accessory', bag: 'Bag', tool: 'In hand' };

export function def(it: Item): ItemDef { return itemDef(it.def); }
export function itemName(it: Item): string { return it.label ?? def(it).name; }
export function dayStamp(s: GameState): number { return s.year * 365 + (s.med?.doy ?? 0); }

/** Local price of one unit of an item definition, in the viewer's minor units. */
export function unitPrice(s: GameState, d: ItemDef, countryId: string): number {
  if (d.era === 'medieval') return Math.max(1, Math.round(d.price * 4)); // pence -> farthings
  return Math.max(1, price(s, countryId, d.price));
}

/** Estimated resale value of an item (what a dealer or buyer would pay). */
export function resaleValue(s: GameState, it: Item, countryId: string): number {
  const d = def(it);
  if (d.cat === 'keepsake' || d.cat === 'document') return 0;
  const base = unitPrice(s, d, countryId) * it.qty;
  const condF = 0.25 + (it.cond / 100) * 0.75;
  const qF = 0.7 + (it.q / 100) * 0.6;
  const kindF = d.cat === 'collectible' || d.cat === 'art' || d.cat === 'jewellery' || d.cat === 'coin' ? 1 : d.cat === 'food' || d.cat === 'drink' ? 0.6 : 0.5;
  const trueF = it.fake ? 0.05 : (it.worth ?? 1);
  return Math.max(0, Math.round(base * condF * qF * kindF * trueF));
}

export function itemsAt(s: GameState, loc: string): Item[] {
  const out: Item[] = [];
  for (const it of Object.values(s.world.items)) if (it.loc === loc) out.push(it);
  return out.sort((a, b) => def(a).name.localeCompare(def(b).name));
}
export function ownedBy(s: GameState, ownerId: string): Item[] {
  return Object.values(s.world.items).filter((it) => it.owner === ownerId);
}
export function carried(s: GameState, p: Person): Item[] { return itemsAt(s, 'p:' + p.id); }

export function load(s: GameState, p: Person): number {
  let kg = 0;
  for (const it of carried(s, p)) kg += def(it).kg * it.qty;
  return Math.round(kg * 10) / 10;
}
export function carryCap(s: GameState, p: Person): number {
  let cap = 12 + Math.round(p.ext.fitness / 10);
  for (const it of carried(s, p)) if (it.eq === 'bag') cap += it.def === 'backpack' ? 15 : it.def === 'm_sack' ? 20 : 6;
  return cap;
}

export interface SpawnOpts { q?: number; cond?: number; made?: number; prov?: string; label?: string; worth?: number; fake?: boolean; force?: boolean }

/** Create items. Stackable items merge into an existing stack at the same place. */
export function spawn(s: GameState, defId: string, qty: number, owner: string, loc: string, o: SpawnOpts = {}): Item {
  const d = itemDef(defId);
  if (!o.force) { const why = itemAllowed(s, d); if (why) throw new Error(why); }
  if (!Number.isInteger(qty) || qty <= 0) throw new Error('Bad quantity ' + qty);
  const q = Math.round(clamp(o.q ?? 50));
  const cond = Math.round(clamp(o.cond ?? 100));
  if (d.stack > 1 && !o.label && o.worth === undefined && !o.fake) {
    const day = s.era === 'medieval' ? dayStamp(s) : undefined;
    const twin = Object.values(s.world.items).find((it) => it.def === defId && it.owner === owner && it.loc === loc && Math.abs(it.q - q) <= 10 && it.cond === cond && !it.label && !it.eq && it.qty + qty <= d.stack && (d.spoil === undefined || it.day === day));
    if (twin) { twin.qty += qty; return twin; }
  }
  if (d.stack === 1 && qty > 1) {
    let first: Item | undefined;
    for (let i = 0; i < qty; i++) { const one = spawn(s, defId, 1, owner, loc, o); first ??= one; }
    return first!;
  }
  const it: Item = { id: newId(s, 'i'), def: defId, qty, q, cond, owner, loc, made: o.made ?? s.year, hist: o.prov ? [{ y: s.year, t: o.prov }] : [] };
  if (s.era === 'medieval') it.day = dayStamp(s);
  if (o.label) it.label = o.label;
  if (o.worth !== undefined) it.worth = o.worth;
  if (o.fake) it.fake = true;
  s.world.items[it.id] = it;
  return it;
}

/** Split off part of a stack (returns the new item) or the same item when moving all. */
function splitOff(s: GameState, it: Item, qty: number): Item {
  if (qty > it.qty || qty <= 0 || !Number.isInteger(qty)) throw new Error(`Cannot take ${qty} of ${it.qty}`);
  if (qty === it.qty) return it;
  it.qty -= qty;
  const part: Item = { ...it, id: newId(s, 'i'), qty, hist: [...it.hist] };
  delete part.eq;
  s.world.items[part.id] = part;
  return part;
}

/** Move items between locations (and optionally owners). Re-merges stacks. */
export function move(s: GameState, itemId: string, qty: number, toLoc: string, toOwner?: string, prov?: string): Item {
  const it = s.world.items[itemId];
  if (!it) throw new Error('No such item');
  const part = splitOff(s, it, qty);
  part.loc = toLoc;
  delete part.eq;
  if (toOwner !== undefined) part.owner = toOwner;
  if (prov) part.hist.push({ y: s.year, t: prov });
  if (part.hist.length > 30) part.hist.splice(1, part.hist.length - 30);
  // merge with an identical stack at the destination
  const d = def(part);
  if (d.stack > 1 && !part.label) {
    const twin = Object.values(s.world.items).find((o) => o.id !== part.id && o.def === part.def && o.owner === part.owner && o.loc === part.loc && Math.abs(o.q - part.q) <= 10 && o.cond === part.cond && !o.label && !o.eq && o.day === part.day && o.qty + part.qty <= d.stack);
    if (twin) { twin.qty += part.qty; delete s.world.items[part.id]; return twin; }
  }
  return part;
}

/** Destroy (consume) part of a stack. */
export function consume(s: GameState, itemId: string, qty: number): void {
  const it = s.world.items[itemId];
  if (!it) throw new Error('No such item');
  if (qty > it.qty || qty <= 0) throw new Error(`Only ${it.qty} ${def(it).name} left`);
  it.qty -= qty;
  if (it.qty === 0) delete s.world.items[it.id];
}

/** Total of a definition an owner holds at any of the given locations. */
export function countOf(s: GameState, ownerId: string, defId: string, locs?: string[]): number {
  let n = 0;
  for (const it of Object.values(s.world.items)) if (it.def === defId && it.owner === ownerId && (!locs || locs.includes(it.loc))) n += it.qty;
  return n;
}

/** Remove qty of a definition from an owner's stacks (oldest first). Throws if not enough. */
export function take(s: GameState, ownerId: string, defId: string, qty: number, locs?: string[]): void {
  if (countOf(s, ownerId, defId, locs) < qty) throw new Error(`Not enough ${itemDef(defId).name}`);
  let left = qty;
  const stacks = Object.values(s.world.items).filter((it) => it.def === defId && it.owner === ownerId && (!locs || locs.includes(it.loc))).sort((a, b) => (a.day ?? a.made) - (b.day ?? b.made));
  for (const it of stacks) {
    if (!left) break;
    const n = Math.min(left, it.qty);
    consume(s, it.id, n);
    left -= n;
  }
}

// ------------------------------------------------------------ equipment
export function equipped(s: GameState, p: Person): Partial<Record<Slot, Item>> {
  const out: Partial<Record<Slot, Item>> = {};
  for (const it of carried(s, p)) if (it.eq) out[it.eq] = it;
  return out;
}
export function equip(s: GameState, p: Person, itemId: string): string {
  const it = s.world.items[itemId];
  if (!it || it.loc !== 'p:' + p.id) return 'You need to be carrying it to wear it.';
  const d = def(it);
  if (!d.slot) return `${d.name} is not something you wear or hold.`;
  if (it.qty > 1) splitOff(s, it, it.qty - 1).eq = undefined;
  for (const o of carried(s, p)) if (o.eq === d.slot) delete o.eq;
  it.eq = d.slot;
  return `You put on the ${d.name.toLowerCase()}.`;
}
export function unequip(s: GameState, p: Person, itemId: string): string {
  const it = s.world.items[itemId];
  if (!it || !it.eq) return 'Not equipped.';
  delete it.eq;
  return `You took off the ${def(it).name.toLowerCase()}.`;
}
/** How smart the outfit is (0-10) — used by interviews, dates and court. */
export function outfitStyle(s: GameState, p: Person): number {
  const eq = Object.values(equipped(s, p));
  if (!eq.length) return 3;
  let sum = 0;
  let n = 0;
  for (const it of eq) { const d = def(it); if (d.style !== undefined) { sum += d.style * (0.5 + it.cond / 200); n++; } }
  return n ? Math.round(sum / n * 10) / 10 : 3;
}
/** Warmth of what you're wearing (0-30). */
export function outfitWarmth(s: GameState, p: Person): number {
  let w = 0;
  for (const it of Object.values(equipped(s, p))) w += (def(it).warmth ?? 0) * (0.4 + it.cond / 166);
  return Math.round(w);
}

// ------------------------------------------------------------ using things
export function applyEffect(s: GameState, p: Person, fx: NonNullable<ItemDef['use']>['fx'], scale = 1): void {
  const st: [StatKey, number | undefined][] = [['happiness', fx.happy], ['health', fx.health], ['smarts', fx.smarts]];
  for (const [k, v] of st) if (v) stat(p, k, v * scale);
  const ex: [ExtKey, number | undefined][] = [['stress', fx.stress], ['fitness', fx.fitness]];
  for (const [k, v] of ex) if (v) ext(p, k, v * scale);
  if (fx.skill) p.skills[fx.skill[0]] = Math.min(100, Math.round((p.skills[fx.skill[0]] ?? 0) + fx.skill[1] * scale));
  if (p.needs) {
    if (fx.food) p.needs.food = Math.min(100, p.needs.food + fx.food * scale);
    if (fx.drink) p.needs.drink = Math.min(100, p.needs.drink + fx.drink * scale);
    if (fx.energy) p.needs.energy = Math.min(100, p.needs.energy + fx.energy * scale);
    if (fx.warmth) p.needs.warmth = Math.min(100, p.needs.warmth + fx.warmth * scale);
  }
}

export function useLock(s: GameState, p: Person, it: Item): string | undefined {
  const d = def(it);
  if (!d.use) return `There is nothing to do with ${d.name.toLowerCase()} right now.`;
  const mine = it.owner === p.id;
  if (!mine) return 'That isn’t yours.';
  const here = it.loc === 'p:' + p.id || (it.loc.startsWith('c:') || it.loc.startsWith('r:')) && isAtHome(s, p, it.loc);
  if (!here) return 'It is not with you or at home.';
  if (d.cat === 'food' || d.cat === 'drink') {
    const spoiled = isSpoiled(s, it);
    if (spoiled) return 'It has gone off.';
  }
  if (!d.use.consume && s.era === 'modern' && (s.yearUse['use:' + it.def] ?? 0) >= 2) return 'You already did that twice this year.';
  const alcohol = d.cat === 'drink' && (/wine|beer|whisky|champagne/.test(it.def) || !!d.tags?.includes('alcohol'));
  if (alcohol && s.era === 'modern' && !substancesOn(s)) return 'Alcohol is off in your content settings.';
  if (alcohol && s.era === 'modern' && ageOf(s, p) < 12) return 'You are too young.';
  return undefined;
}

export function isSpoiled(s: GameState, it: Item): boolean {
  const d = def(it);
  if (d.spoil === undefined) return false;
  if (s.era === 'medieval') return dayStamp(s) - (it.day ?? dayStamp(s)) > d.spoil;
  return s.year - it.made > Math.max(1, Math.ceil(d.spoil / 365));
}

/** Where a 'c:'/'r:' location is: true if it's in the person's current home. */
export function isAtHome(s: GameState, p: Person, loc: string): boolean {
  const placeId = s.world.homeOf[p.id];
  if (!placeId) return false;
  const pl = s.world.places[placeId];
  if (!pl) return false;
  const roomId = loc.startsWith('r:') ? loc.slice(2) : roomOfContainer(s, loc.slice(2));
  return !!roomId && pl.rooms.includes(roomId);
}
export function roomOfContainer(s: GameState, containerId: string): string | undefined {
  for (const r of Object.values(s.world.rooms)) if (r.containers.some((c) => c.id === containerId)) return r.id;
  return undefined;
}

export function useItem(s: GameState, p: Person, itemId: string): string {
  const it = s.world.items[itemId];
  if (!it) return 'It is gone.';
  const why = useLock(s, p, it);
  if (why) return why;
  const d = def(it);
  const u = d.use!;
  const q = 0.7 + it.q / 170;
  applyEffect(s, p, u.fx, q);
  if (u.consume) consume(s, it.id, 1);
  else {
    s.yearUse['use:' + it.def] = (s.yearUse['use:' + it.def] ?? 0) + 1;
    it.cond = Math.max(0, it.cond - (d.cat === 'book' ? 1 : 2));
  }
  return `${u.text}`;
}

// ------------------------------------------------------------ giving & dropping
export function giftValueText(s: GameState, it: Item, viewer: Person): string {
  return fmtMoney(resaleValue(s, it, viewer.country), currencyOf(viewer));
}

export function giveItem(s: GameState, p: Person, itemId: string, toId: string): string {
  const it = s.world.items[itemId];
  const o = s.people[toId];
  if (!it || it.owner !== p.id) return 'You can only give away things you own.';
  if (!o || !o.alive) return 'They are not around.';
  if (it.eq) delete it.eq;
  const d = def(it);
  const val = resaleValue(s, it, p.country);
  const typical = Math.max(1, price(s, p.country, 40));
  const rel = o.rels[p.id];
  const romantic = d.tags?.includes('propose');
  const delight = Math.round(clamp(3 + Math.log2(1 + val / typical) * 4 + (d.cat === 'keepsake' ? 6 : 0), 1, 25));
  move(s, it.id, 1, 'p:' + o.id, o.id, `Given by ${fullName(p)} to ${fullName(o)}`);
  if (rel) feel(s, o, p, delight, 2, 1, { t: `gave me ${d.name.toLowerCase().replace(/ \(.*\)$/, '')}`, w: Math.min(12, 2 + delight / 2) });
  if (p.id === s.playerId) log(s, `I gave ${o.first} a gift: ${d.name.toLowerCase()}.`, 'good');
  return `${o.first} ${delight >= 15 ? 'was overwhelmed' : delight >= 8 ? 'loved it' : 'thanked you'}${romantic ? ' and looked at you for a long moment' : ''}.`;
}

export function dropItem(s: GameState, p: Person, itemId: string, roomId: string, qty?: number): string {
  const it = s.world.items[itemId];
  if (!it || it.owner !== p.id) return 'Not yours.';
  const n = qty ?? it.qty;
  move(s, it.id, n, 'r:' + roomId);
  return `Put down ${def(it).name.toLowerCase()}.`;
}

/** Put something into a container (or take it back out to carry). */
export function store(s: GameState, p: Person, itemId: string, toLoc: string, qty?: number): string {
  const it = s.world.items[itemId];
  if (!it || it.owner !== p.id) return 'Not yours.';
  const n = qty ?? it.qty;
  if (toLoc === 'p:' + p.id) {
    const extra = def(it).kg * n;
    if (load(s, p) + extra > carryCap(s, p) + 0.01) return `Too heavy to carry (${Math.round(extra)} kg; you can carry ${carryCap(s, p)} kg).`;
  }
  move(s, it.id, n, toLoc);
  return toLoc.startsWith('p:') ? `You picked up ${def(it).name.toLowerCase()}.` : `Stored ${def(it).name.toLowerCase()}.`;
}

export function inventoryWorth(s: GameState, p: Person): number {
  let w = 0;
  for (const it of Object.values(s.world.items)) if (it.owner === p.id) w += resaleValue(s, it, p.country);
  return w;
}

/** All item definitions that may exist right now in this world. */
export function availableDefs(s: GameState): ItemDef[] {
  return Object.values(ITEM_DEFS).filter((d) => !itemAllowed(s, d));
}

export function describeProvenance(it: Item): string[] {
  return it.hist.map((h) => `${h.y}: ${h.t}`);
}

/** Transfer every item a dead person owned to their heirs (round-robin). */
export function inheritItems(s: GameState, dead: Person, heirs: Person[]): number {
  if (!heirs.length) return 0;
  let n = 0;
  let i = 0;
  for (const it of Object.values(s.world.items)) {
    if (it.owner !== dead.id) continue;
    const h = heirs[i++ % heirs.length]!;
    const loc = it.loc.startsWith('p:') ? 'p:' + h.id : it.loc;
    it.owner = h.id; it.loc = loc; delete it.eq;
    it.hist.push({ y: s.year, t: `Inherited by ${fullName(h)} from ${fullName(dead)}` });
    n++;
  }
  return n;
}

export { money, player, R, country, log };
