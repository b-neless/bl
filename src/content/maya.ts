// The Classic Maya at Tikal from AD 682: the year Jasaw Chan K'awiil took the throne of
// Mutal, a city humbled by Calakmul and its allies for a hundred years. Ahead: the
// victory of 695, the great temples, the captured litters of El Perú and Naranjo, the
// katun endings and their stelae, the fall of Dos Pilas, the end of the baktun in 830 —
// and the droughts, the empty plazas, and the last stela of 869. Money: cacao beans, a
// hundred to the cotton cloak.

export const CB = (n: number): number => Math.round(n * 100);
export const MY_START = 682;
export const MY_C = 'tikal682';
export const TIKAL = 'Tikal';
export const UAXACTUN = 'Uaxactun';
export const HAMLET = 'a hamlet among the milpas';

export type MyClass = 'ajaw' | 'tzib' | 'ppolom' | 'farmer' | 'artisan';
export const MY_CLASS_NAME: Record<MyClass, string> = {
  ajaw: 'A noble family of the court — a stone house by the acropolis, a lineage back to the founder, and the king your kinsman',
  tzib: 'A family of scribe-painters — brushes, bark-paper books, and the counting of days',
  ppolom: 'A merchant family — cacao, salt, obsidian and quetzal feathers, carried on porters’ backs and by canoe',
  farmer: 'A farming family in a hamlet — the milpa, maize, beans and squash, and labour owed to the king’s temples',
  artisan: 'A family of flint-knappers and potters — the workshop in the yard, and the city’s nobles to sell to',
};
export type MyFaith = 'maize' | 'chaak' | 'kawiil' | 'itzamnaaj' | 'ixchel';
export const MY_FAITH_NAME: Record<MyFaith, string> = { maize: 'the Maize God', chaak: 'Chaak, the rain', kawiil: 'K’awiil, the lightning of kings', itzamnaaj: 'Itzamnaaj, the old god of writing', ixchel: 'the Moon Goddess of weaving and birth' };

export const RULERS: { name: string; from: number }[] = [
  { name: 'Jasaw Chan K’awiil', from: 682 }, { name: 'Yik’in Chan K’awiil', from: 734 }, { name: 'the “Temple VI ruler”', from: 766 }, { name: 'Yax Nuun Ayiin II', from: 768 },
  { name: 'Nuun Ujol K’inich', from: 794 }, { name: 'the “Dark Sun” king', from: 805 }, { name: 'the “Jewel K’awiil” king', from: 849 }, { name: 'Jasaw Chan K’awiil II', from: 869 },
  { name: 'no king at all', from: 890 },
];
export function rulerOf(y: number): string { let n = RULERS[0]!.name; for (const p of RULERS) if (y >= p.from) n = p.name; return n; }

// the Long Count: 9.12.0.0.0 fell on 30 June 672 (the GMT correlation)
const LC0 = 9 * 144000 + 12 * 7200;
const daysAt = (y: number, dayOfYear: number) => LC0 + Math.round((y - 672) * 365.25) + dayOfYear - 181;
function lcOf(d: number): number[] { const out: number[] = []; for (const u of [144000, 7200, 360, 20, 1]) { out.push(Math.floor(d / u)); d %= u; } return out; }
/** The Long Count on midsummer’s day of a year, as the Maya wrote it: 9.12.10.1.5. */
export function longCount(y: number): string { return lcOf(daysAt(y, 182)).join('.'); }
/** The katun (twenty years of 360 days) that ends in this year, if one does: “9.13.0.0.0”. */
export function katunEnd(y: number): string | undefined {
  const a = Math.floor(daysAt(y, 1) / 7200); const b = Math.floor(daysAt(y + 1, 1) / 7200);
  if (b === a) return undefined;
  const k = lcOf(b * 7200); return k.join('.');
}

export type MyFx = 'calakmul' | 'temple' | 'katun' | 'drought' | 'baktun' | 'abandon' | 'last' | 'dospilas';
export interface MyChronicle { id: string; y: number; text: string; tone: 'good' | 'bad' | 'neutral'; fx?: MyFx }
export const MY_CHRONICLE: MyChronicle[] = [
  { id: 'accession', y: 682, tone: 'good', text: 'Jasaw Chan K’awiil has taken the throne of Mutal — the city the foreigners will call Tikal. For a hundred years Calakmul, the kingdom of the Snake, and its allies have humbled us; the new king has sworn to end it.' },
  { id: 'pakal', y: 683, tone: 'neutral', text: 'From the west: K’inich Janaab Pakal of Palenque is dead, after sixty-eight years as king, and has been laid in a great tomb inside his temple.' },
  { id: 'calakmul', y: 695, tone: 'good', fx: 'calakmul', text: 'The king has defeated Yuknoom Yich’aak K’ahk’ of Calakmul in battle and captured his war palanquin with its giant god. The Snake is humbled; Tikal is Tikal again.' },
  { id: 'dospilas', y: 702, tone: 'bad', text: 'An army from Dos Pilas — ruled by the king’s own rebel kinsmen — has beaten one of ours.' },
  { id: 'temple', y: 727, tone: 'good', fx: 'temple', text: 'The great temple on the east of the Great Plaza is nearly finished: nine terraces, a roof-comb higher than the forest, and the king’s face carved on it. Every hamlet has sent men to haul the stone.' },
  { id: 'death', y: 734, tone: 'neutral', text: 'Jasaw Chan K’awiil is dead, and laid in the tomb beneath the great temple with jade, shells and painted bones. His son Yik’in Chan K’awiil is king.' },
  { id: 'copan', y: 738, tone: 'neutral', text: 'News from the far south: Waxaklajuun Ub’aah K’awiil, the king of Copán, has been captured and beheaded by his own vassal, the lord of Quiriguá.' },
  { id: 'temple4', y: 741, tone: 'good', text: 'The king has dedicated a new temple in the west, higher than any other in the land — you can see over the forest to the lakes from its top.' },
  { id: 'elperu', y: 743, tone: 'good', text: 'The king has brought home the war palanquin of El Perú, an ally of the Snake, with its jaguar god. It will be carved on a wooden lintel in the new temple.' },
  { id: 'naranjo', y: 744, tone: 'good', text: 'Naranjo too has fallen: its king is a captive, and its palanquin is ours. Calakmul has no friends left near us.' },
  { id: 'dosfall', y: 761, tone: 'bad', fx: 'dospilas', text: 'Dos Pilas has been overrun by its own vassals. Its last lords have fled to a cliff-top town behind a moat and walls. In the west, the kingdoms are eating each other.' },
  { id: 'yikindeath', y: 766, tone: 'neutral', text: 'Yik’in Chan K’awiil is dead. The new king is building his temple far down the causeway to the south-east.' },
  { id: 'nuun', y: 768, tone: 'neutral', text: 'Yax Nuun Ayiin, named for the great king of four hundred years ago, is king.' },
  { id: 'bonampak', y: 791, tone: 'neutral', text: 'Travellers from the Usumacinta say the lords of Bonampak have had a whole building painted inside: battles, captives, musicians in crocodile masks, and the king’s family drawing blood.' },
  { id: 'darksun', y: 810, tone: 'neutral', fx: 'drought', text: 'The katun has ended, and the new king has raised his stela. But the rains were short again, and the lake-water is low.' },
  { id: 'copanend', y: 822, tone: 'bad', text: 'Copán has crowned a last king, they say, and never finished carving his altar.' },
  { id: 'baktun', y: 830, tone: 'neutral', fx: 'baktun', text: 'The tenth baktun has begun: 10.0.0.0.0, four hundred years of days. In half the cities of the land, no one raised a stela for it.' },
  { id: 'seibal', y: 849, tone: 'neutral', text: 'At Seibal, a new lord with a foreign look has raised five stelae for the katun — and named the king of Tikal among the lords who came to see.' },
  { id: 'last', y: 869, tone: 'neutral', fx: 'last', text: 'Jasaw Chan K’awiil, second of the name, has raised a stela in the Great Plaza for the katun ending 10.2.0.0.0. The palaces are half empty, and the plaza has weeds in it.' },
  { id: 'abandon', y: 880, tone: 'bad', fx: 'abandon', text: 'Most of the city has gone: to the lakes, to the coast, to the north. Farmers are living in the palaces of the lords, and building their hearths against the carved walls.' },
  { id: 'uaxactun', y: 889, tone: 'neutral', text: 'At Uaxactun, someone has raised a stela for the katun ending. In Tikal, no one did.' },
  { id: 'tonina', y: 909, tone: 'neutral', text: 'They say a stela was raised at Toniná, far to the west, for the katun ending. It may be the last anyone carves with the Long Count.' },
];

export interface MyWar { id: string; from: number; to: number; name: string; where: string; card: string; won: boolean; deadly?: number }
export const MY_WARS: MyWar[] = [
  { id: 'calakmul', from: 695, to: 695, name: 'The war with the Snake', where: 'the field against Calakmul', card: 'calakmul', won: true },
  { id: 'dospilas', from: 702, to: 702, name: 'The war with Dos Pilas', where: 'the borderlands', card: 'dospilas', won: false },
  { id: 'elperu', from: 743, to: 743, name: 'The war with the Snake’s allies', where: 'El Perú', card: 'elperu', won: true },
  { id: 'naranjo', from: 744, to: 744, name: 'The war with the Snake’s allies', where: 'Naranjo', card: 'naranjo', won: true },
];
/** The small wars between the great ones: a raid for captives, every few years. */
export const RAID_TARGETS = ['Naranjo', 'Holmul', 'Ucanal', 'Yaxha', 'Motul de San José', 'Dos Pilas', 'Caracol', 'La Corona'];
export function myWarIn(y: number): MyWar | undefined { return MY_WARS.find((w) => y >= w.from && y <= w.to); }

export interface MyTrade { id: string; name: string; desc: string; pay: number; who: 'men' | 'women' | 'any'; min?: number; literate?: boolean; town?: boolean; hamlet?: boolean; cls?: MyClass[]; kind?: 'kol' | 'tzib' }
/** Yearly earnings in cloaks (a cloak is a hundred cacao beans). */
export const MY_TRADES: MyTrade[] = [
  { id: 'farmer', name: 'Milpa farmer', pay: 34, who: 'men', hamlet: true, kind: 'kol', desc: 'Clear the forest, burn it in the dry season, plant when the rains come: maize, beans and squash, and the field rests after three years.' },
  { id: 'hunter', name: 'Hunter', pay: 26, who: 'men', hamlet: true, desc: 'Deer, peccary and wild turkey with the blowgun and the spear.' },
  { id: 'weaver', name: 'Weaver', pay: 22, who: 'women', desc: 'A backstrap loom tied to a post: cotton cloth for clothes, for tribute, and for money.' },
  { id: 'potter', name: 'Potter', pay: 30, who: 'any', town: true, desc: 'Cooking pots for everyone; painted cups for the lords.' },
  { id: 'knapper', name: 'Flint-knapper', pay: 32, who: 'men', town: true, desc: 'Spear points, axes and eccentric flints in the shapes of gods.' },
  { id: 'mason', name: 'Stonemason', pay: 34, who: 'men', town: true, desc: 'Limestone blocks, lime plaster, and the roof-combs of temples.' },
  { id: 'porter', name: 'Porter', pay: 24, who: 'men', desc: 'There are no beasts of burden and no wheels: everything travels on a man’s back, with a tumpline across his forehead.' },
  { id: 'feather', name: 'Feather-worker', pay: 40, who: 'any', town: true, min: 40, desc: 'Quetzal, macaw and spoonbill feathers for the headdresses of lords.' },
  { id: 'healer', name: 'Healer', pay: 34, who: 'any', min: 45, desc: 'Herbs, sweat-baths, prayers, and bloodletting from the right vein.' },
  { id: 'daykeeper', name: 'Daykeeper', pay: 38, who: 'any', literate: true, desc: 'The two hundred and sixty days: which are good for planting, for marrying, for war.' },
  { id: 'scribe', name: 'Scribe-painter', pay: 55, who: 'any', literate: true, cls: ['tzib', 'ajaw'], kind: 'tzib', desc: 'Painted cups for the lords, books of bark paper for the temples, and your name signed on the best of them.' },
  { id: 'trader', name: 'Long-distance trader', pay: 70, who: 'men', cls: ['ppolom', 'ajaw'], desc: 'Salt from the north coast, obsidian from the highlands, cacao from the south, and jade from the Motagua.' },
];
export const MY_TRADE_BY_ID: Record<string, MyTrade> = Object.fromEntries(MY_TRADES.map((t) => [t.id, t]));

export interface MyRank { id: string; title: string; pay: number; standing: number; smarts?: number }
export type MyTrack = 'war' | 'court';
export const MY_TRACKS: Record<MyTrack, MyRank[]> = {
  war: [
    { id: 'warrior', title: 'Warrior', pay: 10, standing: 0 },
    { id: 'baahte', title: 'Baah te’ — head of the spears', pay: 20, standing: 12 },
    { id: 'yajawte', title: 'Yajaw te’ — war captain', pay: 45, standing: 28, smarts: 40 },
    { id: 'sajal', title: 'Sajal — lord of a town', pay: 120, standing: 45, smarts: 45 },
    { id: 'baahsajal', title: 'Baah sajal — first of the lords', pay: 300, standing: 65, smarts: 50 },
  ],
  court: [
    { id: 'courtscribe', title: 'Scribe of the court', pay: 45, standing: 0 },
    { id: 'lakam', title: 'Lakam — tribute-collector of a district', pay: 80, standing: 25, smarts: 45 },
    { id: 'ajkuhuun', title: 'Ajk’uhuun — keeper of the holy books', pay: 160, standing: 45, smarts: 50 },
    { id: 'yajawkahk', title: 'Yajaw k’ahk’ — lord of the fire', pay: 400, standing: 70, smarts: 55 },
  ],
};

/** How likely the rains are to fail: rarely at first, often after 800. */
export function droughtChance(y: number): number { return y < 760 ? 0.06 : y < 800 ? 0.1 : y < 850 ? 0.2 : 0.28; }
/** Prices against 682: steady, then dear as the harvests fail. */
export function priceLevel(y: number): number { return y < 800 ? 1 : y < 850 ? 1.3 : 1.6; }
export const KEEP_ADULT = 15;
