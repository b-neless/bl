// Vijayanagara, the City of Victory at Hampi, from 1509 when Krishnadevaraya took
// the throne: the bazaars where diamonds were sold by measure and Arabian horses
// came up from Goa, the Mahanavami festival, the poets of the Bhuvana Vijaya,
// the wars with Bijapur and the Gajapatis, Raichur (1520), and Talikota (1565),
// when the city was sacked; then Penukonda and Chandragiri.
// Money: gold varahas (the Portuguese called them pagodas) and small gold fanams,
// ten to the varaha. Portuguese visitors (Paes, Nuniz) give the prices and pay.

export const VAR = (n: number): number => Math.round(n * 10);
export const VIJ_START = 1509;
export const VIJ_C = 'hampi1509';

export type VijClass = 'farmer' | 'artisan' | 'merchant' | 'brahmin' | 'nayaka';
export const VIJ_CLASS_NAME: Record<VijClass, string> = {
  farmer: 'A farming family — rice, millet and sugar cane by the Tungabhadra',
  artisan: 'A family of craftsmen — smiths, weavers and stone carvers',
  merchant: 'A merchant family — horses, diamonds, cloth and pepper',
  brahmin: 'A Brahmin family — temples, learning and the king’s accounts',
  nayaka: 'A Nayaka family — warriors who hold land from the king',
};
export type VijFaith = 'hindu' | 'jain' | 'muslim';
export const VIJ_FAITH_NAME: Record<VijFaith, string> = { hindu: 'Hindu', jain: 'Jain', muslim: 'Muslim' };

export const VIJ_RULERS: { name: string; from: number; to: number; capital: string }[] = [
  { name: 'Krishnadevaraya', from: 1509, to: 1529, capital: 'Vijayanagara' },
  { name: 'Achyuta Deva Raya', from: 1530, to: 1542, capital: 'Vijayanagara' },
  { name: 'Sadashiva Raya, with Aliya Rama Raya as regent', from: 1543, to: 1565, capital: 'Vijayanagara' },
  { name: 'Tirumala Deva Raya', from: 1566, to: 1572, capital: 'Penukonda' },
  { name: 'Sriranga Deva Raya', from: 1573, to: 1585, capital: 'Penukonda' },
  { name: 'Venkatapati Raya', from: 1586, to: 1614, capital: 'Chandragiri' },
  { name: 'the last Rayas', from: 1615, to: 9999, capital: 'Vellore' },
];
export function rayaOf(y: number): string { return VIJ_RULERS.find((r) => y >= r.from && y <= r.to)?.name ?? 'the Raya'; }
export function capitalIn(y: number): string { return VIJ_RULERS.find((r) => y >= r.from && y <= r.to)?.capital ?? 'Vijayanagara'; }

export type VijFx = 'portuguese' | 'raichur' | 'building' | 'festival' | 'visitor' | 'talikota' | 'famine' | 'move';
export interface VijChronicle { id: string; y: number; text: string; tone: 'good' | 'bad' | 'neutral'; fx?: VijFx }
export const VIJ_CHRONICLE: VijChronicle[] = [
  { id: 'krishna', y: 1509, tone: 'good', text: 'Krishnadevaraya has been crowned on the festival of Krishna’s birthday. He is twenty, a fine horseman, and a poet.' },
  { id: 'goa', y: 1510, tone: 'neutral', fx: 'portuguese', text: 'The Portuguese, with their great ships and guns, have taken Goa from the Sultan of Bijapur. They want to sell the Raya horses.' },
  { id: 'krishnatemple', y: 1515, tone: 'good', fx: 'building', text: 'The Raya has built a temple for the image of Krishna he brought back from Udayagiri. The stone carvers are busy.' },
  { id: 'gajapati', y: 1516, tone: 'good', text: 'Kondavidu has fallen to the Raya after a long siege. The Gajapati king of Orissa is losing the east.' },
  { id: 'gajapatipeace', y: 1518, tone: 'good', text: 'Peace with the Gajapati: the Raya is to marry his daughter.' },
  { id: 'raichur', y: 1520, tone: 'good', fx: 'raichur', text: 'At Raichur the Raya has destroyed the army of Ismail Adil Shah of Bijapur. Portuguese gunners helped take the fort. The Sultan fled on an elephant.' },
  { id: 'paes', y: 1520, tone: 'neutral', fx: 'visitor', text: 'A Portuguese visitor, Domingo Paes, is in the city writing down everything — he says it is as large as Rome and the best provided city in the world.' },
  { id: 'vittala', y: 1521, tone: 'good', fx: 'building', text: 'The great halls of the Vittala temple are rising, with stone pillars that ring like music when you strike them.' },
  { id: 'amukta', y: 1521, tone: 'good', text: 'The Raya’s own poem, Amuktamalyada, is being recited in the Bhuvana Vijaya. The eight great poets of his court are called the Ashtadiggajas.' },
  { id: 'krishnadies', y: 1529, tone: 'bad', text: 'Krishnadevaraya is dead. His brother Achyuta Deva Raya is king.' },
  { id: 'nunes', y: 1535, tone: 'neutral', fx: 'visitor', text: 'A Portuguese horse-trader, Fernão Nunes, is living in the city and writing a history of its kings.' },
  { id: 'famine1540', y: 1540, tone: 'bad', fx: 'famine', text: 'The monsoon has failed. The tanks are dry and grain is dear.' },
  { id: 'ramaraya', y: 1543, tone: 'neutral', text: 'Achyuta is dead. The young Sadashiva is king in name; his regent Aliya Rama Raya rules — and plays the Deccan sultans off against each other.' },
  { id: 'xavier', y: 1544, tone: 'neutral', text: 'A Portuguese priest, Francis Xavier, is preaching on the pearl coast in the far south.' },
  { id: 'ahmadnagar', y: 1558, tone: 'neutral', text: 'Rama Raya has joined Bijapur and Golconda to plunder Ahmadnagar. The sultans have not forgotten how his soldiers behaved there.' },
  { id: 'alliance', y: 1564, tone: 'bad', text: 'The sultans of Bijapur, Golconda, Ahmadnagar and Bidar, who hate each other, have made an alliance against Vijayanagara.' },
  { id: 'talikota', y: 1565, tone: 'bad', fx: 'talikota', text: 'Disaster at Rakshasi-Tangadi, near Talikota. Two of Rama Raya’s Muslim generals turned on him in the battle; he was captured and beheaded. The army has broken. The sultans’ armies are in the city, and they are burning it.' },
  { id: 'sack', y: 1566, tone: 'bad', text: 'For six months the armies of the sultans plundered the City of Victory, smashing the temples and the palaces. It is a ruin.' },
  { id: 'penukonda', y: 1567, tone: 'neutral', fx: 'move', text: 'Tirumala, Rama Raya’s brother, has set up the court again at Penukonda, south of the river.' },
  { id: 'chandragiri', y: 1592, tone: 'neutral', fx: 'move', text: 'The court has moved again, to Chandragiri, further south still.' },
  { id: 'dutch', y: 1610, tone: 'neutral', text: 'The Dutch have been allowed to trade at Pulicat on the coast.' },
];

export interface VijWar { id: string; from: number; to: number; name: string; where: string; card: string; won: boolean; deadly?: number }
export const VIJ_WARS: VijWar[] = [
  { id: 'ummattur', from: 1510, to: 1513, name: 'The campaign against the chief of Ummattur', where: 'Sivasamudram', card: 'ummattur', won: true },
  { id: 'gajapati', from: 1514, to: 1518, name: 'The war with the Gajapati king of Orissa', where: 'Kondavidu', card: 'kondavidu', won: true },
  { id: 'raichur', from: 1520, to: 1520, name: 'The Raichur campaign', where: 'Raichur', card: 'raichur', won: true, deadly: 1.2 },
  { id: 'bijapur', from: 1530, to: 1531, name: 'War with Bijapur over the Raichur doab', where: 'the Raichur doab', card: 'doab', won: true },
  { id: 'deccan', from: 1543, to: 1558, name: 'Rama Raya’s wars in the Deccan', where: 'the Deccan', card: 'deccan', won: true },
  { id: 'talikota', from: 1565, to: 1565, name: 'The war with the Deccan sultans', where: 'Talikota', card: 'talikota', won: false, deadly: 2 },
  { id: 'aftermath', from: 1576, to: 1580, name: 'War with Bijapur', where: 'Penukonda', card: 'penukonda', won: true },
];
export function vijWarIn(y: number): VijWar | undefined { return VIJ_WARS.find((w) => y >= w.from && y <= w.to); }

export interface VijTrade { id: string; name: string; desc: string; pay: number; who: 'men' | 'women' | 'any'; cls?: VijClass[]; min?: number }
/** Yearly earnings in varahas for an ordinary practitioner. */
export const VIJ_TRADES: VijTrade[] = [
  { id: 'farmer', name: 'Farmer', pay: 6, who: 'any', desc: 'Paddy, millet and sugar cane, watered from the canals off the Tungabhadra.' },
  { id: 'weaver', name: 'Weaver', pay: 10, who: 'any', desc: 'Cotton and silk for the bazaars — and for export to Portugal and beyond.' },
  { id: 'smith', name: 'Smith', pay: 11, who: 'men', desc: 'Iron, copper and bronze.' },
  { id: 'goldsmith', name: 'Goldsmith', pay: 14, who: 'men', min: 45, desc: 'Gold for the temples and the court.' },
  { id: 'sculptor', name: 'Stone carver', pay: 13, who: 'men', desc: 'Granite pillars, gods and horses rearing out of the stone.' },
  { id: 'potter', name: 'Potter', pay: 7, who: 'any', desc: 'Water pots and lamps.' },
  { id: 'oil', name: 'Oil presser', pay: 8, who: 'any', desc: 'Sesame and castor oil for lamps and cooking.' },
  { id: 'jeweller', name: 'Diamond dealer', pay: 30, who: 'men', min: 50, desc: 'Diamonds from the mines of Golconda, sold by measure in the bazaar.' },
  { id: 'horsetrader', name: 'Horse trader', pay: 40, who: 'men', desc: 'Arab and Persian horses landed at Goa and Bhatkal — the Raya buys thousands.' },
  { id: 'merchant', name: 'Merchant', pay: 30, who: 'any', desc: 'Cloth, pepper, rice and spices up and down the coast.' },
  { id: 'musician', name: 'Musician', pay: 9, who: 'any', desc: 'The veena and the drums at festivals and in the houses of the great.' },
  { id: 'scribe', name: 'Accountant (karanam)', pay: 12, who: 'any', min: 50, desc: 'Keeping the accounts of a village, a temple or a merchant house.' },
  { id: 'physician', name: 'Physician (vaidya)', pay: 18, who: 'any', min: 55, desc: 'Ayurvedic medicine — and the Yunani medicine of the Muslim physicians.' },
];
export const VIJ_TRADE_BY_ID: Record<string, VijTrade> = Object.fromEntries(VIJ_TRADES.map((t) => [t.id, t]));

export interface VijRank { id: string; title: string; pay: number; standing: number; smarts?: number }
export const VIJ_ARMY: VijRank[] = [
  { id: 'foot', title: 'Foot soldier of the Raya’s army', pay: 5, standing: 0 },
  { id: 'horse', title: 'Horseman', pay: 15, standing: 25 },
  { id: 'captain', title: 'Captain of a thousand', pay: 60, standing: 45 },
  { id: 'nayaka', title: 'Amaranayaka — holding land for troops', pay: 500, standing: 70 },
];
export const VIJ_COURT: VijRank[] = [
  { id: 'karanam', title: 'Clerk in the royal accounts', pay: 10, standing: 0, smarts: 50 },
  { id: 'palace', title: 'Palace accountant', pay: 25, standing: 25, smarts: 55 },
  { id: 'officer', title: 'Officer of the treasury', pay: 80, standing: 45, smarts: 60 },
  { id: 'pradhani', title: 'Pradhani — chief minister', pay: 1000, standing: 75, smarts: 70 },
];
export const VIJ_TEMPLE: VijRank[] = [
  { id: 'student', title: 'Student of the Vedas', pay: 0, standing: 0, smarts: 45 },
  { id: 'priest', title: 'Temple priest', pay: 10, standing: 25, smarts: 50 },
  { id: 'manager', title: 'Manager of a great temple', pay: 40, standing: 45, smarts: 55 },
  { id: 'guru', title: 'Royal guru', pay: 200, standing: 75, smarts: 65 },
];

/** Irrigated land: about 2 varahas a year after the king’s share; about 20 to buy. A war horse cost 400–1,000. */
export const LAND_YIELD = 2;
export const LAND_PRICE = 20;
export const HORSE_PRICE = 400;
export const QUARTERS = ['the Krishna bazaar', 'the Hampi bazaar', 'the royal centre', 'Kamalapura', 'Anegondi across the river', 'Hospet', 'the Muslim quarter', 'the Jain temples quarter'];
