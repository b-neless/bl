// Isfahan from 1598: the year Shah Abbas made it his capital, laid out the great
// square — Naqsh-e Jahan, "the image of the world" — and planted the Chahar Bagh.
// "Isfahan is half the world." Shia Persia of the Safavids, of the Qizilbash and
// the slave-soldiers, of the Armenian silk merchants of New Julfa, the bazaar
// guilds, the coffeehouses and the zurkhaneh. Ahead: the Afghan siege of 1722,
// Nader Shah, the Zand and the Qajars, the wars with Russia, the Bab, the tobacco
// boycott, the Constitutional Revolution, and the end of the Qajars in 1925.
// Money: tumans, of fifty silver abbasis. A porter in the bazaar earned about six
// tumans a year in 1598.

export const TMN = (n: number): number => Math.round(n * 100);
export const PR_START = 1598;
export const PR_C = 'isfahan1598';
export const CITY = 'Isfahan';
export const JULFA = 'New Julfa';
export const VILLAGE = 'a village on the Zayandeh river';
export const PORT = 'Bandar Abbas';
export const TEHRAN = 'Tehran';

export type PrClass = 'peasant' | 'artisan' | 'merchant' | 'cleric' | 'noble';
export const PR_CLASS_NAME: Record<PrClass, string> = {
  peasant: 'A peasant family — sharecroppers in a village on the Zayandeh river, with the landlord’s steward taking his share at the threshing floor',
  artisan: 'A bazaar family — coppersmiths with a shop under the vaults of the Grand Bazaar, and a place in their guild',
  merchant: 'A merchant family — an office in a caravanserai, bales of silk, and agents in Aleppo and Smyrna',
  cleric: 'A family of the ulama — sayyids descended from the Prophet, with a madrasa stipend and a seat in the mosque',
  noble: 'A noble family — Qizilbash khans with a house on the Chahar Bagh, a tribe of horsemen, and the Shah’s favour',
};
export type PrFaith = 'shia' | 'armenian' | 'jewish' | 'zoroastrian' | 'babi';
export const PR_FAITH_NAME: Record<PrFaith, string> = { shia: 'Shia Muslim', armenian: 'Armenian Christian', jewish: 'Jewish', zoroastrian: 'Zoroastrian', babi: 'Babi' };
export const muslim = (f: PrFaith): boolean => f === 'shia';

export const RULERS: { name: string; from: number }[] = [
  { name: 'Shah Abbas the Great', from: 1588 }, { name: 'Shah Safi', from: 1629 }, { name: 'Shah Abbas II', from: 1642 }, { name: 'Shah Suleiman', from: 1666 },
  { name: 'Shah Sultan Husayn', from: 1694 }, { name: 'Mahmud the Afghan', from: 1722 }, { name: 'Ashraf the Afghan', from: 1725 }, { name: 'Shah Tahmasp II', from: 1729 },
  { name: 'Nader Shah', from: 1736 }, { name: 'Karim Khan Zand, the Vakil', from: 1751 }, { name: 'Agha Mohammad Khan Qajar', from: 1785 }, { name: 'Fath Ali Shah', from: 1797 },
  { name: 'Mohammad Shah', from: 1834 }, { name: 'Naser al-Din Shah', from: 1848 }, { name: 'Mozaffar al-Din Shah', from: 1896 }, { name: 'Mohammad Ali Shah', from: 1907 },
  { name: 'Ahmad Shah', from: 1909 }, { name: 'Reza Shah Pahlavi', from: 1925 },
];
export function rulerOf(y: number): string { let n = RULERS[0]!.name; for (const p of RULERS) if (y >= p.from) n = p.name; return n; }

export type PrFx = 'war' | 'julfa' | 'jews1656' | 'jews1661' | 'siege' | 'afghans' | 'delhi' | 'tehran' | 'famine' | 'bab' | 'babi1850' | 'babi1852' | 'jizya' | 'majlis' | 'pahlavi';
export interface PrChronicle { id: string; y: number; text: string; tone: 'good' | 'bad' | 'neutral'; fx?: PrFx }
export const PR_CHRONICLE: PrChronicle[] = [
  { id: 'capital', y: 1598, tone: 'good', text: 'Shah Abbas has made Isfahan his capital. A great square is being laid out — Naqsh-e Jahan, “the image of the world” — with a palace, a bazaar and the gate of Ali Qapu on its sides, and an avenue of plane trees, the Chahar Bagh, running down to the river. Two English brothers, the Sherleys, have come to teach the army to use cannon.' },
  { id: 'bridge', y: 1602, tone: 'good', text: 'The bridge of thirty-three arches is finished across the Zayandeh river, on the road to the Armenian quarter.' },
  { id: 'tabriz', y: 1603, tone: 'neutral', fx: 'war', text: 'War with the Ottomans. The Shah has taken back Tabriz, lost for twenty years.' },
  { id: 'julfa', y: 1605, tone: 'neutral', fx: 'julfa', text: 'The Shah has marched the whole Armenian town of Julfa, on the Araxes, to Isfahan — those who did not drown at the crossing — and given them land across the river: New Julfa. They are to run the silk trade for him.' },
  { id: 'lotfollah', y: 1611, tone: 'good', text: 'Work has begun on a great new mosque for the square, the Shah’s mosque, all in blue tiles. Shaykh Lotfollah’s little mosque, opposite the palace, is nearly done.' },
  { id: 'georgia', y: 1614, tone: 'neutral', fx: 'war', text: 'The Shah has invaded Kakheti, in Georgia. Tens of thousands of Georgians are being brought back as slaves — the boys to be raised as ghulams, the Shah’s own soldiers.' },
  { id: 'hormuz', y: 1622, tone: 'good', fx: 'war', text: 'With the help of English ships, the Shah’s army has taken Hormuz from the Portuguese. The new port on the mainland is called Bandar Abbas.' },
  { id: 'baghdad', y: 1623, tone: 'good', fx: 'war', text: 'The Shah has taken Baghdad and the shrines of the Imams from the Ottomans.' },
  { id: 'abbasdies', y: 1629, tone: 'neutral', text: 'Shah Abbas is dead. He had killed one son and blinded two; his grandson Safi is Shah.' },
  { id: 'zuhab', y: 1639, tone: 'bad', text: 'Baghdad has been lost to the Ottomans. A treaty at Zuhab has fixed the border in the mountains.' },
  { id: 'chehelsotun', y: 1647, tone: 'good', text: 'Shah Abbas II has built Chehel Sotun, the Palace of Forty Columns: twenty wooden columns, and twenty more reflected in the long pool.' },
  { id: 'kandahar', y: 1649, tone: 'good', fx: 'war', text: 'The Shah’s army has taken Kandahar from the Mughals.' },
  { id: 'jews1656', y: 1656, tone: 'bad', fx: 'jews1656', text: 'The grand vizier has ordered the Jews of Isfahan to become Muslims. Synagogues are shut; families are being made to recite the profession of faith.' },
  { id: 'jews1661', y: 1661, tone: 'good', fx: 'jews1661', text: 'The Shah has allowed the Jews who were forced to convert to return to their faith — for a payment.' },
  { id: 'chardin', y: 1666, tone: 'neutral', text: 'A French jeweller named Chardin has come to court, and is writing everything down. He says there are a hundred and sixty mosques, eighteen hundred caravanserais and two hundred and seventy-three baths in Isfahan.' },
  { id: 'husayn', y: 1694, tone: 'neutral', text: 'The new Shah, Sultan Husayn, is pious and gentle. He has had the wine of the royal cellars poured out in the square, and the chief mullah, Majlisi, decides much of what happens in the kingdom.' },
  { id: 'mirwais', y: 1709, tone: 'bad', text: 'At Kandahar, the Afghan chief Mirwais has killed the Shah’s governor and thrown off Persian rule.' },
  { id: 'gulnabad', y: 1722, tone: 'bad', fx: 'siege', text: 'March: the Afghans of Mahmud Hotak have destroyed the Shah’s army at Gulnabad, a day’s ride from the city. Isfahan is under siege. By summer, people are eating horses, then dogs, then the leather of their shoes. In October, Shah Sultan Husayn rode out and gave Mahmud his crown.' },
  { id: 'afghans', y: 1723, tone: 'bad', fx: 'afghans', text: 'The Afghans rule from Isfahan. Tens of thousands died in the siege.' },
  { id: 'damghan', y: 1729, tone: 'good', fx: 'war', text: 'A general from Khorasan called Nader has beaten the Afghans at Damghan and driven them out of Isfahan. The Afghans killed the old Shah on their way out.' },
  { id: 'nadershah', y: 1736, tone: 'neutral', text: 'On the plain of Mughan, Nader has crowned himself Shah. The Safavids are finished.' },
  { id: 'delhi', y: 1739, tone: 'good', fx: 'delhi', text: 'Nader Shah has beaten the Mughal army at Karnal and taken Delhi, and come home with the Peacock Throne, the Koh-i-Noor diamond — and such treasure that he has remitted the kingdom’s taxes for three years.' },
  { id: 'naderdies', y: 1747, tone: 'bad', text: 'Nader Shah, half mad and blinding even his own son, has been murdered in his tent by his officers. Civil war.' },
  { id: 'karimkhan', y: 1751, tone: 'good', text: 'Karim Khan Zand rules from Shiraz — not as Shah, but as Vakil, the deputy of the people. Isfahan is quiet and half empty.' },
  { id: 'tehran', y: 1786, tone: 'neutral', fx: 'tehran', text: 'Agha Mohammad Khan, the eunuch chief of the Qajars, has made Tehran his capital.' },
  { id: 'kerman', y: 1794, tone: 'bad', text: 'Agha Mohammad Khan has taken Kerman and ordered twenty thousand of its men blinded. They say he had their eyes counted.' },
  { id: 'fathali', y: 1797, tone: 'neutral', text: 'Agha Mohammad Khan has been murdered by his servants. His nephew Fath Ali, with a beard to his waist, is Shah.' },
  { id: 'russia1', y: 1804, tone: 'bad', fx: 'war', text: 'War with Russia, over Georgia and the Caucasus.' },
  { id: 'gulistan', y: 1813, tone: 'bad', text: 'Peace with Russia at Gulistan: Georgia, Dagestan and Baku are lost.' },
  { id: 'russia2', y: 1826, tone: 'bad', fx: 'war', text: 'War with Russia again.' },
  { id: 'turkmenchay', y: 1828, tone: 'bad', text: 'Peace at Turkmenchay: Erivan and Nakhchivan are lost, and Russian subjects are to be judged only by Russian consuls.' },
  { id: 'griboyedov', y: 1829, tone: 'bad', text: 'A crowd in Tehran has stormed the Russian embassy and killed the ambassador, the playwright Griboyedov. The Shah has sent the Tsar a diamond in apology.' },
  { id: 'bab', y: 1844, tone: 'neutral', fx: 'bab', text: 'In Shiraz, a young merchant has declared himself the Bab, the Gate to the hidden Imam. His followers are spreading his word across the country.' },
  { id: 'babi1850', y: 1850, tone: 'bad', fx: 'babi1850', text: 'The Bab has been shot by a firing squad in the barracks square at Tabriz. The Babis are being hunted.' },
  { id: 'amirkabir', y: 1851, tone: 'good', text: 'The Amir Kabir has opened the Dar ul-Funun in Tehran — the first school of modern sciences, with European teachers — and a newspaper. The vaccinators are going house to house.' },
  { id: 'babi1852', y: 1852, tone: 'bad', fx: 'babi1852', text: 'Babis have tried to shoot the Shah. In reprisal, Babis are being killed in the streets of Tehran. The Amir Kabir has been murdered in a bathhouse at Kashan, by the Shah’s order.' },
  { id: 'herat', y: 1856, tone: 'neutral', fx: 'war', text: 'The Shah’s army has taken Herat — and the British have landed in the Gulf to make him give it back.' },
  { id: 'telegraph', y: 1864, tone: 'good', text: 'The telegraph line from London to India runs through Tehran and Isfahan.' },
  { id: 'famine', y: 1870, tone: 'bad', fx: 'famine', text: 'The rains have failed two years running. The great famine: they say one Persian in ten is dead.' },
  { id: 'europe', y: 1873, tone: 'neutral', text: 'The Shah has gone to Europe — the first to do it. He has signed away the railways, the mines and the forests to a Baron Reuter; at home, people are horrified.' },
  { id: 'jizya', y: 1882, tone: 'good', fx: 'jizya', text: 'After years of pleading by a Parsi agent from Bombay, the Shah has abolished the jizya on the Zoroastrians.' },
  { id: 'tobacco', y: 1891, tone: 'neutral', text: 'The Shah has sold the whole tobacco trade of Persia to an Englishman. A fatwa has gone out from Samarra: smoking is forbidden while the concession lasts. The whole country has put down its water pipes — even the women of the Shah’s harem.' },
  { id: 'naser', y: 1896, tone: 'bad', text: 'Naser al-Din Shah has been shot dead at the shrine of Shah Abd al-Azim, on the eve of his fiftieth jubilee.' },
  { id: 'darcy', y: 1901, tone: 'neutral', text: 'An Englishman named D’Arcy has been given the right to drill for oil across most of Persia.' },
  { id: 'majlis', y: 1906, tone: 'good', fx: 'majlis', text: 'Fourteen thousand merchants, clerics and guildsmen have camped in the garden of the British legation in Tehran, and the dying Shah has granted a constitution. The first Majlis — a parliament — has met.' },
  { id: 'bombard', y: 1908, tone: 'bad', fx: 'war', text: 'The new Shah’s Cossack Brigade has shelled the Majlis. In Tabriz, the constitutionalists under Sattar Khan are holding out against the Shah’s army.' },
  { id: 'tehran1909', y: 1909, tone: 'good', text: 'The constitutionalists of Gilan and the Bakhtiari tribesmen of Isfahan have marched on Tehran together. The Shah has fled to the Russian legation; his twelve-year-old son is Shah.' },
  { id: 'shuster', y: 1911, tone: 'bad', text: 'A Russian ultimatum: the American treasurer-general, Morgan Shuster, must go. The Majlis refused, and has been shut down.' },
  { id: 'greatwar', y: 1914, tone: 'bad', text: 'War in Europe. Persia is neutral — and Russian, British and Ottoman armies are fighting across it.' },
  { id: 'famine1917', y: 1917, tone: 'bad', fx: 'famine', text: 'Famine: the armies have taken the grain, and the rains have failed.' },
  { id: 'coup', y: 1921, tone: 'neutral', text: 'Reza Khan, a colonel of the Cossack Brigade, has marched on Tehran and taken the government.' },
  { id: 'pahlavi', y: 1925, tone: 'neutral', fx: 'pahlavi', text: 'The Majlis has deposed the last Qajar. Reza Khan is Shah, and has taken the name Pahlavi.' },
];

export type PrSide = 'shah' | 'mojahed';
export interface PrWar { id: string; from: number; to: number; name: string; where: string; card: string; won: boolean; side: PrSide; deadly?: number }
export const PR_WARS: PrWar[] = [
  { id: 'tabriz', from: 1603, to: 1605, name: 'The war with the Ottomans', where: 'Tabriz', card: 'tabriz', won: true, side: 'shah' },
  { id: 'kakheti', from: 1614, to: 1617, name: 'The Georgian campaigns', where: 'Kakheti', card: 'kakheti', won: true, side: 'shah' },
  { id: 'hormuz', from: 1622, to: 1622, name: 'The siege of Hormuz', where: 'Hormuz', card: 'hormuz', won: true, side: 'shah' },
  { id: 'baghdad', from: 1623, to: 1624, name: 'The war with the Ottomans', where: 'Baghdad', card: 'baghdad', won: true, side: 'shah' },
  { id: 'baghdad1638', from: 1638, to: 1638, name: 'The war with the Ottomans', where: 'Baghdad', card: 'baghdad1638', won: false, side: 'shah', deadly: 1.5 },
  { id: 'kandahar', from: 1648, to: 1649, name: 'The war with the Mughals', where: 'Kandahar', card: 'kandahar', won: true, side: 'shah' },
  { id: 'gulnabad', from: 1722, to: 1722, name: 'The Afghan invasion', where: 'Gulnabad', card: 'gulnabad', won: false, side: 'shah', deadly: 2 },
  { id: 'damghan', from: 1729, to: 1729, name: 'Nader’s war against the Afghans', where: 'Damghan', card: 'damghan', won: true, side: 'shah' },
  { id: 'karnal', from: 1739, to: 1739, name: 'Nader’s Indian campaign', where: 'Karnal', card: 'karnal', won: true, side: 'shah' },
  { id: 'ganja', from: 1804, to: 1813, name: 'The first war with Russia', where: 'Ganja', card: 'ganja', won: false, side: 'shah', deadly: 1.5 },
  { id: 'erivan', from: 1826, to: 1828, name: 'The second war with Russia', where: 'Erivan', card: 'erivan', won: false, side: 'shah', deadly: 1.5 },
  { id: 'herat', from: 1856, to: 1857, name: 'The war for Herat', where: 'Herat', card: 'herat', won: false, side: 'shah' },
  { id: 'tabriz1908', from: 1908, to: 1909, name: 'The siege of Tabriz', where: 'the barricades of Tabriz', card: 'sattarkhan', won: true, side: 'mojahed', deadly: 1.5 },
];
export function prWarIn(y: number, side: PrSide): PrWar | undefined { return PR_WARS.find((w) => y >= w.from && y <= w.to && w.side === side); }

export interface PrTrade { id: string; name: string; desc: string; pay: number; who: 'men' | 'women' | 'any'; min?: number; from?: number; until?: number; learned?: boolean; village?: boolean; port?: boolean; food?: boolean; faith?: PrFaith[]; noMuslim?: boolean; kind?: 'abrisham' }
/** Yearly earnings in tumans at the prices of 1598. */
export const PR_TRADES: PrTrade[] = [
  { id: 'farmer', name: 'Sharecropper', pay: 5, who: 'any', village: true, desc: 'Wheat, rice, melons and cotton, watered by the qanats and the river — and the landlord’s share at the threshing floor.' },
  { id: 'hammal', name: 'Porter', pay: 6, who: 'men', desc: 'Loads on your back through the bazaar, with a rope and a leather pad.' },
  { id: 'coppersmith', name: 'Coppersmith', pay: 11, who: 'men', desc: 'Hammering trays and pots in the coppersmiths’ bazaar, where nobody can hear himself think.' },
  { id: 'weaver', name: 'Silk weaver', pay: 8, who: 'any', desc: 'Brocades and velvets for the court and the export trade.' },
  { id: 'carpet', name: 'Carpet weaver', pay: 6, who: 'any', desc: 'A loom against the wall, a cartoon of the design, and a knot every few seconds for a year.' },
  { id: 'baker', name: 'Baker', pay: 8, who: 'men', food: true, desc: 'Sangak bread baked on hot pebbles.' },
  { id: 'confectioner', name: 'Confectioner', pay: 9, who: 'men', food: true, desc: 'Gaz — nougat with pistachios and rosewater — the sweet of Isfahan.' },
  { id: 'tilemaker', name: 'Tile-maker', pay: 9, who: 'men', desc: 'Seven-colour tiles for the Shah’s mosques: blue, turquoise, yellow, white.' },
  { id: 'mason', name: 'Mason', pay: 8, who: 'men', desc: 'Brick vaults, domes and caravanserais.' },
  { id: 'dallak', name: 'Barber and bath attendant', pay: 6, who: 'any', desc: 'Shaving, scrubbing, cupping and gossip in the hammam.' },
  { id: 'midwife', name: 'Midwife', pay: 6, who: 'women', min: 40, desc: 'Every birth in the quarter.' },
  { id: 'rowzeh', name: 'Reciter of the martyrs’ sufferings', pay: 6, who: 'women', faith: ['shia'], desc: 'At women’s gatherings in Muharram, the story of Karbala until everyone weeps.' },
  { id: 'musician', name: 'Musician', pay: 7, who: 'any', min: 40, desc: 'The tar, the kamancheh and the daf, at weddings and the houses of the great.' },
  { id: 'winemaker', name: 'Winemaker', pay: 10, who: 'men', noMuslim: true, desc: 'Wine from the vineyards of New Julfa and Shiraz — forbidden to Muslims, drunk by them anyway.' },
  { id: 'goldsmith', name: 'Goldsmith', pay: 12, who: 'men', min: 45, desc: 'Rings, bangles and enamel in the goldsmiths’ bazaar.' },
  { id: 'painter', name: 'Painter of the royal library', pay: 20, who: 'men', min: 55, until: 1722, desc: 'Single figures on album pages in the style of Reza Abbasi: lovers, dervishes, young men with wine cups.' },
  { id: 'calligrapher', name: 'Calligrapher', pay: 15, who: 'men', min: 55, learned: true, desc: 'Nastaliq for books, and the great inscriptions round the domes.' },
  { id: 'scribe', name: 'Bazaar scribe', pay: 10, who: 'men', min: 45, learned: true, desc: 'Letters, petitions and contracts, for whoever cannot write.' },
  { id: 'hakim', name: 'Physician', pay: 50, who: 'men', min: 55, learned: true, desc: 'The Canon of Avicenna, the pulse, and hot and cold remedies.' },
  { id: 'merchant', name: 'Merchant', pay: 40, who: 'men', min: 45, kind: 'abrisham', desc: 'Silk, cloth and spices out of a caravanserai office.' },
  { id: 'silkmerchant', name: 'Silk merchant of New Julfa', pay: 70, who: 'men', min: 45, faith: ['armenian'], kind: 'abrisham', desc: 'The Shah’s silk to Aleppo, Smyrna, Venice, Amsterdam and Moscow, through a web of Armenian partners.' },
  { id: 'gulftrader', name: 'Gulf trader', pay: 50, who: 'men', min: 45, port: true, kind: 'abrisham', desc: 'Bandar Abbas: Indian cloth, Chinese porcelain and the English and Dutch Companies.' },
  { id: 'telegraph', name: 'Telegraph clerk', pay: 30, who: 'men', min: 50, learned: true, from: 1864, desc: 'The Indo-European line, clicking all day.' },
];
export const PR_TRADE_BY_ID: Record<string, PrTrade> = Object.fromEntries(PR_TRADES.map((t) => [t.id, t]));

export interface PrRank { id: string; title: string; pay: number; standing: number; smarts?: number }
export type PrTrack = 'army' | 'court' | 'ulama';
export const PR_TRACKS: Record<PrTrack, PrRank[]> = {
  army: [
    { id: 'tufangchi', title: 'Musketeer', pay: 6, standing: 0 },
    { id: 'savar', title: 'Horseman', pay: 10, standing: 10 },
    { id: 'yuzbashi', title: 'Captain of a hundred', pay: 30, standing: 25 },
    { id: 'minbashi', title: 'Commander of a thousand', pay: 120, standing: 45, smarts: 45 },
    { id: 'khan', title: 'Khan, governor of a province', pay: 600, standing: 65, smarts: 50 },
    { id: 'sipahsalar', title: 'Commander-in-chief', pay: 2000, standing: 85, smarts: 55 },
  ],
  court: [
    { id: 'munshi', title: 'Scribe of the divan', pay: 15, standing: 0 },
    { id: 'mustawfi', title: 'Accountant of the treasury', pay: 40, standing: 25, smarts: 50 },
    { id: 'vizier', title: 'Vizier of a province', pay: 250, standing: 50, smarts: 55 },
    { id: 'mamalik', title: 'Chief accountant of the kingdom', pay: 600, standing: 65, smarts: 58 },
    { id: 'grandvizier', title: 'Grand Vizier', pay: 3000, standing: 85, smarts: 60 },
  ],
  ulama: [
    { id: 'mullah', title: 'Mullah', pay: 10, standing: 0 },
    { id: 'mujtahid', title: 'Mujtahid', pay: 40, standing: 35, smarts: 55 },
    { id: 'shaykh', title: 'Shaykh al-Islam of Isfahan', pay: 300, standing: 60, smarts: 58 },
    { id: 'mullabashi', title: 'Mullabashi, chief of the ulama', pay: 800, standing: 80, smarts: 60 },
  ],
};

/** Prices against 1598: steady under the Safavids, then the siege, the troubles and the cheap silver of the nineteenth century. */
export function priceLevel(y: number): number {
  if (y < 1650) return 1;
  if (y < 1700) return 1.2;
  if (y < 1722) return 1.5;
  if (y < 1730) return 2.5;
  if (y < 1800) return 2;
  if (y < 1850) return 3;
  if (y < 1880) return 4;
  if (y < 1914) return 6;
  return 10;
}
export const KEEP_ADULT = 3.5;
export const MADRASA = 8;
export const JIZYA = 1;
