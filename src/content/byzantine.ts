// Late Antiquity: Constantinople from AD 527, the year Justinian took the throne.
// The Nika riot, Hagia Sophia, the reconquest of Africa and Italy, the plague of
// 542, silkworms smuggled from China, and the long wars with Persia and the Avars,
// to the usurper Phocas and Heraclius in 610.
// Money is counted in folles (copper); 180 folles to the gold solidus, 72 solidi
// to the pound of gold. Wages and prices follow the Justinianic laws and the
// Egyptian papyri: a labourer earned 6–10 solidi a year, a soldier about 9 with
// his rations, a Praetorian Prefect 7,200.

export const SOL = (n: number): number => Math.round(n * 180);
export const POUND_GOLD = SOL(72);
export const BYZ_START = 527;
export const BYZ_C = 'cpl527';

export type ByzClass = 'poor' | 'artisan' | 'merchant' | 'official' | 'senator';
export const BYZ_CLASS_NAME: Record<ByzClass, string> = {
  poor: 'The city poor — day labour and the bread dole',
  artisan: 'A guild family — the workshops of the Mese',
  merchant: 'A merchant family — ships and warehouses on the Golden Horn',
  official: 'A family of the imperial service',
  senator: 'A senatorial family — estates, a palace and a seat in the Senate',
};
export type Faction = 'blue' | 'green';
export const FACTION_NAME: Record<Faction, string> = { blue: 'the Blues', green: 'the Greens' };

/** The emperors (and who really ruled). */
export const BYZ_RULERS: { name: string; from: number; to: number }[] = [
  { name: 'Justinian and Theodora', from: 527, to: 548 },
  { name: 'Justinian', from: 549, to: 565 },
  { name: 'Justin II and Sophia', from: 566, to: 573 },
  { name: 'Tiberius, regent for the mad Justin', from: 574, to: 578 },
  { name: 'Tiberius II', from: 579, to: 582 },
  { name: 'Maurice', from: 583, to: 602 },
  { name: 'the usurper Phocas', from: 603, to: 610 },
  { name: 'Heraclius', from: 611, to: 641 },
  { name: 'the successors of Heraclius', from: 642, to: 9999 },
];
export function rulerOf(y: number): string { return BYZ_RULERS.find((r) => y >= r.from && y <= r.to)?.name ?? 'the emperor'; }
/** Plague years in the city: 542, then its returns. */
export const PLAGUE_YEARS = [542, 558, 573, 586, 599];

export type ByzFx = 'riot' | 'building' | 'plague' | 'darkness' | 'quake' | 'silk' | 'terror' | 'purge' | 'triumph' | 'dole';
export interface ByzChronicle { id: string; y: number; text: string; tone: 'good' | 'bad' | 'neutral'; fx?: ByzFx }
export const BYZ_CHRONICLE: ByzChronicle[] = [
  { id: 'accession', y: 527, tone: 'neutral', text: 'Old Justin is dead. His nephew Justinian is emperor, and his wife Theodora — once an actress, the daughter of a bear-keeper of the Greens — is empress beside him.' },
  { id: 'codecommission', y: 528, tone: 'neutral', text: 'The emperor has set ten lawyers to gather every law since Hadrian into one book.' },
  { id: 'codex', y: 529, tone: 'neutral', text: 'The new Code of laws is published. In Athens the schools of philosophy have been closed; pagans may no longer teach.' },
  { id: 'dara', y: 530, tone: 'good', text: 'A young general named Belisarius has beaten the Persians outside Dara.' },
  { id: 'callinicum', y: 531, tone: 'bad', text: 'Belisarius lost at Callinicum on the Euphrates. King Kavadh of Persia has died; his son Khosrow wants peace — at a price.' },
  { id: 'nika', y: 532, tone: 'bad', fx: 'riot', text: 'NIKA! The Blues and the Greens joined together against the emperor. For five days the city burned — the Senate house, the baths, the old church of Holy Wisdom. They crowned a new emperor in the Hippodrome. Then Belisarius and Mundus came in through two gates and killed thirty thousand people on the stands.' },
  { id: 'peace532', y: 532, tone: 'good', text: 'An Eternal Peace with Persia, bought for eleven thousand pounds of gold.' },
  { id: 'hagia_begin', y: 532, tone: 'good', fx: 'building', text: 'Barely forty days after the riot, work has begun on a new church of Holy Wisdom — Hagia Sophia — with a dome like heaven itself. Ten thousand men are needed.' },
  { id: 'africa', y: 533, tone: 'good', text: 'Belisarius sailed for Africa with sixteen thousand men. Carthage has fallen; the Vandal kingdom is finished.' },
  { id: 'triumph', y: 534, tone: 'good', fx: 'triumph', text: 'A triumph in the Hippodrome! Gelimer, king of the Vandals, walked in chains behind Belisarius and bowed before the emperor. The treasure of the Temple of Jerusalem was paraded through the streets.' },
  { id: 'digest', y: 533, tone: 'neutral', text: 'The Digest of Roman law and the Institutes for students are finished — the work of Tribonian.' },
  { id: 'italy', y: 535, tone: 'neutral', text: 'War with the Goths in Italy. Belisarius has taken Sicily.' },
  { id: 'darkness', y: 536, tone: 'bad', fx: 'darkness', text: 'The sun has given no more light than the moon for a whole year. The harvests have failed from Ireland to China, and bread is dear.' },
  { id: 'rome', y: 536, tone: 'good', text: 'Rome has opened its gates to Belisarius. The Goths are besieging it.' },
  { id: 'hagia_done', y: 537, tone: 'good', fx: 'building', text: 'Hagia Sophia is dedicated. Justinian walked in and cried, “Solomon, I have outdone thee!”' },
  { id: 'cappadocian', y: 541, tone: 'neutral', fx: 'purge', text: 'John the Cappadocian, the hated Praetorian Prefect, has fallen — trapped by Theodora and sent to be a priest in Egypt. His officials are being questioned.' },
  { id: 'ravenna', y: 540, tone: 'good', text: 'Ravenna has fallen. King Witigis is a prisoner. But Khosrow of Persia has broken the peace and sacked Antioch.' },
  { id: 'plague', y: 542, tone: 'bad', fx: 'plague', text: 'The plague has come from Egypt on the grain ships. At its height ten thousand die in the city in a day; the dead are stacked in the towers of the walls. The emperor himself has the swellings.' },
  { id: 'totila', y: 544, tone: 'bad', text: 'In Italy, a new Gothic king, Totila, has won back almost everything.' },
  { id: 'theodora', y: 548, tone: 'neutral', text: 'The Empress Theodora is dead. The emperor is grief-stricken.' },
  { id: 'silk', y: 552, tone: 'good', fx: 'silk', text: 'Two monks have come back from the land of the Seres with silkworm eggs hidden in their hollow canes. Silk can be made in the empire now, not bought from Persia.' },
  { id: 'taginae', y: 552, tone: 'good', text: 'The old eunuch Narses has destroyed the Goths at Busta Gallorum. Totila is dead.' },
  { id: 'council553', y: 553, tone: 'neutral', text: 'A great council of bishops has met in the city to settle the faith. Nobody is satisfied.' },
  { id: 'quake', y: 557, tone: 'bad', fx: 'quake', text: 'A great earthquake in December. Houses fell all over the city; the dome of Hagia Sophia is cracked.' },
  { id: 'dome', y: 558, tone: 'bad', text: 'The eastern half of the dome of Hagia Sophia has fallen in. The plague is back.' },
  { id: 'kutrigurs', y: 559, tone: 'bad', text: 'The Kutrigur Huns crossed the frozen Danube and came almost to the Long Walls. Old Belisarius, called out of retirement with three hundred veterans and the city’s volunteers, drove them off.' },
  { id: 'peace562', y: 562, tone: 'good', text: 'Fifty years of peace agreed with Persia. The new dome of Hagia Sophia is finished — higher than before.' },
  { id: 'belisarius', y: 565, tone: 'neutral', text: 'Belisarius is dead. Months later, so is Justinian, after thirty-eight years. Justin II is emperor, with Sophia, Theodora’s niece.' },
  { id: 'lombards', y: 568, tone: 'bad', text: 'The Lombards have poured into Italy. Most of it is lost again within a few years.' },
  { id: 'persia572', y: 572, tone: 'bad', text: 'Justin has refused to pay Persia and the war has begun again. It goes badly.' },
  { id: 'mad', y: 574, tone: 'bad', text: 'The emperor has gone mad — he bites his servants and is pulled round the palace in a little cart while organ music plays. Tiberius rules for him.' },
  { id: 'tiberius', y: 578, tone: 'good', fx: 'dole', text: 'Justin is dead. Tiberius is emperor and gives gold away so freely the treasurers despair.' },
  { id: 'maurice', y: 582, tone: 'neutral', text: 'Tiberius is dead; his general Maurice has married his daughter and become emperor.' },
  { id: 'avars', y: 584, tone: 'bad', text: 'The Avars and the Slavs are raiding the Balkans to the Long Walls.' },
  { id: 'persia591', y: 591, tone: 'good', text: 'Peace with Persia: Maurice helped young Khosrow II win back his throne, and Persia has handed over Armenia.' },
  { id: 'phocas', y: 602, tone: 'bad', fx: 'terror', text: 'The army on the Danube has mutinied and marched on the city under a centurion named Phocas. Maurice was made to watch his five sons killed before he died himself. Phocas is emperor; the Greens cheered him in.' },
  { id: 'persia603', y: 603, tone: 'bad', text: 'Khosrow of Persia has declared war to avenge Maurice. The Persian armies are coming through Mesopotamia and Armenia.' },
  { id: 'heraclius', y: 610, tone: 'good', fx: 'terror', text: 'A fleet from Carthage under Heraclius, son of the governor of Africa, has come into the harbour. Phocas was dragged from the palace and killed. Heraclius is emperor.' },
  { id: 'dolend', y: 618, tone: 'bad', fx: 'dole', text: 'Egypt is lost to the Persians, and with it the grain fleet. The free bread of Constantinople, given since Constantine, has ended.' },
  { id: 'siege626', y: 626, tone: 'good', text: 'The Avars and the Persians besieged the city together. The walls held; the Avars’ boats were sunk in the Golden Horn.' },
  { id: 'truecross', y: 630, tone: 'good', fx: 'triumph', text: 'Heraclius has beaten Persia at last and brought the True Cross back to Jerusalem.' },
  { id: 'arabs', y: 636, tone: 'bad', text: 'The Arabs, following a new prophet, have destroyed the army at the Yarmuk. Syria is lost.' },
];

export interface ByzWar { id: string; from: number; to: number; name: string; where: string; card: string; won: boolean; sea?: boolean; deadly?: number }
export const BYZ_WARS: ByzWar[] = [
  { id: 'dara', from: 530, to: 530, name: 'War with Persia', where: 'Dara', card: 'dara', won: true },
  { id: 'callinicum', from: 531, to: 531, name: 'War with Persia', where: 'Callinicum', card: 'callinicum', won: false, deadly: 1.5 },
  { id: 'vandal', from: 533, to: 534, name: 'The Vandal War', where: 'Ad Decimum', card: 'decimum', won: true, sea: true },
  { id: 'gothic1', from: 535, to: 540, name: 'The Gothic War', where: 'Rome', card: 'romesiege', won: true },
  { id: 'persia540', from: 541, to: 545, name: 'War with Persia', where: 'Mesopotamia', card: 'persia540', won: false },
  { id: 'gothic2', from: 546, to: 553, name: 'The war with Totila', where: 'Busta Gallorum', card: 'taginae', won: true },
  { id: 'kutrigur', from: 559, to: 559, name: 'The Kutrigur raid', where: 'Melantias', card: 'melantias', won: true },
  { id: 'persia572', from: 572, to: 590, name: 'The long war with Persia', where: 'the eastern frontier', card: 'persia572', won: false, deadly: 1.2 },
  { id: 'avars', from: 592, to: 602, name: 'Maurice’s Balkan wars', where: 'beyond the Danube', card: 'danube', won: true },
  { id: 'persia603', from: 603, to: 628, name: 'The last great war with Persia', where: 'the East', card: 'nineveh', won: false, deadly: 1.3 },
  { id: 'yarmuk', from: 634, to: 636, name: 'War with the Arabs', where: 'the Yarmuk', card: 'yarmuk', won: false, deadly: 1.6 },
];
export function byzWarIn(y: number): ByzWar | undefined { return BYZ_WARS.find((w) => y >= w.from && y <= w.to); }

export interface ByzTrade { id: string; name: string; desc: string; pay: number; who: 'men' | 'women' | 'any'; min?: number; looks?: number }
/** Yearly earnings in solidi for an ordinary practitioner. */
export const BYZ_TRADES: ByzTrade[] = [
  { id: 'silk', name: 'Silk weaver', pay: 12, who: 'any', desc: 'Purple silk for the palace is a state secret; ordinary silk sells to the whole world.' },
  { id: 'baker', name: 'Baker', pay: 11, who: 'men', desc: 'The bakers’ guild feeds the city — and answers to the Prefect if bread runs short.' },
  { id: 'goldsmith', name: 'Goldsmith', pay: 26, who: 'men', min: 45, desc: 'Rings, crosses and reliquaries in the Argyroprateia.' },
  { id: 'mosaicist', name: 'Mosaicist', pay: 20, who: 'men', min: 40, desc: 'Gold glass tesserae for churches and palaces.' },
  { id: 'copyist', name: 'Copyist', pay: 13, who: 'any', min: 50, desc: 'Copying books by hand: the Gospels, the laws, Homer.' },
  { id: 'shipwright', name: 'Shipwright', pay: 14, who: 'men', desc: 'Dromons and grain ships in the yards on the Golden Horn.' },
  { id: 'banker', name: 'Money-changer', pay: 35, who: 'men', min: 50, desc: 'Changing gold for copper at the tables — and lending at interest.' },
  { id: 'perfumer', name: 'Perfumer', pay: 16, who: 'any', desc: 'Incense and scent by the Milion, where the smell reaches the palace.' },
  { id: 'physician', name: 'Physician', pay: 40, who: 'any', min: 60, desc: 'Galen’s medicine; women physicians treat women.' },
  { id: 'midwife', name: 'Midwife', pay: 10, who: 'women', desc: 'Delivering the city’s children.' },
  { id: 'advocate', name: 'Advocate', pay: 55, who: 'men', min: 65, desc: 'Five years of law at Beirut or Constantinople, then the courts.' },
  { id: 'grammarian', name: 'Grammarian', pay: 18, who: 'men', min: 60, desc: 'Teaching boys to read Homer and write like Demosthenes.' },
  { id: 'builder', name: 'Builder', pay: 9, who: 'men', desc: 'Bricks, mortar and scaffolding — and there is always building.' },
  { id: 'actor', name: 'Actor or dancer', pay: 11, who: 'any', looks: 50, desc: 'The theatres and the Hippodrome interludes. Theodora began here.' },
  { id: 'tavern', name: 'Tavern keeper', pay: 14, who: 'any', desc: 'Wine, bread and gossip by the harbour.' },
  { id: 'merchant', name: 'Merchant', pay: 60, who: 'men', desc: 'Grain from Egypt, wine from Gaza, spices through the Red Sea.' },
];
export const BYZ_TRADE_BY_ID: Record<string, ByzTrade> = Object.fromEntries(BYZ_TRADES.map((t) => [t.id, t]));

export interface Rank { id: string; title: string; pay: number; standing: number; smarts?: number; cost?: number }
/** The imperial service: salary in solidi plus fees; some posts were bought. */
export const OFFICES: Rank[] = [
  { id: 'clerk', title: 'Clerk in the offices of the Prefect', pay: 9, standing: 0, smarts: 45, cost: 20 },
  { id: 'notary', title: 'Imperial notary', pay: 30, standing: 30, smarts: 55, cost: 150 },
  { id: 'silentiary', title: 'Silentiary of the palace', pay: 60, standing: 45, smarts: 55, cost: 600 },
  { id: 'governor', title: 'Governor of a province', pay: 300, standing: 55, smarts: 60, cost: 1500 },
  { id: 'count', title: 'Count of the Sacred Largesses', pay: 1000, standing: 70, smarts: 65 },
  { id: 'prefect', title: 'Praetorian Prefect of the East', pay: 7200, standing: 85, smarts: 70 },
];
export const ARMY: Rank[] = [
  { id: 'soldier', title: 'Soldier of the field army', pay: 9, standing: 0 },
  { id: 'centenarius', title: 'Centenarius — leader of a hundred', pay: 28, standing: 25 },
  { id: 'tribune', title: 'Tribune of a regiment', pay: 90, standing: 45 },
  { id: 'dux', title: 'Duke of a frontier province', pay: 400, standing: 60 },
  { id: 'magister', title: 'Master of Soldiers', pay: 2000, standing: 80 },
];
export const CHURCH: Rank[] = [
  { id: 'reader', title: 'Reader in the church', pay: 3, standing: 0 },
  { id: 'deacon', title: 'Deacon', pay: 10, standing: 20 },
  { id: 'priest', title: 'Priest', pay: 18, standing: 30, smarts: 45 },
  { id: 'bishop', title: 'Bishop', pay: 300, standing: 60, smarts: 60 },
  { id: 'patriarch', title: 'Patriarch of Constantinople', pay: 3000, standing: 85, smarts: 70 },
];

/** An estate in Thrace or Bithynia: about 6 solidi a year from tenants; about 60 to buy. */
export const ESTATE_YIELD = 6;
export const ESTATE_PRICE = 60;
export const QUARTERS = ['Studios', 'the Forum of Constantine', 'Blachernae', 'Sykai across the Horn', 'Psamathia', 'the Strategion', 'Hormisdas', 'Chalkoprateia', 'the Exokionion', 'Petrion'];
