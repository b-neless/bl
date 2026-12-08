// London from 1530: Henry VIII's capital, fifty thousand people inside the old
// walls and spilling out along the river, governed by its livery companies and
// its Lord Mayor, in the year the King's great matter began to tear the Church in
// two. Ahead: the break with Rome and the dissolution, the burnings, Elizabeth and
// the Armada, the playhouses of Bankside, the Gunpowder Plot, the Civil War and the
// King's head, the Restoration, the Plague and the Fire, the Glorious Revolution,
// and the South Sea Bubble. Money: pounds, shillings and pence (counted in
// farthings). A labourer earned about four pence a day — some five pounds a year.

export const PND = (n: number): number => Math.round(n * 960);
export const TD_START = 1530;
export const TD_C = 'london1530';
export const CITY = 'the City of London';
export const SOUTHWARK = 'Southwark';
export const FARM = 'a farm in Middlesex';
export const GENEVA = 'Geneva';
export const NEWENGLAND = 'Massachusetts';

export type TdClass = 'labourer' | 'craftsman' | 'merchant' | 'yeoman' | 'gentry';
export const TD_CLASS_NAME: Record<TdClass, string> = {
  labourer: 'A labouring family — two rooms in Southwark, among the inns, the stews and the bear gardens',
  craftsman: 'A craftsman’s family — cordwainers with a shop in Cheapside and the freedom of the City',
  merchant: 'A merchant family — mercers of the Mercers’ Company, with cloth in Antwerp and a house by St Paul’s',
  yeoman: 'A yeoman’s family — a farm of forty acres in Middlesex, with London’s markets a morning’s walk away',
  gentry: 'A gentleman’s family — a manor in Kent, a house in the Strand, and sons at the Inns of Court',
};
export type TdFaith = 'catholic' | 'protestant' | 'puritan';
export const TD_FAITH_NAME: Record<TdFaith, string> = { catholic: 'Catholic', protestant: 'Protestant', puritan: 'Puritan' };

export const RULERS: { name: string; from: number }[] = [
  { name: 'King Henry VIII', from: 1509 }, { name: 'King Edward VI', from: 1547 }, { name: 'Queen Mary', from: 1553 }, { name: 'Queen Elizabeth', from: 1558 },
  { name: 'King James I', from: 1603 }, { name: 'King Charles I', from: 1625 }, { name: 'Parliament', from: 1642 }, { name: 'the Commonwealth', from: 1649 },
  { name: 'Oliver Cromwell, Lord Protector', from: 1653 }, { name: 'King Charles II', from: 1660 }, { name: 'King James II', from: 1685 }, { name: 'King William and Queen Mary', from: 1689 },
  { name: 'King William III', from: 1694 }, { name: 'Queen Anne', from: 1702 }, { name: 'King George I', from: 1714 },
];
export function rulerOf(y: number): string { let n = RULERS[0]!.name; for (const p of RULERS) if (y >= p.from) n = p.name; return n; }
/** The faith of the Crown, year by year: what you had to be, or seem to be. */
export function officialFaith(y: number): TdFaith { return y >= 1547 && y < 1553 ? 'protestant' : y >= 1553 && y < 1559 ? 'catholic' : y < 1547 ? 'catholic' : 'protestant'; }

export type TdFx = 'war' | 'dissolution' | 'protestant' | 'catholic' | 'burnings' | 'settlement' | 'theatre' | 'recusancy' | 'plague' | 'newengland' | 'civilwar' | 'regicide' | 'restoration' | 'fire' | 'glorious' | 'bubble';
export interface TdChronicle { id: string; y: number; text: string; tone: 'good' | 'bad' | 'neutral'; fx?: TdFx }
export const TD_CHRONICLE: TdChronicle[] = [
  { id: 'wolsey', y: 1530, tone: 'neutral', text: 'Cardinal Wolsey has fallen, and died on his way to the Tower. The King wants his marriage to Queen Catherine annulled, so that he can marry Anne Boleyn — and the Pope will not do it.' },
  { id: 'anne', y: 1533, tone: 'neutral', text: 'The King has married Anne Boleyn. The new Archbishop, Cranmer, has declared his first marriage void. In September, a daughter: Elizabeth.' },
  { id: 'supremacy', y: 1534, tone: 'neutral', text: 'By Act of Parliament, the King is Supreme Head of the Church of England. Every man may be required to swear to it.' },
  { id: 'more', y: 1535, tone: 'bad', text: 'Sir Thomas More has been beheaded on Tower Hill for refusing the oath. “The King’s good servant,” he said, “but God’s first.”' },
  { id: 'annedies', y: 1536, tone: 'bad', text: 'Queen Anne has been beheaded in the Tower. The King married Jane Seymour eleven days later. The smaller monasteries are being dissolved, and the north has risen in the Pilgrimage of Grace.' },
  { id: 'dissolution', y: 1539, tone: 'neutral', fx: 'dissolution', text: 'The great abbeys are being dissolved: their lands sold, their monks pensioned off, their lead stripped from the roofs. There is a Bible in English chained in every parish church.' },
  { id: 'cromwell', y: 1540, tone: 'bad', text: 'Thomas Cromwell, who dissolved the monasteries, has been beheaded on Tower Hill.' },
  { id: 'boulogne', y: 1544, tone: 'neutral', fx: 'war', text: 'War with France. The King, too fat to ride, has crossed to Boulogne to besiege it himself.' },
  { id: 'askew', y: 1546, tone: 'bad', text: 'Anne Askew has been burned at Smithfield for denying the Mass, after being racked in the Tower until she could not stand.' },
  { id: 'edward', y: 1547, tone: 'neutral', fx: 'protestant', text: 'King Henry is dead. The new King, Edward, is nine, and his council is Protestant: the images are coming out of the churches, and the walls are being whitewashed.' },
  { id: 'prayerbook', y: 1549, tone: 'neutral', text: 'The Mass is abolished. Services are in English, from the new Book of Common Prayer, and priests may marry.' },
  { id: 'mary', y: 1553, tone: 'neutral', fx: 'catholic', text: 'King Edward is dead at fifteen. Lady Jane Grey was queen for nine days; now Mary, Catherine’s daughter, is Queen, and the Mass is back.' },
  { id: 'wyatt', y: 1554, tone: 'bad', text: 'Wyatt’s rebels reached Ludgate and were turned back. Lady Jane Grey has been beheaded. The Queen has married Philip of Spain.' },
  { id: 'burnings', y: 1555, tone: 'bad', fx: 'burnings', text: 'The heretics are burning: John Rogers at Smithfield, and at Oxford, Bishops Latimer and Ridley. “We shall this day light such a candle in England as I trust shall never be put out.”' },
  { id: 'cranmer', y: 1556, tone: 'bad', text: 'Archbishop Cranmer has been burned at Oxford. He held the hand that signed his recantation into the fire first.' },
  { id: 'elizabeth', y: 1558, tone: 'neutral', fx: 'war', text: 'Calais is lost, after two hundred years. Queen Mary is dead, and Elizabeth is Queen.' },
  { id: 'settlement', y: 1559, tone: 'neutral', fx: 'settlement', text: 'The Prayer Book is back, and the Queen is Supreme Governor of the Church. Everyone must go to their parish church on Sundays, or pay a shilling.' },
  { id: 'plague1563', y: 1563, tone: 'bad', fx: 'plague', text: 'Plague: twenty thousand dead in London this summer.' },
  { id: 'exchange', y: 1571, tone: 'good', text: 'The Queen has opened Sir Thomas Gresham’s Royal Exchange, where the merchants meet. The Pope has declared her excommunicated.' },
  { id: 'theatre', y: 1576, tone: 'good', fx: 'theatre', text: 'James Burbage, a joiner turned player, has built a playhouse in Shoreditch, just outside the City’s jurisdiction. He has called it The Theatre.' },
  { id: 'drake', y: 1580, tone: 'good', text: 'Francis Drake has come home in the Golden Hind — round the whole world, with a hold full of Spanish silver.' },
  { id: 'recusancy', y: 1581, tone: 'bad', fx: 'recusancy', text: 'New laws against Catholics: twenty pounds a month for staying away from church, and death for any priest from Rome.' },
  { id: 'scots', y: 1587, tone: 'bad', text: 'Mary, Queen of Scots, has been beheaded at Fotheringhay.' },
  { id: 'armada', y: 1588, tone: 'good', fx: 'war', text: 'The Spanish Armada: a hundred and thirty ships in the Channel. Beacons on every hill; the Queen has spoken to the army at Tilbury.' },
  { id: 'plague1593', y: 1593, tone: 'bad', fx: 'plague', text: 'Plague. The playhouses are shut. Kit Marlowe has been stabbed in a house in Deptford.' },
  { id: 'globe', y: 1599, tone: 'good', text: 'The Lord Chamberlain’s Men have carried the timbers of The Theatre across the frozen river and built a new playhouse on Bankside: the Globe. They are playing Julius Caesar, by one of their own, William Shakespeare.' },
  { id: 'eic', y: 1600, tone: 'neutral', text: 'The Queen has chartered a Company of merchants to trade to the East Indies.' },
  { id: 'james', y: 1603, tone: 'bad', fx: 'plague', text: 'The Queen is dead. James of Scotland is King of England too. And the plague has come back: thirty thousand dead.' },
  { id: 'gunpowder', y: 1605, tone: 'neutral', text: 'A man called Guy Fawkes has been found in the cellar under the House of Lords with thirty-six barrels of gunpowder. Bonfires all over London.' },
  { id: 'kjv', y: 1611, tone: 'good', text: 'A new Bible in English, by the King’s command.' },
  { id: 'globefire', y: 1613, tone: 'bad', text: 'A cannon fired during the play of Henry VIII set the thatch of the Globe alight. It burned to the ground in an hour; one man’s breeches caught fire, and were put out with ale.' },
  { id: 'shakespeare', y: 1616, tone: 'neutral', text: 'William Shakespeare has died at Stratford.' },
  { id: 'mayflower', y: 1620, tone: 'neutral', text: 'A shipload of separatists has sailed from Plymouth for Virginia, in the Mayflower.' },
  { id: 'charles', y: 1625, tone: 'bad', fx: 'plague', text: 'King James is dead; Charles is King. Plague again: forty thousand dead.' },
  { id: 'rhe', y: 1627, tone: 'bad', fx: 'war', text: 'The Duke of Buckingham’s army has been thrown off the Île de Ré with terrible losses.' },
  { id: 'winthrop', y: 1630, tone: 'neutral', fx: 'newengland', text: 'A fleet of eleven ships has sailed for Massachusetts Bay with seven hundred Puritans, to build “a city upon a hill”.' },
  { id: 'prynne', y: 1637, tone: 'bad', text: 'In Palace Yard, the Puritans Prynne, Burton and Bastwick have had their ears cut off for writing against the bishops. The crowd strewed herbs in their path.' },
  { id: 'strafford', y: 1641, tone: 'neutral', text: 'The Earl of Strafford has been beheaded on Tower Hill before two hundred thousand people.' },
  { id: 'civilwar', y: 1642, tone: 'bad', fx: 'civilwar', text: 'The King has raised his standard at Nottingham. London is for Parliament: the trained bands have marched out to Turnham Green, and the playhouses are shut.' },
  { id: 'naseby', y: 1645, tone: 'neutral', text: 'The New Model Army has destroyed the King’s army at Naseby.' },
  { id: 'regicide', y: 1649, tone: 'neutral', fx: 'regicide', text: 'January 30th: King Charles has been beheaded on a scaffold outside the Banqueting House in Whitehall. England is a Commonwealth.' },
  { id: 'protector', y: 1653, tone: 'neutral', text: 'Oliver Cromwell is Lord Protector. Christmas is abolished.' },
  { id: 'jews', y: 1656, tone: 'neutral', text: 'The Jews, expelled in 1290, have been allowed to return.' },
  { id: 'restoration', y: 1660, tone: 'good', fx: 'restoration', text: 'King Charles II has come home, on his thirtieth birthday. Maypoles, theatres and Christmas are back — and on the stage, for the first time, actresses.' },
  { id: 'plague1665', y: 1665, tone: 'bad', fx: 'plague', text: 'The Great Plague: red crosses on the doors, the dead-carts at night, “Bring out your dead”. A hundred thousand dead.' },
  { id: 'fire', y: 1666, tone: 'bad', fx: 'fire', text: 'September 2nd: fire in a baker’s in Pudding Lane. In four days it burned thirteen thousand houses, eighty-seven churches and St Paul’s.' },
  { id: 'medway', y: 1667, tone: 'bad', fx: 'war', text: 'The Dutch have sailed up the Medway and burned the fleet at Chatham, and towed away the Royal Charles.' },
  { id: 'wren', y: 1675, tone: 'good', text: 'Christopher Wren has begun a new St Paul’s, with a dome.' },
  { id: 'popishplot', y: 1678, tone: 'bad', text: 'Titus Oates says the Catholics plan to murder the King. Catholics are being hanged on his word.' },
  { id: 'monmouth', y: 1685, tone: 'bad', text: 'King Charles is dead; his Catholic brother James is King. The Duke of Monmouth rose against him and has been beheaded; Judge Jeffreys has hanged three hundred of his men in the west.' },
  { id: 'glorious', y: 1688, tone: 'good', fx: 'glorious', text: 'William of Orange has landed at Torbay, and King James has fled to France. Parliament has offered the crown to William and Mary, with a Bill of Rights — and the Dissenters may worship in their own chapels.' },
  { id: 'boyne', y: 1690, tone: 'neutral', fx: 'war', text: 'King William has beaten King James at the Boyne.' },
  { id: 'bank', y: 1694, tone: 'neutral', text: 'The Bank of England has been founded, to lend the King money for the war.' },
  { id: 'blenheim', y: 1704, tone: 'good', fx: 'war', text: 'The Duke of Marlborough has destroyed the French army at Blenheim, on the Danube.' },
  { id: 'union', y: 1707, tone: 'neutral', text: 'England and Scotland are one kingdom: Great Britain.' },
  { id: 'stpauls', y: 1710, tone: 'good', text: 'St Paul’s is finished. Wren’s son laid the last stone of the lantern.' },
  { id: 'george', y: 1714, tone: 'neutral', text: 'Queen Anne is dead. George, Elector of Hanover, who speaks no English, is King.' },
  { id: 'bubble', y: 1720, tone: 'bad', fx: 'bubble', text: 'The South Sea Company’s shares went from a hundred pounds to a thousand, and back to a hundred. Half the town is ruined.' },
];

export type TdSide = 'crown' | 'civil';
export interface TdWar { id: string; from: number; to: number; name: string; where: string; card: string; won: boolean; side: TdSide; navy?: boolean; deadly?: number }
export const TD_WARS: TdWar[] = [
  { id: 'boulogne', from: 1544, to: 1544, name: 'The war with France', where: 'Boulogne', card: 'boulogne', won: true, side: 'crown' },
  { id: 'pinkie', from: 1547, to: 1547, name: 'The Rough Wooing', where: 'Pinkie Cleugh', card: 'pinkie', won: true, side: 'crown' },
  { id: 'calais', from: 1557, to: 1558, name: 'The war with France', where: 'Calais', card: 'calais', won: false, side: 'crown' },
  { id: 'armada', from: 1588, to: 1588, name: 'The Armada', where: 'the Channel', card: 'armada', won: true, side: 'crown', navy: true },
  { id: 'cadiz', from: 1596, to: 1596, name: 'The war with Spain', where: 'Cadiz', card: 'cadiz', won: true, side: 'crown', navy: true },
  { id: 'kinsale', from: 1599, to: 1601, name: 'The Nine Years’ War', where: 'Kinsale', card: 'kinsale', won: true, side: 'crown', deadly: 1.5 },
  { id: 'rhe', from: 1627, to: 1627, name: 'The war with France', where: 'the Île de Ré', card: 'rhe', won: false, side: 'crown', deadly: 2 },
  { id: 'edgehill', from: 1642, to: 1643, name: 'The Civil War', where: 'Edgehill', card: 'edgehill', won: true, side: 'civil', deadly: 1.5 },
  { id: 'marston', from: 1644, to: 1644, name: 'The Civil War', where: 'Marston Moor', card: 'marston', won: true, side: 'civil', deadly: 1.5 },
  { id: 'naseby', from: 1645, to: 1646, name: 'The Civil War', where: 'Naseby', card: 'naseby', won: true, side: 'civil', deadly: 1.5 },
  { id: 'dunbar', from: 1650, to: 1651, name: 'The war with the Scots', where: 'Dunbar', card: 'dunbar', won: true, side: 'crown' },
  { id: 'lowestoft', from: 1665, to: 1666, name: 'The Dutch War', where: 'Lowestoft', card: 'lowestoft', won: true, side: 'crown', navy: true, deadly: 1.5 },
  { id: 'medway', from: 1667, to: 1667, name: 'The Dutch War', where: 'the Medway', card: 'medway', won: false, side: 'crown', navy: true },
  { id: 'boyne', from: 1690, to: 1690, name: 'The Williamite War', where: 'the Boyne', card: 'boyne', won: true, side: 'crown' },
  { id: 'blenheim', from: 1704, to: 1709, name: 'The War of the Spanish Succession', where: 'Blenheim', card: 'blenheim', won: true, side: 'crown', deadly: 1.5 },
];
export function tdWarIn(y: number, navy: boolean): TdWar | undefined { return TD_WARS.find((w) => y >= w.from && y <= w.to && !!w.navy === navy); }

export interface TdTrade { id: string; name: string; desc: string; pay: number; who: 'men' | 'women' | 'any'; min?: number; from?: number; learned?: boolean; guild?: boolean; farm?: boolean; cls?: TdClass[]; kind?: 'playhouse' | 'voyage'; actress?: boolean }
/** Yearly earnings in pounds at the prices of 1530. */
export const TD_TRADES: TdTrade[] = [
  { id: 'husbandman', name: 'Husbandman', pay: 5, who: 'any', farm: true, desc: 'Wheat, barley and hay for London’s horses, and the market cart before dawn.' },
  { id: 'labourer', name: 'Labourer', pay: 5, who: 'men', desc: 'Four pence a day, carrying, digging and loading on the wharves.' },
  { id: 'waterman', name: 'Waterman', pay: 6, who: 'men', desc: 'Rowing fares across the Thames — “Oars! Oars!” — since there is only one bridge.' },
  { id: 'servant', name: 'Servant', pay: 3, who: 'any', desc: 'Board, lodging and a few pounds a year in a merchant’s or gentleman’s house.' },
  { id: 'alewife', name: 'Alewife', pay: 5, who: 'women', desc: 'Brewing ale and selling it from your own door.' },
  { id: 'silkwoman', name: 'Silkwoman', pay: 5, who: 'women', desc: 'Ribbons, laces and girdles of silk, made in your own house.' },
  { id: 'midwife', name: 'Midwife', pay: 5, who: 'women', min: 40, desc: 'Licensed by the bishop, sworn not to use charms — and called to every birth in the parish.' },
  { id: 'fishwife', name: 'Fishwife', pay: 4, who: 'women', desc: 'Oysters and herrings from a basket at Billingsgate.' },
  { id: 'cordwainer', name: 'Cordwainer', pay: 8, who: 'men', guild: true, desc: 'Shoes and boots of Spanish leather.' },
  { id: 'baker', name: 'Baker', pay: 8, who: 'men', guild: true, desc: 'Bread by the assize, weighed by the wardens — and the pillory for short weight.' },
  { id: 'carpenter', name: 'Carpenter', pay: 9, who: 'men', guild: true, desc: 'Timber houses with jettied upper storeys, leaning across the lanes.' },
  { id: 'printer', name: 'Printer', pay: 10, who: 'men', min: 45, guild: true, desc: 'Ballads, sermons, almanacs and plays, by St Paul’s churchyard — and the censor watching.' },
  { id: 'goldsmith', name: 'Goldsmith', pay: 15, who: 'men', min: 45, guild: true, desc: 'Plate, rings — and, more and more, keeping other people’s money.' },
  { id: 'mercer', name: 'Mercer', pay: 40, who: 'men', min: 45, guild: true, cls: ['merchant', 'gentry'], desc: 'Silks, velvets and linens, bought in Antwerp and sold in Cheapside.' },
  { id: 'player', name: 'Player', pay: 10, who: 'men', from: 1576, kind: 'playhouse', desc: 'A sharer or a hired man in a company of players, on the boards of a playhouse.' },
  { id: 'actress', name: 'Actress', pay: 12, who: 'women', from: 1660, kind: 'playhouse', actress: true, desc: 'The first women on the English stage — and the King in the royal box.' },
  { id: 'mariner', name: 'Mariner', pay: 7, who: 'men', kind: 'voyage', desc: 'Ships out of the Pool of London, to Antwerp, Muscovy, the Indies.' },
  { id: 'adventurer', name: 'Merchant adventurer', pay: 50, who: 'men', min: 50, from: 1555, cls: ['merchant', 'gentry'], kind: 'voyage', desc: 'Shares in voyages: the Muscovy Company, the Levant, the East Indies.' },
  { id: 'apothecary', name: 'Apothecary', pay: 15, who: 'men', min: 50, guild: true, learned: true, desc: 'Physic, spices, sugar and tobacco, behind a counter of jars.' },
  { id: 'physician', name: 'Physician', pay: 60, who: 'men', min: 60, learned: true, desc: 'A doctor of physic from Oxford or Cambridge, licensed by the College.' },
  { id: 'schoolmaster', name: 'Schoolmaster', pay: 10, who: 'men', learned: true, desc: 'Latin grammar beaten into boys at a grammar school.' },
];
export const TD_TRADE_BY_ID: Record<string, TdTrade> = Object.fromEntries(TD_TRADES.map((t) => [t.id, t]));

export interface TdRank { id: string; title: string; pay: number; standing: number; smarts?: number }
export type TdTrack = 'city' | 'law' | 'church' | 'navy' | 'army';
export const TD_TRACKS: Record<TdTrack, TdRank[]> = {
  city: [
    { id: 'freeman', title: 'Freeman of the City', pay: 0, standing: 0 },
    { id: 'liveryman', title: 'Liveryman of your company', pay: 5, standing: 25 },
    { id: 'warden', title: 'Warden of your company', pay: 20, standing: 45, smarts: 48 },
    { id: 'alderman', title: 'Alderman', pay: 100, standing: 65, smarts: 52 },
    { id: 'mayor', title: 'Lord Mayor of London', pay: 1000, standing: 85, smarts: 55 },
  ],
  law: [
    { id: 'student', title: 'Student at the Inns of Court', pay: 0, standing: 0 },
    { id: 'barrister', title: 'Barrister', pay: 60, standing: 20, smarts: 55 },
    { id: 'serjeant', title: 'Serjeant-at-law', pay: 300, standing: 45, smarts: 58 },
    { id: 'judge', title: 'Judge of the King’s Bench', pay: 1000, standing: 65, smarts: 60 },
    { id: 'chancellor', title: 'Lord Chancellor', pay: 4000, standing: 85, smarts: 62 },
  ],
  church: [
    { id: 'curate', title: 'Curate', pay: 8, standing: 0 },
    { id: 'vicar', title: 'Vicar', pay: 30, standing: 20, smarts: 50 },
    { id: 'archdeacon', title: 'Archdeacon', pay: 100, standing: 45, smarts: 54 },
    { id: 'bishop', title: 'Bishop', pay: 800, standing: 70, smarts: 57 },
    { id: 'archbishop', title: 'Archbishop of Canterbury', pay: 3000, standing: 88, smarts: 60 },
  ],
  navy: [
    { id: 'ordinary', title: 'Ordinary seaman', pay: 4, standing: 0 },
    { id: 'able', title: 'Able seaman', pay: 6, standing: 10 },
    { id: 'boatswain', title: 'Boatswain', pay: 12, standing: 25 },
    { id: 'lieutenant', title: 'Lieutenant', pay: 60, standing: 35, smarts: 45 },
    { id: 'captain', title: 'Captain', pay: 150, standing: 55, smarts: 50 },
    { id: 'admiral', title: 'Admiral', pay: 800, standing: 80, smarts: 55 },
  ],
  army: [
    { id: 'soldier', title: 'Soldier', pay: 6, standing: 0 },
    { id: 'corporal', title: 'Corporal', pay: 8, standing: 10 },
    { id: 'sergeant', title: 'Sergeant', pay: 12, standing: 25 },
    { id: 'captain', title: 'Captain', pay: 120, standing: 40, smarts: 45 },
    { id: 'colonel', title: 'Colonel', pay: 400, standing: 60, smarts: 50 },
    { id: 'general', title: 'General', pay: 2000, standing: 85, smarts: 55 },
  ],
};

/** Prices against 1530: the great inflation of the sixteenth century, then a long plateau. */
export function priceLevel(y: number): number {
  if (y < 1545) return 1;
  if (y < 1560) return 1.6;
  if (y < 1590) return 2;
  if (y < 1620) return 2.6;
  if (y < 1650) return 3.2;
  return 3.5;
}
export const KEEP_ADULT = 3;
export const GRAMMAR = 4;
export const INDENTURE = 2;
export const INNS = 40;
export const PASSAGE = 6;
export const ELECTIONS = [1559, 1563, 1571, 1572, 1584, 1586, 1588, 1593, 1597, 1601, 1604, 1614, 1621, 1624, 1625, 1626, 1628, 1640, 1659, 1661, 1679, 1681, 1685, 1689, 1690, 1695, 1698, 1701, 1702, 1705, 1708, 1710, 1713, 1715];
/** The playhouses: open from 1576, shut by Parliament from 1642 to 1660, and shut in plague years. */
export function playhousesOpen(y: number): string | undefined {
  if (y < 1576) return 'There are no playhouses yet.';
  if (y >= 1642 && y < 1660) return 'Parliament has shut the playhouses.';
  if ([1592, 1593, 1603, 1625, 1636, 1665, 1666].includes(y)) return 'The playhouses are shut for the plague.';
  return undefined;
}
