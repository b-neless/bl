// St Petersburg from 1861: the year the serfs were freed. The capital of an
// empire of estates — peasants, townsfolk, merchants, clergy and nobles — with
// the Table of Ranks for anyone who would serve, the factories of the Vyborg
// side, and students reading forbidden books. Ahead: the reforms, the bombs, the
// pogroms, the war with Japan, Bloody Sunday and the Duma, the Great War, the
// revolutions of 1917, the civil war, the Five-Year Plans and the Terror, the
// siege, and victory. Money: rubles of a hundred kopecks. A factory hand earned
// about a hundred and eighty rubles a year in the 1860s.

export const RUB = (n: number): number => Math.round(n * 100);
export const RU_START = 1861;
export const RU_C = 'petersburg1861';

export type RuClass = 'peasant' | 'townsman' | 'merchant' | 'clergy' | 'noble';
export const RU_CLASS_NAME: Record<RuClass, string> = {
  peasant: 'A peasant family — serfs until this spring, an allotment in a village near Novgorod',
  townsman: 'A townsman’s family — artisans and small traders, a room on the Vyborg side',
  merchant: 'A merchant family — a shop in the Gostiny Dvor and a seat in the second guild',
  clergy: 'A priest’s family — a parish, a seminary education, and a name from a church feast',
  noble: 'A noble family — an estate in the provinces, a house on the Fontanka, and a hundred serfs until this spring',
};
export type RuFaith = 'orthodox' | 'jewish' | 'lutheran' | 'catholic';
export const RU_FAITH_NAME: Record<RuFaith, string> = { orthodox: 'Russian Orthodox', jewish: 'Jewish', lutheran: 'Lutheran (a Baltic German family)', catholic: 'Catholic (a Polish family)' };
/** The capital's name changed with the times. */
export function cityName(y: number): string { return y >= 1924 ? 'Leningrad' : y >= 1914 ? 'Petrograd' : 'St Petersburg'; }

export const RULERS: { name: string; from: number }[] = [
  { name: 'Tsar Alexander II', from: 1861 }, { name: 'Tsar Alexander III', from: 1881 }, { name: 'Tsar Nicholas II', from: 1894 }, { name: 'the Provisional Government', from: 1917 },
  { name: 'Lenin', from: 1918 }, { name: 'Stalin', from: 1924 }, { name: 'Khrushchev', from: 1953 },
];
export function rulerOf(y: number): string { let n = RULERS[0]!.name; for (const p of RULERS) if (y >= p.from) n = p.name; return n; }
export const DUMA_ELECTIONS = [1906, 1907, 1912, 1917];

export type RuFx = 'emancipation' | 'conscription' | 'regicide' | 'pogrom' | 'mayLaws' | 'famine' | 'war' | 'peace' | 'bloodysunday' | 'duma' | 'february' | 'october' | 'civilwar' | 'nep' | 'collectivize' | 'terror' | 'siege' | 'siegeend' | 'victory';
export interface RuChronicle { id: string; y: number; text: string; tone: 'good' | 'bad' | 'neutral'; fx?: RuFx }
export const RU_CHRONICLE: RuChronicle[] = [
  { id: 'emancipation', y: 1861, tone: 'good', fx: 'emancipation', text: 'The Tsar’s manifesto has been read in every church: the serfs are free. They must pay for their land — forty-nine years of redemption payments — and the commune decides who farms what.' },
  { id: 'fires', y: 1862, tone: 'bad', text: 'Fires all over the capital in May. The Apraksin market burned to the ground. People blame the students, or the Poles.' },
  { id: 'poland', y: 1863, tone: 'bad', text: 'Poland has risen against Russian rule. The rising is being crushed, its leaders hanged.' },
  { id: 'courts', y: 1864, tone: 'good', text: 'New courts with juries and lawyers, open to the public; and zemstvos, elected councils, in the provinces to build schools and hospitals.' },
  { id: 'karakozov', y: 1866, tone: 'bad', text: 'A student named Karakozov fired at the Tsar by the gates of the Summer Garden — and missed.' },
  { id: 'mendeleev', y: 1869, tone: 'good', text: 'Professor Mendeleev of the university has arranged the elements in a table by their weights, and left gaps for the ones nobody has found yet.' },
  { id: 'narod', y: 1874, tone: 'neutral', fx: 'conscription', text: 'Every man of twenty must now be ready to serve six years in the army, noble or peasant, chosen by lot — with time off for schooling. This summer, hundreds of students have gone “to the people” in the villages to preach revolution. The peasants handed many of them to the police.' },
  { id: 'turkey', y: 1877, tone: 'neutral', fx: 'war', text: 'War with Turkey, to free the Bulgarians.' },
  { id: 'zasulich', y: 1878, tone: 'neutral', text: 'Vera Zasulich shot the governor of the capital for having a prisoner flogged — and a jury has acquitted her. The crowd outside carried her off on their shoulders.' },
  { id: 'regicide', y: 1881, tone: 'bad', fx: 'regicide', text: 'On March 1st, on the Catherine Canal, the People’s Will threw two bombs at the Tsar’s carriage. Alexander II, who freed the serfs, is dead. His son will undo what he can of the reforms.' },
  { id: 'pogroms', y: 1881, tone: 'bad', fx: 'pogrom', text: 'Pogroms in the south: in Elisavetgrad, Kiev, Odessa and hundreds of towns, mobs are attacking Jewish homes and shops, and the police do little to stop them.' },
  { id: 'maylaws', y: 1882, tone: 'bad', fx: 'mayLaws', text: 'The May Laws: Jews may no longer settle in the villages, even within the Pale. A great emigration to America has begun.' },
  { id: 'ulyanov', y: 1887, tone: 'bad', text: 'Five students were hanged at Schlüsselburg for plotting to kill the Tsar. One was Alexander Ulyanov; he has a younger brother named Vladimir. The universities may admit only a few Jews now.' },
  { id: 'famine', y: 1891, tone: 'bad', fx: 'famine', text: 'Famine on the Volga: the harvest failed, and hundreds of thousands are dying of hunger and cholera. Tolstoy is running soup kitchens.' },
  { id: 'nicholas', y: 1894, tone: 'neutral', text: 'Alexander III has died. Nicholas II is Tsar. He calls hopes of a constitution “senseless dreams”.' },
  { id: 'khodynka', y: 1896, tone: 'bad', text: 'At the coronation fair on Khodynka field in Moscow, the crowd stampeded for free gifts. More than a thousand were trampled to death. The Tsar went to the French ambassador’s ball that night.' },
  { id: 'kishinev', y: 1903, tone: 'bad', fx: 'pogrom', text: 'A pogrom in Kishinev at Easter: forty-nine Jews killed, while the police watched for two days.' },
  { id: 'japan', y: 1904, tone: 'bad', fx: 'war', text: 'Japan has attacked the fleet at Port Arthur. War in Manchuria.' },
  { id: 'bloodysunday', y: 1905, tone: 'bad', fx: 'bloodysunday', text: 'Bloody Sunday, January 9th: Father Gapon led a hundred thousand workers with icons and petitions to the Winter Palace, to ask the Tsar for help. The Guards fired into the crowd. Strikes, mutinies and risings have followed all year. In October, the Tsar promised a parliament: the Duma.' },
  { id: 'duma', y: 1906, tone: 'neutral', fx: 'duma', text: 'The first State Duma has met in the Tauride Palace. The Tsar dissolved it after ten weeks. Stolypin, the new prime minister, is breaking up the communes and hanging rebels — “Stolypin’s neckties”.' },
  { id: 'stolypin', y: 1911, tone: 'neutral', text: 'Stolypin has been shot dead at the opera in Kiev, in front of the Tsar.' },
  { id: 'lena', y: 1912, tone: 'bad', text: 'At the Lena goldfields in Siberia, troops fired on striking miners and killed more than a hundred and fifty.' },
  { id: 'greatwar', y: 1914, tone: 'neutral', fx: 'war', text: 'War with Germany and Austria. Saint Petersburg has a German-sounding name; from now on it is Petrograd. Vodka is forbidden for the duration.' },
  { id: 'rasputin', y: 1916, tone: 'neutral', text: 'Rasputin, the holy man who heals the Tsarevich and advises the Tsarina, has been murdered by noblemen in the Yusupov palace and pushed under the ice of the Neva.' },
  { id: 'february', y: 1917, tone: 'good', fx: 'february', text: 'February: women queuing for bread on International Women’s Day started it; the soldiers refused to fire; in a week the Tsar had abdicated. A Provisional Government rules — beside the Soviet of workers and soldiers. Every man and woman will vote for a Constituent Assembly.' },
  { id: 'october', y: 1917, tone: 'neutral', fx: 'october', text: 'October 25th: the Bolsheviks have seized the Winter Palace. Lenin’s decrees: land to the peasants, peace, the banks nationalised, ranks and estates abolished.' },
  { id: 'civilwar', y: 1918, tone: 'bad', fx: 'civilwar', text: 'Civil war between the Reds and the Whites. The capital has moved to Moscow. The former Tsar and his family have been shot in Yekaterinburg. The Cheka has declared the Red Terror. In Petrograd, people are eating horses and burning furniture.' },
  { id: 'kronstadt', y: 1921, tone: 'neutral', fx: 'nep', text: 'The sailors of Kronstadt — heroes of 1917 — rose for “soviets without Bolsheviks” and were crushed across the ice. Lenin has brought back private trade: the New Economic Policy.' },
  { id: 'leningrad', y: 1924, tone: 'neutral', text: 'Lenin is dead. Petrograd is renamed Leningrad.' },
  { id: 'plan', y: 1928, tone: 'neutral', text: 'The first Five-Year Plan: steel, tractors, power stations, built at any cost. Private trade is finished.' },
  { id: 'collectivize', y: 1930, tone: 'bad', fx: 'collectivize', text: 'The villages are being forced into collective farms. Peasants called kulaks are being shot or deported with their families to the north and Siberia.' },
  { id: 'holodomor', y: 1933, tone: 'bad', text: 'Famine in Ukraine, the Kuban and Kazakhstan, while grain is exported: millions are dead. The newspapers say nothing.' },
  { id: 'kirov', y: 1934, tone: 'bad', text: 'Sergei Kirov, the Party chief of Leningrad, has been shot dead in the Smolny. Thousands of “former people” — nobles, priests, officers’ widows — are being deported from the city.' },
  { id: 'terror', y: 1937, tone: 'bad', fx: 'terror', text: 'The Great Terror: arrests at night, the “black ravens” in the street, confessions, show trials. Generals, Party secretaries, engineers, poets, workers: hundreds of thousands shot, more sent to the camps.' },
  { id: 'winterwar', y: 1939, tone: 'neutral', fx: 'war', text: 'War with Finland, across the frozen lakes north of the city.' },
  { id: 'barbarossa', y: 1941, tone: 'bad', fx: 'siege', text: 'Germany has invaded. By September Leningrad is surrounded. The bread ration is a hundred and twenty-five grams a day, half of it sawdust. People are dying in the streets this winter.' },
  { id: 'roadoflife', y: 1942, tone: 'neutral', text: 'The Road of Life: trucks across the ice of Lake Ladoga, bringing flour in and children out. Shostakovich’s Seventh Symphony was played in the besieged city and broadcast over loudspeakers at the German lines.' },
  { id: 'siegeend', y: 1944, tone: 'good', fx: 'siegeend', text: 'January 27th: the siege is broken after eight hundred and seventy-two days. Fireworks over the Neva. A million people of Leningrad are dead.' },
  { id: 'victory', y: 1945, tone: 'good', fx: 'victory', text: 'Victory! The Red Army is in Berlin, and a red flag flies over the Reichstag. Twenty-seven million Soviet people are dead.' },
  { id: 'affair', y: 1949, tone: 'bad', text: 'The Leningrad Affair: the city’s Party leaders, heroes of the siege, have been arrested and shot.' },
  { id: 'stalin', y: 1953, tone: 'neutral', text: 'Stalin is dead. Crowds wept in the streets.' },
];

export interface RuWar { id: string; from: number; to: number; name: string; where: string; card: string; won: boolean; deadly?: number }
export const RU_WARS: RuWar[] = [
  { id: 'shipka', from: 1877, to: 1878, name: 'The war with Turkey', where: 'the Shipka Pass', card: 'shipka', won: true, deadly: 1.5 },
  { id: 'liaoyang', from: 1904, to: 1904, name: 'The war with Japan', where: 'Liaoyang', card: 'liaoyang', won: false },
  { id: 'mukden', from: 1905, to: 1905, name: 'The war with Japan', where: 'Mukden', card: 'mukden', won: false, deadly: 1.5 },
  { id: 'tannenberg', from: 1914, to: 1914, name: 'The Great War', where: 'East Prussia', card: 'tannenberg', won: false, deadly: 2.5 },
  { id: 'retreat', from: 1915, to: 1915, name: 'The Great War', where: 'Poland', card: 'retreat', won: false, deadly: 2 },
  { id: 'brusilov', from: 1916, to: 1917, name: 'The Great War', where: 'Galicia', card: 'brusilov', won: true, deadly: 2 },
  { id: 'perekop', from: 1918, to: 1920, name: 'The Civil War', where: 'the Crimea', card: 'perekop', won: true, deadly: 1.5 },
  { id: 'winterwar', from: 1939, to: 1940, name: 'The Winter War', where: 'the Karelian Isthmus', card: 'winterwar', won: true, deadly: 2 },
  { id: 'leningrad', from: 1941, to: 1943, name: 'The Great Patriotic War', where: 'the Leningrad front', card: 'leningrad', won: true, deadly: 2.5 },
  { id: 'bagration', from: 1944, to: 1944, name: 'The Great Patriotic War', where: 'Belorussia', card: 'bagration', won: true, deadly: 1.5 },
  { id: 'berlin', from: 1945, to: 1945, name: 'The Great Patriotic War', where: 'Berlin', card: 'berlin', won: true, deadly: 1.5 },
];
export function ruWarIn(y: number): RuWar | undefined { return RU_WARS.find((w) => y >= w.from && y <= w.to); }

export interface RuTrade { id: string; name: string; desc: string; pay: number; who: 'men' | 'women' | 'any'; min?: number; from?: number; until?: number; degree?: boolean; abroad?: boolean; village?: boolean; cls?: RuClass }
/** Yearly earnings in rubles at the prices of the 1860s–80s (for servants, counting their board). */
export const RU_TRADES: RuTrade[] = [
  { id: 'farmer', name: 'Peasant farmer', pay: 50, who: 'any', village: true, desc: 'Rye, oats and flax on the commune’s strips, and the redemption payments every autumn.' },
  { id: 'otkhodnik', name: 'Seasonal labourer', pay: 120, who: 'men', desc: 'Off to the city every spring from the village: building sites, barges, the docks.' },
  { id: 'factory', name: 'Factory hand', pay: 180, who: 'any', desc: 'The Putilov works, the Nevsky thread mill, the tobacco factories: twelve hours a day, fines for everything, a bunk in the barracks.' },
  { id: 'cabman', name: 'Cabman', pay: 160, who: 'men', desc: 'A sledge in winter, a droshky in summer, and the Nevsky Prospekt end to end.' },
  { id: 'dvornik', name: 'Yard-keeper', pay: 130, who: 'men', desc: 'Sweeping the courtyard, chopping wood, locking the gate at night — and reporting the tenants to the police.' },
  { id: 'seamstress', name: 'Seamstress', pay: 110, who: 'women', desc: 'A workroom off the Nevsky, sewing for the fashionable shops.' },
  { id: 'servant', name: 'Servant', pay: 120, who: 'any', desc: 'Cook, maid or footman in a house on the Fontanka.' },
  { id: 'shopman', name: 'Shop assistant', pay: 150, who: 'men', desc: 'Behind the counter in the Gostiny Dvor, from boy to senior clerk.' },
  { id: 'carpenter', name: 'Carpenter', pay: 200, who: 'men', desc: 'The city is always building.' },
  { id: 'trader', name: 'Merchant', pay: 400, who: 'any', desc: 'Grain, timber, cloth or tea, bought in the provinces and sold in the capital.' },
  { id: 'priest', name: 'Priest', pay: 300, who: 'men', min: 45, cls: 'clergy', desc: 'A parish, the liturgy, baptisms and burials — and a wife chosen before ordination.' },
  { id: 'teacher', name: 'Schoolteacher', pay: 250, who: 'any', min: 50, desc: 'A gymnasium, or a zemstvo school in the provinces.' },
  { id: 'clerk', name: 'Office clerk', pay: 200, who: 'men', min: 45, desc: 'A desk in a bank or a railway company’s offices.' },
  { id: 'feldsher', name: 'Medical assistant', pay: 220, who: 'any', min: 50, from: 1872, desc: 'A feldsher: a village’s only medicine for thirty miles.' },
  { id: 'typist', name: 'Typist', pay: 180, who: 'women', min: 45, from: 1890, desc: 'The new machines, in a ministry or a bank.' },
  { id: 'journalist', name: 'Journalist', pay: 400, who: 'any', min: 55, desc: 'The thick journals and the daily papers — and the censor.' },
  { id: 'doctor', name: 'Doctor', pay: 900, who: 'any', min: 65, degree: true, desc: 'A practice, a zemstvo hospital, or a professorship.' },
  { id: 'lawyer', name: 'Barrister', pay: 1500, who: 'men', min: 60, degree: true, from: 1864, desc: 'The new courts with juries: the great orators of the day.' },
  { id: 'engineer', name: 'Engineer', pay: 1200, who: 'any', min: 60, degree: true, desc: 'Railways, bridges, steel and power.' },
  { id: 'sweatshop', name: 'Garment worker in New York', pay: 450, who: 'any', abroad: true, desc: 'A sweatshop on the Lower East Side.' },
];
export const RU_TRADE_BY_ID: Record<string, RuTrade> = Object.fromEntries(RU_TRADES.map((t) => [t.id, t]));

export interface RuRank { id: string; title: string; soviet?: string; pay: number; standing: number; smarts?: number }
export type RuTrack = 'army' | 'chin' | 'duma' | 'party';
export const RU_TRACKS: Record<RuTrack, RuRank[]> = {
  army: [
    { id: 'soldier', title: 'Private', soviet: 'Red Army man', pay: 10, standing: 0 },
    { id: 'corporal', title: 'Corporal', pay: 20, standing: 10 },
    { id: 'sergeant', title: 'Sergeant-major', pay: 40, standing: 25 },
    { id: 'ensign', title: 'Ensign', soviet: 'Lieutenant', pay: 400, standing: 30, smarts: 50 },
    { id: 'captain', title: 'Captain', pay: 900, standing: 45, smarts: 52 },
    { id: 'colonel', title: 'Colonel', pay: 2000, standing: 60, smarts: 55 },
    { id: 'general', title: 'General', pay: 5000, standing: 80, smarts: 58 },
  ],
  chin: [
    { id: 'registrar', title: 'Collegiate Registrar', pay: 250, standing: 0 },
    { id: 'titular', title: 'Titular Counsellor', pay: 600, standing: 25, smarts: 48 },
    { id: 'assessor', title: 'Collegiate Assessor', pay: 900, standing: 40, smarts: 50 },
    { id: 'state', title: 'State Counsellor', pay: 2500, standing: 55, smarts: 55 },
    { id: 'actual', title: 'Actual State Counsellor', pay: 4000, standing: 70, smarts: 58 },
    { id: 'minister', title: 'Minister', pay: 15000, standing: 85, smarts: 60 },
  ],
  duma: [
    { id: 'deputy', title: 'Deputy of the State Duma', pay: 2500, standing: 0 },
    { id: 'leader', title: 'Leader of a Duma party', pay: 3500, standing: 65, smarts: 55 },
  ],
  party: [
    { id: 'member', title: 'Party member', pay: 600, standing: 0 },
    { id: 'raikom', title: 'District Party secretary', pay: 1500, standing: 35, smarts: 50 },
    { id: 'obkom', title: 'Regional Party secretary', pay: 4000, standing: 60, smarts: 55 },
    { id: 'cc', title: 'Member of the Central Committee', pay: 8000, standing: 85, smarts: 58 },
  ],
};

/** Prices against the 1860s: steady until the Great War, then the collapse, then the Soviet ruble. */
export function priceLevel(y: number): number {
  if (y < 1891) return 1;
  if (y <= 1913) return 1.2;
  const t: Record<number, number> = { 1914: 1.3, 1915: 1.8, 1916: 3, 1917: 8, 1918: 10, 1919: 10, 1920: 10, 1921: 10 };
  return t[y] ?? 10;
}
/** An allotment of commune land (a desyatina, about a hectare): about 8 rubles a year clear, before the redemption payments. */
export const LAND_YIELD = 8;
export const KEEP_ADULT = 55;
export const PASSAGE = 120;
export const UNIVERSITY = 200;
/** Russian surnames change with gender. */
export function gendered(last: string, female: boolean): string {
  if (!female) return last;
  if (/(ov|ev|ёv|in|yn)$/.test(last)) return `${last}a`;
  if (/sky$/.test(last)) return last.replace(/sky$/, 'skaya');
  if (/skiy$/.test(last)) return last.replace(/skiy$/, 'skaya');
  if (/ski$/.test(last)) return last.replace(/ski$/, 'ska');
  return last;
}
