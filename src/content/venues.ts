// Zoos and museums you run: the animals, the shows, and the days on the job.
// Prices are US-level dollars (converted with price()).

export interface Species {
  id: string;
  /** plural, as shown on the sign */
  name: string;
  emoji: string;
  /** buying a founding group, plus the enclosure (USD) */
  cost: number;
  /** yearly food, bedding and vet bills for the group (USD) */
  upkeep: number;
  /** how much the public wants to see them (1-10) */
  draw: number;
  /** 0 harmless · 1 nips · 2 dangerous · 3 deadly */
  danger: number;
  /** yearly chance of young when in a breeding programme */
  breed: number;
  /** founding group size */
  group: number;
  status: 'Least concern' | 'Vulnerable' | 'Endangered' | 'Critically endangered';
  /** tropical animals cost more to keep warm in cold countries */
  tropical?: boolean;
  /** loaned by a government, not bought: yearly fee instead */
  loan?: boolean;
}

export const SPECIES: Species[] = [
  { id: 'meerkat', name: 'Meerkats', emoji: '🐾', cost: 30000, upkeep: 8000, draw: 4, danger: 0, breed: 0.6, group: 8, status: 'Least concern' },
  { id: 'penguin', name: 'Penguins', emoji: '🐧', cost: 120000, upkeep: 40000, draw: 6, danger: 0, breed: 0.4, group: 14, status: 'Vulnerable' },
  { id: 'flamingo', name: 'Flamingos', emoji: '🦩', cost: 60000, upkeep: 15000, draw: 4, danger: 0, breed: 0.3, group: 20, status: 'Least concern', tropical: true },
  { id: 'otter', name: 'Otters', emoji: '🦦', cost: 50000, upkeep: 14000, draw: 5, danger: 0, breed: 0.45, group: 4, status: 'Vulnerable' },
  { id: 'redpanda', name: 'Red pandas', emoji: '🐼', cost: 90000, upkeep: 20000, draw: 6, danger: 0, breed: 0.3, group: 2, status: 'Endangered' },
  { id: 'lemur', name: 'Ring-tailed lemurs', emoji: '🐒', cost: 45000, upkeep: 12000, draw: 5, danger: 0, breed: 0.5, group: 6, status: 'Endangered', tropical: true },
  { id: 'kangaroo', name: 'Kangaroos', emoji: '🦘', cost: 70000, upkeep: 18000, draw: 4, danger: 1, breed: 0.5, group: 5, status: 'Least concern' },
  { id: 'zebra', name: 'Zebras', emoji: '🦓', cost: 150000, upkeep: 35000, draw: 5, danger: 1, breed: 0.3, group: 5, status: 'Least concern' },
  { id: 'giraffe', name: 'Giraffes', emoji: '🦒', cost: 400000, upkeep: 90000, draw: 8, danger: 1, breed: 0.25, group: 3, status: 'Vulnerable' },
  { id: 'sealion', name: 'Sea lions', emoji: '🦭', cost: 250000, upkeep: 70000, draw: 7, danger: 1, breed: 0.3, group: 4, status: 'Least concern' },
  { id: 'chimp', name: 'Chimpanzees', emoji: '🐒', cost: 350000, upkeep: 80000, draw: 8, danger: 2, breed: 0.2, group: 6, status: 'Endangered', tropical: true },
  { id: 'gorilla', name: 'Western lowland gorillas', emoji: '🦍', cost: 600000, upkeep: 120000, draw: 9, danger: 2, breed: 0.15, group: 4, status: 'Critically endangered', tropical: true },
  { id: 'wolf', name: 'Grey wolves', emoji: '🐺', cost: 120000, upkeep: 30000, draw: 6, danger: 2, breed: 0.35, group: 5, status: 'Least concern' },
  { id: 'bear', name: 'Brown bears', emoji: '🐻', cost: 250000, upkeep: 60000, draw: 7, danger: 3, breed: 0.2, group: 2, status: 'Least concern' },
  { id: 'lion', name: 'Lions', emoji: '🦁', cost: 300000, upkeep: 75000, draw: 9, danger: 3, breed: 0.3, group: 4, status: 'Vulnerable' },
  { id: 'tiger', name: 'Sumatran tigers', emoji: '🐯', cost: 400000, upkeep: 80000, draw: 9, danger: 3, breed: 0.2, group: 2, status: 'Critically endangered' },
  { id: 'snowleopard', name: 'Snow leopards', emoji: '🐆', cost: 350000, upkeep: 60000, draw: 8, danger: 2, breed: 0.2, group: 2, status: 'Vulnerable' },
  { id: 'rhino', name: 'Black rhinos', emoji: '🦏', cost: 900000, upkeep: 150000, draw: 9, danger: 3, breed: 0.1, group: 2, status: 'Critically endangered' },
  { id: 'hippo', name: 'Hippos', emoji: '🦛', cost: 500000, upkeep: 110000, draw: 8, danger: 3, breed: 0.15, group: 2, status: 'Vulnerable', tropical: true },
  { id: 'elephant', name: 'Asian elephants', emoji: '🐘', cost: 2000000, upkeep: 400000, draw: 10, danger: 3, breed: 0.1, group: 3, status: 'Endangered' },
  { id: 'komodo', name: 'Komodo dragons', emoji: '🦎', cost: 200000, upkeep: 30000, draw: 7, danger: 2, breed: 0.15, group: 2, status: 'Endangered', tropical: true },
  { id: 'reptiles', name: 'Reptile house', emoji: '🐍', cost: 180000, upkeep: 45000, draw: 6, danger: 1, breed: 0.3, group: 20, status: 'Least concern', tropical: true },
  { id: 'aquarium', name: 'Shark & reef aquarium', emoji: '🦈', cost: 1500000, upkeep: 300000, draw: 9, danger: 1, breed: 0.1, group: 40, status: 'Vulnerable' },
  { id: 'polarbear', name: 'Polar bears', emoji: '🐻‍❄️', cost: 1200000, upkeep: 250000, draw: 10, danger: 3, breed: 0.1, group: 2, status: 'Vulnerable' },
  { id: 'panda', name: 'Giant pandas (on loan)', emoji: '🐼', cost: 1000000, upkeep: 1000000, draw: 10, danger: 1, breed: 0.08, group: 2, status: 'Vulnerable', loan: true },
];
export const SPECIES_BY_ID: Record<string, Species> = Object.fromEntries(SPECIES.map((x) => [x.id, x]));
/** The old flat list of animal names, mapped onto species. */
export const LEGACY_ANIMALS: Record<string, string> = {
  'Red pandas': 'redpanda', Giraffes: 'giraffe', Penguins: 'penguin', Lions: 'lion', Elephants: 'elephant', Meerkats: 'meerkat', 'Snow leopards': 'snowleopard',
  Gorillas: 'gorilla', 'Komodo dragons': 'komodo', Flamingos: 'flamingo', Rhinos: 'rhino', Otters: 'otter',
};

export interface Exhibition { id: string; name: string; desc: string; cost: number; draw: number }
/** Temporary shows for a year (USD). */
export const EXHIBITIONS: Exhibition[] = [
  { id: 'egypt', name: 'Treasures of the Pharaohs', desc: 'On loan from a national museum: gold, mummies and queues round the block.', cost: 900000, draw: 9 },
  { id: 'dinos', name: 'Dinosaurs Alive', desc: 'Animatronic dinosaurs and a real fossil skull. Every school will come.', cost: 400000, draw: 7 },
  { id: 'impressionists', name: 'Light and Water: the Impressionists', desc: 'A dozen borrowed paintings, a gift shop full of umbrellas.', cost: 700000, draw: 8 },
  { id: 'space', name: 'To the Moon and Back', desc: 'Space suits, a capsule and a moon rock.', cost: 350000, draw: 6 },
  { id: 'fashion', name: 'A Century of Fashion', desc: 'Dresses, shoes and scandal.', cost: 250000, draw: 5 },
  { id: 'local', name: 'Our Town: a People’s History', desc: 'Cheap, heart-warming and popular with the council.', cost: 60000, draw: 3 },
];
export const EXHIBITION_BY_ID: Record<string, Exhibition> = Object.fromEntries(EXHIBITIONS.map((x) => [x.id, x]));

/** Pieces a museum can buy on the art and antiquities market (USD value). */
export const MARKET_PIECES: { name: string; value: number }[] = [
  { name: 'A Roman marble portrait head', value: 180000 },
  { name: 'A Ming dynasty vase', value: 250000 },
  { name: 'A medieval book of hours', value: 400000 },
  { name: 'A Viking silver hoard', value: 300000 },
  { name: 'An Art Deco bronze', value: 90000 },
  { name: 'A triceratops horn', value: 120000 },
  { name: 'A Greek red-figure vase', value: 80000 },
  { name: 'An 18th-century telescope', value: 60000 },
  { name: 'A Fabergé-style jewelled egg', value: 500000 },
  { name: 'A Gutenberg Bible leaf', value: 150000 },
];
