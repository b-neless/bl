// Golden Age Amsterdam from 1620: the warehouse of the world, a city of a hundred
// thousand people with three new canals being dug round it, the Exchange on the
// Rokin where shares of the East India Company change hands, and a Republic at war
// with Spain. Ahead: the West India Company, Piet Heyn's silver fleet, the tulips,
// Rembrandt and the Night Watch, the Peace of Münster, the town hall on the Dam,
// three wars with England, the disaster year of 1672, the Glorious Revolution, the
// wind trade of 1720, the crash of 1763, the Patriots and the French. Money: the
// guilder of twenty stuivers.

export const GL = (n: number): number => Math.round(n * 20);
export const AM_START = 1620;
export const AM_C = 'amsterdam1620';
export const JORDAAN = 'the Jordaan';
export const GRACHT = 'the Herengracht';
export const VLOOIENBURG = 'the Vlooienburg';
export const WATERLAND = 'Waterland';
export const TOWN = [JORDAAN, GRACHT, VLOOIENBURG];

export type AmClass = 'jordaan' | 'craft' | 'regent' | 'sephardi' | 'waterland';
export const AM_CLASS_NAME: Record<AmClass, string> = {
  jordaan: 'A family of the Jordaan — two rooms up a ladder-stair, the father a porter at the weigh-house, the mother spinning',
  craft: 'A master carpenter’s family — the guild, a workshop on the ground floor, and a stoop scrubbed every morning',
  regent: 'A regent family of the Herengracht — Company shares, a country house on the Vecht, and a seat in the vroedschap',
  sephardi: 'A Portuguese Jewish family of the Vlooienburg — sugar, Brazil wood and diamonds, and the synagogue on the Houtgracht',
  waterland: 'A family of Waterland — cows, cheese, herring boats, and the dikes between you and the sea',
};
export type AmFaith = 'reformed' | 'catholic' | 'mennonite' | 'lutheran' | 'jewish';
export const AM_FAITH_NAME: Record<AmFaith, string> = { reformed: 'Reformed', catholic: 'Catholic', mennonite: 'Mennonite', lutheran: 'Lutheran', jewish: 'Jewish' };

export const RULERS: { name: string; from: number }[] = [
  { name: 'Maurice of Nassau, Stadtholder', from: 1620 }, { name: 'Frederick Henry, Stadtholder', from: 1625 }, { name: 'William II, Stadtholder', from: 1647 },
  { name: 'The States of Holland (no stadtholder)', from: 1651 }, { name: 'Johan de Witt, Grand Pensionary', from: 1653 }, { name: 'William III, Stadtholder', from: 1672 },
  { name: 'The States of Holland (no stadtholder)', from: 1702 }, { name: 'William IV, Stadtholder', from: 1747 }, { name: 'William V, Stadtholder', from: 1751 },
  { name: 'The Batavian Republic', from: 1795 },
];
export function rulerOf(y: number): string { let n = RULERS[0]!.name; for (const p of RULERS) if (y >= p.from) n = p.name; return n; }

export type AmFx = 'wic' | 'plague' | 'silverfleet' | 'tulips' | 'peace' | 'townhall' | 'rampjaar' | 'frost' | 'bubble' | 'shipworm' | 'pachters' | 'crash' | 'prussia' | 'french' | 'vocend' | 'synagogue';
export interface AmChronicle { id: string; y: number; text: string; tone: 'good' | 'bad' | 'neutral'; fx?: AmFx }
export const AM_CHRONICLE: AmChronicle[] = [
  { id: 'warehouse', y: 1620, tone: 'neutral', text: 'Amsterdam: a hundred thousand people, ships from the Baltic and the Indies in the IJ, and three new canals being dug in a ring round the old town — the Herengracht, the Keizersgracht and the Prinsengracht.' },
  { id: 'truce', y: 1621, tone: 'bad', fx: 'wic', text: 'The Twelve Years’ Truce with Spain is over, and the war has begun again. A new West India Company has been chartered, to take the war — and the trade — to the Americas.' },
  { id: 'amboyna', y: 1623, tone: 'bad', text: 'From the Spice Islands: the Company’s men at Amboyna have tortured and beheaded ten English merchants. London is furious.' },
  { id: 'plague1', y: 1624, tone: 'bad', fx: 'plague', text: 'The plague is in the city. The pest-house outside the walls is full, and the bells ring all day.' },
  { id: 'manhattan', y: 1626, tone: 'neutral', text: 'Peter Minuit has bought the island of Manhattan from the Lenape for goods worth sixty guilders. The fort there is called New Amsterdam.' },
  { id: 'silverfleet', y: 1628, tone: 'good', fx: 'silverfleet', text: 'Piet Heyn has taken the whole Spanish silver fleet in the bay of Matanzas, off Cuba — eleven million guilders in silver, gold, indigo and cochineal. The West India Company pays a dividend of fifty per cent. The boys are singing about him in the streets.' },
  { id: 'batavia', y: 1629, tone: 'bad', text: 'Terrible news from the Southland: the Company’s new ship Batavia was wrecked on a reef, and the undermerchant Cornelisz and his mutineers murdered more than a hundred of the survivors on the islands.' },
  { id: 'athenaeum', y: 1632, tone: 'good', text: 'The Athenaeum Illustre has opened in the Agnietenkapel, with Vossius and Barlaeus lecturing. And a young painter from Leiden, Rembrandt van Rijn, has painted the surgeons’ guild at their anatomy lesson.' },
  { id: 'tulips1', y: 1636, tone: 'neutral', text: 'Everyone is buying tulips — weavers, bakers, chimney-sweeps — in the back rooms of inns, on paper, for bulbs still in the ground. A single Viceroy fetched two thousand five hundred guilders.' },
  { id: 'plague2', y: 1636, tone: 'bad', fx: 'plague', text: 'The plague again — worse than 1624. Seventeen thousand dead, they say.' },
  { id: 'tulips2', y: 1637, tone: 'bad', fx: 'tulips', text: 'At an auction in Haarlem, in February, nobody bid. In a week the tulip trade was dead. Bulbs that were worth a house are worth a meal, and half the city owes the other half money for flowers.' },
  { id: 'nightwatch', y: 1642, tone: 'neutral', text: 'Rembrandt has finished the great portrait of Captain Banninck Cocq’s company of the civic guard for the new hall of the Kloveniersdoelen. It is enormous, and dark, and some of the men who paid for it are complaining that you can hardly see them.' },
  { id: 'munster', y: 1648, tone: 'good', fx: 'peace', text: 'The Peace of Münster: after eighty years, Spain recognises the Republic. Bonfires on the Dam, fireworks on the Amstel, and the Scheldt stays closed — Antwerp will never catch up with us now.' },
  { id: 'williamII', y: 1650, tone: 'bad', text: 'Stadtholder William II has marched troops on Amsterdam to bring the city to heel. The sluices were opened, the burgomasters bargained — and in November the Prince died of smallpox. His son is born a week later.' },
  { id: 'fire', y: 1652, tone: 'bad', text: 'The old town hall on the Dam has burned to the ground. Never mind: the new one is half built — the biggest town hall in the world.' },
  { id: 'townhall', y: 1655, tone: 'good', fx: 'townhall', text: 'The burgomasters have moved into the new town hall on the Dam, with the whole world laid out in marble on the floor of the great hall. People call it the eighth wonder of the world.' },
  { id: 'plague3', y: 1655, tone: 'bad', fx: 'plague', text: 'The plague is back.' },
  { id: 'spinoza', y: 1656, tone: 'neutral', text: 'The Portuguese synagogue has put a young merchant, Baruch d’Espinoza, under the cherem — cut off from the people of Israel, for “abominable heresies”. He has taken to grinding lenses.' },
  { id: 'plague4', y: 1664, tone: 'bad', fx: 'plague', text: 'The worst plague anyone remembers: twenty-four thousand dead in a year. Carts in the streets at night.' },
  { id: 'newyork', y: 1664, tone: 'bad', text: 'English frigates have taken New Amsterdam without a shot. Peter Stuyvesant wanted to fight; nobody else did. It is called New York now.' },
  { id: 'rembrandt', y: 1669, tone: 'neutral', text: 'Rembrandt is dead, in the Rozengracht, bankrupt. Buried in a rented grave in the Westerkerk.' },
  { id: 'rampjaar', y: 1672, tone: 'bad', fx: 'rampjaar', text: 'The disaster year: France, England, Münster and Cologne have attacked us all at once. Utrecht has fallen; the dikes have been cut to flood the land in front of Holland; Company shares have halved. In The Hague a mob has torn Johan and Cornelis de Witt to pieces. The people are lost, the government is senseless, the country is beyond saving — so they say.' },
  { id: 'synagogue', y: 1675, tone: 'good', fx: 'synagogue', text: 'The Portuguese Jews have opened their new synagogue on the Houtgracht — the largest in the world, lit by a thousand candles.' },
  { id: 'glorious', y: 1688, tone: 'neutral', text: 'The Stadtholder has sailed for England with four hundred ships and fifteen thousand men, on a Protestant wind. His father-in-law has fled; William and Mary are King and Queen of England.' },
  { id: 'aansprekers', y: 1696, tone: 'bad', text: 'A new tax on funerals, and the undertakers’ men have been put out of work: the mob has plundered the burgomaster’s house on the Herengracht. Two rioters were hanged from the town hall windows.' },
  { id: 'williamIII', y: 1702, tone: 'neutral', text: 'King-Stadtholder William III is dead — his horse stumbled on a molehill. The States have decided they can do without a stadtholder.' },
  { id: 'frost', y: 1709, tone: 'bad', fx: 'frost', text: 'The Great Frost: the IJ is frozen solid, the birds fall dead from the trees, and bread has doubled in price.' },
  { id: 'utrecht', y: 1713, tone: 'neutral', text: 'The Peace of Utrecht. The Republic has won, and is exhausted: two hundred million guilders of debt.' },
  { id: 'windhandel', y: 1720, tone: 'bad', fx: 'bubble', text: 'The wind trade: after Paris and London, Amsterdam has caught the fever — insurance companies, share subscriptions, everyone buying paper. By autumn it had all blown away. The printers are selling a book of satirical prints called The Great Mirror of Folly.' },
  { id: 'shipworm', y: 1731, tone: 'bad', fx: 'shipworm', text: 'A worm from the tropics is eating the wooden piles of the sea dikes. Whole stretches of the West Friesland dike could go in the first storm. The preachers call it God’s punishment for sodomy and luxury; the engineers are facing the dikes with stone.' },
  { id: 'orange', y: 1747, tone: 'neutral', text: 'The French have invaded the Southern Netherlands and Zeeland; in a panic, the provinces have made William IV stadtholder of them all, orange ribbons in every hat.' },
  { id: 'pachters', y: 1748, tone: 'bad', fx: 'pachters', text: 'The Pachtersoproer: the mob has plundered the houses of the tax farmers who collect the excise on bread, beer and peat. The city has abolished tax-farming.' },
  { id: 'crash', y: 1763, tone: 'bad', fx: 'crash', text: 'After the war, the bills of exchange have come home: the banking house of De Neufville has failed for nine million guilders, and dozens more with it. The Exchange is in a panic.' },
  { id: 'fourth', y: 1780, tone: 'bad', text: 'England has declared war on us for trading with the American rebels. The Company’s ships are being taken one after another.' },
  { id: 'adams', y: 1782, tone: 'neutral', text: 'The States General have recognised the United States of America — the second country to do so — and Mr Adams has raised a loan of five million guilders from the Amsterdam bankers.' },
  { id: 'prussia', y: 1787, tone: 'bad', fx: 'prussia', text: 'Prussian troops have marched in to restore the Stadtholder’s power. Amsterdam surrendered; the Patriots are fleeing to France, and the Orangist mob is plundering their houses.' },
  { id: 'french', y: 1795, tone: 'neutral', fx: 'french', text: 'The French are here, over the frozen rivers. The Stadtholder has fled to England in a fishing boat; a Liberty Tree has been planted on the Dam. This is the Batavian Republic.' },
  { id: 'vocend', y: 1799, tone: 'bad', fx: 'vocend', text: 'The East India Company is dissolved, two hundred years after it was founded, owing more than a hundred million guilders. The state has taken it over, and the shares are worth next to nothing.' },
];

export interface AmWar { id: string; from: number; to: number; name: string; where: string; card: string; won: boolean; deadly?: number }
export const AM_WARS: AmWar[] = [
  { id: 'matanzas', from: 1628, to: 1628, name: 'The war with Spain', where: 'the bay of Matanzas', card: 'matanzas', won: true },
  { id: 'slaak', from: 1631, to: 1631, name: 'The war with Spain', where: 'the Slaak', card: 'slaak', won: true },
  { id: 'downs', from: 1639, to: 1639, name: 'The war with Spain', where: 'the Downs', card: 'downs', won: true },
  { id: 'dungeness', from: 1652, to: 1652, name: 'The first war with England', where: 'Dungeness', card: 'dungeness', won: true },
  { id: 'scheveningen', from: 1653, to: 1653, name: 'The first war with England', where: 'Scheveningen', card: 'scheveningen', won: false, deadly: 1.8 },
  { id: 'sound', from: 1658, to: 1658, name: 'The war with Sweden', where: 'the Sound', card: 'sound', won: true },
  { id: 'lowestoft', from: 1665, to: 1665, name: 'The second war with England', where: 'Lowestoft', card: 'lowestoft', won: false, deadly: 2 },
  { id: 'fourdays', from: 1666, to: 1666, name: 'The second war with England', where: 'the Four Days’ Battle', card: 'fourdays', won: true, deadly: 1.5 },
  { id: 'medway', from: 1667, to: 1667, name: 'The second war with England', where: 'the Medway', card: 'medway', won: true },
  { id: 'solebay', from: 1672, to: 1672, name: 'The third war with England', where: 'Solebay', card: 'solebay', won: true, deadly: 1.5 },
  { id: 'texel', from: 1673, to: 1673, name: 'The third war with England', where: 'Kijkduin', card: 'texel', won: true },
  { id: 'agosta', from: 1676, to: 1676, name: 'The war with France', where: 'Agosta, off Sicily', card: 'agosta', won: false },
  { id: 'torbay', from: 1688, to: 1688, name: 'The Stadtholder’s crossing', where: 'Torbay', card: 'torbay', won: true },
  { id: 'beachy', from: 1690, to: 1690, name: 'The Nine Years’ War', where: 'Beachy Head', card: 'beachy', won: false, deadly: 1.5 },
  { id: 'barfleur', from: 1692, to: 1692, name: 'The Nine Years’ War', where: 'Barfleur and La Hougue', card: 'barfleur', won: true },
  { id: 'vigo', from: 1702, to: 1702, name: 'The War of the Spanish Succession', where: 'Vigo Bay', card: 'vigo', won: true },
  { id: 'malaga', from: 1704, to: 1704, name: 'The War of the Spanish Succession', where: 'Málaga', card: 'malaga', won: true },
  { id: 'dogger', from: 1781, to: 1781, name: 'The fourth war with England', where: 'the Dogger Bank', card: 'dogger', won: true },
];
export function amWarIn(y: number): AmWar | undefined { return AM_WARS.find((w) => y >= w.from && y <= w.to); }

export interface AmTrade { id: string; name: string; desc: string; pay: number; who: 'men' | 'women' | 'any'; min?: number; from?: number; literate?: boolean; guild?: boolean; town?: boolean; country?: boolean; cls?: AmClass[]; kind?: 'retour' | 'schilder' }
/** Yearly earnings in guilders. A labourer’s family lived on two or three hundred a year. */
export const AM_TRADES: AmTrade[] = [
  { id: 'porter', name: 'Porter at the weigh-house', pay: 200, who: 'men', guild: true, town: true, desc: 'Sacks, bales and barrels up the hoist beams and into the warehouses — eight guilds of porters, one for each kind of cargo.' },
  { id: 'spinner', name: 'Spinner and seamstress', pay: 110, who: 'women', town: true, desc: 'Wool and linen by the piece, at the window for the light.' },
  { id: 'maid', name: 'Maidservant', pay: 80, who: 'women', town: true, desc: 'Board and lodging in a canal house, sixty guilders a year, and the stoop to scrub every morning.' },
  { id: 'sailor', name: 'Sailor of the East India Company', pay: 130, who: 'men', kind: 'retour', desc: 'Ten guilders a month, two months in advance, and a voyage of eight months to Batavia — if you live.' },
  { id: 'carpenter', name: 'Ship’s carpenter at the yards', pay: 280, who: 'men', guild: true, town: true, desc: 'The Company’s yard on Oostenburg can build a retourschip in five months.' },
  { id: 'painter', name: 'Painter', pay: 220, who: 'any', guild: true, town: true, min: 40, kind: 'schilder', desc: 'Landscapes, still lifes and tavern scenes by the dozen for the market — and portraits, if you can get them.' },
  { id: 'shopkeeper', name: 'Shopkeeper', pay: 260, who: 'any', guild: true, town: true, desc: 'Cheese, cloth, tea or tobacco, with the shutter down in front for a counter.' },
  { id: 'diamond', name: 'Diamond cutter', pay: 380, who: 'men', town: true, min: 45, desc: 'Rough stones from Golconda and Brazil, a wheel turned by a boy, and no guild to keep anyone out.' },
  { id: 'tobacco', name: 'Tobacco spinner', pay: 150, who: 'any', town: true, desc: 'Leaf from Virginia and Amersfoort twisted into rolls.' },
  { id: 'printer', name: 'Printer and bookseller', pay: 450, who: 'men', literate: true, guild: true, town: true, desc: 'Atlases, Bibles, newspapers, and books that are banned everywhere else in Europe.' },
  { id: 'surgeon', name: 'Surgeon', pay: 420, who: 'men', literate: true, guild: true, town: true, min: 50, desc: 'Shaving, bleeding, setting bones, and the anatomy lesson every winter.' },
  { id: 'broker', name: 'Broker on the Exchange', pay: 600, who: 'men', literate: true, town: true, min: 50, desc: 'Noon to two at the Exchange on the Rokin: shares, grain, bills of exchange and futures in herring not yet caught.' },
  { id: 'merchant', name: 'Merchant', pay: 2000, who: 'men', literate: true, town: true, min: 45, cls: ['regent', 'sephardi'], desc: 'The Baltic grain, French wine, Portuguese salt, Brazilian sugar — and a warehouse on the canal.' },
  { id: 'dairy', name: 'Dairy farmer and cheese-maker', pay: 220, who: 'any', country: true, desc: 'Twelve cows in the meadows between the ditches, and cheese to the market at Purmerend.' },
  { id: 'fisher', name: 'Herring fisherman', pay: 170, who: 'men', country: true, desc: 'The herring busses to the Shetlands in June, gutting and salting at sea.' },
];
export const AM_TRADE_BY_ID: Record<string, AmTrade> = Object.fromEntries(AM_TRADES.map((t) => [t.id, t]));

export interface AmRank { id: string; title: string; pay: number; standing: number; smarts?: number }
export type AmTrack = 'navy' | 'city';
export const AM_TRACKS: Record<AmTrack, AmRank[]> = {
  navy: [
    { id: 'matroos', title: 'Sailor of the fleet', pay: 110, standing: 0 },
    { id: 'bootsman', title: 'Boatswain', pay: 200, standing: 12 },
    { id: 'luitenant', title: 'Lieutenant', pay: 400, standing: 28, smarts: 40 },
    { id: 'kapitein', title: 'Captain', pay: 900, standing: 44, smarts: 45 },
    { id: 'schout', title: 'Rear-admiral', pay: 2000, standing: 60, smarts: 50 },
    { id: 'vice', title: 'Vice-admiral', pay: 3500, standing: 72, smarts: 52 },
    { id: 'admiraal', title: 'Lieutenant-admiral of Holland', pay: 6000, standing: 85, smarts: 55 },
  ],
  city: [
    { id: 'klerk', title: 'Clerk at the town hall', pay: 300, standing: 0 },
    { id: 'vroedschap', title: 'Member of the vroedschap', pay: 500, standing: 40, smarts: 45 },
    { id: 'schepen', title: 'Schepen — alderman and judge', pay: 1200, standing: 56, smarts: 50 },
    { id: 'burgemeester', title: 'Burgomaster of Amsterdam', pay: 3000, standing: 75, smarts: 55 },
  ],
};

/** A part of a Company share: five hundred guilders at par (a whole share was three thousand). */
export const PART = 500;
const VOC: [number, number][] = [
  [1620, 180], [1622, 150], [1628, 190], [1630, 200], [1639, 400], [1643, 450], [1648, 539], [1652, 380], [1654, 420], [1660, 450], [1665, 380], [1668, 450],
  [1671, 570], [1672, 250], [1673, 330], [1680, 450], [1688, 560], [1690, 480], [1700, 500], [1710, 550], [1719, 600], [1720, 1260], [1721, 700], [1730, 650],
  [1740, 470], [1750, 500], [1760, 460], [1770, 420], [1779, 370], [1781, 280], [1784, 220], [1790, 160], [1795, 110], [1799, 40], [1900, 40],
];
/** The Company’s share price, in per cent of par, as quoted on the Exchange. */
export function vocPrice(y: number): number {
  if (y <= VOC[0]![0]) return VOC[0]![1];
  for (let i = 1; i < VOC.length; i++) {
    const [y1, p1] = VOC[i]!; const [y0, p0] = VOC[i - 1]!;
    if (y <= y1) return Math.round(p0 + ((p1 - p0) * (y - y0)) / (y1 - y0));
  }
  return VOC[VOC.length - 1]![1];
}
/** The yearly dividend, in per cent of par (in cash, or sometimes in cloves). */
export function vocDividend(y: number): number { return y === 1672 || y === 1673 ? 0 : y < 1630 ? 12 : y < 1670 ? 22 : y < 1700 ? 25 : y < 1740 ? 20 : y < 1780 ? 13 : 0; }
/** A tulip bulb (a common one — not a Semper Augustus), in guilders. */
export function tulipPrice(y: number): number { return y < 1634 ? 8 : y === 1634 ? 30 : y === 1635 ? 120 : y === 1636 ? 480 : 6; }
export const tulipMania = (y: number): boolean => y >= 1634 && y <= 1636;

/** Prices against 1620: steady for a century and a half, dearer at the end. */
export function priceLevel(y: number): number { return y < 1630 ? 0.95 : y === 1709 || y === 1740 ? 1.4 : y < 1760 ? 1 : 1.15; }
export const KEEP_ADULT = 60;
