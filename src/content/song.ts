// Song China from AD 1100, when Huizong took the throne in Kaifeng, the Eastern
// Capital: a city of a million people on the Bian canal, with restaurants open all
// night, printed books, paper money and the civil service examinations. Then the
// Jurchen conquest of the north in 1127, the flight south, and Lin’an (Hangzhou)
// as the temporary capital on West Lake, until the Mongols took it in 1276.
// Money: bronze cash (wen), strung in strings (guan) — nominally a thousand coins
// to the string, though a "short string" of about 770 passed as one. Prices and pay
// follow the Song figures: a labourer earned about a hundred cash a day.

export const STR = (n: number): number => Math.round(n * 1000);
export const SONG_START = 1100;
export const SONG_C = 'kaifeng1100';

export type SongClass = 'farmer' | 'artisan' | 'merchant' | 'gentry' | 'soldier';
export const SONG_CLASS_NAME: Record<SongClass, string> = {
  farmer: 'A farming family — rice and wheat on the plain outside the walls',
  artisan: 'A family of craftsmen — silk, porcelain, printing and iron',
  merchant: 'A merchant family — tea, salt, silk and the canal boats',
  gentry: 'A gentry family — land, books, and sons who sit the examinations',
  soldier: 'A soldier’s family — the Imperial Army, paid in cash and grain',
};
export type SongFaith = 'buddhist' | 'daoist' | 'jewish';
export const SONG_FAITH_NAME: Record<SongFaith, string> = { buddhist: 'Buddhist', daoist: 'Daoist', jewish: 'Jewish' };

export const SONG_RULERS: { name: string; from: number; to: number; capital: string }[] = [
  { name: 'Emperor Huizong', from: 1100, to: 1125, capital: 'Kaifeng' },
  { name: 'Emperor Qinzong', from: 1126, to: 1126, capital: 'Kaifeng' },
  { name: 'Emperor Gaozong', from: 1127, to: 1162, capital: 'Lin’an' },
  { name: 'Emperor Xiaozong', from: 1163, to: 1189, capital: 'Lin’an' },
  { name: 'Emperor Guangzong', from: 1190, to: 1194, capital: 'Lin’an' },
  { name: 'Emperor Ningzong', from: 1195, to: 1224, capital: 'Lin’an' },
  { name: 'Emperor Lizong', from: 1225, to: 1264, capital: 'Lin’an' },
  { name: 'Emperor Duzong', from: 1265, to: 1274, capital: 'Lin’an' },
  { name: 'the boy Emperor Gong', from: 1275, to: 1276, capital: 'Lin’an' },
  { name: 'Kublai, the Great Khan', from: 1277, to: 1294, capital: 'Dadu' },
  { name: 'the Yuan emperors', from: 1295, to: 1367, capital: 'Dadu' },
  { name: 'the Hongwu Emperor of the Ming', from: 1368, to: 1398, capital: 'Nanjing' },
  { name: 'the Ming emperors', from: 1399, to: 9999, capital: 'Beijing' },
];
export function emperorOf(y: number): string { return SONG_RULERS.find((r) => y >= r.from && y <= r.to)?.name ?? 'the Emperor'; }
export function songCapital(y: number): string { return SONG_RULERS.find((r) => y >= r.from && y <= r.to)?.capital ?? 'Kaifeng'; }
/** The Song dynasty itself: after 1276 the Mongols rule. */
export const songRules = (y: number): boolean => y <= 1276;

/** The metropolitan examinations were held every three years (from 1066); the Yuan abolished them until 1315. */
export function examYear(y: number): boolean {
  if (y >= 1103 && y <= 1274) return (y - 1103) % 3 === 0 && y !== 1127;
  return y >= 1315 && (y - 1315) % 3 === 0;
}

export type SongFx = 'building' | 'jingkang' | 'raid' | 'paper' | 'inflation' | 'visitor' | 'yuan' | 'exams' | 'famine' | 'synagogue' | 'flood';
export interface SongChronicle { id: string; y: number; text: string; tone: 'good' | 'bad' | 'neutral'; fx?: SongFx }
export const SONG_CHRONICLE: SongChronicle[] = [
  { id: 'huizong', y: 1100, tone: 'good', text: 'The young Huizong is emperor. He paints birds and flowers better than the masters of his painting academy, and writes in a thin, elegant hand people call “slender gold”.' },
  { id: 'caijing', y: 1102, tone: 'neutral', text: 'Cai Jing is chief councillor. The followers of the old conservative party have been blacklisted, and their names are being carved in stone at every prefecture.' },
  { id: 'flowerrock', y: 1105, tone: 'bad', text: 'The Flower and Rock Network: officials are seizing strange rocks and rare trees across the south and shipping them up the canal for the emperor’s gardens. Barges, bridges and houses are torn down to get them through.' },
  { id: 'genyue', y: 1117, tone: 'neutral', fx: 'building', text: 'The emperor’s great garden, the Northeast Mountain, is being built inside the city: an artificial mountain of rocks, pavilions and rare animals.' },
  { id: 'fangla', y: 1120, tone: 'bad', text: 'Fang La, a lacquer-tree owner in Zhejiang ruined by the Flower and Rock Network, has risen in revolt. Hundreds of thousands have joined him.' },
  { id: 'alliance', y: 1120, tone: 'neutral', text: 'The court has made an alliance by sea with the Jurchens of the far north against the Liao. Together they will take back the Sixteen Prefectures.' },
  { id: 'songjiang', y: 1121, tone: 'neutral', text: 'The outlaw Song Jiang and his band, who have raided across Shandong, have surrendered to the government. The storytellers are already telling their tales.' },
  { id: 'yanjing', y: 1122, tone: 'bad', text: 'The Song army has been routed at Yanjing by what was left of the Liao. The Jurchens took the city themselves — and have sold it back to us, emptied.' },
  { id: 'abdicate', y: 1125, tone: 'bad', text: 'The Jurchens have turned on us and are riding south. Huizong has given up the throne to his son and fled the city.' },
  { id: 'siege1', y: 1126, tone: 'bad', text: 'The Jurchens besieged Kaifeng. Li Gang held the walls, and the court bought them off with mountains of gold, silver and silk. They will be back.' },
  { id: 'jingkang', y: 1127, tone: 'bad', fx: 'jingkang', text: 'The Jingkang disaster. Kaifeng has fallen to the Jurchens. Both emperors, the empresses and three thousand of the court have been carried off to the north. Prince Zhao Gou has been proclaimed emperor in the south.' },
  { id: 'wuzhu', y: 1130, tone: 'bad', fx: 'raid', text: 'The Jurchen general Wuzhu crossed the Yangtze and plundered Hangzhou. The emperor escaped to sea. Han Shizhong trapped Wuzhu’s fleet on the river for forty-eight days on the way back — his wife Liang Hongyu beat the war drum.' },
  { id: 'liqingzhao', y: 1132, tone: 'neutral', text: 'The poet Li Qingzhao has come south too, a widow, with what is left of the great collection of books and bronzes she and her husband gathered.' },
  { id: 'linan', y: 1138, tone: 'good', fx: 'building', text: 'Hangzhou has been named Lin’an, the “temporary capital”. Palaces are going up on Phoenix Hill, and the city is filling with people from the north.' },
  { id: 'shaoxing', y: 1141, tone: 'bad', text: 'Peace with the Jin at Shaoxing: the border is the Huai river, and we pay them silver and silk every year. General Yue Fei, who wanted to march on Kaifeng, is in prison.' },
  { id: 'yuefei', y: 1142, tone: 'bad', text: 'Yue Fei has been put to death on the chief councillor Qin Hui’s orders, on the charge of “perhaps”. People spit when they say Qin Hui’s name.' },
  { id: 'huizi', y: 1160, tone: 'neutral', fx: 'paper', text: 'The government is issuing paper money, the huizi, in Lin’an. A note is worth a string of cash — as long as people trust it.' },
  { id: 'caishi', y: 1161, tone: 'good', text: 'The Jin emperor Hailing came to cross the Yangtze at Caishi. Yu Yunwen’s paddle-wheel warships and thunderclap bombs drove his fleet back. Hailing has been murdered by his own officers.' },
  { id: 'yuefei2', y: 1162, tone: 'good', text: 'The new emperor has cleared Yue Fei’s name. He is to be buried with honour by West Lake.' },
  { id: 'synagogue', y: 1163, tone: 'neutral', fx: 'synagogue', text: 'Travellers from the north say the Jews of Kaifeng have built a new synagogue under the Jin, with the permission of the Jurchen court.' },
  { id: 'falselearning', y: 1196, tone: 'bad', text: 'The teachings of Zhu Xi have been banned as “false learning”. His followers are barred from office and from the examinations.' },
  { id: 'han', y: 1207, tone: 'bad', text: 'The northern war has failed. Han Tuozhou, who started it, has been beaten to death, and his head sent to the Jin to make peace.' },
  { id: 'mongols', y: 1215, tone: 'neutral', text: 'Word from the north: a new people, the Mongols, under a khan called Genghis, have taken the Jin capital at Zhongdu and burned it.' },
  { id: 'jinfalls', y: 1234, tone: 'neutral', text: 'The Jin are finished — the last Jin emperor died at Caizhou, besieged by the Mongols and our army together.' },
  { id: 'zhuxi', y: 1241, tone: 'good', fx: 'exams', text: 'Zhu Xi’s commentaries on the Four Books are now the orthodox teaching, and the examinations follow them.' },
  { id: 'inflation', y: 1247, tone: 'bad', fx: 'inflation', text: 'The paper money has lost most of its value: the government prints more every year to pay for the war. Prices are rising every month.' },
  { id: 'mongke', y: 1259, tone: 'good', text: 'The Great Khan Möngke has died before the fortress of Diaoyu in Sichuan. The Mongol armies have gone home to choose another khan.' },
  { id: 'jiasidao', y: 1260, tone: 'neutral', text: 'Jia Sidao is chief councillor. He is buying up land for the state, and keeps fighting crickets.' },
  { id: 'xiangyang', y: 1268, tone: 'bad', text: 'The Mongols under Kublai are besieging Xiangyang, the gate to the Yangtze.' },
  { id: 'xiangyangfalls', y: 1273, tone: 'bad', text: 'Xiangyang has fallen after five years. Engineers from Persia built the Mongols great counterweight engines that smashed the walls.' },
  { id: 'surrender', y: 1276, tone: 'bad', fx: 'yuan', text: 'Lin’an has surrendered to the Mongol general Bayan without a fight. The empress dowager and the boy emperor have been taken north. The city has been spared.' },
  { id: 'yamen', y: 1279, tone: 'bad', text: 'At Yamen, in the far south, the last Song fleet was destroyed. The minister Lu Xiufu took the eight-year-old emperor on his back and jumped into the sea. The Song is over.' },
  { id: 'polo', y: 1280, tone: 'neutral', fx: 'visitor', text: 'A young Venetian in the Great Khan’s service has been sent to the city. He calls it Quinsai, and says it is the finest and noblest city in the world.' },
  { id: 'examsback', y: 1314, tone: 'good', fx: 'exams', text: 'The Yuan are bringing back the examinations from next year — with separate lists and quotas for Mongols, other foreigners, northerners and southerners.' },
  { id: 'yellowriver', y: 1344, tone: 'bad', fx: 'flood', text: 'The Yellow River has broken its banks and changed its course. Floods and famine in the north.' },
  { id: 'redturbans', y: 1351, tone: 'bad', text: 'The Red Turbans have risen against the Mongols. The whole country is in revolt.' },
  { id: 'ming', y: 1368, tone: 'good', text: 'Zhu Yuanzhang, once a beggar monk, has proclaimed the Ming dynasty. The Mongols have fled Dadu for the steppe.' },
];

export interface SongWar { id: string; from: number; to: number; name: string; where: string; card: string; won: boolean; deadly?: number }
export const SONG_WARS: SongWar[] = [
  { id: 'xixia', from: 1114, to: 1119, name: 'The war with the Western Xia', where: 'the north-west frontier', card: 'xixia', won: true },
  { id: 'fangla', from: 1120, to: 1121, name: 'Putting down Fang La’s rebellion', where: 'Zhejiang', card: 'fangla', won: true },
  { id: 'yanjing', from: 1122, to: 1122, name: 'The march on Yanjing', where: 'Yanjing', card: 'yanjing', won: false },
  { id: 'jingkang', from: 1126, to: 1127, name: 'The defence of Kaifeng', where: 'Kaifeng', card: 'kaifeng', won: false, deadly: 2 },
  { id: 'yuefei', from: 1134, to: 1140, name: 'Yue Fei’s campaigns in the north', where: 'Yancheng', card: 'yancheng', won: true },
  { id: 'caishi', from: 1161, to: 1161, name: 'The Jin invasion', where: 'the Yangtze at Caishi', card: 'caishi', won: true },
  { id: 'kaixi', from: 1206, to: 1207, name: 'Han Tuozhou’s northern war', where: 'the Huai river', card: 'huai', won: false },
  { id: 'luoyang', from: 1234, to: 1234, name: 'The march to retake Kaifeng and Luoyang', where: 'Luoyang', card: 'luoyang', won: false },
  { id: 'diaoyu', from: 1258, to: 1259, name: 'The defence of Sichuan', where: 'Diaoyu fortress', card: 'diaoyu', won: true },
  { id: 'xiangyang', from: 1268, to: 1273, name: 'The siege of Xiangyang', where: 'Xiangyang', card: 'xiangyang', won: false, deadly: 1.5 },
  { id: 'yangtze', from: 1275, to: 1276, name: 'The Mongol advance down the Yangtze', where: 'Dingjiazhou', card: 'dingjiazhou', won: false, deadly: 1.5 },
];
export function songWarIn(y: number): SongWar | undefined { return SONG_WARS.find((w) => y >= w.from && y <= w.to); }

export interface SongTrade { id: string; name: string; desc: string; pay: number; who: 'men' | 'women' | 'any'; min?: number }
/** Yearly earnings in strings of cash for an ordinary practitioner. */
export const SONG_TRADES: SongTrade[] = [
  { id: 'farmer', name: 'Farmer', pay: 20, who: 'any', desc: 'Wheat and millet in the north; in the south, two crops of rice a year from the new Champa seed.' },
  { id: 'weaver', name: 'Silk weaver', pay: 40, who: 'any', desc: 'Silk on the draw-loom: damask, gauze and brocade for the city and the tribute to the north.' },
  { id: 'potter', name: 'Potter', pay: 32, who: 'any', desc: 'Celadon and white porcelain — the kilns ship it as far as Cairo.' },
  { id: 'carpenter', name: 'Carpenter', pay: 36, who: 'men', desc: 'Houses, bridges, boats and the great timber halls of the temples.' },
  { id: 'smith', name: 'Ironsmith', pay: 40, who: 'men', desc: 'Coal-fired furnaces turn out more iron than anywhere in the world: ploughs, pans, nails and armour.' },
  { id: 'printer', name: 'Woodblock printer', pay: 44, who: 'any', min: 45, desc: 'Cutting blocks and printing books — the classics, almanacs, medical texts and exam crib books.' },
  { id: 'boatman', name: 'Canal boatman', pay: 30, who: 'men', desc: 'Grain barges on the Bian canal, and in the south the boats of the rivers and West Lake.' },
  { id: 'teahouse', name: 'Teahouse keeper', pay: 50, who: 'any', desc: 'Tea whisked to a froth, snacks, and the gossip of the whole street.' },
  { id: 'storyteller', name: 'Storyteller', pay: 34, who: 'any', desc: 'Tales of the Three Kingdoms and the outlaws of the marsh, in the pleasure quarters.' },
  { id: 'teamerchant', name: 'Tea merchant', pay: 110, who: 'any', desc: 'Tea bricks and loose leaf from Fujian and Sichuan, by canal and by caravan.' },
  { id: 'saltmerchant', name: 'Salt merchant', pay: 150, who: 'men', min: 50, desc: 'Salt is a government monopoly; you buy vouchers at the capital and collect at the salt fields.' },
  { id: 'pawnbroker', name: 'Pawnbroker', pay: 90, who: 'any', min: 45, desc: 'Loans against clothes, jewellery and bronzes — and sometimes against a whole harvest.' },
  { id: 'physician', name: 'Physician', pay: 70, who: 'any', min: 55, desc: 'Pulses, herbs and acupuncture, from printed medical books the government gives out.' },
];
export const SONG_TRADE_BY_ID: Record<string, SongTrade> = Object.fromEntries(SONG_TRADES.map((t) => [t.id, t]));

export interface SongRank { id: string; title: string; pay: number; standing: number; smarts?: number }
export const SONG_ARMY: SongRank[] = [
  { id: 'soldier', title: 'Soldier of the Imperial Army', pay: 30, standing: 0 },
  { id: 'sergeant', title: 'Sergeant', pay: 60, standing: 15 },
  { id: 'commander', title: 'Battalion commander', pay: 240, standing: 35 },
  { id: 'general', title: 'General', pay: 2000, standing: 65 },
];
export const SONG_CIVIL: SongRank[] = [
  { id: 'registrar', title: 'County registrar', pay: 150, standing: 0, smarts: 55 },
  { id: 'magistrate', title: 'County magistrate', pay: 400, standing: 30, smarts: 60 },
  { id: 'prefect', title: 'Prefect', pay: 1000, standing: 50, smarts: 62 },
  { id: 'viceminister', title: 'Vice-minister', pay: 2500, standing: 65, smarts: 66 },
  { id: 'councillor', title: 'Chief Councillor', pay: 6000, standing: 80, smarts: 70 },
];
export const SONG_CLOISTER: SongRank[] = [
  { id: 'novice', title: 'Novice', pay: 0, standing: 0 },
  { id: 'monk', title: 'Ordained monk', pay: 20, standing: 20, smarts: 45 },
  { id: 'abbot', title: 'Abbot', pay: 160, standing: 50, smarts: 55 },
  { id: 'fivemountains', title: 'Abbot of one of the Five Mountains', pay: 500, standing: 70, smarts: 62 },
];

/** Ten mu of good rice land: about 7 strings a year after rent, tax and seed; about 70 to buy. */
export const LAND_YIELD = 7;
export const LAND_PRICE = 70;
/** An ordination certificate, sold by the government: 130 strings in 1067, far more by the 1160s. */
export const CERTIFICATE_PRICE = 120;
export const KAIFENG_QUARTERS = ['the Bian canal by the Rainbow Bridge', 'the Xiangguo temple market', 'the street of the Pan Tower', 'outside the Song Gate', 'the Zhouqiao bridge', 'the inner city near the palace', 'the lane of the synagogue'];
export const LINAN_QUARTERS = ['the Imperial Way', 'the shore of West Lake', 'the Qinghe market', 'the Zhongwa pleasure quarter', 'below Phoenix Hill', 'by the Qiantang river'];
