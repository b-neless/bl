// Istanbul from 1850: the capital of the Ottoman Empire in the age of reform,
// the Tanzimat. A city of wooden houses that burn, of mosques and churches and
// synagogues side by side, of porters, boatmen, bankers and pashas — Muslims,
// Greeks, Armenians and Jews, each community (millet) with its own schools,
// courts and quarters. Ahead: the Crimean War, the constitution, Abdülhamid,
// the Young Turks, the Balkan Wars, the Great War and what was done to the
// Armenians, the occupation, and the Republic. Money: the kuruş (piastre), a
// hundred to the lira. A porter earned about twenty lira a year.

export const LIRA = (n: number): number => Math.round(n * 100);
export const OT_START = 1850;
export const OT_C = 'istanbul1850';

export type OtClass = 'porter' | 'artisan' | 'merchant' | 'official' | 'grandee';
export const OT_CLASS_NAME: Record<OtClass, string> = {
  porter: 'A labouring family — porters and boatmen, one room in a wooden house',
  artisan: 'A craftsman’s family — a guild, a workshop and a shop in the market',
  merchant: 'A merchant family — a shop in the Grand Bazaar and goods from Bursa to Marseille',
  official: 'A scribe’s family — a clerk of the Sublime Porte, pen and inkwell',
  grandee: 'A great household — a mansion on the Bosphorus, servants and a place near the palace',
};
export type OtMillet = 'muslim' | 'greek' | 'armenian' | 'jewish';
export const OT_MILLET_NAME: Record<OtMillet, string> = { muslim: 'Muslim', greek: 'Greek Orthodox', armenian: 'Armenian', jewish: 'Jewish' };
export const OT_HOOD: Record<OtMillet, string> = { muslim: 'Fatih', greek: 'Fener', armenian: 'Kumkapı', jewish: 'Balat' };
export const OT_GRAND_HOOD: Record<OtMillet, string> = { muslim: 'Kandilli, on the Bosphorus', greek: 'Pera', armenian: 'Pera', jewish: 'Galata' };

export const RULERS: { name: string; from: number }[] = [
  { name: 'Sultan Abdülmecid', from: 1850 }, { name: 'Sultan Abdülaziz', from: 1861 }, { name: 'Sultan Abdülhamid II', from: 1876 }, { name: 'Sultan Mehmed V', from: 1909 },
  { name: 'Sultan Mehmed VI', from: 1918 }, { name: 'President Mustafa Kemal', from: 1923 }, { name: 'President İnönü', from: 1938 }, { name: 'President Bayar', from: 1950 },
];
export function rulerOf(y: number): string { let n = RULERS[0]!.name; for (const p of RULERS) if (y >= p.from) n = p.name; return n; }
export const ELECTIONS = [1877, 1908, 1912, 1914, 1919, 1923, 1927, 1931, 1935, 1939, 1943, 1946, 1950];

export type OtFx = 'war' | 'peace' | 'reform' | 'bankrupt' | 'fire' | 'massacre1896' | 'hurriyet' | 'conscriptall' | 'genocide' | 'occupation' | 'republic' | 'exchange' | 'varlik' | 'pogrom' | 'surnames' | 'womenvote' | 'famine';
export interface OtChronicle { id: string; y: number; text: string; tone: 'good' | 'bad' | 'neutral'; fx?: OtFx }
export const OT_CHRONICLE: OtChronicle[] = [
  { id: 'tanzimat', y: 1850, tone: 'neutral', text: 'The reforms of the Tanzimat go on: new courts, new schools, a new army on the European model. On the Bosphorus, the Sultan is building a palace of marble at Dolmabahçe.' },
  { id: 'crimea', y: 1853, tone: 'neutral', fx: 'war', text: 'War with Russia, over the Holy Places and the Danube. In November, the Russian fleet destroyed the Ottoman squadron at Sinop.' },
  { id: 'scutari', y: 1854, tone: 'neutral', text: 'Britain and France have come into the war on the Sultan’s side. Their wounded fill the Selimiye barracks at Üsküdar, where an English lady named Nightingale walks the wards at night with a lamp.' },
  { id: 'kars', y: 1855, tone: 'neutral', text: 'Kars has held for months against the Russians, until hunger made the garrison surrender. Sevastopol has fallen to the allies.' },
  { id: 'islahat', y: 1856, tone: 'good', fx: 'reform', text: 'The Reform Edict: Muslims, Christians and Jews are equal subjects of the Sultan. The poll tax on non-Muslims is abolished; instead they pay a tax to be excused from military service.' },
  { id: 'tercuman', y: 1860, tone: 'good', text: 'A newspaper in Turkish, owned by Turks: the Tercüman-ı Ahval. The coffeehouses read it aloud.' },
  { id: 'abdulaziz', y: 1861, tone: 'neutral', text: 'Sultan Abdülmecid has died. His brother Abdülaziz is Sultan.' },
  { id: 'ottobank', y: 1863, tone: 'neutral', text: 'The Imperial Ottoman Bank has opened in Galata, with French and British money.' },
  { id: 'hocapasa', y: 1865, tone: 'bad', fx: 'fire', text: 'The great fire of Hocapaşa burned for thirty hours, from the Golden Horn to the Sea of Marmara.' },
  { id: 'pera', y: 1870, tone: 'bad', fx: 'fire', text: 'The great fire of Pera: three thousand buildings in six hours, and hundreds dead.' },
  { id: 'tram', y: 1871, tone: 'good', text: 'Horse trams are running from Galata to Beşiktaş — with a curtained section for women.' },
  { id: 'tunel', y: 1875, tone: 'good', text: 'The Tünel, an underground railway up the hill from Karaköy to Pera — only the second in the world after London’s.' },
  { id: 'bankrupt', y: 1875, tone: 'bad', fx: 'bankrupt', text: 'The treasury cannot pay its debts. Salaries are months late, and the bonds held by Europe’s small savers are worth half what they were.' },
  { id: 'constitution', y: 1876, tone: 'good', text: 'A year of three sultans: Abdülaziz deposed and dead within days, Murad V deposed for madness, and Abdülhamid II girded with the sword of Osman. In December he proclaimed a constitution and a parliament.' },
  { id: 'russia1877', y: 1877, tone: 'neutral', fx: 'war', text: 'The first Ottoman parliament has met — Muslims, Christians and Jews together. In April, Russia declared war. At Plevna, Osman Pasha is holding the Russians off behind earthworks.' },
  { id: 'stefano', y: 1878, tone: 'bad', fx: 'peace', text: 'The Russians are at San Stefano, a day’s walk from the walls. The Sultan has closed the parliament. Refugees from the Balkans — hundreds of thousands of Muslims driven from Bulgaria — are camped in the mosques and courtyards of the city.' },
  { id: 'debt', y: 1881, tone: 'bad', text: 'The Ottoman Public Debt Administration: European creditors now collect the empire’s taxes on salt, silk, tobacco and fishing themselves.' },
  { id: 'regie', y: 1884, tone: 'neutral', text: 'The tobacco monopoly, the Régie, has opened its great factory at Cibali. Thousands of women roll cigarettes there.' },
  { id: 'orient', y: 1889, tone: 'good', text: 'The Orient Express now runs straight from Paris to Constantinople.' },
  { id: 'quake1894', y: 1894, tone: 'bad', text: 'A great earthquake: the domes of the Grand Bazaar fell in, and the minarets of a dozen mosques.' },
  { id: 'massacre1896', y: 1896, tone: 'bad', fx: 'massacre1896', text: 'Armenian revolutionaries seized the Ottoman Bank in Galata, demanding reforms. For two days afterwards, mobs armed with clubs went through the city killing Armenians, while the police and soldiers looked on. Thousands died. For two years there have been massacres of Armenians in the eastern provinces.' },
  { id: 'greece1897', y: 1897, tone: 'neutral', fx: 'war', text: 'War with Greece, over Crete. The army has won at Domokos in a month.' },
  { id: 'darulfunun', y: 1900, tone: 'good', text: 'The university, the Darülfünun, has opened its doors again.' },
  { id: 'yildiz', y: 1905, tone: 'bad', text: 'A bomb in a carriage outside the Yıldız mosque at Friday prayers, meant for the Sultan. He was late, and lived; twenty-six bystanders did not.' },
  { id: 'hurriyet', y: 1908, tone: 'good', fx: 'hurriyet', text: 'Liberty! The Young Turks in Macedonia have forced the Sultan to restore the constitution. Censorship is gone. In the streets, imams, priests and rabbis embrace, and everyone is wearing ribbons of red and white.' },
  { id: 'march31', y: 1909, tone: 'neutral', fx: 'conscriptall', text: 'A mutiny in the capital for the old order was put down by the Action Army from Salonica. Abdülhamid has been deposed and sent into exile. From now on, Christians and Jews are conscripted like Muslims.' },
  { id: 'libya', y: 1911, tone: 'bad', text: 'Italy has invaded Libya.' },
  { id: 'balkan', y: 1912, tone: 'bad', fx: 'war', text: 'War with Bulgaria, Serbia, Greece and Montenegro. In six weeks the Bulgarians are at the lines of Çatalca, forty kilometres from the city, and cholera is in the mosques full of refugees.' },
  { id: 'babiali', y: 1913, tone: 'neutral', text: 'Enver Bey and the Committee of Union and Progress have stormed the Sublime Porte and shot the minister of war. Edirne has been retaken.' },
  { id: 'greatwar', y: 1914, tone: 'bad', fx: 'war', text: 'The empire has gone to war on the side of Germany. In the snow of Sarıkamış, Enver Pasha’s winter offensive against the Russians has frozen to death most of an army.' },
  { id: 'canakkale', y: 1915, tone: 'neutral', text: 'The British and French fleets were turned back from the Dardanelles in March. In April they landed on the Gallipoli peninsula, and a lieutenant colonel named Mustafa Kemal has held them on the ridges.' },
  { id: 'genocide', y: 1915, tone: 'bad', fx: 'genocide', text: 'On the night of April 24th, the police arrested more than two hundred Armenian writers, doctors, priests and deputies in Istanbul, and sent them east. Few came back. Across Anatolia, Armenians are being deported into the Syrian desert; columns of women and children are marched until they die, and the men are killed. Hundreds of thousands are dead, and more are dying.' },
  { id: 'famine', y: 1916, tone: 'bad', fx: 'famine', text: 'Bread is rationed and barely made of wheat. In Lebanon and Syria, people are starving. General Townshend’s British army has surrendered at Kut.' },
  { id: 'jerusalem', y: 1917, tone: 'bad', text: 'Baghdad has fallen, and in December, Jerusalem. The arsenal at Haydarpaşa station has blown up.' },
  { id: 'mudros', y: 1918, tone: 'bad', fx: 'occupation', text: 'Armistice. In November the British, French, Italian and Greek fleets anchored in the Bosphorus, and Allied soldiers marched through Pera. Last spring a fire in Fatih burned seven thousand houses.' },
  { id: 'sultanahmet', y: 1919, tone: 'neutral', text: 'Greek troops have landed at Izmir. In Sultanahmet square, a hundred thousand people came to hear Halide Edib speak against the occupation. Mustafa Kemal has gone to Anatolia.' },
  { id: 'ankara', y: 1920, tone: 'neutral', text: 'The Allies have occupied Istanbul formally and closed the parliament. A Grand National Assembly has met in Ankara. The Sultan’s government has signed the Treaty of Sèvres, which leaves almost nothing of Turkey.' },
  { id: 'sakarya', y: 1921, tone: 'good', text: 'On the Sakarya river, the nationalist army has stopped the Greek advance on Ankara after three weeks of fighting.' },
  { id: 'smyrna', y: 1922, tone: 'neutral', fx: 'peace', text: 'The Great Offensive: the Greek army has been broken at Dumlupınar and driven to the sea. Smyrna has burned. In November the sultanate was abolished, and Mehmed VI left on a British warship.' },
  { id: 'republic', y: 1923, tone: 'good', fx: 'republic', text: 'The Treaty of Lausanne. The Allies have sailed away, and on October 29th the Republic of Turkey was proclaimed, with Ankara as its capital. More than a million Orthodox Christians and four hundred thousand Muslims are being exchanged between Turkey and Greece — but the Greeks of Istanbul may stay.' },
  { id: 'caliphate', y: 1924, tone: 'neutral', text: 'The caliphate has been abolished, and the last of the Ottoman family sent into exile.' },
  { id: 'hat', y: 1925, tone: 'neutral', text: 'The fez is banned. Every man must wear a hat with a brim.' },
  { id: 'alphabet', y: 1928, tone: 'neutral', text: 'Turkish will be written in Latin letters from now on. Everyone under forty-five must go to the nation’s schools to learn them.' },
  { id: 'surnames', y: 1934, tone: 'neutral', fx: 'surnames', text: 'Every family must take a surname. Women may vote and stand for parliament.' },
  { id: 'varlik', y: 1942, tone: 'bad', fx: 'varlik', text: 'The Capital Tax: a one-off levy on the rich, assessed by committees — and Greeks, Armenians and Jews are being charged five and ten times what Muslims pay. Those who cannot pay are sent to labour camps at Aşkale.' },
  { id: 'pogrom', y: 1955, tone: 'bad', fx: 'pogrom', text: 'On the night of September 6th, after a false report that Atatürk’s birthplace in Salonica had been bombed, mobs wrecked the Greek shops, churches, schools and cemeteries of Istanbul.' },
];

export interface OtWar { id: string; from: number; to: number; name: string; where: string; card: string; won: boolean; deadly?: number }
export const OT_WARS: OtWar[] = [
  { id: 'silistra', from: 1853, to: 1854, name: 'The Crimean War', where: 'Silistra', card: 'silistra', won: true },
  { id: 'kars', from: 1855, to: 1856, name: 'The Crimean War', where: 'Kars', card: 'kars', won: false, deadly: 1.5 },
  { id: 'plevna', from: 1877, to: 1878, name: 'The war with Russia', where: 'Plevna', card: 'plevna', won: false, deadly: 2 },
  { id: 'domokos', from: 1897, to: 1897, name: 'The war with Greece', where: 'Domokos', card: 'domokos', won: true },
  { id: 'catalca', from: 1912, to: 1913, name: 'The Balkan Wars', where: 'Çatalca', card: 'catalca', won: true, deadly: 1.5 },
  { id: 'sarikamis', from: 1914, to: 1914, name: 'The Great War', where: 'Sarıkamış', card: 'sarikamis', won: false, deadly: 3 },
  { id: 'gallipoli', from: 1915, to: 1915, name: 'The Great War', where: 'Gallipoli', card: 'gallipoli', won: true, deadly: 2.5 },
  { id: 'kut', from: 1916, to: 1916, name: 'The Great War', where: 'Mesopotamia', card: 'kut', won: true, deadly: 1.5 },
  { id: 'gaza', from: 1917, to: 1918, name: 'The Great War', where: 'Palestine', card: 'gaza', won: false, deadly: 1.5 },
  { id: 'sakarya', from: 1919, to: 1921, name: 'The War of Independence', where: 'the Sakarya', card: 'sakarya', won: true, deadly: 1.5 },
  { id: 'dumlupinar', from: 1922, to: 1922, name: 'The War of Independence', where: 'Dumlupınar', card: 'dumlupinar', won: true },
];
export function otWarIn(y: number): OtWar | undefined { return OT_WARS.find((w) => y >= w.from && y <= w.to); }

export interface OtTrade { id: string; name: string; desc: string; pay: number; who: 'men' | 'women' | 'any'; min?: number; from?: number; degree?: boolean; abroad?: boolean }
/** Yearly earnings in lira at the prices of the 1850s–1900s (for servants, counting their board). */
export const OT_TRADES: OtTrade[] = [
  { id: 'hamal', name: 'Porter', pay: 24, who: 'men', desc: 'A leather saddle on your back and loads of two hundred kilos up the hills of Galata.' },
  { id: 'kayikci', name: 'Boatman', pay: 26, who: 'men', desc: 'A caique on the Bosphorus, rowing passengers across to Üsküdar.' },
  { id: 'baker', name: 'Baker', pay: 26, who: 'men', desc: 'Bread at dawn, at the price the market inspector sets.' },
  { id: 'coppersmith', name: 'Coppersmith', pay: 28, who: 'men', desc: 'Pots, trays and ewers hammered out in a guild workshop.' },
  { id: 'tailor', name: 'Tailor', pay: 24, who: 'any', desc: 'Frock coats in the new European cut, and the old robes for the old men.' },
  { id: 'seamstress', name: 'Seamstress', pay: 16, who: 'women', desc: 'Needlework at home, for the shops of Mahmutpaşa.' },
  { id: 'servant', name: 'Servant in a great house', pay: 18, who: 'any', desc: 'A konak on the Bosphorus, a room off the kitchen, and the lady of the house.' },
  { id: 'midwife', name: 'Midwife', pay: 18, who: 'women', desc: 'Every birth in the mahalle, at any hour.' },
  { id: 'bakkal', name: 'Grocer', pay: 30, who: 'any', desc: 'Olives, cheese, soap and oil — and the neighbourhood’s gossip.' },
  { id: 'kahveci', name: 'Coffeehouse keeper', pay: 30, who: 'men', desc: 'Coffee, water pipes, backgammon, and a storyteller in Ramadan.' },
  { id: 'bazaar', name: 'Merchant in the Grand Bazaar', pay: 60, who: 'any', desc: 'Silks, carpets, jewels and spices, sold over a glass of tea.' },
  { id: 'sarraf', name: 'Banker in Galata', pay: 150, who: 'any', min: 55, desc: 'Loans to pashas and to the treasury itself, at interest the treasury cannot pay.' },
  { id: 'dragoman', name: 'Dragoman', pay: 80, who: 'men', min: 60, desc: 'An interpreter for an embassy in Pera: French, Greek, Turkish and discretion.' },
  { id: 'teacher', name: 'Schoolteacher', pay: 25, who: 'any', min: 50, desc: 'A community school, or one of the new state schools.' },
  { id: 'telegraph', name: 'Telegraph clerk', pay: 35, who: 'men', min: 45, from: 1855, desc: 'The wires from Istanbul to Vienna and to Baghdad.' },
  { id: 'journalist', name: 'Journalist', pay: 40, who: 'any', min: 55, from: 1860, desc: 'The new newspapers — and the censor’s office down the corridor.' },
  { id: 'photographer', name: 'Photographer', pay: 50, who: 'any', min: 45, from: 1860, desc: 'A studio in the Grande Rue de Péra, and portraits for the palace.' },
  { id: 'tram', name: 'Tram driver', pay: 26, who: 'men', from: 1871, desc: 'Two horses and a bell, Galata to Beşiktaş.' },
  { id: 'tobacco', name: 'Tobacco factory worker', pay: 18, who: 'any', from: 1884, desc: 'Rolling cigarettes at the Régie factory in Cibali.' },
  { id: 'doctor', name: 'Doctor', pay: 120, who: 'any', min: 65, degree: true, desc: 'Trained at the Imperial School of Medicine, in French.' },
  { id: 'factory', name: 'Factory worker in New York', pay: 90, who: 'any', abroad: true, desc: 'A sweatshop on the Lower East Side, or the mills of Massachusetts.' },
];
export const OT_TRADE_BY_ID: Record<string, OtTrade> = Object.fromEntries(OT_TRADES.map((t) => [t.id, t]));

export interface OtRank { id: string; title: string; republic?: string; pay: number; standing: number; smarts?: number }
export type OtTrack = 'army' | 'porte' | 'meclis';
export const OT_TRACKS: Record<OtTrack, OtRank[]> = {
  army: [
    { id: 'nefer', title: 'Private', pay: 5, standing: 0 },
    { id: 'onbasi', title: 'Corporal', pay: 8, standing: 10 },
    { id: 'cavus', title: 'Sergeant', pay: 12, standing: 25 },
    { id: 'mulazim', title: 'Lieutenant', pay: 60, standing: 30, smarts: 50 },
    { id: 'yuzbasi', title: 'Captain', pay: 100, standing: 45, smarts: 52 },
    { id: 'miralay', title: 'Colonel', pay: 350, standing: 60, smarts: 55 },
    { id: 'pasa', title: 'Pasha', republic: 'General', pay: 1000, standing: 80, smarts: 58 },
  ],
  porte: [
    { id: 'katip', title: 'Clerk of the Porte', republic: 'Civil servant', pay: 30, standing: 0 },
    { id: 'serkatip', title: 'Chief clerk', pay: 70, standing: 25, smarts: 48 },
    { id: 'mudur', title: 'Director', pay: 200, standing: 45, smarts: 52 },
    { id: 'vali', title: 'Provincial governor', pay: 800, standing: 65, smarts: 55 },
    { id: 'nazir', title: 'Minister', pay: 1500, standing: 75, smarts: 58 },
    { id: 'sadrazam', title: 'Grand Vizier', republic: 'Prime Minister', pay: 3000, standing: 90, smarts: 60 },
  ],
  meclis: [
    { id: 'mebus', title: 'Deputy in the parliament', pay: 150, standing: 0 },
    { id: 'leader', title: 'Party leader', pay: 400, standing: 65, smarts: 55 },
  ],
};

/** Prices against the 1850s: the bankruptcy of 1875, the paper money of 1877, and the great inflation of the Great War. */
export function priceLevel(y: number): number {
  if (y < 1875) return 1;
  if (y <= 1880) return 1.4;
  if (y <= 1913) return 1.2;
  const t: Record<number, number> = { 1914: 1.5, 1915: 2, 1916: 4, 1917: 8, 1918: 15, 1919: 12, 1920: 12, 1921: 12, 1922: 12 };
  return t[y] ?? 12;
}
export const KEEP_ADULT = 7;
export const HOUSE_WOOD = 200;
export const HOUSE_STONE = 600;
export const SCHOOL = 30;
export const PASSAGE = 25;
