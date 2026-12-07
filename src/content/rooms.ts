// Room types for floor plans: what they cost to build per square metre, what
// they add to a home's value, where they can go, what storage comes with them
// and what living with one does for you each year. Prices are US dollars.

export type FloorRule = 'any' | 'ground' | 'basement' | 'groundOrBasement' | 'top';
export interface RoomKindDef {
  id: string; name: string; emoji: string; color: string;
  /** Smallest and largest sensible size in square metres. */
  min: number; max: number;
  /** Building cost per m² (new build) and refit cost per m² (converting an existing room). */
  cost: number; refit: number;
  /** Share of the home's value per m² that a room like this adds. */
  value: number;
  floor: FloorRule;
  containers: [string, string, number][];
  /** A small yearly effect of living with this room. */
  perk?: { stat: 'fitness' | 'smarts' | 'happiness' | 'health' | 'stress'; n: number; text: string };
  /** Only shown for existing rooms (can't be built as a new type). */
  legacy?: boolean;
}

const C = {
  fridge: ['Fridge', 'fridge', 40] as [string, string, number], cupboards: ['Kitchen cupboards', 'cupboard', 60] as [string, string, number],
  wardrobe: ['Wardrobe', 'wardrobe', 80] as [string, string, number], drawers: ['Chest of drawers', 'drawers', 40] as [string, string, number],
  underbed: ['Under the bed', 'underbed', 30] as [string, string, number], shelves: ['Shelves', 'shelves', 50] as [string, string, number],
  cabinet: ['Bathroom cabinet', 'cabinet', 10] as [string, string, number], boxes: ['Storage boxes', 'boxes', 150] as [string, string, number],
  workbench: ['Workbench', 'bench', 120] as [string, string, number], desk: ['Desk drawers', 'desk', 15] as [string, string, number],
  safe: ['Wall safe', 'safe', 20] as [string, string, number], racks: ['Wine racks', 'racks', 300] as [string, string, number],
  rail: ['Clothes rails', 'wardrobe', 150] as [string, string, number], toybox: ['Toy box', 'boxes', 40] as [string, string, number],
  bookcases: ['Floor-to-ceiling bookcases', 'shelves', 200] as [string, string, number], lockers: ['Lockers', 'locker', 40] as [string, string, number],
  vault: ['Strongroom', 'safe', 80] as [string, string, number], trunk: ['Old trunk', 'trunk', 60] as [string, string, number],
};

export const ROOM_KINDS: RoomKindDef[] = [
  { id: 'bedroom', name: 'Bedroom', emoji: '🛏️', color: '#C9D8F5', min: 7, max: 100, cost: 2000, refit: 250, value: 1.05, floor: 'any', containers: [C.wardrobe, C.drawers, C.underbed] },
  { id: 'bathroom', name: 'Bathroom', emoji: '🛁', color: '#BFE7EC', min: 3, max: 20, cost: 3200, refit: 1400, value: 1.15, floor: 'any', containers: [C.cabinet] },
  { id: 'kitchen', name: 'Kitchen', emoji: '🍳', color: '#F8E1B5', min: 6, max: 80, cost: 3000, refit: 1500, value: 1.1, floor: 'groundOrBasement', containers: [C.fridge, C.cupboards] },
  { id: 'living', name: 'Living room', emoji: '🛋️', color: '#F5D0C5', min: 10, max: 150, cost: 1900, refit: 250, value: 1, floor: 'any', containers: [C.shelves] },
  { id: 'dining', name: 'Dining room', emoji: '🍽️', color: '#EED9C4', min: 9, max: 60, cost: 1900, refit: 250, value: 0.95, floor: 'ground', containers: [C.shelves] },
  { id: 'hall', name: 'Hall & stairs', emoji: '🚪', color: '#E4E2DA', min: 3, max: 120, cost: 1500, refit: 150, value: 0.7, floor: 'any', containers: [] },
  { id: 'study', name: 'Study', emoji: '🖋️', color: '#D7CCE8', min: 5, max: 30, cost: 1900, refit: 300, value: 0.95, floor: 'any', containers: [C.desk, C.shelves, C.safe], perk: { stat: 'smarts', n: 1, text: 'quiet hours in the study' } },
  { id: 'library', name: 'Library', emoji: '📚', color: '#CDBBA4', min: 12, max: 120, cost: 2200, refit: 600, value: 1, floor: 'any', containers: [C.bookcases, C.desk], perk: { stat: 'smarts', n: 1, text: 'evenings in the library' } },
  { id: 'nursery', name: 'Nursery', emoji: '🧸', color: '#F7D6E6', min: 7, max: 25, cost: 2000, refit: 300, value: 1, floor: 'any', containers: [C.toybox, C.drawers] },
  { id: 'playroom', name: 'Playroom', emoji: '🧩', color: '#FBE3A8', min: 9, max: 40, cost: 1900, refit: 250, value: 0.9, floor: 'any', containers: [C.toybox, C.shelves] },
  { id: 'gym', name: 'Home gym', emoji: '🏋️', color: '#C8E6C9', min: 9, max: 60, cost: 2100, refit: 700, value: 0.6, floor: 'any', containers: [], perk: { stat: 'fitness', n: 2, text: 'workouts in the home gym' } },
  { id: 'cinema', name: 'Home cinema', emoji: '🎬', color: '#B0B7C9', min: 12, max: 60, cost: 2600, refit: 1600, value: 0.7, floor: 'any', containers: [C.shelves], perk: { stat: 'happiness', n: 1, text: 'film nights in the cinema room' } },
  { id: 'games', name: 'Games room', emoji: '🎱', color: '#C5E1D4', min: 12, max: 60, cost: 2000, refit: 500, value: 0.75, floor: 'any', containers: [C.shelves], perk: { stat: 'happiness', n: 1, text: 'nights in the games room' } },
  { id: 'music', name: 'Music room', emoji: '🎹', color: '#E3CFF0', min: 9, max: 50, cost: 2300, refit: 900, value: 0.8, floor: 'any', containers: [C.shelves], perk: { stat: 'happiness', n: 1, text: 'playing in the music room' } },
  { id: 'studio_art', name: 'Art studio', emoji: '🎨', color: '#F9E0C7', min: 9, max: 50, cost: 2000, refit: 400, value: 0.85, floor: 'any', containers: [C.shelves, C.boxes], perk: { stat: 'stress', n: -2, text: 'painting in the studio' } },
  { id: 'dressing', name: 'Walk-in wardrobe', emoji: '👗', color: '#F3D9E4', min: 4, max: 25, cost: 2400, refit: 900, value: 0.9, floor: 'any', containers: [C.rail, C.drawers, C.safe] },
  { id: 'utility', name: 'Utility room', emoji: '🧺', color: '#DDE6EE', min: 3, max: 15, cost: 2000, refit: 600, value: 0.8, floor: 'groundOrBasement', containers: [C.cupboards] },
  { id: 'office', name: 'Home office', emoji: '💻', color: '#D3DFEA', min: 5, max: 30, cost: 1900, refit: 300, value: 0.95, floor: 'any', containers: [C.desk, C.shelves] },
  { id: 'conservatory', name: 'Conservatory', emoji: '🪴', color: '#D8EFC8', min: 8, max: 40, cost: 1700, refit: 300, value: 0.7, floor: 'ground', containers: [], perk: { stat: 'stress', n: -1, text: 'mornings in the conservatory' } },
  { id: 'garage', name: 'Garage', emoji: '🚗', color: '#D6D6D6', min: 14, max: 60, cost: 1100, refit: 300, value: 0.5, floor: 'ground', containers: [C.workbench, C.boxes] },
  { id: 'workshop', name: 'Workshop', emoji: '🔧', color: '#E0D2C0', min: 8, max: 50, cost: 1500, refit: 400, value: 0.6, floor: 'groundOrBasement', containers: [C.workbench, C.boxes] },
  { id: 'pool', name: 'Indoor pool', emoji: '🏊', color: '#9FD3F0', min: 30, max: 150, cost: 5500, refit: 4000, value: 0.8, floor: 'groundOrBasement', containers: [C.lockers], perk: { stat: 'health', n: 1, text: 'lengths in the pool' } },
  { id: 'sauna', name: 'Sauna & spa', emoji: '🧖', color: '#E8C9A8', min: 4, max: 30, cost: 4200, refit: 3000, value: 0.75, floor: 'any', containers: [C.lockers], perk: { stat: 'stress', n: -2, text: 'evenings in the sauna' } },
  { id: 'cellar', name: 'Wine cellar', emoji: '🍷', color: '#C7A8A8', min: 6, max: 60, cost: 2400, refit: 900, value: 0.65, floor: 'basement', containers: [C.racks, C.boxes] },
  { id: 'panic', name: 'Panic room', emoji: '🔒', color: '#B8B8C8', min: 4, max: 15, cost: 9000, refit: 7000, value: 0.4, floor: 'any', containers: [C.vault] },
  { id: 'attic', name: 'Loft storage', emoji: '📦', color: '#E6DCC8', min: 6, max: 60, cost: 900, refit: 200, value: 0.4, floor: 'top', containers: [C.boxes, C.trunk] },
  // existing rooms that the old homes were built with
  { id: 'cell', name: 'Cell', emoji: '🔒', color: '#CCCCCC', min: 4, max: 10, cost: 0, refit: 0, value: 0, floor: 'any', containers: [C.lockers], legacy: true },
  { id: 'garden', name: 'Garden', emoji: '🌳', color: '#CDEBC0', min: 10, max: 9999, cost: 0, refit: 0, value: 0, floor: 'ground', containers: [], legacy: true },
];
export const ROOM_KIND_BY_ID: Record<string, RoomKindDef> = Object.fromEntries(ROOM_KINDS.map((k) => [k.id, k]));
export const roomKind = (id: string): RoomKindDef => ROOM_KIND_BY_ID[id] ?? ROOM_KIND_BY_ID.living!;

/** How much room each kind of home has to build in. Cells are one metre square. */
export interface PlotDef { w: number; h: number; fw: number; fh: number; floors: number; max: number; flat?: boolean; listed?: boolean; basement?: boolean; none?: string }
export const PLOTS: Record<string, PlotDef> = {
  caravan: { w: 0, h: 0, fw: 0, fh: 0, floors: 0, max: 0, none: 'There’s no room to build on a caravan.' },
  houseboat: { w: 0, h: 0, fw: 0, fh: 0, floors: 0, max: 0, none: 'You can’t build on a houseboat.' },
  room: { w: 0, h: 0, fw: 0, fh: 0, floors: 0, max: 0, none: 'You rent this.' },
  studio: { w: 6, h: 6, fw: 6, fh: 6, floors: 1, max: 1, flat: true },
  flat1: { w: 8, h: 7, fw: 8, fh: 7, floors: 1, max: 1, flat: true },
  flat2: { w: 10, h: 8, fw: 10, fh: 8, floors: 1, max: 1, flat: true },
  apartment: { w: 8, h: 7, fw: 8, fh: 7, floors: 1, max: 1, flat: true },
  terrace: { w: 6, h: 16, fw: 6, fh: 9, floors: 2, max: 3 },
  cottage: { w: 12, h: 12, fw: 8, fh: 7, floors: 2, max: 2 },
  semi: { w: 10, h: 16, fw: 8, fh: 9, floors: 2, max: 3 },
  townhouse: { w: 7, h: 14, fw: 7, fh: 10, floors: 3, max: 4 },
  detached: { w: 16, h: 16, fw: 10, fh: 10, floors: 2, max: 3 },
  farmhouse: { w: 20, h: 18, fw: 12, fh: 10, floors: 2, max: 3 },
  beach: { w: 16, h: 14, fw: 12, fh: 9, floors: 2, max: 3 },
  penthouse: { w: 16, h: 12, fw: 16, fh: 12, floors: 1, max: 1, flat: true },
  mansion: { w: 28, h: 22, fw: 20, fh: 14, floors: 3, max: 3, basement: true },
  estate: { w: 32, h: 26, fw: 24, fh: 16, floors: 3, max: 4, basement: true },
  castle: { w: 32, h: 28, fw: 26, fh: 20, floors: 3, max: 4, listed: true, basement: true },
  // building plots bought empty
  plot_s: { w: 12, h: 14, fw: 0, fh: 0, floors: 0, max: 3 },
  plot_m: { w: 16, h: 18, fw: 0, fh: 0, floors: 0, max: 3 },
  plot_l: { w: 24, h: 22, fw: 0, fh: 0, floors: 0, max: 4 },
};
/** Empty building plots you can buy: size, and the land price in US dollars (scaled by country and era). */
export const PLOT_SALES = [
  { id: 'plot_s', name: 'Small building plot', m2: 168, usd: 90000 },
  { id: 'plot_m', name: 'Building plot', m2: 288, usd: 160000 },
  { id: 'plot_l', name: 'Large building plot', m2: 528, usd: 320000 },
];
/** Room weights when laying out an existing home that has never had a plan. */
export const LAYOUT_WEIGHT: Record<string, number> = { hall: 0.6, living: 1.6, kitchen: 1.1, bedroom: 1, bathroom: 0.5, attic: 1, garage: 1.2, cellar: 1, library: 1.4, study: 0.8, cell: 1 };
