// Bombay from 1896: the first city of British India — cotton mills, the docks, the
// Fort and the chawls of Girangaon — in the year the plague came. Ahead: the Taj
// Hotel, swadeshi and Tilak, the King at Apollo Bunder, the first Indian films, the
// Great War and the influenza, Gandhi, the bonfires of foreign cloth, the great
// strikes, the talkies, salt, the Gateway of India, Quit India, the docks explosion,
// the naval mutiny and the midnight of 15 August 1947. Money: the rupee of sixteen
// annas, each of four pice.

export const RS = (n: number): number => Math.round(n * 64);
export const BO_START = 1896;
export const BO_C = 'bombay1896';
export const GIRANGAON = 'Girangaon';
export const FORT = 'the Fort';
export const KALBADEVI = 'Kalbadevi';
export const KONKAN = 'a village in the Konkan';

export type BoClass = 'girangaon' | 'mahar' | 'parsi' | 'bania' | 'muslim' | 'goan';
export const BO_CLASS_NAME: Record<BoClass, string> = {
  girangaon: 'A mill family of Girangaon — one room in a chawl, the father a weaver from the Konkan, the mother in the reeling shed',
  mahar: 'A Mahar family of Kamathipura — Dalit mill hands and dockers, the spinning rooms open to you and the weaving sheds closed',
  parsi: 'A Parsi family of the Fort — a doctor’s or a lawyer’s house, English at school, and the fire temple at Dhobi Talao',
  bania: 'A Gujarati merchant family of Kalbadevi — cotton, cloth and the share market, and a shop below the house',
  muslim: 'A Muslim family of Bhendi Bazaar — handloom weavers and tailors, the mosque at the corner, and Urdu newspapers',
  goan: 'A Goan Catholic family of Dhobi Talao — cooks, clerks and musicians, and a club for the men from your village',
};
export type BoFaith = 'hindu' | 'zoroastrian' | 'muslim' | 'catholic';
export const BO_FAITH_NAME: Record<BoFaith, string> = { hindu: 'Hindu', zoroastrian: 'Zoroastrian', muslim: 'Muslim', catholic: 'Catholic' };

export const RULERS: { name: string; from: number }[] = [
  { name: 'Queen Victoria, Empress of India', from: 1896 }, { name: 'King Edward VII', from: 1901 }, { name: 'King George V', from: 1910 },
  { name: 'King Edward VIII', from: 1936 }, { name: 'King George VI', from: 1937 }, { name: 'The Dominion of India', from: 1947 },
];
export function rulerOf(y: number): string { let n = RULERS[0]!.name; for (const p of RULERS) if (y >= p.from) n = p.name; return n; }
export const free = (y: number): boolean => y >= 1948;

export type BoFx = 'mahad' | 'plague' | 'taj' | 'tilak' | 'durbar' | 'film' | 'flu' | 'gandhi' | 'bonfire' | 'strike' | 'talkie' | 'salt' | 'ministry' | 'quit' | 'docks' | 'mutiny' | 'freedom' | 'war';
export interface BoChronicle { id: string; y: number; text: string; tone: 'good' | 'bad' | 'neutral'; fx?: BoFx }
export const BO_CHRONICLE: BoChronicle[] = [
  { id: 'plague', y: 1896, tone: 'bad', fx: 'plague', text: 'The plague is in Mandvi, by the grain warehouses — rats dying in the streets, then people. Half the city is talking of leaving for the villages.' },
  { id: 'segregation', y: 1897, tone: 'bad', fx: 'plague', text: 'The government’s plague men are searching houses, burning bedding, taking the sick to segregation camps. In Poona, the Chapekar brothers have shot the plague commissioner, Rand. Hundreds of thousands of people have left Bombay.' },
  { id: 'trust', y: 1898, tone: 'neutral', text: 'A City Improvement Trust has been set up to pull down the worst of the slums and build new roads — and new chawls for the poor.' },
  { id: 'famine', y: 1900, tone: 'bad', text: 'Famine in the Deccan and Gujarat: starving people walking into the city, and relief camps on the maidans.' },
  { id: 'taj', y: 1903, tone: 'good', fx: 'taj', text: 'Jamsetji Tata’s new hotel has opened at Apollo Bunder — the Taj Mahal, with electric light and lifts, and Indians welcome, which is more than you can say for Watson’s.' },
  { id: 'swadeshi', y: 1905, tone: 'neutral', text: 'Lord Curzon has cut Bengal in two, and the country is answering with swadeshi: burn foreign cloth, buy Indian. Good news for the Bombay mills.' },
  { id: 'tilak', y: 1908, tone: 'bad', fx: 'tilak', text: 'Lokmanya Tilak has been sentenced to six years in Mandalay for sedition. The mill hands of Girangaon have walked out for six days — the first political strike in India — and the soldiers fired on them.' },
  { id: 'durbar', y: 1911, tone: 'neutral', fx: 'durbar', text: 'The King-Emperor and the Queen have landed at Apollo Bunder, the first reigning king to visit India. A plaster arch was put up for them; a stone gateway is to be built.' },
  { id: 'phalke', y: 1913, tone: 'good', fx: 'film', text: 'At the Coronation Cinema in Girgaum: Raja Harishchandra, a moving picture made here, by an Indian, Dadasaheb Phalke — with a man playing the queen, because no actress would.' },
  { id: 'war1', y: 1914, tone: 'bad', fx: 'war', text: 'War with Germany. Indian regiments are sailing from Bombay for France and Mesopotamia, and the price of everything is going up.' },
  { id: 'gandhi', y: 1915, tone: 'neutral', fx: 'gandhi', text: 'Mr Gandhi, the barrister who fought for Indians in South Africa, has landed at Apollo Bunder, and the city has given him a reception at Mount Petit.' },
  { id: 'flu', y: 1918, tone: 'bad', fx: 'flu', text: 'The Bombay fever — an influenza off the troopships — is killing faster than the plague did. The burning ghats cannot keep up.' },
  { id: 'rowlatt', y: 1919, tone: 'bad', text: 'The Rowlatt Act — arrest without trial — and Gandhi has called a hartal. In Amritsar, General Dyer has fired on an unarmed crowd in the Jallianwala Bagh.' },
  { id: 'tilakdeath', y: 1920, tone: 'neutral', text: 'Lokmanya Tilak is dead, at Sardar Griha. Two hundred thousand people followed him to Chowpatty.' },
  { id: 'bonfire', y: 1921, tone: 'neutral', fx: 'bonfire', text: 'Non-cooperation: Gandhi has lit a bonfire of foreign cloth at Elphinstone mill — hats, saris, shirts, all burning. When the Prince of Wales landed in November, the city rioted.' },
  { id: 'gateway', y: 1924, tone: 'neutral', text: 'The Gateway of India is finished at Apollo Bunder: yellow basalt, Gujarati arches, and the sea behind it.' },
  { id: 'mahad', y: 1927, tone: 'neutral', fx: 'mahad', text: 'At Mahad, down the coast, Dr Ambedkar has led thousands of Dalits to drink from the Chavdar tank, which the law opened to them and caste Hindus still kept them from. Then they burned the Manusmriti.' },
  { id: 'strike', y: 1928, tone: 'bad', fx: 'strike', text: 'The great strike: one hundred and fifty thousand mill workers out for six months, against wage cuts and the new efficiency schemes. The red flag union, the Girni Kamgar, is the biggest in India.' },
  { id: 'salt', y: 1930, tone: 'neutral', fx: 'salt', text: 'Gandhi has marched to Dandi and made salt from the sea. In Bombay, crowds are raiding the salt pans at Wadala, and the police are using lathis.' },
  { id: 'talkie', y: 1931, tone: 'good', fx: 'talkie', text: 'Alam Ara at the Majestic Cinema: the first Indian talkie, with songs. The police had to hold back the crowds.' },
  { id: 'poona', y: 1932, tone: 'neutral', text: 'Gandhi fasted in Yerawada jail against separate electorates for the Depressed Classes, and Dr Ambedkar has signed the Poona Pact: reserved seats instead.' },
  { id: 'ministry', y: 1937, tone: 'neutral', fx: 'ministry', text: 'Elections under the new Act: the Congress has won, and B. G. Kher’s Congress ministry governs the Bombay Presidency.' },
  { id: 'war2', y: 1939, tone: 'bad', fx: 'war', text: 'War again. The Viceroy has declared India at war without asking anyone, and the Congress ministers have resigned.' },
  { id: 'quit', y: 1942, tone: 'bad', fx: 'quit', text: 'At Gowalia Tank, the Congress has told the British: Quit India. Gandhi says do or die. By morning the leaders were all arrested, and the city has been in uproar ever since.' },
  { id: 'docks', y: 1944, tone: 'bad', fx: 'docks', text: 'A ship full of cotton, gold and explosives — the Fort Stikine — has blown up in the Victoria Dock. Gold bars fell from the sky; hundreds are dead, and the fire burned for days.' },
  { id: 'mutiny', y: 1946, tone: 'neutral', fx: 'mutiny', text: 'The ratings of the Royal Indian Navy have mutinied in Bombay harbour — the ships flying the Congress, League and red flags together. The city has come out for them.' },
  { id: 'freedom', y: 1947, tone: 'good', fx: 'freedom', text: 'At midnight on the fourteenth of August, India is free. The tricolour going up all over the city, sirens from every mill, the whole city on the streets — and in the north, partition and killing.' },
  { id: 'gandhideath', y: 1948, tone: 'bad', text: 'Gandhi has been shot in Delhi, at his prayer meeting. The shops are shut and the city is silent.' },
];

export interface BoCampaign { id: string; from: number; to: number; name: string; where: string; card: string; won: boolean; deadly?: number }
/** The movement: the campaigns of the freedom struggle that a Bombay man or woman could join. */
export const BO_CAMPAIGNS: BoCampaign[] = [
  { id: 'swadeshi', from: 1905, to: 1907, name: 'Swadeshi', where: 'the cloth shops of Kalbadevi', card: 'swadeshi', won: true },
  { id: 'tilak', from: 1908, to: 1908, name: 'The Tilak strike', where: 'the mills of Girangaon', card: 'tilak', won: false, deadly: 1.5 },
  { id: 'rowlatt', from: 1919, to: 1919, name: 'The Rowlatt satyagraha', where: 'Chowpatty sands', card: 'rowlatt', won: false },
  { id: 'noncoop', from: 1920, to: 1922, name: 'Non-cooperation', where: 'the foreign-cloth shops', card: 'noncoop', won: false },
  { id: 'salt', from: 1930, to: 1931, name: 'The salt satyagraha', where: 'the salt pans at Wadala', card: 'salt', won: true, deadly: 1.5 },
  { id: 'civil', from: 1932, to: 1933, name: 'Civil disobedience', where: 'the Esplanade', card: 'civil', won: false },
  { id: 'quit', from: 1942, to: 1943, name: 'Quit India', where: 'Gowalia Tank and the streets', card: 'quit', won: false, deadly: 2 },
  { id: 'mutiny', from: 1946, to: 1946, name: 'The naval mutiny', where: 'the harbour and Parel', card: 'mutiny', won: false, deadly: 2 },
];
export function boCampaignIn(y: number): BoCampaign | undefined { return BO_CAMPAIGNS.find((w) => y >= w.from && y <= w.to); }

export interface BoTrade { id: string; name: string; desc: string; pay: number; who: 'men' | 'women' | 'any'; min?: number; from?: number; english?: boolean; town?: boolean; village?: boolean; cls?: BoClass[]; kind?: 'girni' | 'studio'; weaving?: boolean }
/** Yearly earnings in rupees. A mill hand’s family lived on thirty rupees a month. */
export const BO_TRADES: BoTrade[] = [
  { id: 'weaver', name: 'Mill weaver', pay: 240, who: 'men', town: true, kind: 'girni', weaving: true, desc: 'Two looms in the weaving shed, ten hours a day, paid by the piece — the best-paid work in the mill.' },
  { id: 'spinner', name: 'Mill spinner', pay: 200, who: 'men', town: true, kind: 'girni', desc: 'The ring frames in the spinning room, the heat, and the cotton fluff in your lungs.' },
  { id: 'reeler', name: 'Reeler in the mill', pay: 150, who: 'women', town: true, kind: 'girni', desc: 'The reeling and winding sheds, where the mills put the women — at half the men’s pay.' },
  { id: 'docker', name: 'Docker', pay: 200, who: 'men', town: true, desc: 'Cotton bales, wheat and machinery over the side at the Victoria and Prince’s docks.' },
  { id: 'hawker', name: 'Hawker', pay: 150, who: 'any', town: true, desc: 'Vegetables, bangles, bhel or tea, from a basket or a cart.' },
  { id: 'tailor', name: 'Tailor', pay: 260, who: 'any', town: true, desc: 'A sewing machine on a verandah, and every family wanting new clothes for Diwali, Eid or Christmas.' },
  { id: 'clerk', name: 'Clerk', pay: 420, who: 'men', english: true, town: true, desc: 'A government office or a British firm in the Fort: ledgers, carbon copies, and a pension.' },
  { id: 'teacher', name: 'Schoolteacher', pay: 360, who: 'any', english: true, desc: 'A municipal school, a slate for every child, and the inspector’s visit.' },
  { id: 'nurse', name: 'Nurse', pay: 380, who: 'women', english: true, town: true, desc: 'The JJ Hospital, the plague wards, and the Cama hospital for women.' },
  { id: 'doctor', name: 'Doctor', pay: 2400, who: 'any', english: true, min: 55, town: true, desc: 'Grant Medical College, and a dispensary of your own.' },
  { id: 'lawyer', name: 'Pleader at the High Court', pay: 3000, who: 'men', english: true, min: 55, town: true, desc: 'The High Court on the Esplanade, briefs from merchants — and the freedom movement’s cases.' },
  { id: 'broker', name: 'Share and cotton broker', pay: 2000, who: 'men', min: 45, town: true, cls: ['bania', 'parsi'], desc: 'Dalal Street, the cotton exchange, and fortunes made and lost in a day.' },
  { id: 'musician', name: 'Musician', pay: 300, who: 'any', town: true, desc: 'Weddings, hotel bands, and — once the talkies come — the film orchestras.' },
  { id: 'actor', name: 'Film actor', pay: 600, who: 'any', town: true, from: 1913, kind: 'studio', desc: 'The studios at Dadar and Malad: stunts, songs, and a face on the posters.' },
  { id: 'farmer', name: 'Rice farmer', pay: 120, who: 'any', village: true, desc: 'A rice field in the Konkan, the monsoon, and the money order from the son in Bombay.' },
];
export const BO_TRADE_BY_ID: Record<string, BoTrade> = Object.fromEntries(BO_TRADES.map((t) => [t.id, t]));

export interface BoRank { id: string; title: string; pay: number; standing: number; smarts?: number }
export type BoTrack = 'mill' | 'public';
export const BO_TRACKS: Record<BoTrack, BoRank[]> = {
  mill: [
    { id: 'jobber', title: 'Jobber — the mill’s labour boss', pay: 480, standing: 0 },
    { id: 'head', title: 'Head jobber of a department', pay: 900, standing: 25, smarts: 40 },
    { id: 'master', title: 'Spinning or weaving master', pay: 2400, standing: 45, smarts: 50 },
    { id: 'manager', title: 'Mill manager', pay: 6000, standing: 65, smarts: 55 },
  ],
  public: [
    { id: 'worker', title: 'Volunteer of the movement', pay: 0, standing: 0 },
    { id: 'corporator', title: 'Municipal corporator', pay: 300, standing: 30, smarts: 45 },
    { id: 'legislator', title: 'Member of the Legislative Assembly', pay: 1800, standing: 50, smarts: 50 },
    { id: 'minister', title: 'Minister of the Bombay government', pay: 6000, standing: 75, smarts: 55 },
  ],
};

/** Prices against 1896: the Great War doubles them, the Depression lowers them, the Second War trebles them. */
export function priceLevel(y: number): number { return y < 1914 ? 1 : y < 1917 ? 1.3 : y < 1922 ? 1.9 : y < 1930 ? 1.7 : y < 1940 ? 1.4 : y < 1943 ? 1.9 : 2.8; }
export const KEEP_ADULT = 70;
