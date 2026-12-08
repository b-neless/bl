// Meiji Japan from 1868: the shogunate falls, the Emperor comes to Tokyo, and in
// one lifetime the country builds railways, schools, a conscript army, a
// constitution and an empire. Samurai lose their swords and stipends; farmers
// pay a land tax in cash and lose their fields in the deflation; daughters go to
// the silk mills; sons are conscripted, or sail for the sugar plantations of
// Hawaii. Money: the yen of 100 sen, which replaced the ryō at par in 1871. A
// rickshaw man made about ¥80 a year in the 1880s; a minister ¥6,000.

export const YEN = (n: number): number => Math.round(n * 100);
export const MJ_START = 1868;
export const MJ_C = 'tokyo1868';

export type MjClass = 'daimyo' | 'shizoku' | 'merchant' | 'artisan' | 'farmer';
export const MJ_CLASS_NAME: Record<MjClass, string> = {
  daimyo: 'A daimyo’s house — the domain’s lord, and from 1884 a peer',
  shizoku: 'A samurai family — two swords, a rice stipend, and pride',
  merchant: 'A merchant family — a shop with a noren curtain and a strongbox',
  artisan: 'A craftsman’s family — a row-house, tools and a trade',
  farmer: 'A farming family — two chō of rice paddy and a mulberry patch',
};
export type MjHome = 'tokyo' | 'osaka' | 'satsuma' | 'choshu' | 'aizu' | 'shinshu';
export const MJ_HOME_NAME: Record<MjHome, string> = {
  tokyo: 'Edo — Tokyo from this autumn', osaka: 'Osaka', satsuma: 'Satsuma (Kagoshima)', choshu: 'Chōshū (Hagi)', aizu: 'Aizu (Wakamatsu)', shinshu: 'Shinshū (a silk village by Lake Suwa)',
};
export const MJ_HOME_PLACE: Record<MjHome, string> = { tokyo: 'Tokyo', osaka: 'Osaka', satsuma: 'Kagoshima', choshu: 'Hagi', aizu: 'Aizu-Wakamatsu', shinshu: 'Suwa' };
export type MjFaith = 'buddhist' | 'christian';
export const MJ_FAITH_NAME: Record<MjFaith, string> = { buddhist: 'Buddhist and Shinto', christian: 'Christian (a hidden Christian family of Urakami)' };

export const ERA_NAMES: { name: string; from: number }[] = [{ name: 'Meiji', from: 1868 }, { name: 'Taishō', from: 1912 }, { name: 'Shōwa', from: 1927 }];
export function eraName(y: number): string { let n = ERA_NAMES[0]!; for (const e of ERA_NAMES) if (y >= e.from) n = e; return `${n.name} ${y - n.from + 1}`; }
export const PMS: { name: string; from: number }[] = [
  { name: 'Prime Minister Itō', from: 1886 }, { name: 'Prime Minister Kuroda', from: 1888 }, { name: 'Prime Minister Yamagata', from: 1890 }, { name: 'Prime Minister Matsukata', from: 1891 },
  { name: 'Prime Minister Itō', from: 1892 }, { name: 'Prime Minister Matsukata', from: 1896 }, { name: 'Prime Minister Ōkuma', from: 1898 }, { name: 'Prime Minister Yamagata', from: 1899 },
  { name: 'Prime Minister Itō', from: 1900 }, { name: 'Prime Minister Katsura', from: 1901 }, { name: 'Prime Minister Saionji', from: 1906 }, { name: 'Prime Minister Katsura', from: 1908 },
  { name: 'Prime Minister Saionji', from: 1911 }, { name: 'Prime Minister Yamamoto', from: 1913 }, { name: 'Prime Minister Ōkuma', from: 1914 }, { name: 'Prime Minister Terauchi', from: 1916 },
  { name: 'Prime Minister Hara', from: 1918 }, { name: 'Prime Minister Takahashi', from: 1922 }, { name: 'Prime Minister Katō', from: 1924 }, { name: 'Prime Minister Wakatsuki', from: 1926 },
];
export function pmOf(y: number): string | undefined { let n: string | undefined; for (const p of PMS) if (y >= p.from) n = p.name; return n; }
export const ELECTIONS = [1890, 1892, 1894, 1898, 1902, 1903, 1904, 1908, 1912, 1915, 1917, 1920, 1924, 1928];

export type MjFx = 'war' | 'peace' | 'tax' | 'deflation' | 'swords' | 'stipends' | 'conscription' | 'christians' | 'diet' | 'kanto' | 'ricecrash' | 'boom' | 'flu' | 'suffrage';
export interface MjChronicle { id: string; y: number; text: string; tone: 'good' | 'bad' | 'neutral'; fx?: MjFx }
export const MJ_CHRONICLE: MjChronicle[] = [
  { id: 'toba', y: 1868, tone: 'neutral', fx: 'war', text: 'War: at Toba and Fushimi, outside Kyoto, the armies of Satsuma and Chōshū have beaten the shogun’s troops under the Emperor’s brocade banner.' },
  { id: 'edo', y: 1868, tone: 'good', text: 'Edo has surrendered without a fight — Saigō and Katsu made the peace over two days of talks. In the autumn the city is renamed Tokyo, the Eastern Capital, and the new era is named Meiji, “enlightened rule”.' },
  { id: 'aizu', y: 1868, tone: 'bad', text: 'Aizu has fallen after a month’s siege of Tsuruga Castle. On Iimori Hill, nineteen boys of the White Tiger company, seeing smoke over the town and believing the castle lost, killed themselves.' },
  { id: 'urakami', y: 1868, tone: 'bad', fx: 'christians', text: 'The new government has kept the old ban on Christianity. The hidden Christians of Urakami, near Nagasaki, are being rounded up and sent into exile across the country.' },
  { id: 'hakodate', y: 1869, tone: 'neutral', text: 'The last of the shogun’s men have surrendered at Hakodate. Ezo, the island of the Ainu, is renamed Hokkaidō, and a Colonisation Office will settle it.' },
  { id: 'prefectures', y: 1871, tone: 'neutral', text: 'The domains are abolished: the lords go to Tokyo, and the country is divided into prefectures run by governors from the capital. The yen replaces the ryō.' },
  { id: 'dampatsu', y: 1871, tone: 'neutral', text: 'An edict says a man may cut off his topknot and wear his hair cropped short. “Tap a cropped head, and it rings with civilisation and enlightenment,” the song goes.' },
  { id: 'emancipation', y: 1871, tone: 'good', text: 'The outcaste orders are abolished in law: the people called eta and hinin are commoners now. The discrimination is not abolished with them.' },
  { id: 'gakusei', y: 1872, tone: 'good', text: 'Every child, boy or girl, is to go to elementary school. The schools charge fees, and many families need the children in the fields.' },
  { id: 'railway', y: 1872, tone: 'good', text: 'The first railway: Shimbashi to Yokohama in fifty-three minutes. The Emperor rode on the first train.' },
  { id: 'tomioka', y: 1872, tone: 'good', text: 'The government’s silk mill at Tomioka has opened, with French machines and French engineers, and the daughters of samurai families as its first workers.' },
  { id: 'conscription', y: 1873, tone: 'neutral', fx: 'conscription', text: 'Conscription: every man of twenty may be called for three years in the army, samurai or not. Some villages riot against the “blood tax”.' },
  { id: 'landtax', y: 1873, tone: 'bad', fx: 'tax', text: 'The land tax is reformed: three per cent of the land’s value every year, paid in cash, not rice — whatever the harvest, whatever the price of rice.' },
  { id: 'christianity', y: 1873, tone: 'good', text: 'The notice boards banning Christianity have come down at last, and the exiles of Urakami are coming home — those who lived.' },
  { id: 'surnames', y: 1875, tone: 'neutral', text: 'Every commoner must now register a family name. Village headmen are inventing them by the hundred.' },
  { id: 'haitorei', y: 1876, tone: 'bad', fx: 'swords', text: 'The sword ban: no one but soldiers and police may wear a sword in public. The samurai stipends are being turned into government bonds — and the bonds pay very little.' },
  { id: 'seinan', y: 1877, tone: 'bad', fx: 'war', text: 'Satsuma has risen. Saigō Takamori leads thirty thousand samurai against the new conscript army of farmers’ sons.' },
  { id: 'shiroyama', y: 1877, tone: 'neutral', text: 'It is over. Saigō died on the hill of Shiroyama above Kagoshima with the last few hundred of his men. The age of the samurai has ended.' },
  { id: 'todai', y: 1877, tone: 'good', text: 'The University of Tokyo has been founded.' },
  { id: 'okubo', y: 1878, tone: 'bad', text: 'Ōkubo Toshimichi, the strongest man in the government, has been murdered on his way to work by samurai from Kaga.' },
  { id: 'okinawa', y: 1879, tone: 'neutral', text: 'The kingdom of the Ryūkyūs has been annexed and made Okinawa Prefecture. The last king has been brought to Tokyo.' },
  { id: 'matsukata', y: 1881, tone: 'bad', fx: 'deflation', text: 'Finance Minister Matsukata is burning paper money to stop the inflation. The price of rice is falling by half — but the land tax is fixed in yen. Farmers are selling their fields to pay it.' },
  { id: 'rokumeikan', y: 1883, tone: 'neutral', text: 'The Rokumeikan, the “Deer-Cry Pavilion”, has opened in Hibiya: balls in Western dress, waltzes and cotillions, to show the foreigners that Japan is civilised.' },
  { id: 'chichibu', y: 1884, tone: 'bad', text: 'In Chichibu, thousands of farmers ruined by debt have risen, burned the moneylenders’ records, and been put down by the army.' },
  { id: 'peerage', y: 1884, tone: 'neutral', text: 'A new peerage on the European model: the old court nobles and the daimyo, and the men who made the Restoration, are now princes, marquises, counts, viscounts and barons.' },
  { id: 'hawaii', y: 1885, tone: 'neutral', text: 'The first contract labourers have sailed for Hawaii on the City of Tokio: three years on the sugar plantations, at wages no farm in Japan can pay.' },
  { id: 'cabinet', y: 1885, tone: 'neutral', text: 'A cabinet, on the European model: Itō Hirobumi is the first prime minister.' },
  { id: 'amamiya', y: 1886, tone: 'neutral', text: 'At the Amamiya silk mill in Kōfu, the women walked out over longer hours and lower pay — the first strike in Japan.' },
  { id: 'constitution', y: 1889, tone: 'good', text: 'The Emperor has given the country a constitution. An Imperial Diet will meet next year. The same morning, the education minister was stabbed for supposedly insulting the Ise shrine; he has died.' },
  { id: 'election', y: 1890, tone: 'neutral', fx: 'diet', text: 'The first general election. Only men of twenty-five who pay fifteen yen a year in direct tax may vote — about one person in a hundred. A new law forbids women even to attend a political meeting.' },
  { id: 'rescript', y: 1890, tone: 'neutral', text: 'The Imperial Rescript on Education: loyalty and filial piety, read aloud in every school before the Emperor’s portrait.' },
  { id: 'nobi', y: 1891, tone: 'bad', text: 'A great earthquake in Mino and Owari: seven thousand dead, and the new brick mills fell like card houses.' },
  { id: 'qing', y: 1894, tone: 'neutral', fx: 'war', text: 'War with China, over Korea.' },
  { id: 'shimonoseki', y: 1895, tone: 'good', fx: 'peace', text: 'Victory over China. Taiwan is a Japanese colony — but Russia, France and Germany have forced Japan to give back the Liaodong peninsula. People are calling it a humiliation.' },
  { id: 'tsunami', y: 1896, tone: 'bad', text: 'A tsunami on the Sanriku coast after an earthquake hardly anyone felt: twenty-two thousand drowned in one night.' },
  { id: 'ainu', y: 1899, tone: 'bad', text: 'The Hokkaidō Former Aborigines Protection Act: the Ainu, whose hunting grounds and salmon rivers have already gone to the settlers, are to be made farmers on small plots, and their children schooled in Japanese ways.' },
  { id: 'ashio', y: 1901, tone: 'bad', text: 'Tanaka Shōzō, who resigned from the Diet to do it, tried to hand the Emperor a petition about the copper poison from the Ashio mine that has killed the fish and the rice in the Watarase valley.' },
  { id: 'alliance', y: 1902, tone: 'good', text: 'An alliance with Great Britain — the first between Japan and a Western power as equals.' },
  { id: 'russia', y: 1904, tone: 'neutral', fx: 'war', text: 'War with Russia. The navy has struck at Port Arthur.' },
  { id: 'tsushima', y: 1905, tone: 'good', fx: 'peace', text: 'Admiral Tōgō has destroyed the Russian fleet in the strait of Tsushima. A peace has been signed at Portsmouth, in America — with no indemnity. In Tokyo, crowds are burning police boxes at Hibiya in protest.' },
  { id: 'gentlemen', y: 1908, tone: 'bad', text: 'The Gentlemen’s Agreement: no more labourers may go to the United States. Wives may still go, to husbands who have seen only their photographs.' },
  { id: 'korea', y: 1910, tone: 'bad', text: 'Korea has been annexed.' },
  { id: 'seito', y: 1911, tone: 'good', text: 'A magazine written by women, Seitō, has appeared. Its first page says: “In the beginning, woman was the sun.”' },
  { id: 'meijidies', y: 1912, tone: 'neutral', text: 'The Emperor Meiji has died. On the night of the funeral, General Nogi, the commander at Port Arthur, killed himself in the old way, and his wife with him. The new era is Taishō.' },
  { id: 'tsingtao', y: 1914, tone: 'neutral', fx: 'war', text: 'Japan has entered the war in Europe on the side of Britain, and taken the German port of Tsingtao in China.' },
  { id: 'boom', y: 1915, tone: 'good', fx: 'boom', text: 'War boom: Europe needs ships, silk and cotton, and the money is pouring in. Shipping men are lighting their way out of geisha houses with hundred-yen notes.' },
  { id: 'riceriots', y: 1918, tone: 'bad', fx: 'ricecrash', text: 'The rice riots: it began with fishermen’s wives in Toyama stopping rice from being shipped out, and spread to every city. The army has been called out.' },
  { id: 'hara', y: 1918, tone: 'good', text: 'Hara Takashi is prime minister — the first commoner, and the first party man, to hold the office.' },
  { id: 'flu', y: 1918, tone: 'bad', fx: 'flu', text: 'The Spanish influenza: nearly four hundred thousand dead in Japan before it is over.' },
  { id: 'hara21', y: 1921, tone: 'bad', text: 'Prime Minister Hara has been stabbed to death at Tokyo Station.' },
  { id: 'kanto', y: 1923, tone: 'bad', fx: 'kanto', text: 'At two minutes to noon on September 1st, the Great Kantō earthquake. Tokyo and Yokohama burned for two days; more than a hundred thousand died. In the days after, rumours spread that Koreans were poisoning the wells, and vigilantes — with some police and soldiers — murdered thousands of Koreans, and Chinese and socialists with them.' },
  { id: 'universal', y: 1925, tone: 'good', fx: 'suffrage', text: 'Every man of twenty-five may now vote, whatever he pays in tax. The same Diet has passed the Peace Preservation Law against anyone who would change the national polity. Women still cannot vote. Radio has come to Tokyo.' },
  { id: 'showa', y: 1926, tone: 'neutral', text: 'The Emperor Taishō has died on Christmas Day. The new era is Shōwa.' },
];

export interface MjWar { id: string; from: number; to: number; name: string; where: string; card: string; won: boolean; deadly?: number }
export const MJ_WARS: MjWar[] = [
  { id: 'boshin', from: 1868, to: 1869, name: 'The Boshin War', where: 'the northern campaign', card: 'boshin', won: true },
  { id: 'seinan', from: 1877, to: 1877, name: 'The Satsuma Rebellion', where: 'Kyūshū', card: 'tabaruzaka', won: true, deadly: 1.5 },
  { id: 'qing', from: 1894, to: 1895, name: 'The war with China', where: 'Korea and Manchuria', card: 'pyongyang', won: true },
  { id: 'portarthur', from: 1904, to: 1904, name: 'The war with Russia', where: 'Port Arthur', card: 'portarthur', won: true, deadly: 2.5 },
  { id: 'mukden', from: 1905, to: 1905, name: 'The war with Russia', where: 'Mukden', card: 'mukden', won: true, deadly: 1.5 },
  { id: 'tsingtao', from: 1914, to: 1914, name: 'The Great War', where: 'Tsingtao', card: 'tsingtao', won: true },
  { id: 'siberia', from: 1918, to: 1922, name: 'The Siberian Intervention', where: 'Siberia', card: 'siberia', won: false },
];
export function mjWarIn(y: number): MjWar | undefined { return MJ_WARS.find((w) => y >= w.from && y <= w.to); }

export interface MjTrade { id: string; name: string; desc: string; pay: number; who: 'men' | 'women' | 'any'; min?: number; from?: number; until?: number; degree?: boolean; place?: string[] }
/** Yearly earnings in yen at the prices of the 1870s–80s (for mill girls and maids, counting their board). */
export const MJ_TRADES: MjTrade[] = [
  { id: 'farmer', name: 'Farmer', pay: 45, who: 'any', desc: 'Rice in the paddies, barley in winter, mulberry for the silkworms.' },
  { id: 'rickshaw', name: 'Rickshaw puller', pay: 80, who: 'men', from: 1870, desc: 'The jinrikisha, invented the year after the Restoration: thirty miles a day at a trot, in straw sandals.' },
  { id: 'carpenter', name: 'Carpenter', pay: 110, who: 'men', desc: 'Tokyo burns and is rebuilt, burns and is rebuilt.' },
  { id: 'silk', name: 'Silk-reeling girl', pay: 45, who: 'women', from: 1872, desc: 'Fourteen hours a day over basins of boiling water, the cocoons unwinding into thread. The wages go home to your father.' },
  { id: 'cotton', name: 'Cotton-mill girl', pay: 50, who: 'women', from: 1883, desc: 'Twelve-hour shifts, day and night, in the spinning mills of Osaka. You sleep in the company dormitory.' },
  { id: 'miner', name: 'Coal miner', pay: 100, who: 'any', from: 1873, desc: 'The pits of Chikuhō and Miike: men cut the coal, and until 1928 women haul it.' },
  { id: 'shopclerk', name: 'Shop apprentice', pay: 40, who: 'men', desc: 'Sweeping the floor at dawn, bowing to customers, and learning the abacus.' },
  { id: 'maid', name: 'Maid in service', pay: 52, who: 'women', desc: 'A rich house in Tokyo, a room off the kitchen, and two days off a year.' },
  { id: 'geisha', name: 'Geisha', pay: 150, who: 'women', min: 40, desc: 'Shamisen, dance and conversation in the teahouses of Shimbashi — and a debt to the house that bought your contract.' },
  { id: 'police', name: 'Policeman', pay: 90, who: 'men', from: 1874, desc: 'A sabre, a white uniform, and a police box on a street corner.' },
  { id: 'teacher', name: 'Schoolteacher', pay: 100, who: 'any', min: 50, from: 1873, desc: 'A new village school, forty children, and the Rescript on Education read aloud every morning.' },
  { id: 'railway', name: 'Railway man', pay: 120, who: 'men', from: 1872, desc: 'The new railways need firemen, signalmen and stationmasters.' },
  { id: 'merchant', name: 'Merchant', pay: 180, who: 'any', desc: 'Rice, cloth, soy sauce or silk — bought cheap, sold dear, and written in the account book.' },
  { id: 'reporter', name: 'Newspaper reporter', pay: 200, who: 'any', min: 55, from: 1872, desc: 'The new dailies: the Yomiuri, the Asahi, the Jiji Shimpō.' },
  { id: 'nurse', name: 'Nurse', pay: 70, who: 'women', min: 45, from: 1885, desc: 'Trained in the new Western way, at the Red Cross hospital.' },
  { id: 'doctor', name: 'Doctor of Western medicine', pay: 700, who: 'any', min: 65, degree: true, desc: 'German textbooks, a stethoscope, and patients who still prefer the herbalist.' },
  { id: 'engineer', name: 'Engineer', pay: 600, who: 'men', min: 60, degree: true, from: 1880, desc: 'Railways, bridges, mines and power stations.' },
  { id: 'plantation', name: 'Sugar plantation worker', pay: 220, who: 'any', place: ['Hawaii'], desc: 'Cutting cane under a luna with a whip, for wages that buy a field back home.' },
  { id: 'farmhand', name: 'Farm labourer in California', pay: 300, who: 'any', place: ['California'], desc: 'Strawberries, grapes and celery, picked by the crate.' },
];
export const MJ_TRADE_BY_ID: Record<string, MjTrade> = Object.fromEntries(MJ_TRADES.map((t) => [t.id, t]));

export interface MjRank { id: string; title: string; pay: number; standing: number; smarts?: number }
export type MjTrack = 'army' | 'office' | 'diet' | 'company';
export const MJ_TRACKS: Record<MjTrack, MjRank[]> = {
  army: [
    { id: 'private', title: 'Private', pay: 15, standing: 0 },
    { id: 'corporal', title: 'Corporal', pay: 40, standing: 10 },
    { id: 'sergeant', title: 'Sergeant', pay: 80, standing: 25 },
    { id: 'lieutenant', title: 'Second lieutenant', pay: 300, standing: 30, smarts: 50 },
    { id: 'captain', title: 'Captain', pay: 600, standing: 45, smarts: 52 },
    { id: 'colonel', title: 'Colonel', pay: 1800, standing: 60, smarts: 55 },
    { id: 'general', title: 'General', pay: 4000, standing: 80, smarts: 58 },
  ],
  office: [
    { id: 'clerk', title: 'Government clerk', pay: 150, standing: 0 },
    { id: 'section', title: 'Section chief', pay: 800, standing: 35, smarts: 50 },
    { id: 'bureau', title: 'Bureau director', pay: 3000, standing: 55, smarts: 55 },
    { id: 'vice', title: 'Vice-minister', pay: 4000, standing: 70, smarts: 58 },
    { id: 'minister', title: 'Minister of State', pay: 6000, standing: 85, smarts: 60 },
  ],
  diet: [
    { id: 'member', title: 'Member of the House of Representatives', pay: 800, standing: 0 },
    { id: 'leader', title: 'Party leader', pay: 2000, standing: 65, smarts: 55 },
    { id: 'premier', title: 'Prime Minister', pay: 12000, standing: 90, smarts: 60 },
  ],
  company: [
    { id: 'clerk', title: 'Company clerk', pay: 240, standing: 0 },
    { id: 'manager', title: 'Branch manager', pay: 800, standing: 30, smarts: 50 },
    { id: 'director', title: 'Company director', pay: 4000, standing: 55, smarts: 55 },
    { id: 'president', title: 'Company president', pay: 15000, standing: 75, smarts: 58 },
  ],
};

/** Wages and prices against the 1870s: the Matsukata deflation, the war booms, and the long rise. */
export function priceLevel(y: number): number {
  if (y <= 1876) return 1;
  if (y <= 1880) return 1.3;
  if (y <= 1885) return 0.85;
  if (y <= 1895) return 1.05;
  if (y <= 1905) return 1.4;
  if (y <= 1914) return 1.7;
  if (y <= 1917) return 2;
  if (y <= 1920) return 3;
  return 2.7;
}
/** What rice fetched against the land tax: farmers were ruined when it fell. */
export function riceLevel(y: number): number { return y >= 1882 && y <= 1885 ? 0.55 : y >= 1878 && y <= 1881 ? 1.4 : y === 1918 ? 1.8 : 1; }
/** A chō of paddy (about a hectare): about ¥30 a year clear for a family that farms it; about ¥250 to buy. */
export const LAND_YIELD = 30;
export const LAND_PRICE = 250;
export const KEEP_ADULT = 28;
export const PASSAGE = 30;
export const UNIVERSITY = 150;
