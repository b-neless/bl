// Hanseong from 1592: the capital of Joseon, two hundred years into the dynasty —
// a kingdom of Neo-Confucian scholar-officials, of yangban, jungin, commoners and
// slaves, in the spring the Japanese came. Ahead: the Imjin War and Admiral Yi,
// the Manchu invasions, the factional purges and the poison cup, Yeongjo and
// Jeongjo, Catholics and their martyrs, the Donghak, the ports forced open, the
// Gabo reforms that ended slavery and the examinations, the murder of a queen, and
// annexation in 1910. Money: nyang of a hundred pun (cloth and rice served as
// money until the copper coin of 1678). A tenant farmer cleared about ten nyang
// a year in 1592.

export const NYG = (n: number): number => Math.round(n * 100);
export const JS_START = 1592;
export const JS_C = 'hanseong1592';
export const SEOUL = 'Hanseong';
export const FARM = 'a village in Gyeonggi';
export const TEMPLE = 'a mountain temple';
export const EXILE = 'exile on a far island';
export const UIJU = 'Uiju';

export type JsClass = 'yangban' | 'jungin' | 'farmer' | 'merchant' | 'nobi';
export const JS_CLASS_NAME: Record<JsClass, string> = {
  yangban: 'A yangban family — scholars of an old lineage, a tiled house in the North Village, and land in the provinces worked by tenants and slaves',
  jungin: 'A jungin family — interpreters of Chinese for generations, in a house by the Water Clock Bridge',
  farmer: 'A farming family — tenants on a yangban’s rice land in a village of Gyeonggi, paying half of every harvest',
  merchant: 'A merchant family — a stall among the licensed shops on Jongno, under the great bell',
  nobi: 'A slave family — nobi of a yangban household in Hanseong, owned and inherited like the furniture',
};
export type JsFaith = 'confucian' | 'buddhist' | 'catholic' | 'donghak';
export const JS_FAITH_NAME: Record<JsFaith, string> = { confucian: 'Confucian rites', buddhist: 'Buddhist', catholic: 'Catholic', donghak: 'Donghak' };
export type JsFaction = 'westerners' | 'southerners' | 'northerners';
export const FACTION_NAME: Record<JsFaction, string> = { westerners: 'the Westerners', southerners: 'the Southerners', northerners: 'the Northerners' };

export const RULERS: { name: string; from: number }[] = [
  { name: 'King Seonjo', from: 1567 }, { name: 'King Gwanghae', from: 1608 }, { name: 'King Injo', from: 1623 }, { name: 'King Hyojong', from: 1649 },
  { name: 'King Hyeonjong', from: 1659 }, { name: 'King Sukjong', from: 1674 }, { name: 'King Gyeongjong', from: 1720 }, { name: 'King Yeongjo', from: 1724 },
  { name: 'King Jeongjo', from: 1776 }, { name: 'King Sunjo', from: 1800 }, { name: 'King Heonjong', from: 1834 }, { name: 'King Cheoljong', from: 1849 },
  { name: 'King Gojong', from: 1863 }, { name: 'Emperor Gojong', from: 1897 }, { name: 'Emperor Sunjong', from: 1907 }, { name: 'the Japanese Governor-General', from: 1910 },
];
export function rulerOf(y: number): string { let n = RULERS[0]!.name; for (const p of RULERS) if (y >= p.from) n = p.name; return n; }

export type JsFx = 'war' | 'imjin' | 'famine' | 'injo' | 'gyeongsin' | 'gisa' | 'gapsul' | 'sinim' | 'yeongjo' | 'gunpo' | 'catholic' | 'persecution' | 'sinyu' | 'donghak' | 'byeongin' | 'nobi1886' | 'gabo' | 'eulmi' | 'army' | 'annex';
export interface JsChronicle { id: string; y: number; text: string; tone: 'good' | 'bad' | 'neutral'; fx?: JsFx }
export const JS_CHRONICLE: JsChronicle[] = [
  { id: 'imjin', y: 1592, tone: 'bad', fx: 'imjin', text: 'April: a Japanese army of a hundred and fifty thousand has landed at Busan, sent by Toyotomi Hideyoshi on his way to conquer China. Busan fell in a day; General Sin Rip’s cavalry was destroyed at Chungju. The King has fled north, and the people of Hanseong have burned the palaces — and the offices where the slave registers were kept.' },
  { id: 'hansando', y: 1592, tone: 'good', text: 'At sea, Admiral Yi Sun-sin has destroyed fleet after fleet — at Okpo, at Sacheon, where his turtle ships roofed with iron spikes went into battle for the first time, and at Hansando. Righteous armies of scholars, peasants and monks are rising in the south.' },
  { id: 'haengju', y: 1593, tone: 'neutral', fx: 'famine', text: 'A Ming army has retaken Pyongyang. At Haengju fortress, the defenders threw back thirty thousand Japanese, the women carrying stones to the walls in their aprons. The Japanese have left Hanseong; the city is a ruin, and there is famine.' },
  { id: 'truce', y: 1594, tone: 'neutral', text: 'The Ming and the Japanese are talking peace, and the Japanese hold forts along the south coast. To raise grain, the government is selling blank certificates of office.' },
  { id: 'jeongyu', y: 1597, tone: 'bad', fx: 'war', text: 'The talks have failed, and the Japanese have invaded again. Admiral Yi, slandered and tortured, was made a common soldier — and his successor lost the whole fleet. Now Yi is back in command, with thirteen ships.' },
  { id: 'noryang', y: 1598, tone: 'good', text: 'Hideyoshi is dead, and the Japanese are leaving. At Noryang, Admiral Yi was shot as the last of them fled. “Do not announce my death,” he said, “while the battle goes on.”' },
  { id: 'daedong', y: 1608, tone: 'good', text: 'King Gwanghae has brought in the Uniform Land Tax in Gyeonggi: tribute paid in rice, by the land, instead of in local goods squeezed out by middlemen.' },
  { id: 'donguibogam', y: 1610, tone: 'good', text: 'Heo Jun, the royal physician, has finished the Treasury of Eastern Medicine, in twenty-five volumes.' },
  { id: 'sarhu', y: 1619, tone: 'bad', fx: 'war', text: 'The King has sent soldiers to help the Ming against the Jurchens. At Sarhu, the Ming were routed, and the Korean general has surrendered.' },
  { id: 'injo', y: 1623, tone: 'neutral', fx: 'injo', text: 'A coup has deposed King Gwanghae. The Westerners have put Injo on the throne, and the Northerners are being purged. Buddhist monks are banned from entering the capital.' },
  { id: 'jeongmyo', y: 1627, tone: 'bad', fx: 'war', text: 'The Jurchens have invaded, and the King has fled to Ganghwa island. Peace — as “younger brother” to the Jurchen khan.' },
  { id: 'byeongja', y: 1636, tone: 'bad', fx: 'war', text: 'The Jurchens have named themselves the Qing and declared an empire. In December their army crossed the frozen Yalu; the King is besieged in the mountain fortress of Namhansan.' },
  { id: 'samjeondo', y: 1637, tone: 'bad', text: 'At Samjeondo, on the bank of the Han, King Injo bowed nine times to the Qing emperor, knocking his head on the frozen ground. The crown prince and tens of thousands of captives have been marched away to Shenyang.' },
  { id: 'hamel', y: 1653, tone: 'neutral', text: 'A Dutch ship has been wrecked on Jeju: thirty-six red-haired sailors. They have been brought to Hanseong, and will not be allowed to leave.' },
  { id: 'amur', y: 1654, tone: 'neutral', fx: 'war', text: 'Korean musketeers have been sent north to help the Qing against a people called the Russians, on the Amur river.' },
  { id: 'yesong', y: 1659, tone: 'neutral', text: 'The Rites Controversy: should the queen dowager mourn the late king for one year, or three? The Westerners and the Southerners are at each other’s throats over it.' },
  { id: 'famine1670', y: 1670, tone: 'bad', fx: 'famine', text: 'The Gyeongsin great famine: drought, then floods, then frost, then epidemics. They say a million people are dead in two years.' },
  { id: 'coin', y: 1678, tone: 'good', text: 'A new copper coin, the Sangpyeong Tongbo, is being minted. Money is taking the place of cloth and rice.' },
  { id: 'gyeongsin', y: 1680, tone: 'neutral', fx: 'gyeongsin', text: 'The Southerners have been thrown out of the government. The Westerners are back.' },
  { id: 'gisa', y: 1689, tone: 'bad', fx: 'gisa', text: 'The King has made Lady Jang — once a palace maid, from a family of interpreters — his queen. The Westerners who protested have been purged; old Song Si-yeol, at eighty-two, has been given the poison cup.' },
  { id: 'gapsul', y: 1694, tone: 'neutral', fx: 'gapsul', text: 'Queen Jang has been demoted to consort again, and the old queen restored. The Southerners are out; the Westerners are in.' },
  { id: 'janghuibin', y: 1701, tone: 'bad', text: 'Royal Consort Jang has been given poison, for cursing the queen with sorcery.' },
  { id: 'sinim', y: 1721, tone: 'bad', fx: 'sinim', text: 'The Noron Westerners have been purged for pressing the sickly King to name his brother as regent. Four ministers are dead.' },
  { id: 'yeongjo', y: 1725, tone: 'good', fx: 'yeongjo', text: 'The new King, Yeongjo, has brought the Noron Westerners back — and preaches impartiality between the factions.' },
  { id: 'gyunyeok', y: 1750, tone: 'good', fx: 'gunpo', text: 'The military cloth tax on commoners has been halved, from two bolts of cloth a year to one.' },
  { id: 'sado', y: 1762, tone: 'bad', text: 'Crown Prince Sado has been shut in a rice chest in the summer heat, by his father’s order. After eight days, he was dead.' },
  { id: 'jeongjo', y: 1776, tone: 'good', text: 'Sado’s son is King. “I am the son of Crown Prince Sado,” were Jeongjo’s first words to the court. He has founded the Gyujanggak, a royal library — and hired the sons of concubines as its scholars.' },
  { id: 'catholic', y: 1784, tone: 'neutral', fx: 'catholic', text: 'Yi Seung-hun has come back from Beijing baptized, with books of the Western Learning. Secret Catholic meetings are being held in Hanseong.' },
  { id: 'jinsan', y: 1791, tone: 'bad', fx: 'persecution', text: 'Two Catholic gentlemen of Jinsan burned their ancestral tablets rather than perform the rites. They have been beheaded.' },
  { id: 'hwaseong', y: 1796, tone: 'good', text: 'Hwaseong fortress at Suwon is finished, to Jeong Yak-yong’s design, with cranes and pulleys he drew from Western books — and built by workers paid wages, not called up for forced labour.' },
  { id: 'jeongjodies', y: 1800, tone: 'bad', text: 'King Jeongjo has died suddenly. The new King is a boy of ten, and the queen dowager’s family governs.' },
  { id: 'sinyu', y: 1801, tone: 'bad', fx: 'sinyu', text: 'The Catholic persecution: the Chinese priest Zhou Wenmo and three hundred believers executed; Jeong Yak-yong and his brother exiled to the far south. And the King has freed the slaves of the government offices — sixty-six thousand of them.' },
  { id: 'hong', y: 1811, tone: 'neutral', fx: 'war', text: 'In the northwest, Hong Gyeong-rae has risen against the Andong Kim family that runs the kingdom, and taken towns all along the Cheongcheon river.' },
  { id: 'jeongju', y: 1812, tone: 'neutral', text: 'Jeongju has fallen after a four-month siege, and Hong Gyeong-rae is dead. Two thousand defenders have been executed.' },
  { id: 'dasan', y: 1818, tone: 'good', text: 'Jeong Yak-yong has come home from eighteen years of exile with five hundred books, written there.' },
  { id: 'cholera', y: 1821, tone: 'bad', text: 'A new sickness from the west — the cramp that kills in a day — has killed thousands in Hanseong in a few weeks.' },
  { id: 'gihae', y: 1839, tone: 'bad', fx: 'persecution', text: 'Another persecution: three French priests and more than a hundred Catholics executed.' },
  { id: 'taegon', y: 1846, tone: 'bad', text: 'Andrew Kim Taegon, the first Korean Catholic priest, has been beheaded at Saenamteo, by the Han. He was twenty-five.' },
  { id: 'donghak', y: 1860, tone: 'neutral', fx: 'donghak', text: 'News that the British and French have burned the Emperor’s summer palace in Beijing. And in Gyeongju, Choe Je-u has founded the Eastern Learning — Donghak — against the Western: Heaven is in every person.' },
  { id: 'imsul', y: 1862, tone: 'bad', text: 'Peasant risings across the south, starting at Jinju, against corrupt tax collectors.' },
  { id: 'daewongun', y: 1864, tone: 'neutral', text: 'Choe Je-u has been executed for deluding the people. The Heungseon Daewongun, father of the boy King, rules the country — and is rebuilding Gyeongbok palace, burned in 1592.' },
  { id: 'byeongin', y: 1866, tone: 'bad', fx: 'byeongin', text: 'The Daewongun has ordered every Catholic killed: nine French priests and thousands of believers. A French fleet has come to Ganghwa in revenge, and an American ship, the General Sherman, has been burned at Pyongyang.' },
  { id: 'shinmi', y: 1871, tone: 'neutral', fx: 'war', text: 'An American fleet has attacked the forts on Ganghwa. Stone steles are going up in every town: “Western barbarians invade. Not to fight is to seek peace; to seek peace is to sell the country.” And yangban must now pay the military tax like everyone else.' },
  { id: 'ganghwa', y: 1876, tone: 'neutral', text: 'A treaty with Japan, signed at Ganghwa under the guns of Japanese warships: the ports are open.' },
  { id: 'imo', y: 1882, tone: 'bad', text: 'Soldiers unpaid for thirteen months — then paid in rice mixed with sand — have mutinied, burned the Japanese legation and stormed the palace.' },
  { id: 'gapsin', y: 1884, tone: 'bad', text: 'Young reformers have tried a coup, with Japanese help, at a banquet for the new post office. It lasted three days; Chinese troops ended it.' },
  { id: 'nobi1886', y: 1886, tone: 'good', fx: 'nobi1886', text: 'A new law: the children of slaves are no longer born slaves.' },
  { id: 'gabo', y: 1894, tone: 'neutral', fx: 'gabo', text: 'The Donghak believers of Jeolla have risen, and the Japanese and the Chinese have both sent armies. The Japanese have seized the palace. The Gabo reforms: the examinations abolished, slavery abolished, the privileges of the yangban gone, widows free to remarry.' },
  { id: 'eulmi', y: 1895, tone: 'bad', fx: 'eulmi', text: 'Japanese assassins have murdered Queen Min in the palace and burned her body. A decree orders every man to cut off his topknot. Righteous armies are rising. Jeon Bong-jun, the Donghak general, has been hanged.' },
  { id: 'empire', y: 1897, tone: 'neutral', text: 'The King has declared the Korean Empire, with himself as emperor.' },
  { id: 'tram', y: 1899, tone: 'good', text: 'An electric tram runs from the West Gate to Cheongnyangni. People are blaming it for the drought.' },
  { id: 'protectorate', y: 1905, tone: 'bad', text: 'Japan has beaten Russia, and forced a protectorate treaty on Korea. “Today we cry aloud,” wrote one newspaper — and was shut down.' },
  { id: 'gojong', y: 1907, tone: 'bad', fx: 'army', text: 'Emperor Gojong has been forced to abdicate, for sending envoys to The Hague. The army has been disbanded, and the soldiers have gone to the righteous armies.' },
  { id: 'ito', y: 1909, tone: 'neutral', text: 'An Jung-geun has shot Itō Hirobumi dead at Harbin station.' },
  { id: 'annex', y: 1910, tone: 'bad', fx: 'annex', text: 'Korea has been annexed to Japan. The Joseon dynasty, five hundred and nineteen years old, is over.' },
];

export type JsSide = 'joseon' | 'uibyeong' | 'donghak';
export interface JsWar { id: string; from: number; to: number; name: string; where: string; card: string; won: boolean; side: JsSide; deadly?: number }
export const JS_WARS: JsWar[] = [
  { id: 'jinju', from: 1592, to: 1592, name: 'The Imjin War', where: 'the walls of Jinju', card: 'jinju', won: true, side: 'joseon', deadly: 1.5 },
  { id: 'haengju', from: 1593, to: 1593, name: 'The Imjin War', where: 'Haengju fortress', card: 'haengju', won: true, side: 'joseon' },
  { id: 'myeongnyang', from: 1597, to: 1597, name: 'The second Japanese invasion', where: 'the Myeongnyang strait', card: 'myeongnyang', won: true, side: 'joseon', deadly: 1.5 },
  { id: 'noryang', from: 1598, to: 1598, name: 'The second Japanese invasion', where: 'Noryang', card: 'noryang', won: true, side: 'joseon', deadly: 2 },
  { id: 'sarhu', from: 1619, to: 1619, name: 'The Ming war with the Jurchens', where: 'Sarhu', card: 'sarhu', won: false, side: 'joseon', deadly: 2 },
  { id: 'jeongmyo', from: 1627, to: 1627, name: 'The Jurchen invasion', where: 'Anju', card: 'jeongmyo', won: false, side: 'joseon', deadly: 1.5 },
  { id: 'namhansan', from: 1636, to: 1637, name: 'The Qing invasion', where: 'Namhansan', card: 'namhansan', won: false, side: 'joseon', deadly: 1.5 },
  { id: 'amur1654', from: 1654, to: 1654, name: 'The expeditions to the Amur', where: 'the Amur river', card: 'amur', won: true, side: 'joseon' },
  { id: 'amur', from: 1658, to: 1658, name: 'The expeditions to the Amur', where: 'the Amur river', card: 'amur', won: true, side: 'joseon' },
  { id: 'hong', from: 1811, to: 1812, name: 'Hong Gyeong-rae’s rebellion', where: 'Jeongju', card: 'hong', won: true, side: 'joseon' },
  { id: 'ganghwa', from: 1866, to: 1866, name: 'The French expedition', where: 'Ganghwa island', card: 'ganghwa', won: true, side: 'joseon' },
  { id: 'gwangseong', from: 1871, to: 1871, name: 'The American expedition', where: 'Gwangseong fort', card: 'gwangseong', won: false, side: 'joseon', deadly: 2 },
  { id: 'redrobe', from: 1592, to: 1598, name: 'The righteous armies', where: 'the hills of Gyeongsang', card: 'redrobe', won: true, side: 'uibyeong', deadly: 1.5 },
  { id: 'ugeumchi', from: 1894, to: 1894, name: 'The Donghak peasant war', where: 'Ugeumchi pass', card: 'ugeumchi', won: false, side: 'donghak', deadly: 2.5 },
  { id: 'eulmi', from: 1895, to: 1896, name: 'The righteous armies', where: 'the mountains of Gangwon', card: 'eulmi', won: false, side: 'uibyeong' },
  { id: 'jeongmi', from: 1907, to: 1910, name: 'The righteous armies', where: 'the mountains', card: 'jeongmi', won: false, side: 'uibyeong', deadly: 1.5 },
];
export function jsWarIn(y: number, side: JsSide): JsWar | undefined { return JS_WARS.find((w) => y >= w.from && y <= w.to && w.side === side); }

export interface JsTrade { id: string; name: string; desc: string; pay: number; who: 'men' | 'women' | 'any'; min?: number; learned?: boolean; farm?: boolean; port?: boolean; cls?: JsClass[]; kind?: 'jangteo' }
/** Yearly earnings in nyang at the prices of 1592 (for servants and slaves, beyond their keep). */
export const JS_TRADES: JsTrade[] = [
  { id: 'tenant', name: 'Tenant farmer', pay: 11, who: 'any', farm: true, desc: 'Rice in the paddies and barley in the dry fields, on a yangban’s land, for half the harvest.' },
  { id: 'farmhand', name: 'Hired farmhand', pay: 8, who: 'men', farm: true, desc: 'A year’s hire, your keep, and a little rice at the end of it.' },
  { id: 'houseslave', name: 'House slave', pay: 3, who: 'any', cls: ['nobi'], desc: 'Water, firewood, the kitchen, the master’s palanquin — and the master’s whims.' },
  { id: 'peddler', name: 'Peddler', pay: 12, who: 'men', kind: 'jangteo', desc: 'A pack on your back from one five-day market to the next, in the peddlers’ guild.' },
  { id: 'shopkeeper', name: 'Shopkeeper on Jongno', pay: 25, who: 'men', kind: 'jangteo', desc: 'A licensed stall under the great bell: silk, paper, cotton, fish or hemp.' },
  { id: 'potter', name: 'Potter', pay: 9, who: 'men', desc: 'White porcelain for the gentry, and onggi jars for everyone’s kimchi.' },
  { id: 'smith', name: 'Blacksmith', pay: 10, who: 'men', desc: 'Hoes, sickles, hinges and horseshoes.' },
  { id: 'carpenter', name: 'Carpenter', pay: 13, who: 'men', desc: 'Tiled roofs, ondol floors and sliding paper doors.' },
  { id: 'weaver', name: 'Weaver', pay: 7, who: 'women', desc: 'Ramie and cotton on a loom in the inner rooms, by lamplight.' },
  { id: 'seamstress', name: 'Seamstress', pay: 9, who: 'women', desc: 'Hanbok for the gentry, sewn to order.' },
  { id: 'jumak', name: 'Tavern keeper', pay: 12, who: 'any', desc: 'A jumak by the road: rice wine, soup and a warm floor for travellers.' },
  { id: 'butcher', name: 'Butcher', pay: 10, who: 'men', cls: ['nobi'], desc: 'The baekjeong, the outcasts below even the slaves: butchers, tanners and willow-basket makers.' },
  { id: 'gisaeng', name: 'Gisaeng', pay: 14, who: 'women', min: 45, cls: ['nobi'], desc: 'Music, poetry and dancing at the banquets of officials — born to it, as a government slave.' },
  { id: 'uinyeo', name: 'Female physician', pay: 12, who: 'women', min: 50, cls: ['nobi', 'jungin'], desc: 'An uinyeo: the only physician a lady of good family may be seen by.' },
  { id: 'mudang', name: 'Shaman', pay: 10, who: 'women', desc: 'A gut: drums, bells, knives, and the voices of the dead — and the low status that goes with it.' },
  { id: 'hwawon', name: 'Court painter', pay: 20, who: 'men', min: 55, cls: ['jungin'], desc: 'The Bureau of Painting: royal portraits, maps, records of ceremonies — and, in your own time, the people in the street.' },
  { id: 'clerk', name: 'Government clerk', pay: 15, who: 'men', min: 45, cls: ['jungin', 'farmer', 'merchant'], desc: 'A hereditary clerk of the offices: the registers, the taxes — and the bribes.' },
  { id: 'physician', name: 'Physician', pay: 40, who: 'men', min: 55, learned: true, cls: ['jungin', 'yangban'], desc: 'Acupuncture, moxa, ginseng and the Treasury of Eastern Medicine.' },
  { id: 'gaekju', name: 'Wholesale merchant', pay: 60, who: 'men', min: 45, cls: ['merchant', 'jungin'], kind: 'jangteo', desc: 'Goods from the provinces, warehoused and sold on — and loans to the people who bring them.' },
  { id: 'bordertrade', name: 'Border trader', pay: 50, who: 'men', min: 45, port: true, kind: 'jangteo', desc: 'Uiju, on the Yalu: ginseng, paper and furs for Chinese silk and medicine.' },
  { id: 'hunjang', name: 'Village schoolmaster', pay: 10, who: 'men', learned: true, desc: 'A seodang: boys chanting the Thousand Character Classic, and a switch for the lazy.' },
];
export const JS_TRADE_BY_ID: Record<string, JsTrade> = Object.fromEntries(JS_TRADES.map((t) => [t.id, t]));

export interface JsRank { id: string; title: string; female?: string; pay: number; standing: number; smarts?: number }
export type JsTrack = 'civil' | 'army' | 'technical' | 'palace' | 'monk';
export const JS_TRACKS: Record<JsTrack, JsRank[]> = {
  civil: [
    { id: 'r9', title: 'Official of the ninth rank', pay: 30, standing: 0 },
    { id: 'magistrate', title: 'County magistrate', pay: 120, standing: 30, smarts: 50 },
    { id: 'secretary', title: 'Royal secretary', pay: 300, standing: 50, smarts: 55 },
    { id: 'minister', title: 'Minister', pay: 800, standing: 65, smarts: 58 },
    { id: 'premier', title: 'Chief State Councillor', pay: 2000, standing: 85, smarts: 60 },
  ],
  army: [
    { id: 'soldier', title: 'Soldier', pay: 8, standing: 0 },
    { id: 'squad', title: 'Squad leader', pay: 12, standing: 10 },
    { id: 'platoon', title: 'Platoon commander', pay: 18, standing: 25 },
    { id: 'officer', title: 'Military officer', pay: 60, standing: 30, smarts: 40 },
    { id: 'fortress', title: 'Commander of a fortress', pay: 200, standing: 50, smarts: 45 },
    { id: 'admiral', title: 'Naval Commander of the Three Provinces', pay: 600, standing: 75, smarts: 50 },
  ],
  technical: [
    { id: 'apprentice', title: 'Apprentice interpreter', pay: 15, standing: 0 },
    { id: 'interpreter', title: 'Interpreter of Chinese', pay: 40, standing: 20, smarts: 50 },
    { id: 'senior', title: 'Senior interpreter to the embassy', pay: 120, standing: 40, smarts: 55 },
    { id: 'chief', title: 'Head of the Office of Interpreters', pay: 300, standing: 60, smarts: 58 },
  ],
  palace: [
    { id: 'nain', title: 'Palace maid', pay: 6, standing: 0 },
    { id: 'sanggung', title: 'Court lady', pay: 30, standing: 40, smarts: 45 },
    { id: 'chief', title: 'Chief court lady', pay: 80, standing: 60, smarts: 50 },
    { id: 'consort', title: 'Royal consort', pay: 600, standing: 85, smarts: 50 },
  ],
  monk: [
    { id: 'novice', title: 'Novice monk', female: 'Novice nun', pay: 0, standing: 0 },
    { id: 'monk', title: 'Monk', female: 'Nun', pay: 2, standing: 10 },
    { id: 'abbot', title: 'Abbot of a mountain temple', female: 'Abbess of a mountain temple', pay: 20, standing: 45, smarts: 50 },
  ],
};

/** Prices against 1592: the famine of the war years, steady rises, then the debased coins of the 1860s and 1880s. */
export function priceLevel(y: number): number {
  if (y < 1593) return 1;
  if (y < 1600) return 1.6;
  if (y < 1700) return 1.2;
  if (y < 1800) return 1.4;
  if (y < 1866) return 1.6;
  if (y < 1883) return 2.5;
  return 4;
}
export const KEEP_ADULT = 5;
export const SEOWON = 15;
export const CERTIFICATE = 40;
export const FREEDOM = 40;
