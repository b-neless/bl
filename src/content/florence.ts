// Florence from 1490: the city of Lorenzo the Magnificent, of the wool and silk
// guilds and the great banks, of painters' and sculptors' workshops — and of a
// friar at San Marco preaching that the sword of God is coming. Ahead: the French
// invasion and the fall of the Medici, Savonarola and the Bonfire of the Vanities,
// the republic of Soderini and Machiavelli, the David, the return of the Medici,
// two Medici popes, the siege of 1529-30, the dukes and grand dukes, Galileo, the
// Lorraine reformers, Napoleon, and Italy. Money: lire of twenty soldi. A wool
// carder earned about a hundred and ten lire a year in 1490.

export const LIR = (n: number): number => Math.round(n * 100);
export const FL_START = 1490;
export const FL_C = 'florence1490';
export const CITY = 'Florence';
export const FARM = 'a farm in the Mugello';
export const EXILE = 'in exile';

export type FlClass = 'peasant' | 'ciompi' | 'artisan' | 'merchant' | 'patrician';
export const FL_CLASS_NAME: Record<FlClass, string> = {
  peasant: 'A sharecropper’s family — a farm in the Mugello worked for half the harvest, and the landlord’s steward counting every egg',
  ciompi: 'A wool-worker’s family — carders and combers in the parish of San Frediano, paid by the piece, with no guild to speak for them',
  artisan: 'A craftsman’s family — a shop near Santa Croce, a place in a guild, and a vote in its elections',
  merchant: 'A merchant family — a wool business in the Arte della Lana, a shop on the Via Maggio, and a correspondent in Bruges',
  patrician: 'An old family — a palazzo, a family chapel, a seat in the councils, and farms in the contado',
};
export type FlFaith = 'catholic' | 'jewish';
export const FL_FAITH_NAME: Record<FlFaith, string> = { catholic: 'Catholic', jewish: 'Jewish' };
export type FlFaction = 'palleschi' | 'piagnoni' | 'arrabbiati';
export const FACTION_NAME: Record<FlFaction, string> = { palleschi: 'the palleschi, the Medici party', piagnoni: 'the piagnoni, Savonarola’s “weepers”', arrabbiati: 'the arrabbiati, the “angry ones”' };

export const RULERS: { name: string; from: number }[] = [
  { name: 'Lorenzo the Magnificent', from: 1469 }, { name: 'Piero de’ Medici', from: 1492 }, { name: 'the Republic and Savonarola', from: 1494 }, { name: 'the Republic', from: 1498 },
  { name: 'Gonfaloniere Soderini', from: 1502 }, { name: 'the Medici', from: 1512 }, { name: 'the Republic', from: 1527 }, { name: 'Duke Alessandro', from: 1532 },
  { name: 'Duke Cosimo I', from: 1537 }, { name: 'Grand Duke Francesco I', from: 1574 }, { name: 'Grand Duke Ferdinando I', from: 1587 }, { name: 'Grand Duke Cosimo II', from: 1609 },
  { name: 'Grand Duke Ferdinando II', from: 1621 }, { name: 'Grand Duke Cosimo III', from: 1670 }, { name: 'Grand Duke Gian Gastone', from: 1723 }, { name: 'Grand Duke Francis of Lorraine', from: 1737 },
  { name: 'Grand Duke Peter Leopold', from: 1765 }, { name: 'Grand Duke Ferdinand III', from: 1790 }, { name: 'the French', from: 1799 }, { name: 'the King of Etruria', from: 1801 },
  { name: 'the Emperor Napoleon', from: 1808 }, { name: 'Grand Duke Ferdinand III', from: 1814 }, { name: 'Grand Duke Leopold II', from: 1824 }, { name: 'King Victor Emmanuel II', from: 1860 },
];
export function rulerOf(y: number): string { let n = RULERS[0]!.name; for (const p of RULERS) if (y >= p.from) n = p.name; return n; }

export type FlFx = 'war' | 'medici_out' | 'friar' | 'medici_back' | 'medici_out2' | 'siege' | 'medici_back2' | 'duchy' | 'cosimo' | 'knights' | 'ghetto' | 'livorno' | 'plague' | 'nodeath' | 'conscription' | 'italy';
export interface FlChronicle { id: string; y: number; text: string; tone: 'good' | 'bad' | 'neutral'; fx?: FlFx }
export const FL_CHRONICLE: FlChronicle[] = [
  { id: 'lorenzo', y: 1490, tone: 'neutral', text: 'Lorenzo de’ Medici — the Magnificent — rules the city without holding any office, from his palazzo on the Via Larga. A Dominican friar from Ferrara, Girolamo Savonarola, has come back to preach at San Marco: repent, for the sword of God is coming.' },
  { id: 'lorenzodies', y: 1492, tone: 'bad', text: 'Lorenzo the Magnificent is dead, at forty-three; they say lightning struck the dome of the Duomo three nights before. His son Piero is head of the family. In Rome, the new Pope is a Borgia.' },
  { id: 'colombo', y: 1493, tone: 'neutral', text: 'News from Spain: a Genoese captain named Colombo has crossed the Ocean Sea to the west and found islands he says are the Indies. A Florentine named Amerigo Vespucci, who works for the Medici in Seville, is very interested.' },
  { id: 'french', y: 1494, tone: 'neutral', fx: 'medici_out', text: 'King Charles VIII of France has marched into Italy with the greatest army anyone has seen. Piero de’ Medici handed him the fortresses without a fight, and the city rose and drove the Medici out. The French king rode in with his lance on his hip, like a conqueror. Pisa has thrown off Florentine rule. The new republic has a Great Council of three thousand citizens.' },
  { id: 'pisawar', y: 1495, tone: 'neutral', fx: 'war', text: 'War to win back Pisa. Savonarola preaches that Florence is the new Jerusalem, and that God will give it back.' },
  { id: 'savonarola', y: 1496, tone: 'neutral', text: 'Savonarola rules the city’s conscience: no gambling, no carnival songs, no fine clothes. Bands of boys go from house to house collecting “vanities” for the fire.' },
  { id: 'bonfire', y: 1497, tone: 'neutral', text: 'In the Piazza della Signoria, a pyramid of mirrors, wigs, cards, perfumes, lutes, nude paintings and the books of Boccaccio has been burned: the Bonfire of the Vanities. The Pope has excommunicated Savonarola.' },
  { id: 'friar', y: 1498, tone: 'bad', fx: 'friar', text: 'The ordeal by fire was called off in the rain, and the crowd turned on the friar. Savonarola and two of his brothers have been hanged and burned in the Piazza della Signoria, where the bonfire was. A young man named Niccolò Machiavelli has been elected Second Chancellor.' },
  { id: 'soderini', y: 1502, tone: 'neutral', text: 'Piero Soderini has been made Gonfaloniere for life, like the Doge of Venice.' },
  { id: 'david', y: 1504, tone: 'good', text: 'Michelangelo’s David — the Giant — has been dragged from the cathedral works to the Piazza della Signoria on greased beams: four days, forty men. Leonardo and Michelangelo are to paint battles on facing walls of the Great Council’s hall.' },
  { id: 'militia', y: 1506, tone: 'good', text: 'Machiavelli’s militia — Florentine men, not hired mercenaries — has paraded in the Piazza: four hundred of them, in white jackets and red-and-white hose.' },
  { id: 'pisa', y: 1509, tone: 'good', text: 'Pisa has surrendered at last, starved out after fifteen years of war.' },
  { id: 'prato', y: 1512, tone: 'bad', fx: 'medici_back', text: 'A Spanish army has sacked Prato, and the militia ran. Soderini has fled, and the Medici are back. Machiavelli has lost his post.' },
  { id: 'leo', y: 1513, tone: 'good', text: 'Cardinal Giovanni de’ Medici is Pope Leo X — a Florentine pope! Bonfires and bells for three days. In celebration, the prisoners have been freed — among them Machiavelli, who was given six drops of the rope after a plot. He has gone to his farm at Sant’Andrea in Percussina to write.' },
  { id: 'luther', y: 1517, tone: 'neutral', text: 'From Germany: a monk named Luther has attacked the Pope’s sale of indulgences — the same indulgences paying for the new St Peter’s.' },
  { id: 'plague1522', y: 1522, tone: 'bad', fx: 'plague', text: 'Plague in the city. Those who can have gone to their villas.' },
  { id: 'clement', y: 1523, tone: 'neutral', text: 'Another Medici pope: Cardinal Giulio, as Clement VII.' },
  { id: 'sack', y: 1527, tone: 'bad', fx: 'medici_out2', text: 'The Emperor’s mercenaries have sacked Rome, and the Pope is a prisoner. Florence has risen and driven out the Medici again. Plague has come back, worse than before.' },
  { id: 'siege', y: 1529, tone: 'bad', fx: 'siege', text: 'The Emperor and the Pope have made peace, and their armies are coming to put the Medici back. Michelangelo is building bastions of earth and brick at San Miniato. The siege has begun.' },
  { id: 'surrender', y: 1530, tone: 'bad', fx: 'medici_back2', text: 'August: Francesco Ferrucci’s relief army has been destroyed at Gavinana, and Florence has surrendered after ten months of siege. The republic is dead. Its leaders are being executed or exiled.' },
  { id: 'duke', y: 1532, tone: 'neutral', fx: 'duchy', text: 'Alessandro de’ Medici is Duke of Florence. The Signoria is abolished; the great bell of the Palazzo Vecchio, which called the people to the piazza, has been taken down.' },
  { id: 'cosimo', y: 1537, tone: 'neutral', fx: 'cosimo', text: 'Duke Alessandro has been murdered by his cousin Lorenzino. Cosimo de’ Medici, seventeen, has been made duke — and at Montemurlo his troops have destroyed the exiles’ army. Filippo Strozzi has died in prison.' },
  { id: 'vasari', y: 1550, tone: 'good', text: 'Giorgio Vasari has published his Lives of the most excellent painters, sculptors and architects, from Cimabue to Michelangelo.' },
  { id: 'siena', y: 1555, tone: 'neutral', text: 'Siena has surrendered after a year-long siege. It belongs to Duke Cosimo now.' },
  { id: 'uffizi', y: 1560, tone: 'neutral', text: 'The Duke has begun the Uffizi, offices for all his magistrates, by Vasari — with a corridor over the Ponte Vecchio to the Pitti palace, so the Duke need never walk in the street.' },
  { id: 'stephen', y: 1562, tone: 'neutral', fx: 'knights', text: 'The Duke has founded the Order of the Knights of St Stephen, to fight the Barbary corsairs at sea.' },
  { id: 'michelangelo', y: 1564, tone: 'neutral', text: 'Michelangelo has died in Rome, at eighty-eight. His body was smuggled home in a bale of goods and buried in Santa Croce. In Pisa, a boy named Galileo Galilei has been born.' },
  { id: 'grandduke', y: 1569, tone: 'neutral', text: 'The Pope has crowned Cosimo Grand Duke of Tuscany.' },
  { id: 'ghetto', y: 1571, tone: 'bad', fx: 'ghetto', text: 'The Jews of Tuscany have been ordered into a ghetto by the Old Market, behind gates locked at night. In the east, a Christian fleet has destroyed the Turkish fleet at Lepanto, with the galleys of St Stephen in the line.' },
  { id: 'livorno', y: 1593, tone: 'good', fx: 'livorno', text: 'The Grand Duke has made Livorno a free port: merchants of any nation and any faith — Jews too, without a ghetto or a badge — may settle there and trade. And on the Ponte Vecchio, the butchers have been thrown out to make room for the goldsmiths.' },
  { id: 'opera', y: 1600, tone: 'good', text: 'At the Pitti palace, for the wedding of Maria de’ Medici to the King of France, they performed a new kind of entertainment: a drama sung from beginning to end. People are calling it opera.' },
  { id: 'galileo', y: 1610, tone: 'good', text: 'Galileo has turned a spyglass on the sky and found four moons around Jupiter, which he has named the Medicean Stars. The Grand Duke has made him his court philosopher.' },
  { id: 'plague1630', y: 1630, tone: 'bad', fx: 'plague', text: 'Plague. The health magistrates have shut the whole city in quarantine, with bread and wine carried door to door. The lazaretto is full, and carts go round every night.' },
  { id: 'galileotrial', y: 1633, tone: 'bad', text: 'Galileo has been tried in Rome for teaching that the Earth moves, made to recant on his knees, and confined for life to his villa at Arcetri.' },
  { id: 'galileodies', y: 1642, tone: 'neutral', text: 'Galileo has died at Arcetri, blind.' },
  { id: 'cimento', y: 1657, tone: 'good', text: 'The Accademia del Cimento — “test and test again” — is making experiments in the Pitti palace: thermometers, barometers, the speed of sound.' },
  { id: 'lorraine', y: 1737, tone: 'neutral', text: 'Gian Gastone, the last Medici Grand Duke, has died. The great powers have given Tuscany to Francis of Lorraine, who will rule it from Vienna.' },
  { id: 'annamaria', y: 1743, tone: 'good', text: 'Anna Maria Luisa, the last of the Medici, has died — leaving every painting, statue and jewel of the family to the State, on condition that none of it ever leaves Florence.' },
  { id: 'leopold', y: 1765, tone: 'good', text: 'Grand Duke Peter Leopold has come to rule Tuscany in person: free trade in grain, new roads, hospitals, and inoculation against smallpox.' },
  { id: 'nodeath', y: 1786, tone: 'good', fx: 'nodeath', text: 'Grand Duke Leopold has abolished torture and the death penalty — the first state in the world to do so. The instruments of torture have been burned in the courtyard of the Bargello.' },
  { id: 'vivamaria', y: 1799, tone: 'neutral', text: 'The French have occupied Florence. In the countryside, peasants rising under the banner “Viva Maria” have driven them out — for now.' },
  { id: 'etruria', y: 1801, tone: 'neutral', text: 'Napoleon has made Tuscany into the Kingdom of Etruria, for a Spanish Bourbon prince.' },
  { id: 'empire', y: 1808, tone: 'bad', fx: 'conscription', text: 'Tuscany has been annexed to the French Empire. Its young men are being conscripted for Napoleon’s armies.' },
  { id: 'moscow', y: 1812, tone: 'bad', fx: 'war', text: 'The Grand Army has gone into Russia, with Tuscan regiments in it.' },
  { id: 'restore', y: 1814, tone: 'neutral', text: 'Napoleon has fallen. Grand Duke Ferdinand has come home.' },
  { id: 'cholera', y: 1835, tone: 'bad', fx: 'plague', text: 'Cholera, the new disease from India, has reached Tuscany.' },
  { id: 'quarantotto', y: 1848, tone: 'neutral', fx: 'war', text: 'Revolution everywhere. The Grand Duke has granted a constitution, and students and professors of Pisa and Siena have marched north to fight the Austrians.' },
  { id: 'restore2', y: 1849, tone: 'bad', text: 'The Austrians have put the Grand Duke back. The constitution is suspended.' },
  { id: 'aprile', y: 1859, tone: 'good', fx: 'war', text: 'April 27th: the Florentines gathered in the Piazza Barbano with tricolour flags, and the Grand Duke left — politely, his carriage saluted as it went. Tuscany is at war with Austria, with Piedmont and France.' },
  { id: 'plebiscite', y: 1860, tone: 'good', text: 'Tuscany has voted to join the Kingdom of Victor Emmanuel.' },
  { id: 'italy', y: 1861, tone: 'good', fx: 'italy', text: 'Victor Emmanuel II is King of Italy. The Jews are citizens like everyone else. The new Italian lira is divided into a hundred centesimi.' },
  { id: 'capital', y: 1865, tone: 'neutral', text: 'Florence is the capital of Italy. The old walls are coming down for boulevards, and there are ministries in the Pitti and the Uffizi.' },
  { id: 'custoza', y: 1866, tone: 'bad', fx: 'war', text: 'War with Austria, for Venice. The army has been beaten at Custoza — but Venice is Italian all the same.' },
  { id: 'rome', y: 1871, tone: 'neutral', text: 'Rome has been taken, and is the capital now. The ministries are packing up.' },
];

export interface FlWar { id: string; from: number; to: number; name: string; where: string; card: string; won: boolean; side: 'land' | 'sea'; deadly?: number }
export const FL_WARS: FlWar[] = [
  { id: 'pisa', from: 1495, to: 1509, name: 'The war for Pisa', where: 'Pisa', card: 'pisa', won: true, side: 'land' },
  { id: 'prato', from: 1512, to: 1512, name: 'The Holy League’s war', where: 'Prato', card: 'prato', won: false, side: 'land', deadly: 2 },
  { id: 'siege', from: 1529, to: 1530, name: 'The siege of Florence', where: 'the walls of Florence', card: 'siege', won: false, side: 'land', deadly: 2 },
  { id: 'montemurlo', from: 1537, to: 1537, name: 'The exiles’ war', where: 'Montemurlo', card: 'montemurlo', won: true, side: 'land' },
  { id: 'marciano', from: 1554, to: 1555, name: 'The war of Siena', where: 'Marciano', card: 'marciano', won: true, side: 'land', deadly: 1.5 },
  { id: 'lepanto', from: 1571, to: 1571, name: 'The Holy League against the Turks', where: 'Lepanto', card: 'lepanto', won: true, side: 'sea', deadly: 1.5 },
  { id: 'bona', from: 1607, to: 1607, name: 'The raid on Bona', where: 'Bona, in Barbary', card: 'bona', won: true, side: 'sea' },
  { id: 'corsairs', from: 1563, to: 1720, name: 'The war against the corsairs', where: 'the Barbary coast', card: 'corsairs', won: true, side: 'sea' },
  { id: 'russia', from: 1812, to: 1812, name: 'Napoleon’s war with Russia', where: 'the road to Moscow', card: 'russia', won: false, side: 'land', deadly: 3 },
  { id: 'curtatone', from: 1848, to: 1848, name: 'The first war of independence', where: 'Curtatone', card: 'curtatone', won: false, side: 'land', deadly: 1.5 },
  { id: 'solferino', from: 1859, to: 1859, name: 'The second war of independence', where: 'Solferino', card: 'solferino', won: true, side: 'land', deadly: 1.5 },
  { id: 'custoza', from: 1866, to: 1866, name: 'The third war of independence', where: 'Custoza', card: 'custoza', won: false, side: 'land' },
];
export function flWarIn(y: number, side: 'land' | 'sea'): FlWar | undefined { return FL_WARS.find((w) => y >= w.from && y <= w.to && w.side === side); }

export interface FlTrade { id: string; name: string; desc: string; pay: number; who: 'men' | 'women' | 'any'; min?: number; from?: number; learned?: boolean; guild?: boolean; jewish?: boolean; port?: boolean; farm?: boolean; cls?: FlClass[]; kind?: 'bottega' | 'banco' }
/** Yearly earnings in lire at the prices of 1490 (for servants, counting their keep). */
export const FL_TRADES: FlTrade[] = [
  { id: 'mezzadro', name: 'Sharecropper', pay: 90, who: 'any', farm: true, desc: 'Wheat, wine and olives on the landlord’s farm, for half of everything — and a capon at Christmas for the landlord.' },
  { id: 'carder', name: 'Wool carder', pay: 110, who: 'men', desc: 'Carding and combing wool for the Arte della Lana, paid by the piece, with no guild of your own.' },
  { id: 'spinner', name: 'Spinner', pay: 60, who: 'women', desc: 'Wool from the merchant’s agent, spun at home and taken back by weight.' },
  { id: 'silk', name: 'Silk winder', pay: 85, who: 'women', desc: 'Reeling and winding silk for the weavers of Por Santa Maria.' },
  { id: 'weaver', name: 'Silk weaver', pay: 130, who: 'any', guild: true, desc: 'Velvets and brocades of gold, for half the courts of Europe.' },
  { id: 'shoemaker', name: 'Shoemaker', pay: 170, who: 'men', guild: true, desc: 'A shop, a bench, and a guild that sets the prices.' },
  { id: 'baker', name: 'Baker', pay: 160, who: 'men', guild: true, desc: 'Unsalted Tuscan bread, from an oven lit before dawn.' },
  { id: 'mason', name: 'Stonemason', pay: 180, who: 'men', guild: true, desc: 'Palazzi, churches, and the endless works of the Duomo.' },
  { id: 'servant', name: 'Servant', pay: 70, who: 'any', desc: 'Cook, maid, groom or porter in a palazzo.' },
  { id: 'balia', name: 'Wet nurse', pay: 90, who: 'women', desc: 'The babies of the rich are sent out to nurse for two years.' },
  { id: 'innkeeper', name: 'Innkeeper', pay: 220, who: 'men', guild: true, desc: 'An inn by the Ponte Vecchio: wine, beds and travellers’ news.' },
  { id: 'rigattiere', name: 'Second-hand dealer', pay: 150, who: 'any', desc: 'Old clothes, furniture and pawned goods, bought and sold.' },
  { id: 'painter', name: 'Painter', pay: 160, who: 'men', min: 50, guild: true, kind: 'bottega', desc: 'A bottega: altarpieces, portraits, painted chests, banners — whatever pays.' },
  { id: 'sculptor', name: 'Sculptor', pay: 170, who: 'men', min: 50, guild: true, kind: 'bottega', desc: 'Marble from Carrara, bronze from the foundry, and the patience of a saint.' },
  { id: 'goldsmith', name: 'Goldsmith', pay: 220, who: 'men', min: 50, guild: true, kind: 'bottega', desc: 'Rings, chalices and medals — and the training of half the city’s artists.' },
  { id: 'apothecary', name: 'Apothecary', pay: 260, who: 'men', min: 50, guild: true, desc: 'Spices, medicines, wax, and the pigments the painters buy.' },
  { id: 'notary', name: 'Notary', pay: 300, who: 'men', min: 55, learned: true, guild: true, desc: 'Contracts, wills and dowries, in Latin, for a fee.' },
  { id: 'physician', name: 'Physician', pay: 800, who: 'men', min: 60, learned: true, guild: true, desc: 'Galen, Avicenna, the urine flask and the pulse.' },
  { id: 'lanaiolo', name: 'Wool merchant', pay: 900, who: 'men', min: 45, guild: true, cls: ['merchant', 'patrician'], kind: 'banco', desc: 'English wool bought and put out to carders, spinners and weavers, and the cloth sold across Europe.' },
  { id: 'banker', name: 'Banker', pay: 1500, who: 'men', min: 55, guild: true, cls: ['merchant', 'patrician'], kind: 'banco', desc: 'Letters of exchange from Bruges to Constantinople, and loans to princes who may not pay.' },
  { id: 'pawnbroker', name: 'Licensed pawnbroker', pay: 800, who: 'men', min: 45, jewish: true, kind: 'banco', desc: 'A licence from the city to lend at interest — which Christians may not.' },
  { id: 'livornese', name: 'Merchant of the free port', pay: 600, who: 'men', min: 45, port: true, kind: 'banco', desc: 'Livorno: no customs, no ghetto, and ships from London, Smyrna and Amsterdam.' },
];
export const FL_TRADE_BY_ID: Record<string, FlTrade> = Object.fromEntries(FL_TRADES.map((t) => [t.id, t]));

export interface FlRank { id: string; title: string; duchy?: string; pay: number; standing: number; smarts?: number }
export type FlTrack = 'army' | 'office' | 'chancery' | 'church' | 'convent' | 'knights';
export const FL_TRACKS: Record<FlTrack, FlRank[]> = {
  army: [
    { id: 'militia', title: 'Foot soldier', pay: 60, standing: 0 },
    { id: 'crossbow', title: 'Crossbowman', pay: 120, standing: 10 },
    { id: 'corporal', title: 'Corporal', pay: 180, standing: 25 },
    { id: 'captain', title: 'Captain', pay: 700, standing: 40, smarts: 45 },
    { id: 'condottiere', title: 'Condottiere', duchy: 'General of the Grand Duke', pay: 3000, standing: 70, smarts: 52 },
  ],
  office: [
    { id: 'council', title: 'Member of the Great Council', duchy: 'Member of the Council of Two Hundred', pay: 40, standing: 0 },
    { id: 'prior', title: 'Prior of the Signoria', duchy: 'Senator of the Forty-Eight', pay: 250, standing: 35, smarts: 48 },
    { id: 'ten', title: 'One of the Ten of War', duchy: 'Auditor of the Duke', pay: 600, standing: 50, smarts: 52 },
    { id: 'gonfaloniere', title: 'Gonfaloniere of Justice', duchy: 'First Secretary of the Duke', pay: 1500, standing: 70, smarts: 56 },
  ],
  chancery: [
    { id: 'notary', title: 'Notary of the chancery', pay: 180, standing: 0 },
    { id: 'coadjutor', title: 'Coadjutor of the chancery', pay: 300, standing: 20, smarts: 52 },
    { id: 'second', title: 'Second Chancellor', pay: 700, standing: 40, smarts: 58 },
    { id: 'first', title: 'First Chancellor', pay: 1200, standing: 60, smarts: 62 },
  ],
  church: [
    { id: 'priest', title: 'Priest', pay: 150, standing: 0 },
    { id: 'canon', title: 'Canon of the Duomo', pay: 600, standing: 35, smarts: 50 },
    { id: 'bishop', title: 'Bishop', pay: 3000, standing: 60, smarts: 55 },
    { id: 'cardinal', title: 'Cardinal', pay: 15000, standing: 85, smarts: 58 },
  ],
  convent: [
    { id: 'novice', title: 'Novice', pay: 0, standing: 0 },
    { id: 'nun', title: 'Nun', pay: 0, standing: 5 },
    { id: 'abbess', title: 'Abbess', pay: 300, standing: 45, smarts: 50 },
  ],
  knights: [
    { id: 'knight', title: 'Knight of St Stephen', pay: 300, standing: 0 },
    { id: 'galley', title: 'Captain of a galley', pay: 900, standing: 45, smarts: 48 },
    { id: 'admiral', title: 'Admiral of the Order', pay: 3000, standing: 70, smarts: 54 },
  ],
};

/** Prices against 1490: the price revolution of the sixteenth century, then slow rises. */
export function priceLevel(y: number): number {
  if (y < 1520) return 1;
  if (y < 1560) return 1.4;
  if (y < 1600) return 2;
  if (y < 1650) return 2.4;
  if (y < 1750) return 2.6;
  if (y < 1800) return 3;
  if (y < 1861) return 3.5;
  return 4;
}
export const KEEP_ADULT = 45;
export const LATIN = 60;
/** Dowries in lire of 1490, by family. */
export const DOWRY: Record<FlClass, number> = { peasant: 40, ciompi: 50, artisan: 150, merchant: 700, patrician: 2500 };
export const SPIRITUAL_DOWRY = 150;
