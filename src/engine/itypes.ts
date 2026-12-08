// Project Infinity data model (save format v3). Plain JSON like the rest of
// the state. Every persistent thing has a stable id.

export type Era = 'modern' | 'medieval' | 'roman' | 'viking' | 'greek' | 'byzantine' | 'abbasid' | 'mali' | 'vijayanagara' | 'song' | 'edo' | 'aztec' | 'inca' | 'victorian' | 'frontier' | 'chicago' | 'meiji' | 'ottoman' | 'qing' | 'russia' | 'mughal' | 'florence' | 'joseon' | 'persia' | 'tudor' | 'egypt' | 'boston' | 'paris' | 'rio' | 'mongol' | 'amsterdam' | 'babylon' | 'maya' | 'bombay' | 'heian';

export type ItemCat =
  | 'food' | 'drink' | 'ingredient' | 'produce' | 'seed' | 'clothing' | 'shoes' | 'accessory'
  | 'tool' | 'electronics' | 'book' | 'furniture' | 'collectible' | 'jewellery' | 'material'
  | 'medicine' | 'toy' | 'sport' | 'hobby' | 'coin' | 'document' | 'container' | 'fuel'
  | 'art' | 'household' | 'animal' | 'fodder' | 'keepsake';

export type Slot = 'head' | 'body' | 'legs' | 'feet' | 'hands' | 'acc' | 'outer' | 'bag' | 'tool';

export interface ItemEffect {
  /** hunger/thirst restored (0-100 scale), medieval needs */
  food?: number;
  drink?: number;
  energy?: number;
  warmth?: number;
  happy?: number;
  health?: number;
  stress?: number;
  smarts?: number;
  fitness?: number;
  skill?: [string, number];
}

export interface ItemDef {
  id: string;
  name: string;
  cat: ItemCat;
  /** reference price: modern items in 2026 US dollars, medieval items in pence */
  price: number;
  kg: number;
  era: Era;
  stack: number;            // max per stack; 1 = unique objects
  slot?: Slot;
  warmth?: number;          // clothing warmth 0-10
  style?: number;           // clothing smartness 0-10
  mat?: string;             // main material
  spoil?: number;           // days until spoiled (food)
  use?: { verb: string; text: string; hours?: number; consume?: boolean; fx: ItemEffect };
  rarity?: number;          // 0 common .. 4 legendary (collectibles)
  tags?: string[];
  desc?: string;
}

export interface Prov { y: number; t: string }

export interface Item {
  id: string;
  def: string;
  qty: number;
  q: number;                // quality 0-100
  cond: number;             // condition 0-100
  owner: string;            // person id, 'shop:<id>', 'world', 'unit:<id>'
  loc: string;              // 'p:<personId>' carried · 'c:<containerId>' · 'r:<roomId>' floor · 'h:<roomId>' hidden · 's:<shopId>' stock · 'u:<unitId>'
  made: number;             // year made
  hist: Prov[];             // provenance — who had it and how
  eq?: Slot;                // equipped slot (only when carried)
  label?: string;           // custom name (heirlooms, letters…)
  worth?: number;           // true value multiplier for collectibles (hidden until appraised)
  appraised?: number;       // appraised value (local minor units) when known
  fake?: boolean;           // replica / counterfeit
  stolen?: string;          // incident id if stolen
  day?: number;             // medieval: day number when produced (for spoilage)
}

export interface Container { id: string; name: string; kind: string; cap: number }

export interface Room {
  id: string;
  place: string;
  name: string;
  kind: string;
  containers: Container[];
  searched: number;         // times searched
  found: number;            // hidden things already found here
}

export interface Place {
  id: string;
  kind: string;             // 'home' | 'shop' | 'market' | 'forest' | 'church' | 'mill' | …
  name: string;
  era: Era;
  ownerId?: string;
  country: string;
  city: string;
  rooms: string[];
  created: number;
  key?: string;             // what this place represents (e.g. home label) so it can be re-found
  plan?: FloorPlan;         // a floor plan, once someone has looked at one (src/engine/build.ts)
}

/** A room drawn on a floor plan. Cells are one metre square; f is the floor (-1 basement, 0 ground…). */
export interface PlanRoom { id: string; room?: string; kind: string; name: string; x: number; y: number; w: number; h: number; f: number; state: 'built' | 'planned' | 'building'; cost?: number; permit?: boolean; struct?: 'extension' | 'storey' | 'basement' | 'newbuild' }
export interface FloorPlan {
  plot: string; w: number; h: number;
  /** The house's original footprint; building outside it on the ground floor is an extension. */
  fx: number; fy: number; fw: number; fh: number;
  floors: number; max: number; basement: boolean; flat?: boolean; listed?: boolean;
  rooms: PlanRoom[];
  permits?: { y: number; ok: boolean }[];
  asset?: string;
}

export interface Shop {
  id: string;
  place: string;
  name: string;
  type: string;             // shop type id
  ownerId: string;
  cash: number;             // till + business account (local minor units)
  markup: number;           // 1 = list price
  rep: number;              // 0-100
  opened: number;
  restocked: number;        // year (modern) or day stamp (medieval)
  sales: number;            // lifetime sales (minor units)
  era: Era;
  country: string;
  city: string;
  closed?: number;
}

export interface Fact {
  id: string;
  about: string;            // person id the fact concerns
  kind: string;             // 'crime' | 'job' | 'love' | 'money' | 'health' | 'family' | …
  text: string;             // third-person sentence: "was caught shoplifting"
  y: number;
  pub: boolean;             // public knowledge (e.g. a conviction)
  knownBy: string[];        // who has learned it
  w: number;                // juiciness 1-10 (how fast it spreads)
}

export interface Pledge {
  id: string;
  from: string;             // who promised
  to: string;
  what: string;             // "to visit more often"
  kind: string;             // 'visit' | 'money' | 'quit' | 'time' | 'secret'
  amount?: number;
  made: number;
  due: number;              // year by which it must be kept
  state: 'open' | 'kept' | 'broken';
}

export interface TalkStat { n: number; last: number; topics: Record<string, number>; lastMood?: number }

export interface Incident {
  id: string;
  kind: string;             // 'theft' | 'burglary' | 'assault' | …
  y: number;
  perp: string;
  victim?: string;
  place?: string;
  items: string[];
  witnesses: string[];
  evidence: number;         // 0-100
  suspicion: number;        // 0-100 on the perpetrator
  state: 'open' | 'cold' | 'solved' | 'convicted' | 'acquitted';
  pub: boolean;
}

export interface Auction {
  id: string;
  house: string;
  kind: 'lot' | 'unit';
  title: string;
  y: number;
  items: string[];          // item ids held in 'u:<id>' until sold
  estimate: [number, number];
  reserve: number;
  start: number;
  bidders: { name: string; max: number; style: string }[];
  state: 'open' | 'sold' | 'unsold';
  price?: number;
  buyer?: string;
  fee?: number;
  hint?: string[];
  opened?: boolean;
  /** the person who consigned it, if not the house */
  seller?: string;
}

export interface World {
  items: Record<string, Item>;
  places: Record<string, Place>;
  rooms: Record<string, Room>;
  shops: Record<string, Shop>;
  facts: Fact[];
  pledges: Pledge[];
  talk: Record<string, TalkStat>;
  incidents: Incident[];
  auctions: Record<string, Auction>;
  homeOf: Record<string, string>;   // person id -> home place id
  cityShops: Record<string, string[]>; // 'country|city' -> shop ids
  trades: { y: number; d?: number; buyer: string; seller: string; item: string; qty: number; amt: number }[];
}

// ------------------------------------------------------------ Infinity Mode
export type CheatValue = boolean | number;
export interface Cheats {
  on: Record<string, CheatValue>;
  favs: string[];
  presets: { name: string; on: Record<string, CheatValue> }[];
  undo: { label: string; data: string }[];
  log: { y: number; t: string }[];
}

// ------------------------------------------------------------ Time Machine
export interface Snapshot {
  id: string;
  kind: 'year' | 'decade' | 'day' | 'named' | 'auto';
  label: string;
  branch: number;
  gen: number;
  year: number;
  day?: number;
  age: number;
  data: string;             // JSON of the state without chrono/journal/ledger
  jb: number;               // journal blocks at the time
  jl: number;               // lines in the last block
  led: string;              // recent ledger entries (JSON)
  journal?: string;         // full journal for snapshots from an earlier generation
}

export interface Chrono {
  snaps: Snapshot[];
  branch: number;
  branches: { id: number; from?: string; y: number; label: string }[];
  seq: number;
}
