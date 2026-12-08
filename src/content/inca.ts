// Cusco from 1500: the navel of Tawantinsuyu, the empire of the four quarters,
// strung along the Andes for three thousand miles by the royal road. The Inca had
// no money: every household owed labour (mit’a) to the state and received from its
// storehouses. Value moved as goods — above all cloth, which the state gave as
// reward and soldiers took as pay. The game counts wealth in bolts of cloth and
// measures of maize (twenty to the bolt). Then Huayna Capac’s death, the war of
// the brothers, Cajamarca, the siege of Cusco, Vilcabamba, and the silver of Potosí.

export const CL = (n: number): number => Math.round(n * 20);
export const INCA_START = 1500;
export const INCA_C = 'cusco1500';

export type IncaClass = 'farmer' | 'herder' | 'artisan' | 'kuraka' | 'noble';
export const INCA_CLASS_NAME: Record<IncaClass, string> = {
  farmer: 'A farming ayllu — maize on the terraces, potatoes on the slopes',
  herder: 'A herding family — llamas and alpacas on the high puna',
  artisan: 'A family of craftsmen — weavers, potters and smiths for the state',
  kuraka: 'A kuraka family — local lords who count the households for the Inca',
  noble: 'An Inca noble family — of the royal kin, with ear spools of gold',
};

export const INCA_RULERS: { name: string; from: number; to: number }[] = [
  { name: 'the Sapa Inca Huayna Capac', from: 1500, to: 1527 },
  { name: 'the Sapa Inca Huáscar', from: 1528, to: 1532 },
  { name: 'Atahualpa', from: 1533, to: 1533 },
  { name: 'Manco Inca, under the Spaniards', from: 1534, to: 1536 },
  { name: 'the Pizarros, for the King of Spain', from: 1537, to: 1548 },
  { name: 'the viceroys of Peru', from: 1549, to: 9999 },
];
export function incaRulerOf(y: number): string { return INCA_RULERS.find((r) => y >= r.from && y <= r.to)?.name ?? 'the Sapa Inca'; }
export const conquered = (y: number): boolean => y >= 1534;

export type IncaFx = 'smallpox' | 'civilwar' | 'cajamarca' | 'cusco' | 'siege' | 'potosi' | 'toledo' | 'quake' | 'ash' | 'taki';
export interface IncaChronicle { id: string; y: number; text: string; tone: 'good' | 'bad' | 'neutral'; fx?: IncaFx }
export const INCA_CHRONICLE: IncaChronicle[] = [
  { id: 'huaynacapac', y: 1500, tone: 'good', text: 'Huayna Capac, son of Topa Inca, is Sapa Inca. He has visited every quarter of the empire, and now he is making ready for war in the far north beyond Quito.' },
  { id: 'chinchero', y: 1505, tone: 'neutral', text: 'The royal estate at Yucay is finished: terraces, canals, and a palace for the Sapa Inca, built by thousands doing their mit’a.' },
  { id: 'northwar', y: 1512, tone: 'neutral', text: 'Huayna Capac has moved his court to Tumipampa in the north, to fight the peoples of Pasto and the Carangui. Some say he means to make Quito a second Cusco.' },
  { id: 'lake', y: 1518, tone: 'bad', text: 'At Yahuarcocha, the Lake of Blood, the Carangui were destroyed. The lake ran red, people say.' },
  { id: 'strangers', y: 1526, tone: 'neutral', text: 'Runners from the coast: bearded strangers in a great raft with cloth wings were seen near Tumbes, and went away again.' },
  { id: 'smallpox', y: 1527, tone: 'bad', fx: 'smallpox', text: 'A plague of sores has come from the north, before the strangers themselves. Huayna Capac is dead of it in Quito, and his chosen heir too. His body is being carried back to Cusco.' },
  { id: 'huascar', y: 1528, tone: 'neutral', text: 'Huáscar has taken the fringe in Cusco. His brother Atahualpa holds Quito and the northern army, and will not come to bow.' },
  { id: 'brothers', y: 1530, tone: 'bad', fx: 'civilwar', text: 'War between the brothers. The northern generals Quisquis and Chalcuchímac are marching south.' },
  { id: 'huascarfalls', y: 1532, tone: 'bad', fx: 'civilwar', text: 'Huáscar’s army was destroyed by the Apurímac, and Huáscar taken prisoner. Quisquis has entered Cusco and is killing Huáscar’s kin. Atahualpa waits at Cajamarca.' },
  { id: 'cajamarca', y: 1532, tone: 'bad', fx: 'cajamarca', text: 'At Cajamarca, a hundred and sixty-eight strangers ambushed Atahualpa in the square, killed his unarmed escort by the thousand, and took him prisoner.' },
  { id: 'ransom', y: 1533, tone: 'bad', text: 'Atahualpa filled a room with gold and two with silver for his freedom. The strangers melted it down — and then strangled him. Gold is being stripped from the walls of the Coricancha.' },
  { id: 'cusco', y: 1533, tone: 'bad', fx: 'cusco', text: 'The strangers have entered Cusco with young Manco Inca, whom they have made Sapa Inca. They are living in the palaces and dividing the houses among themselves.' },
  { id: 'siege', y: 1536, tone: 'bad', fx: 'siege', text: 'Manco Inca has escaped and risen. A great army surrounds Cusco; the thatched roofs are burning with slingstones of red-hot clay, and the fortress of Sacsayhuamán is in our hands.' },
  { id: 'vilcabamba', y: 1537, tone: 'bad', text: 'The siege failed. Manco has retreated to Vilcabamba in the forest to rule a free Inca state. In Cusco, the strangers are fighting each other — Pizarro against Almagro.' },
  { id: 'potosi', y: 1545, tone: 'neutral', fx: 'potosi', text: 'A mountain of silver has been found at Potosí. People are going from every province to work it, and Spanish ships are carrying the silver to the other side of the world.' },
  { id: 'gonzalo', y: 1548, tone: 'neutral', text: 'Gonzalo Pizarro, who rose against the King, has been beheaded at Jaquijahuana outside Cusco.' },
  { id: 'taki', y: 1564, tone: 'neutral', fx: 'taki', text: 'A movement is spreading in the villages: Taki Unquy, the dancing sickness. People say the huacas have woken and will drive the strangers out, and that those who go to church will die.' },
  { id: 'toledo', y: 1570, tone: 'bad', fx: 'toledo', text: 'The new viceroy, Toledo, is moving whole villages into new towns laid out in squares, so they can be counted, taxed and preached to.' },
  { id: 'tupacamaru', y: 1572, tone: 'bad', text: 'The Spaniards took Vilcabamba. Túpac Amaru, the last Inca, has been beheaded in the square in Cusco. The crowd’s wailing was so loud the friars were afraid.' },
  { id: 'mita', y: 1573, tone: 'bad', fx: 'toledo', text: 'The viceroy has turned the old mit’a into a draft for the mines: one man in seven from every village must go to Potosí for a year.' },
  { id: 'ash', y: 1600, tone: 'bad', fx: 'ash', text: 'The volcano Huaynaputina has exploded in the south. Ash has darkened the sky for weeks, and the harvest is failing.' },
  { id: 'quake1650', y: 1650, tone: 'bad', fx: 'quake', text: 'A great earthquake has shaken Cusco. The Spanish churches fell; the old Inca walls stood.' },
];

export interface IncaWar { id: string; from: number; to: number; name: string; where: string; card: string; won: boolean; deadly?: number }
export const INCA_WARS: IncaWar[] = [
  { id: 'chachapoyas', from: 1504, to: 1505, name: 'The campaign against the Chachapoyas', where: 'the cloud forest of Chachapoyas', card: 'forest', won: true },
  { id: 'pasto', from: 1512, to: 1514, name: 'The war in the north', where: 'Pasto', card: 'north', won: true },
  { id: 'carangui', from: 1517, to: 1518, name: 'The war with the Carangui', where: 'Yahuarcocha', card: 'carangui', won: true },
  { id: 'brothers', from: 1530, to: 1532, name: 'The war of the brothers', where: 'the Apurímac', card: 'brothers', won: false, deadly: 1.5 },
  { id: 'siege', from: 1536, to: 1536, name: 'The siege of Cusco', where: 'Sacsayhuamán', card: 'siege', won: false, deadly: 2 },
];
export function incaWarIn(y: number): IncaWar | undefined { return INCA_WARS.find((w) => y >= w.from && y <= w.to); }

export interface IncaTrade { id: string; name: string; desc: string; pay: number; who: 'men' | 'women' | 'any'; min?: number }
/** Yearly worth, in bolts of cloth, of an ordinary household’s work in the trade. */
export const INCA_TRADES: IncaTrade[] = [
  { id: 'farmer', name: 'Farmer', pay: 10, who: 'any', desc: 'Maize on the terraces, potatoes and quinoa higher up — the foot plough for the men, the clods broken by the women.' },
  { id: 'herder', name: 'Llama herder', pay: 10, who: 'any', desc: 'Llamas for carrying, alpacas for wool, high on the puna where nothing else grows.' },
  { id: 'weaver', name: 'Weaver', pay: 12, who: 'any', desc: 'Awasqa cloth for the household, and for the state.' },
  { id: 'potter', name: 'Potter', pay: 10, who: 'any', desc: 'Great jars for chicha, painted in the Cusco style.' },
  { id: 'smith', name: 'Metalsmith', pay: 18, who: 'men', min: 45, desc: 'Bronze for tools, silver and gold for the Inca and the gods.' },
  { id: 'mason', name: 'Stonemason', pay: 14, who: 'men', desc: 'Stones fitted so close a knife blade will not go between them.' },
  { id: 'brewer', name: 'Chicha brewer', pay: 11, who: 'women', desc: 'Maize beer for the feasts the state gives to those who work for it.' },
  { id: 'salt', name: 'Salt maker at Maras', pay: 10, who: 'any', desc: 'Hundreds of salt pans on the mountainside, fed by a salt spring.' },
  { id: 'coca', name: 'Coca grower', pay: 13, who: 'any', desc: 'In the warm valleys below the mountains; the leaves go to Cusco.' },
  { id: 'bridge', name: 'Bridge keeper', pay: 12, who: 'men', desc: 'The rope bridges over the gorges must be rewoven every year from grass.' },
  { id: 'healer', name: 'Healer', pay: 14, who: 'any', min: 50, desc: 'Herbs, bone-setting, and reading coca leaves for the cause of an illness.' },
  { id: 'mule', name: 'Muleteer', pay: 16, who: 'men', desc: 'After the conquest: driving mule trains of goods to Potosí and the coast.' },
  { id: 'trader', name: 'Market trader', pay: 15, who: 'any', desc: 'After the conquest: selling coca, cloth and food in the market of Cusco or Potosí.' },
];
export const INCA_TRADE_BY_ID: Record<string, IncaTrade> = Object.fromEntries(INCA_TRADES.map((t) => [t.id, t]));
/** These only exist once the Spaniards bring mules and money markets. */
export const COLONIAL_TRADES = ['mule', 'trader'];

export interface IncaRank { id: string; title: string; pay: number; standing: number; smarts?: number }
export const INCA_ARMY: IncaRank[] = [
  { id: 'warrior', title: 'Warrior on campaign', pay: 2, standing: 0 },
  { id: 'chunka', title: 'Leader of ten', pay: 6, standing: 15 },
  { id: 'pachaka', title: 'Leader of a hundred', pay: 20, standing: 35 },
  { id: 'apu', title: 'General (apu)', pay: 120, standing: 65 },
];
export const INCA_QUIPU: IncaRank[] = [
  { id: 'apprentice', title: 'Apprentice quipu-keeper', pay: 2, standing: 0, smarts: 45 },
  { id: 'keeper', title: 'Quipu-keeper (quipucamayoc)', pay: 10, standing: 20, smarts: 52 },
  { id: 'province', title: 'Keeper of a province’s quipus', pay: 40, standing: 45, smarts: 58 },
  { id: 'royal', title: 'Royal quipu-keeper in Cusco', pay: 150, standing: 70, smarts: 64 },
];
export const INCA_ACLLA: IncaRank[] = [
  { id: 'aclla', title: 'Chosen woman (aclla)', pay: 2, standing: 10 },
  { id: 'weaver', title: 'Weaver of fine cumbi cloth', pay: 8, standing: 25 },
  { id: 'mamacona', title: 'Mamacona, mistress of the house of the chosen women', pay: 40, standing: 50, smarts: 50 },
];
/** A chasqui’s station on the royal road. */
export const CHASQUI_PAY = 4;

/** A terrace field: about 2 bolts a year after the Inca’s and the gods’ shares; about 20 to acquire. */
export const LAND_YIELD = 2;
export const LAND_PRICE = 20;
export const AYLLU = ['Hurin Cusco', 'Hanan Cusco', 'Cayaucachi', 'Carmenca', 'Colcampata', 'Toctocachi'];
