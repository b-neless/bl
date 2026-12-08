// Rio de Janeiro from 1850: the capital of the Empire of Brazil, a city of a quarter
// of a million on the bay, half of them enslaved or freed Africans and their
// children — carrying, selling, washing and building for everyone else. Ahead: the
// end of the slave trade, yellow fever, the Paraguayan War, the Free Womb, the
// abolitionists, the Golden Law of 1888, the Republic, the navy's revolt, the
// demolitions and the Vaccine Revolt, the Revolt of the Lash, samba, the Spanish
// flu and the Revolution of 1930. Money: réis — a thousand make a mil-réis, a
// million a conto. A porter earned about a mil-réis a day; a strong young slave cost
// a conto.

export const MR = (n: number): number => Math.round(n * 1000);
export const RJ_START = 1850;
export const RJ_C = 'rio1850';
export const RIO = 'Rio de Janeiro';
export const FAZENDA = 'a coffee fazenda in the Paraíba valley';
export const QUILOMBO = 'a quilombo in the hills';
export const PETROPOLIS = 'Petrópolis';

export type RjClass = 'enslaved' | 'liberto' | 'portuguese' | 'fazendeiro' | 'court';
export const RJ_CLASS_NAME: Record<RjClass, string> = {
  enslaved: 'An enslaved family in the city — escravos de ganho, hired out on the streets, paying your owner a sum every day',
  liberto: 'A family of freed people — a barber’s chair and a street stall in the Saúde, and a brotherhood that buys freedom',
  portuguese: 'A Portuguese immigrant family — a boy sent over to work behind the counter of an uncle’s shop on the Rua do Ouvidor',
  fazendeiro: 'A coffee-planting family — a fazenda in the Paraíba valley, a house in Rio, and a hundred enslaved people in the slave quarters',
  court: 'A family of the Imperial court — a law degree, a post in the ministry, a house in Botafogo and the summer at Petrópolis',
};
export type RjFaith = 'catholic' | 'candomble';
export const RJ_FAITH_NAME: Record<RjFaith, string> = { catholic: 'Catholic', candomble: 'Candomblé' };

export const RULERS: { name: string; from: number }[] = [
  { name: 'Emperor Pedro II', from: 1850 }, { name: 'Marshal Deodoro da Fonseca', from: 1889 }, { name: 'Marshal Floriano Peixoto', from: 1891 },
  { name: 'President Prudente de Morais', from: 1894 }, { name: 'President Campos Sales', from: 1898 }, { name: 'President Rodrigues Alves', from: 1902 },
  { name: 'President Afonso Pena', from: 1906 }, { name: 'President Nilo Peçanha', from: 1909 }, { name: 'President Hermes da Fonseca', from: 1910 },
  { name: 'President Venceslau Brás', from: 1914 }, { name: 'President Epitácio Pessoa', from: 1919 }, { name: 'President Artur Bernardes', from: 1922 },
  { name: 'President Washington Luís', from: 1926 }, { name: 'Getúlio Vargas', from: 1930 },
];
export function rulerOf(y: number): string { let n = RULERS[0]!.name; for (const p of RULERS) if (y >= p.from) n = p.name; return n; }
/** Slavery in Brazil, until the Golden Law of May 13th, 1888. */
export const slavery = (y: number): boolean => y < 1888;
/** The price of freedom — what an owner could ask for an adult — in mil-réis, year by year. */
export function freedomPrice(y: number): number { return y < 1855 ? 800 : y < 1870 ? 1400 : y < 1881 ? 1600 : y < 1885 ? 1000 : 500; }
/** Capoeira was a crime under the penal code of 1890. */
export const capoeiraBanned = (y: number): boolean => y >= 1890;

export type RjFx = 'yellowfever' | 'cholera' | 'war' | 'freewomb' | 'sexagenarian' | 'aurea' | 'republic' | 'encilhamento' | 'cortico' | 'armada' | 'favela' | 'demolition' | 'flu' | 'crash' | 'coffee';
export interface RjChronicle { id: string; y: number; text: string; tone: 'good' | 'bad' | 'neutral'; fx?: RjFx }
export const RJ_CHRONICLE: RjChronicle[] = [
  { id: 'queiros', y: 1850, tone: 'good', text: 'The Eusébio de Queirós law: the African slave trade is ended, under the guns of the British navy. No more ships from Angola and Mozambique — but no one already enslaved is freed.' },
  { id: 'yellowfever', y: 1850, tone: 'bad', fx: 'yellowfever', text: 'Yellow fever, for the first time in living memory: four thousand dead in the city this summer, sailors and newcomers first.' },
  { id: 'gas', y: 1854, tone: 'good', text: 'Gas lamps in the streets, from the Baron of Mauá’s gasworks — and his railway, the first in Brazil, runs from the bay toward the mountains.' },
  { id: 'cholera', y: 1855, tone: 'bad', fx: 'cholera', text: 'Cholera: the city’s poorest — the enslaved, the freed, the sailors — are dying fastest.' },
  { id: 'railway', y: 1858, tone: 'good', text: 'The Dom Pedro II railway has opened its first stretch, toward the coffee country.' },
  { id: 'paraguay', y: 1865, tone: 'bad', fx: 'war', text: 'War: Paraguay’s López has invaded Mato Grosso and Rio Grande. The Emperor calls for Volunteers of the Fatherland — and owners are being paid to free enslaved men to send in their place.' },
  { id: 'tuiuti', y: 1866, tone: 'neutral', text: 'At Tuiuti, the biggest battle South America has ever seen. Then the disaster at Curupayty. The war will be long.' },
  { id: 'humaita', y: 1868, tone: 'good', text: 'The ironclads have run past the fortress of Humaitá.' },
  { id: 'lopez', y: 1870, tone: 'neutral', text: 'López is dead at Cerro Corá, and the war is over. Paraguay has lost most of its men. Brazil has lost fifty thousand, and the army has come home with opinions.' },
  { id: 'freewomb', y: 1871, tone: 'good', fx: 'freewomb', text: 'The Rio Branco law — the Law of the Free Womb: from today, every child born to an enslaved mother is born free.' },
  { id: 'telegraph', y: 1874, tone: 'good', text: 'The submarine cable to Europe: news from Lisbon and London in a day.' },
  { id: 'vintem', y: 1880, tone: 'bad', text: 'The Vintém Revolt: a tax of twenty réis on the tram fare, and the crowds have overturned the trams and torn up the rails. The police fired.' },
  { id: 'nabuco', y: 1880, tone: 'neutral', text: 'Joaquim Nabuco has founded the Brazilian Anti-Slavery Society. José do Patrocínio, the son of a slave, is writing against slavery every day in the papers.' },
  { id: 'ceara', y: 1884, tone: 'good', text: 'The province of Ceará has freed all its slaves. The raftsmen of Fortaleza refused to carry slaves to the ships for sale in the south.' },
  { id: 'sexagenarian', y: 1885, tone: 'neutral', fx: 'sexagenarian', text: 'The Saraiva-Cotegipe law: the enslaved are freed at sixty — after three more years of “compensation” to their owners. The abolitionists call it a mockery.' },
  { id: 'leblon', y: 1886, tone: 'neutral', text: 'In Leblon, a Portuguese merchant grows camellias with the runaways he hides. The camellia is the abolitionists’ flower.' },
  { id: 'army', y: 1887, tone: 'good', text: 'The Military Club has asked the Princess Regent that the army not be used to hunt runaway slaves. The flights from the fazendas have become a flood.' },
  { id: 'aurea', y: 1888, tone: 'good', fx: 'aurea', text: 'May 13th: Princess Isabel has signed the Golden Law. “Slavery is declared extinct in Brazil.” Two lines, no compensation. The city is celebrating for a week.' },
  { id: 'republic', y: 1889, tone: 'neutral', fx: 'republic', text: 'November 15th: the army has proclaimed the Republic. The Emperor and his family were put on a ship for Europe in the night.' },
  { id: 'penal', y: 1890, tone: 'bad', text: 'The new penal code: capoeira is a crime, and so is “vagrancy”. The police are rounding up capoeiras and sending them to the island of Fernando de Noronha.' },
  { id: 'encilhamento', y: 1891, tone: 'bad', fx: 'encilhamento', text: 'The Encilhamento — the paper-money boom — has burst. Companies that never existed have gone bankrupt, and the mil-réis is worth half what it was.' },
  { id: 'cortico', y: 1893, tone: 'bad', fx: 'cortico', text: 'The prefect has demolished the Cabeça de Porco, the biggest cortiço in the city, with four thousand people in it. Some have carried the timbers up the hill behind.' },
  { id: 'armada', y: 1893, tone: 'bad', fx: 'armada', text: 'The Navy has revolted against Marshal Floriano. The warships in the bay are shelling the city, and the forts are firing back.' },
  { id: 'canudos', y: 1897, tone: 'bad', text: 'In the backlands of Bahia, the army has destroyed Canudos and the followers of Antônio Conselheiro. The soldiers coming home have settled on the hill by the Ministry of War, and called it the Morro da Favela.' },
  { id: 'football', y: 1902, tone: 'good', text: 'Football, from England: the young men of good families have founded the Fluminense club.' },
  { id: 'demolition', y: 1904, tone: 'bad', fx: 'demolition', text: 'The bota-abaixo: Mayor Pereira Passos is knocking down the old centre for the Avenida Central. Twenty thousand people have lost their homes.' },
  { id: 'vaccine', y: 1904, tone: 'bad', text: 'Doctor Oswaldo Cruz’s mandatory smallpox vaccine: health brigades breaking into houses. The Saúde has risen — barricades, overturned trams, and the army on the streets.' },
  { id: 'avenida', y: 1905, tone: 'good', text: 'The Avenida Central is open: Parisian façades, electric light, and the Municipal Theatre going up.' },
  { id: 'machado', y: 1908, tone: 'neutral', text: 'Machado de Assis is dead — the grandson of freed slaves, the greatest writer Brazil has had.' },
  { id: 'chibata', y: 1910, tone: 'neutral', text: 'The Revolt of the Lash: sailors led by João Cândido have taken the newest battleships, and turned their guns on the capital, until the flogging of sailors is ended.' },
  { id: 'samba', y: 1917, tone: 'good', text: '“Pelo Telefone”, a samba from the house of Tia Ciata in Praça Onze, is on every gramophone in the city.' },
  { id: 'strike', y: 1917, tone: 'neutral', text: 'A general strike, from the São Paulo mills to the Rio docks: eight hours, and bread.' },
  { id: 'flu', y: 1918, tone: 'bad', fx: 'flu', text: 'The Spanish flu: in October the dead lay in the streets because there was no one to bury them. Fifteen thousand in a month.' },
  { id: 'centenary', y: 1922, tone: 'neutral', text: 'The centenary of independence, and a great exhibition. On July 5th, eighteen rebels of the Copacabana fort walked out along the beach to fight the whole army.' },
  { id: 'vasco', y: 1923, tone: 'good', text: 'Vasco da Gama have won the championship with Black and working-class players — and the great clubs are trying to ban them.' },
  { id: 'deixafalar', y: 1928, tone: 'good', text: 'At Estácio, the sambistas have founded Deixa Falar — a “samba school”.' },
  { id: 'crash', y: 1929, tone: 'bad', fx: 'crash', text: 'The crash in New York: the price of coffee has fallen by half in a month. The planters are ruined, and the government with them.' },
  { id: 'vargas', y: 1930, tone: 'neutral', text: 'The Revolution: Getúlio Vargas has come from the south, the gauchos tied their horses to the obelisk on the Avenida, and the old Republic is over.' },
];

export interface RjWar { id: string; from: number; to: number; name: string; where: string; card: string; won: boolean; navy?: boolean; deadly?: number }
export const RJ_WARS: RjWar[] = [
  { id: 'riachuelo', from: 1865, to: 1865, name: 'The Paraguayan War', where: 'the Riachuelo', card: 'riachuelo', won: true, navy: true },
  { id: 'uruguaiana', from: 1865, to: 1865, name: 'The Paraguayan War', where: 'Uruguaiana', card: 'uruguaiana', won: true },
  { id: 'tuiuti', from: 1866, to: 1866, name: 'The Paraguayan War', where: 'Tuiuti', card: 'tuiuti', won: true, deadly: 2 },
  { id: 'curupayty', from: 1867, to: 1867, name: 'The Paraguayan War', where: 'Curupayty', card: 'curupayty', won: false, deadly: 2 },
  { id: 'humaita', from: 1868, to: 1868, name: 'The Paraguayan War', where: 'Humaitá', card: 'humaita', won: true, navy: true },
  { id: 'itororo', from: 1868, to: 1869, name: 'The Paraguayan War', where: 'Itororó', card: 'itororo', won: true, deadly: 1.5 },
  { id: 'cerracora', from: 1870, to: 1870, name: 'The Paraguayan War', where: 'Cerro Corá', card: 'cerracora', won: true },
  { id: 'armada', from: 1893, to: 1894, name: 'The Revolt of the Navy', where: 'the bay of Guanabara', card: 'armada', won: true },
  { id: 'canudos', from: 1897, to: 1897, name: 'The war of Canudos', where: 'Canudos', card: 'canudos', won: true, deadly: 1.5 },
  { id: 'dnog', from: 1918, to: 1918, name: 'The Great War', where: 'off Dakar', card: 'dnog', won: true, navy: true, deadly: 2 },
  { id: 'forte', from: 1922, to: 1922, name: 'The tenentes’ revolt', where: 'Copacabana', card: 'forte', won: true },
  { id: 'revolution', from: 1930, to: 1930, name: 'The Revolution of 1930', where: 'Itararé', card: 'revolution', won: true },
];
export function rjWarIn(y: number, navy: boolean): RjWar | undefined { return RJ_WARS.find((w) => y >= w.from && y <= w.to && !!w.navy === navy); }

export interface RjTrade { id: string; name: string; desc: string; pay: number; who: 'men' | 'women' | 'any'; min?: number; from?: number; learned?: boolean; literate?: boolean; farm?: boolean; cls?: RjClass[]; kind?: 'ganho' }
/** Yearly earnings in mil-réis at the prices of 1850. */
export const RJ_TRADES: RjTrade[] = [
  { id: 'carregador', name: 'Porter', pay: 260, who: 'men', kind: 'ganho', desc: 'Sacks of coffee, pianos and barrels on your head, in gangs that sing to keep the pace.' },
  { id: 'quitandeira', name: 'Street seller', pay: 190, who: 'women', kind: 'ganho', desc: 'A tray of sweets, fruit and angu on your head, and a corner you defend.' },
  { id: 'lavadeira', name: 'Washerwoman', pay: 150, who: 'women', desc: 'The city’s laundry, beaten on the rocks at the Carioca fountain.' },
  { id: 'barbeiro', name: 'Barber', pay: 320, who: 'men', min: 40, desc: 'Shaving, cupping, pulling teeth — and playing in a barbers’ band on saints’ days.' },
  { id: 'sapateiro', name: 'Shoemaker', pay: 280, who: 'men', desc: 'Shoes for those who may wear them — the enslaved go barefoot, by custom.' },
  { id: 'alfaiate', name: 'Tailor', pay: 320, who: 'men', desc: 'Frock coats in black wool, in a city where it is never cold.' },
  { id: 'costureira', name: 'Seamstress', pay: 180, who: 'women', desc: 'Piecework for the French shops on the Rua do Ouvidor.' },
  { id: 'estivador', name: 'Stevedore', pay: 350, who: 'men', desc: 'Loading coffee onto the ships at the docks of the Saúde.' },
  { id: 'caixeiro', name: 'Shop clerk', pay: 280, who: 'men', cls: ['portuguese'], desc: 'Sleeping under the counter, sweeping at dawn, and hoping to marry the owner’s daughter.' },
  { id: 'comerciante', name: 'Shopkeeper', pay: 900, who: 'men', min: 45, cls: ['portuguese', 'court'], desc: 'A dry-goods shop: salt cod, wine, olive oil, credit, and an eye on the street.' },
  { id: 'tipografo', name: 'Typesetter', pay: 420, who: 'men', min: 45, literate: true, desc: 'Setting the abolitionist papers in lead type, letter by letter.' },
  { id: 'motorneiro', name: 'Tram driver', pay: 500, who: 'men', from: 1868, desc: 'The mule-drawn bondes, and from 1892 the electric ones.' },
  { id: 'operario', name: 'Factory hand', pay: 420, who: 'any', from: 1880, desc: 'The cotton mills of Bangu and the Gávea: twelve hours, and the whistle.' },
  { id: 'lavrador', name: 'Smallholder', pay: 220, who: 'any', farm: true, desc: 'Beans, manioc and maize on a rented plot at the edge of the fazenda.' },
  { id: 'colono', name: 'Coffee worker', pay: 250, who: 'any', farm: true, from: 1888, desc: 'Picking coffee for wages — the work the enslaved did until May 13th.' },
  { id: 'professor', name: 'Schoolteacher', pay: 600, who: 'any', min: 50, literate: true, desc: 'A public primary school, forty children and a slate each.' },
  { id: 'jornalista', name: 'Journalist', pay: 900, who: 'men', min: 55, literate: true, desc: 'The Jornal do Commercio, the Gazeta da Tarde — and duels over your articles.' },
  { id: 'medico', name: 'Physician', pay: 3000, who: 'men', min: 55, learned: true, desc: 'The Faculty of Medicine, yellow fever, and a carriage.' },
];
export const RJ_TRADE_BY_ID: Record<string, RjTrade> = Object.fromEntries(RJ_TRADES.map((t) => [t.id, t]));

export interface RjRank { id: string; title: string; pay: number; standing: number; smarts?: number }
export type RjTrack = 'politics' | 'law' | 'army' | 'navy';
export const RJ_TRACKS: Record<RjTrack, RjRank[]> = {
  politics: [
    { id: 'elector', title: 'Elector of the parish', pay: 0, standing: 0 },
    { id: 'vereador', title: 'Municipal councillor', pay: 600, standing: 25, smarts: 45 },
    { id: 'provincial', title: 'Provincial deputy', pay: 2000, standing: 45, smarts: 50 },
    { id: 'deputado', title: 'Deputy in the Chamber', pay: 6000, standing: 62, smarts: 54 },
    { id: 'senador', title: 'Senator', pay: 9000, standing: 82, smarts: 58 },
  ],
  law: [
    { id: 'student', title: 'Law student at São Paulo', pay: 0, standing: 0 },
    { id: 'bacharel', title: 'Bacharel — a lawyer', pay: 2000, standing: 25, smarts: 52 },
    { id: 'juiz', title: 'Municipal judge', pay: 3000, standing: 40, smarts: 55 },
    { id: 'desembargador', title: 'Desembargador of the Court of Appeal', pay: 8000, standing: 62, smarts: 58 },
    { id: 'supremo', title: 'Minister of the Supreme Court', pay: 15000, standing: 82, smarts: 60 },
  ],
  army: [
    { id: 'soldado', title: 'Private', pay: 200, standing: 0 },
    { id: 'cabo', title: 'Corporal', pay: 260, standing: 10 },
    { id: 'sargento', title: 'Sergeant', pay: 360, standing: 22 },
    { id: 'tenente', title: 'Lieutenant', pay: 1200, standing: 32, smarts: 45 },
    { id: 'capitao', title: 'Captain', pay: 2000, standing: 42, smarts: 48 },
    { id: 'coronel', title: 'Colonel', pay: 4500, standing: 58, smarts: 52 },
    { id: 'general', title: 'General', pay: 9000, standing: 78, smarts: 55 },
  ],
  navy: [
    { id: 'grumete', title: 'Ship’s boy', pay: 150, standing: 0 },
    { id: 'marinheiro', title: 'Sailor', pay: 220, standing: 10 },
    { id: 'cabo', title: 'Leading seaman', pay: 300, standing: 22 },
    { id: 'tenente', title: 'Lieutenant', pay: 1500, standing: 35, smarts: 48 },
    { id: 'capitao', title: 'Captain', pay: 3500, standing: 55, smarts: 52 },
    { id: 'almirante', title: 'Admiral', pay: 9000, standing: 80, smarts: 56 },
  ],
};

/** Prices against 1850: steady under the Empire, then the paper money of the Republic. */
export function priceLevel(y: number): number {
  if (y < 1889) return 1;
  if (y < 1898) return 2;
  if (y < 1915) return 2.2;
  if (y < 1920) return 3;
  return 3.6;
}
export const KEEP_ADULT = 120;
export const SCHOOL = 150;
export const FACULTY = 1500;
export const JORNAL = 0.75;
