// The Mongol Empire from 1206: the year the tribes of the steppe raised Temüjin as
// Chinggis Khan beside the Onon river. Ahead: the conquest of the Tanguts and the
// Jin, the destruction of Khwarazm, Karakorum, the Rus and Hungary, the sack of
// Baghdad, Ain Jalut, Kublai's Yuan and Khanbaliq, the fleets against Japan, the
// fall of the Song, Marco Polo, the plague, the Red Turbans and the flight back to
// the steppe in 1368. Money: silver, counted in qian (ten to the liang, five hundred
// liang to the great sükhe ingot). A herding family's wealth was its herd.

export const LG = (n: number): number => Math.round(n * 10);
export const MN_START = 1206;
export const MN_C = 'mongol1206';
export const STEPPE = 'the steppe by the Onon';
export const KARAKORUM = 'Karakorum';
export const KHANBALIQ = 'Khanbaliq';
export const SAMARKAND = 'Samarkand';

export type MnClass = 'arat' | 'noyan' | 'smith' | 'merchant' | 'han';
export const MN_CLASS_NAME: Record<MnClass, string> = {
  arat: 'A herding family — two gers, sixty sheep, a dozen horses, and the men called up for every war',
  noyan: 'A noble family — a thousand head of horses, a following of herders, and a place at the khan’s council',
  smith: 'A blacksmith’s family of the camp — arrowheads, stirrups and bits, and freedom from the tax',
  merchant: 'A Muslim merchant family — partners of the khan’s treasury, with caravans on the silk road',
  han: 'A Han scholar’s family in Zhongdu — books, calligraphy, and a city about to be conquered',
};
export type MnFaith = 'tengri' | 'buddhist' | 'muslim' | 'christian';
export const MN_FAITH_NAME: Record<MnFaith, string> = { tengri: 'Eternal Blue Heaven', buddhist: 'Buddhist', muslim: 'Muslim', christian: 'Church of the East' };

export const RULERS: { name: string; from: number }[] = [
  { name: 'Chinggis Khan', from: 1206 }, { name: 'Tolui, regent', from: 1227 }, { name: 'Ögedei Khan', from: 1229 }, { name: 'Töregene Khatun, regent', from: 1242 },
  { name: 'Güyük Khan', from: 1246 }, { name: 'Oghul Qaimish, regent', from: 1248 }, { name: 'Möngke Khan', from: 1251 }, { name: 'Kublai Khan', from: 1260 },
  { name: 'Temür Khan', from: 1294 }, { name: 'Külüg Khan', from: 1307 }, { name: 'Ayurbarwada Khan', from: 1311 }, { name: 'Toghon Temür Khan', from: 1333 },
];
export function rulerOf(y: number): string { let n = RULERS[0]!.name; for (const p of RULERS) if (y >= p.from) n = p.name; return n; }
/** Where the court is: the camp until Karakorum is walled (1235), Khanbaliq from 1267. */
export function capital(y: number): string { return y >= 1267 ? KHANBALIQ : y >= 1235 ? KARAKORUM : STEPPE; }
/** The Yuan order of peoples: Mongols, then Semu (western peoples), then Han, then southerners. */
export const yuan = (y: number): boolean => y >= 1271 && y < 1368;

export type MnFx = 'kurultai' | 'zhongdu' | 'otrar' | 'death' | 'karakorum' | 'baghdad' | 'civilwar' | 'yuan' | 'exams' | 'plague' | 'flood' | 'fall' | 'paper';
export interface MnChronicle { id: string; y: number; text: string; tone: 'good' | 'bad' | 'neutral'; fx?: MnFx }
export const MN_CHRONICLE: MnChronicle[] = [
  { id: 'kurultai', y: 1206, tone: 'good', fx: 'kurultai', text: 'By the source of the Onon, under the white standard of nine yak tails, the great kurultai has raised Temüjin as Chinggis Khan, lord of all who live in felt tents.' },
  { id: 'decimal', y: 1206, tone: 'neutral', text: 'The Khan has broken up the old tribes: every man now belongs to a ten, a hundred, a thousand. The Yassa is the law, and the keshig guards the Khan day and night.' },
  { id: 'uighur', y: 1209, tone: 'good', text: 'The Uighurs have submitted without a fight. Their script is now the script of the Mongols, and their scribes write the Khan’s orders.' },
  { id: 'zhongdu', y: 1215, tone: 'bad', fx: 'zhongdu', text: 'Zhongdu, the capital of the Jin, has fallen and burned for a month. Travellers say the bones of the dead made the ground white.' },
  { id: 'yelu', y: 1218, tone: 'neutral', text: 'The Khan has taken a Khitan scholar, Yelü Chucai, into his service — a man with a long beard who reads the stars and argues that conquered peasants pay more in taxes than in corpses.' },
  { id: 'otrar', y: 1218, tone: 'bad', fx: 'otrar', text: 'At Otrar, the governor of the Shah of Khwarazm has murdered the Khan’s caravan of merchants, and the Shah has shaved the beards of his envoys. The Khan went up a mountain alone, and prayed for three days.' },
  { id: 'jebe', y: 1223, tone: 'neutral', text: 'Jebe and Subutai have ridden round the Caspian, over the Caucasus, and beaten the Rus princes on the Kalka river — on a scouting expedition.' },
  { id: 'death', y: 1227, tone: 'bad', fx: 'death', text: 'Chinggis Khan is dead, in the land of the Tanguts. They carried him back to the Burkhan Khaldun and buried him in secret; the escort killed everyone who saw the procession.' },
  { id: 'ogedei', y: 1229, tone: 'neutral', text: 'The kurultai has raised Ögedei, the third son, as Great Khan. He likes wine, and building.' },
  { id: 'jin', y: 1234, tone: 'good', text: 'The Jin dynasty is finished: its last emperor hanged himself in Caizhou.' },
  { id: 'karakorum', y: 1235, tone: 'good', fx: 'karakorum', text: 'Ögedei has walled a city in the Orkhon valley: Karakorum. A palace, a Muslim quarter and a Chinese quarter, mosques, temples, a church — and the yam stations spreading from it in every direction.' },
  { id: 'rus', y: 1240, tone: 'bad', text: 'Batu and Subutai have taken Kiev. The Rus princes pay tribute now.' },
  { id: 'hungary', y: 1241, tone: 'neutral', text: 'The armies have crushed the Poles at Legnica and the Hungarians at Mohi, and reached the Adriatic. Then the news came that Ögedei is dead, and they turned for home.' },
  { id: 'toregene', y: 1242, tone: 'neutral', text: 'Töregene Khatun, Ögedei’s widow, rules the empire as regent — and has dismissed Yelü Chucai.' },
  { id: 'carpini', y: 1246, tone: 'neutral', text: 'A friar from the Pope, John of Plano Carpini, was at Güyük’s enthronement with four thousand envoys. Güyük’s answer to the Pope: come in person and pay homage.' },
  { id: 'sorghaghtani', y: 1251, tone: 'good', text: 'Sorghaghtani Beki, Tolui’s widow, a Christian of the Kerait, has made her son Möngke Great Khan. They say she is the cleverest person in the empire.' },
  { id: 'rubruck', y: 1254, tone: 'neutral', text: 'Another friar, William of Rubruck, is at Karakorum. In the palace there is a silver tree made by a Parisian goldsmith, with four pipes that pour wine, mare’s milk, mead and rice beer.' },
  { id: 'baghdad', y: 1258, tone: 'bad', fx: 'baghdad', text: 'Hülegü has taken Baghdad. The last Abbasid caliph was rolled in a carpet and trampled by horses, so that no royal blood touched the earth. The Tigris ran black with the ink of the House of Wisdom.' },
  { id: 'mongke', y: 1259, tone: 'neutral', text: 'Möngke Khan has died before the walls of a Song fortress, of dysentery or an arrow. Now his brothers will fight.' },
  { id: 'ainjalut', y: 1260, tone: 'bad', text: 'At Ain Jalut, in Palestine, the Mamluks of Egypt have beaten a Mongol army. It has never happened before.' },
  { id: 'civilwar', y: 1260, tone: 'bad', fx: 'civilwar', text: 'Two kurultais, two Great Khans: Kublai in China, Ariq Böke at Karakorum. The empire is at war with itself.' },
  { id: 'kublai', y: 1264, tone: 'neutral', text: 'Ariq Böke has surrendered to his brother. Kublai is Great Khan — but the khans of the Golden Horde, the Ilkhanate and Chagatai go their own way.' },
  { id: 'dadu', y: 1267, tone: 'good', text: 'Kublai is building a new capital beside the ruins of Zhongdu: Dadu — Khanbaliq, the city of the Khan — with a grid of streets, a lake, and a palace roofed in coloured tiles.' },
  { id: 'yuan', y: 1271, tone: 'neutral', fx: 'yuan', text: 'Kublai has proclaimed a dynasty in the Chinese manner: the Great Yuan. The people are ranked: Mongols, then the Semu — Muslims, Uighurs, westerners — then the northern Han, and last the southerners.' },
  { id: 'polo', y: 1275, tone: 'neutral', text: 'Three Venetians have reached Shangdu, the summer palace: two merchant brothers and a boy called Marco, who seems to remember everything.' },
  { id: 'song', y: 1279, tone: 'neutral', text: 'At Yamen, the last Song minister has jumped into the sea with the boy emperor on his back. All China belongs to the Khan.' },
  { id: 'kamikaze', y: 1281, tone: 'bad', text: 'The second fleet against Japan — four thousand ships — has been destroyed by a typhoon in Hakata bay. The Japanese call it the divine wind.' },
  { id: 'paper', y: 1287, tone: 'neutral', fx: 'paper', text: 'New paper money, the zhiyuan chao. Silver is to be handed in at the treasury.' },
  { id: 'kublaideath', y: 1294, tone: 'neutral', text: 'Kublai Khan is dead, eighty years old, too fat to ride, grieving still for his wife Chabi.' },
  { id: 'exams', y: 1315, tone: 'good', fx: 'exams', text: 'The civil service examinations are restored — with separate, easier papers, and equal quotas, for Mongols and Semu.' },
  { id: 'famine', y: 1331, tone: 'bad', fx: 'plague', text: 'A pestilence in Hebei: they say nine in ten have died in some places. It is moving west along the caravan roads.' },
  { id: 'flood', y: 1344, tone: 'bad', fx: 'flood', text: 'The Yellow River has burst its dikes and changed its course. Famine, and a hundred thousand men drafted to dig it a new bed.' },
  { id: 'redturbans', y: 1351, tone: 'bad', text: 'The Red Turbans have risen in the south, waiting for the Buddha Maitreya. A stone man with one eye was found in the river: “When he appears, the empire will fall.”' },
  { id: 'zhu', y: 1356, tone: 'neutral', text: 'A former monk and beggar, Zhu Yuanzhang, has taken Nanjing.' },
  { id: 'fall', y: 1368, tone: 'bad', fx: 'fall', text: 'The Ming armies are at Khanbaliq. Toghon Temür Khan has fled north through the Jiande gate, back to the steppe. The Yuan is over.' },
];

export interface MnWar { id: string; from: number; to: number; name: string; where: string; card: string; won: boolean; deadly?: number }
export const MN_WARS: MnWar[] = [
  { id: 'xixia', from: 1209, to: 1209, name: 'The war with the Tanguts', where: 'Xi Xia', card: 'xixia', won: true },
  { id: 'badger', from: 1211, to: 1211, name: 'The war with the Jin', where: 'the Badger’s Mouth pass', card: 'badger', won: true },
  { id: 'zhongdu', from: 1214, to: 1215, name: 'The war with the Jin', where: 'Zhongdu', card: 'zhongdu', won: true },
  { id: 'bukhara', from: 1220, to: 1220, name: 'The war with Khwarazm', where: 'Bukhara and Samarkand', card: 'bukhara', won: true },
  { id: 'urgench', from: 1221, to: 1221, name: 'The war with Khwarazm', where: 'Urgench', card: 'urgench', won: true, deadly: 1.5 },
  { id: 'kalka', from: 1223, to: 1223, name: 'The western reconnaissance', where: 'the Kalka river', card: 'kalka', won: true },
  { id: 'yinchuan', from: 1226, to: 1227, name: 'The last war with the Tanguts', where: 'Yinchuan', card: 'yinchuan', won: true },
  { id: 'sanfeng', from: 1232, to: 1232, name: 'The war with the Jin', where: 'Sanfeng mountain', card: 'sanfeng', won: true },
  { id: 'kiev', from: 1237, to: 1240, name: 'The western campaign', where: 'Ryazan and Kiev', card: 'kiev', won: true },
  { id: 'mohi', from: 1241, to: 1241, name: 'The western campaign', where: 'Mohi', card: 'mohi', won: true },
  { id: 'baghdad', from: 1258, to: 1258, name: 'Hülegü’s campaign', where: 'Baghdad', card: 'baghdad', won: true },
  { id: 'ainjalut', from: 1260, to: 1260, name: 'Hülegü’s campaign', where: 'Ain Jalut', card: 'ainjalut', won: false, deadly: 1.5 },
  { id: 'xiangyang', from: 1268, to: 1273, name: 'The war with the Song', where: 'Xiangyang', card: 'xiangyang', won: true },
  { id: 'yamen', from: 1279, to: 1279, name: 'The war with the Song', where: 'Yamen', card: 'yamen', won: true },
  { id: 'koan', from: 1281, to: 1281, name: 'The invasion of Japan', where: 'Hakata bay', card: 'koan', won: false, deadly: 3 },
  { id: 'bachdang', from: 1288, to: 1288, name: 'The war with Dai Viet', where: 'the Bach Dang river', card: 'bachdang', won: false, deadly: 2 },
  { id: 'redturbans', from: 1352, to: 1355, name: 'The Red Turban rebellion', where: 'the Huai river', card: 'redturbans', won: false },
  { id: 'dadu', from: 1368, to: 1368, name: 'The fall of the Yuan', where: 'Khanbaliq', card: 'dadu', won: false },
];
export function mnWarIn(y: number): MnWar | undefined { return MN_WARS.find((w) => y >= w.from && y <= w.to); }

export interface MnTrade { id: string; name: string; desc: string; pay: number; who: 'men' | 'women' | 'any'; min?: number; from?: number; literate?: boolean; steppe?: boolean; town?: boolean; cls?: MnClass[]; kind?: 'yam' }
/** Yearly earnings in liang of silver. Herding families live mostly off the herd itself. */
export const MN_TRADES: MnTrade[] = [
  { id: 'herder', name: 'Herder', pay: 8, who: 'any', steppe: true, desc: 'Sheep, goats, horses, cattle and camels: the five snouts. Move four times a year.' },
  { id: 'felt', name: 'Felt-maker', pay: 9, who: 'women', steppe: true, desc: 'Wool beaten, soaked and rolled behind a horse into the walls of a ger.' },
  { id: 'smith', name: 'Blacksmith', pay: 18, who: 'men', cls: ['smith'], desc: 'Arrowheads by the thousand, stirrups, bits, and the khan’s exemption from tax.' },
  { id: 'yamrider', name: 'Yam courier', pay: 14, who: 'men', kind: 'yam', desc: 'The arrow messengers: a bell on your belt, a paiza tablet, and fresh horses every twenty-five miles.' },
  { id: 'yamkeeper', name: 'Keeper of a yam station', pay: 16, who: 'any', steppe: true, desc: 'Horses, felt, mutton and kumis for every courier and envoy who comes through.' },
  { id: 'weaver', name: 'Weaver of gold brocade', pay: 25, who: 'any', town: true, from: 1222, desc: 'Nasij, cloth of gold, woven by craftsmen carried off from Herat and Samarkand.' },
  { id: 'artisan', name: 'Craftsman', pay: 18, who: 'men', town: true, desc: 'Carpenters, saddlers, potters, masons — whatever the city needs.' },
  { id: 'trader', name: 'Ortogh merchant', pay: 60, who: 'men', min: 45, cls: ['merchant'], desc: 'Silver borrowed from a prince at ten per cent a month, a caravan, and the protection of the paiza.' },
  { id: 'interpreter', name: 'Interpreter', pay: 30, who: 'men', min: 50, literate: true, desc: 'Mongol, Persian, Turkic and Chinese — and envoys who do not trust you.' },
  { id: 'physician', name: 'Physician', pay: 40, who: 'men', min: 55, literate: true, desc: 'Chinese pulse-reading, Persian medicine, and patients who execute failures.' },
  { id: 'tutor', name: 'Tutor', pay: 20, who: 'men', literate: true, cls: ['han'], desc: 'The classics, for the sons of officials — Chinese or, increasingly, Mongol.' },
  { id: 'shopkeeper', name: 'Shopkeeper', pay: 20, who: 'any', town: true, desc: 'Tea, salt, needles and cloth in the market.' },
];
export const MN_TRADE_BY_ID: Record<string, MnTrade> = Object.fromEntries(MN_TRADES.map((t) => [t.id, t]));

export interface MnRank { id: string; title: string; pay: number; standing: number; smarts?: number }
export type MnTrack = 'army' | 'court';
export const MN_TRACKS: Record<MnTrack, MnRank[]> = {
  army: [
    { id: 'soldier', title: 'Horse archer', pay: 4, standing: 0 },
    { id: 'arban', title: 'Commander of ten', pay: 8, standing: 15 },
    { id: 'jaghun', title: 'Commander of a hundred', pay: 25, standing: 30 },
    { id: 'mingghan', title: 'Commander of a thousand', pay: 80, standing: 48, smarts: 45 },
    { id: 'tumen', title: 'Commander of ten thousand', pay: 250, standing: 66, smarts: 50 },
    { id: 'orlok', title: 'Orlok — marshal of the empire', pay: 800, standing: 85, smarts: 55 },
  ],
  court: [
    { id: 'bichigchi', title: 'Scribe', pay: 15, standing: 0 },
    { id: 'darughachi', title: 'Darughachi of a town', pay: 60, standing: 30, smarts: 48 },
    { id: 'governor', title: 'Governor of a province', pay: 200, standing: 55, smarts: 53 },
    { id: 'chancellor', title: 'Chancellor of the Secretariat', pay: 800, standing: 82, smarts: 58 },
  ],
};

/** Prices against 1206: steady, then the paper money of the late Yuan. */
export function priceLevel(y: number): number { return y < 1287 ? 1 : y < 1340 ? 1.5 : 3; }
export const KEEP_ADULT = 3;
export const SHEEP = 0.5;
