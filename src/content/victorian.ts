// London from 1840: the largest city in the world, the capital of an empire, two
// million people and rising — gaslight and fog, railways and sewers, the workhouse
// and the Great Exhibition, the police on their beats and the army in every corner
// of the world. Through Victoria’s reign and Edward’s to the Great War and the vote.
// Money: pounds, shillings and pence — twelve pence to the shilling, twenty
// shillings to the pound; counted in farthings, four to the penny, as in the
// medieval game. A labourer earned about a pound a week.

export const GBP = (n: number): number => Math.round(n * 960);
export const VIC_START = 1840;
export const VIC_C = 'london1840';

export type VicClass = 'labourer' | 'artisan' | 'shopkeeper' | 'professional' | 'gentry';
export const VIC_CLASS_NAME: Record<VicClass, string> = {
  labourer: 'A labouring family — docks, markets and the rookeries of the East End',
  artisan: 'A family of skilled tradesmen — a trade, a union card, two rooms in Clerkenwell',
  shopkeeper: 'A shopkeeping family — a counter, a shop bell, rooms above the shop',
  professional: 'A professional family — a clerk’s desk or a doctor’s plate, a house in Islington',
  gentry: 'A gentry family — land in the country, a house in Mayfair, and servants',
};
export type VicFaith = 'anglican' | 'nonconformist' | 'catholic' | 'jewish';
export const VIC_FAITH_NAME: Record<VicFaith, string> = { anglican: 'Church of England', nonconformist: 'Methodist', catholic: 'Catholic', jewish: 'Jewish' };

export const VIC_RULERS: { name: string; from: number; to: number }[] = [
  { name: 'Queen Victoria', from: 1840, to: 1900 },
  { name: 'King Edward VII', from: 1901, to: 1909 },
  { name: 'King George V', from: 1910, to: 1935 },
  { name: 'King Edward VIII', from: 1936, to: 1936 },
  { name: 'King George VI', from: 1937, to: 9999 },
];
export function monarchOf(y: number): string { return VIC_RULERS.find((r) => y >= r.from && y <= r.to)?.name ?? 'the Crown'; }
export const PMS: { name: string; from: number }[] = [
  { name: 'Lord Melbourne', from: 1840 }, { name: 'Sir Robert Peel', from: 1841 }, { name: 'Lord John Russell', from: 1846 }, { name: 'Lord Derby', from: 1852 }, { name: 'Lord Aberdeen', from: 1853 },
  { name: 'Lord Palmerston', from: 1855 }, { name: 'Lord Derby', from: 1858 }, { name: 'Lord Palmerston', from: 1859 }, { name: 'Lord Russell', from: 1865 }, { name: 'Lord Derby', from: 1866 },
  { name: 'Mr Disraeli', from: 1868 }, { name: 'Mr Gladstone', from: 1869 }, { name: 'Mr Disraeli', from: 1874 }, { name: 'Mr Gladstone', from: 1880 }, { name: 'Lord Salisbury', from: 1885 },
  { name: 'Mr Gladstone', from: 1892 }, { name: 'Lord Rosebery', from: 1894 }, { name: 'Lord Salisbury', from: 1895 }, { name: 'Mr Balfour', from: 1902 }, { name: 'Sir Henry Campbell-Bannerman', from: 1906 },
  { name: 'Mr Asquith', from: 1908 }, { name: 'Mr Lloyd George', from: 1916 }, { name: 'Mr Bonar Law', from: 1922 },
];
export function pmOf(y: number): string { let n = PMS[0]!.name; for (const p of PMS) if (y >= p.from) n = p.name; return n; }
export const ELECTIONS = [1841, 1847, 1852, 1857, 1859, 1865, 1868, 1874, 1880, 1885, 1886, 1892, 1895, 1900, 1906, 1910, 1918, 1922];

export type VicFx = 'cholera' | 'exhibition' | 'stink' | 'underground' | 'reform' | 'education' | 'purchase' | 'jubilee' | 'ripper' | 'dockstrike' | 'war' | 'armistice' | 'flu' | 'womenvote' | 'pension' | 'mpspaid' | 'jews' | 'universities' | 'property';
export interface VicChronicle { id: string; y: number; text: string; tone: 'good' | 'bad' | 'neutral'; fx?: VicFx }
export const VIC_CHRONICLE: VicChronicle[] = [
  { id: 'pennyblack', y: 1840, tone: 'good', text: 'The Queen has married Prince Albert, and you can now send a letter anywhere in the country for a penny, with a little black stamp of her head on it.' },
  { id: 'chartists1842', y: 1842, tone: 'bad', text: 'The Chartists have brought a petition with three million names to Parliament: votes for every man, a secret ballot, pay for MPs. Parliament threw it out. There are strikes in the north.' },
  { id: 'famine', y: 1846, tone: 'bad', text: 'The potato blight has ruined Ireland. Every boat from Dublin brings starving families to Liverpool and London, to the cellars of St Giles.' },
  { id: 'kennington', y: 1848, tone: 'neutral', text: 'The Chartists gathered on Kennington Common for a last great petition. The government swore in a hundred and fifty thousand special constables and put the Duke of Wellington in charge. It rained, and they went home.' },
  { id: 'cholera1849', y: 1849, tone: 'bad', fx: 'cholera', text: 'Cholera. Fourteen thousand dead in London this summer. People say it is the bad air from the river.' },
  { id: 'exhibition', y: 1851, tone: 'good', fx: 'exhibition', text: 'The Great Exhibition has opened in Hyde Park, in a palace made of glass. Six million people have come to see the machines, the Koh-i-Noor diamond, and the world.' },
  { id: 'broadstreet', y: 1854, tone: 'bad', fx: 'cholera', text: 'Cholera again, in Soho. A doctor called Snow took the handle off the Broad Street pump, and the deaths stopped. He says it is the water, not the air.' },
  { id: 'crimea', y: 1854, tone: 'neutral', fx: 'war', text: 'War with Russia, in the Crimea, alongside the French and the Turks. The Times’ man at the front is writing of soldiers dying of cold and cholera for want of supplies. Miss Nightingale has gone out with thirty-eight nurses.' },
  { id: 'peace1856', y: 1856, tone: 'good', text: 'Peace with Russia. Sevastopol has fallen. The Queen has made a new medal for valour, the Victoria Cross, cast from Russian guns.' },
  { id: 'mutiny', y: 1857, tone: 'bad', fx: 'war', text: 'The sepoys of the Bengal army have risen against the Company in India. Delhi has fallen to them; Lucknow is besieged.' },
  { id: 'stink', y: 1858, tone: 'bad', fx: 'stink', text: 'The Great Stink: a hot summer, and the Thames — the city’s sewer — smells so foul that the curtains of Parliament are soaked in lime. Parliament has voted Mr Bazalgette the money for new sewers.' },
  { id: 'rothschild', y: 1858, tone: 'good', fx: 'jews', text: 'Lionel de Rothschild has taken his seat in the Commons, swearing on the Hebrew Bible. A Jew may sit in Parliament at last.' },
  { id: 'darwin', y: 1859, tone: 'neutral', text: 'Mr Darwin has published a book saying that all living things, men included, came about by natural selection. The bishops are furious.' },
  { id: 'albert', y: 1861, tone: 'bad', text: 'Prince Albert is dead of typhoid. The Queen has gone into black, and says she will never come out of it.' },
  { id: 'underground', y: 1863, tone: 'good', fx: 'underground', text: 'The Metropolitan Railway has opened: steam trains running under the streets from Paddington to Farringdon, in tunnels full of smoke.' },
  { id: 'sewers', y: 1865, tone: 'good', text: 'The Prince of Wales has opened Mr Bazalgette’s sewers at Crossness. The sewage will be carried out past the city at last.' },
  { id: 'reform1867', y: 1867, tone: 'good', fx: 'reform', text: 'The Second Reform Act: any man who is a householder in a borough can now vote — a million new voters, working men among them.' },
  { id: 'hanging', y: 1868, tone: 'neutral', text: 'The last public hanging outside Newgate. From now on it will be done behind the prison walls.' },
  { id: 'education', y: 1870, tone: 'good', fx: 'education', text: 'The Education Act: there are to be board schools for every child, paid for by the rates.' },
  { id: 'purchase', y: 1871, tone: 'neutral', fx: 'purchase', text: 'Army commissions may no longer be bought. Officers must earn their promotion. Oxford and Cambridge are opened to Catholics, Jews and Dissenters, and there are now bank holidays.' },
  { id: 'empress', y: 1876, tone: 'neutral', text: 'The Queen is now Empress of India.' },
  { id: 'princessalice', y: 1878, tone: 'bad', text: 'The pleasure steamer Princess Alice was run down by a collier at Woolwich, with seven hundred lost in the sewage of the river.' },
  { id: 'property', y: 1882, tone: 'good', fx: 'property', text: 'The Married Women’s Property Act: a married woman may now own and keep her own property and wages.' },
  { id: 'reform1884', y: 1884, tone: 'good', fx: 'reform', text: 'The Third Reform Act: the vote for householders in the country too. Still no woman has it.' },
  { id: 'jubilee1887', y: 1887, tone: 'good', fx: 'jubilee', text: 'The Golden Jubilee: fifty years of the Queen. Bunting, bonfires and street parties.' },
  { id: 'bloodysunday', y: 1887, tone: 'bad', text: 'Police and soldiers broke up a demonstration of the unemployed in Trafalgar Square. They are calling it Bloody Sunday.' },
  { id: 'matchgirls', y: 1888, tone: 'good', text: 'The match girls at Bryant and May have walked out over fines and the phossy jaw, and won.' },
  { id: 'ripper', y: 1888, tone: 'bad', fx: 'ripper', text: 'Women are being murdered in Whitechapel. The newspapers are printing letters signed “Jack the Ripper”. Nobody in the East End walks out alone at night.' },
  { id: 'dockstrike', y: 1889, tone: 'good', fx: 'dockstrike', text: 'The Great Dock Strike: the dockers have won their “docker’s tanner”, sixpence an hour.' },
  { id: 'towerbridge', y: 1894, tone: 'good', text: 'Tower Bridge is open. The roadway lifts in two halves to let the ships through.' },
  { id: 'jubilee1897', y: 1897, tone: 'good', fx: 'jubilee', text: 'The Diamond Jubilee: sixty years. Soldiers from every corner of the empire marched through London.' },
  { id: 'boer', y: 1899, tone: 'neutral', fx: 'war', text: 'War with the Boers in South Africa. Ladysmith, Kimberley and Mafeking are besieged.' },
  { id: 'victoriadies', y: 1901, tone: 'neutral', text: 'The Queen is dead, after sixty-three years. Edward is king.' },
  { id: 'wspu', y: 1903, tone: 'neutral', text: 'Mrs Pankhurst has founded the Women’s Social and Political Union: “Deeds, not words.”' },
  { id: 'pension', y: 1909, tone: 'good', fx: 'pension', text: 'The first old-age pensions are being paid at the post office: five shillings a week for the over-seventies.' },
  { id: 'mpspaid', y: 1911, tone: 'good', fx: 'mpspaid', text: 'Members of Parliament are to be paid a salary — four hundred pounds a year.' },
  { id: 'titanic', y: 1912, tone: 'bad', text: 'The Titanic has sunk on her first voyage. Fifteen hundred are lost.' },
  { id: 'davison', y: 1913, tone: 'neutral', text: 'Emily Davison ran onto the course at the Derby and was struck by the King’s horse. She has died of her injuries.' },
  { id: 'war1914', y: 1914, tone: 'bad', fx: 'war', text: 'War with Germany. Lord Kitchener wants a hundred thousand volunteers. Everyone says it will be over by Christmas.' },
  { id: 'zeppelins', y: 1915, tone: 'bad', text: 'Zeppelins over London, dropping bombs on the East End at night.' },
  { id: 'conscription', y: 1916, tone: 'bad', fx: 'war', text: 'Conscription: every single man from eighteen to forty-one must serve. On the first day of the Somme, twenty thousand men were killed.' },
  { id: 'armistice', y: 1918, tone: 'good', fx: 'armistice', text: 'The Armistice: at the eleventh hour of the eleventh day of the eleventh month, the guns stopped.' },
  { id: 'womenvote', y: 1918, tone: 'good', fx: 'womenvote', text: 'The Representation of the People Act: the vote for all men over twenty-one, and for women over thirty.' },
  { id: 'flu', y: 1918, tone: 'bad', fx: 'flu', text: 'The Spanish flu is killing more people than the war did — young people, healthy people, in a day or two.' },
];

export interface VicWar { id: string; from: number; to: number; name: string; where: string; card: string; won: boolean; deadly?: number }
export const VIC_WARS: VicWar[] = [
  { id: 'crimea', from: 1854, to: 1855, name: 'The Crimean War', where: 'the Crimea', card: 'crimea', won: true, deadly: 2 },
  { id: 'mutiny', from: 1857, to: 1858, name: 'The rising in India', where: 'Lucknow', card: 'lucknow', won: true, deadly: 1.5 },
  { id: 'china', from: 1860, to: 1860, name: 'The war in China', where: 'Peking', card: 'china', won: true },
  { id: 'abyssinia', from: 1868, to: 1868, name: 'The Abyssinian expedition', where: 'Magdala', card: 'abyssinia', won: true },
  { id: 'zulu', from: 1879, to: 1879, name: 'The Zulu War', where: 'Zululand', card: 'zulu', won: true, deadly: 1.5 },
  { id: 'afghan', from: 1880, to: 1880, name: 'The Afghan War', where: 'Kandahar', card: 'afghan', won: true },
  { id: 'egypt', from: 1882, to: 1882, name: 'The Egyptian campaign', where: 'Tel el-Kebir', card: 'egypt', won: true },
  { id: 'sudan', from: 1884, to: 1885, name: 'The Gordon relief expedition', where: 'the Nile', card: 'sudan', won: false },
  { id: 'omdurman', from: 1898, to: 1898, name: 'The reconquest of the Sudan', where: 'Omdurman', card: 'omdurman', won: true },
  { id: 'boer', from: 1899, to: 1902, name: 'The Boer War', where: 'South Africa', card: 'boer', won: true, deadly: 1.5 },
  { id: 'greatwar', from: 1914, to: 1918, name: 'The Great War', where: 'Flanders', card: 'flanders', won: true, deadly: 3 },
];
export function vicWarIn(y: number): VicWar | undefined { return VIC_WARS.find((w) => y >= w.from && y <= w.to); }

export interface VicTrade { id: string; name: string; desc: string; pay: number; who: 'men' | 'women' | 'any'; min?: number; from?: number }
/** Yearly earnings in pounds for an ordinary practitioner. */
export const VIC_TRADES: VicTrade[] = [
  { id: 'coster', name: 'Costermonger', pay: 45, who: 'any', desc: 'Fruit, vegetables and fish from a barrow, cried in the streets.' },
  { id: 'docker', name: 'Docker', pay: 50, who: 'men', desc: 'Casual work at the dock gates — chosen in the morning, or sent home with nothing.' },
  { id: 'factory', name: 'Factory hand', pay: 35, who: 'any', desc: 'Matches, jam, sacks or tobacco, twelve hours a day.' },
  { id: 'seamstress', name: 'Seamstress', pay: 30, who: 'women', desc: 'Shirts at so much a dozen, sewn by candlelight in a garret.' },
  { id: 'laundress', name: 'Laundress', pay: 30, who: 'women', desc: 'Copper, mangle and flat-iron, and other people’s linen.' },
  { id: 'cabman', name: 'Cab driver', pay: 60, who: 'men', desc: 'A hansom cab and a horse, rented by the day.' },
  { id: 'railway', name: 'Railwayman', pay: 70, who: 'men', desc: 'Porter, signalman, fireman — and one day, perhaps, engine driver.' },
  { id: 'compositor', name: 'Compositor', pay: 90, who: 'men', min: 45, desc: 'Setting type by hand for the newspapers, letter by letter, upside down and backwards.' },
  { id: 'carpenter', name: 'Carpenter', pay: 80, who: 'men', desc: 'London is building faster than anywhere in the world.' },
  { id: 'publican', name: 'Publican', pay: 120, who: 'any', desc: 'A public house, a brewer’s tenancy, and a back room for the friendly society.' },
  { id: 'shop', name: 'Shopkeeper', pay: 130, who: 'any', desc: 'Drapery, grocery or ironmongery, with your name over the door.' },
  { id: 'engineer', name: 'Engineer', pay: 150, who: 'men', min: 55, desc: 'Steam engines, bridges, sewers and railways.' },
  { id: 'governess', name: 'Governess', pay: 40, who: 'women', min: 50, desc: 'Teaching other people’s children French, the piano and deportment — not quite a servant, not quite family.' },
  { id: 'photographer', name: 'Photographer', pay: 110, who: 'any', min: 50, from: 1850, desc: 'Portraits in a studio with a glass roof, a head clamp, and a long exposure.' },
];
export const VIC_TRADE_BY_ID: Record<string, VicTrade> = Object.fromEntries(VIC_TRADES.map((t) => [t.id, t]));

export interface VicRank { id: string; title: string; pay: number; standing: number; smarts?: number; female?: string }
export const VIC_TRACKS: Record<'police' | 'army' | 'office' | 'commons' | 'service' | 'nursing', VicRank[]> = {
  police: [
    { id: 'constable', title: 'Police constable', pay: 60, standing: 0 },
    { id: 'sergeant', title: 'Police sergeant', pay: 80, standing: 20 },
    { id: 'inspector', title: 'Police inspector', pay: 150, standing: 40, smarts: 50 },
    { id: 'superintendent', title: 'Superintendent', pay: 300, standing: 60, smarts: 56 },
  ],
  army: [
    { id: 'private', title: 'Private soldier', pay: 20, standing: 0 },
    { id: 'corporal', title: 'Corporal', pay: 30, standing: 10 },
    { id: 'sergeant', title: 'Sergeant', pay: 45, standing: 25 },
    { id: 'lieutenant', title: 'Lieutenant', pay: 120, standing: 40 },
    { id: 'captain', title: 'Captain', pay: 250, standing: 55 },
    { id: 'colonel', title: 'Colonel', pay: 600, standing: 70 },
  ],
  office: [
    { id: 'boy', title: 'Office boy', pay: 15, standing: 0, female: 'Typist' },
    { id: 'clerk', title: 'Clerk', pay: 90, standing: 15, smarts: 45 },
    { id: 'chief', title: 'Chief clerk', pay: 200, standing: 35, smarts: 52 },
    { id: 'partner', title: 'Partner in the firm', pay: 1500, standing: 60, smarts: 58 },
  ],
  commons: [
    { id: 'mp', title: 'Member of Parliament', pay: 0, standing: 0 },
    { id: 'junior', title: 'Junior minister', pay: 1000, standing: 60, smarts: 55 },
    { id: 'cabinet', title: 'Cabinet minister', pay: 5000, standing: 75, smarts: 60 },
    { id: 'pm', title: 'Prime Minister', pay: 5000, standing: 90, smarts: 65 },
  ],
  service: [
    { id: 'maid', title: 'Hall boy', pay: 12, standing: 0, female: 'Maid of all work' },
    { id: 'house', title: 'Footman', pay: 25, standing: 10, female: 'Housemaid' },
    { id: 'upper', title: 'Valet', pay: 35, standing: 25, female: 'Lady’s maid' },
    { id: 'head', title: 'Butler', pay: 60, standing: 40, female: 'Housekeeper' },
  ],
  nursing: [
    { id: 'probationer', title: 'Probationer nurse', pay: 15, standing: 0 },
    { id: 'nurse', title: 'Nurse', pay: 30, standing: 15, smarts: 45 },
    { id: 'sister', title: 'Ward sister', pay: 50, standing: 35, smarts: 50 },
    { id: 'matron', title: 'Matron', pay: 150, standing: 55, smarts: 55 },
  ],
};
export const COMMISSION_PRICE = 450;
export const ELECTION_COST = 500;

/** Shares and consols: about four per cent a year. Gentry live on rents from land. */
export const RENT_YIELD = 0.04;
export const DISTRICTS: Record<VicClass, string[]> = {
  labourer: ['Whitechapel', 'Bermondsey', 'St Giles', 'Stepney', 'Southwark'],
  artisan: ['Clerkenwell', 'Lambeth', 'Shoreditch', 'Southwark'],
  shopkeeper: ['Islington', 'Camden Town', 'Holborn', 'Kennington'],
  professional: ['Bloomsbury', 'Islington', 'Kensington', 'Highbury'],
  gentry: ['Mayfair', 'Belgravia', 'Kensington'],
};
