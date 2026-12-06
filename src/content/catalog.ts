// Traits, health conditions, purchasable assets, pets and market securities.
// All brands, companies and products are fictional.

export type ModKey = 'affGain' | 'grudgeDecay' | 'jealousy' | 'generosity' | 'career' | 'study' | 'stress' | 'happy'
  | 'fitness' | 'temper' | 'loyalty' | 'romance' | 'social' | 'risk' | 'spend' | 'health' | 'creative';

export interface Trait { id: string; name: string; desc: string; mods: Partial<Record<ModKey, number>>; opp?: string }

const tr = (id: string, name: string, desc: string, mods: Trait['mods'], opp?: string): Trait => ({ id, name, desc, mods, ...(opp ? { opp } : {}) });

export const TRAITS: Trait[] = [
  tr('warm', 'Warm', 'Bonds quickly and shows affection openly.', { affGain: 0.3, social: 0.2 }, 'cold'),
  tr('cold', 'Reserved', 'Slow to warm up to people.', { affGain: -0.25, social: -0.2 }, 'warm'),
  tr('forgiving', 'Forgiving', 'Lets go of grudges — but still remembers.', { grudgeDecay: 1.0 }, 'grudging'),
  tr('grudging', 'Holds Grudges', 'Old wounds stay open for decades.', { grudgeDecay: -0.6 }, 'forgiving'),
  tr('jealous', 'Jealous', 'Feels threatened by rivals and success.', { jealousy: 0.6 }),
  tr('generous', 'Generous', 'Happy to give time and money.', { generosity: 0.6, spend: 0.2 }, 'frugal'),
  tr('frugal', 'Frugal', 'Careful with every penny.', { generosity: -0.4, spend: -0.3 }, 'generous'),
  tr('ambitious', 'Ambitious', 'Driven to climb every ladder.', { career: 0.35, stress: 0.1 }, 'easygoing'),
  tr('easygoing', 'Easygoing', 'Content with a quiet life.', { career: -0.15, stress: -0.2, happy: 0.1 }, 'ambitious'),
  tr('lazy', 'Lazy', 'Would rather not, thanks.', { career: -0.3, study: -0.3, fitness: -0.2 }, 'disciplined'),
  tr('disciplined', 'Disciplined', 'Sticks to routines and finishes things.', { career: 0.2, study: 0.3, fitness: 0.2 }, 'lazy'),
  tr('curious', 'Curious', 'Always learning something new.', { study: 0.35, creative: 0.1 }),
  tr('anxious', 'Anxious', 'Worries more than most.', { stress: 0.4, happy: -0.1 }, 'calm'),
  tr('calm', 'Calm', 'Unflappable under pressure.', { stress: -0.35 }, 'anxious'),
  tr('optimist', 'Optimistic', 'Sees the bright side.', { happy: 0.3 }, 'pessimist'),
  tr('pessimist', 'Pessimistic', 'Expects the worst.', { happy: -0.25 }, 'optimist'),
  tr('funny', 'Funny', 'Can make anyone laugh.', { social: 0.3, affGain: 0.1 }),
  tr('shy', 'Shy', 'Finds crowds draining.', { social: -0.3 }, 'outgoing'),
  tr('outgoing', 'Outgoing', 'Loves meeting people.', { social: 0.35 }, 'shy'),
  tr('romantic', 'Romantic', 'Believes in grand gestures.', { romance: 0.4 }),
  tr('loyal', 'Loyal', 'Stands by the people they love.', { loyalty: 0.5 }, 'fickle'),
  tr('fickle', 'Fickle', 'Easily bored, including with people.', { loyalty: -0.5 }, 'loyal'),
  tr('athletic', 'Athletic', 'Naturally gifted at sport.', { fitness: 0.4, health: 0.1 }),
  tr('creative', 'Creative', 'Thinks in colours and melodies.', { creative: 0.5 }),
  tr('proud', 'Proud', 'Hates to apologise.', { grudgeDecay: -0.2, temper: 0.2 }, 'humble'),
  tr('humble', 'Humble', 'Never brags.', { affGain: 0.1 }, 'proud'),
  tr('honest', 'Honest', 'Tells the truth, even when it hurts.', { risk: -0.3 }, 'sly'),
  tr('sly', 'Sly', 'Bends rules when nobody is looking.', { risk: 0.3 }, 'honest'),
  tr('impulsive', 'Impulsive', 'Acts first, thinks later.', { risk: 0.4, spend: 0.3 }, 'patient'),
  tr('patient', 'Patient', 'Plays the long game.', { temper: -0.4 }, 'impulsive'),
  tr('hotheaded', 'Hot-Tempered', 'Quick to anger.', { temper: 0.6 }),
  tr('adventurous', 'Adventurous', 'Craves new experiences.', { risk: 0.2, happy: 0.1 }, 'homebody'),
  tr('homebody', 'Homebody', 'Happiest at home.', { social: -0.1, stress: -0.1 }, 'adventurous'),
  tr('materialistic', 'Materialistic', 'Loves nice things.', { spend: 0.4 }),
  tr('spiritual', 'Spiritual', 'Finds meaning in faith and reflection.', { stress: -0.15, happy: 0.1 }),
  tr('empathetic', 'Empathetic', 'Feels what others feel.', { affGain: 0.2, grudgeDecay: 0.3 }),
  tr('stubborn', 'Stubborn', 'Rarely changes their mind.', { temper: 0.2, grudgeDecay: -0.2 }),
  tr('perfectionist', 'Perfectionist', 'Nothing is ever quite good enough.', { career: 0.2, study: 0.2, stress: 0.25 }),
  tr('healthnut', 'Health-Conscious', 'Eats well and moves daily.', { health: 0.3, fitness: 0.2 }),
  tr('bookworm', 'Bookworm', 'Never without a book.', { study: 0.3, social: -0.1 }),
];
export const TRAIT_BY_ID: Record<string, Trait> = Object.fromEntries(TRAITS.map((x) => [x.id, x]));

// ------------------------------------------------------------------ health
export interface ConditionDef {
  id: string; name: string;
  kind: 'acute' | 'chronic' | 'mental' | 'injury' | 'terminal';
  minAge: number; maxAge: number;
  rate: number;         // base yearly incidence
  healthHit: number;    // health lost per year untreated
  happyHit: number;
  cure: number;         // chance a standard treatment cures it
  treatCost: number;    // USD-equivalent
  selfResolve: number;  // chance per year of resolving naturally
  lethal: number;       // extra mortality per year untreated
  desc: string;
}
const cd = (id: string, name: string, kind: ConditionDef['kind'], minAge: number, maxAge: number, rate: number, healthHit: number, happyHit: number, cure: number, treatCost: number, selfResolve: number, lethal: number, desc: string): ConditionDef =>
  ({ id, name, kind, minAge, maxAge, rate, healthHit, happyHit, cure, treatCost, selfResolve, lethal, desc });

export const CONDITIONS: ConditionDef[] = [
  cd('cold', 'Common Cold', 'acute', 0, 120, 0.12, 2, 2, 0.95, 40, 0.9, 0, 'Sniffles and a sore throat.'),
  cd('flu', 'Influenza', 'acute', 0, 120, 0.06, 6, 4, 0.9, 80, 0.75, 0.004, 'Fever, aches and exhaustion.'),
  cd('chickenpox', 'Chickenpox', 'acute', 1, 12, 0.05, 3, 4, 0.95, 60, 0.9, 0, 'An itchy rash all over.'),
  cd('earinfection', 'Ear Infection', 'acute', 0, 10, 0.06, 3, 3, 0.95, 70, 0.6, 0, 'Painful and grumpy-making.'),
  cd('tonsillitis', 'Tonsillitis', 'acute', 3, 30, 0.03, 4, 3, 0.9, 120, 0.5, 0, 'Swollen tonsils make swallowing hard.'),
  cd('acne', 'Acne', 'chronic', 12, 25, 0.12, 0, 4, 0.75, 200, 0.25, 0, 'Breakouts that knock confidence.'),
  cd('asthma', 'Asthma', 'chronic', 2, 80, 0.015, 3, 2, 0.5, 300, 0.05, 0.002, 'Airways that tighten without warning.'),
  cd('allergy', 'Seasonal Allergies', 'chronic', 3, 90, 0.03, 1, 3, 0.7, 150, 0.1, 0, 'Pollen season is miserable.'),
  cd('migraine', 'Migraines', 'chronic', 12, 70, 0.02, 2, 6, 0.6, 400, 0.08, 0, 'Debilitating headaches.'),
  cd('backpain', 'Chronic Back Pain', 'chronic', 25, 120, 0.025, 3, 5, 0.55, 900, 0.08, 0, 'A constant ache that limits activity.'),
  cd('hypertension', 'High Blood Pressure', 'chronic', 30, 120, 0.025, 4, 1, 0.65, 500, 0.02, 0.004, 'A silent strain on the heart.'),
  cd('diabetes2', 'Type 2 Diabetes', 'chronic', 30, 120, 0.012, 5, 3, 0.35, 1500, 0.01, 0.006, 'Blood sugar needs careful management.'),
  cd('arthritis', 'Arthritis', 'chronic', 45, 120, 0.03, 3, 5, 0.3, 800, 0.01, 0, 'Stiff, painful joints.'),
  cd('osteoporosis', 'Osteoporosis', 'chronic', 55, 120, 0.02, 3, 2, 0.3, 700, 0, 0.002, 'Bones that break more easily.'),
  cd('heartdisease', 'Heart Disease', 'chronic', 40, 120, 0.012, 7, 4, 0.45, 25000, 0, 0.03, 'Narrowed arteries put the heart at risk.'),
  cd('copd', 'Chronic Lung Disease', 'chronic', 45, 120, 0.006, 6, 4, 0.25, 6000, 0, 0.02, 'Breathlessness that worsens over time.'),
  cd('kidneystones', 'Kidney Stones', 'acute', 25, 90, 0.01, 4, 6, 0.9, 3000, 0.4, 0, 'Excruciating but treatable.'),
  cd('appendicitis', 'Appendicitis', 'acute', 8, 60, 0.006, 15, 6, 0.97, 9000, 0, 0.08, 'Needs prompt surgery.'),
  cd('pneumonia', 'Pneumonia', 'acute', 0, 120, 0.012, 10, 6, 0.85, 4000, 0.35, 0.05, 'A serious lung infection.'),
  cd('cancer_skin', 'Skin Cancer', 'terminal', 30, 120, 0.004, 6, 6, 0.8, 12000, 0, 0.04, 'Caught early, the outlook is good.'),
  cd('cancer_breast', 'Breast Cancer', 'terminal', 30, 120, 0.004, 9, 8, 0.7, 40000, 0, 0.07, 'Needs specialist treatment.'),
  cd('cancer_lung', 'Lung Cancer', 'terminal', 40, 120, 0.003, 14, 9, 0.35, 60000, 0, 0.16, 'A difficult diagnosis.'),
  cd('cancer_bowel', 'Bowel Cancer', 'terminal', 40, 120, 0.003, 11, 8, 0.6, 45000, 0, 0.1, 'Treatment can be effective when early.'),
  cd('leukemia', 'Leukaemia', 'terminal', 0, 120, 0.001, 12, 9, 0.6, 80000, 0, 0.1, 'A blood cancer needing intensive care.'),
  cd('dementia', 'Dementia', 'chronic', 65, 120, 0.02, 4, 6, 0.05, 6000, 0, 0.03, 'Memories gradually slip away.'),
  cd('stroke', 'Stroke Recovery', 'injury', 50, 120, 0.008, 10, 8, 0.5, 20000, 0.1, 0.05, 'Rehabilitation after a stroke.'),
  cd('depression', 'Depression', 'mental', 12, 120, 0.02, 2, 12, 0.55, 1200, 0.15, 0.003, 'A heavy, persistent low mood.'),
  cd('anxiety', 'Anxiety Disorder', 'mental', 10, 120, 0.02, 1, 9, 0.6, 1000, 0.15, 0, 'Constant worry that is hard to switch off.'),
  cd('insomnia', 'Insomnia', 'mental', 14, 120, 0.02, 3, 6, 0.65, 400, 0.2, 0, 'Restless nights, exhausted days.'),
  cd('burnout', 'Burnout', 'mental', 18, 75, 0.0, 3, 10, 0.7, 800, 0.3, 0, 'Running on empty after too much stress.'),
  cd('adhd', 'ADHD', 'chronic', 5, 120, 0.008, 0, 2, 0.6, 600, 0, 0, 'Focus comes and goes; energy does not.'),
  cd('dyslexia', 'Dyslexia', 'chronic', 5, 120, 0.008, 0, 2, 0.6, 500, 0, 0, 'Reading is harder, but support helps.'),
  cd('brokenarm', 'Broken Arm', 'injury', 3, 120, 0.012, 5, 5, 0.98, 1500, 0.7, 0, 'A cast for six weeks.'),
  cd('brokenleg', 'Broken Leg', 'injury', 3, 120, 0.008, 7, 6, 0.97, 3000, 0.6, 0, 'Crutches and a lot of daytime TV.'),
  cd('concussion', 'Concussion', 'injury', 3, 120, 0.006, 6, 4, 0.9, 1200, 0.7, 0.002, 'Headaches and blurred thinking.'),
  cd('sprain', 'Sprained Ankle', 'injury', 5, 90, 0.02, 2, 2, 0.99, 200, 0.9, 0, 'Rest, ice and patience.'),
  cd('dentalcavity', 'Dental Cavity', 'acute', 4, 120, 0.06, 1, 2, 0.98, 250, 0, 0, 'A toothache that will not go away.'),
  cd('poorvision', 'Short-Sightedness', 'chronic', 6, 120, 0.03, 0, 1, 0.98, 250, 0, 0, 'Glasses or lenses fix it right up.'),
  cd('hearingloss', 'Hearing Loss', 'chronic', 50, 120, 0.02, 0, 3, 0.7, 2500, 0, 0, 'Conversations become harder to follow.'),
  cd('gout', 'Gout', 'chronic', 35, 120, 0.008, 2, 5, 0.6, 400, 0.05, 0, 'Sudden, severe joint pain.'),
];
export const CONDITION_BY_ID: Record<string, ConditionDef> = Object.fromEntries(CONDITIONS.map((x) => [x.id, x]));

// ------------------------------------------------------------------ homes
export interface HomeDef { id: string; name: string; price: number; upkeep: number; prestige: number; beds: number }
export const HOMES: HomeDef[] = [
  { id: 'caravan', name: 'Static Caravan', price: 45000, upkeep: 0.03, prestige: 1, beds: 1 },
  { id: 'houseboat', name: 'Houseboat', price: 95000, upkeep: 0.04, prestige: 3, beds: 1 },
  { id: 'studio', name: 'Studio Flat', price: 160000, upkeep: 0.012, prestige: 2, beds: 0 },
  { id: 'flat1', name: 'One-Bedroom Flat', price: 230000, upkeep: 0.012, prestige: 3, beds: 1 },
  { id: 'flat2', name: 'Two-Bedroom Flat', price: 320000, upkeep: 0.012, prestige: 4, beds: 2 },
  { id: 'terrace', name: 'Terraced House', price: 290000, upkeep: 0.015, prestige: 4, beds: 3 },
  { id: 'cottage', name: 'Country Cottage', price: 340000, upkeep: 0.02, prestige: 5, beds: 2 },
  { id: 'semi', name: 'Semi-Detached House', price: 380000, upkeep: 0.015, prestige: 5, beds: 3 },
  { id: 'townhouse', name: 'Townhouse', price: 520000, upkeep: 0.015, prestige: 6, beds: 3 },
  { id: 'detached', name: 'Detached Family Home', price: 560000, upkeep: 0.016, prestige: 6, beds: 4 },
  { id: 'farmhouse', name: 'Farmhouse with Land', price: 750000, upkeep: 0.02, prestige: 6, beds: 4 },
  { id: 'beach', name: 'Beach House', price: 1100000, upkeep: 0.022, prestige: 8, beds: 4 },
  { id: 'penthouse', name: 'City Penthouse', price: 2400000, upkeep: 0.014, prestige: 9, beds: 3 },
  { id: 'mansion', name: 'Mansion', price: 4800000, upkeep: 0.018, prestige: 10, beds: 8 },
  { id: 'estate', name: 'Country Estate', price: 9500000, upkeep: 0.02, prestige: 11, beds: 12 },
  { id: 'castle', name: 'Historic Castle', price: 18000000, upkeep: 0.03, prestige: 12, beds: 20 },
];
export const HOME_BY_ID: Record<string, HomeDef> = Object.fromEntries(HOMES.map((x) => [x.id, x]));

export const RENTALS = [
  { id: 'room', name: 'Room in a Shared House', rent: 7800, happy: -2 },
  { id: 'studio', name: 'Studio Apartment', rent: 13200, happy: 0 },
  { id: 'apt1', name: 'One-Bedroom Apartment', rent: 18000, happy: 2 },
  { id: 'apt2', name: 'Two-Bedroom Apartment', rent: 24000, happy: 3 },
  { id: 'house', name: 'Rented Family House', rent: 33000, happy: 4 },
  { id: 'luxury', name: 'Luxury Apartment', rent: 72000, happy: 7 },
];

// ------------------------------------------------------------------ vehicles
export interface VehicleDef { id: string; name: string; type: string; price: number; dep: number; upkeep: number; prestige: number; license?: string }
const BRANDS: [string, number][] = [['Kestrel', 1], ['Ombra', 1], ['Valen', 2], ['Northline', 2], ['Corvane', 3], ['Aurelis', 4], ['Strada', 3], ['Fennick', 1], ['Halvard', 4], ['Lumo', 2], ['Sable', 5], ['Imperia', 5]];
const MODELS: { type: string; names: string[]; base: number; dep: number; upkeep: number; tier: [number, number]; license?: string }[] = [
  { type: 'Bicycle', names: ['Commuter', 'Trail', 'Roadster'], base: 600, dep: 0.1, upkeep: 60, tier: [1, 3] },
  { type: 'Scooter', names: ['Zip', 'Vespina'], base: 3000, dep: 0.15, upkeep: 300, tier: [1, 2], license: 'driver' },
  { type: 'Hatchback', names: ['Pip', 'Metro', 'Swift'], base: 19000, dep: 0.14, upkeep: 1200, tier: [1, 3], license: 'driver' },
  { type: 'Saloon', names: ['Vector', 'Marque', 'Lumen'], base: 29000, dep: 0.14, upkeep: 1600, tier: [2, 4], license: 'driver' },
  { type: 'Estate Car', names: ['Voyager', 'Wagon'], base: 33000, dep: 0.13, upkeep: 1700, tier: [2, 3], license: 'driver' },
  { type: 'SUV', names: ['Ridge', 'Summit', 'Atlas'], base: 42000, dep: 0.13, upkeep: 2100, tier: [2, 5], license: 'driver' },
  { type: 'Pickup Truck', names: ['Haul', 'Ranchero'], base: 45000, dep: 0.11, upkeep: 2200, tier: [1, 3], license: 'driver' },
  { type: 'Minivan', names: ['Family', 'Shuttle'], base: 38000, dep: 0.14, upkeep: 1900, tier: [1, 2], license: 'driver' },
  { type: 'Electric Car', names: ['Volt', 'Ion', 'Current'], base: 47000, dep: 0.15, upkeep: 800, tier: [2, 5], license: 'driver' },
  { type: 'Motorcycle', names: ['Viper', 'Tracker'], base: 14000, dep: 0.12, upkeep: 900, tier: [2, 4], license: 'driver' },
  { type: 'Sports Car', names: ['Strike', 'Corsa', 'Mistral'], base: 110000, dep: 0.12, upkeep: 6000, tier: [3, 5], license: 'driver' },
  { type: 'Luxury Saloon', names: ['Regent', 'Sovereign'], base: 135000, dep: 0.16, upkeep: 7000, tier: [4, 5], license: 'driver' },
  { type: 'Supercar', names: ['Tempesta', 'Halo'], base: 380000, dep: 0.09, upkeep: 18000, tier: [5, 5], license: 'driver' },
  { type: 'Campervan', names: ['Wanderer', 'Nomad'], base: 78000, dep: 0.1, upkeep: 3000, tier: [2, 3], license: 'driver' },
  { type: 'Sailboat', names: ['Breeze', 'Tern'], base: 85000, dep: 0.07, upkeep: 6000, tier: [2, 4], license: 'boat' },
  { type: 'Motor Yacht', names: ['Riviera', 'Meridian'], base: 1400000, dep: 0.08, upkeep: 120000, tier: [4, 5], license: 'boat' },
  { type: 'Light Aircraft', names: ['Skylark', 'Pipit'], base: 320000, dep: 0.06, upkeep: 30000, tier: [3, 4], license: 'pilot' },
  { type: 'Helicopter', names: ['Hover', 'Rotor'], base: 1800000, dep: 0.08, upkeep: 150000, tier: [4, 5], license: 'pilot' },
  { type: 'Private Jet', names: ['Stratos', 'Concord'], base: 22000000, dep: 0.07, upkeep: 1500000, tier: [5, 5], license: 'pilot' },
];
export const VEHICLES: VehicleDef[] = [];
for (const mdl of MODELS) {
  for (const [brand, tier] of BRANDS) {
    if (tier < mdl.tier[0] || tier > mdl.tier[1]) continue;
    for (const nm of mdl.names) {
      const id = (brand + '-' + nm + '-' + mdl.type).toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const mult = 0.8 + 0.18 * (tier - mdl.tier[0]) + (nm.length % 3) * 0.04;
      VEHICLES.push({ id, name: `${brand} ${nm}`, type: mdl.type, price: Math.round(mdl.base * mult / 100) * 100, dep: mdl.dep, upkeep: Math.round(mdl.upkeep * mult), prestige: tier, ...(mdl.license ? { license: mdl.license } : {}) });
    }
  }
}
export const VEHICLE_BY_ID: Record<string, VehicleDef> = Object.fromEntries(VEHICLES.map((x) => [x.id, x]));

// ------------------------------------------------------------------ items
export interface ItemDef { id: string; name: string; cat: string; price: number; dep: number; happy: number; looks?: number; skill?: string; appreciate?: number }
const it = (id: string, name: string, cat: string, price: number, dep: number, happy: number, extra: Partial<ItemDef> = {}): ItemDef => ({ id, name, cat, price, dep, happy, ...extra });
export const ITEMS: ItemDef[] = [
  it('laptop', 'Laptop', 'Electronics', 1100, 0.3, 3, { skill: 'coding' }), it('console', 'Games Console', 'Electronics', 500, 0.3, 5),
  it('phone', 'Smartphone', 'Electronics', 900, 0.35, 3), it('tv', 'Big-Screen TV', 'Electronics', 1500, 0.25, 4),
  it('camera', 'Mirrorless Camera', 'Electronics', 1800, 0.2, 3, { skill: 'photography' }), it('vr', 'VR Headset', 'Electronics', 700, 0.35, 4),
  it('guitar', 'Acoustic Guitar', 'Instruments', 450, 0.08, 3, { skill: 'music' }), it('eguitar', 'Electric Guitar', 'Instruments', 1200, 0.08, 3, { skill: 'music' }),
  it('piano', 'Upright Piano', 'Instruments', 5500, 0.05, 4, { skill: 'music' }), it('violin', 'Violin', 'Instruments', 900, 0.03, 3, { skill: 'music' }),
  it('drums', 'Drum Kit', 'Instruments', 1300, 0.08, 4, { skill: 'music' }), it('grandpiano', 'Concert Grand Piano', 'Instruments', 95000, 0.02, 7, { skill: 'music' }),
  it('ring', 'Gold Ring', 'Jewellery', 800, 0.05, 2, { looks: 1 }), it('necklace', 'Diamond Necklace', 'Jewellery', 9000, 0.02, 4, { looks: 2 }),
  it('watch1', 'Steel Wristwatch', 'Watches', 600, 0.1, 2), it('watch2', 'Swiss Chronograph', 'Watches', 12000, 0.0, 4, { appreciate: 0.02 }),
  it('watch3', 'Haute Horlogerie Tourbillon', 'Watches', 240000, -0.03, 7, { appreciate: 0.04 }),
  it('wardrobe', 'Designer Wardrobe', 'Clothing', 6000, 0.4, 4, { looks: 3 }), it('suit', 'Tailored Suit', 'Clothing', 2500, 0.2, 2, { looks: 2 }),
  it('sofa', 'Luxury Sofa', 'Furniture', 4000, 0.12, 3), it('bed', 'Memory-Foam Bed', 'Furniture', 2000, 0.1, 3),
  it('painting1', 'Painting by a Rising Artist', 'Art', 4000, -0.02, 3, { appreciate: 0.05 }), it('painting2', 'Modern Masterwork (fictional)', 'Art', 850000, -0.03, 8, { appreciate: 0.06 }),
  it('sculpture', 'Bronze Sculpture', 'Art', 60000, -0.01, 5, { appreciate: 0.04 }),
  it('coin', 'Rare Gold Coin', 'Collectibles', 3000, -0.02, 2, { appreciate: 0.05 }), it('stamp', 'Antique Stamp Album', 'Collectibles', 1500, -0.02, 2, { appreciate: 0.04 }),
  it('comic', 'First-Edition Comic (fictional hero)', 'Collectibles', 7000, -0.03, 3, { appreciate: 0.07 }), it('wine', 'Vintage Wine Collection', 'Collectibles', 20000, -0.03, 3, { appreciate: 0.05 }),
  it('telescope', 'Observatory Telescope', 'Hobby', 3500, 0.07, 4), it('easel', 'Artist Studio Set', 'Hobby', 900, 0.1, 3, { skill: 'art' }),
  it('gymkit', 'Home Gym', 'Hobby', 3000, 0.1, 3), it('tent', 'Expedition Camping Kit', 'Hobby', 1200, 0.1, 3),
];
export const ITEM_BY_ID: Record<string, ItemDef> = Object.fromEntries(ITEMS.map((x) => [x.id, x]));

// ------------------------------------------------------------------ pets
export interface PetDef { species: string; breeds: string[]; lifespan: [number, number]; fee: number; upkeep: number }
export const PETS: PetDef[] = [
  { species: 'Dog', breeds: ['Labrador', 'Beagle', 'Border Collie', 'Golden Retriever', 'Dachshund', 'Greyhound', 'Pug', 'Terrier Mix', 'German Shepherd', 'Poodle', 'Husky', 'Spaniel'], lifespan: [10, 15], fee: 300, upkeep: 1400 },
  { species: 'Cat', breeds: ['Tabby', 'Siamese', 'Maine Coon', 'Persian', 'Ragdoll', 'Tuxedo', 'Bengal'], lifespan: [12, 19], fee: 150, upkeep: 900 },
  { species: 'Rabbit', breeds: ['Lop', 'Dutch', 'Lionhead'], lifespan: [7, 11], fee: 80, upkeep: 500 },
  { species: 'Hamster', breeds: ['Syrian', 'Dwarf'], lifespan: [2, 3], fee: 25, upkeep: 150 },
  { species: 'Guinea Pig', breeds: ['Abyssinian', 'Smooth'], lifespan: [5, 8], fee: 40, upkeep: 300 },
  { species: 'Parrot', breeds: ['Budgie', 'Cockatiel', 'African Grey'], lifespan: [10, 40], fee: 250, upkeep: 400 },
  { species: 'Goldfish', breeds: ['Comet', 'Fantail'], lifespan: [5, 12], fee: 10, upkeep: 60 },
  { species: 'Tortoise', breeds: ['Spur-thighed', 'Hermann\'s'], lifespan: [40, 80], fee: 200, upkeep: 200 },
  { species: 'Horse', breeds: ['Thoroughbred', 'Cob', 'Arabian', 'Shetland Pony'], lifespan: [25, 32], fee: 4000, upkeep: 6000 },
  { species: 'Ferret', breeds: ['Sable', 'Albino'], lifespan: [6, 10], fee: 150, upkeep: 500 },
];
export const PET_NAMES = 'Biscuit Luna Max Bella Charlie Daisy Milo Coco Rocky Pepper Ziggy Mochi Olive Bear Nala Toby Willow Ollie Rosie Pixel Pickle Maple Juniper Scout Bramble Clover Hazel Basil Fig Nugget'.split(' ');
export const PET_TRAITS = ['Playful', 'Lazy', 'Loyal', 'Mischievous', 'Shy', 'Affectionate', 'Grumpy', 'Curious', 'Energetic', 'Gentle'];

// ------------------------------------------------------------------ securities (fictional)
export const SECURITIES: { id: string; name: string; sector: string; price: number; dividend: number; vol: number }[] = [
  { id: 'BLIX', name: 'BL World Index Fund', sector: 'Index', price: 10000, dividend: 0.018, vol: 0.06 },
  { id: 'BOND', name: 'Steady Government Bond Fund', sector: 'Bonds', price: 10000, dividend: 0.035, vol: 0.02 },
  { id: 'GOLD', name: 'Bullion Trust (Gold)', sector: 'Commodities', price: 18000, dividend: 0, vol: 0.12 },
  { id: 'GLMR', name: 'Glimmercoin (crypto)', sector: 'Crypto', price: 2500, dividend: 0, vol: 0.55 },
  { id: 'NMBS', name: 'Nimbus Systems', sector: 'Technology', price: 8500, dividend: 0.002, vol: 0.28 },
  { id: 'LUMN', name: 'Lumen Labs', sector: 'Technology', price: 4200, dividend: 0, vol: 0.38 },
  { id: 'CBLT', name: 'Cobalt Energy', sector: 'Energy', price: 6100, dividend: 0.04, vol: 0.2 },
  { id: 'TERA', name: 'Terra Renewables', sector: 'Energy', price: 3300, dividend: 0.01, vol: 0.3 },
  { id: 'MRDN', name: 'Meridian Health', sector: 'Healthcare', price: 12000, dividend: 0.015, vol: 0.16 },
  { id: 'PINE', name: 'Pinecrest Pharmaceuticals', sector: 'Healthcare', price: 7600, dividend: 0.02, vol: 0.24 },
  { id: 'KEYS', name: 'Keystone Bank', sector: 'Finance', price: 5400, dividend: 0.035, vol: 0.18 },
  { id: 'ATLS', name: 'Atlas Motors', sector: 'Industrial', price: 4800, dividend: 0.02, vol: 0.25 },
  { id: 'GRAN', name: 'Granite Construction Group', sector: 'Industrial', price: 3900, dividend: 0.025, vol: 0.2 },
  { id: 'WLLW', name: 'Willow Foods', sector: 'Consumer', price: 6600, dividend: 0.03, vol: 0.12 },
  { id: 'QUIL', name: 'Quill Media', sector: 'Media', price: 2900, dividend: 0.01, vol: 0.3 },
  { id: 'HRBR', name: 'Harbor Property Trust', sector: 'Real Estate', price: 5200, dividend: 0.05, vol: 0.15 },
];
