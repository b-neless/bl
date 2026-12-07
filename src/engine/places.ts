// Explorable places: homes with rooms and containers whose contents persist.
// Hidden things are generated once, when a room is first created, and can be
// found only once — searching again never makes new loot appear.
import type { GameState, Person } from './types.js';
import type { Place, Room, Container, Item } from './itypes.js';
import { newId, R, ageOf, fullName, log, person } from './core.js';
import { spawn, itemsAt, move, def, isAtHome } from './items.js';
import { itemDef } from '../content/items.js';
import { itemAllowed } from './tech.js';
import { HOME_BY_ID } from '../content/catalog.js';

interface RoomKit { name: string; kind: string; containers: [string, string, number][] }
const R_ = (name: string, kind: string, ...containers: [string, string, number][]): RoomKit => ({ name, kind, containers });
const C = {
  fridge: ['Fridge', 'fridge', 40] as [string, string, number], cupboards: ['Kitchen cupboards', 'cupboard', 60] as [string, string, number],
  wardrobe: ['Wardrobe', 'wardrobe', 80] as [string, string, number], drawers: ['Chest of drawers', 'drawers', 40] as [string, string, number],
  underbed: ['Under the bed', 'underbed', 30] as [string, string, number], shelves: ['Shelves', 'shelves', 50] as [string, string, number],
  cabinet: ['Bathroom cabinet', 'cabinet', 10] as [string, string, number], boxes: ['Storage boxes', 'boxes', 150] as [string, string, number],
  trunk: ['Old trunk', 'trunk', 60] as [string, string, number], workbench: ['Workbench', 'bench', 120] as [string, string, number],
  shed: ['Garden shed', 'shed', 200] as [string, string, number], locker: ['Locker', 'locker', 10] as [string, string, number],
  desk: ['Desk drawers', 'desk', 15] as [string, string, number], safe: ['Wall safe', 'safe', 20] as [string, string, number],
  cellar: ['Wine racks', 'racks', 300] as [string, string, number],
};

function modernRooms(kind: string, beds: number): RoomKit[] {
  const bedrooms = (n: number) => Array.from({ length: Math.max(1, n) }, (_, i) => R_(i === 0 ? 'Main bedroom' : `Bedroom ${i + 1}`, 'bedroom', C.wardrobe, C.drawers, C.underbed));
  switch (kind) {
    case 'prison': return [R_('Cell', 'cell', C.locker)];
    case 'parents': return [R_('My bedroom', 'bedroom', C.wardrobe, C.drawers, C.underbed), R_('Kitchen', 'kitchen', C.fridge, C.cupboards), R_('Living room', 'living', C.shelves), R_('Attic', 'attic', C.boxes, C.trunk)];
    case 'room': case 'studio': case 'caravan': case 'houseboat':
      return [R_('Main room', 'living', C.wardrobe, C.underbed, C.fridge, C.cupboards), R_('Bathroom', 'bathroom', C.cabinet)];
    case 'flat1': case 'apartment':
      return [R_('Living room', 'living', C.shelves), R_('Kitchen', 'kitchen', C.fridge, C.cupboards), ...bedrooms(1), R_('Bathroom', 'bathroom', C.cabinet)];
    case 'mansion': case 'estate': case 'castle':
      return [R_('Entrance hall', 'hall'), R_('Drawing room', 'living', C.shelves), R_('Kitchen', 'kitchen', C.fridge, C.cupboards), R_('Library', 'library', C.shelves, C.desk), R_('Study', 'study', C.desk, C.safe),
        ...bedrooms(Math.min(6, beds)), R_('Cellar', 'cellar', C.cellar, C.boxes), R_('Garage', 'garage', C.workbench), R_('Attic', 'attic', C.boxes, C.trunk), R_('Grounds', 'garden', C.shed)];
    default: // houses
      return [R_('Hallway', 'hall'), R_('Living room', 'living', C.shelves), R_('Kitchen', 'kitchen', C.fridge, C.cupboards), ...bedrooms(beds), R_('Bathroom', 'bathroom', C.cabinet),
        R_('Attic', 'attic', C.boxes, C.trunk), R_(kind === 'flat2' ? 'Balcony' : 'Garden', 'garden', C.shed), ...(beds >= 3 ? [R_('Garage', 'garage', C.workbench)] : [])];
  }
}

/** Things hidden in a room when it is first created (rolled once, kept forever). */
const HIDDEN: Record<string, [string, number][]> = {
  attic: [['photo_album', 0.5], ['letters', 0.5], ['christmas_decor', 0.4], ['old_clothes', 0.4], ['trophy', 0.25], ['typewriter', 0.08], ['stamp_album', 0.12], ['old_coins', 0.1], ['antique_clock', 0.04], ['oil_painting', 0.05], ['manuscript', 0.03], ['action_figure', 0.06]],
  living: [['comic', 0.2], ['vinyl', 0.15], ['board_game', 0.2], ['jigsaw', 0.15]],
  bedroom: [['love_letter', 0.08], ['bracelet', 0.08], ['novel', 0.25], ['teddy', 0.1]],
  garden: [['tools_rusty', 0.3], ['roman_coin', 0.01], ['fossil', 0.04], ['old_coins', 0.03]],
  garage: [['tools_rusty', 0.4], ['bike_old', 0.25], ['magazines', 0.3], ['cd_box', 0.2]],
  cellar: [['wine_vintage', 0.1], ['kitchenware_box', 0.3]],
  library: [['first_edition', 0.08], ['history_book', 0.6], ['manuscript', 0.05], ['globe', 0.06]],
  study: [['pocket_watch', 0.06], ['letters', 0.3]],
  kitchen: [['spices', 0.3]],
};

function homeKey(p: Person): string {
  return `${p.home.kind}|${p.home.assetId ?? ''}|${p.home.label}`;
}
function homeKind(s: GameState, p: Person): { kind: string; beds: number } {
  if (p.home.kind === 'prison') return { kind: 'prison', beds: 0 };
  if (p.home.kind === 'parents') return { kind: 'parents', beds: 0 };
  if (p.home.kind === 'owned') {
    const a = p.assets.find((x) => x.id === p.home.assetId);
    const hd = a ? HOME_BY_ID[a.defId] : undefined;
    if (hd) return { kind: hd.id, beds: hd.beds };
  }
  const l = p.home.label.toLowerCase();
  if (/shared|room/.test(l)) return { kind: 'room', beds: 1 };
  if (/studio/.test(l)) return { kind: 'studio', beds: 0 };
  if (/one-bed|1-bed|apartment|flat/.test(l)) return { kind: 'flat1', beds: 1 };
  if (/house|cottage|home/.test(l)) return { kind: 'terrace', beds: 2 };
  return { kind: 'studio', beds: 0 };
}

export function makePlace(s: GameState, p: Omit<Place, 'id' | 'rooms' | 'created'>, kits: RoomKit[], hiddenSeed = true): Place {
  const pl: Place = { ...p, id: newId(s, 'pl'), rooms: [], created: s.year };
  s.world.places[pl.id] = pl;
  const rng = R(s);
  for (const k of kits) {
    const room: Room = { id: newId(s, 'rm'), place: pl.id, name: k.name, kind: k.kind, containers: k.containers.map(([name, kind, cap]): Container => ({ id: newId(s, 'ct'), name, kind, cap })), searched: 0, found: 0 };
    s.world.rooms[room.id] = room;
    pl.rooms.push(room.id);
    if (!hiddenSeed) continue;
    for (const [defId, chance] of HIDDEN[k.kind] ?? []) {
      if (!rng.chance(chance)) continue;
      const d = itemDef(defId);
      if (itemAllowed(s, d)) continue;
      const rare = (d.rarity ?? 0) >= 2;
      spawn(s, defId, 1, p.ownerId ?? 'world', 'h:' + room.id, { q: rng.int(20, 90), cond: rng.int(30, 95), made: s.year - rng.int(5, 60), prov: 'Left here by a previous occupant', worth: d.cat === 'collectible' || d.cat === 'art' ? (rare ? rng.float(0.3, 3) : rng.float(0.4, 1.6)) : undefined });
    }
  }
  return pl;
}

/** The person's current home as a persistent place (created/moved lazily). */
export function homePlace(s: GameState, p: Person): Place {
  const cur = s.world.places[s.world.homeOf[p.id] ?? ''];
  const key = homeKey(p);
  if (cur && cur.key === key) return cur;
  // parents' home: share the parents' place if they have one
  const hk = homeKind(s, p);
  const label = p.home.kind === 'parents' ? 'Family home' : p.home.label || 'Home';
  // a home you own keeps its rooms (and floor plan) while you live elsewhere, and a house you built is waiting for you
  const existing = key.startsWith('owned|') ? Object.values(s.world.places).find((x) => x.kind === 'home' && x.key === key) : undefined;
  if (existing) existing.ownerId = p.id;
  const pl = existing ?? makePlace(s, { kind: 'home', name: label, era: s.era, ownerId: p.home.kind === 'parents' ? (p.parents.find((id) => person(s, id)?.alive) ?? p.id) : p.id, country: p.country, city: p.city, key }, modernRooms(hk.kind, hk.beds));
  s.world.homeOf[p.id] = pl.id;
  if (cur) {
    // moving house: belongings come along in boxes to the first room
    const first = pl.rooms[0]!;
    let moved = 0;
    for (const rid of cur.rooms) {
      const room = s.world.rooms[rid];
      if (!room) continue;
      for (const loc of ['r:' + rid, ...room.containers.map((c) => 'c:' + c.id)]) {
        for (const it of itemsAt(s, loc)) if (it.owner === p.id) { move(s, it.id, it.qty, 'r:' + first); moved++; }
      }
    }
    if (cur.ownerId === p.id && !cur.key?.startsWith('owned|')) cur.ownerId = undefined;
    if (moved && p.id === s.playerId) log(s, `I moved my belongings (${moved} boxes and bags) to my new home.`);
  } else if (!existing) {
    furnish(s, p, pl);
  }
  return pl;
}

/** Add a new, empty room to a place (building work). Nothing is hidden in a room you just built. */
export function addRoom(s: GameState, pl: Place, name: string, kind: string, containers: [string, string, number][]): Room {
  const room: Room = { id: newId(s, 'rm'), place: pl.id, name, kind, containers: containers.map(([n, k, cap]): Container => ({ id: newId(s, 'ct'), name: n, kind: k, cap })), searched: 0, found: 0 };
  s.world.rooms[room.id] = room;
  pl.rooms.push(room.id);
  return room;
}
/** The kind of home this person lives in, for floor plans. */
export function homeKindOf(s: GameState, p: Person): string { return homeKind(s, p).kind; }

/** Starting belongings for someone who has never had any tracked possessions. */
function furnish(s: GameState, p: Person, pl: Place): void {
  if (Object.values(s.world.items).some((it) => it.owner === p.id)) return;
  const rng = R(s);
  const age = ageOf(s, p);
  const rooms = pl.rooms.map((id) => s.world.rooms[id]!);
  const bed = rooms.find((r) => r.kind === 'bedroom' || r.kind === 'living' || r.kind === 'cell') ?? rooms[0]!;
  const kitchen = rooms.find((r) => r.kind === 'kitchen') ?? bed;
  const wardrobe = bed.containers.find((c) => c.kind === 'wardrobe' || c.kind === 'locker');
  const fridge = kitchen.containers.find((c) => c.kind === 'fridge');
  const cup = kitchen.containers.find((c) => c.kind === 'cupboard');
  const give = (id: string, n: number, loc: string, q = rng.int(35, 75)) => {
    try { spawn(s, id, n, p.id, loc, { q, cond: rng.int(55, 100), made: s.year - rng.int(0, 4), prov: 'Already mine when this record began' }); } catch { /* not available in this year */ }
  };
  const wl = wardrobe ? 'c:' + wardrobe.id : 'r:' + bed.id;
  if (p.home.kind === 'prison') { give('tshirt', 2, wl); return; }
  if (age < 6) { give('teddy', 1, 'r:' + bed.id); return; }
  give('tshirt', 3, wl); give('jeans', 1, wl); give('trainers', 1, wl); give(age >= 18 && p.wealthClass >= 2 ? 'coat_winter' : 'hoodie', 1, wl);
  if (age >= 18 && p.home.kind !== 'parents') {
    give(p.wealthClass >= 3 ? 'bed_double' : 'bed_single', 1, 'r:' + bed.id);
    if (fridge) { give('milk', 1, 'c:' + fridge.id); give('eggs', 1, 'c:' + fridge.id); give('cheese', 1, 'c:' + fridge.id); }
    if (cup) { give('pasta', 2, 'c:' + cup.id); give('rice', 1, 'c:' + cup.id); give('cereal', 1, 'c:' + cup.id); give('tea_box', 1, 'c:' + cup.id); }
    if (p.job && ['suit', 'shirt_formal'].length) give(p.wealthClass >= 2 ? 'suit' : 'shirt_formal', 1, wl);
  }
  if (age >= 13) give(p.wealthClass >= 3 ? 'phone_flagship' : p.wealthClass >= 1 ? 'phone_mid' : 'phone_basic', 1, 'p:' + p.id);
  if (age >= 16) give('wallet', 1, 'p:' + p.id);
  if (age >= 18 && p.wealthClass >= 2) give('laptop_basic', 1, 'r:' + bed.id);
  if (age >= 6 && age < 16) { give('teddy', 1, 'r:' + bed.id); give('board_game', 1, 'r:' + bed.id); }
  if (age >= 10) give('novel', rng.int(1, 3), 'r:' + bed.id);
}

/** Search a room: may reveal hidden things already placed there. Never invents new ones. */
export function roomRef(name: string): string { return /^my /i.test(name) ? name.toLowerCase() : 'the ' + name.toLowerCase(); }

export function searchRoom(s: GameState, p: Person, roomId: string): { text: string; found: Item[] } {
  const room = s.world.rooms[roomId];
  if (!room) return { text: 'There is no such room.', found: [] };
  if (ageOf(s, p) < 4) return { text: 'You are too little to go rummaging through cupboards.', found: [] };
  const rng = R(s);
  room.searched += 1;
  const hidden = itemsAt(s, 'h:' + roomId);
  const found: Item[] = [];
  const skill = 0.35 + p.stats.smarts / 250 + Math.min(0.2, room.searched * 0.05);
  for (const it of hidden) {
    if (!rng.chance(skill)) continue;
    const owner = s.world.places[room.place]?.ownerId ?? 'world';
    const mine = owner === p.id || owner === 'world';
    const moved = move(s, it.id, it.qty, 'r:' + roomId, mine ? p.id : owner, mine ? `Found by ${fullName(p)} in ${roomRef(room.name)}` : `Found by ${fullName(p)} in ${roomRef(room.name)} (belongs to the household)`);
    found.push(moved);
    room.found += 1;
  }
  if (!found.length) {
    const left = itemsAt(s, 'h:' + roomId).length;
    return { text: left ? `I searched ${roomRef(room.name)} but found nothing new. I have a feeling I missed something.` : `I searched ${roomRef(room.name)} thoroughly. There is nothing else hidden here.`, found };
  }
  const names = found.map((f) => def(f).name.toLowerCase()).join(', ');
  if (p.id === s.playerId) log(s, `Searching ${roomRef(room.name)}, I found: ${names}.`, 'good');
  return { text: `Tucked away in ${roomRef(room.name)} I found: ${names}.`, found };
}

export function roomContents(s: GameState, roomId: string): { floor: Item[]; containers: { c: Container; items: Item[] }[] } {
  const room = s.world.rooms[roomId]!;
  return { floor: itemsAt(s, 'r:' + roomId), containers: room.containers.map((c) => ({ c, items: itemsAt(s, 'c:' + c.id) })) };
}

export function hiddenLeft(s: GameState, roomId: string): number { return itemsAt(s, 'h:' + roomId).length; }

export function locLabel(s: GameState, loc: string, viewer?: Person): string {
  const [k, id] = [loc.slice(0, 1), loc.slice(2)];
  if (k === 'p') return viewer && id === viewer.id ? 'Carried' : `With ${s.people[id]?.first ?? 'someone'}`;
  if (k === 'r') return s.world.rooms[id]?.name ?? 'Somewhere';
  if (k === 'c') { for (const r of Object.values(s.world.rooms)) { const c = r.containers.find((x) => x.id === id); if (c) return `${r.name} · ${c.name}`; } return 'Storage'; }
  if (k === 's') return s.world.shops[id]?.name ?? 'A shop';
  if (k === 'u') return 'Auction lot';
  if (k === 'h') return 'Hidden';
  return loc;
}

export { isAtHome };
