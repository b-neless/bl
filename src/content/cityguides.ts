// City guides: the places below city level when you travel. Each city has
// districts, and each district has real sights — with the years they opened
// (or closed), what they cost, when they are best, and what you can buy there.
// Cities without a written guide get a plausible generic one (see genericGuide).
// Fees are per person in US dollars at today's prices; the engine converts.

export type SightKind = 'landmark' | 'viewpoint' | 'museum' | 'gallery' | 'palace' | 'religious' | 'history' | 'park' | 'beach' | 'hike' | 'market' | 'shopping' | 'food' | 'nightlife' | 'show' | 'sport' | 'zoo' | 'theme' | 'spa' | 'boat' | 'safari';
export type DistrictKind = 'centre' | 'old' | 'arty' | 'night' | 'posh' | 'water' | 'beach' | 'green' | 'market' | 'business';

export interface KindInfo { emoji: string; label: string; joy: number; smarts?: number; fitness?: number; calm?: number; outdoor?: boolean; evening?: boolean | 'only'; crowd?: number; kids?: number; health?: number }
export const KIND: Record<SightKind, KindInfo> = {
  landmark: { emoji: '🗼', label: 'Landmark', joy: 5, outdoor: true, crowd: 0.06, evening: true },
  viewpoint: { emoji: '🌇', label: 'View', joy: 5, outdoor: true, evening: true },
  museum: { emoji: '🏛️', label: 'Museum', joy: 3, smarts: 2, kids: 0.8 },
  gallery: { emoji: '🖼️', label: 'Art', joy: 3, smarts: 1, kids: 0.6 },
  palace: { emoji: '👑', label: 'Palace', joy: 4, smarts: 1 },
  religious: { emoji: '⛪', label: 'Sacred place', joy: 2, calm: 4, kids: 0.6 },
  history: { emoji: '🏺', label: 'History', joy: 4, smarts: 2, outdoor: true },
  park: { emoji: '🌳', label: 'Park', joy: 3, calm: 3, fitness: 1, outdoor: true, kids: 1.2 },
  beach: { emoji: '🏖️', label: 'Beach', joy: 6, calm: 5, outdoor: true, kids: 1.3 },
  hike: { emoji: '🥾', label: 'Outdoors', joy: 5, fitness: 3, outdoor: true },
  market: { emoji: '🧺', label: 'Market', joy: 3, crowd: 0.1, evening: true },
  shopping: { emoji: '🛍️', label: 'Shopping', joy: 2, crowd: 0.04 },
  food: { emoji: '🍜', label: 'Food', joy: 4, evening: true },
  nightlife: { emoji: '🍸', label: 'Nightlife', joy: 5, calm: 3, evening: 'only', kids: 0 },
  show: { emoji: '🎭', label: 'Show', joy: 6, evening: 'only' },
  sport: { emoji: '🏟️', label: 'Sport', joy: 6, evening: true, crowd: 0.04 },
  zoo: { emoji: '🦒', label: 'Animals', joy: 4, kids: 1.5 },
  theme: { emoji: '🎢', label: 'Theme park', joy: 6, kids: 1.6, crowd: 0.03 },
  spa: { emoji: '♨️', label: 'Spa', joy: 4, calm: 8, health: 1, kids: 0.4 },
  boat: { emoji: '⛵', label: 'On the water', joy: 5, outdoor: true, evening: true },
  safari: { emoji: '🦁', label: 'Wildlife', joy: 8, smarts: 1, outdoor: true, kids: 1.3 },
};

export interface Good { item: string; usd: number; label?: string; worth?: number }
export interface Sight {
  id: string; name: string; kind: SightKind; district: string; fee: number;
  from?: number; to?: number; shut?: [number, number];
  /** 1–3: how famous (crowds, queues, the thrill of finally seeing it). */
  fame?: number;
  love?: boolean; eve?: boolean; day?: boolean; wonder?: boolean; somber?: boolean;
  /** Day-of-year window when it happens (wraps over New Year if from > to). */
  season?: [number, number, string];
  note: string;
  buy?: Good[];
}
export interface District { id: string; name: string; kind: DistrictKind; vibe: string }
export interface CityGuide { country: string; city: string; districts: District[]; sights: Sight[]; generic?: boolean }

type DTuple = [string, string, DistrictKind, string];
type Opts = Partial<Omit<Sight, 'id' | 'name' | 'kind' | 'district' | 'fee' | 'note'>>;
type STuple = [string, string, SightKind, string, number, string, Opts?];
const GUIDES: CityGuide[] = [];
function g(country: string, city: string, ds: DTuple[], ss: STuple[]): void {
  GUIDES.push({ country, city, districts: ds.map(([id, name, kind, vibe]) => ({ id, name, kind, vibe })), sights: ss.map(([id, name, kind, district, fee, note, o]) => ({ id: `${country}.${city}.${id}`, name, kind, district, fee, note, ...(o ?? {}) })) });
}
const buy = (...xs: [string, number, string?, number?][]): Good[] => xs.map(([item, usd, label, worth]) => ({ item, usd, ...(label ? { label } : {}), ...(worth ? { worth } : {}) }));

// ------------------------------------------------------------------ Europe
g('fr', 'Paris', [
  ['louvre', 'Louvre & Tuileries', 'centre', 'Palaces, gardens and the Seine'],
  ['marais', 'Le Marais', 'old', 'Medieval lanes, falafel and tiny boutiques'],
  ['latin', 'Latin Quarter & Île de la Cité', 'arty', 'Students, bookshops and jazz cellars'],
  ['seventh', 'Eiffel Tower & the 7th', 'posh', 'Grand avenues and the Champ de Mars'],
  ['montmartre', 'Montmartre', 'arty', 'Painters, steep steps and the hill over Paris'],
], [
  ['eiffel', 'Eiffel Tower', 'landmark', 'seventh', 35, 'The lift to the top, and all of Paris below.', { from: 1889, fame: 3, love: true }],
  ['louvre', 'The Louvre', 'museum', 'louvre', 22, 'The Mona Lisa, and the crowd in front of her.', { from: 1793, fame: 3 }],
  ['orsay', 'Musée d’Orsay', 'gallery', 'seventh', 18, 'The Impressionists in an old railway station.', { from: 1986, fame: 2 }],
  ['notredame', 'Notre-Dame de Paris', 'religious', 'latin', 0, 'Gothic towers and rose windows over the Seine.', { fame: 3, shut: [2019, 2024] }],
  ['sacrecoeur', 'Sacré-Cœur', 'religious', 'montmartre', 0, 'White domes at the top of Montmartre.', { from: 1919, fame: 2 }],
  ['pompidou', 'Centre Pompidou', 'gallery', 'marais', 17, 'Modern art in a building turned inside out.', { from: 1977, shut: [2026, 2029] }],
  ['seine', 'Seine river cruise', 'boat', 'louvre', 18, 'Past Notre-Dame and under the lit bridges.', { from: 1949, love: true, eve: true }],
  ['moulin', 'Moulin Rouge', 'show', 'montmartre', 130, 'The cancan, feathers and champagne.', { from: 1889, fame: 2 }],
  ['luxembourg', 'Jardin du Luxembourg', 'park', 'latin', 0, 'Toy boats on the pond and iron chairs in the sun.'],
  ['enfants', 'Marché des Enfants Rouges', 'market', 'marais', 0, 'Paris’s oldest covered market.', { buy: buy(['wine', 30, 'Bottle of Bordeaux'], ['cheese', 15, 'Wedge of Comté'], ['champagne', 60]) }],
  ['bistro', 'Dinner in a bistro', 'food', 'latin', 45, 'Steak frites, a carafe of red, a waiter who has seen it all.'],
  ['jazz', 'Jazz cellar on Rue de la Huchette', 'nightlife', 'latin', 25, 'Swing dancing in a medieval vault.', { from: 1946 }],
  ['lafayette', 'Galeries Lafayette', 'shopping', 'louvre', 0, 'The stained-glass dome and the rooftop view.', { from: 1912, buy: buy(['scarf', 140, 'Silk scarf'], ['designer_bag', 2200], ['sunglasses', 260, 'Designer sunglasses']) }],
  ['versailles', 'Palace of Versailles', 'palace', 'louvre', 30, 'The Hall of Mirrors and gardens to the horizon.', { day: true, fame: 3 }],
]);
g('fr', 'Nice', [
  ['vieux', 'Vieux Nice', 'old', 'Ochre houses and washing lines'],
  ['promenade', 'Promenade des Anglais', 'beach', 'Palms, pebbles and the Baie des Anges'],
  ['cimiez', 'Cimiez', 'posh', 'Belle Époque villas on the hill'],
], [
  ['promenade', 'Promenade des Anglais', 'beach', 'promenade', 0, 'Seven kilometres of blue chairs and blue sea.', { fame: 2 }],
  ['saleya', 'Cours Saleya flower market', 'market', 'vieux', 0, 'Flowers in the morning, antiques on Mondays.', { buy: buy(['olive_oil', 25, 'Provençal olive oil'], ['souvenir', 15, 'Bag of lavender']) }],
  ['castlehill', 'Castle Hill', 'viewpoint', 'vieux', 0, 'The whole bay from the old castle’s hill.', { love: true }],
  ['matisse', 'Musée Matisse', 'gallery', 'cimiez', 12, 'Cut-outs and colour where he lived.', { from: 1963 }],
  ['socca', 'Socca in the old town', 'food', 'vieux', 6, 'Chickpea pancake, hot from the oven.'],
  ['monaco', 'Monaco & Monte-Carlo (day trip)', 'landmark', 'promenade', 20, 'The casino, the yachts and the palace.', { day: true }],
]);
g('gb', 'London', [
  ['westminster', 'Westminster', 'centre', 'Parliament, palaces and royal parks'],
  ['southbank', 'South Bank', 'water', 'Theatres, galleries and the river'],
  ['soho', 'Soho & Covent Garden', 'night', 'Theatreland, bars and late-night food'],
  ['kensington', 'South Kensington', 'posh', 'Museums and white stucco'],
  ['camden', 'Camden', 'arty', 'Markets, music and canal boats'],
  ['city', 'The City', 'old', 'Roman walls and glass towers'],
], [
  ['tower', 'Tower of London', 'history', 'city', 40, 'The Crown Jewels and the ravens.', { fame: 3 }],
  ['britmus', 'British Museum', 'museum', 'soho', 0, 'The Rosetta Stone and two million years of things.', { fame: 3 }],
  ['abbey', 'Westminster Abbey', 'religious', 'westminster', 35, 'Coronations, poets and kings.', { fame: 2 }],
  ['natmus', 'Natural History Museum', 'museum', 'kensington', 0, 'Dinosaurs under a cathedral of a hall.', { from: 1881, fame: 2 }],
  ['tate', 'Tate Modern', 'gallery', 'southbank', 0, 'Modern art in an old power station.', { from: 2000 }],
  ['eye', 'London Eye', 'viewpoint', 'southbank', 45, 'Half an hour in a glass capsule over the Thames.', { from: 2000, love: true, fame: 2 }],
  ['shard', 'View from The Shard', 'viewpoint', 'southbank', 40, 'The highest view in the city.', { from: 2013 }],
  ['westend', 'A West End musical', 'show', 'soho', 95, 'Velvet seats and a show that has run for decades.', { fame: 2 }],
  ['camdenmkt', 'Camden Market', 'market', 'camden', 0, 'Vintage clothes, records and street food.', { from: 1974, buy: buy(['vinyl', 25, 'Second-hand record'], ['leather_jacket', 150, 'Vintage leather jacket']) }],
  ['borough', 'Borough Market', 'food', 'southbank', 25, 'Street food under the railway arches.'],
  ['hydepark', 'Hyde Park', 'park', 'westminster', 0, 'Deckchairs, the Serpentine and Speakers’ Corner.'],
  ['pub', 'A pint in a Soho pub', 'nightlife', 'soho', 20, 'Standing room only on the pavement.'],
  ['palace', 'Buckingham Palace state rooms', 'palace', 'westminster', 40, 'Open in summer while the monarch is away.', { from: 1993 }],
  ['stonehenge', 'Stonehenge (day trip)', 'history', 'westminster', 35, 'Five thousand years of standing stones.', { day: true, fame: 2 }],
]);
g('gb', 'Edinburgh', [
  ['oldtown', 'Old Town', 'old', 'Closes, wynds and the castle rock'],
  ['newtown', 'New Town', 'posh', 'Georgian crescents and gardens'],
  ['leith', 'Leith', 'water', 'The old port, now bars and seafood'],
], [
  ['castle', 'Edinburgh Castle', 'history', 'oldtown', 25, 'The Honours of Scotland and the one o’clock gun.', { fame: 3 }],
  ['royalmile', 'The Royal Mile', 'landmark', 'oldtown', 0, 'Bagpipers from the castle to Holyrood.'],
  ['arthurs', 'Arthur’s Seat', 'hike', 'oldtown', 0, 'An extinct volcano in the middle of the city.'],
  ['natmus', 'National Museum of Scotland', 'museum', 'oldtown', 0, 'Dolly the sheep and the Lewis chessmen.', { from: 1866 }],
  ['whisky', 'Whisky tasting', 'food', 'oldtown', 25, 'Peat, smoke and sherry casks.', { from: 1988, buy: buy(['whisky', 70, 'Islay single malt']) }],
  ['pub', 'A pub in the Grassmarket', 'nightlife', 'oldtown', 15, 'Folk music under the castle.'],
  ['fringe', 'A Fringe show', 'show', 'oldtown', 15, 'Thousands of shows in every cellar and church hall.', { from: 1947, season: [213, 243, 'only in August'] }],
  ['britannia', 'Royal Yacht Britannia', 'museum', 'leith', 25, 'The late Queen’s floating palace.', { from: 1998 }],
  ['calton', 'Sunset on Calton Hill', 'viewpoint', 'newtown', 0, 'Spires, the Forth and the sky going pink.', { love: true }],
]);
g('ie', 'Dublin', [
  ['templebar', 'Temple Bar', 'night', 'Cobbles, fiddles and Guinness'],
  ['georgian', 'Georgian Dublin', 'posh', 'Coloured doors and Trinity College'],
  ['liberties', 'The Liberties', 'old', 'Breweries, distilleries and old gaols'],
  ['docklands', 'Docklands', 'water', 'The Liffey and the new quarter'],
], [
  ['kells', 'The Book of Kells at Trinity College', 'museum', 'georgian', 25, 'A gospel book from about 800, and the Long Room library.', { fame: 2 }],
  ['guinness', 'Guinness Storehouse', 'museum', 'liberties', 30, 'A pint at the top with the view.', { from: 2000, fame: 2 }],
  ['trad', 'Trad music in a pub', 'nightlife', 'templebar', 25, 'A session in the corner and a crowded bar.', { fame: 2 }],
  ['kilmainham', 'Kilmainham Gaol', 'history', 'liberties', 10, 'Where the leaders of the 1916 Rising were shot.', { from: 1966 }],
  ['natgallery', 'National Gallery of Ireland', 'gallery', 'georgian', 0, 'Caravaggio and Jack B. Yeats.', { from: 1864 }],
  ['howth', 'Howth cliff walk', 'hike', 'docklands', 5, 'Seals, gorse and the Irish Sea.'],
  ['jameson', 'Jameson Distillery Bow St.', 'food', 'liberties', 30, 'A tour and a tasting.', { from: 1997, buy: buy(['whisky', 45, 'Irish whiskey']) }],
  ['stephens', 'St Stephen’s Green', 'park', 'georgian', 0, 'Ducks, deckchairs and office lunches.'],
]);
g('it', 'Rome', [
  ['centro', 'Centro Storico', 'old', 'Piazzas, fountains and the Pantheon'],
  ['vatican', 'The Vatican & Prati', 'centre', 'St Peter’s and the papal museums'],
  ['trastevere', 'Trastevere', 'night', 'Ivy, cobbles and trattorias'],
  ['monti', 'Monti & the Forum', 'arty', 'Ancient Rome next to the city’s oldest quarter'],
], [
  ['colosseum', 'The Colosseum', 'history', 'monti', 20, 'Where fifty thousand Romans watched men and beasts die.', { fame: 3, wonder: true }],
  ['forum', 'Roman Forum & Palatine Hill', 'history', 'monti', 18, 'The heart of an empire, now columns and cats.', { fame: 2 }],
  ['vatmus', 'Vatican Museums & Sistine Chapel', 'museum', 'vatican', 25, 'Michelangelo’s ceiling, and a guard saying “No photo”.', { fame: 3 }],
  ['stpeters', 'St Peter’s Basilica', 'religious', 'vatican', 0, 'The dome, the Pietà and the queue.', { fame: 3 }],
  ['pantheon', 'The Pantheon', 'landmark', 'centro', 6, 'Two thousand years old and still standing, with a hole in the roof.', { fame: 2 }],
  ['trevi', 'Trevi Fountain', 'landmark', 'centro', 0, 'Throw a coin over your shoulder to come back.', { fame: 3, love: true }],
  ['borghese', 'Galleria Borghese', 'gallery', 'centro', 25, 'Bernini’s marble that looks like skin.', { from: 1903 }],
  ['trattoria', 'Cacio e pepe in Trastevere', 'food', 'trastevere', 35, 'Pecorino, pepper and a checked tablecloth.'],
  ['aperitivo', 'Aperitivo in Monti', 'nightlife', 'monti', 20, 'Spritz on the steps of the fountain.'],
  ['catacombs', 'Catacombs of the Appian Way', 'history', 'monti', 12, 'Miles of early Christian tombs underground.'],
]);
g('it', 'Venice', [
  ['sanmarco', 'San Marco', 'centre', 'The basilica, the pigeons and the lagoon'],
  ['rialto', 'Rialto & San Polo', 'market', 'The bridge and the fish market'],
  ['dorsoduro', 'Dorsoduro', 'arty', 'Galleries and quiet canals'],
  ['cannaregio', 'Cannaregio', 'old', 'Where Venetians actually live'],
], [
  ['basilica', 'St Mark’s Basilica', 'religious', 'sanmarco', 3, 'Golden mosaics on every surface.', { fame: 3 }],
  ['doges', 'Doge’s Palace', 'palace', 'sanmarco', 30, 'The Bridge of Sighs from the inside.', { fame: 2 }],
  ['gondola', 'A gondola ride', 'boat', 'rialto', 90, 'Thirty minutes through the back canals.', { love: true, fame: 2 }],
  ['rialtomkt', 'Rialto Market', 'market', 'rialto', 0, 'Fish, artichokes and the bridge above.', { buy: buy(['souvenir', 40, 'Carnival mask'], ['wine', 15, 'Prosecco']) }],
  ['guggenheim', 'Peggy Guggenheim Collection', 'gallery', 'dorsoduro', 16, 'Pollock and Picasso on the Grand Canal.', { from: 1980 }],
  ['murano', 'Murano glassblowers', 'shopping', 'cannaregio', 8, 'Furnaces and molten glass across the lagoon.', { buy: buy(['souvenir', 120, 'Murano glass vase', 1.2]) }],
  ['bacaro', 'Cicchetti and spritz crawl', 'nightlife', 'cannaregio', 25, 'Little bars, little plates.'],
  ['lido', 'The Lido', 'beach', 'sanmarco', 8, 'A real beach, ten minutes by boat.'],
  ['accademia', 'Gallerie dell’Accademia', 'gallery', 'dorsoduro', 15, 'Titian, Tintoretto and Bellini.'],
]);
g('it', 'Florence', [
  ['duomo', 'Duomo & the centre', 'centre', 'Marble, leather sellers and the Uffizi'],
  ['oltrarno', 'Oltrarno', 'arty', 'Workshops across the river'],
  ['santacroce', 'Santa Croce', 'old', 'Michelangelo’s tomb and steak houses'],
], [
  ['uffizi', 'Uffizi Gallery', 'gallery', 'duomo', 25, 'Botticelli’s Venus on her shell.', { fame: 3 }],
  ['duomo', 'Climb Brunelleschi’s dome', 'landmark', 'duomo', 30, '463 steps between the inner and outer shells.', { fame: 3 }],
  ['david', 'Michelangelo’s David', 'gallery', 'duomo', 16, 'Five metres of marble at the Accademia.', { from: 1873, fame: 3 }],
  ['ponte', 'Ponte Vecchio', 'landmark', 'oltrarno', 0, 'Goldsmiths’ shops on a medieval bridge.', { love: true }],
  ['piazzale', 'Sunset at Piazzale Michelangelo', 'viewpoint', 'oltrarno', 0, 'Terracotta roofs turning gold.', { love: true }],
  ['mercato', 'Mercato Centrale', 'market', 'duomo', 0, 'Leather stalls outside, food upstairs.', { buy: buy(['olive_oil', 25, 'Tuscan olive oil'], ['wine', 20, 'Chianti Classico'], ['leather_jacket', 220, 'Florentine leather jacket']) }],
  ['boboli', 'Boboli Gardens', 'park', 'oltrarno', 10, 'Grottoes and cypress avenues behind the Pitti Palace.'],
  ['bistecca', 'Bistecca alla fiorentina', 'food', 'santacroce', 50, 'A T-bone the size of a laptop.'],
  ['santacroce', 'Basilica of Santa Croce', 'religious', 'santacroce', 8, 'Michelangelo, Galileo and Machiavelli lie here.'],
]);
g('es', 'Barcelona', [
  ['gothic', 'Gothic Quarter', 'old', 'Medieval alleys and the cathedral'],
  ['eixample', 'Eixample', 'posh', 'Gaudí’s avenues'],
  ['barceloneta', 'Barceloneta', 'beach', 'Beach, seafood and the port'],
  ['gracia', 'Gràcia', 'arty', 'Village squares and late bars'],
  ['montjuic', 'Montjuïc', 'green', 'The hill of museums and the 1992 Olympics'],
], [
  ['sagrada', 'Sagrada Família', 'religious', 'eixample', 30, 'Gaudí’s basilica, still being built.', { from: 1882, fame: 3 }],
  ['guell', 'Park Güell', 'park', 'gracia', 12, 'Mosaic lizards and the city below.', { from: 1926, fame: 2 }],
  ['batllo', 'Casa Batlló', 'museum', 'eixample', 35, 'A house that looks like a dragon’s back.', { from: 2002 }],
  ['boqueria', 'La Boqueria', 'market', 'gothic', 0, 'Jamón, fruit juices and stalls since the 1200s.', { buy: buy(['olive_oil', 20], ['spices', 15, 'Saffron'], ['wine', 20, 'Rioja']) }],
  ['rambla', 'La Rambla', 'landmark', 'gothic', 0, 'Street performers and pickpockets.', { fame: 3 }],
  ['beach', 'Barceloneta Beach', 'beach', 'barceloneta', 0, 'Sand in the middle of the city.'],
  ['picasso', 'Museu Picasso', 'gallery', 'gothic', 15, 'The young Picasso, in five medieval palaces.', { from: 1963 }],
  ['campnou', 'Camp Nou', 'sport', 'eixample', 30, 'A Barça match, or the stadium tour.', { from: 1957, shut: [2023, 2025], fame: 2 }],
  ['fountain', 'Magic Fountain of Montjuïc', 'show', 'montjuic', 0, 'Water, light and music.', { from: 1929, love: true }],
  ['tapas', 'Tapas and vermouth in Gràcia', 'food', 'gracia', 30, 'Patatas bravas on a plaça.'],
]);
g('es', 'Madrid', [
  ['centro', 'Sol & the centre', 'centre', 'The palace and Plaza Mayor'],
  ['latina', 'La Latina', 'old', 'Tapas bars and the Sunday flea market'],
  ['retiro', 'Retiro & the Prado', 'green', 'The Golden Triangle of art'],
  ['malasana', 'Malasaña', 'night', 'Where the Movida never stopped'],
], [
  ['prado', 'Museo del Prado', 'gallery', 'retiro', 18, 'Velázquez, Goya and Bosch’s Garden of Earthly Delights.', { from: 1819, fame: 3 }],
  ['reina', 'Reina Sofía', 'gallery', 'retiro', 12, 'Picasso’s Guernica.', { from: 1992 }],
  ['retiropark', 'Retiro Park', 'park', 'retiro', 0, 'Rowing boats on the lake.', { love: true }],
  ['palace', 'Royal Palace', 'palace', 'centro', 15, '3,418 rooms, the largest in Western Europe.'],
  ['sanmiguel', 'Mercado de San Miguel', 'food', 'centro', 25, 'Oysters and croquetas under iron and glass.'],
  ['flamenco', 'A flamenco tablao', 'show', 'centro', 45, 'Stamping, clapping and a voice that breaks your heart.'],
  ['bernabeu', 'Santiago Bernabéu', 'sport', 'centro', 35, 'Real Madrid at home.', { from: 1947, fame: 2 }],
  ['tapas', 'Tapas crawl in La Latina', 'food', 'latina', 25, 'A caña and a free tapa in every bar.'],
  ['rastro', 'El Rastro flea market', 'market', 'latina', 0, 'Every Sunday since the 1700s.', { buy: buy(['old_coins', 30, 'Tin of old pesetas'], ['vinyl', 15, 'Old Spanish record']) }],
  ['bars', 'Bars in Malasaña', 'nightlife', 'malasana', 20, 'Dinner at ten, bed at five.'],
  ['toledo', 'Toledo (day trip)', 'history', 'centro', 15, 'The city of three cultures on its hill.', { day: true }],
]);
g('pt', 'Lisbon', [
  ['alfama', 'Alfama', 'old', 'Tangled lanes, fado and the castle'],
  ['baixa', 'Baixa & Chiado', 'centre', 'Rebuilt after the earthquake of 1755'],
  ['bairroalto', 'Bairro Alto', 'night', 'Street drinking in narrow lanes'],
  ['belem', 'Belém', 'water', 'Where the explorers set sail'],
], [
  ['belemtower', 'Belém Tower', 'history', 'belem', 10, 'A fortress in the river.', { fame: 2 }],
  ['jeronimos', 'Jerónimos Monastery', 'religious', 'belem', 12, 'Vasco da Gama’s tomb, in stone lace.'],
  ['pasteis', 'Pastéis de Belém', 'food', 'belem', 5, 'Custard tarts from the secret recipe.', { from: 1837 }],
  ['tram28', 'Tram 28', 'landmark', 'alfama', 4, 'A yellow tram rattling up impossible hills.', { from: 1914, fame: 2 }],
  ['fado', 'Fado in Alfama', 'show', 'alfama', 35, 'Songs of longing by candlelight.', { love: true }],
  ['castle', 'São Jorge Castle', 'history', 'alfama', 15, 'Peacocks and the best view of the Tagus.'],
  ['ba', 'Bairro Alto by night', 'nightlife', 'bairroalto', 15, 'Plastic cups and a whole neighbourhood outside.'],
  ['oceanario', 'Oceanário de Lisboa', 'zoo', 'belem', 25, 'Sunfish and sharks in one enormous tank.', { from: 1998 }],
  ['lxfactory', 'LX Factory', 'market', 'belem', 0, 'Bookshops and studios in an old mill.', { from: 2008, buy: buy(['souvenir', 25, 'Azulejo tile'], ['wine', 25, 'Bottle of port']) }],
  ['sintra', 'Sintra (day trip)', 'palace', 'baixa', 20, 'Fairy-tale palaces in the forest.', { day: true, love: true }],
]);
g('nl', 'Amsterdam', [
  ['centrum', 'Centrum & the canal ring', 'old', 'Gabled houses on the canal belt'],
  ['jordaan', 'Jordaan', 'arty', 'Brown cafés and Sunday markets'],
  ['museum', 'Museum Quarter', 'posh', 'The Rijksmuseum and Vondelpark'],
  ['pijp', 'De Pijp', 'night', 'Markets, bars and food'],
], [
  ['rijks', 'Rijksmuseum', 'museum', 'museum', 25, 'Rembrandt’s Night Watch.', { from: 1885, fame: 3 }],
  ['vangogh', 'Van Gogh Museum', 'gallery', 'museum', 22, 'The sunflowers and the bedroom in Arles.', { from: 1973, fame: 3 }],
  ['annefrank', 'Anne Frank House', 'history', 'jordaan', 16, 'The secret annex behind the bookcase.', { from: 1960, fame: 3, somber: true }],
  ['canal', 'Canal cruise', 'boat', 'centrum', 20, 'Under the bridges at dusk.', { love: true }],
  ['vondel', 'Vondelpark', 'park', 'museum', 0, 'Bicycles, picnics and free concerts.'],
  ['albertcuyp', 'Albert Cuyp Market', 'market', 'pijp', 0, 'Stroopwafels hot off the iron.', { from: 1905, buy: buy(['cheese', 30, 'Wheel of aged Gouda'], ['souvenir', 20, 'Delftware tile'], ['houseplant', 12, 'Bag of tulip bulbs']) }],
  ['browncafe', 'A brown café', 'nightlife', 'jordaan', 20, 'Old wood, candles and jenever.'],
  ['bike', 'Cycle along the Amstel', 'hike', 'centrum', 15, 'Windmills twenty minutes from the centre.'],
]);
g('de', 'Berlin', [
  ['mitte', 'Mitte', 'centre', 'Museum Island, the Gate and the line of the Wall'],
  ['kreuzberg', 'Kreuzberg & Friedrichshain', 'night', 'Clubs, kebabs and the East Side Gallery'],
  ['prenzlauer', 'Prenzlauer Berg', 'arty', 'Cafés and flea markets in old East Berlin'],
  ['charlottenburg', 'Charlottenburg', 'posh', 'The palace and the old West End'],
], [
  ['gate', 'Brandenburg Gate', 'landmark', 'mitte', 0, 'From 1961 to 1989 it stood in no-man’s-land behind the Wall.', { fame: 3 }],
  ['reichstag', 'Reichstag dome', 'viewpoint', 'mitte', 0, 'A glass dome over the parliament.', { from: 1999 }],
  ['pergamon', 'Pergamon Museum', 'museum', 'mitte', 14, 'The Ishtar Gate of Babylon.', { from: 1930, shut: [2024, 2027] }],
  ['checkpoint', 'Checkpoint Charlie', 'history', 'mitte', 0, 'The crossing between the American and Soviet sectors.', { from: 1961 }],
  ['wall', 'Berlin Wall Memorial', 'history', 'prenzlauer', 0, 'The death strip, preserved.', { from: 1998, somber: true }],
  ['eastside', 'East Side Gallery', 'gallery', 'kreuzberg', 0, 'A mile of the Wall, painted.', { from: 1990 }],
  ['club', 'A Berlin techno club', 'nightlife', 'kreuzberg', 25, 'Getting past the bouncer is the hard part.', { from: 1991 }],
  ['currywurst', 'Currywurst', 'food', 'kreuzberg', 6, 'Invented here in 1949.', { from: 1949 }],
  ['tvtower', 'TV Tower', 'viewpoint', 'mitte', 25, 'East Germany’s proudest landmark.', { from: 1969 }],
  ['zoo', 'Berlin Zoo', 'zoo', 'charlottenburg', 25, 'Germany’s oldest zoo.'],
  ['mauerpark', 'Mauerpark flea market', 'market', 'prenzlauer', 0, 'Karaoke in the amphitheatre on Sundays.', { from: 2004, buy: buy(['vinyl', 15, 'East German record'], ['film_camera', 60, 'East German Praktica camera']) }],
]);
g('de', 'Munich', [
  ['altstadt', 'Altstadt', 'old', 'Marienplatz and the beer halls'],
  ['maxvorstadt', 'Maxvorstadt', 'arty', 'Galleries and students'],
  ['schwabing', 'Schwabing & the English Garden', 'green', 'Beer gardens and river surfers'],
], [
  ['marienplatz', 'Marienplatz & the Glockenspiel', 'landmark', 'altstadt', 0, 'Dancing figures in the town hall tower.', { from: 1908 }],
  ['englisch', 'The English Garden', 'park', 'schwabing', 0, 'Surfers on the Eisbach wave.'],
  ['hofbrau', 'Hofbräuhaus', 'nightlife', 'altstadt', 25, 'Litre steins and an oompah band.', { fame: 2 }],
  ['deutsches', 'Deutsches Museum', 'museum', 'altstadt', 15, 'Mines, planes and the first diesel engine.', { from: 1925 }],
  ['bmw', 'BMW Museum', 'museum', 'schwabing', 10, 'A century of cars.', { from: 1973 }],
  ['nymphenburg', 'Nymphenburg Palace', 'palace', 'maxvorstadt', 15, 'Summer palace of the Bavarian kings.'],
  ['pinakothek', 'Alte Pinakothek', 'gallery', 'maxvorstadt', 9, 'Dürer and Rubens.', { from: 1836 }],
  ['viktualien', 'Viktualienmarkt', 'market', 'altstadt', 0, 'Weisswurst and pretzels before noon.', { buy: buy(['beer_pack', 12, 'Bavarian beer']) }],
  ['neuschwanstein', 'Neuschwanstein Castle (day trip)', 'palace', 'altstadt', 25, 'Mad King Ludwig’s fairy-tale castle.', { from: 1886, day: true, love: true, fame: 3 }],
  ['dachau', 'Dachau Memorial', 'history', 'maxvorstadt', 0, 'The first Nazi concentration camp.', { from: 1965, somber: true }],
]);
g('pl', 'Krakow', [
  ['oldtown', 'Old Town', 'old', 'The great square and Wawel Hill'],
  ['kazimierz', 'Kazimierz', 'arty', 'The old Jewish quarter, now cafés and bars'],
  ['podgorze', 'Podgórze', 'old', 'Across the river, where the ghetto was'],
], [
  ['rynek', 'Main Square & Cloth Hall', 'market', 'oldtown', 0, 'The trumpeter plays from the tower every hour.', { fame: 2, buy: buy(['necklace_gold', 90, 'Amber necklace', 0.4], ['souvenir', 10, 'Wooden folk carving']) }],
  ['wawel', 'Wawel Castle & Cathedral', 'palace', 'oldtown', 15, 'Polish kings and a dragon’s den.'],
  ['synagogues', 'Kazimierz synagogues', 'religious', 'kazimierz', 5, 'Five centuries of Jewish Kraków.'],
  ['schindler', 'Schindler’s Factory', 'museum', 'podgorze', 8, 'Kraków under occupation.', { from: 2010 }],
  ['auschwitz', 'Auschwitz-Birkenau Memorial (day trip)', 'history', 'oldtown', 0, 'More than a million people were murdered here.', { from: 1947, day: true, somber: true, fame: 2 }],
  ['wieliczka', 'Wieliczka Salt Mine (day trip)', 'history', 'podgorze', 30, 'Chapels carved from salt, deep underground.', { day: true }],
  ['zapiekanka', 'Zapiekanka at Plac Nowy', 'food', 'kazimierz', 3, 'Half a baguette, mushrooms and cheese.'],
  ['vodka', 'Vodka bars in Kazimierz', 'nightlife', 'kazimierz', 10, 'Cherry vodka and pickled herring.'],
]);
g('gr', 'Athens', [
  ['plaka', 'Plaka & the Acropolis', 'old', 'Whitewashed lanes under the rock'],
  ['monastiraki', 'Monastiraki & Psyrri', 'market', 'Flea market by day, bars by night'],
  ['kolonaki', 'Kolonaki', 'posh', 'Boutiques and the hill of Lycabettus'],
], [
  ['acropolis', 'The Acropolis', 'history', 'plaka', 30, 'The Parthenon, 2,400 years on.', { fame: 3 }],
  ['acromus', 'Acropolis Museum', 'museum', 'plaka', 20, 'The Caryatids and a glass floor over ruins.', { from: 2009 }],
  ['natarch', 'National Archaeological Museum', 'museum', 'kolonaki', 12, 'The mask of Agamemnon.', { from: 1889 }],
  ['agora', 'Ancient Agora', 'history', 'monastiraki', 12, 'Where Socrates argued in the market.'],
  ['flea', 'Monastiraki flea market', 'market', 'monastiraki', 0, 'Everything from icons to army surplus.', { buy: buy(['olive_oil', 15, 'Cretan olive oil'], ['souvenir', 8, 'Evil-eye charm'], ['old_coins', 25, 'Tin of old drachmas']) }],
  ['lycabettus', 'Sunset on Lycabettus Hill', 'viewpoint', 'kolonaki', 0, 'Athens to the sea, lit up.', { love: true }],
  ['taverna', 'A taverna in Plaka', 'food', 'plaka', 30, 'Grilled octopus and retsina.'],
  ['psyrri', 'Bars in Psyrri', 'nightlife', 'monastiraki', 20, 'Rooftops facing the Parthenon.'],
  ['stadium', 'Panathenaic Stadium', 'landmark', 'kolonaki', 12, 'All marble; home of the first modern Olympics.', { from: 1896 }],
  ['sounion', 'Temple of Poseidon at Sounion (day trip)', 'history', 'plaka', 20, 'Columns on a cliff over the Aegean.', { day: true, love: true }],
]);
g('tr', 'Istanbul', [
  ['sultanahmet', 'Sultanahmet', 'old', 'Mosques, palaces and Byzantium beneath'],
  ['bazaar', 'The Grand Bazaar & Eminönü', 'market', 'Four thousand shops and the spice market'],
  ['beyoglu', 'Beyoğlu & Galata', 'night', 'Istiklal Avenue and rooftop bars'],
  ['kadikoy', 'Kadıköy', 'arty', 'The Asian side, cafés and fish'],
], [
  ['hagia', 'Hagia Sophia', 'religious', 'sultanahmet', 0, 'A church for 900 years, then a mosque; a museum from 1935 to 2020.', { fame: 3 }],
  ['bluemosque', 'The Blue Mosque', 'religious', 'sultanahmet', 0, 'Twenty thousand blue tiles.', { fame: 2 }],
  ['topkapi', 'Topkapı Palace', 'palace', 'sultanahmet', 40, 'The harem and the sultans’ treasure.', { from: 1924 }],
  ['grandbazaar', 'Grand Bazaar', 'market', 'bazaar', 0, 'Tea with every carpet dealer.', { fame: 3, buy: buy(['rug', 900, 'Turkish carpet', 1.1], ['spices', 12, 'Turkish spices'], ['tea_box', 10, 'Turkish tea'], ['souvenir', 8, 'Evil-eye charm']) }],
  ['cistern', 'Basilica Cistern', 'history', 'sultanahmet', 30, 'A drowned forest of columns, and Medusa’s head.'],
  ['bosphorus', 'Bosphorus cruise', 'boat', 'bazaar', 15, 'Europe on one side, Asia on the other.', { love: true }],
  ['galata', 'Galata Tower', 'viewpoint', 'beyoglu', 30, 'The Golden Horn at sunset.'],
  ['meyhane', 'Meze and rakı', 'food', 'beyoglu', 40, 'A long dinner in a meyhane.'],
  ['hammam', 'A Turkish bath', 'spa', 'sultanahmet', 60, 'Steam, marble and a thorough scrub.'],
  ['kadikoy', 'Ferry to Kadıköy market', 'food', 'kadikoy', 5, 'Fish sandwiches and pickle juice.'],
]);
g('no', 'Oslo', [
  ['sentrum', 'Sentrum & Bjørvika', 'centre', 'The Opera House on the fjord'],
  ['bygdoy', 'Bygdøy', 'green', 'Peninsula of ships and museums'],
  ['frogner', 'Frogner', 'posh', 'Vigeland’s sculptures'],
  ['grunerlokka', 'Grünerløkka', 'night', 'Old factories and bars'],
], [
  ['vikingship', 'Viking Ship Museum', 'museum', 'bygdoy', 12, 'The Oseberg and Gokstad ships.', { from: 1926, shut: [2021, 2026], fame: 2 }],
  ['opera', 'The Opera House roof', 'landmark', 'sentrum', 0, 'Walk up the roof into the fjord.', { from: 2008 }],
  ['vigeland', 'Vigeland Park', 'park', 'frogner', 0, '212 sculptures of human life.'],
  ['fram', 'Fram Museum', 'museum', 'bygdoy', 15, 'Amundsen’s polar ship.', { from: 1936 }],
  ['munch', 'Munch Museum', 'gallery', 'sentrum', 18, 'The Scream.', { from: 1963 }],
  ['fjord', 'Oslofjord boat trip', 'boat', 'sentrum', 30, 'Islands and summer houses.', { love: true }],
  ['seafood', 'Seafood at Aker Brygge', 'food', 'sentrum', 60, 'Prawns by the harbour.'],
  ['bars', 'Bars in Grünerløkka', 'nightlife', 'grunerlokka', 30, 'Nine-pound beers and cool people.'],
]);
g('no', 'Tromso', [
  ['island', 'Tromsø island', 'centre', 'Wooden houses at 69° north'],
  ['tromsdalen', 'Tromsdalen', 'green', 'Mountains across the bridge'],
], [
  ['aurora', 'Northern lights chase', 'safari', 'tromsdalen', 120, 'Out of town in the dark, waiting for the sky to move.', { season: [244, 90, 'only from September to March'], love: true, fame: 2, eve: true }],
  ['cathedral', 'Arctic Cathedral', 'religious', 'tromsdalen', 8, 'Triangles of white concrete like an iceberg.', { from: 1965 }],
  ['cablecar', 'Fjellheisen cable car', 'viewpoint', 'tromsdalen', 35, 'The city and the fjords from 421 metres.', { from: 1961 }],
  ['husky', 'Husky sledding', 'hike', 'tromsdalen', 150, 'Twelve dogs and a lot of noise.'],
  ['polaria', 'Polaria', 'zoo', 'island', 20, 'Bearded seals in an Arctic aquarium.', { from: 1998 }],
]);
g('se', 'Stockholm', [
  ['gamlastan', 'Gamla Stan', 'old', 'The medieval island'],
  ['djurgarden', 'Djurgården', 'green', 'Museums and parkland'],
  ['sodermalm', 'Södermalm', 'night', 'Vintage shops and bars'],
  ['norrmalm', 'Norrmalm', 'centre', 'Shops and the waterfront'],
], [
  ['vasa', 'Vasa Museum', 'museum', 'djurgarden', 20, 'A warship that sank on her maiden voyage in 1628.', { from: 1962, fame: 2 }],
  ['abba', 'ABBA The Museum', 'museum', 'djurgarden', 30, 'Sing on stage with holograms.', { from: 2013 }],
  ['skansen', 'Skansen', 'zoo', 'djurgarden', 20, 'Old Sweden in a park, with elk and bears.', { from: 1891 }],
  ['palace', 'The Royal Palace', 'palace', 'gamlastan', 20, 'Changing of the guard.'],
  ['archipelago', 'Archipelago boat trip', 'boat', 'norrmalm', 30, 'Some of the 30,000 islands.', { love: true }],
  ['fika', 'Fika in Gamla Stan', 'food', 'gamlastan', 10, 'Cinnamon buns and strong coffee.'],
  ['bars', 'Bars in Södermalm', 'nightlife', 'sodermalm', 25, 'Cocktails on the cliffs.'],
  ['fotografiska', 'Fotografiska', 'gallery', 'sodermalm', 25, 'Photography in an old customs house.', { from: 2010 }],
]);
// ------------------------------------------------------------------ The Americas
g('us', 'New York', [
  ['midtown', 'Midtown', 'centre', 'Skyscrapers, Times Square and Broadway'],
  ['lower', 'Lower Manhattan', 'old', 'Wall Street, ferries and the memorial'],
  ['village', 'Greenwich Village', 'arty', 'Brownstones, jazz and comedy clubs'],
  ['uptown', 'Upper East Side & Central Park', 'posh', 'Museum Mile and the park'],
  ['brooklyn', 'Brooklyn', 'night', 'Bridges, bars and pizza'],
], [
  ['empire', 'Empire State Building', 'viewpoint', 'midtown', 45, 'The 86th-floor deck, the wind and the whole city.', { from: 1931, fame: 3, love: true }],
  ['liberty', 'Statue of Liberty', 'landmark', 'lower', 25, 'The ferry out to Liberty Island.', { from: 1886, fame: 3 }],
  ['met', 'The Metropolitan Museum of Art', 'museum', 'uptown', 30, 'An Egyptian temple, armour and Van Gogh.', { fame: 3 }],
  ['moma', 'MoMA', 'gallery', 'midtown', 30, 'Starry Night and a soup can.', { from: 1939 }],
  ['centralpark', 'Central Park', 'park', 'uptown', 0, 'Rowing boats, horse carriages and joggers.', { from: 1858, love: true, fame: 2 }],
  ['broadway', 'A Broadway show', 'show', 'midtown', 150, 'The lights go down on 44th Street.', { fame: 3 }],
  ['wtc', 'Top of the World Trade Center', 'viewpoint', 'lower', 25, 'The deck on the 107th floor of the South Tower.', { from: 1975, to: 2001 }],
  ['memorial', '9/11 Memorial & Museum', 'history', 'lower', 33, 'Two pools where the towers stood.', { from: 2011, somber: true }],
  ['oneworld', 'One World Observatory', 'viewpoint', 'lower', 45, 'The tallest building in the Western Hemisphere.', { from: 2015 }],
  ['bridge', 'Walk the Brooklyn Bridge', 'landmark', 'brooklyn', 0, 'Manhattan’s skyline behind you.', { from: 1883 }],
  ['highline', 'The High Line', 'park', 'village', 0, 'A railway turned into a garden in the air.', { from: 2009 }],
  ['vanguard', 'Jazz at the Village Vanguard', 'nightlife', 'village', 45, 'The most famous basement in jazz.', { from: 1935 }],
  ['katz', 'Pastrami at Katz’s Delicatessen', 'food', 'lower', 30, 'A sandwich taller than it is wide.', { from: 1888 }],
  ['coney', 'Coney Island', 'theme', 'brooklyn', 30, 'The Cyclone and hot dogs on the boardwalk.', { from: 1903 }],
]);
g('us', 'Los Angeles', [
  ['hollywood', 'Hollywood', 'centre', 'Stars on the pavement and the sign on the hill'],
  ['santamonica', 'Santa Monica & Venice', 'beach', 'Piers, skaters and the Pacific'],
  ['downtown', 'Downtown', 'business', 'Tacos, towers and the Arts District'],
  ['beverly', 'Beverly Hills', 'posh', 'Mansions and Rodeo Drive'],
], [
  ['walk', 'Hollywood Walk of Fame', 'landmark', 'hollywood', 0, 'Find your favourite star’s star.', { from: 1960, fame: 3 }],
  ['griffith', 'Griffith Observatory', 'viewpoint', 'hollywood', 0, 'The city lights and the Hollywood sign.', { from: 1935, love: true }],
  ['universal', 'Universal Studios Hollywood', 'theme', 'hollywood', 110, 'The studio tour and the rides.', { from: 1964, fame: 2 }],
  ['pier', 'Santa Monica Pier', 'landmark', 'santamonica', 0, 'A Ferris wheel over the beach.', { from: 1909 }],
  ['getty', 'The Getty Center', 'gallery', 'beverly', 0, 'Van Gogh’s Irises on a hilltop.', { from: 1997 }],
  ['venice', 'Venice Beach boardwalk', 'beach', 'santamonica', 0, 'Muscle Beach and street performers.'],
  ['disneyland', 'Disneyland (day trip)', 'theme', 'downtown', 120, 'The original Magic Kingdom in Anaheim.', { from: 1955, day: true, fame: 3 }],
  ['tacos', 'Taco trucks', 'food', 'downtown', 10, 'Al pastor at midnight.'],
  ['rodeo', 'Rodeo Drive', 'shopping', 'beverly', 0, 'Window shopping, at least.', { buy: buy(['designer_bag', 2500], ['sunglasses', 350, 'Designer sunglasses'], ['watch_luxury', 7000]) }],
  ['bowl', 'A concert at the Hollywood Bowl', 'show', 'hollywood', 60, 'Picnics under the stars.', { from: 1922 }],
]);
g('us', 'Miami', [
  ['southbeach', 'South Beach', 'beach', 'Art Deco and turquoise water'],
  ['littlehavana', 'Little Havana', 'old', 'Cuban coffee and dominoes'],
  ['wynwood', 'Wynwood', 'arty', 'Warehouses covered in murals'],
  ['brickell', 'Brickell', 'business', 'Towers by the bay'],
], [
  ['sobe', 'South Beach', 'beach', 'southbeach', 0, 'Lifeguard huts in pastel colours.', { fame: 2 }],
  ['deco', 'Art Deco Historic District', 'landmark', 'southbeach', 0, 'Neon and 1930s hotels on Ocean Drive.'],
  ['calle8', 'Calle Ocho & a cafecito', 'food', 'littlehavana', 10, 'Croquetas and old men playing dominoes.'],
  ['wynwoodwalls', 'Wynwood Walls', 'gallery', 'wynwood', 12, 'Street art from around the world.', { from: 2009 }],
  ['everglades', 'Everglades airboat (day trip)', 'safari', 'brickell', 40, 'Alligators in the sawgrass.', { day: true }],
  ['clubs', 'Clubs on South Beach', 'nightlife', 'southbeach', 40, 'Velvet ropes and bottle service.'],
  ['vizcaya', 'Vizcaya Museum & Gardens', 'palace', 'brickell', 25, 'An Italian villa on the bay.', { from: 1953 }],
]);
g('ca', 'Toronto', [
  ['downtown', 'Downtown', 'centre', 'The CN Tower and the lake'],
  ['kensington', 'Kensington Market & Chinatown', 'arty', 'Vintage shops and dumplings'],
  ['distillery', 'Distillery District & St Lawrence', 'old', 'Victorian brick and the market'],
  ['islands', 'Toronto Islands', 'green', 'Beaches across the harbour'],
], [
  ['cntower', 'CN Tower', 'viewpoint', 'downtown', 45, 'A glass floor 342 metres up.', { from: 1976, fame: 3 }],
  ['rom', 'Royal Ontario Museum', 'museum', 'downtown', 25, 'Dinosaurs and a crystal of a building.', { from: 1914 }],
  ['kensington', 'Kensington Market', 'market', 'kensington', 0, 'Cheese, empanadas and second-hand everything.', { buy: buy(['souvenir', 15, 'Maple syrup'], ['vinyl', 20, 'Second-hand record']) }],
  ['stlawrence', 'St Lawrence Market', 'food', 'distillery', 15, 'Peameal bacon sandwiches.'],
  ['distillery', 'Distillery District', 'landmark', 'distillery', 0, 'Cobbled lanes in an old whisky works.', { from: 2003 }],
  ['ferry', 'Ferry to the Toronto Islands', 'boat', 'islands', 9, 'The skyline from the water.'],
  ['hockey', 'Hockey Hall of Fame', 'museum', 'downtown', 25, 'The Stanley Cup itself.', { from: 1961 }],
  ['leafs', 'A Maple Leafs game', 'sport', 'downtown', 120, 'Hockey, the national religion.'],
  ['niagara', 'Niagara Falls (day trip)', 'landmark', 'downtown', 30, 'The boat into the spray.', { day: true, love: true, fame: 3 }],
]);
g('ca', 'Montreal', [
  ['old', 'Old Montreal', 'old', 'Cobbles and the basilica'],
  ['plateau', 'The Plateau', 'arty', 'Spiral staircases and bagel ovens'],
  ['downtown', 'Downtown', 'centre', 'Festivals and the underground city'],
  ['olympic', 'Olympic Park', 'green', 'The 1976 stadium'],
], [
  ['basilica', 'Notre-Dame Basilica', 'religious', 'old', 15, 'Deep blue and gold inside.', { from: 1829, fame: 2 }],
  ['mountroyal', 'Mount Royal', 'hike', 'plateau', 0, 'The mountain in the middle of the city.'],
  ['bagels', 'Bagels from the wood oven', 'food', 'plateau', 5, 'Sesame, warm, at three in the morning.', { from: 1957 }],
  ['poutine', 'Poutine at midnight', 'food', 'plateau', 10, 'Chips, curds and gravy.'],
  ['jazzfest', 'Montreal Jazz Festival', 'show', 'downtown', 0, 'Free stages all over downtown.', { from: 1980, season: [176, 190, 'only in late June and early July'] }],
  ['biodome', 'Biodôme', 'zoo', 'olympic', 25, 'Four ecosystems in the old velodrome.', { from: 1992 }],
  ['jeantalon', 'Jean-Talon Market', 'market', 'plateau', 0, 'Strawberries, cheese and ice cider.', { from: 1933, buy: buy(['souvenir', 15, 'Maple syrup']) }],
  ['habs', 'A Canadiens game', 'sport', 'downtown', 120, 'Twenty-four Stanley Cups of history.'],
]);
g('mx', 'Mexico City', [
  ['centro', 'Centro Histórico', 'old', 'The Zócalo and Aztec ruins'],
  ['roma', 'Roma & Condesa', 'arty', 'Art Deco, parks and taquerías'],
  ['coyoacan', 'Coyoacán', 'arty', 'Frida’s blue house'],
  ['chapultepec', 'Chapultepec & Polanco', 'green', 'The great park and its museums'],
], [
  ['zocalo', 'The Zócalo & the cathedral', 'landmark', 'centro', 0, 'One of the biggest squares in the world.', { fame: 2 }],
  ['templomayor', 'Templo Mayor', 'history', 'centro', 5, 'The great Aztec temple under the colonial city.', { from: 1987 }],
  ['anthro', 'National Museum of Anthropology', 'museum', 'chapultepec', 6, 'The Aztec Sun Stone.', { from: 1964, fame: 2 }],
  ['frida', 'Frida Kahlo Museum', 'gallery', 'coyoacan', 15, 'La Casa Azul.', { from: 1958 }],
  ['teotihuacan', 'Teotihuacan (day trip)', 'history', 'centro', 6, 'Climb the Pyramid of the Sun.', { day: true, fame: 2 }],
  ['xochimilco', 'Boats at Xochimilco', 'boat', 'coyoacan', 30, 'Painted boats and mariachis on the canals.', { love: true }],
  ['lucha', 'Lucha libre at Arena México', 'sport', 'centro', 15, 'Masked wrestlers and screaming grandmothers.', { from: 1956 }],
  ['tacos', 'Tacos al pastor', 'food', 'roma', 6, 'Pork from the spit, a slice of pineapple.'],
  ['bellas', 'Ballet Folklórico at Bellas Artes', 'show', 'centro', 40, 'A palace of marble and a Tiffany glass curtain.', { from: 1934 }],
  ['ciudadela', 'Mercado de la Ciudadela', 'market', 'centro', 0, 'Crafts from every state.', { buy: buy(['souvenir', 25, 'Talavera pottery'], ['rug', 180, 'Zapotec rug'], ['spices', 10, 'Mole paste']) }],
]);
g('mx', 'Cancun', [
  ['hotelzone', 'Hotel Zone', 'beach', 'A strip of sand between lagoon and sea'],
  ['centro', 'El Centro', 'centre', 'Where people who work in Cancún live'],
], [
  ['beaches', 'Hotel Zone beaches', 'beach', 'hotelzone', 0, 'White sand and Caribbean blue.', { from: 1974, fame: 2 }],
  ['chichen', 'Chichén Itzá (day trip)', 'history', 'centro', 35, 'El Castillo, the Maya pyramid.', { day: true, wonder: true, fame: 3 }],
  ['isla', 'Ferry to Isla Mujeres', 'boat', 'hotelzone', 20, 'Golf carts and a lazy island.'],
  ['cenote', 'Swim in a cenote', 'hike', 'centro', 15, 'Cold water in a limestone sinkhole.'],
  ['cocobongo', 'Coco Bongo', 'nightlife', 'hotelzone', 80, 'Acrobats, confetti and a very long night.', { from: 1997 }],
  ['musa', 'Underwater sculpture museum', 'boat', 'hotelzone', 50, 'Snorkel over statues on the seabed.', { from: 2009 }],
  ['tulum', 'Tulum ruins (day trip)', 'history', 'centro', 10, 'A Maya city on a cliff over the sea.', { day: true, love: true }],
  ['mercado28', 'Mercado 28', 'market', 'centro', 0, 'Hammocks and haggling.', { buy: buy(['souvenir', 30, 'Hammock'], ['spices', 10, 'Mexican vanilla']) }],
]);
g('br', 'Rio de Janeiro', [
  ['copacabana', 'Copacabana', 'beach', 'The wavy pavement and the beach'],
  ['ipanema', 'Ipanema & Leblon', 'posh', 'The girl from Ipanema’s beach'],
  ['centro', 'Centro', 'old', 'Colonial churches and the Selarón steps'],
  ['lapa', 'Lapa & Santa Teresa', 'night', 'Samba under the arches'],
], [
  ['cristo', 'Christ the Redeemer', 'landmark', 'centro', 20, 'Arms open over the city from Corcovado.', { from: 1931, fame: 3, wonder: true }],
  ['sugarloaf', 'Sugarloaf Mountain cable car', 'viewpoint', 'copacabana', 30, 'The bay at sunset.', { from: 1912, love: true, fame: 2 }],
  ['copa', 'Copacabana Beach', 'beach', 'copacabana', 0, 'Caipirinhas and volleyball.', { fame: 3 }],
  ['ipa', 'Ipanema Beach', 'beach', 'ipanema', 0, 'Applause for the sunset at Arpoador.'],
  ['maracana', 'A match at the Maracanã', 'sport', 'centro', 25, 'Flamengo or Fluminense, and noise.', { from: 1950, fame: 2 }],
  ['samba', 'Samba in Lapa', 'nightlife', 'lapa', 15, 'Street parties until dawn.'],
  ['selaron', 'Escadaria Selarón', 'landmark', 'lapa', 0, '215 steps covered in tiles from around the world.', { from: 1990 }],
  ['churrasco', 'A churrascaria', 'food', 'ipanema', 45, 'Waiters with swords of meat.'],
  ['tijuca', 'Hike in the Tijuca Forest', 'hike', 'ipanema', 0, 'Rainforest inside the city.'],
]);
g('ar', 'Buenos Aires', [
  ['santelmo', 'San Telmo', 'old', 'Cobbles, antiques and tango'],
  ['laboca', 'La Boca', 'arty', 'Painted houses and Boca Juniors'],
  ['recoleta', 'Recoleta', 'posh', 'Parisian mansions and a city of the dead'],
  ['palermo', 'Palermo', 'night', 'Parks by day, bars by night'],
], [
  ['recoletacem', 'Recoleta Cemetery', 'history', 'recoleta', 15, 'Marble mausoleums and Evita’s grave.'],
  ['caminito', 'Caminito', 'landmark', 'laboca', 0, 'A lane of corrugated houses painted every colour.', { from: 1959, fame: 2 }],
  ['tango', 'A tango show', 'show', 'santelmo', 60, 'Legs flicking at impossible speed.', { love: true, fame: 2 }],
  ['milonga', 'Dance at a milonga', 'nightlife', 'palermo', 10, 'Real tango, starting after midnight.'],
  ['colon', 'Teatro Colón', 'museum', 'recoleta', 30, 'One of the great opera houses.', { from: 1908 }],
  ['bombonera', 'Boca Juniors at La Bombonera', 'sport', 'laboca', 100, 'The stands really do shake.', { from: 1940, fame: 2 }],
  ['feria', 'San Telmo Sunday fair', 'market', 'santelmo', 0, 'Antiques, soda siphons and tango in the street.', { buy: buy(['leather_jacket', 180, 'Argentine leather jacket'], ['wine', 15, 'Malbec'], ['souvenir', 12, 'Mate gourd']) }],
  ['parrilla', 'Steak at a parrilla', 'food', 'palermo', 35, 'Bife de chorizo and a bottle of Malbec.'],
  ['mayo', 'Plaza de Mayo & the Casa Rosada', 'landmark', 'santelmo', 0, 'The pink palace and Evita’s balcony.'],
]);
// ------------------------------------------------------------------ Asia & Oceania
g('jp', 'Tokyo', [
  ['shinjuku', 'Shinjuku', 'night', 'Neon, skyscrapers and tiny bars'],
  ['shibuya', 'Shibuya & Harajuku', 'centre', 'The crossing, fashion and the Meiji Shrine'],
  ['asakusa', 'Asakusa & Ueno', 'old', 'Temples, museums and old Edo'],
  ['ginza', 'Ginza', 'posh', 'Department stores and sushi counters'],
], [
  ['sensoji', 'Senso-ji', 'religious', 'asakusa', 0, 'Incense smoke and the Thunder Gate.', { fame: 3 }],
  ['meiji', 'Meiji Shrine', 'religious', 'shibuya', 0, 'A forest shrine next to the busiest station on earth.', { from: 1920 }],
  ['crossing', 'Shibuya Crossing', 'landmark', 'shibuya', 0, 'Three thousand people crossing at once.', { fame: 3 }],
  ['tower', 'Tokyo Tower', 'viewpoint', 'ginza', 12, 'Orange and white, lit up at night.', { from: 1958, love: true }],
  ['skytree', 'Tokyo Skytree', 'viewpoint', 'asakusa', 25, '450 metres up; Mount Fuji on a clear day.', { from: 2012 }],
  ['tnm', 'Tokyo National Museum', 'museum', 'asakusa', 7, 'Samurai armour and national treasures.', { from: 1872 }],
  ['tsukiji', 'Tsukiji fish market', 'food', 'ginza', 30, 'The tuna auction at dawn, sushi for breakfast.', { from: 1935, to: 2018, fame: 2 }],
  ['toyosu', 'Toyosu fish market', 'food', 'ginza', 30, 'The tuna auction’s new home.', { from: 2018 }],
  ['goldengai', 'Golden Gai', 'nightlife', 'shinjuku', 35, 'Two hundred bars, each the size of a cupboard.', { from: 1958 }],
  ['sumo', 'A sumo tournament', 'sport', 'asakusa', 70, 'At the Ryōgoku Kokugikan.', { fame: 2 }],
  ['disney', 'Tokyo Disneyland (day trip)', 'theme', 'shibuya', 75, 'Very polite queues.', { from: 1983, day: true }],
  ['ghibli', 'Ghibli Museum', 'museum', 'shinjuku', 10, 'Totoro at the ticket desk.', { from: 2001 }],
  ['yakitori', 'Yakitori under the tracks', 'food', 'ginza', 30, 'Smoke, beer and trains overhead.'],
  ['akiba', 'Akihabara', 'shopping', 'asakusa', 0, 'Electronics, anime and arcades.', { buy: buy(['video_game', 50, 'Japanese import game'], ['souvenir', 40, 'Anime figure'], ['camera', 900, 'Camera from Akihabara']) }],
]);
g('jp', 'Kyoto', [
  ['higashiyama', 'Higashiyama & Gion', 'old', 'Wooden teahouses and geisha'],
  ['arashiyama', 'Arashiyama', 'green', 'Bamboo and the river'],
  ['downtown', 'Downtown Kyoto', 'centre', 'Markets and covered arcades'],
  ['kita', 'Kita', 'old', 'Zen gardens in the north'],
], [
  ['inari', 'Fushimi Inari Shrine', 'religious', 'higashiyama', 0, 'Ten thousand vermilion gates up the mountain.', { fame: 3 }],
  ['kinkaku', 'Kinkaku-ji (the Golden Pavilion)', 'religious', 'kita', 4, 'Burned down by a monk in 1950, rebuilt in 1955.', { from: 1955, fame: 3 }],
  ['bamboo', 'Arashiyama bamboo grove', 'park', 'arashiyama', 0, 'Green light and creaking stalks.', { fame: 2 }],
  ['gion', 'Gion in the evening', 'landmark', 'higashiyama', 0, 'A glimpse of a geiko on her way to work.', { love: true }],
  ['kiyomizu', 'Kiyomizu-dera', 'religious', 'higashiyama', 4, 'A wooden stage over the trees.'],
  ['nishiki', 'Nishiki Market', 'market', 'downtown', 15, '“Kyoto’s kitchen”.', { buy: buy(['tea_box', 25, 'Uji matcha'], ['souvenir', 20, 'Kyoto folding fan']) }],
  ['tea', 'A tea ceremony', 'spa', 'higashiyama', 40, 'An hour of quiet ritual.'],
  ['kaiseki', 'Kaiseki dinner', 'food', 'higashiyama', 120, 'Eleven tiny, perfect courses.', { love: true }],
  ['monkeys', 'Iwatayama monkey park', 'zoo', 'arashiyama', 6, 'Feed the macaques — from inside the hut.'],
]);
g('jp', 'Osaka', [
  ['namba', 'Namba & Dotonbori', 'night', 'Neon, canals and street food'],
  ['chuo', 'Umeda & the castle', 'centre', 'Towers and the castle park'],
  ['bay', 'Osaka Bay', 'water', 'The aquarium and Universal'],
], [
  ['dotonbori', 'Dotonbori', 'food', 'namba', 20, 'Takoyaki under the Glico running man.', { fame: 2 }],
  ['castle', 'Osaka Castle', 'history', 'chuo', 6, 'Rebuilt in 1931, a museum inside.', { from: 1931 }],
  ['usj', 'Universal Studios Japan', 'theme', 'bay', 70, 'Super Nintendo World and screaming.', { from: 2001 }],
  ['kuromon', 'Kuromon Market', 'market', 'namba', 15, 'Grilled scallops and wagyu skewers.', { buy: buy(['souvenir', 20, 'Lucky cat figure']) }],
  ['aquarium', 'Kaiyukan aquarium', 'zoo', 'bay', 20, 'Whale sharks.', { from: 1990 }],
  ['shinsekai', 'Shinsekai & kushikatsu', 'food', 'namba', 15, 'No double-dipping in the sauce.'],
  ['umeda', 'Umeda Sky Building', 'viewpoint', 'chuo', 15, 'A floating garden between two towers.', { from: 1993, love: true }],
  ['nara', 'Nara (day trip)', 'religious', 'chuo', 10, 'Bowing deer and the Great Buddha.', { day: true, fame: 2 }],
]);
g('kr', 'Seoul', [
  ['jongno', 'Jongno & the palaces', 'old', 'Palaces and hanok houses'],
  ['myeongdong', 'Myeongdong & Namsan', 'centre', 'Street food and the tower'],
  ['gangnam', 'Gangnam', 'posh', 'Glass towers and K-beauty'],
  ['hongdae', 'Hongdae', 'night', 'Students, buskers and clubs'],
], [
  ['gyeongbok', 'Gyeongbokgung Palace', 'palace', 'jongno', 3, 'Free if you wear hanbok.', { fame: 2 }],
  ['bukchon', 'Bukchon Hanok Village', 'landmark', 'jongno', 0, 'Tiled roofs between the palaces.'],
  ['ntower', 'N Seoul Tower', 'viewpoint', 'myeongdong', 20, 'Love padlocks by the thousand.', { from: 1980, love: true }],
  ['streetfood', 'Myeongdong street food', 'food', 'myeongdong', 12, 'Tteokbokki and egg bread.'],
  ['gwangjang', 'Gwangjang Market', 'market', 'jongno', 10, 'Mung-bean pancakes since 1905.', { from: 1905, buy: buy(['souvenir', 25, 'Silk hanbok scarf'], ['tea_box', 15, 'Ginseng tea']) }],
  ['dmz', 'DMZ tour (day trip)', 'history', 'jongno', 80, 'Look across into North Korea.', { from: 1980, day: true }],
  ['lotte', 'Lotte World', 'theme', 'gangnam', 50, 'The world’s biggest indoor theme park.', { from: 1989 }],
  ['hongdae', 'Hongdae by night', 'nightlife', 'hongdae', 25, 'Dance crews on the street, soju inside.'],
  ['bbq', 'Korean barbecue', 'food', 'gangnam', 35, 'Pork belly sizzling at your table.'],
  ['jjim', 'A jjimjilbang', 'spa', 'gangnam', 15, 'Saunas, sleeping on the floor and boiled eggs.'],
]);
g('cn', 'Beijing', [
  ['dongcheng', 'Dongcheng & the hutongs', 'old', 'Courtyard alleys and the Temple of Heaven'],
  ['tiananmen', 'Tiananmen & the Forbidden City', 'centre', 'The heart of the empire and the republic'],
  ['chaoyang', 'Chaoyang & Sanlitun', 'night', 'Embassies, art and bars'],
  ['haidian', 'Haidian', 'green', 'The Summer Palace and the road to the Wall'],
], [
  ['forbidden', 'The Forbidden City', 'palace', 'tiananmen', 9, '980 buildings of the emperors.', { from: 1925, fame: 3 }],
  ['square', 'Tiananmen Square', 'landmark', 'tiananmen', 0, 'The biggest square in the world.', { fame: 2 }],
  ['greatwall', 'The Great Wall at Badaling (day trip)', 'hike', 'haidian', 6, 'Climbing the dragon’s back.', { from: 1957, day: true, wonder: true, fame: 3 }],
  ['heaven', 'Temple of Heaven', 'religious', 'dongcheng', 5, 'Where emperors prayed for harvests; tai chi at dawn.', { from: 1918 }],
  ['summer', 'Summer Palace', 'palace', 'haidian', 5, 'Lakes, a marble boat and the Long Corridor.', { from: 1924 }],
  ['hutong', 'Hutong rickshaw ride', 'landmark', 'dongcheng', 25, 'Courtyard homes and bird cages.'],
  ['duck', 'Peking duck', 'food', 'dongcheng', 35, 'Crisp skin, pancakes and plum sauce.', { fame: 2 }],
  ['798', '798 Art District', 'gallery', 'chaoyang', 0, 'Contemporary art in Bauhaus factories.', { from: 2002 }],
  ['opera', 'Peking opera', 'show', 'dongcheng', 30, 'Painted faces and acrobatics.'],
  ['sanlitun', 'Bars in Sanlitun', 'nightlife', 'chaoyang', 25, 'Expats, cocktails and karaoke.', { from: 1995 }],
  ['panjiayuan', 'Panjiayuan antique market', 'market', 'chaoyang', 0, 'Mao badges and “Ming” vases.', { from: 1992, buy: buy(['tea_box', 20, 'Pu’er tea'], ['antique_vase', 120, 'Porcelain vase (probably not Ming)', 0.3], ['souvenir', 30, 'Jade bracelet']) }],
]);
g('cn', 'Shanghai', [
  ['bund', 'The Bund', 'centre', 'Colonial banks along the Huangpu'],
  ['pudong', 'Pudong', 'business', 'The skyline of the future'],
  ['french', 'Former French Concession', 'arty', 'Plane trees and villas'],
  ['oldcity', 'Old City & Yu Garden', 'old', 'Teahouses and dumplings'],
], [
  ['bund', 'Walk the Bund', 'landmark', 'bund', 0, 'Old Shanghai facing new Shanghai.', { fame: 3, love: true }],
  ['pearl', 'Oriental Pearl Tower', 'viewpoint', 'pudong', 25, 'Pink spheres over the river.', { from: 1994 }],
  ['shtower', 'Shanghai Tower', 'viewpoint', 'pudong', 25, 'The world’s highest observation deck when it opened.', { from: 2016 }],
  ['yu', 'Yu Garden', 'park', 'oldcity', 6, 'Rockeries, ponds and a zigzag bridge.'],
  ['museum', 'Shanghai Museum', 'museum', 'bund', 0, 'Bronzes, jade and calligraphy.', { from: 1952 }],
  ['nanjing', 'Nanjing Road', 'shopping', 'bund', 0, 'Neon and crowds.', { buy: buy(['scarf', 40, 'Silk scarf'], ['tea_box', 20, 'Dragon Well tea']) }],
  ['xlb', 'Xiaolongbao', 'food', 'oldcity', 8, 'Soup inside the dumpling.'],
  ['cruise', 'Huangpu night cruise', 'boat', 'bund', 20, 'Both banks lit up.', { love: true }],
  ['bars', 'Bars in the French Concession', 'nightlife', 'french', 25, 'Jazz and speakeasies.'],
  ['disney', 'Shanghai Disneyland (day trip)', 'theme', 'pudong', 70, 'The newest castle.', { from: 2016, day: true }],
]);
g('sg', 'Singapore', [
  ['marina', 'Marina Bay', 'posh', 'The skyline and the gardens'],
  ['chinatown', 'Chinatown', 'old', 'Shophouses and hawker stalls'],
  ['littleindia', 'Little India & Kampong Glam', 'market', 'Spices, silks and the Sultan Mosque'],
  ['sentosa', 'Sentosa', 'beach', 'The island resort'],
], [
  ['gardens', 'Gardens by the Bay', 'park', 'marina', 20, 'Supertrees and the cloud forest.', { from: 2012, fame: 2 }],
  ['skypark', 'Marina Bay Sands SkyPark', 'viewpoint', 'marina', 25, 'A ship on top of three towers.', { from: 2010, love: true }],
  ['hawker', 'Supper at a hawker centre', 'food', 'chinatown', 8, 'Chicken rice and satay for a few dollars.', { fame: 2 }],
  ['zoo', 'Singapore Zoo', 'zoo', 'marina', 40, 'Orangutans with no bars.', { from: 1973 }],
  ['nightsafari', 'Night Safari', 'safari', 'marina', 50, 'The world’s first night zoo.', { from: 1994, eve: true }],
  ['universal', 'Universal Studios Singapore', 'theme', 'sentosa', 65, 'Rides on the island.', { from: 2010 }],
  ['sling', 'A Singapore Sling at Raffles', 'nightlife', 'marina', 30, 'Peanut shells on the floor of the Long Bar.'],
  ['siloso', 'Siloso Beach', 'beach', 'sentosa', 0, 'A palm-lined beach facing the ships.'],
  ['temple', 'Sri Mariamman Temple', 'religious', 'chinatown', 0, 'Singapore’s oldest Hindu temple.'],
  ['tekka', 'Tekka Centre', 'market', 'littleindia', 0, 'Biryani and bolts of silk.', { buy: buy(['spices', 10, 'Curry spices'], ['souvenir', 25, 'Batik sarong']) }],
]);
g('in', 'Mumbai', [
  ['colaba', 'Colaba & Fort', 'centre', 'Colonial grandeur by the harbour'],
  ['marine', 'Marine Drive', 'water', 'The Queen’s Necklace'],
  ['bandra', 'Bandra', 'night', 'Bollywood homes and bars'],
], [
  ['gateway', 'Gateway of India', 'landmark', 'colaba', 0, 'The arch over the harbour.', { from: 1924, fame: 2 }],
  ['elephanta', 'Elephanta Caves (day trip)', 'history', 'colaba', 10, 'Shiva carved into a cave on an island.', { day: true }],
  ['cst', 'Chhatrapati Shivaji Terminus', 'landmark', 'colaba', 0, 'A railway station like a cathedral.', { from: 1888 }],
  ['marinedrive', 'Sunset on Marine Drive', 'viewpoint', 'marine', 0, 'The whole city out walking.', { love: true }],
  ['crawford', 'Crawford Market', 'market', 'colaba', 0, 'Mangoes, birds and spice sellers.', { from: 1869, buy: buy(['spices', 8, 'Garam masala'], ['tea_box', 10, 'Assam tea'], ['scarf', 30, 'Pashmina shawl']) }],
  ['chowpatty', 'Street food at Chowpatty Beach', 'food', 'marine', 3, 'Bhel puri and pav bhaji.'],
  ['filmcity', 'A Bollywood studio tour', 'museum', 'bandra', 40, 'Sets, songs and stars at Film City.', { from: 1977 }],
  ['hajiali', 'Haji Ali Dargah', 'religious', 'marine', 0, 'A mosque at the end of a causeway in the sea.'],
  ['bars', 'Bars in Bandra', 'nightlife', 'bandra', 25, 'Rooftops and craft beer.'],
]);
g('in', 'Delhi', [
  ['old', 'Old Delhi', 'old', 'Mughal walls and frantic lanes'],
  ['new', 'New Delhi', 'centre', 'Lutyens’ avenues'],
  ['hauz', 'Hauz Khas & Mehrauli', 'arty', 'Ruins, lakes and bars'],
], [
  ['redfort', 'Red Fort', 'history', 'old', 10, 'Where the flag is raised on Independence Day.', { fame: 2 }],
  ['jama', 'Jama Masjid', 'religious', 'old', 0, 'India’s great mosque.'],
  ['chandni', 'Chandni Chowk', 'market', 'old', 0, 'Rickshaws, silver and sweets.', { buy: buy(['spices', 8, 'Saffron and cardamom'], ['scarf', 25, 'Silk scarf'], ['souvenir', 15, 'Brass lamp']) }],
  ['qutub', 'Qutub Minar', 'history', 'hauz', 8, 'A tower of red sandstone from 1193.'],
  ['humayun', 'Humayun’s Tomb', 'history', 'new', 8, 'The tomb that inspired the Taj.'],
  ['indiagate', 'India Gate', 'landmark', 'new', 0, 'The war memorial, busy every evening.', { from: 1931 }],
  ['lotus', 'Lotus Temple', 'religious', 'new', 0, 'A marble lotus open to all faiths.', { from: 1986 }],
  ['akshardham', 'Akshardham', 'religious', 'new', 0, 'Carved pink stone on a vast scale.', { from: 2005 }],
  ['taj', 'The Taj Mahal (day trip to Agra)', 'landmark', 'new', 15, 'A tomb built for love.', { day: true, wonder: true, love: true, fame: 3 }],
  ['parathas', 'Parathe Wali Gali', 'food', 'old', 4, 'Fried flatbreads in a lane of them.'],
  ['hauzbar', 'Bars in Hauz Khas Village', 'nightlife', 'hauz', 25, 'Rooftops over a medieval lake.'],
]);
g('vn', 'Hanoi', [
  ['oldquarter', 'Old Quarter', 'old', 'Thirty-six streets, one trade each'],
  ['hoankiem', 'Hoan Kiem Lake', 'centre', 'The lake of the returned sword'],
  ['badinh', 'Ba Dinh', 'posh', 'The mausoleum and ministries'],
], [
  ['lake', 'Hoan Kiem Lake & the red bridge', 'landmark', 'hoankiem', 0, 'Tai chi at dawn.', { love: true }],
  ['mausoleum', 'Ho Chi Minh Mausoleum', 'history', 'badinh', 0, 'Uncle Ho, embalmed.', { from: 1975 }],
  ['literature', 'Temple of Literature', 'history', 'badinh', 2, 'Vietnam’s first university, from 1076.'],
  ['puppets', 'Water puppet show', 'show', 'hoankiem', 8, 'Puppets dancing on a pool.', { from: 1969 }],
  ['pho', 'Pho for breakfast', 'food', 'oldquarter', 3, 'On a plastic stool on the pavement.'],
  ['biahoi', 'Bia hơi corner', 'nightlife', 'oldquarter', 3, 'The cheapest beer in the world.'],
  ['halong', 'Hạ Long Bay (day trip)', 'boat', 'oldquarter', 80, 'Limestone towers rising out of green water.', { day: true, fame: 3 }],
  ['dongxuan', 'Đồng Xuân Market', 'market', 'oldquarter', 0, 'Five floors of everything.', { buy: buy(['coffee_beans', 10, 'Vietnamese coffee'], ['souvenir', 5, 'Conical hat'], ['scarf', 15, 'Silk scarf']) }],
]);
g('vn', 'Ho Chi Minh City', [
  ['d1', 'District 1', 'centre', 'French boulevards and motorbikes'],
  ['d3', 'District 3', 'old', 'Pagodas and noodle shops'],
  ['cholon', 'Cholon', 'market', 'The Chinese quarter'],
], [
  ['benthanh', 'Ben Thanh Market', 'market', 'd1', 0, 'Haggle hard.', { from: 1914, buy: buy(['coffee_beans', 10, 'Vietnamese coffee'], ['souvenir', 20, 'Lacquerware box']) }],
  ['warremnants', 'War Remnants Museum', 'museum', 'd3', 2, 'The war from the other side.', { from: 1975, somber: true }],
  ['cuchi', 'Cu Chi Tunnels (day trip)', 'history', 'd1', 10, 'Crawl through the Viet Cong tunnels.', { day: true }],
  ['notredame', 'Saigon Notre-Dame Cathedral', 'religious', 'd1', 0, 'Red brick shipped from Marseille.', { from: 1880 }],
  ['buivien', 'Bui Vien Street', 'nightlife', 'd1', 10, 'Beer, neon and tiny chairs.'],
  ['mekong', 'Mekong Delta (day trip)', 'boat', 'd1', 40, 'Floating markets and coconut candy.', { day: true }],
  ['banhmi', 'Bánh mì', 'food', 'd1', 2, 'The best sandwich in the world.'],
  ['rooftop', 'Rooftop bar over Saigon', 'viewpoint', 'd1', 15, 'Motorbike lights like rivers.', { love: true }],
]);
g('id', 'Denpasar', [
  ['kuta', 'Kuta & Seminyak', 'beach', 'Surf, sunsets and beach clubs'],
  ['sanur', 'Sanur', 'beach', 'Calm water and the road to Ubud'],
  ['kota', 'Denpasar old town', 'old', 'Markets and temples'],
], [
  ['surf', 'Surf lesson on Kuta Beach', 'beach', 'kuta', 30, 'Standing up, briefly.', { fame: 2 }],
  ['kecak', 'Kecak dance at Uluwatu Temple', 'show', 'kuta', 15, 'A hundred men chanting at sunset on a cliff.', { love: true }],
  ['tanahlot', 'Tanah Lot', 'religious', 'kuta', 5, 'A temple on a rock in the sea.'],
  ['ubud', 'Ubud & the rice terraces (day trip)', 'hike', 'sanur', 20, 'Green steps and the monkey forest.', { day: true, fame: 2 }],
  ['beachclub', 'Beach clubs in Seminyak', 'nightlife', 'kuta', 40, 'Infinity pools and DJs.'],
  ['badung', 'Badung Market', 'market', 'kota', 0, 'Offerings, fruit and fabrics.', { buy: buy(['souvenir', 15, 'Batik sarong'], ['coffee_beans', 15, 'Bali coffee'], ['spices', 6, 'Balinese spices']) }],
  ['massage', 'A Balinese massage', 'spa', 'sanur', 20, 'An hour of firm kindness.'],
  ['babi', 'Babi guling', 'food', 'kota', 5, 'Suckling pig, as Anthony Bourdain did.'],
]);
g('au', 'Sydney', [
  ['quay', 'Circular Quay & The Rocks', 'centre', 'The Opera House and the Bridge'],
  ['bondi', 'Bondi & the eastern beaches', 'beach', 'Surf and the coastal walk'],
  ['darling', 'Darling Harbour', 'water', 'Waterfront and the aquarium'],
  ['manly', 'Manly', 'beach', 'A ferry ride away'],
], [
  ['opera', 'A night at the Sydney Opera House', 'show', 'quay', 90, 'Under the sails.', { from: 1973, fame: 3 }],
  ['climb', 'Harbour Bridge climb', 'hike', 'quay', 250, 'Clipped to a wire, 134 metres above the harbour.', { from: 1998 }],
  ['bridgewalk', 'Walk across the Harbour Bridge', 'landmark', 'quay', 0, 'The Coathanger, for free.', { from: 1932 }],
  ['bondi', 'Bondi Beach', 'beach', 'bondi', 0, 'Lifeguards, surfers and the Icebergs pool.', { fame: 3 }],
  ['coastal', 'Bondi to Coogee coastal walk', 'hike', 'bondi', 0, 'Cliffs, rock pools and beaches.'],
  ['taronga', 'Taronga Zoo', 'zoo', 'quay', 50, 'Giraffes with a harbour view.', { from: 1916 }],
  ['manlyferry', 'The ferry to Manly', 'boat', 'manly', 10, 'Past the Opera House to the beach.', { love: true }],
  ['rocks', 'The Rocks Markets', 'market', 'quay', 0, 'Weekend stalls in the oldest streets.', { buy: buy(['necklace_gold', 200, 'Opal pendant', 0.5], ['wine', 25, 'Hunter Valley shiraz']) }],
  ['botanic', 'Royal Botanic Garden', 'park', 'quay', 0, 'Mrs Macquarie’s Chair.'],
  ['bluemountains', 'Blue Mountains (day trip)', 'hike', 'quay', 40, 'The Three Sisters and eucalyptus haze.', { day: true }],
]);
g('au', 'Melbourne', [
  ['cbd', 'CBD & the laneways', 'centre', 'Coffee, street art and trams'],
  ['southbank', 'Southbank', 'arty', 'Galleries along the Yarra'],
  ['stkilda', 'St Kilda', 'beach', 'The pier and the penguins'],
  ['richmond', 'Richmond', 'night', 'The MCG and pubs'],
], [
  ['laneways', 'Laneway coffee and street art', 'gallery', 'cbd', 5, 'Hosier Lane and a flat white.'],
  ['mcg', 'AFL at the MCG', 'sport', 'richmond', 30, 'A hundred thousand people and a football you can’t follow.', { fame: 2 }],
  ['qvm', 'Queen Victoria Market', 'market', 'cbd', 0, 'Hot jam doughnuts.', { from: 1878, buy: buy(['wine', 25, 'Yarra Valley wine'], ['souvenir', 20, 'Kangaroo-leather keyring']) }],
  ['ngv', 'National Gallery of Victoria', 'gallery', 'southbank', 0, 'The stained-glass ceiling.', { from: 1968 }],
  ['stkilda', 'St Kilda pier at dusk', 'beach', 'stkilda', 0, 'Little penguins coming home.', { love: true }],
  ['greatocean', 'Great Ocean Road (day trip)', 'hike', 'cbd', 50, 'The Twelve Apostles.', { day: true, fame: 2 }],
  ['tram', 'City Circle tram', 'landmark', 'cbd', 0, 'A free ride in an old tram.', { from: 1994 }],
  ['bars', 'Rooftop bars', 'nightlife', 'cbd', 25, 'Hidden up six flights of stairs.'],
]);
g('nz', 'Auckland', [
  ['cbd', 'CBD & Viaduct Harbour', 'centre', 'Sails in the harbour'],
  ['ponsonby', 'Ponsonby', 'night', 'Cafés and bars'],
  ['parnell', 'Parnell', 'posh', 'Villas and the Domain'],
], [
  ['skytower', 'Sky Tower', 'viewpoint', 'cbd', 25, 'People jump off it on wires.', { from: 1997 }],
  ['waiheke', 'Waiheke Island wineries (day trip)', 'boat', 'cbd', 40, 'Ferry, vineyards, beaches.', { day: true, love: true }],
  ['rangitoto', 'Climb Rangitoto', 'hike', 'cbd', 40, 'A young volcano in the gulf.'],
  ['museum', 'Auckland War Memorial Museum', 'museum', 'parnell', 20, 'Māori treasures and a war canoe.', { from: 1929 }],
  ['ponsonby', 'Ponsonby Road bars', 'nightlife', 'ponsonby', 25, 'Natural wine and good-looking people.'],
  ['piha', 'Piha beach', 'beach', 'cbd', 0, 'Black sand and wild surf.'],
  ['hobbiton', 'Hobbiton (day trip)', 'theme', 'cbd', 60, 'Hobbit holes in the hills of Matamata.', { from: 2002, day: true }],
]);
// ------------------------------------------------------------------ Africa & the Middle East
g('ae', 'Dubai', [
  ['downtown', 'Downtown Dubai', 'centre', 'The tallest building on earth'],
  ['deira', 'Deira & Bur Dubai', 'old', 'The creek, souks and wind towers'],
  ['jumeirah', 'Jumeirah', 'beach', 'Beaches and the sail-shaped hotel'],
  ['marina', 'Dubai Marina', 'posh', 'Yachts and towers'],
], [
  ['burj', 'Burj Khalifa — At the Top', 'viewpoint', 'downtown', 45, '828 metres; the desert to the horizon.', { from: 2010, fame: 3 }],
  ['mall', 'Dubai Mall', 'shopping', 'downtown', 0, 'An aquarium and an ice rink inside a mall.', { from: 2008, buy: buy(['designer_bag', 2500], ['watch_luxury', 8000], ['sunglasses', 300, 'Designer sunglasses']) }],
  ['fountain', 'The Dubai Fountain', 'show', 'downtown', 0, 'Water dancing to music every half-hour.', { from: 2009, love: true }],
  ['goldsouk', 'Gold Souk', 'market', 'deira', 0, 'Windows full of gold.', { buy: buy(['ring_gold', 400, '22-carat gold ring'], ['necklace_gold', 1200, 'Gold necklace'], ['spices', 10, 'Saffron']) }],
  ['abra', 'An abra across the creek', 'boat', 'deira', 1, 'The old way across, for one dirham.'],
  ['desert', 'Desert safari', 'safari', 'deira', 70, 'Dune-bashing, camels and a barbecue under the stars.'],
  ['burjalarab', 'Burj Al Arab', 'landmark', 'jumeirah', 0, 'Photograph the sail from the beach.', { from: 1999 }],
  ['beach', 'Jumeirah Beach', 'beach', 'jumeirah', 0, 'Warm water and the skyline.'],
  ['dinner', 'Dinner on the marina', 'food', 'marina', 60, 'Mezze and yacht lights.'],
]);
g('eg', 'Cairo', [
  ['downtown', 'Downtown & Tahrir', 'centre', 'Belle Époque blocks and traffic'],
  ['islamic', 'Islamic Cairo', 'old', 'A thousand minarets'],
  ['zamalek', 'Zamalek', 'posh', 'An island in the Nile'],
  ['coptic', 'Coptic Cairo', 'old', 'Churches older than Islam in Egypt'],
], [
  ['egyptmus', 'The Egyptian Museum', 'museum', 'downtown', 25, 'Mummies, papyri and a hundred thousand antiquities.', { from: 1902, fame: 2 }],
  ['khan', 'Khan el-Khalili', 'market', 'islamic', 0, 'Mint tea at Fishawi’s, open since 1797.', { buy: buy(['spices', 8, 'Egyptian spices'], ['souvenir', 20, 'Papyrus painting'], ['rug', 150, 'Hand-woven kilim']) }],
  ['azhar', 'Al-Azhar Mosque', 'religious', 'islamic', 0, 'More than a thousand years of prayer and study.'],
  ['felucca', 'Felucca on the Nile', 'boat', 'zamalek', 15, 'A sail at sunset.', { love: true }],
  ['tower', 'Cairo Tower', 'viewpoint', 'zamalek', 10, 'The pyramids on the horizon, on a clear day.', { from: 1961 }],
  ['pyramids', 'The Pyramids of Giza (day trip)', 'history', 'downtown', 25, 'The last Wonder of the Ancient World still standing.', { day: true, fame: 3 }],
  ['koshary', 'Koshary at Abou Tarek', 'food', 'downtown', 4, 'Rice, lentils, pasta and fried onions.', { from: 1950 }],
  ['hanging', 'The Hanging Church', 'religious', 'coptic', 0, 'Built over a Roman gatehouse.'],
]);
g('eg', 'Giza', [
  ['plateau', 'Giza Plateau', 'old', 'Desert at the edge of the city'],
  ['town', 'Giza town', 'centre', 'Camels, stables and traffic'],
], [
  ['pyramids', 'The Pyramids of Giza', 'history', 'plateau', 25, 'The last Wonder of the Ancient World still standing.', { fame: 3 }],
  ['sphinx', 'The Great Sphinx', 'history', 'plateau', 0, 'Lion’s body, pharaoh’s face.', { fame: 2 }],
  ['gem', 'Grand Egyptian Museum', 'museum', 'plateau', 30, 'Tutankhamun’s treasures in a new museum by the pyramids.', { from: 2025, fame: 2 }],
  ['camel', 'Camel ride into the desert', 'hike', 'town', 20, 'All nine pyramids in one view.'],
  ['soundlight', 'Sound and light show', 'show', 'plateau', 20, 'The Sphinx tells the story.', { from: 1961 }],
]);
g('eg', 'Luxor', [
  ['east', 'East Bank', 'centre', 'The temples of the living'],
  ['west', 'West Bank', 'old', 'The tombs of the dead'],
], [
  ['karnak', 'Karnak Temple', 'history', 'east', 15, 'A forest of giant columns.', { fame: 2 }],
  ['valley', 'Valley of the Kings', 'history', 'west', 25, 'Painted tombs cut into the hills.', { fame: 3 }],
  ['luxortemple', 'Luxor Temple by night', 'history', 'east', 10, 'Lit up after dark.', { eve: true }],
  ['balloon', 'Hot-air balloon at dawn', 'viewpoint', 'west', 80, 'Floating over the temples.', { from: 1990, love: true }],
  ['felucca', 'Felucca at sunset', 'boat', 'east', 10, 'Drifting past Banana Island.', { love: true }],
]);
g('ma', 'Marrakesh', [
  ['medina', 'The Medina', 'old', 'The square, the souks and the riads'],
  ['gueliz', 'Gueliz', 'centre', 'The French new town'],
  ['kasbah', 'Kasbah', 'old', 'Palaces and the royal tombs'],
], [
  ['jemaa', 'Jemaa el-Fnaa', 'landmark', 'medina', 0, 'Snake charmers by day, food stalls by night.', { fame: 3 }],
  ['souks', 'The souks', 'market', 'medina', 0, 'Get lost; buy something; get more lost.', { buy: buy(['rug', 300, 'Berber rug'], ['handbag', 60, 'Leather bag from the tanneries'], ['spices', 8, 'Ras el hanout'], ['souvenir', 25, 'Brass lantern']) }],
  ['majorelle', 'Jardin Majorelle', 'park', 'gueliz', 15, 'Cobalt blue walls and cactuses.', { from: 1947 }],
  ['bahia', 'Bahia Palace', 'palace', 'kasbah', 7, 'Painted ceilings and courtyards.'],
  ['koutoubia', 'Koutoubia Mosque', 'landmark', 'medina', 0, 'Non-Muslims admire the minaret from the gardens.'],
  ['hammam', 'Hammam and scrub', 'spa', 'medina', 30, 'Black soap and a kessa glove.'],
  ['atlas', 'Atlas Mountains (day trip)', 'hike', 'gueliz', 40, 'Berber villages and snow-capped peaks.', { day: true }],
  ['rooftop', 'Tagine on a riad rooftop', 'food', 'medina', 20, 'The call to prayer at dusk.', { love: true }],
  ['ysl', 'Musée Yves Saint Laurent', 'gallery', 'gueliz', 15, 'Couture in terracotta.', { from: 2017 }],
]);
g('za', 'Cape Town', [
  ['citybowl', 'City Bowl', 'centre', 'Under Table Mountain'],
  ['waterfront', 'V&A Waterfront', 'water', 'The harbour and the ferry to Robben Island'],
  ['bokaap', 'Bo-Kaap', 'old', 'Bright houses and Cape Malay cooking'],
  ['campsbay', 'Camps Bay', 'beach', 'The Atlantic and the Twelve Apostles'],
], [
  ['tablemtn', 'Table Mountain cableway', 'viewpoint', 'citybowl', 25, 'A rotating cable car to the flat top.', { from: 1929, fame: 3 }],
  ['robben', 'Robben Island', 'history', 'waterfront', 40, 'Mandela’s cell, shown by a former prisoner.', { from: 1997, somber: true, fame: 2 }],
  ['kirstenbosch', 'Kirstenbosch Gardens', 'park', 'citybowl', 12, 'Proteas and a canopy walkway.', { from: 1913 }],
  ['boulders', 'Penguins at Boulders Beach', 'beach', 'campsbay', 15, 'African penguins on the sand.', { from: 1985 }],
  ['vanda', 'V&A Waterfront', 'shopping', 'waterfront', 0, 'Seals in the harbour.', { from: 1990, buy: buy(['wine', 20, 'Stellenbosch wine'], ['souvenir', 20, 'Beaded wire sculpture']) }],
  ['bokaap', 'Cape Malay curry in Bo-Kaap', 'food', 'bokaap', 20, 'Bobotie and koeksisters.'],
  ['campsbay', 'Camps Bay beach', 'beach', 'campsbay', 0, 'Freezing water, perfect sand.'],
  ['capepoint', 'Cape Point (day trip)', 'hike', 'citybowl', 25, 'Where the oceans seem to meet.', { day: true }],
  ['lionshead', 'Sunrise on Lion’s Head', 'hike', 'citybowl', 0, 'Chains and ladders near the top.'],
]);
g('za', 'Johannesburg', [
  ['cbd', 'Inner city & Maboneng', 'centre', 'Art, coffee and history'],
  ['soweto', 'Soweto', 'old', 'The township that changed a country'],
  ['sandton', 'Sandton', 'posh', 'Africa’s richest square mile'],
], [
  ['apartheid', 'Apartheid Museum', 'museum', 'cbd', 12, 'You enter through a door marked by your race.', { from: 2001, somber: true, fame: 2 }],
  ['vilakazi', 'Vilakazi Street & Mandela House', 'history', 'soweto', 10, 'The street of two Nobel laureates.', { from: 1997 }],
  ['constitution', 'Constitution Hill', 'history', 'cbd', 10, 'A prison that became the constitutional court.', { from: 2004 }],
  ['maboneng', 'Maboneng', 'gallery', 'cbd', 0, 'Studios and rooftop bars.', { from: 2009 }],
  ['goldreef', 'Gold Reef City', 'theme', 'cbd', 25, 'Roller coasters on an old gold mine.', { from: 1987 }],
  ['shisanyama', 'Shisa nyama in Soweto', 'food', 'soweto', 10, 'Braai meat and pap.'],
  ['pilanesberg', 'Pilanesberg safari (day trip)', 'safari', 'sandton', 60, 'The Big Five in an old volcano.', { from: 1979, day: true }],
  ['mandelasq', 'Nelson Mandela Square', 'shopping', 'sandton', 0, 'A six-metre Madiba.', { from: 2004 }],
]);
g('ke', 'Nairobi', [
  ['cbd', 'City Centre', 'centre', 'Markets and the National Museum'],
  ['karen', 'Karen & Langata', 'posh', 'Wildlife on the city’s edge'],
  ['westlands', 'Westlands', 'night', 'Bars and malls'],
], [
  ['nationalpark', 'Nairobi National Park', 'safari', 'karen', 60, 'Lions and rhinos with skyscrapers behind them.', { from: 1946, fame: 2 }],
  ['sheldrick', 'The elephant orphanage', 'zoo', 'karen', 15, 'Baby elephants and their milk bottles.', { from: 1977 }],
  ['giraffe', 'Giraffe Centre', 'zoo', 'karen', 15, 'Feed a Rothschild’s giraffe by hand.', { from: 1979 }],
  ['blixen', 'Karen Blixen Museum', 'museum', 'karen', 15, 'Out of Africa’s farmhouse.', { from: 1986 }],
  ['maasai', 'Maasai Market', 'market', 'cbd', 0, 'Beadwork and soapstone.', { buy: buy(['souvenir', 15, 'Maasai beadwork'], ['coffee_beans', 15, 'Kenyan AA coffee'], ['tea_box', 8, 'Kenyan tea']) }],
  ['carnivore', 'Nyama choma at Carnivore', 'food', 'karen', 40, 'Every meat imaginable, until you lower the flag.', { from: 1980 }],
  ['bars', 'Bars in Westlands', 'nightlife', 'westlands', 20, 'Tusker beer and Afrobeats.'],
  ['naivasha', 'Lake Naivasha (day trip)', 'boat', 'cbd', 40, 'Hippos and fish eagles.', { day: true }],
]);
g('ng', 'Lagos', [
  ['island', 'Lagos Island', 'centre', 'Markets and the old city'],
  ['vi', 'Victoria Island & Ikoyi', 'posh', 'Bars, beaches and money'],
  ['lekki', 'Lekki', 'beach', 'The new city by the ocean'],
], [
  ['lekkicc', 'Lekki Conservation Centre canopy walk', 'park', 'lekki', 10, 'Africa’s longest canopy walkway.', { from: 2015 }],
  ['nike', 'Nike Art Gallery', 'gallery', 'lekki', 0, 'Four floors of Nigerian art.', { from: 2009 }],
  ['balogun', 'Balogun Market', 'market', 'island', 0, 'Fabric as far as you can see.', { buy: buy(['souvenir', 20, 'Adire fabric'], ['dress', 60, 'Ankara dress']) }],
  ['tarkwa', 'Tarkwa Bay beach', 'beach', 'vi', 5, 'A boat ride to a sheltered beach.'],
  ['shrine', 'Afrobeat at the New Afrika Shrine', 'nightlife', 'island', 10, 'Fela’s sons on stage.', { from: 2000 }],
  ['freedom', 'Freedom Park', 'park', 'island', 2, 'A colonial prison turned into a park.', { from: 2010 }],
  ['suya', 'Suya by the roadside', 'food', 'vi', 3, 'Spiced beef skewers.'],
  ['museum', 'National Museum Lagos', 'museum', 'island', 2, 'Benin bronzes and Nok terracottas.', { from: 1957 }],
]);
export { GUIDES };

// ------------------------------------------------------------------ cities without a written guide
const COASTAL = new Set(['San Diego', 'Gold Coast', 'Marseille', 'Malaga', 'Valencia', 'Palma', 'Faro', 'Funchal', 'Salvador', 'Fortaleza', 'Recife', 'Mar del Plata', 'Cartagena', 'Barranquilla', 'Antalya', 'Izmir', 'Durban', 'Port Elizabeth', 'Mombasa', 'Da Nang', 'Cebu City', 'Alexandria', 'Agadir', 'Tangier', 'Busan', 'Perth', 'Tauranga', 'Halifax', 'Victoria', 'Vancouver', 'Abu Dhabi', 'Sharjah', 'Casablanca', 'Heraklion', 'Patras', 'Thessaloniki', 'Genoa', 'Naples', 'Palermo', 'Gdansk', 'Bergen', 'Stavanger', 'Gothenburg', 'Galway', 'Cork', 'Darwin', 'Hobart', 'Wellington', 'Christchurch', 'Dunedin', 'Port Said', 'Porto', 'Brisbane', 'Adelaide', 'Seattle', 'Boston', 'Belfast', 'Liverpool', 'Hamburg', 'Haiphong', 'Hai Phong', 'Incheon', 'Fukuoka', 'Yokohama', 'Kobe', 'Chennai', 'Port Harcourt', 'Montpellier', 'Bordeaux', 'Nantes', 'Rabat', 'Ajman', 'Zamboanga', 'Davao City', 'Manila', 'Jakarta', 'Surabaya', 'Semarang', 'Medan', 'Rio de Janeiro']);
const FAITH: Record<string, [string, string]> = { eg: ['Great Mosque', 'mosque'], ae: ['Grand Mosque', 'mosque'], ma: ['Great Mosque', 'mosque'], tr: ['Great Mosque', 'mosque'], id: ['Great Mosque', 'mosque'], in: ['old temple', 'temple'], jp: ['shrine', 'shrine'], kr: ['Buddhist temple', 'temple'], cn: ['old temple', 'temple'], vn: ['pagoda', 'pagoda'], sg: ['temple', 'temple'], ng: ['cathedral', 'cathedral'] };
const DISH: Record<string, string> = { us: 'a diner', gb: 'a gastropub', ca: 'a brasserie', au: 'a café on the waterfront', nz: 'a fish-and-chip shop', ie: 'a pub kitchen', fr: 'a bistro', de: 'a beer hall', nl: 'a brown café', se: 'a smörgåsbord', no: 'a seafood restaurant', es: 'the tapas bars', it: 'a trattoria', pt: 'a tasca', pl: 'a milk bar', gr: 'a taverna', tr: 'a kebab house', mx: 'a taquería', br: 'a churrascaria', ar: 'a parrilla', co: 'a market lunch counter', jp: 'an izakaya', kr: 'a barbecue house', cn: 'a noodle house', sg: 'a hawker centre', in: 'a thali restaurant', ph: 'a lechon house', id: 'a warung', vn: 'a pho stall', eg: 'a koshary shop', ae: 'a shawarma stand', ma: 'a tagine house', ng: 'a buka', ke: 'a nyama choma grill', za: 'a braai joint' };
function hash(t: string): number { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export function genericGuide(country: string, city: string): CityGuide {
  const [faithName, faithWord] = FAITH[country] ?? ['cathedral', 'cathedral'];
  const coast = COASTAL.has(city);
  const h = hash(city);
  const id = (x: string) => `${country}.${city}.${x}`;
  const districts: District[] = [
    { id: 'centre', name: 'City centre', kind: 'centre', vibe: 'Shops, squares and offices' },
    { id: 'old', name: ['Old Town', 'Old Quarter', 'The historic centre'][h % 3]!, kind: 'old', vibe: 'The oldest streets in the city' },
    coast ? { id: 'water', name: ['The seafront', 'The harbour', 'The beaches'][h % 3]!, kind: 'beach', vibe: 'Where the city meets the sea' } : { id: 'arty', name: ['University quarter', 'The arts district', 'Riverside'][h % 3]!, kind: 'arty', vibe: 'Students, galleries and cafés' },
  ];
  const third = coast ? 'water' : 'arty';
  const sights: Sight[] = [
    { id: id('square'), name: 'The main square', kind: 'landmark', district: 'centre', fee: 0, note: 'Pigeons, a statue and everyone in the city passing through.' },
    { id: id('faith'), name: `The ${faithName}`, kind: 'religious', district: 'old', fee: 0, note: `The city’s great ${faithWord}.` },
    { id: id('museum'), name: `${city} Museum`, kind: 'museum', district: 'centre', fee: 8, note: 'The city’s story, from the beginning.' },
    { id: id('market'), name: 'The old market', kind: 'market', district: 'old', fee: 0, note: 'Local food and crafts.', buy: [{ item: 'souvenir', usd: 15, label: `Souvenir from ${city}` }, { item: 'spices', usd: 8, label: 'Local spices' }] },
    { id: id('park'), name: 'The city park', kind: 'park', district: third, fee: 0, note: 'Families, joggers and an ice-cream van.' },
    { id: id('food'), name: `Dinner at ${DISH[country] ?? 'a local restaurant'}`, kind: 'food', district: 'old', fee: 25, note: 'What the locals eat.' },
    { id: id('bars'), name: 'The bars in the old town', kind: 'nightlife', district: 'old', fee: 25, note: 'Where the city goes out.' },
    { id: id('view'), name: 'The viewpoint over the city', kind: 'viewpoint', district: third, fee: 0, note: 'The whole city at sunset.', love: true },
  ];
  if (coast) sights.push({ id: id('beach'), name: 'A day on the beach', kind: 'beach', district: 'water', fee: 0, note: 'Sand, sun and the sea.' }, { id: id('boat'), name: 'A boat trip along the coast', kind: 'boat', district: 'water', fee: 30, note: 'The city from the water.', love: true });
  else sights.push({ id: id('gallery'), name: 'The art gallery', kind: 'gallery', district: 'arty', fee: 10, note: 'Local painters and one famous loan.' }, { id: id('hike'), name: 'A walk in the hills outside town', kind: 'hike', district: 'arty', fee: 0, note: 'Fresh air and a long view.' });
  return { country, city, districts, sights, generic: true };
}

/** The New Seven Wonders that are in the game's world (Petra and Machu Picchu are not). */
export const WONDERS = new Set(GUIDES.flatMap((gd) => gd.sights.filter((x) => x.wonder).map((x) => x.id)));
const BY_KEY = new Map(GUIDES.map((gd) => [`${gd.country}|${gd.city}`, gd]));
export function guideFor(country: string, city: string): CityGuide { return BY_KEY.get(`${country}|${city}`) ?? genericGuide(country, city); }
export function hasWrittenGuide(country: string, city: string): boolean { return BY_KEY.has(`${country}|${city}`); }
