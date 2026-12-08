// Boston from 1760: a town of fifteen thousand on a hilly peninsula, ropewalks and
// wharves and fifty meeting-house steeples, in the year a fire burned the waterfront
// from Cornhill to the Long Wharf. Ahead: the Stamp Act and the Liberty Tree, the
// Massacre, the Tea Party, Lexington and Bunker Hill, the evacuation, independence,
// the end of slavery in Massachusetts, Shays' Rebellion, the China trade, Old
// Ironsides, the mills of Lowell, and the Liberator. Money: pounds, shillings and
// pence, “lawful money” of Massachusetts (counted in farthings). A labourer earned
// about two shillings a day — twenty-odd pounds a year.

export const LM = (n: number): number => Math.round(n * 960);
export const BS_START = 1760;
export const BS_C = 'boston1760';
export const BOSTON = 'Boston';
export const FARM = 'a farm in Middlesex County';
export const NANTUCKET = 'Nantucket';
export const HALIFAX = 'Halifax, Nova Scotia';
export const LOWELL = 'Lowell';

export type BsClass = 'sailor' | 'artisan' | 'merchant' | 'farmer' | 'enslaved';
export const BS_CLASS_NAME: Record<BsClass, string> = {
  sailor: 'A sailor’s family — two rooms in the North End, by the shipyards and the ropewalks',
  artisan: 'An artisan’s family — a silversmith’s shop in the North End, and a pew at the Second Church',
  merchant: 'A merchant family — a warehouse on the Long Wharf, ships in the West Indies trade, and a house on Beacon Street',
  farmer: 'A farming family — sixty acres in Middlesex County, a day’s cart-ride from Boston, and a musket over the hearth',
  enslaved: 'A Black family, held in slavery in a merchant’s house — and Boston’s courts are beginning to listen',
};
export type BsFaith = 'congregational' | 'anglican' | 'baptist';
export const BS_FAITH_NAME: Record<BsFaith, string> = { congregational: 'Congregationalist', anglican: 'Church of England', baptist: 'Baptist' };

export const RULERS: { name: string; from: number }[] = [
  { name: 'King George III', from: 1760 }, { name: 'the Continental Congress', from: 1776 }, { name: 'President Washington', from: 1789 }, { name: 'President Adams', from: 1797 },
  { name: 'President Jefferson', from: 1801 }, { name: 'President Madison', from: 1809 }, { name: 'President Monroe', from: 1817 }, { name: 'President John Quincy Adams', from: 1825 },
  { name: 'President Jackson', from: 1829 }, { name: 'President Van Buren', from: 1837 }, { name: 'President Tyler', from: 1841 }, { name: 'President Polk', from: 1845 },
];
export function rulerOf(y: number): string { let n = RULERS[0]!.name; for (const p of RULERS) if (y >= p.from) n = p.name; return n; }
/** Slavery ends in Massachusetts with the Quock Walker case of 1783. */
export const slavery = (y: number): boolean => y < 1783;

export type BsFx = 'fire' | 'smallpox' | 'stamp' | 'troops' | 'port' | 'evacuation' | 'constitution' | 'abolition' | 'shays' | 'embargo' | 'cold' | 'city' | 'lowell' | 'disestablish' | 'panic';
export interface BsChronicle { id: string; y: number; text: string; tone: 'good' | 'bad' | 'neutral'; fx?: BsFx }
export const BS_CHRONICLE: BsChronicle[] = [
  { id: 'fire', y: 1760, tone: 'bad', fx: 'fire', text: 'March 20th: a fire that started at the Brazen Head in Cornhill has burned the waterfront to Oliver’s Dock — three hundred and fifty houses, shops and warehouses.' },
  { id: 'king', y: 1760, tone: 'neutral', text: 'The old King is dead. George III, twenty-two, is king — and Canada is taken from the French.' },
  { id: 'writs', y: 1761, tone: 'neutral', text: 'In the Town House, James Otis has argued for five hours against the customs men’s writs of assistance. Young John Adams, listening, says the child Independence was born that day.' },
  { id: 'paris', y: 1763, tone: 'good', text: 'Peace: the French are gone from North America. The bells ring all day — and London is wondering who will pay for the war.' },
  { id: 'sugar', y: 1764, tone: 'neutral', text: 'The Sugar Act: duties on molasses, and the customs men told to collect them. The distillers say it will ruin the rum trade.' },
  { id: 'smallpox', y: 1764, tone: 'bad', fx: 'smallpox', text: 'Smallpox in the town. The selectmen have opened inoculation hospitals: a scratch of matter from a sick man, a mild case — usually — and a lifetime’s protection.' },
  { id: 'stamp', y: 1765, tone: 'bad', fx: 'stamp', text: 'The Stamp Act. In August a crowd hanged the stamp distributor in effigy from the great elm at Hanover Square — the Liberty Tree — and later tore Lieutenant Governor Hutchinson’s house apart, down to the slates.' },
  { id: 'repeal', y: 1766, tone: 'good', text: 'The Stamp Act is repealed. Lanterns on the Liberty Tree, fireworks on the Common, and John Hancock’s pipe of Madeira for the crowd.' },
  { id: 'townshend', y: 1767, tone: 'neutral', text: 'The Townshend duties: on glass, lead, paint, paper and tea. The merchants are talking of refusing to import anything from Britain at all.' },
  { id: 'troops', y: 1768, tone: 'bad', fx: 'troops', text: 'October: two regiments of redcoats have landed at the Long Wharf and marched up King Street with fixed bayonets. They are camped on the Common.' },
  { id: 'massacre', y: 1770, tone: 'bad', text: 'March 5th: soldiers fired into a crowd on King Street. Five are dead, Crispus Attucks first among them. Paul Revere’s engraving of it is in every house. John Adams will defend the soldiers in court.' },
  { id: 'committee', y: 1772, tone: 'neutral', text: 'Samuel Adams has set up a Committee of Correspondence, to write to every town in the province about the rights of the colonists.' },
  { id: 'wheatley', y: 1773, tone: 'good', text: 'Phillis Wheatley, a young enslaved woman of Boston, has had her poems published in London — the first book by an African American.' },
  { id: 'teaparty', y: 1773, tone: 'neutral', text: 'December 16th: men daubed as Mohawks boarded three ships at Griffin’s Wharf and threw three hundred and forty-two chests of the East India Company’s tea into the harbour.' },
  { id: 'port', y: 1774, tone: 'bad', fx: 'port', text: 'The Port Act: from June 1st the harbour is closed until the tea is paid for. General Gage is governor, with soldiers. Other colonies are sending sheep, rice and flour overland.' },
  { id: 'lexington', y: 1775, tone: 'neutral', text: 'April 19th: the regulars marched on Concord for the powder there. At Lexington Green, shots. At Concord’s North Bridge, the farmers fired back — and chased the redcoats all the way to Charlestown.' },
  { id: 'bunker', y: 1775, tone: 'bad', text: 'June 17th: the redcoats took the hill above Charlestown at the third assault, and burned the town. A thousand of them killed or wounded. General Washington has arrived at Cambridge.' },
  { id: 'evacuation', y: 1776, tone: 'good', fx: 'evacuation', text: 'March 17th: Knox has dragged the guns of Ticonderoga over the mountains, and in one night they were up on Dorchester Heights. The British fleet has sailed away for Halifax — with a thousand loyalists aboard.' },
  { id: 'declaration', y: 1776, tone: 'good', text: 'July 18th: the Declaration of Independence was read from the balcony of the State House, and the lion and unicorn pulled down and burned in King Street — State Street, now.' },
  { id: 'saratoga', y: 1777, tone: 'good', text: 'Burgoyne’s whole army has surrendered at Saratoga.' },
  { id: 'france', y: 1778, tone: 'good', text: 'France is our ally. A French fleet is in Boston harbour.' },
  { id: 'penobscot', y: 1779, tone: 'bad', text: 'The Penobscot Expedition — forty Massachusetts ships against a half-built British fort in Maine — has ended with every ship burned or captured.' },
  { id: 'constitution', y: 1780, tone: 'good', fx: 'constitution', text: 'The new constitution of the Commonwealth of Massachusetts, written by John Adams: “All men are born free and equal.” John Hancock is the first Governor.' },
  { id: 'mumbett', y: 1781, tone: 'good', text: 'In Great Barrington, an enslaved woman called Mum Bett has sued for her freedom under the new constitution — and won. She calls herself Elizabeth Freeman now.' },
  { id: 'yorktown', y: 1781, tone: 'good', text: 'Cornwallis has surrendered at Yorktown.' },
  { id: 'abolition', y: 1783, tone: 'good', fx: 'abolition', text: 'Chief Justice Cushing, in the case of Quock Walker: slavery is “inconsistent with our own conduct and Constitution”. There is no more slavery in Massachusetts.' },
  { id: 'peace', y: 1783, tone: 'good', text: 'The Treaty of Paris: the King acknowledges the United States to be free and independent.' },
  { id: 'shays', y: 1786, tone: 'bad', fx: 'shays', text: 'In the west of the state, farmers ruined by debts and hard-money taxes have closed the courts with muskets to stop the foreclosures. Their captain is Daniel Shays.' },
  { id: 'springfield', y: 1787, tone: 'neutral', text: 'January: General Lincoln’s militia fired grapeshot into the Regulators at the Springfield arsenal. The rebellion is broken.' },
  { id: 'ratify', y: 1788, tone: 'good', text: 'By nineteen votes, the Massachusetts convention has ratified the new federal Constitution — with amendments to protect the people’s rights to follow.' },
  { id: 'washington', y: 1789, tone: 'good', text: 'President Washington has come to Boston: an arch over Washington Street and twenty thousand people.' },
  { id: 'columbia', y: 1790, tone: 'good', text: 'The ship Columbia has come home from Canton by way of the Pacific coast — the first American ship round the world. Sea-otter pelts for tea: the China trade has begun.' },
  { id: 'ironsides', y: 1797, tone: 'good', text: 'The frigate Constitution has been launched at Hartt’s shipyard in the North End, copper-fastened by Paul Revere.' },
  { id: 'statehouse', y: 1798, tone: 'neutral', text: 'The new State House is finished on Beacon Hill, with its dome, designed by Charles Bulfinch.' },
  { id: 'embargo', y: 1808, tone: 'bad', fx: 'embargo', text: 'The Embargo: no American ship may sail for a foreign port. The wharves are silent and the sailors idle, and the grass is growing on the Long Wharf.' },
  { id: 'war1812', y: 1812, tone: 'bad', text: 'War with Britain again. Federalist Boston hates it: the church bells did not ring, and the flags are at half-mast.' },
  { id: 'guerriere', y: 1812, tone: 'good', text: 'The Constitution has beaten HMS Guerriere to pieces off Nova Scotia. The British shot bounced off her oak sides: “Old Ironsides”.' },
  { id: 'chesapeake', y: 1813, tone: 'bad', text: 'Off Boston Light, in fifteen minutes, HMS Shannon took the Chesapeake. Captain Lawrence, dying: “Don’t give up the ship!”' },
  { id: 'waltham', y: 1814, tone: 'neutral', text: 'At Waltham, Francis Cabot Lowell’s Boston Manufacturing Company has put cotton spinning and power looms under one roof, by the river.' },
  { id: 'hartford', y: 1814, tone: 'neutral', text: 'New England’s delegates are meeting at Hartford, talking of their grievances against the war — and some of leaving the Union.' },
  { id: 'gale', y: 1815, tone: 'bad', text: 'The Great September Gale: ships driven ashore, steeples down, and the sea in the streets of Providence.' },
  { id: 'cold', y: 1816, tone: 'bad', fx: 'cold', text: 'The year without a summer: snow in June, frost in July and August. The corn has failed all over New England.' },
  { id: 'maine', y: 1820, tone: 'neutral', text: 'Maine has left Massachusetts, and is a state of its own.' },
  { id: 'city', y: 1822, tone: 'neutral', fx: 'city', text: 'The town of Boston is a city now, with a mayor. The town meeting at Faneuil Hall is no more.' },
  { id: 'lowell', y: 1823, tone: 'neutral', fx: 'lowell', text: 'On the Merrimack, at Pawtucket Falls, the Boston Associates have built a new mill town, named for Francis Lowell, and are hiring farmers’ daughters to run the looms.' },
  { id: 'lafayette', y: 1825, tone: 'good', text: 'Fifty years on, Lafayette has laid the cornerstone of a monument on Bunker Hill.' },
  { id: 'fourth', y: 1826, tone: 'neutral', text: 'On the fiftieth Fourth of July, John Adams and Thomas Jefferson have both died. “Thomas Jefferson still survives,” said Adams, at the end. He did not.' },
  { id: 'walker', y: 1829, tone: 'neutral', text: 'David Walker, a clothes dealer on Brattle Street, has published his Appeal to the Coloured Citizens of the World — and is sewing it into the coats of sailors bound south.' },
  { id: 'liberator', y: 1831, tone: 'neutral', text: 'January 1st: the first number of The Liberator, by William Lloyd Garrison. “I will not equivocate — I will not excuse — I will not retreat a single inch — and I will be heard.”' },
  { id: 'disestablish', y: 1833, tone: 'neutral', fx: 'disestablish', text: 'The last established church in the United States is disestablished: no one in Massachusetts will be taxed for the Congregational ministers any more.' },
  { id: 'ursuline', y: 1834, tone: 'bad', text: 'A Protestant mob has burned the Ursuline convent in Charlestown, while the nuns and their pupils fled through the garden.' },
  { id: 'garrison', y: 1835, tone: 'bad', text: 'A mob of “gentlemen of property and standing” dragged Garrison through the streets with a rope round him. The mayor saved him by locking him in the jail.' },
  { id: 'panic', y: 1837, tone: 'bad', fx: 'panic', text: 'The Panic: banks have stopped paying in specie, the mills are on short time, and the merchants are failing.' },
  { id: 'cunard', y: 1840, tone: 'good', text: 'The Cunard steamship Britannia has come into Boston from Liverpool in fourteen days.' },
];

export type BsSide = 'crown' | 'rev';
export interface BsWar { id: string; from: number; to: number; name: string; where: string; card: string; won: boolean; side: BsSide; navy?: boolean; deadly?: number }
export const BS_WARS: BsWar[] = [
  { id: 'bunker', from: 1775, to: 1775, name: 'The War of Independence', where: 'Bunker Hill', card: 'bunker', won: true, side: 'rev', deadly: 1.5 },
  { id: 'longisland', from: 1776, to: 1776, name: 'The War of Independence', where: 'Long Island', card: 'longisland', won: false, side: 'rev' },
  { id: 'saratoga', from: 1777, to: 1777, name: 'The War of Independence', where: 'Saratoga', card: 'saratoga', won: true, side: 'rev' },
  { id: 'rhodeisland', from: 1778, to: 1778, name: 'The War of Independence', where: 'Rhode Island', card: 'rhodeisland', won: true, side: 'rev' },
  { id: 'penobscot', from: 1779, to: 1779, name: 'The War of Independence', where: 'Penobscot Bay', card: 'penobscot', won: false, side: 'rev', navy: true, deadly: 1.5 },
  { id: 'yorktown', from: 1781, to: 1781, name: 'The War of Independence', where: 'Yorktown', card: 'yorktown', won: true, side: 'rev' },
  { id: 'springfield', from: 1787, to: 1787, name: 'Shays’ Rebellion', where: 'the Springfield arsenal', card: 'springfield', won: true, side: 'crown' },
  { id: 'queenston', from: 1812, to: 1812, name: 'The War of 1812', where: 'Queenston Heights', card: 'queenston', won: false, side: 'crown', deadly: 1.5 },
  { id: 'guerriere', from: 1812, to: 1812, name: 'The War of 1812', where: 'off Nova Scotia', card: 'guerriere', won: true, side: 'crown', navy: true },
  { id: 'chesapeake', from: 1813, to: 1813, name: 'The War of 1812', where: 'off Boston Light', card: 'chesapeake', won: false, side: 'crown', navy: true, deadly: 2 },
  { id: 'thames', from: 1813, to: 1813, name: 'The War of 1812', where: 'the Thames, in Upper Canada', card: 'thames', won: true, side: 'crown' },
  { id: 'lundy', from: 1814, to: 1814, name: 'The War of 1812', where: 'Lundy’s Lane', card: 'lundy', won: false, side: 'crown', deadly: 1.5 },
  { id: 'cyane', from: 1815, to: 1815, name: 'The War of 1812', where: 'off Madeira', card: 'cyane', won: true, side: 'crown', navy: true },
];
export function bsWarIn(y: number, navy: boolean): BsWar | undefined { return BS_WARS.find((w) => y >= w.from && y <= w.to && !!w.navy === navy); }

export interface BsTrade { id: string; name: string; desc: string; pay: number; who: 'men' | 'women' | 'any'; min?: number; from?: number; learned?: boolean; farm?: boolean; place?: string; cls?: BsClass[]; kind?: 'whaler' | 'loom' }
/** Yearly earnings in pounds, lawful money, at the prices of 1760. */
export const BS_TRADES: BsTrade[] = [
  { id: 'farmer', name: 'Farmer', pay: 28, who: 'any', farm: true, desc: 'Corn, rye, hay, apples for cider, a cow and some sheep — and the cart to Boston market.' },
  { id: 'labourer', name: 'Labourer', pay: 22, who: 'men', desc: 'Two shillings a day on the wharves, carting, digging and loading.' },
  { id: 'sailor', name: 'Sailor', pay: 24, who: 'men', desc: 'Before the mast to the West Indies with fish and lumber, and back with molasses.' },
  { id: 'whaler', name: 'Whaleman', pay: 26, who: 'men', place: NANTUCKET, kind: 'whaler', desc: 'A lay — a share of the oil — on a Nantucket whaler, for voyages of a year or more.' },
  { id: 'ropemaker', name: 'Ropemaker', pay: 28, who: 'men', desc: 'Walking backwards down a ropewalk a quarter of a mile long, spinning hemp.' },
  { id: 'cooper', name: 'Cooper', pay: 32, who: 'men', desc: 'Casks for fish, rum, molasses and whale oil.' },
  { id: 'housewright', name: 'Housewright', pay: 38, who: 'men', desc: 'Timber-framed houses with clapboards and a central chimney.' },
  { id: 'shipwright', name: 'Shipwright', pay: 40, who: 'men', desc: 'Oak frames and pine planking in the North End yards.' },
  { id: 'printer', name: 'Printer', pay: 45, who: 'men', min: 45, desc: 'Newspapers, almanacs, broadsides and sermons — and, lately, a great deal about liberty.' },
  { id: 'silversmith', name: 'Silversmith', pay: 50, who: 'men', min: 50, desc: 'Teapots, spoons and porringers — and a little engraving and dentistry on the side.' },
  { id: 'tailor', name: 'Tailor', pay: 30, who: 'men', desc: 'Coats, waistcoats and breeches, cut and sewn by hand.' },
  { id: 'shopkeeper', name: 'Shopkeeper', pay: 35, who: 'any', desc: 'Cloth, tea, sugar, pins and powder, on credit to half the street.' },
  { id: 'tavernkeeper', name: 'Tavern keeper', pay: 40, who: 'any', desc: 'A licence from the selectmen, a sign over the door, and the town’s politics at your tables.' },
  { id: 'seamstress', name: 'Seamstress', pay: 12, who: 'women', desc: 'Shirts and shifts, by the piece.' },
  { id: 'washerwoman', name: 'Washerwoman', pay: 10, who: 'women', desc: 'Other people’s linen, in tubs, with lye soap.' },
  { id: 'milliner', name: 'Milliner', pay: 20, who: 'women', min: 40, desc: 'Hats, caps, ribbons and the latest fashions from London.' },
  { id: 'midwife', name: 'Midwife', pay: 18, who: 'women', min: 40, desc: 'Called out at all hours, through the snow, to every birth in the ward.' },
  { id: 'servant', name: 'Servant', pay: 8, who: 'any', desc: 'Board, lodging and a few pounds a year in a merchant’s house.' },
  { id: 'dameschool', name: 'Schoolmistress', pay: 10, who: 'women', min: 40, desc: 'A dame school in your kitchen: the alphabet, the catechism and sewing.' },
  { id: 'millgirl', name: 'Mill girl', pay: 30, who: 'women', from: 1823, place: LOWELL, kind: 'loom', desc: 'Four looms in a Lowell mill, twelve hours a day, and a company boarding house.' },
  { id: 'merchant', name: 'Merchant', pay: 200, who: 'men', min: 45, cls: ['merchant'], desc: 'Ships, cargoes and credit: fish to Bilbao, rum to Africa, molasses from the islands.' },
  { id: 'physician', name: 'Physician', pay: 100, who: 'men', min: 55, learned: true, desc: 'Bleeding, purges, and the new inoculation.' },
  { id: 'schoolmaster', name: 'Schoolmaster', pay: 30, who: 'men', learned: true, desc: 'Latin and the rod at a town grammar school.' },
];
export const BS_TRADE_BY_ID: Record<string, BsTrade> = Object.fromEntries(BS_TRADES.map((t) => [t.id, t]));

export interface BsRank { id: string; title: string; pay: number; standing: number; smarts?: number }
export type BsTrack = 'town' | 'ministry' | 'law' | 'army' | 'navy';
export const BS_TRACKS: Record<BsTrack, BsRank[]> = {
  town: [
    { id: 'freeholder', title: 'Freeholder', pay: 0, standing: 0 },
    { id: 'selectman', title: 'Selectman', pay: 5, standing: 25, smarts: 45 },
    { id: 'representative', title: 'Representative to the General Court', pay: 20, standing: 45, smarts: 50 },
    { id: 'senator', title: 'State Senator', pay: 60, standing: 65, smarts: 54 },
    { id: 'governor', title: 'Governor of Massachusetts', pay: 1000, standing: 85, smarts: 58 },
  ],
  ministry: [
    { id: 'candidate', title: 'Candidate for the ministry', pay: 20, standing: 0 },
    { id: 'minister', title: 'Minister of a country parish', pay: 70, standing: 20, smarts: 50 },
    { id: 'boston', title: 'Minister of a Boston church', pay: 160, standing: 45, smarts: 55 },
    { id: 'president', title: 'President of Harvard College', pay: 400, standing: 75, smarts: 62 },
  ],
  law: [
    { id: 'clerk', title: 'Reading law in an attorney’s office', pay: 0, standing: 0 },
    { id: 'attorney', title: 'Attorney', pay: 80, standing: 20, smarts: 52 },
    { id: 'barrister', title: 'Barrister', pay: 200, standing: 40, smarts: 55 },
    { id: 'judge', title: 'Judge of the Supreme Judicial Court', pay: 500, standing: 65, smarts: 58 },
    { id: 'chief', title: 'Chief Justice of Massachusetts', pay: 1000, standing: 85, smarts: 60 },
  ],
  army: [
    { id: 'private', title: 'Private', pay: 15, standing: 0 },
    { id: 'corporal', title: 'Corporal', pay: 18, standing: 10 },
    { id: 'sergeant', title: 'Sergeant', pay: 22, standing: 25 },
    { id: 'captain', title: 'Captain', pay: 60, standing: 40, smarts: 45 },
    { id: 'colonel', title: 'Colonel', pay: 150, standing: 60, smarts: 50 },
    { id: 'general', title: 'General', pay: 500, standing: 82, smarts: 55 },
  ],
  navy: [
    { id: 'seaman', title: 'Ordinary seaman', pay: 18, standing: 0 },
    { id: 'able', title: 'Able seaman', pay: 22, standing: 10 },
    { id: 'boatswain', title: 'Boatswain', pay: 30, standing: 25 },
    { id: 'lieutenant', title: 'Lieutenant', pay: 80, standing: 35, smarts: 45 },
    { id: 'captain', title: 'Captain', pay: 200, standing: 55, smarts: 50 },
    { id: 'commodore', title: 'Commodore', pay: 600, standing: 80, smarts: 55 },
  ],
};

/** Prices against 1760: war prices in the Revolution, the shipping boom of the 1790s and 1800s, a fall after 1815. */
export function priceLevel(y: number): number {
  if (y < 1775) return 1;
  if (y < 1783) return 1.3;
  if (y < 1793) return 1.1;
  if (y < 1815) return 1.4;
  return 1.2;
}
export const KEEP_ADULT = 7.5;
export const HARVARD = 40;
export const PASSAGE = 3;
export const FREEDOM_PRICE = 40;
export const LAWYER = 8;
