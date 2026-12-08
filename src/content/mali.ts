// The Mali empire from 1312, the year Mansa Musa came to power: the gold of Bure
// and Bambuk, salt from Taghaza, the Niger from Djenné to Gao, the scholars of
// Timbuktu, the Hajj of 1324, Ibn Battuta’s visit in 1352, the struggles after
// Sulayman, the Tuareg in Timbuktu (1433) and Songhai (1468).
// Money: cowrie shells for the market and gold dust for everything else.
// Ibn Battuta found 1,150 cowries to the mithqal of gold at Gao; we count about
// 1,000. A camel-load of salt fetched 20–30 mithqals in Mali (his figures).

export const MQ = (n: number): number => Math.round(n * 1000);
export const MALI_START = 1312;
export const MALI_C = 'mali1312';

export type MaliClass = 'farmer' | 'nyamakala' | 'trader' | 'scholar' | 'noble';
export const MALI_CLASS_NAME: Record<MaliClass, string> = {
  farmer: 'A farming family — millet, sorghum and rice on the Niger',
  nyamakala: 'A nyamakala family — smiths, griots and leatherworkers by birth',
  trader: 'A Wangara trading family — gold, salt and kola nuts',
  scholar: 'A family of scholars — the mosques and manuscripts of Timbuktu',
  noble: 'A noble clan — horsemen of the Mansa, with land and followers',
};
export type MaliFaith = 'muslim' | 'traditional';
export const MALI_FAITH_NAME: Record<MaliFaith, string> = { muslim: 'Muslim', traditional: 'The old religion of the ancestors' };
export const MALI_CITIES = ['Niani', 'Timbuktu', 'Djenné', 'Gao', 'Walata'] as const;
export type MaliCity = (typeof MALI_CITIES)[number];

export const MALI_RULERS: { name: string; from: number; to: number }[] = [
  { name: 'Mansa Musa', from: 1312, to: 1336 },
  { name: 'Mansa Maghan', from: 1337, to: 1340 },
  { name: 'Mansa Sulayman', from: 1341, to: 1359 },
  { name: 'Mansa Mari Djata II', from: 1360, to: 1373 },
  { name: 'Mansa Musa II and his minister Mari Djata', from: 1374, to: 1386 },
  { name: 'a quarrelling royal family', from: 1387, to: 1399 },
  { name: 'the later mansas', from: 1400, to: 9999 },
];
export function mansaOf(y: number): string { return MALI_RULERS.find((r) => y >= r.from && y <= r.to)?.name ?? 'the Mansa'; }

export type MaliFx = 'hajj' | 'gao' | 'building' | 'raid' | 'traveller' | 'civilwar' | 'tuareg' | 'songhai' | 'atlas' | 'famine';
export interface MaliChronicle { id: string; y: number; text: string; tone: 'good' | 'bad' | 'neutral'; fx?: MaliFx }
export const MALI_CHRONICLE: MaliChronicle[] = [
  { id: 'musa', y: 1312, tone: 'neutral', text: 'Mansa Abubakari has sailed west into the ocean with two thousand boats and not come back. His deputy, Kankan Musa, is Mansa of Mali.' },
  { id: 'gold', y: 1315, tone: 'good', text: 'The gold diggings of Bure have had a rich year. The Wangara traders are carrying gold dust north to the salt towns.' },
  { id: 'hajjplan', y: 1323, tone: 'neutral', text: 'The Mansa has announced that he will make the pilgrimage to Mecca. Every province must send men, camels and gold.' },
  { id: 'hajj', y: 1324, tone: 'good', fx: 'hajj', text: 'Mansa Musa has set out for Mecca with tens of thousands of people, and a hundred camel-loads of gold. In Cairo he gave away so much that the price of gold fell, and has not recovered.' },
  { id: 'gao', y: 1325, tone: 'good', fx: 'gao', text: 'While the Mansa was away, his general Sagmandia took Gao. Gao and Timbuktu are part of Mali now.' },
  { id: 'sahili', y: 1325, tone: 'good', text: 'The Mansa has come home from Mecca with scholars, books and an architect from al-Andalus, Abu Ishaq al-Sahili, who is to build him mosques and a palace.' },
  { id: 'djinguereber', y: 1327, tone: 'good', fx: 'building', text: 'The great mosque of Djinguereber is rising in Timbuktu, of mud brick and palm wood, to al-Sahili’s design. The Mansa paid him two hundred mithqals of gold — some say forty thousand.' },
  { id: 'sankore', y: 1330, tone: 'good', text: 'Scholars from Fez and Cairo are teaching at the mosques of Timbuktu. Books fetch more than any other goods in the market.' },
  { id: 'mossi', y: 1337, tone: 'bad', fx: 'raid', text: 'The Mossi horsemen from the south have raided Timbuktu, burning and plundering. The Mali garrison fled.' },
  { id: 'musadies', y: 1337, tone: 'neutral', text: 'Mansa Musa is dead. His son Maghan is Mansa.' },
  { id: 'sulayman', y: 1341, tone: 'neutral', text: 'Maghan is dead after four years. His uncle Sulayman, Musa’s brother, is Mansa — careful, pious and famously mean.' },
  { id: 'battuta', y: 1352, tone: 'neutral', fx: 'traveller', text: 'A traveller from Tangier, Ibn Battuta, has come to Niani with the salt caravan. He complains about the food and the Mansa’s gifts, and admires the safety of the roads and the women’s freedom.' },
  { id: 'qasa', y: 1352, tone: 'neutral', text: 'Queen Qasa, the Mansa’s senior wife, has been put aside, accused of plotting with his cousin. The court is divided.' },
  { id: 'sulaymandies', y: 1360, tone: 'bad', fx: 'civilwar', text: 'Mansa Sulayman is dead. His son Qasa ruled nine months before Mari Djata, son of Maghan, took the throne by force.' },
  { id: 'mari', y: 1365, tone: 'bad', text: 'Mansa Mari Djata spends without end. They say he has sold the great gold nugget of the treasury to Egyptian merchants.' },
  { id: 'sleeping', y: 1373, tone: 'bad', text: 'Mansa Mari Djata has died of the sleeping sickness, after two years lying in his palace.' },
  { id: 'atlas', y: 1375, tone: 'good', fx: 'atlas', text: 'News from the north: in the land of the Franks, a mapmaker has drawn the Mansa of Mali on his map of the world, holding a nugget of gold.' },
  { id: 'musa2', y: 1374, tone: 'neutral', text: 'Musa II is Mansa, but his minister Mari Djata rules — and campaigns in the east to win back Takedda and its copper.' },
  { id: 'famine1380', y: 1380, tone: 'bad', fx: 'famine', text: 'The rains have failed two years running. Millet is dear and the granaries are empty.' },
  { id: 'quarrel', y: 1387, tone: 'bad', fx: 'civilwar', text: 'Brothers, sons and ministers are fighting over the throne. Distant provinces are paying less tribute every year.' },
  { id: 'gaoindep', y: 1430, tone: 'bad', text: 'Gao has thrown off Mali’s rule under its own kings, the Sunni of Songhai.' },
  { id: 'tuareg', y: 1433, tone: 'bad', fx: 'tuareg', text: 'The Tuareg under Akil have taken Timbuktu. Mali’s governor has left; the scholars and merchants pay the Tuareg now.' },
  { id: 'portuguese', y: 1455, tone: 'neutral', text: 'Strange ships from the north have come to the mouth of the Gambia: the Portuguese, wanting gold — and people.' },
  { id: 'sunniali', y: 1468, tone: 'bad', fx: 'songhai', text: 'Sunni Ali of Songhai has taken Timbuktu. Many scholars fled to Walata; those who stayed have been made to suffer.' },
];

export interface MaliWar { id: string; from: number; to: number; name: string; where: string; card: string; won: boolean; deadly?: number }
export const MALI_WARS: MaliWar[] = [
  { id: 'gao', from: 1325, to: 1325, name: 'The conquest of Gao', where: 'Gao', card: 'gao', won: true },
  { id: 'mossi', from: 1336, to: 1338, name: 'The war against the Mossi raiders', where: 'the Niger bend', card: 'mossi', won: false, deadly: 1.2 },
  { id: 'succession', from: 1360, to: 1361, name: 'The war of the succession', where: 'Niani', card: 'succession', won: false },
  { id: 'takedda', from: 1376, to: 1380, name: 'Mari Djata’s eastern campaign', where: 'Takedda', card: 'takedda', won: true },
  { id: 'tuareg', from: 1400, to: 1433, name: 'War with the Tuareg', where: 'the desert edge', card: 'tuareg', won: false },
  { id: 'songhai', from: 1460, to: 1470, name: 'War with Songhai', where: 'the Niger', card: 'songhai', won: false, deadly: 1.3 },
];
export function maliWarIn(y: number): MaliWar | undefined { return MALI_WARS.find((w) => y >= w.from && y <= w.to); }

export interface MaliTrade { id: string; name: string; desc: string; pay: number; who: 'men' | 'women' | 'any'; caste?: boolean; min?: number }
/** Yearly earnings in mithqals of gold for an ordinary practitioner. */
export const MALI_TRADES: MaliTrade[] = [
  { id: 'farmer', name: 'Farmer', pay: 5, who: 'any', desc: 'Millet and sorghum in the rains, rice in the flooded fields of the inland delta.' },
  { id: 'fisher', name: 'Fisher', pay: 5, who: 'any', desc: 'Nets and traps on the Niger; dried fish for the markets.' },
  { id: 'herder', name: 'Herder', pay: 6, who: 'any', desc: 'Cattle on the river pastures in the dry season, and inland in the rains.' },
  { id: 'weaver', name: 'Weaver', pay: 7, who: 'any', desc: 'Narrow strips of cotton on the loom, sewn into cloth.' },
  { id: 'dyer', name: 'Indigo dyer', pay: 8, who: 'women', desc: 'Deep blue cloth from the indigo pits.' },
  { id: 'boatman', name: 'Boatman', pay: 7, who: 'men', desc: 'Poling canoes loaded with grain and salt between Djenné and Timbuktu.' },
  { id: 'mason', name: 'Mud mason', pay: 8, who: 'men', desc: 'Mud brick and plaster — the masons of Djenné are famous.' },
  { id: 'copyist', name: 'Copyist of manuscripts', pay: 12, who: 'men', min: 55, desc: 'Copying books in a fine hand for the scholars and merchants of Timbuktu.' },
  { id: 'trader', name: 'Trader', pay: 25, who: 'any', desc: 'Kola nuts from the forest, salt from the desert, gold from Bure.' },
  { id: 'smith', name: 'Blacksmith', pay: 9, who: 'men', caste: true, desc: 'Iron hoes, spears and arrowheads — and the power that comes with working fire.' },
  { id: 'potter', name: 'Potter', pay: 6, who: 'women', caste: true, desc: 'Water jars and cooking pots, made by the wives and daughters of smiths.' },
  { id: 'jeli', name: 'Griot (jeli)', pay: 10, who: 'any', caste: true, desc: 'The keepers of the past: genealogies, praise songs, the kora and the balafon.' },
  { id: 'leather', name: 'Leatherworker', pay: 7, who: 'men', caste: true, desc: 'Sandals, saddles, cushions and amulet cases.' },
];
export const MALI_TRADE_BY_ID: Record<string, MaliTrade> = Object.fromEntries(MALI_TRADES.map((t) => [t.id, t]));

export interface MaliRank { id: string; title: string; pay: number; standing: number; smarts?: number }
export const MALI_ARMY: MaliRank[] = [
  { id: 'archer', title: 'Archer of the Mansa’s army', pay: 6, standing: 0 },
  { id: 'horseman', title: 'Horseman', pay: 15, standing: 25 },
  { id: 'kele_tigi', title: 'Commander of a troop (kele tigi)', pay: 40, standing: 45 },
  { id: 'farari', title: 'Farari — a great war captain', pay: 120, standing: 65 },
];
export const MALI_COURT: MaliRank[] = [
  { id: 'servant', title: 'Servant at the Mansa’s court', pay: 6, standing: 0 },
  { id: 'messenger', title: 'Royal messenger', pay: 15, standing: 25 },
  { id: 'farba', title: 'Farba — governor of a town', pay: 80, standing: 50 },
  { id: 'kanda', title: 'Councillor at the Mansa’s side', pay: 200, standing: 70 },
];
export const MALI_LEARNING: MaliRank[] = [
  { id: 'student', title: 'Student at the Sankore mosque', pay: 0, standing: 0, smarts: 45 },
  { id: 'teacher', title: 'Teacher of the Qur’an and law', pay: 10, standing: 25, smarts: 55 },
  { id: 'imam', title: 'Imam of a mosque', pay: 25, standing: 45, smarts: 60 },
  { id: 'qadi', title: 'Qadi of Timbuktu', pay: 80, standing: 70, smarts: 70 },
];

/** Fields along the river: about 1 mithqal a year in surplus each; about 10 to buy. Salt: a camel-load bought at Walata for ~10, sold in the south for 20–30. */
export const FIELD_YIELD = 1;
export const FIELD_PRICE = 10;
export const SALT_BUY = 10;
