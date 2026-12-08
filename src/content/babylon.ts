// Old Babylon from 1792 BC: the year Hammurabi, son of Sin-muballit, took the throne
// of a small city on the Euphrates. Ahead: Uruk and Isin, the war with Elam, Larsa and
// old Rim-Sin, Eshnunna, Mari, the stele of the laws, Samsu-iluna and the revolt of the
// south, the Kassites, the Sealand, the misharum edicts, the Venus tablet — and the
// Hittites in 1595 BC. Money: silver by weight, counted in grains (a hundred and eighty
// to the shekel, sixty shekels to the mina); a shekel bought a gur of barley.

/** Years are stored as on the calendar (1 BC = 0, 2 BC = −1); this turns “1792 BC” into one. */
export const BC = (n: number): number => 1 - n;
export const SH = (n: number): number => Math.round(n * 180);
export const BB_START = BC(1792);
export const BB_C = 'babylon1792';
export const BABYLON = 'Babylon';
export const SIPPAR = 'Sippar';
export const LARSA = 'Larsa';
export const VILLAGE = 'a village on the Euphrates';

export type BbClass = 'awilum' | 'mushkenum' | 'wardum' | 'tamkarum' | 'scribe';
export const BB_CLASS_NAME: Record<BbClass, string> = {
  awilum: 'A family of awilum — free landowners, a house of baked brick, and a field by the canal',
  mushkenum: 'A family of mushkenum — commoners, farming the palace’s land in return for service',
  wardum: 'A slave family of a merchant’s house — the slave-mark in your hair, and a price of twenty shekels',
  tamkarum: 'A merchant family — the king’s tamkarum, with silver out on loan and caravans to Mari and Susa',
  scribe: 'A scribe’s family — clay, reeds, and the house of tablets',
};
export type BbFaith = 'marduk' | 'shamash' | 'ishtar' | 'sin' | 'enlil';
export const BB_FAITH_NAME: Record<BbFaith, string> = { marduk: 'Marduk of Babylon', shamash: 'Shamash, the sun and the judge', ishtar: 'Ishtar, the lady of love and war', sin: 'Sin, the moon', enlil: 'Enlil of Nippur' };

export const RULERS: { name: string; from: number }[] = [
  { name: 'Hammurabi', from: BC(1792) }, { name: 'Samsu-iluna', from: BC(1749) }, { name: 'Abi-eshuh', from: BC(1711) }, { name: 'Ammi-ditana', from: BC(1683) },
  { name: 'Ammi-saduqa', from: BC(1646) }, { name: 'Samsu-ditana', from: BC(1625) }, { name: 'The Kassite kings', from: BC(1594) },
];
export function rulerOf(y: number): string { let n = RULERS[0]!.name; for (const p of RULERS) if (y >= p.from) n = p.name; return n; }
export const conquered = (y: number): boolean => y >= BC(1763);

export type BbFx = 'misharum' | 'larsa' | 'mari' | 'flood' | 'stele' | 'revolt' | 'nippur' | 'sack';
export interface BbChronicle { id: string; y: number; text: string; tone: 'good' | 'bad' | 'neutral'; fx?: BbFx }
export const BB_CHRONICLE: BbChronicle[] = [
  { id: 'accession', y: BC(1792), tone: 'neutral', text: 'Old Sin-muballit has handed the throne to his son Hammurabi. Babylon is one kingdom among many: Larsa in the south under old Rim-Sin, Eshnunna to the east, Mari up the river, and Shamshi-Adad of Assyria greater than all of them.' },
  { id: 'justice', y: BC(1791), tone: 'good', fx: 'misharum', text: 'The king has “established justice in the land”: a misharum. Debts of barley and silver are cancelled, and those sold for debt go home to their families.' },
  { id: 'uruk', y: BC(1786), tone: 'good', text: 'The king’s army has taken Uruk and Isin from Rim-Sin of Larsa.' },
  { id: 'canal', y: BC(1784), tone: 'good', text: 'A new canal, called “Hammurabi-is-abundance”, has been dug — water for fields that have never had it.' },
  { id: 'shamshiadad', y: BC(1776), tone: 'neutral', text: 'Shamshi-Adad, the great king of Assyria, is dead. His sons are weak, and Zimri-Lim has taken back his father’s throne at Mari.' },
  { id: 'elam', y: BC(1765), tone: 'bad', text: 'The Elamites have come down from Susa, taken Eshnunna, and are besieging cities on the Tigris. The sukkalmah of Elam writes to the kings as if they were his sons.' },
  { id: 'elamdefeat', y: BC(1764), tone: 'good', text: 'With Zimri-Lim’s soldiers from Mari beside our own, the king has beaten Elam and its allies. The Elamites have gone home to Susa.' },
  { id: 'larsa', y: BC(1763), tone: 'good', fx: 'larsa', text: 'Larsa has fallen after a siege of six months: the king dammed the river above the city. Old Rim-Sin, who reigned for sixty years, is a prisoner. All of Sumer belongs to Babylon.' },
  { id: 'eshnunna', y: BC(1762), tone: 'good', text: 'The armies of Eshnunna, Subartu and Gutium are beaten.' },
  { id: 'mari', y: BC(1761), tone: 'neutral', fx: 'mari', text: 'Mari has been taken — Zimri-Lim, who fought beside us against Elam. The scribes are carrying off his letters.' },
  { id: 'marifire', y: BC(1759), tone: 'bad', text: 'The king has had the walls of Mari pulled down and the palace burned — the palace of three hundred rooms that kings travelled across the desert to see.' },
  { id: 'eshflood', y: BC(1755), tone: 'neutral', fx: 'flood', text: 'The king has let loose the waters on Eshnunna, and the city is drowned.' },
  { id: 'stele', y: BC(1754), tone: 'good', fx: 'stele', text: 'A stele of black stone, taller than a man, has been set up in the Esagila: the king before Shamash, and below them the laws — so that the wronged man may come and read his case, and his heart be at rest.' },
  { id: 'death', y: BC(1750), tone: 'neutral', text: 'Hammurabi, king of the four quarters of the world, is dead. His son Samsu-iluna has proclaimed a misharum.' },
  { id: 'misharum2', y: BC(1749), tone: 'good', fx: 'misharum', text: 'Samsu-iluna’s misharum: debts cancelled, and the sold go home.' },
  { id: 'kassites', y: BC(1741), tone: 'bad', text: 'A people from the mountains, the Kassites, have come down into the land. The king has driven their army back.' },
  { id: 'rimsin', y: BC(1740), tone: 'bad', fx: 'revolt', text: 'The south has risen: a new Rim-Sin is king in Larsa, and Ur, Uruk and Isin are with him.' },
  { id: 'urwalls', y: BC(1739), tone: 'bad', text: 'The revolt is crushed. The king has pulled down the walls of Ur and Uruk.' },
  { id: 'sealand', y: BC(1732), tone: 'bad', text: 'In the marshes of the south a man called Iluma-ilum calls himself king of the Sealand, and the southern cities are going over to him.' },
  { id: 'nippur', y: BC(1720), tone: 'bad', fx: 'nippur', text: 'The south is emptying. The canals have silted, the fields are salt, and the priests and scribes of Nippur are leaving for the north with their tablets.' },
  { id: 'abieshuh', y: BC(1711), tone: 'neutral', text: 'Samsu-iluna is dead after thirty-eight years. His son Abi-eshuh is king.' },
  { id: 'dam', y: BC(1705), tone: 'neutral', text: 'The king has dammed the Tigris to trap Iluma-ilum of the Sealand. Iluma-ilum got away.' },
  { id: 'ammiditana', y: BC(1683), tone: 'neutral', text: 'Ammi-ditana is king — a builder of temples, and a man for peace.' },
  { id: 'edict', y: BC(1646), tone: 'good', fx: 'misharum', text: 'King Ammi-saduqa has raised the golden torch for the land: a misharum. Arrears to the palace are forgiven, debts of barley cancelled, and every free man or woman sold for debt goes free.' },
  { id: 'venus', y: BC(1639), tone: 'neutral', text: 'The diviners of the king are writing down the rising and setting of the star of Ishtar every night, year after year, on tablets.' },
  { id: 'samsuditana', y: BC(1625), tone: 'neutral', text: 'Samsu-ditana is king. The Kassites hold the land up the river, and the Sealand holds the south.' },
  { id: 'hittites', y: BC(1595), tone: 'bad', fx: 'sack', text: 'The Hittites have come — King Mursili, from a country far away in the north-west, beyond the bend of the Euphrates. Babylon is sacked, the people carried off, and Marduk himself taken from the Esagila to a foreign land. The dynasty of Hammurabi is over.' },
  { id: 'kassite', y: BC(1594), tone: 'neutral', text: 'A Kassite king sits in Babylon now. He says he will bring Marduk home.' },
];

export interface BbWar { id: string; from: number; to: number; name: string; where: string; card: string; won: boolean; deadly?: number }
export const BB_WARS: BbWar[] = [
  { id: 'uruk', from: BC(1786), to: BC(1786), name: 'The war with Larsa', where: 'Uruk and Isin', card: 'uruk', won: true },
  { id: 'rapiqum', from: BC(1782), to: BC(1782), name: 'The war up the river', where: 'Rapiqum', card: 'rapiqum', won: true },
  { id: 'elam', from: BC(1764), to: BC(1764), name: 'The war with Elam', where: 'the Tigris', card: 'elam', won: true },
  { id: 'larsa', from: BC(1763), to: BC(1763), name: 'The war with Larsa', where: 'Larsa', card: 'larsa', won: true },
  { id: 'eshnunna', from: BC(1762), to: BC(1762), name: 'The war with Eshnunna', where: 'Eshnunna', card: 'eshnunna', won: true },
  { id: 'mari', from: BC(1761), to: BC(1761), name: 'The war with Mari', where: 'Mari', card: 'mari', won: true },
  { id: 'subartu', from: BC(1757), to: BC(1757), name: 'The war in the north', where: 'Subartu', card: 'subartu', won: true },
  { id: 'kassites', from: BC(1741), to: BC(1741), name: 'The war with the Kassites', where: 'the edge of the mountains', card: 'kassites', won: true },
  { id: 'rimsin', from: BC(1740), to: BC(1739), name: 'The revolt of the south', where: 'Ur and Uruk', card: 'rimsin', won: true },
  { id: 'sealand', from: BC(1730), to: BC(1730), name: 'The war with the Sealand', where: 'the marshes', card: 'sealand', won: false, deadly: 1.5 },
  { id: 'tigris', from: BC(1705), to: BC(1705), name: 'The war with the Sealand', where: 'the Tigris dam', card: 'tigris', won: false },
  { id: 'hittites', from: BC(1595), to: BC(1595), name: 'The Hittites', where: 'the walls of Babylon', card: 'hittites', won: false, deadly: 3 },
];
export function bbWarIn(y: number): BbWar | undefined { return BB_WARS.find((w) => y >= w.from && y <= w.to); }

export interface BbTrade { id: string; name: string; desc: string; pay: number; who: 'men' | 'women' | 'any'; min?: number; literate?: boolean; town?: boolean; village?: boolean; sippar?: boolean; free?: boolean; cls?: BbClass[]; kind?: 'harranum' }
/** Yearly earnings in shekels of silver (a shekel buys a gur of barley; a hired man earns about ten a year). */
export const BB_TRADES: BbTrade[] = [
  { id: 'farmer', name: 'Tenant farmer', pay: 10, who: 'men', village: true, desc: 'A field from a landlord for a third of the harvest — or half, if he gives you the ox.' },
  { id: 'shepherd', name: 'Shepherd of the temple flocks', pay: 7, who: 'men', village: true, desc: 'A hundred ewes counted out to you, eighty lambs a hundred owed back, and the wool at shearing time.' },
  { id: 'weaver', name: 'Weaver', pay: 6, who: 'women', desc: 'Wool cloth on the loom for the palace or the merchants, so many minas of wool for so much cloth.' },
  { id: 'tavern', name: 'Tavern-keeper', pay: 12, who: 'women', town: true, free: true, desc: 'Beer sold against barley at harvest — and the law says if outlaws meet in your tavern and you do not report them, you die.' },
  { id: 'brewer', name: 'Brewer', pay: 9, who: 'any', town: true, desc: 'Barley soaked, sprouted, dried, baked into loaves and mashed: beer drunk through a reed.' },
  { id: 'potter', name: 'Potter', pay: 9, who: 'men', town: true, desc: 'Jars for beer, oil and grain, by the hundred, on the wheel.' },
  { id: 'builder', name: 'Builder', pay: 11, who: 'men', town: true, desc: 'Two shekels for each sar of house — and if the house falls and kills the owner, the builder is put to death.' },
  { id: 'boatman', name: 'Boatman', pay: 10, who: 'men', desc: 'Barley, dates and bricks up and down the canals — and if you sink a man’s boat, you replace it.' },
  { id: 'barber', name: 'Barber', pay: 8, who: 'men', town: true, desc: 'Shaving, and cutting the slave-mark — though only with the owner’s word, or your hand is cut off.' },
  { id: 'scribe', name: 'Scribe', pay: 18, who: 'any', literate: true, desc: 'Contracts, letters, receipts, and the witnesses’ names: everything is written on clay.' },
  { id: 'physician', name: 'Physician', pay: 25, who: 'men', literate: true, min: 50, free: true, desc: 'Ten shekels for saving an awilum’s life with the bronze lancet — and if he dies under it, your hands are cut off.' },
  { id: 'diviner', name: 'Diviner', pay: 30, who: 'men', literate: true, min: 55, free: true, desc: 'The liver of a sheep, read square by square against the tablets of omens.' },
  { id: 'merchant', name: 'Merchant', pay: 35, who: 'men', literate: true, free: true, town: true, cls: ['tamkarum', 'awilum'], kind: 'harranum', desc: 'Silver out on loan at a fifth, tin from Elam, cloth for Mari, and a partner on the road.' },
  { id: 'naditu', name: 'Naditu of Shamash', pay: 20, who: 'women', sippar: true, free: true, cls: ['awilum', 'tamkarum', 'scribe'], desc: 'The cloister of Shamash at Sippar: no husband, no children, your own dowry, and fields and silver to lend.' },
];
export const BB_TRADE_BY_ID: Record<string, BbTrade> = Object.fromEntries(BB_TRADES.map((t) => [t.id, t]));

export interface BbRank { id: string; title: string; pay: number; standing: number; smarts?: number }
export type BbTrack = 'army' | 'palace';
export const BB_TRACKS: Record<BbTrack, BbRank[]> = {
  army: [
    { id: 'redum', title: 'Soldier, with a field from the king', pay: 6, standing: 0 },
    { id: 'ten', title: 'Overseer of ten', pay: 10, standing: 12 },
    { id: 'laputtum', title: 'Laputtum — captain', pay: 25, standing: 28, smarts: 40 },
    { id: 'thousand', title: 'Commander of a thousand', pay: 60, standing: 45, smarts: 45 },
    { id: 'general', title: 'General of the Amorites', pay: 150, standing: 65, smarts: 50 },
  ],
  palace: [
    { id: 'dubsar', title: 'Scribe of the palace', pay: 15, standing: 0 },
    { id: 'judge', title: 'Judge', pay: 40, standing: 35, smarts: 48 },
    { id: 'governor', title: 'Governor of a city', pay: 120, standing: 55, smarts: 52 },
    { id: 'sukkal', title: 'Sukkal — the king’s minister', pay: 400, standing: 75, smarts: 56 },
  ],
};

/** The price of freedom: what an owner asks for a slave. */
export const SLAVE_PRICE = 20;
/** Prices against Hammurabi’s first year: dearer once the south empties. */
export function priceLevel(y: number): number { return y < BC(1720) ? 1 : 1.3; }
export const KEEP_ADULT = 4;
