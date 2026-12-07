// Medieval Life data: an English open-field village c. 1340. Quantities and
// prices are period estimates (see docs/ECONOMY_SOURCES.md for sources and
// confidence). Money is in pence; the engine counts farthings.

export interface CropDef {
  id: string; name: string; seed: string; sheaf: string; grain: string;
  sow: [number, number];   // day-of-year window
  days: number;            // growing days to ripeness in decent weather
  seedPerAcre: number;     // pecks (or pouches for garden crops)
  yieldPerAcre: number;    // pecks of grain (or units for garden crops)
  kind: 'winter' | 'spring' | 'garden';
  fert: number;            // change to soil fertility per crop (legumes restore)
}

export const CROPS: CropDef[] = [
  { id: 'wheat', name: 'Wheat', seed: 'm_seed_wheat', sheaf: 'm_sheaf_wheat', grain: 'm_wheat', sow: [273, 335], days: 230, seedPerAcre: 8, yieldPerAcre: 40, kind: 'winter', fert: -10 },
  { id: 'rye', name: 'Rye', seed: 'm_seed_rye', sheaf: 'm_sheaf_rye', grain: 'm_rye', sow: [258, 320], days: 220, seedPerAcre: 8, yieldPerAcre: 44, kind: 'winter', fert: -8 },
  { id: 'barley', name: 'Barley', seed: 'm_seed_barley', sheaf: 'm_sheaf_barley', grain: 'm_barley', sow: [60, 130], days: 125, seedPerAcre: 16, yieldPerAcre: 56, kind: 'spring', fert: -9 },
  { id: 'oats', name: 'Oats', seed: 'm_seed_oats', sheaf: 'm_sheaf_oats', grain: 'm_oats', sow: [55, 125], days: 135, seedPerAcre: 16, yieldPerAcre: 48, kind: 'spring', fert: -7 },
  { id: 'peas', name: 'Peas', seed: 'm_seed_peas', sheaf: 'm_sheaf_peas', grain: 'm_peas', sow: [45, 115], days: 140, seedPerAcre: 12, yieldPerAcre: 32, kind: 'spring', fert: 6 },
  { id: 'kale', name: 'Kale & cabbage', seed: 'm_seed_kale', sheaf: 'm_cabbage', grain: 'm_cabbage', sow: [70, 160], days: 110, seedPerAcre: 4, yieldPerAcre: 900, kind: 'garden', fert: -6 },
  { id: 'onions', name: 'Onions', seed: 'm_seed_onion', sheaf: 'm_onions', grain: 'm_onions', sow: [70, 120], days: 140, seedPerAcre: 6, yieldPerAcre: 400, kind: 'garden', fert: -5 },
  { id: 'leeks', name: 'Leeks', seed: 'm_seed_leek', sheaf: 'm_leeks', grain: 'm_leeks', sow: [75, 140], days: 150, seedPerAcre: 4, yieldPerAcre: 600, kind: 'garden', fert: -5 },
  { id: 'flax', name: 'Flax', seed: 'm_seed_flax', sheaf: 'm_flax', grain: 'm_flax', sow: [90, 140], days: 100, seedPerAcre: 4, yieldPerAcre: 60, kind: 'garden', fert: -8 },
];
export const CROP: Record<string, CropDef> = Object.fromEntries(CROPS.map((c) => [c.id, c]));

/** Food value of household stores, in "meal points" (an adult needs ~70 a day). */
export const FOOD_POINTS: Record<string, number> = {
  // 1 point ≈ 36 kcal; an adult doing field work needs about 70 points (≈2,500 kcal) a day
  m_wheat: 625, m_rye: 600, m_barley: 530, m_oats: 450, m_peas: 625, m_beans: 600, m_flour: 640, m_maslin: 620,
  m_bread: 30, m_white_bread: 28, m_pottage: 35, m_cheese: 50, m_soft_cheese: 30, m_butter: 90, m_eggs: 25, m_bacon: 830,
  m_salt_pork: 55, m_fish: 17, m_herring: 66, m_rabbit: 33, m_venison: 250, m_cabbage: 8, m_kale: 6, m_onions: 20, m_leeks: 10,
  m_apples: 64, m_pears: 60, m_fowl: 45, m_goose: 330, m_berries: 11, m_nuts: 170, m_mushrooms: 6, m_milk: 70, m_honey: 40,
  m_small_ale: 0, m_ale: 0,
};
/** Raw stores need cooking (fuel) before the household can eat them. */
export const NEEDS_COOKING = new Set(['m_fowl', 'm_goose', 'm_wheat', 'm_rye', 'm_barley', 'm_oats', 'm_peas', 'm_beans', 'm_flour', 'm_maslin', 'm_bacon', 'm_salt_pork', 'm_fish', 'm_herring', 'm_rabbit', 'm_venison', 'm_kale', 'm_leeks']);

export interface SpeciesDef {
  id: string; name: string; plural: string; price: number; life: number; // years
  product?: { item: string; perDay: number; season: [number, number]; verb: string; hours: number; note: string };
  shear?: { item: string; doy: [number, number] };
  winterFeed: number;      // trusses of hay per week in winter (0 = forages)
  work?: 'plough' | 'cart';
  litter: [number, number];
  birthChance: number;     // per spring for an adult female
  meat?: { items: [string, number][]; note: string };
}
export const SPECIES: SpeciesDef[] = [
  { id: 'hen', name: 'Hen', plural: 'Hens', price: 1, life: 6, product: { item: 'm_eggs', perDay: 0.45, season: [45, 260], verb: 'Collect eggs', hours: 0.25, note: 'Hens lay well from late winter to early autumn.' }, winterFeed: 0, litter: [3, 6], birthChance: 0.25, meat: { items: [['m_fowl', 1]], note: 'An old hen went into the pot.' } },
  { id: 'goose', name: 'Goose', plural: 'Geese', price: 3, life: 12, winterFeed: 0, litter: [3, 5], birthChance: 0.4, meat: { items: [['m_goose', 1]], note: 'Roast goose for the feast.' } },
  { id: 'cow', name: 'Cow', plural: 'Cows', price: 120, life: 16, product: { item: 'm_milk', perDay: 1, season: [90, 290], verb: 'Milk the cow', hours: 0.75, note: 'A cow gives milk for most of the year after calving.' }, winterFeed: 3, litter: [1, 1], birthChance: 0.65, meat: { items: [['m_salt_pork', 120], ['m_hide', 1]], note: 'The beast was slaughtered and salted down for the winter.' } },
  { id: 'ox', name: 'Ox', plural: 'Oxen', price: 156, life: 14, winterFeed: 3, work: 'plough', litter: [1, 1], birthChance: 0, meat: { items: [['m_salt_pork', 140], ['m_hide', 1]], note: 'The old ox was slaughtered at Martinmas.' } },
  { id: 'horse', name: 'Horse', plural: 'Horses', price: 160, life: 22, winterFeed: 3, work: 'cart', litter: [1, 1], birthChance: 0.4 },
  { id: 'ewe', name: 'Sheep', plural: 'Sheep', price: 18, life: 10, shear: { item: 'm_fleece', doy: [150, 190] }, winterFeed: 1, litter: [1, 2], birthChance: 0.85, meat: { items: [['m_salt_pork', 25]], note: 'Mutton for the household.' } },
  { id: 'goat', name: 'Goat', plural: 'Goats', price: 12, life: 12, product: { item: 'm_milk', perDay: 0.3, season: [80, 300], verb: 'Milk the goat', hours: 0.4, note: 'Goats give a little milk.' }, winterFeed: 1, litter: [1, 2], birthChance: 0.8 },
  { id: 'pig', name: 'Pig', plural: 'Pigs', price: 30, life: 8, winterFeed: 0, litter: [4, 8], birthChance: 0.75, meat: { items: [['m_bacon', 2], ['m_salt_pork', 30]], note: 'At Martinmas the pig was killed and salted — bacon and salt pork to last the winter.' } },
];
export const SPECIES_BY_ID: Record<string, SpeciesDef> = Object.fromEntries(SPECIES.map((x) => [x.id, x]));

export interface Recipe {
  id: string; name: string; group: string;
  inputs: [string, number][]; out: [string, number];
  tool?: string;            // item tag required
  skill: string; hours: number; place?: string; // 'home' etc.
  note: string;
}
export const RECIPES: Recipe[] = [
  { id: 'pottage', name: 'Cook a pot of pottage', group: 'Kitchen', inputs: [['m_oats', 1], ['m_kale', 1], ['m_firewood', 1]], out: ['m_pottage', 10], tool: 'cook', skill: 'cooking', hours: 1.5, place: 'home', note: 'Oats and greens simmered over the hearth.' },
  { id: 'pottage_peas', name: 'Cook pease pottage', group: 'Kitchen', inputs: [['m_peas', 1], ['m_onions', 1], ['m_firewood', 1]], out: ['m_pottage', 12], tool: 'cook', skill: 'cooking', hours: 2, place: 'home', note: 'Thick pease pottage with onions.' },
  { id: 'bread', name: 'Bake bread', group: 'Kitchen', inputs: [['m_flour', 1], ['m_firewood', 2]], out: ['m_bread', 15], skill: 'cooking', hours: 3, place: 'home', note: 'Coarse loaves baked in the embers.' },
  { id: 'maslin_bread', name: 'Bake maslin bread', group: 'Kitchen', inputs: [['m_maslin', 1], ['m_firewood', 2]], out: ['m_bread', 14], skill: 'cooking', hours: 3, place: 'home', note: 'Mixed wheat-and-rye bread.' },
  { id: 'quern', name: 'Grind wheat with the hand quern', group: 'Kitchen', inputs: [['m_wheat', 1]], out: ['m_flour', 1], tool: 'grind', skill: 'milling', hours: 2, place: 'home', note: 'Slow, back-breaking grinding — the lord prefers you pay his miller.' },
  { id: 'maslin', name: 'Grind maslin (wheat & rye)', group: 'Kitchen', inputs: [['m_wheat', 1], ['m_rye', 1]], out: ['m_maslin', 2], tool: 'grind', skill: 'milling', hours: 4, place: 'home', note: 'Wheat and rye ground together.' },
  { id: 'malt', name: 'Malt barley', group: 'Brewing', inputs: [['m_barley', 2]], out: ['m_malt', 2], skill: 'brewing', hours: 3, place: 'home', note: 'Steeped, sprouted and dried on the hearth.' },
  { id: 'ale', name: 'Brew ale', group: 'Brewing', inputs: [['m_malt', 2], ['m_firewood', 2]], out: ['m_ale', 8], tool: 'brew', skill: 'brewing', hours: 6, place: 'home', note: 'A brewing of ale — it keeps only a few days.' },
  { id: 'cheese', name: 'Make cheese', group: 'Dairy', inputs: [['m_milk', 4], ['m_salt', 1]], out: ['m_cheese', 3], tool: 'dairy', skill: 'dairy', hours: 3, place: 'home', note: 'Curds pressed into a hard cheese that will keep for months.' },
  { id: 'soft_cheese', name: 'Make soft cheese', group: 'Dairy', inputs: [['m_milk', 2]], out: ['m_soft_cheese', 2], skill: 'dairy', hours: 1.5, place: 'home', note: 'A soft cheese for eating this week.' },
  { id: 'butter', name: 'Churn butter', group: 'Dairy', inputs: [['m_milk', 4]], out: ['m_butter', 1], tool: 'dairy', skill: 'dairy', hours: 2, place: 'home', note: 'Churned until the butter came.' },
  { id: 'thresh', name: 'Thresh a peck of wheat', group: 'Barn', inputs: [['m_sheaf_wheat', 1]], out: ['m_wheat', 1], tool: 'thresh', skill: 'farming', hours: 1, place: 'home', note: 'Flail, then winnow.' },
  { id: 'thresh_rye', name: 'Thresh rye', group: 'Barn', inputs: [['m_sheaf_rye', 1]], out: ['m_rye', 1], tool: 'thresh', skill: 'farming', hours: 1, place: 'home', note: 'Flail, then winnow.' },
  { id: 'thresh_barley', name: 'Thresh barley', group: 'Barn', inputs: [['m_sheaf_barley', 1]], out: ['m_barley', 1], tool: 'thresh', skill: 'farming', hours: 0.8, place: 'home', note: 'Flail, then winnow.' },
  { id: 'thresh_oats', name: 'Thresh oats', group: 'Barn', inputs: [['m_sheaf_oats', 1]], out: ['m_oats', 1], tool: 'thresh', skill: 'farming', hours: 0.7, place: 'home', note: 'Flail, then winnow.' },
  { id: 'thresh_peas', name: 'Thresh peas', group: 'Barn', inputs: [['m_sheaf_peas', 1]], out: ['m_peas', 1], tool: 'thresh', skill: 'farming', hours: 0.8, place: 'home', note: 'The haulm beaten until the peas came free.' },
  { id: 'spin', name: 'Spin wool into yarn', group: 'Textiles', inputs: [['m_fleece', 1]], out: ['m_yarn', 1], tool: 'spin', skill: 'spinning', hours: 6, note: 'Distaff and spindle — work for any spare hour.' },
  { id: 'flax_thread', name: 'Spin flax into thread', group: 'Textiles', inputs: [['m_flax', 1]], out: ['m_linen_thread', 3], tool: 'spin', skill: 'spinning', hours: 5, note: 'Retted, scutched and spun.' },
  { id: 'weave', name: 'Weave russet cloth', group: 'Textiles', inputs: [['m_yarn', 2]], out: ['m_russet', 1], tool: 'weave', skill: 'weaving', hours: 5, place: 'home', note: 'An ell of coarse russet.' },
  { id: 'tunic', name: 'Sew a tunic', group: 'Textiles', inputs: [['m_russet', 3], ['m_linen_thread', 1]], out: ['m_tunic', 1], tool: 'sew', skill: 'sewing', hours: 8, note: 'A plain woollen tunic.' },
  { id: 'hood', name: 'Sew a hood', group: 'Textiles', inputs: [['m_russet', 1], ['m_linen_thread', 1]], out: ['m_hood', 1], tool: 'sew', skill: 'sewing', hours: 3, note: 'A warm hood for winter.' },
  { id: 'hose', name: 'Sew hose', group: 'Textiles', inputs: [['m_russet', 1], ['m_linen_thread', 1]], out: ['m_hose', 1], tool: 'sew', skill: 'sewing', hours: 3, note: 'Woollen hose.' },
  { id: 'mittens', name: 'Knit mittens', group: 'Textiles', inputs: [['m_yarn', 1]], out: ['m_mittens', 1], skill: 'spinning', hours: 3, note: 'Warm mittens.' },
  { id: 'basket', name: 'Weave a basket', group: 'Crafts', inputs: [['m_willow', 1]], out: ['m_basket', 1], skill: 'crafts', hours: 3, note: 'A sturdy wicker basket.' },
  { id: 'hurdle', name: 'Make a wattle hurdle', group: 'Crafts', inputs: [['m_hazel_rods', 2]], out: ['m_hurdle', 1], tool: 'chop', skill: 'crafts', hours: 4, note: 'For fencing the croft or mending a wall.' },
  { id: 'bowls', name: 'Carve wooden bowls', group: 'Crafts', inputs: [['m_firewood', 1]], out: ['m_bowl', 2], tool: 'cut', skill: 'carpentry', hours: 3, note: 'Two plain bowls.' },
  { id: 'spoons', name: 'Carve spoons', group: 'Crafts', inputs: [['m_firewood', 1]], out: ['m_spoon', 4], tool: 'cut', skill: 'carpentry', hours: 2, note: 'Four wooden spoons.' },
  { id: 'rope', name: 'Twist rope', group: 'Crafts', inputs: [['m_flax', 2]], out: ['m_rope', 1], skill: 'crafts', hours: 4, note: 'Rope for the cart and byre.' },
  { id: 'salve', name: 'Make a herbal salve', group: 'Crafts', inputs: [['m_herbs', 2], ['m_butter', 1]], out: ['m_herbal_salve', 3], skill: 'herblore', hours: 2, place: 'home', note: 'Comfrey and plantain in butter. Folk remedy — it soothes, it does not cure.' },
  { id: 'candles', name: 'Dip tallow candles', group: 'Crafts', inputs: [['m_salt_pork', 2]], out: ['m_tallow_candle', 1], skill: 'crafts', hours: 2, place: 'home', note: 'Rendered fat, dipped wicks.' },
];
export const RECIPE: Record<string, Recipe> = Object.fromEntries(RECIPES.map((r) => [r.id, r]));

/** Market goods: base price (pence per unit) and the stock a village market carries. */
export const GOODS: Record<string, { base: number; target: number; season?: (doy: number) => number }> = {
  m_wheat: { base: 2, target: 160, season: (d) => (d > 150 && d < 220 ? 1.35 : d > 230 && d < 300 ? 0.8 : 1) },
  m_rye: { base: 1.5, target: 80, season: (d) => (d > 150 && d < 220 ? 1.3 : 1) },
  m_barley: { base: 1.25, target: 120, season: (d) => (d > 150 && d < 230 ? 1.25 : d > 240 && d < 300 ? 0.85 : 1) },
  m_oats: { base: 0.75, target: 120 }, m_peas: { base: 1.25, target: 80 }, m_beans: { base: 1, target: 50 },
  m_flour: { base: 2.5, target: 40 }, m_malt: { base: 1.5, target: 40 },
  m_seed_wheat: { base: 2.25, target: 60 }, m_seed_barley: { base: 1.5, target: 80 }, m_seed_oats: { base: 1, target: 80 }, m_seed_peas: { base: 1.5, target: 60 }, m_seed_rye: { base: 1.75, target: 40 },
  m_seed_kale: { base: 1, target: 20 }, m_seed_onion: { base: 1, target: 20 }, m_seed_leek: { base: 1, target: 15 }, m_seed_flax: { base: 2, target: 10 },
  m_bread: { base: 0.25, target: 120 }, m_ale: { base: 1, target: 60 }, m_small_ale: { base: 0.5, target: 60 },
  m_cheese: { base: 0.75, target: 50 }, m_butter: { base: 1, target: 25 }, m_eggs: { base: 1, target: 40, season: (d) => (d < 45 || d > 280 ? 1.8 : 0.8) },
  m_milk: { base: 0.5, target: 20 }, m_salt: { base: 0.25, target: 80 }, m_herring: { base: 1, target: 60, season: (d) => (d > 40 && d < 100 ? 1.3 : 1) },
  m_bacon: { base: 12, target: 6 }, m_salt_pork: { base: 0.75, target: 60 }, m_honey: { base: 1, target: 12 },
  m_onions: { base: 1, target: 30 }, m_cabbage: { base: 0.25, target: 60 }, m_kale: { base: 0.25, target: 40 }, m_leeks: { base: 0.5, target: 30 }, m_garlic: { base: 0.5, target: 20 }, m_apples: { base: 1, target: 30, season: (d) => (d > 250 && d < 320 ? 0.7 : 1.4) },
  m_firewood: { base: 0.25, target: 200, season: (d) => (d < 60 || d > 300 ? 1.5 : 0.9) }, m_hay: { base: 1, target: 80, season: (d) => (d < 90 || d > 320 ? 1.6 : d > 170 && d < 230 ? 0.6 : 1) }, m_straw: { base: 0.5, target: 80 },
  m_fleece: { base: 2, target: 30, season: (d) => (d > 150 && d < 200 ? 0.8 : 1.1) }, m_yarn: { base: 3, target: 15 }, m_russet: { base: 8, target: 20 }, m_linen: { base: 3, target: 20 }, m_linen_thread: { base: 1, target: 30 },
  m_tallow_candle: { base: 1.5, target: 20 }, m_rushlights: { base: 0.25, target: 30 }, m_shoes: { base: 5, target: 10 }, m_hood: { base: 6, target: 6 }, m_hose: { base: 8, target: 6 }, m_tunic: { base: 24, target: 4 }, m_kirtle: { base: 30, target: 3 }, m_cloak: { base: 36, target: 2 }, m_mittens: { base: 2, target: 8 }, m_straw_hat: { base: 1, target: 8 }, m_shirt: { base: 6, target: 6 }, m_apron: { base: 3, target: 6 }, m_coif: { base: 2, target: 6 },
  m_needle: { base: 0.5, target: 20 }, m_spindle: { base: 0.5, target: 10 }, m_sickle: { base: 2, target: 6 }, m_knife: { base: 2, target: 8 }, m_hoe: { base: 2, target: 4 }, m_spade: { base: 3, target: 4 }, m_flail: { base: 1, target: 4 }, m_rake: { base: 1, target: 4 }, m_pitchfork: { base: 2, target: 4 },
  m_earthen_pot: { base: 0.5, target: 10 }, m_bowl: { base: 0.25, target: 20 }, m_spoon: { base: 0.1, target: 30 }, m_cup: { base: 0.25, target: 20 }, m_bucket: { base: 2, target: 6 }, m_basket: { base: 0.5, target: 10 }, m_rope: { base: 2, target: 10 }, m_sack: { base: 1, target: 12 },
  m_willow: { base: 0.5, target: 20 }, m_hazel_rods: { base: 0.5, target: 20 }, m_thatch: { base: 0.5, target: 30 }, m_clay: { base: 0.25, target: 30 }, m_nails: { base: 1, target: 10 }, m_hurdle: { base: 2, target: 10 },
};
/** Extra goods only the town market and its shops carry. */
export const TOWN_GOODS: Record<string, { base: number; target: number }> = {
  m_white_bread: { base: 0.5, target: 40 }, m_wine: { base: 4, target: 20 }, m_pepper: { base: 1, target: 20 }, m_brass_pot: { base: 18, target: 4 }, m_pan: { base: 6, target: 5 },
  m_scythe: { base: 7, target: 4 }, m_axe: { base: 6, target: 5 }, m_billhook: { base: 3, target: 5 }, m_mattock: { base: 4, target: 3 }, m_whetstone: { base: 0.5, target: 10 }, m_saw: { base: 6, target: 3 }, m_hammer: { base: 2, target: 5 }, m_auger: { base: 3, target: 3 },
  m_longbow: { base: 18, target: 3 }, m_arrows: { base: 12, target: 4 }, m_jack: { base: 40, target: 2 },
  m_plough: { base: 30, target: 2 }, m_harrow: { base: 8, target: 2 }, m_cart: { base: 72, target: 1 }, m_wheelbarrow: { base: 6, target: 2 }, m_quern: { base: 12, target: 2 }, m_churn: { base: 4, target: 3 }, m_cheese_press: { base: 6, target: 2 }, m_brewing_vat: { base: 12, target: 2 }, m_loom: { base: 24, target: 1 }, m_shears: { base: 4, target: 4 }, m_fishing_line: { base: 1, target: 6 }, m_fish_trap: { base: 2, target: 4 },
  m_blanket: { base: 12, target: 4 }, m_feather_bed: { base: 30, target: 2 }, m_straw_mattress: { base: 3, target: 5 }, m_chest: { base: 12, target: 2 }, m_barrel: { base: 6, target: 4 }, m_boots: { base: 14, target: 4 }, m_belt: { base: 3, target: 6 }, m_brooch: { base: 12, target: 3 }, m_rosary: { base: 2, target: 5 },
  m_iron: { base: 1, target: 40 }, m_leather: { base: 24, target: 4 }, m_hide: { base: 18, target: 4 }, m_timber: { base: 6, target: 10 }, m_charcoal: { base: 3, target: 10 }, m_peat: { base: 0.25, target: 30 }, m_fine_gown: { base: 480, target: 1 }, m_psalter: { base: 240, target: 1 }, m_silver_cup: { base: 120, target: 1 },
};

/** Feasts and quarter days (fixed approximations; Easter set to its 1340s average). */
export const CALENDAR: { doy: number; name: string; kind: 'quarter' | 'feast' | 'holy' }[] = [
  { doy: 5, name: 'Twelfth Night', kind: 'feast' }, { doy: 32, name: 'Candlemas', kind: 'holy' },
  { doy: 83, name: 'Lady Day (rent due)', kind: 'quarter' }, { doy: 105, name: 'Easter', kind: 'feast' },
  { doy: 120, name: 'May Day', kind: 'feast' }, { doy: 154, name: 'Whitsun', kind: 'feast' },
  { doy: 174, name: 'Midsummer (rent due)', kind: 'quarter' }, { doy: 212, name: 'Lammas — first loaf', kind: 'feast' },
  { doy: 271, name: 'Michaelmas (rent due)', kind: 'quarter' }, { doy: 314, name: 'Martinmas — slaughter time', kind: 'holy' },
  { doy: 358, name: 'Christmas (rent due)', kind: 'quarter' },
];

export interface MedPlace { id: string; name: string; travel: number; desc: string; art: string }
export const MED_PLACES: MedPlace[] = [
  { id: 'home', name: 'Your cottage', travel: 0, desc: 'A cruck-framed cottage of wattle and daub under thatch: one hall with the hearth, a chamber, the byre at the end.', art: 'cottage' },
  { id: 'fields', name: 'The open fields', travel: 0.3, desc: 'Three great fields divided into strips. Yours are scattered among your neighbours’.', art: 'fields' },
  { id: 'green', name: 'The village green', travel: 0.15, desc: 'The heart of the village. On Thursdays the market stalls go up here.', art: 'green' },
  { id: 'church', name: 'St Mary’s church', travel: 0.2, desc: 'Flint and stone, older than anyone remembers. The priest keeps the tithe barn beside it.', art: 'church' },
  { id: 'mill', name: 'The lord’s mill', travel: 0.3, desc: 'A water mill on the brook. Tenants must grind here and the miller keeps a sixteenth.', art: 'mill' },
  { id: 'smithy', name: 'The smithy', travel: 0.15, desc: 'Hot, loud and smelling of charcoal. The smith mends ploughshares and sells iron tools.', art: 'smithy' },
  { id: 'alehouse', name: 'The alehouse', travel: 0.15, desc: 'A cottage with an ale-stake over the door. Gossip flows as freely as the ale.', art: 'alehouse' },
  { id: 'manor', name: 'The manor house', travel: 0.4, desc: 'The lord’s hall and the court where the steward collects rents and hears disputes.', art: 'manor' },
  { id: 'forest', name: 'The wood', travel: 0.6, desc: 'Oak and hazel coppice. Fallen wood may be gathered; the deer and coneys belong to the lord.', art: 'forest' },
  { id: 'river', name: 'The brook', travel: 0.3, desc: 'Clean water, washing stones and a few trout under the willows.', art: 'river' },
  { id: 'town', name: 'Kingsford market town', travel: 3, desc: 'A chartered market town three hours’ walk away, with shops, merchants and a daily market.', art: 'town' },
];
export const MED_PLACE: Record<string, MedPlace> = Object.fromEntries(MED_PLACES.map((x) => [x.id, x]));

export const TRADES = ['Miller', 'Smith', 'Alewife', 'Reeve', 'Priest', 'Ploughman', 'Shepherd', 'Carpenter', 'Thatcher', 'Weaver', 'Cottar', 'Hayward', 'Baker', 'Carter'];
