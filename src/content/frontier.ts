// The American West from 1850: St. Louis, the gateway, and beyond it the trails
// to Oregon and California, the gold fields, the homesteads of the plains, the
// railroads, the cattle towns — and the Civil War. A life lived a year at a time
// to 1900 and beyond. The West was taken from the peoples who lived there; the
// chronicle says so, and the game does not make a sport of it.
// Money: dollars and cents. A labourer earned about a dollar a day.

export const USD = (n: number): number => Math.round(n * 100);
export const WEST_START = 1850;
export const WEST_C = 'west1850';

export type WestClass = 'farmer' | 'laborer' | 'storekeeper' | 'rancher' | 'gentleman';
export const WEST_CLASS_NAME: Record<WestClass, string> = {
  farmer: 'A farming family — forty acres, a mule and a plough',
  laborer: 'A labouring family — the levee, the railroad yards and whatever pays',
  storekeeper: 'A storekeeping family — a counter, a ledger and credit on the books',
  rancher: 'A ranching family — cattle, horses and a brand of your own',
  gentleman: 'A well-to-do family — a fine house in St. Louis and money in the bank',
};
export type WestOrigin = 'american' | 'irish' | 'german' | 'chinese' | 'californio';
export const WEST_ORIGIN_NAME: Record<WestOrigin, string> = {
  american: 'American-born', irish: 'Irish', german: 'German', chinese: 'Chinese', californio: 'Californio',
};
export type WestRegion = 'St. Louis' | 'California' | 'Oregon' | 'Colorado' | 'Kansas' | 'Texas' | 'Oklahoma';

export const PRESIDENTS: { name: string; from: number }[] = [
  { name: 'President Taylor', from: 1850 }, { name: 'President Fillmore', from: 1851 }, { name: 'President Pierce', from: 1853 }, { name: 'President Buchanan', from: 1857 }, { name: 'President Lincoln', from: 1861 },
  { name: 'President Johnson', from: 1865 }, { name: 'President Grant', from: 1869 }, { name: 'President Hayes', from: 1877 }, { name: 'President Garfield', from: 1881 }, { name: 'President Arthur', from: 1882 },
  { name: 'President Cleveland', from: 1885 }, { name: 'President Harrison', from: 1889 }, { name: 'President Cleveland', from: 1893 }, { name: 'President McKinley', from: 1897 }, { name: 'President Roosevelt', from: 1901 },
  { name: 'President Taft', from: 1909 }, { name: 'President Wilson', from: 1913 }, { name: 'President Harding', from: 1921 },
];
export function presidentOf(y: number): string { let n = PRESIDENTS[0]!.name; for (const p of PRESIDENTS) if (y >= p.from) n = p.name; return n; }

export type WestFx = 'goldrush' | 'minertax' | 'panic' | 'war' | 'homestead' | 'emancipation' | 'railroad' | 'exclusion' | 'landrun' | 'wyoming' | 'suffrage' | 'cholera' | 'closed';
export interface WestChronicle { id: string; y: number; text: string; tone: 'good' | 'bad' | 'neutral'; fx?: WestFx }
export const WEST_CHRONICLE: WestChronicle[] = [
  { id: 'california', y: 1850, tone: 'neutral', fx: 'goldrush', text: 'California is a state. Every steamboat on the river is full of men going west for gold, and the wagons leave Independence by the thousand every spring.' },
  { id: 'cholera1850', y: 1850, tone: 'bad', fx: 'cholera', text: 'Cholera on the trail and in the river towns. The graves along the Platte road are a mile apart, then a hundred yards.' },
  { id: 'fugitive', y: 1850, tone: 'bad', text: 'The Fugitive Slave Act: anyone who helps a person escaping slavery can be jailed, even in a free state.' },
  { id: 'minertax', y: 1852, tone: 'bad', fx: 'minertax', text: 'California has put a tax of three dollars a month on foreign miners — meaning, mostly, the Chinese.' },
  { id: 'kansas', y: 1854, tone: 'bad', text: 'The Kansas–Nebraska Act leaves slavery in the new territories to the settlers. Missourians are riding into Kansas to vote, and to burn.' },
  { id: 'dredscott', y: 1857, tone: 'bad', text: 'The Supreme Court says that no Black person, free or enslaved, can ever be a citizen.' },
  { id: 'panic1857', y: 1857, tone: 'bad', fx: 'panic', text: 'A panic in New York: banks failing, railroads bankrupt, and no money for anything.' },
  { id: 'pikespeak', y: 1858, tone: 'good', fx: 'goldrush', text: 'Gold at Cherry Creek, in the Kansas Territory near Pike’s Peak. “Pike’s Peak or Bust” is painted on wagon covers all over town.' },
  { id: 'comstock', y: 1859, tone: 'good', text: 'Silver — a mountain of it — on the Comstock Lode in Nevada.' },
  { id: 'ponyexpress', y: 1860, tone: 'good', text: 'The Pony Express: mail from St. Joseph to Sacramento in ten days, carried by boys on fast horses.' },
  { id: 'war1861', y: 1861, tone: 'bad', fx: 'war', text: 'War. Fort Sumter has been fired on, and the Southern states have left the Union. In Missouri, neighbour is fighting neighbour.' },
  { id: 'telegraph', y: 1861, tone: 'neutral', text: 'The telegraph wires now reach California. The Pony Express has closed.' },
  { id: 'homestead', y: 1862, tone: 'good', fx: 'homestead', text: 'The Homestead Act: a hundred and sixty acres free to anyone who will live on the land and farm it for five years — man or woman, if they are the head of the household.' },
  { id: 'emancipation', y: 1863, tone: 'good', fx: 'emancipation', text: 'The President has proclaimed the enslaved people of the rebel states free.' },
  { id: 'gettysburg', y: 1863, tone: 'neutral', text: 'Three days at Gettysburg, in Pennsylvania. Fifty thousand men killed, wounded or missing. Vicksburg has fallen the same week.' },
  { id: 'sandcreek', y: 1864, tone: 'bad', text: 'Colorado volunteers attacked a peaceful Cheyenne and Arapaho camp at Sand Creek and killed more than a hundred and fifty people, most of them women, children and old men.' },
  { id: 'surrender', y: 1865, tone: 'good', text: 'Lee has surrendered at Appomattox. Five days later the President was shot at Ford’s Theatre. The Thirteenth Amendment ends slavery.' },
  { id: 'chisholm', y: 1867, tone: 'good', text: 'Longhorns are being driven north from Texas up the Chisholm Trail to the railroad at Abilene, Kansas.' },
  { id: 'spike', y: 1869, tone: 'good', fx: 'railroad', text: 'The golden spike at Promontory Summit: the railroads from east and west have met. Chinese crews built the Central Pacific over the Sierra; Irish crews the Union Pacific across the plains.' },
  { id: 'wyoming', y: 1869, tone: 'good', fx: 'wyoming', text: 'Wyoming Territory has given women the vote — the first anywhere in the country.' },
  { id: 'fifteenth', y: 1870, tone: 'good', text: 'The Fifteenth Amendment: no man may be denied the vote because of his race.' },
  { id: 'panic1873', y: 1873, tone: 'bad', fx: 'panic', text: 'The Panic of 1873: Jay Cooke’s bank has failed, and the country is in a depression that will last years.' },
  { id: 'blackhills', y: 1874, tone: 'neutral', text: 'Gold in the Black Hills of Dakota — land promised to the Lakota by treaty for ever. The miners are going in anyway.' },
  { id: 'littlebighorn', y: 1876, tone: 'neutral', text: 'Custer and more than two hundred men of the Seventh Cavalry are dead at the Little Bighorn, against the Lakota and Cheyenne of Sitting Bull and Crazy Horse.' },
  { id: 'strike1877', y: 1877, tone: 'bad', text: 'The railroad workers have struck from Baltimore to St. Louis, and the army has been called out.' },
  { id: 'okcorral', y: 1881, tone: 'neutral', text: 'A gunfight near the O.K. Corral in Tombstone: the Earps and Doc Holliday against the Clantons and McLaurys. Thirty seconds, three dead.' },
  { id: 'exclusion', y: 1882, tone: 'bad', fx: 'exclusion', text: 'The Chinese Exclusion Act: no more Chinese labourers may come to the United States, and those already here can never become citizens.' },
  { id: 'winter1886', y: 1886, tone: 'bad', text: 'The Big Die-Up: a winter so hard that the cattle froze standing up on the open range. Ranchers who had thousands of head have hundreds.' },
  { id: 'dawes', y: 1887, tone: 'bad', text: 'The Dawes Act is breaking up the reservations into family allotments — and selling the “surplus” to settlers.' },
  { id: 'landrun', y: 1889, tone: 'neutral', fx: 'landrun', text: 'At noon on April 22nd a cannon fired, and fifty thousand people raced into the Unassigned Lands of Oklahoma to stake claims.' },
  { id: 'woundedknee', y: 1890, tone: 'bad', text: 'At Wounded Knee Creek, the Seventh Cavalry killed some three hundred Lakota — men, women and children. The census says there is no frontier any more.' },
  { id: 'panic1893', y: 1893, tone: 'bad', fx: 'panic', text: 'The Panic of 1893: banks failing, railroads bankrupt, and one man in five out of work.' },
  { id: 'colorado', y: 1893, tone: 'good', fx: 'wyoming', text: 'Colorado has given women the vote.' },
  { id: 'klondike', y: 1897, tone: 'good', text: 'Gold in the Klondike, in Canada. The steamers are leaving Seattle packed to the rails.' },
  { id: 'spanish', y: 1898, tone: 'neutral', fx: 'war', text: 'War with Spain over Cuba. Colonel Roosevelt has raised a regiment of cowboys and college men — the Rough Riders.' },
  { id: 'earthquake', y: 1906, tone: 'bad', text: 'San Francisco has been destroyed by an earthquake, and the fire after it.' },
  { id: 'nineteenth', y: 1920, tone: 'good', fx: 'suffrage', text: 'The Nineteenth Amendment: women everywhere in the country may vote.' },
];

export interface WestWar { id: string; from: number; to: number; name: string; where: string; card: string; won: boolean; deadly?: number }
export const WEST_WARS: WestWar[] = [
  { id: 'wilsons', from: 1861, to: 1861, name: 'The war in Missouri', where: 'Wilson’s Creek', card: 'missouri', won: false, deadly: 1.5 },
  { id: 'shiloh', from: 1862, to: 1862, name: 'The war in the West', where: 'Shiloh', card: 'shiloh', won: true, deadly: 2 },
  { id: 'gettysburg', from: 1863, to: 1863, name: 'The Civil War', where: 'Gettysburg', card: 'gettysburg', won: true, deadly: 2.5 },
  { id: 'atlanta', from: 1864, to: 1865, name: 'The Civil War', where: 'Atlanta and the march to the sea', card: 'atlanta', won: true, deadly: 1.5 },
  { id: 'cuba', from: 1898, to: 1898, name: 'The war with Spain', where: 'Santiago de Cuba', card: 'cuba', won: true },
];
export function westWarIn(y: number): WestWar | undefined { return WEST_WARS.find((w) => y >= w.from && y <= w.to); }

export interface WestTrade { id: string; name: string; desc: string; pay: number; who: 'men' | 'women' | 'any'; min?: number; from?: number; region?: WestRegion[] }
/** Yearly earnings in dollars for an ordinary practitioner. */
export const WEST_TRADES: WestTrade[] = [
  { id: 'farmer', name: 'Farmer', pay: 260, who: 'any', desc: 'Corn, wheat, hogs and a kitchen garden, and the weather to fight.' },
  { id: 'laborer', name: 'Labourer', pay: 300, who: 'men', desc: 'A dollar a day on the levee, in the yards, or digging whatever needs digging.' },
  { id: 'blacksmith', name: 'Blacksmith', pay: 450, who: 'men', desc: 'Shoes for horses and oxen, tyres for wagons, and every broken thing in town.' },
  { id: 'carpenter', name: 'Carpenter', pay: 420, who: 'men', desc: 'New towns go up in a summer, and burn down in a night.' },
  { id: 'freighter', name: 'Freighter', pay: 400, who: 'men', desc: 'Ox teams and wagons hauling everything a town needs across the plains.' },
  { id: 'boarding', name: 'Boarding-house keeper', pay: 380, who: 'any', desc: 'Beds, meals and laundry for single men, at a price.' },
  { id: 'laundry', name: 'Laundry', pay: 320, who: 'any', desc: 'In a mining town, washing is worth more than gold dust.' },
  { id: 'seamstress', name: 'Seamstress', pay: 200, who: 'women', desc: 'Dresses, shirts and mending.' },
  { id: 'teacher', name: 'Schoolteacher', pay: 250, who: 'any', min: 50, desc: 'A one-room school, twenty children of every age, and boarding round with their families.' },
  { id: 'saloon', name: 'Saloon keeper', pay: 700, who: 'any', desc: 'Whiskey, cards and a piano, and trouble at closing time.' },
  { id: 'store', name: 'Storekeeper', pay: 800, who: 'any', desc: 'Flour, nails, calico and coffee, all on credit until the harvest.' },
  { id: 'cowboy', name: 'Cowboy', pay: 360, who: 'men', from: 1866, desc: 'Thirty dollars a month and found, riding drag behind three thousand longhorns.' },
  { id: 'railroad', name: 'Railroad worker', pay: 420, who: 'men', from: 1863, desc: 'Grading, ties and rails, a mile a day across the plains.' },
];
export const WEST_TRADE_BY_ID: Record<string, WestTrade> = Object.fromEntries(WEST_TRADES.map((t) => [t.id, t]));

export interface WestRank { id: string; title: string; pay: number; standing: number; smarts?: number }
export const WEST_ARMY: WestRank[] = [
  { id: 'private', title: 'Private', pay: 156, standing: 0 },
  { id: 'corporal', title: 'Corporal', pay: 180, standing: 10 },
  { id: 'sergeant', title: 'Sergeant', pay: 204, standing: 25 },
  { id: 'lieutenant', title: 'Lieutenant', pay: 1260, standing: 40 },
  { id: 'captain', title: 'Captain', pay: 1400, standing: 55 },
];
export const WEST_LAW: WestRank[] = [
  { id: 'deputy', title: 'Deputy sheriff', pay: 500, standing: 20 },
  { id: 'sheriff', title: 'County sheriff', pay: 900, standing: 40, smarts: 45 },
  { id: 'marshal', title: 'United States Marshal', pay: 2000, standing: 60, smarts: 52 },
];

/** A quarter-section of improved land: about $60 a year clear; about $400 to buy (more as the country fills). */
export const LAND_YIELD = 60;
export const LAND_PRICE = 400;
export const TRAIL_COST = 200;
