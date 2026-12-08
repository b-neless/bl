// Paris from 1780: six hundred thousand people inside the tax wall, the faubourgs
// of Saint-Antoine and Saint-Marcel full of workshops, the noble hôtels of the
// Faubourg Saint-Germain, and the King at Versailles. Ahead: the bread riots, the
// Bastille, the Terror, Napoleon's Empire and its wars, the Restoration, the
// barricades of 1830, 1832 and 1848, the cholera, Haussmann's boulevards, the
// siege of 1870 and the Commune. Money: livres of twenty sous (counted in sous),
// then from 1795 the franc, worth about the same. A journeyman earned about
// twenty-five sous a day — some three hundred livres a year — and a four-pound loaf
// cost nine sous in a good year.

export const LV = (n: number): number => Math.round(n * 20);
export const PA_START = 1780;
/** The country of a Parisian: before 1795 they count in livres, after it in francs. */
export const PA_C = 'paris1780';
export const PA_C2 = 'paris1795';
export const FRANC_YEAR = 1795;
export const PARIS = 'Paris';
export const VILLAGE = 'a village in the Île-de-France';
export const KOBLENZ = 'Koblenz, in exile';

export type PaClass = 'menu' | 'artisan' | 'bourgeois' | 'noble' | 'peasant';
export const PA_CLASS_NAME: Record<PaClass, string> = {
  menu: 'A family of the menu peuple — two rooms up five flights in the Faubourg Saint-Antoine, and the bread at nine sous',
  artisan: 'A master cabinetmaker’s family — a workshop in the Faubourg Saint-Antoine, and the mastership of the guild',
  bourgeois: 'A lawyer’s family — an apartment in the Marais, a library, and sons at the Collège Louis-le-Grand',
  noble: 'A noble family — an hôtel in the Faubourg Saint-Germain, lands in the Beauce, and a box at the Opéra',
  peasant: 'A peasant family — wheat and vines in a village of the Île-de-France, and the tithe, the taille and the lord’s dues',
};
export type PaFaith = 'catholic' | 'protestant' | 'jewish';
export const PA_FAITH_NAME: Record<PaFaith, string> = { catholic: 'Catholic', protestant: 'Protestant', jewish: 'Jewish' };

export const RULERS: { name: string; from: number }[] = [
  { name: 'King Louis XVI', from: 1780 }, { name: 'the National Convention', from: 1792 }, { name: 'the Directory', from: 1795 }, { name: 'First Consul Bonaparte', from: 1799 },
  { name: 'Emperor Napoleon', from: 1804 }, { name: 'King Louis XVIII', from: 1814 }, { name: 'King Charles X', from: 1824 }, { name: 'King Louis-Philippe', from: 1830 },
  { name: 'the Second Republic', from: 1848 }, { name: 'Emperor Napoleon III', from: 1852 }, { name: 'the Government of National Defence', from: 1870 }, { name: 'President Thiers', from: 1871 },
  { name: 'President MacMahon', from: 1873 }, { name: 'President Grévy', from: 1879 },
];
export function rulerOf(y: number): string { let n = RULERS[0]!.name; for (const p of RULERS) if (y >= p.from) n = p.name; return n; }
/** The price of a four-pound loaf in Paris, in sous, year by year: the number the whole city watched. */
export function bread(y: number): number {
  const spikes: Record<number, number> = { 1788: 12, 1789: 14.5, 1792: 12, 1793: 13, 1794: 13, 1795: 18, 1796: 13, 1802: 13, 1811: 14, 1812: 16, 1816: 17, 1817: 18, 1829: 16, 1830: 15, 1832: 14, 1846: 16, 1847: 18, 1853: 15, 1854: 16, 1855: 16, 1856: 17, 1870: 20, 1871: 18 };
  return spikes[y] ?? (y < 1800 ? 9 : y < 1850 ? 11 : 12);
}
/** The guilds: only masters may keep a shop until the d’Allarde and Le Chapelier laws of 1791. */
export const guilds = (y: number): boolean => y < 1791;
/** The Terror: from the law of suspects to Thermidor. */
export const terror = (y: number): boolean => y >= 1793 && y <= 1794;
/** Churches shut by the dechristianisers, until the Concordat. */
export const churchesShut = (y: number): boolean => y >= 1794 && y < 1801;
/** The vote: none under the old regime; manhood suffrage in 1792; a property franchise 1815–1848; manhood suffrage again from 1848. */
export function franchise(y: number): 'none' | 'all' | 'rich' {
  if (y < 1789) return 'none';
  if (y >= 1792 && y < 1795) return 'all';
  if (y >= 1795 && y < 1848) return 'rich';
  if (y >= 1848) return 'all';
  return 'rich';
}

export type PaFx = 'flour' | 'estates' | 'august4' | 'church' | 'guilds' | 'emigres' | 'republic' | 'terror' | 'thermidor' | 'franc' | 'concordat' | 'code' | 'restoration' | 'indemnity' | 'cholera' | 'suffrage' | 'haussmann' | 'siege' | 'bloodyweek' | 'amnesty';
export interface PaChronicle { id: string; y: number; text: string; tone: 'good' | 'bad' | 'neutral'; fx?: PaFx }
export const PA_CHRONICLE: PaChronicle[] = [
  { id: 'louis', y: 1780, tone: 'neutral', text: 'The King is at Versailles, the Queen at the Petit Trianon, and France is paying for the war in America with borrowed money.' },
  { id: 'balloon', y: 1783, tone: 'good', text: 'Two men have gone up in a hot-air balloon from the Bois de Boulogne, and come down safe five miles away. The whole city watched.' },
  { id: 'figaro', y: 1784, tone: 'neutral', text: 'The Marriage of Figaro is playing at the Comédie-Française — a valet who makes fools of his masters. The King banned it for three years, and gave in.' },
  { id: 'necklace', y: 1785, tone: 'bad', text: 'The affair of the diamond necklace: a cardinal, a swindler and a forged letter from the Queen. Nobody believes the Queen is innocent, whatever the court decides.' },
  { id: 'tolerance', y: 1787, tone: 'good', text: 'The Edict of Tolerance: Protestants may marry, register their children and inherit, legally, for the first time in a hundred years.' },
  { id: 'hail', y: 1788, tone: 'bad', fx: 'flour', text: 'A hailstorm in July flattened the harvest from Normandy to the Loire. The price of bread is climbing every week.' },
  { id: 'estates', y: 1789, tone: 'neutral', fx: 'estates', text: 'The Estates-General has met at Versailles for the first time in 175 years. The Third Estate has called itself the National Assembly, and sworn in a tennis court not to part until France has a constitution.' },
  { id: 'bastille', y: 1789, tone: 'good', text: 'July 14th: the people have taken the Bastille. The governor’s head went through the streets on a pike. They are pulling the fortress down stone by stone, and selling the stones as souvenirs.' },
  { id: 'august4', y: 1789, tone: 'good', fx: 'august4', text: 'On the night of August 4th the Assembly abolished the feudal dues, the tithe, and the privileges of the nobles, the clergy and the towns. Then it declared the Rights of Man and of the Citizen.' },
  { id: 'church', y: 1790, tone: 'neutral', fx: 'church', text: 'The Church’s lands have been sold to pay the debt, and the priests must swear an oath to the Civil Constitution of the Clergy. Half of them have refused. The Pope has condemned it.' },
  { id: 'federation', y: 1790, tone: 'good', text: 'The Festival of the Federation on the Champ de Mars, on the anniversary of the Bastille: three hundred thousand people, and the King swearing to the constitution in the rain.' },
  { id: 'guilds', y: 1791, tone: 'neutral', fx: 'guilds', text: 'The guilds are abolished. Anyone may open a shop and work at any trade — and the Le Chapelier law forbids workers to combine for higher wages.' },
  { id: 'varennes', y: 1791, tone: 'bad', text: 'The King tried to escape in disguise, and was recognised at Varennes and brought back. The crowds on the road watched in silence.' },
  { id: 'jews', y: 1791, tone: 'good', text: 'The Assembly has made the Jews of France full citizens — the first country in Europe to do so.' },
  { id: 'gouges', y: 1791, tone: 'neutral', text: 'Olympe de Gouges has published a Declaration of the Rights of Woman and of the Female Citizen. “Woman is born free and remains equal to man in rights.”' },
  { id: 'emigres', y: 1792, tone: 'bad', fx: 'emigres', text: 'War with Austria and Prussia. The property of the émigrés is confiscated, and their names are on lists. On August 10th the people stormed the Tuileries; in September, the prisons were emptied with pikes.' },
  { id: 'republic', y: 1792, tone: 'neutral', fx: 'republic', text: 'The Republic is proclaimed. It is Year One of Liberty. Every man may vote now.' },
  { id: 'regicide', y: 1793, tone: 'neutral', text: 'January 21st: Louis Capet, once king, was guillotined in the Place de la Révolution. In October, the Queen.' },
  { id: 'terror', y: 1793, tone: 'bad', fx: 'terror', text: 'The law of suspects: anyone who by their conduct, their friends, their words or their writings has shown themselves a friend of tyranny may be arrested. The Revolutionary Tribunal sits every day. Terror is the order of the day.' },
  { id: 'calendar', y: 1793, tone: 'neutral', text: 'A new calendar: the year begins in autumn, the months are named for the weather — Brumaire, Frimaire, Nivôse — and every tenth day is a day of rest instead of Sunday. Notre-Dame is a Temple of Reason.' },
  { id: 'supreme', y: 1794, tone: 'neutral', text: 'Robespierre has led the Festival of the Supreme Being on the Champ de Mars, carrying flowers and wheat. In June and July the guillotine is busier than ever.' },
  { id: 'thermidor', y: 1794, tone: 'good', fx: 'thermidor', text: '9 Thermidor: the Convention turned on Robespierre. He was guillotined the next day with his friends. The prisons are opening.' },
  { id: 'famine', y: 1795, tone: 'bad', fx: 'franc', text: 'The assignats are worth almost nothing, and the bread ration is a few ounces. The women of the faubourgs have invaded the Convention crying “Bread and the constitution of ’93!” — and been driven out by the army. A new money, the franc, is coming.' },
  { id: 'vendemiaire', y: 1795, tone: 'neutral', text: 'A royalist rising in Paris, broken with a “whiff of grapeshot” on the steps of Saint-Roch by a young general called Bonaparte.' },
  { id: 'italy', y: 1796, tone: 'good', text: 'General Bonaparte is beating the Austrians in Italy, one victory after another, and sending home statues and paintings for the Louvre.' },
  { id: 'brumaire', y: 1799, tone: 'neutral', text: '18 Brumaire: Bonaparte has sent the deputies running from Saint-Cloud with grenadiers. He is First Consul. “Citizens, the Revolution is fixed on the principles that began it. It is finished.”' },
  { id: 'concordat', y: 1801, tone: 'good', fx: 'concordat', text: 'The Concordat with the Pope: the churches are open again, and the priests are paid by the State.' },
  { id: 'code', y: 1804, tone: 'neutral', fx: 'code', text: 'The Civil Code: equality before the law, property, and the family — in which “the wife owes obedience to her husband”. In December, Napoleon crowned himself Emperor in Notre-Dame.' },
  { id: 'arc', y: 1806, tone: 'neutral', text: 'The Emperor has ordered a triumphal arch at the Étoile, for the Grande Armée.' },
  { id: 'russia', y: 1812, tone: 'bad', text: 'Six hundred thousand men crossed the Niemen in June. Moscow burned in September. In December the Emperor came home alone, by sledge, ahead of what was left.' },
  { id: 'allies', y: 1814, tone: 'bad', fx: 'restoration', text: 'The Russians and Prussians are in Paris. Cossacks are camped on the Champs-Élysées. The Emperor has abdicated, and Louis XVIII is king.' },
  { id: 'hundred', y: 1815, tone: 'neutral', text: 'The Hundred Days: Napoleon came back from Elba and the King ran. Then Waterloo. The King has come back “in the baggage train of the allies”, and Marshal Ney has been shot in the Luxembourg gardens.' },
  { id: 'nosummer', y: 1816, tone: 'bad', text: 'A year without a summer: rain, cold, and the wheat rotting in the fields. Bread is dearer than in 1789.' },
  { id: 'gaslight', y: 1819, tone: 'good', text: 'Gas lamps on the Rue de la Paix. The city of light is beginning.' },
  { id: 'indemnity', y: 1825, tone: 'neutral', fx: 'indemnity', text: 'The billion for the émigrés: compensation for the lands they lost in the Revolution, paid by the State.' },
  { id: 'july', y: 1830, tone: 'good', text: 'Charles X has suspended the press and dissolved the Chamber. Three days of barricades — the Three Glorious Days — and he has fled. Louis-Philippe, the citizen king, is king of the French.' },
  { id: 'cholera', y: 1832, tone: 'bad', fx: 'cholera', text: 'The cholera: eighteen thousand dead in Paris in six months, most of them in the crowded old quarters. In June, at General Lamarque’s funeral, the students and workers rose, and were shot down at the cloister of Saint-Merri.' },
  { id: 'daguerre', y: 1839, tone: 'good', text: 'Monsieur Daguerre has made pictures with light, on a silvered plate. The Academy has bought the secret and given it to the world.' },
  { id: 'emperor', y: 1840, tone: 'neutral', text: 'The Emperor’s ashes have come home from Saint Helena, through the snow, to the Invalides.' },
  { id: 'railway', y: 1843, tone: 'good', text: 'The railway to Rouen is open. Paris to the sea in a day.' },
  { id: 'february', y: 1848, tone: 'good', fx: 'suffrage', text: 'February: barricades again, and Louis-Philippe has fled as “Mr Smith”. The Second Republic: every man may vote, slavery is abolished in the colonies, and the National Workshops will give every man work.' },
  { id: 'june', y: 1848, tone: 'bad', text: 'June: the National Workshops are closed, and the faubourgs rose. General Cavaignac took the barricades with cannon. Thousands dead, four thousand transported to Algeria.' },
  { id: 'coup', y: 1851, tone: 'bad', text: 'December 2nd: President Louis-Napoleon has dissolved the Assembly by force. Within a year he is Emperor Napoleon III.' },
  { id: 'haussmann', y: 1853, tone: 'neutral', fx: 'haussmann', text: 'Baron Haussmann is prefect of the Seine, and the old Paris is coming down: boulevards, sewers, parks, new apartment buildings — and the workers pushed out to the edges of the city.' },
  { id: 'expo', y: 1855, tone: 'good', text: 'The Universal Exposition on the Champs-Élysées: the industry and art of the world, and Bordeaux wines classified by quality.' },
  { id: 'bonmarche', y: 1852, tone: 'neutral', text: 'Monsieur Boucicaut’s Bon Marché: a shop where the prices are marked, anyone may come in and look, and you can bring things back.' },
  { id: 'opera', y: 1862, tone: 'neutral', text: 'They have begun a new Opéra, by a young architect called Garnier: gold, marble, and a lake under the cellars.' },
  { id: 'war1870', y: 1870, tone: 'bad', fx: 'siege', text: 'War with Prussia. In September the Emperor surrendered at Sedan, and the Republic was proclaimed at the Hôtel de Ville. The Prussians have surrounded Paris. Letters leave by balloon.' },
  { id: 'commune', y: 1871, tone: 'neutral', text: 'March 18th: the National Guard of Montmartre would not give up its cannon. The Commune of Paris is proclaimed. The government is at Versailles.' },
  { id: 'bloodyweek', y: 1871, tone: 'bad', fx: 'bloodyweek', text: 'The Bloody Week: the army has taken Paris back street by street. The Tuileries and the Hôtel de Ville burned. Communards were shot against the wall of Père-Lachaise by the hundred.' },
  { id: 'sacrecoeur', y: 1875, tone: 'neutral', text: 'On the hill of Montmartre, where the Commune began, they have begun a basilica of the Sacred Heart, in expiation.' },
  { id: 'impression', y: 1874, tone: 'neutral', text: 'In Nadar’s old studio, a group of painters have shown pictures the Salon rejected. A critic calls them “impressionists”, meaning it as an insult.' },
  { id: 'amnesty', y: 1880, tone: 'good', fx: 'amnesty', text: 'An amnesty for the Communards. The transports are coming home from New Caledonia. July 14th is the national holiday.' },
];

export interface PaWar { id: string; from: number; to: number; name: string; where: string; card: string; won: boolean; deadly?: number }
export const PA_WARS: PaWar[] = [
  { id: 'valmy', from: 1792, to: 1792, name: 'The war of the First Coalition', where: 'Valmy', card: 'valmy', won: true },
  { id: 'vendee', from: 1793, to: 1793, name: 'The war in the Vendée', where: 'the Vendée', card: 'vendee', won: true, deadly: 1.5 },
  { id: 'fleurus', from: 1794, to: 1794, name: 'The war of the First Coalition', where: 'Fleurus', card: 'fleurus', won: true },
  { id: 'arcole', from: 1796, to: 1797, name: 'The campaign in Italy', where: 'Arcole', card: 'arcole', won: true },
  { id: 'pyramids', from: 1798, to: 1799, name: 'The expedition to Egypt', where: 'the Pyramids', card: 'pyramids', won: true, deadly: 1.5 },
  { id: 'marengo', from: 1800, to: 1800, name: 'The war of the Second Coalition', where: 'Marengo', card: 'marengo', won: true },
  { id: 'austerlitz', from: 1805, to: 1805, name: 'The war of the Third Coalition', where: 'Austerlitz', card: 'austerlitz', won: true },
  { id: 'jena', from: 1806, to: 1806, name: 'The war with Prussia', where: 'Jena', card: 'jena', won: true },
  { id: 'eylau', from: 1807, to: 1807, name: 'The war with Russia', where: 'Eylau', card: 'eylau', won: true, deadly: 2 },
  { id: 'spain', from: 1808, to: 1808, name: 'The war in Spain', where: 'Spain', card: 'spain', won: false, deadly: 1.5 },
  { id: 'wagram', from: 1809, to: 1809, name: 'The war with Austria', where: 'Wagram', card: 'wagram', won: true },
  { id: 'spain2', from: 1810, to: 1811, name: 'The war in Spain', where: 'Spain', card: 'spain', won: false, deadly: 1.5 },
  { id: 'borodino', from: 1812, to: 1812, name: 'The Russian campaign', where: 'Borodino and the road back from Moscow', card: 'borodino', won: false, deadly: 4 },
  { id: 'leipzig', from: 1813, to: 1813, name: 'The war of the Sixth Coalition', where: 'Leipzig', card: 'leipzig', won: false, deadly: 2 },
  { id: 'waterloo', from: 1815, to: 1815, name: 'The Hundred Days', where: 'Waterloo', card: 'waterloo', won: false, deadly: 2 },
  { id: 'algiers', from: 1830, to: 1830, name: 'The expedition to Algiers', where: 'Algiers', card: 'algiers', won: true },
  { id: 'sebastopol', from: 1854, to: 1855, name: 'The Crimean War', where: 'Sebastopol', card: 'sebastopol', won: true, deadly: 2 },
  { id: 'solferino', from: 1859, to: 1859, name: 'The Italian war', where: 'Solferino', card: 'solferino', won: true },
  { id: 'sedan', from: 1870, to: 1870, name: 'The war with Prussia', where: 'Sedan', card: 'sedan', won: false, deadly: 2 },
];
export function paWarIn(y: number): PaWar | undefined { return PA_WARS.find((w) => y >= w.from && y <= w.to); }
/** The years Paris rose: the barricades (the Bastille, in 1789, is a life event of its own). */
export const RISINGS: Record<number, { name: string; won: boolean }> = {
  1792: { name: 'The storming of the Tuileries', won: true },
  1830: { name: 'The Three Glorious Days', won: true },
  1832: { name: 'The June rising', won: false },
  1848: { name: 'The barricades of 1848', won: true },
  1871: { name: 'The Commune', won: false },
};

export interface PaTrade { id: string; name: string; desc: string; pay: number; who: 'men' | 'women' | 'any'; min?: number; from?: number; learned?: boolean; farm?: boolean; guild?: boolean; cls?: PaClass[]; kind?: 'cuisine' }
/** Yearly earnings in livres (later francs) at the prices of 1780. */
export const PA_TRADES: PaTrade[] = [
  { id: 'vigneron', name: 'Vine-grower', pay: 200, who: 'any', farm: true, desc: 'Vines on the slopes, and cheap wine sold to the taverns outside the tax wall.' },
  { id: 'laboureur', name: 'Ploughman', pay: 300, who: 'men', farm: true, desc: 'Wheat for Paris, a plough team, and the tithe-collector at harvest.' },
  { id: 'journalier', name: 'Day labourer', pay: 240, who: 'men', desc: 'Hired by the day at the Place de Grève, for whatever needs carrying or digging.' },
  { id: 'porter', name: 'Porter', pay: 260, who: 'men', desc: 'Sacks of flour and casks of wine on your back, up and down the quays.' },
  { id: 'watercarrier', name: 'Water-carrier', pay: 220, who: 'men', desc: 'Two buckets from the Seine or the fountains, up five flights, two sous a trip.' },
  { id: 'journeyman', name: 'Journeyman cabinetmaker', pay: 300, who: 'men', desc: 'Planing, dovetailing and veneering in a master’s workshop, by the piece.' },
  { id: 'cabinetmaker', name: 'Master cabinetmaker', pay: 500, who: 'men', min: 45, guild: true, desc: 'Your own workshop, your stamp on every piece, and commodes for the rich.' },
  { id: 'baker', name: 'Baker', pay: 500, who: 'men', guild: true, desc: 'The four-pound loaf at the price the police set — and the crowd at the door if it is short weight.' },
  { id: 'printer', name: 'Printer', pay: 400, who: 'men', min: 45, desc: 'Pamphlets, newspapers and libels, and the police inspector at the door.' },
  { id: 'laundress', name: 'Laundress', pay: 170, who: 'women', desc: 'Washing on the boats moored in the Seine, with beetles and lye.' },
  { id: 'seamstress', name: 'Seamstress', pay: 150, who: 'women', desc: 'Shirts and petticoats by the piece, by candlelight in a garret.' },
  { id: 'fishwife', name: 'Market woman', pay: 220, who: 'women', desc: 'A stall at Les Halles, a loud voice, and a place in every procession of the market women.' },
  { id: 'flowerseller', name: 'Flower seller', pay: 120, who: 'women', desc: 'Violets and roses on the boulevards and at the theatre doors.' },
  { id: 'modiste', name: 'Milliner', pay: 320, who: 'women', min: 45, desc: 'Hats, ribbons and the season’s fashions, in a shop on the Rue Saint-Honoré.' },
  { id: 'servant', name: 'Domestic servant', pay: 120, who: 'any', desc: 'Board, a bed in the attic, and wages at the year’s end.' },
  { id: 'cook', name: 'Cook', pay: 350, who: 'any', min: 40, kind: 'cuisine', desc: 'A kitchen in a great house — or, from 1782, one of the new restaurants, where anyone may order from a printed menu at a private table.' },
  { id: 'clerk', name: 'Clerk', pay: 450, who: 'men', learned: true, desc: 'Copying, filing and adding up in a ministry, with sleeve-protectors and a pension.' },
  { id: 'physician', name: 'Physician', pay: 2000, who: 'men', min: 55, learned: true, desc: 'Leeches, bleeding and Latin — and, after 1800, the hospitals of the Paris school.' },
  { id: 'railwayman', name: 'Railwayman', pay: 550, who: 'men', from: 1842, desc: 'Driving, firing or switching for the Northern or the Western railway.' },
  { id: 'factory', name: 'Factory hand', pay: 450, who: 'any', from: 1830, desc: 'Machines, twelve hours a day, at Belleville or La Villette.' },
];
export const PA_TRADE_BY_ID: Record<string, PaTrade> = Object.fromEntries(PA_TRADES.map((t) => [t.id, t]));

export interface PaRank { id: string; title: string; pay: number; standing: number; smarts?: number }
export type PaTrack = 'army' | 'politics' | 'church' | 'law';
export const PA_TRACKS: Record<PaTrack, PaRank[]> = {
  army: [
    { id: 'soldier', title: 'Soldier', pay: 120, standing: 0 },
    { id: 'corporal', title: 'Corporal', pay: 150, standing: 10 },
    { id: 'sergeant', title: 'Sergeant', pay: 200, standing: 20 },
    { id: 'lieutenant', title: 'Lieutenant', pay: 800, standing: 32, smarts: 42 },
    { id: 'captain', title: 'Captain', pay: 1500, standing: 42, smarts: 45 },
    { id: 'colonel', title: 'Colonel', pay: 4000, standing: 55, smarts: 50 },
    { id: 'general', title: 'General', pay: 10000, standing: 70, smarts: 53 },
    { id: 'marshal', title: 'Marshal of the Empire', pay: 40000, standing: 88, smarts: 55 },
  ],
  politics: [
    { id: 'citizen', title: 'Active citizen of the section', pay: 0, standing: 0 },
    { id: 'municipal', title: 'Municipal councillor', pay: 300, standing: 25, smarts: 48 },
    { id: 'deputy', title: 'Deputy', pay: 3000, standing: 50, smarts: 52 },
    { id: 'minister', title: 'Minister', pay: 30000, standing: 80, smarts: 58 },
  ],
  church: [
    { id: 'vicar', title: 'Curate', pay: 350, standing: 0 },
    { id: 'cure', title: 'Curé of a Paris parish', pay: 1200, standing: 25, smarts: 48 },
    { id: 'canon', title: 'Canon of Notre-Dame', pay: 3000, standing: 45, smarts: 52 },
    { id: 'bishop', title: 'Bishop', pay: 15000, standing: 68, smarts: 56 },
    { id: 'archbishop', title: 'Archbishop of Paris', pay: 50000, standing: 88, smarts: 60 },
  ],
  law: [
    { id: 'student', title: 'Law student', pay: 0, standing: 0 },
    { id: 'avocat', title: 'Avocat', pay: 1500, standing: 20, smarts: 52 },
    { id: 'magistrate', title: 'Magistrate', pay: 3000, standing: 40, smarts: 55 },
    { id: 'judge', title: 'Judge of the Court of Appeal', pay: 8000, standing: 60, smarts: 58 },
    { id: 'firstpresident', title: 'First President of the Court of Cassation', pay: 30000, standing: 85, smarts: 60 },
  ],
};

/** Prices against 1780: the assignat years, a long steadiness, then the rise of the Second Empire. */
export function priceLevel(y: number): number {
  if (y < 1790) return 1;
  if (y < 1800) return 1.15;
  if (y < 1850) return 1.1;
  if (y < 1870) return 1.35;
  return 1.5;
}
export const KEEP_ADULT = 110;
export const COLLEGE = 400;
export const MASTERSHIP = 600;
