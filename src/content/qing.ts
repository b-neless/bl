// Canton from 1840: the only port where foreigners could trade with the Qing
// empire, on the eve of the Opium War. A city of guilds, teahouses and flower
// boats; of examination halls with eleven thousand cells; of boat people who
// were born, married and died on the Pearl River. Ahead: two opium wars, the
// Taiping Heavenly Kingdom, the clan wars of the Delta, emigration to Gold
// Mountain and the Nanyang, the end of the examinations, the revolution of 1911,
// the Republic, and the war with Japan. Money: silver taels of a hundred fen.
// A coolie earned about twenty-five taels a year.

export const TAEL = (n: number): number => Math.round(n * 100);
export const QG_START = 1840;
export const QG_C = 'canton1840';

export type QgClass = 'boat' | 'peasant' | 'artisan' | 'merchant' | 'gentry';
export const QG_CLASS_NAME: Record<QgClass, string> = {
  boat: 'A Tanka boat family — born, married and buried from a sampan on the Pearl River',
  peasant: 'A farming family — rice paddies and mulberry dikes in the Delta',
  artisan: 'A craftsman’s family — a guild, a workshop and a shop front',
  merchant: 'A merchant family — a shop in the western suburbs, and dealings with the foreign factories',
  gentry: 'A gentry family — degree-holders, land, an ancestral hall and a library',
};
export type QgPeople = 'punti' | 'hakka' | 'manchu';
export const QG_PEOPLE_NAME: Record<QgPeople, string> = { punti: 'Cantonese', hakka: 'Hakka', manchu: 'Manchu bannerman' };
export const QG_HOOD: Record<QgClass, string> = { boat: 'the river at Shamian', peasant: 'a village in Nanhai', artisan: 'the old city', merchant: 'the western suburbs', gentry: 'the old city' };

export const RULERS: { name: string; from: number }[] = [
  { name: 'the Daoguang Emperor', from: 1840 }, { name: 'the Xianfeng Emperor', from: 1851 }, { name: 'the Tongzhi Emperor', from: 1862 }, { name: 'the Guangxu Emperor', from: 1875 },
  { name: 'the Xuantong Emperor', from: 1909 }, { name: 'President Yuan Shikai', from: 1912 }, { name: 'the warlords', from: 1916 }, { name: 'Chiang Kai-shek', from: 1928 }, { name: 'Mao Zedong', from: 1949 },
];
export function rulerOf(y: number): string { let n = RULERS[0]!.name; for (const p of RULERS) if (y >= p.from) n = p.name; return n; }
/** The provincial examination was held in Canton every third year; the metropolitan one in Beijing the spring after. Abolished in 1905. */
export const provincialYear = (y: number): boolean => y <= 1904 && (y - 1840) % 3 === 0;
export const metropolitanYear = (y: number): boolean => y <= 1904 && (y - 1841) % 3 === 0;

export type QgFx = 'war' | 'peace' | 'taiping' | 'taipingfall' | 'redturban' | 'clanwar' | 'plague' | 'examsend' | 'revolution' | 'republic' | 'japan' | 'liberation' | 'exclusion' | 'famine';
export interface QgChronicle { id: string; y: number; text: string; tone: 'good' | 'bad' | 'neutral'; fx?: QgFx }
export const QG_CHRONICLE: QgChronicle[] = [
  { id: 'lin', y: 1840, tone: 'neutral', fx: 'war', text: 'Last year Commissioner Lin seized twenty thousand chests of the foreigners’ opium and had it dissolved in trenches at Humen. Now the British fleet has come to make war over it.' },
  { id: 'sanyuanli', y: 1841, tone: 'neutral', text: 'The British have taken the forts below the city and Canton has paid six million dollars to be spared. At Sanyuanli, the villagers of the northern suburbs rose with hoes and spears and surrounded a British column in the rain.' },
  { id: 'nanking', y: 1842, tone: 'bad', fx: 'peace', text: 'The Treaty of Nanking: Hong Kong is given to the British, five ports are opened, and the old system of the thirteen Hong merchants of Canton is ended.' },
  { id: 'silver', y: 1846, tone: 'bad', text: 'Silver keeps flowing out of the country to pay for opium. A tael now costs two thousand copper cash, and taxes reckoned in silver are twice as heavy for anyone paid in copper.' },
  { id: 'jintian', y: 1851, tone: 'neutral', fx: 'taiping', text: 'In Guangxi, a Hakka named Hong Xiuquan — who failed the examinations here in Canton four times and then dreamed he was the younger brother of Jesus — has proclaimed the Heavenly Kingdom of Great Peace.' },
  { id: 'nanjing', y: 1853, tone: 'bad', text: 'The Taipings have taken Nanjing and made it their Heavenly Capital. They forbid opium, foot-binding and the queue, and hold land in common — in theory.' },
  { id: 'redturbans', y: 1854, tone: 'bad', fx: 'redturban', text: 'The Red Turbans have risen all around the city. Viceroy Ye has held Canton, and his executioners are beheading rebels and suspects by the hundred every day at the execution ground by the river.' },
  { id: 'clanwars', y: 1855, tone: 'bad', fx: 'clanwar', text: 'War between the Cantonese and the Hakka in the counties to the west: villages burned, captives sold to the coolie ships. It will go on for twelve years.' },
  { id: 'arrow', y: 1856, tone: 'bad', fx: 'war', text: 'The British say the lorcha Arrow was flying their flag when the Viceroy’s men arrested its crew. War again.' },
  { id: 'occupation', y: 1857, tone: 'bad', text: 'British and French troops have stormed Canton. Viceroy Ye has been carried off to Calcutta, and the city is governed by a commission of foreign officers.' },
  { id: 'summerpalace', y: 1860, tone: 'bad', fx: 'peace', text: 'The British and French have burned the Summer Palace outside Beijing. Kowloon is ceded, opium is legal, and Chinese may now sign on to work abroad.' },
  { id: 'taipingfall', y: 1864, tone: 'neutral', fx: 'taipingfall', text: 'Nanjing has fallen to Zeng Guofan’s Hunan army, and the Heavenly Kingdom is over. Twenty million people or more are dead.' },
  { id: 'filature', y: 1874, tone: 'good', text: 'A merchant back from the Nanyang has opened a steam silk filature in Nanhai. Hundreds of young women work the basins.' },
  { id: 'mission', y: 1872, tone: 'good', text: 'Thirty boys — most of them from Guangdong — have sailed for America to study at the government’s expense: the Chinese Educational Mission.' },
  { id: 'famine1877', y: 1877, tone: 'bad', fx: 'famine', text: 'Famine in the north: drought for three years in Shanxi and Henan. Nine million or more are dead.' },
  { id: 'exclusion', y: 1882, tone: 'bad', fx: 'exclusion', text: 'The United States has shut its doors to Chinese labourers: the Exclusion Act. Gold Mountain is closed.' },
  { id: 'zhennan', y: 1885, tone: 'good', fx: 'peace', text: 'At Zhennan Pass on the Vietnamese border, old General Feng Zicai has beaten the French. The war is over.' },
  { id: 'france', y: 1884, tone: 'bad', fx: 'war', text: 'War with France over Vietnam. At Fuzhou, the French sank the Fujian fleet at its moorings in half an hour.' },
  { id: 'plague', y: 1894, tone: 'bad', fx: 'plague', text: 'The plague has come to Canton and Hong Kong: fever, swellings in the groin, and death in three days. Tens of thousands are dying.' },
  { id: 'japan1894', y: 1894, tone: 'bad', fx: 'war', text: 'War with Japan over Korea.' },
  { id: 'shimonoseki', y: 1895, tone: 'bad', fx: 'peace', text: 'Defeat by Japan. Taiwan is lost. In Canton, a doctor named Sun Yat-sen planned a rising; it was betrayed, his comrades beheaded, and he has fled abroad.' },
  { id: 'reform', y: 1898, tone: 'neutral', text: 'The Hundred Days: two Cantonese, Kang Youwei and Liang Qichao, persuaded the Emperor to decree reform after reform. The Empress Dowager has shut him up on an island in the palace lake, and six reformers have been executed.' },
  { id: 'boxers', y: 1900, tone: 'bad', text: 'The Boxers have besieged the foreign legations in Beijing, and eight foreign armies have taken the capital. The viceroys of the south kept their provinces out of it.' },
  { id: 'examsend', y: 1905, tone: 'neutral', fx: 'examsend', text: 'The examinations are abolished after thirteen hundred years. Every young man who has spent his life on the Classics must find something else to do. The new schools teach mathematics, geography and English.' },
  { id: 'boycott', y: 1905, tone: 'neutral', text: 'Canton is boycotting American goods in protest at the treatment of Chinese in America.' },
  { id: 'huanghuagang', y: 1911, tone: 'bad', fx: 'revolution', text: 'On April 27th, Huang Xing led a hundred and thirty men in an attack on the Viceroy’s yamen. It failed; seventy-two were buried on Yellow Flower Mound. In October, the army in Wuchang mutinied, and province after province has declared for a republic. Guangdong has declared independence.' },
  { id: 'republic', y: 1912, tone: 'good', fx: 'republic', text: 'The Republic of China. The last emperor, a boy of six, has abdicated. Men are cutting off their queues in the street, and foot-binding is forbidden.' },
  { id: 'may4', y: 1919, tone: 'neutral', text: 'Students in Beijing have marched against the treaty that gives Germany’s concessions in Shandong to Japan. The New Culture: write in the spoken language, Mr. Science and Mr. Democracy.' },
  { id: 'whampoa', y: 1924, tone: 'good', text: 'Sun Yat-sen has founded a military academy on Whampoa island, with Soviet advisers, and a young officer named Chiang Kai-shek in charge.' },
  { id: 'shakee', y: 1925, tone: 'bad', text: 'On June 23rd, British and French troops on Shamian fired across the creek on a demonstration and killed more than fifty people. Hong Kong and Canton are on strike against the British.' },
  { id: 'northern', y: 1926, tone: 'neutral', fx: 'war', text: 'The Northern Expedition has marched from Canton to unite the country under the Nationalists.' },
  { id: 'commune', y: 1927, tone: 'bad', text: 'The Communists seized Canton in December. Three days later the city was retaken, and thousands were executed.' },
  { id: 'japan1937', y: 1937, tone: 'bad', fx: 'war', text: 'Japan has invaded. Shanghai is a battlefield; Japanese planes are bombing Canton.' },
  { id: 'cantonfalls', y: 1938, tone: 'bad', fx: 'japan', text: 'Canton has fallen to the Japanese. Half the city has fled to Hong Kong and the countryside.' },
  { id: 'victory', y: 1945, tone: 'good', fx: 'peace', text: 'Japan has surrendered. The war is over.' },
  { id: 'civilwar', y: 1946, tone: 'bad', text: 'Civil war between the Nationalists and the Communists, and money that loses half its value in a week.' },
  { id: 'liberation', y: 1949, tone: 'neutral', fx: 'liberation', text: 'The People’s Liberation Army has entered Canton. The Nationalists have fled to Taiwan. In Beijing, Mao Zedong has proclaimed the People’s Republic.' },
];

export interface QgWar { id: string; from: number; to: number; name: string; where: string; card: string; won: boolean; deadly?: number }
export const QG_WARS: QgWar[] = [
  { id: 'opium1', from: 1840, to: 1842, name: 'The Opium War', where: 'the Bogue forts', card: 'humen', won: false, deadly: 1.5 },
  { id: 'taiping', from: 1853, to: 1855, name: 'The Taiping war', where: 'Jiangxi', card: 'taiping', won: true, deadly: 1.5 },
  { id: 'opium2', from: 1856, to: 1860, name: 'The Second Opium War', where: 'Canton', card: 'canton1857', won: false },
  { id: 'taiping2', from: 1861, to: 1864, name: 'The Taiping war', where: 'Nanjing', card: 'jinling', won: true, deadly: 1.5 },
  { id: 'france', from: 1884, to: 1885, name: 'The war with France', where: 'Zhennan Pass', card: 'zhennan', won: true },
  { id: 'japan', from: 1894, to: 1895, name: 'The war with Japan', where: 'Pyongyang', card: 'pyongyang', won: false, deadly: 1.5 },
  { id: 'northern', from: 1926, to: 1928, name: 'The Northern Expedition', where: 'Hunan and Jiangxi', card: 'northern', won: true },
  { id: 'shanghai', from: 1937, to: 1937, name: 'The war with Japan', where: 'Shanghai', card: 'shanghai', won: false, deadly: 2.5 },
  { id: 'resistance', from: 1938, to: 1945, name: 'The war with Japan', where: 'Guangxi', card: 'kunlun', won: true, deadly: 1.5 },
];
export function qgWarIn(y: number): QgWar | undefined { return QG_WARS.find((w) => y >= w.from && y <= w.to); }

export interface QgTrade { id: string; name: string; desc: string; pay: number; who: 'men' | 'women' | 'any'; min?: number; from?: number; until?: number; degree?: boolean; abroad?: string; boatOk?: boolean; heavy?: boolean }
/** Yearly earnings in taels at the prices of the 1840s–80s. */
export const QG_TRADES: QgTrade[] = [
  { id: 'boatman', name: 'Sampan rower', pay: 22, who: 'any', boatOk: true, heavy: true, desc: 'Ferrying passengers and goods across the Pearl River — Tanka women row as well as men.' },
  { id: 'fisher', name: 'Fisher', pay: 21, who: 'any', boatOk: true, heavy: true, desc: 'Nets in the estuary, and fish sold from the boat at dawn.' },
  { id: 'farmer', name: 'Farmer', pay: 16, who: 'any', heavy: true, desc: 'Two crops of rice a year, fish in the ponds, mulberry on the dikes.' },
  { id: 'coolie', name: 'Coolie', pay: 26, who: 'men', boatOk: true, desc: 'A carrying pole and two baskets: the docks, the warehouses, the city gates.' },
  { id: 'carpenter', name: 'Carpenter', pay: 30, who: 'men', desc: 'Houses, shops and coffins.' },
  { id: 'weaver', name: 'Silk weaver', pay: 26, who: 'any', desc: 'A loom in a guild workshop in the western suburbs.' },
  { id: 'reeler', name: 'Silk filature girl', pay: 22, who: 'women', from: 1874, desc: 'The steam filatures of Shunde and Nanhai: basins of hot water, and wages of your own.' },
  { id: 'painter', name: 'Porcelain painter', pay: 30, who: 'any', min: 45, desc: 'Roses and mandarins in enamel on plates for the foreign trade.' },
  { id: 'shop', name: 'Shopkeeper', pay: 40, who: 'any', desc: 'Dried goods, medicine or cloth, and an account book in the drawer.' },
  { id: 'teahouse', name: 'Teahouse keeper', pay: 38, who: 'any', desc: 'Dim sum and tea from dawn, songbirds in cages, and every deal in town made over your tables.' },
  { id: 'hong', name: 'Hong merchant', pay: 600, who: 'men', min: 55, until: 1842, desc: 'One of the thirteen licensed merchants who alone may trade with the foreigners — and who answer for them.' },
  { id: 'comprador', name: 'Comprador', pay: 300, who: 'men', min: 55, from: 1843, desc: 'Go-between for a foreign trading house: pidgin English, guarantees, and a cut of everything.' },
  { id: 'tutor', name: 'Tutor', pay: 30, who: 'men', min: 55, desc: 'Teaching the Classics to the sons of a rich family, while you study for the next examination.' },
  { id: 'herbalist', name: 'Doctor of Chinese medicine', pay: 50, who: 'any', min: 50, desc: 'Pulses, herbs and needles.' },
  { id: 'doctor', name: 'Doctor of Western medicine', pay: 200, who: 'any', min: 60, degree: true, from: 1866, desc: 'Trained at the Canton Hospital’s school, where Sun Yat-sen also studied.' },
  { id: 'amah', name: 'Amah', pay: 18, who: 'women', desc: 'Nurse and servant in a rich household — or, later, a foreign one in Hong Kong.' },
  { id: 'journalist', name: 'Journalist', pay: 60, who: 'any', min: 55, from: 1874, desc: 'The new Chinese newspapers of Hong Kong and Canton.' },
  { id: 'teacher', name: 'Teacher in a new-style school', pay: 45, who: 'any', min: 50, from: 1905, desc: 'Mathematics, geography and English instead of the Classics.' },
  { id: 'railway', name: 'Railway worker', pay: 35, who: 'men', from: 1906, desc: 'The Canton–Kowloon line, and the long road north to Hankou.' },
  { id: 'goldmountain', name: 'Miner and railway worker in California', pay: 140, who: 'men', abroad: 'Gold Mountain', desc: 'Placer claims the white miners gave up, and later the Central Pacific over the Sierra.' },
  { id: 'nanyang', name: 'Tin miner in Malaya', pay: 90, who: 'any', abroad: 'the Nanyang', desc: 'The tin mines of Perak and Selangor, run by Cantonese and Hakka secret societies.' },
];
export const QG_TRADE_BY_ID: Record<string, QgTrade> = Object.fromEntries(QG_TRADES.map((t) => [t.id, t]));

export interface QgRank { id: string; title: string; republic?: string; pay: number; standing: number; smarts?: number }
export type QgTrack = 'army' | 'official';
export const QG_TRACKS: Record<QgTrack, QgRank[]> = {
  army: [
    { id: 'brave', title: 'Soldier', pay: 18, standing: 0 },
    { id: 'sergeant', title: 'Sergeant', pay: 30, standing: 15 },
    { id: 'lieutenant', title: 'Lieutenant', pay: 80, standing: 30, smarts: 50 },
    { id: 'captain', title: 'Captain', pay: 150, standing: 45, smarts: 52 },
    { id: 'colonel', title: 'Colonel', pay: 400, standing: 60, smarts: 55 },
    { id: 'general', title: 'General', pay: 1500, standing: 80, smarts: 58 },
  ],
  official: [
    { id: 'magistrate', title: 'County magistrate', pay: 800, standing: 0 },
    { id: 'prefect', title: 'Prefect', pay: 2500, standing: 50, smarts: 55 },
    { id: 'intendant', title: 'Circuit intendant', pay: 4000, standing: 60, smarts: 57 },
    { id: 'governor', title: 'Provincial governor', republic: 'Provincial chairman', pay: 10000, standing: 75, smarts: 60 },
    { id: 'viceroy', title: 'Viceroy of Liangguang', republic: 'Minister in the national government', pay: 15000, standing: 85, smarts: 62 },
  ],
};

/** Prices against the 1840s: the silver drain, the wars, and the runaway inflation after 1937. */
export function priceLevel(y: number): number {
  if (y < 1850) return 1;
  if (y <= 1864) return 1.3;
  if (y <= 1900) return 1.2;
  if (y <= 1920) return 1.6;
  if (y <= 1936) return 2;
  const t: Record<number, number> = { 1937: 2.5, 1938: 3, 1939: 4, 1940: 6, 1941: 10, 1942: 20, 1943: 40, 1944: 80, 1945: 150, 1946: 200, 1947: 600, 1948: 5000, 1949: 5000 };
  return t[y] ?? 5000;
}
/** A mu of Delta rice land (a fifteenth of a hectare): about 1.2 taels a year clear; about 15 taels to buy. */
export const LAND_YIELD = 1.2;
export const LAND_PRICE = 15;
export const KEEP_ADULT = 9;
export const PASSAGE = 40;
export const DEGREE_PRICE = 120;
export const OFFICE_PRICE = 2000;
