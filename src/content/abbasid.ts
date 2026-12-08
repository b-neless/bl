// The Abbasid caliphate: Baghdad from AD 786, the year Harun al-Rashid became
// caliph. The Round City and its markets, paper, the House of Wisdom and the
// translators, the fall of the Barmakids, the war between the brothers and the
// siege of 812, the Mihna, the move to Samarra, the Zanj, and the Buyids in 945.
// Money is counted in danaqs: 6 to the silver dirham; about 20 dirhams to the
// gold dinar. A labourer earned roughly 150 dirhams a year, a soldier 600,
// a secretary in the diwan 1,000–3,000; viziers earned fortunes.

export const DIRH = (n: number): number => Math.round(n * 6);
export const DINAR = DIRH(20);
export const ABB_START = 786;
export const ABB_C = 'baghdad786';

export type AbbClass = 'poor' | 'artisan' | 'merchant' | 'katib' | 'notable';
export const ABB_CLASS_NAME: Record<AbbClass, string> = {
  poor: 'The poor of the city — porters, water-carriers and labourers',
  artisan: 'A family of the souk — craftsmen and shopkeepers',
  merchant: 'A merchant family — caravans and ships from Basra to China',
  katib: 'A family of secretaries — the men who write the caliph’s letters',
  notable: 'A notable family — estates on the Sawad and friends at court',
};
export type Faith = 'muslim' | 'christian' | 'jewish';
export const FAITH_NAME: Record<Faith, string> = { muslim: 'Muslim', christian: 'Christian (Church of the East)', jewish: 'Jewish' };

export const ABB_RULERS: { name: string; from: number; to: number; court: 'Baghdad' | 'Merv' | 'Samarra' }[] = [
  { name: 'Harun al-Rashid', from: 786, to: 808, court: 'Baghdad' },
  { name: 'al-Amin', from: 809, to: 812, court: 'Baghdad' },
  { name: 'al-Ma’mun', from: 813, to: 818, court: 'Merv' },
  { name: 'al-Ma’mun', from: 819, to: 832, court: 'Baghdad' },
  { name: 'al-Mu’tasim', from: 833, to: 835, court: 'Baghdad' },
  { name: 'al-Mu’tasim', from: 836, to: 841, court: 'Samarra' },
  { name: 'al-Wathiq', from: 842, to: 846, court: 'Samarra' },
  { name: 'al-Mutawakkil', from: 847, to: 860, court: 'Samarra' },
  { name: 'the Turkish generals and their caliphs', from: 861, to: 869, court: 'Samarra' },
  { name: 'al-Mu’tamid and his brother al-Muwaffaq', from: 870, to: 891, court: 'Samarra' },
  { name: 'al-Mu’tadid', from: 892, to: 901, court: 'Baghdad' },
  { name: 'al-Muktafi', from: 902, to: 907, court: 'Baghdad' },
  { name: 'al-Muqtadir', from: 908, to: 931, court: 'Baghdad' },
  { name: 'the last caliphs before the Buyids', from: 932, to: 945, court: 'Baghdad' },
  { name: 'the Buyid emirs', from: 946, to: 9999, court: 'Baghdad' },
];
export function caliphOf(y: number): string { return ABB_RULERS.find((r) => y >= r.from && y <= r.to)?.name ?? 'the caliph'; }
export function courtIn(y: number): 'Baghdad' | 'Merv' | 'Samarra' { return ABB_RULERS.find((r) => y >= r.from && y <= r.to)?.court ?? 'Baghdad'; }
/** The Mihna: from 833 to 848 scholars and judges were questioned on the createdness of the Qur’an. */
export const mihnaYear = (y: number) => y >= 833 && y <= 848;

export type AbbFx = 'purge' | 'siege' | 'plague' | 'mihna' | 'court' | 'dhimmi' | 'paper' | 'wisdom' | 'riot' | 'flood' | 'zanj';
export interface AbbChronicle { id: string; y: number; text: string; tone: 'good' | 'bad' | 'neutral'; fx?: AbbFx }
export const ABB_CHRONICLE: AbbChronicle[] = [
  { id: 'harun', y: 786, tone: 'neutral', text: 'The caliph al-Hadi is dead, after a year. His brother Harun is caliph, and Yahya the Barmakid, his old tutor, is his vizier.' },
  { id: 'paper', y: 794, tone: 'good', fx: 'paper', text: 'A paper mill has opened in Baghdad, with workmen who learned the craft from Chinese prisoners in Samarkand. Paper is cheaper than parchment and does not take erasures — the diwans love it.' },
  { id: 'hospital', y: 805, tone: 'good', text: 'The caliph has founded a hospital — a bimaristan — in Baghdad, run by Jibril ibn Bukhtishu, the Christian physician.' },
  { id: 'elephant', y: 802, tone: 'neutral', text: 'Ambassadors have set out for the court of Charlemagne, king of the Franks, with presents — among them a white elephant called Abu’l-Abbas.' },
  { id: 'barmakids', y: 803, tone: 'bad', fx: 'purge', text: 'The Barmakids have fallen. Ja’far, the caliph’s closest friend, has been beheaded at night; his father and brothers are in prison and their fortune is confiscated. No one knows why. Every secretary they appointed is afraid.' },
  { id: 'heraclea', y: 806, tone: 'good', text: 'The caliph has led a great army into Byzantine territory and taken Heraclea. The emperor Nicephorus pays tribute.' },
  { id: 'harundies', y: 809, tone: 'neutral', text: 'Harun al-Rashid has died at Tus in Khurasan. His son al-Amin is caliph in Baghdad; his other son al-Ma’mun governs Khurasan. The two brothers distrust each other.' },
  { id: 'civilwar', y: 811, tone: 'bad', text: 'War between the brothers. Al-Ma’mun’s general Tahir has beaten al-Amin’s army at Rayy.' },
  { id: 'siege', y: 812, tone: 'bad', fx: 'siege', text: 'Tahir’s armies are besieging Baghdad. Catapults are smashing the houses; gangs of the city’s poor — the ayyarun — fight in the streets with stones and nets. The Round City burns.' },
  { id: 'amin', y: 813, tone: 'bad', text: 'Baghdad has fallen. Al-Amin was caught trying to escape by boat and killed. Al-Ma’mun is caliph — but he stays in Merv.' },
  { id: 'ibrahim', y: 817, tone: 'neutral', text: 'Baghdad has risen against al-Ma’mun and proclaimed his uncle Ibrahim ibn al-Mahdi — a fine singer and a poor ruler — as caliph.' },
  { id: 'mamun', y: 819, tone: 'good', fx: 'court', text: 'Al-Ma’mun has come to Baghdad at last. Ibrahim has gone into hiding (disguised as a woman, they say). The court is back.' },
  { id: 'wisdom', y: 830, tone: 'good', fx: 'wisdom', text: 'The caliph pays the translators of the House of Wisdom their weight in gold — they say — for Greek books: Aristotle, Galen, Euclid, Ptolemy. Hunayn ibn Ishaq and his students are turning them into Arabic.' },
  { id: 'observatory', y: 828, tone: 'good', text: 'An observatory has been built at al-Shammasiyya. The astronomers are measuring the size of the earth.' },
  { id: 'algebra', y: 825, tone: 'good', text: 'Al-Khwarizmi of the House of Wisdom has written a book on completing and balancing — al-jabr — for the reckoning of inheritances and trade.' },
  { id: 'mihna', y: 833, tone: 'bad', fx: 'mihna', text: 'The caliph has ordered every judge and scholar to declare that the Qur’an was created. Those who refuse are imprisoned. He has died on campaign; his brother al-Mu’tasim continues the test.' },
  { id: 'hanbal', y: 834, tone: 'bad', text: 'Ahmad ibn Hanbal, who would not say the Qur’an is created, has been flogged before the caliph. The people of Baghdad honour him all the more.' },
  { id: 'samarra', y: 836, tone: 'bad', fx: 'court', text: 'The caliph and his Turkish guards have moved to a new city at Samarra, up the Tigris. Baghdad has lost its court.' },
  { id: 'amorium', y: 838, tone: 'good', text: 'The caliph has taken Amorium in Anatolia, the home city of the Byzantine emperor’s family.' },
  { id: 'mihnaend', y: 848, tone: 'neutral', text: 'Al-Mutawakkil has ended the test of the scholars. Ibn Hanbal is honoured.' },
  { id: 'dress', y: 850, tone: 'bad', fx: 'dhimmi', text: 'The caliph has ordered Christians and Jews to wear yellow patches and ride with wooden stirrups, and to be dismissed from the diwans. New churches and synagogues are to be pulled down.' },
  { id: 'mutawakkil', y: 861, tone: 'bad', text: 'The caliph al-Mutawakkil has been murdered at Samarra by his own Turkish guards, with his son’s knowledge. Nine years of anarchy begin.' },
  { id: 'siege865', y: 865, tone: 'bad', fx: 'siege', text: 'Civil war again: the caliph al-Musta’in has fled to Baghdad, and the Turks of Samarra are besieging the city.' },
  { id: 'zanj', y: 869, tone: 'bad', fx: 'zanj', text: 'The Zanj — enslaved Africans who dig the salt marshes of Basra — have risen under a man who calls himself Ali ibn Muhammad. They beat every army sent against them.' },
  { id: 'basra', y: 871, tone: 'bad', text: 'The Zanj have taken and sacked Basra. Prices of everything from the south are soaring.' },
  { id: 'zanjend', y: 883, tone: 'good', text: 'Al-Muwaffaq has stormed al-Mukhtara, the Zanj capital in the marshes. The revolt is over after fourteen years.' },
  { id: 'return', y: 892, tone: 'good', fx: 'court', text: 'The caliph al-Mu’tadid has brought the court back to Baghdad. New palaces are going up on the east bank.' },
  { id: 'qarmatians', y: 906, tone: 'bad', text: 'The Qarmatians of Bahrain have attacked the pilgrim caravans on the way to Mecca.' },
  { id: 'onedayc', y: 908, tone: 'neutral', text: 'The poet-prince Ibn al-Mu’tazz was caliph for one day before the boy al-Muqtadir’s supporters took him. He was strangled.' },
  { id: 'hospital918', y: 918, tone: 'good', text: 'The vizier Ali ibn Isa has sent physicians round the prisons and the villages of the Sawad. Al-Razi is writing his great books of medicine.' },
  { id: 'hallaj', y: 922, tone: 'bad', text: 'The mystic al-Hallaj, who said “I am the Truth,” has been executed in Baghdad.' },
  { id: 'mecca', y: 930, tone: 'bad', text: 'The Qarmatians have sacked Mecca during the Hajj and carried off the Black Stone.' },
  { id: 'buyids', y: 945, tone: 'bad', fx: 'court', text: 'The Buyids, Daylamite soldiers from the mountains, have entered Baghdad. The caliph keeps his title; the emirs rule.' },
];

export interface AbbWar { id: string; from: number; to: number; name: string; where: string; card: string; won: boolean; deadly?: number }
export const ABB_WARS: AbbWar[] = [
  { id: 'heraclea', from: 806, to: 806, name: 'The caliph’s campaign against Byzantium', where: 'Heraclea', card: 'heraclea', won: true },
  { id: 'brothers', from: 811, to: 813, name: 'The war between the brothers', where: 'Baghdad', card: 'brothers', won: false, deadly: 1.4 },
  { id: 'babak', from: 816, to: 837, name: 'The war against Babak in Azerbaijan', where: 'the mountains of Azerbaijan', card: 'babak', won: true },
  { id: 'amorium', from: 838, to: 838, name: 'The Amorium campaign', where: 'Amorium', card: 'amorium', won: true },
  { id: 'anarchy', from: 865, to: 866, name: 'The siege of Baghdad', where: 'the walls of Baghdad', card: 'siege865', won: false, deadly: 1.3 },
  { id: 'zanj', from: 869, to: 883, name: 'The war against the Zanj', where: 'the marshes of Basra', card: 'zanj', won: true, deadly: 1.3 },
  { id: 'qarmatians', from: 900, to: 930, name: 'The war against the Qarmatians', where: 'the desert road', card: 'qarmatians', won: false },
];
export function abbWarIn(y: number): AbbWar | undefined { return ABB_WARS.find((w) => y >= w.from && y <= w.to); }

export interface AbbTrade { id: string; name: string; desc: string; pay: number; who: 'men' | 'women' | 'any'; min?: number }
/** Yearly earnings in dirhams for an ordinary practitioner. */
export const ABB_TRADES: AbbTrade[] = [
  { id: 'papermaker', name: 'Paper-maker', pay: 260, who: 'men', desc: 'Rags beaten to pulp, sheets dried on the walls — the newest trade in the city.' },
  { id: 'warraq', name: 'Copyist and bookseller', pay: 320, who: 'any', min: 50, desc: 'In the Suq al-Warraqin a hundred shops copy and sell books.' },
  { id: 'baker', name: 'Baker', pay: 220, who: 'men', desc: 'Flatbread from the tannur, sold by the market inspector’s weights.' },
  { id: 'perfumer', name: 'Perfumer', pay: 380, who: 'any', desc: 'Musk, ambergris, rosewater and camphor.' },
  { id: 'weaver', name: 'Weaver', pay: 240, who: 'any', desc: 'Silk, linen and the striped cloth of Baghdad.' },
  { id: 'potter', name: 'Potter', pay: 210, who: 'men', desc: 'Glazed bowls in imitation of Chinese porcelain — and lustreware.' },
  { id: 'physician', name: 'Physician', pay: 1200, who: 'any', min: 60, desc: 'Galen in Arabic, the bimaristan, and the families of the great.' },
  { id: 'astronomer', name: 'Astronomer', pay: 900, who: 'men', min: 65, desc: 'Tables of the stars, horoscopes for the court, and the qibla for new mosques.' },
  { id: 'calligrapher', name: 'Calligrapher', pay: 500, who: 'any', min: 50, desc: 'The Qur’an, letters of state, and inscriptions.' },
  { id: 'musician', name: 'Musician', pay: 450, who: 'any', desc: 'The oud, the songs of Ishaq al-Mawsili, and nights at the houses of the rich.' },
  { id: 'jahbadh', name: 'Banker (jahbadh)', pay: 1500, who: 'men', min: 55, desc: 'Deposits, bills of exchange (suftaja) and loans to the government.' },
  { id: 'cook', name: 'Cook', pay: 230, who: 'any', desc: 'Sikbaj, harisa and sweets for the houses of the rich.' },
  { id: 'porter', name: 'Porter', pay: 150, who: 'men', desc: 'Carrying loads from the boats on the Tigris to the markets.' },
  { id: 'midwife', name: 'Midwife', pay: 200, who: 'women', desc: 'Delivering the city’s children.' },
  { id: 'merchant', name: 'Merchant', pay: 1400, who: 'men', desc: 'Cloth, spices, paper and pearls by caravan and by sea to India and China.' },
];
export const ABB_TRADE_BY_ID: Record<string, AbbTrade> = Object.fromEntries(ABB_TRADES.map((t) => [t.id, t]));

export interface AbbRank { id: string; title: string; pay: number; standing: number; smarts?: number }
/** The diwans: the secretaries who ran the caliphate. */
export const DIWAN: AbbRank[] = [
  { id: 'clerk', title: 'Clerk in the diwan of the land tax', pay: 700, standing: 0, smarts: 50 },
  { id: 'katib', title: 'Secretary (katib)', pay: 2000, standing: 30, smarts: 60 },
  { id: 'head', title: 'Head of a diwan', pay: 6000, standing: 50, smarts: 65 },
  { id: 'vizier', title: 'Vizier', pay: 60000, standing: 80, smarts: 70 },
];
export const ARMY: AbbRank[] = [
  { id: 'jundi', title: 'Soldier of the caliph’s army', pay: 600, standing: 0 },
  { id: 'arif', title: 'Arif — leader of ten', pay: 1000, standing: 20 },
  { id: 'qaid', title: 'Qa’id — commander of a regiment', pay: 4000, standing: 45 },
  { id: 'amir', title: 'Amir — general of an army', pay: 20000, standing: 70 },
];
export const LAW: AbbRank[] = [
  { id: 'student', title: 'Student of law and hadith', pay: 0, standing: 0, smarts: 45 },
  { id: 'faqih', title: 'Jurist (faqih)', pay: 400, standing: 25, smarts: 55 },
  { id: 'qadi', title: 'Judge (qadi) of a quarter', pay: 2500, standing: 45, smarts: 60 },
  { id: 'chiefqadi', title: 'Chief judge of Baghdad', pay: 12000, standing: 75, smarts: 70 },
];

/** A farm on the Sawad: about 300 dirhams a year after the land tax; about 3,000 to buy. */
export const FARM_YIELD = 300;
export const FARM_PRICE = 3000;
export const QUARTERS = ['al-Karkh', 'the Round City', 'Rusafa', 'Harbiyya', 'Bab al-Taq', 'Shammasiyya', 'Bab al-Sham', 'the Christian quarter of Dar al-Rum', 'al-Mukharrim', 'Suq al-Thalatha'];
export const JIZYA = 24;
