// Business industries. Figures are US-level and scaled per country.
// revenuePerStaff: yearly revenue one employee can serve at full demand.
// cogs: share of revenue spent on goods/materials. cyclical: sensitivity to the economy.

export interface Industry {
  id: string;
  name: string;
  sector: string;
  startCost: number;
  revenuePerStaff: number;
  cogs: number;
  wage: number;          // typical yearly wage per employee
  rent: number;          // yearly premises cost per branch
  marketSize: number;    // demand ceiling per branch, in revenue at normal prices
  cyclical: number;      // 0 = recession-proof, 1 = very sensitive
  req?: string;          // degree requirement (same grammar as careers)
  minAge: number;
  special?: 'zoo' | 'museum' | 'casino' | 'hotel' | 'airline';
  upgrades: string[];    // flavour names for quality investments
}

const ind = (id: string, name: string, sector: string, startCost: number, revenuePerStaff: number, cogs: number, wage: number, rent: number, marketSize: number, cyclical: number, upgrades: string, extra: Partial<Industry> = {}): Industry =>
  ({ id, name, sector, startCost, revenuePerStaff, cogs, wage, rent, marketSize, cyclical, upgrades: upgrades.split('|'), minAge: 18, ...extra });

export const INDUSTRIES: Industry[] = [
  ind('cafe', 'Café', 'Hospitality', 60000, 70000, 0.32, 26000, 30000, 600000, 0.5, 'Espresso machines|Cosy refit|Pastry kitchen|Roastery'),
  ind('restaurant', 'Restaurant', 'Hospitality', 180000, 90000, 0.34, 30000, 70000, 1600000, 0.7, 'Chef’s table|Wine cellar|Terrace seating|Tasting menu'),
  ind('bakery', 'Bakery', 'Hospitality', 70000, 65000, 0.3, 26000, 26000, 550000, 0.3, 'Stone-deck ovens|Wedding cakes|Sourdough programme'),
  ind('bar', 'Bar', 'Hospitality', 120000, 95000, 0.28, 26000, 50000, 1100000, 0.6, 'Cocktail bar|Live music stage|Rooftop'),
  ind('hotel', 'Hotel', 'Hospitality', 900000, 85000, 0.22, 30000, 160000, 4500000, 0.8, 'Lobby refit|Room refurbishment|Loyalty programme|Signature suite', { special: 'hotel' }),
  ind('brewery', 'Craft Brewery', 'Food & Drink', 250000, 130000, 0.35, 34000, 60000, 2200000, 0.5, 'New brew kit|Taproom|Canning line|Distribution deal'),
  ind('boutique', 'Clothing Boutique', 'Retail', 90000, 110000, 0.48, 27000, 45000, 900000, 0.7, 'Own label|Online store|Flagship refit'),
  ind('shop', 'Convenience Store', 'Retail', 80000, 160000, 0.72, 25000, 35000, 1200000, 0.1, 'Longer hours|Fresh food counter|Self-checkout'),
  ind('cardealer', 'Car Dealership', 'Retail', 600000, 450000, 0.82, 40000, 120000, 9000000, 0.9, 'Showroom|Service centre|Electric range'),
  ind('gym', 'Fitness Gym', 'Leisure', 200000, 90000, 0.12, 28000, 80000, 1100000, 0.4, 'New equipment|Pool|Classes studio|Recovery suite'),
  ind('salon', 'Hair & Beauty Salon', 'Leisure', 50000, 60000, 0.15, 26000, 24000, 500000, 0.3, 'Colour studio|Spa treatments|Product line'),
  ind('techstartup', 'Tech Startup', 'Technology', 150000, 220000, 0.1, 110000, 50000, 20000000, 0.6, 'Mobile app|AI features|Enterprise tier|Global launch', { req: 'bachelor:cs,math,ee,physics|vocational:coding' }),
  ind('agency', 'Software Agency', 'Technology', 80000, 160000, 0.08, 90000, 40000, 6000000, 0.6, 'Design team|Cloud certification|Enterprise clients'),
  ind('gamestudio', 'Game Studio', 'Technology', 200000, 150000, 0.12, 85000, 60000, 12000000, 0.5, 'New engine|Sequel|Console port|Live service'),
  ind('marketing', 'Marketing Agency', 'Services', 70000, 140000, 0.15, 60000, 35000, 4000000, 0.8, 'Creative studio|Data team|Influencer network'),
  ind('accounting', 'Accounting Firm', 'Services', 90000, 150000, 0.05, 65000, 40000, 3500000, 0.2, 'Tax advisory|Audit licence|Payroll service', { req: 'bachelor:accounting,finance,economics,math' }),
  ind('lawfirm', 'Law Firm', 'Services', 150000, 260000, 0.05, 110000, 70000, 8000000, 0.3, 'Litigation team|Corporate practice|International office', { req: 'law' }),
  ind('clinic', 'Private Medical Clinic', 'Health', 700000, 230000, 0.18, 95000, 120000, 9000000, 0.1, 'Diagnostics lab|Day surgery|Specialist wing', { req: 'medical' }),
  ind('dental', 'Dental Practice', 'Health', 400000, 200000, 0.15, 70000, 70000, 3500000, 0.2, 'Cosmetic dentistry|Orthodontics|New chairs', { req: 'dental' }),
  ind('vetclinic', 'Veterinary Clinic', 'Health', 350000, 170000, 0.2, 60000, 60000, 2800000, 0.2, 'Animal hospital|Grooming wing|Exotic pets', { req: 'vet' }),
  ind('construction', 'Construction Company', 'Trades', 300000, 180000, 0.45, 48000, 50000, 15000000, 0.9, 'Heavy plant|Design-and-build|Green building'),
  ind('plumbing', 'Plumbing & Heating Firm', 'Trades', 60000, 120000, 0.3, 45000, 25000, 2500000, 0.2, 'Emergency call-outs|Heat pumps|Fleet vans'),
  ind('cleaning', 'Cleaning Service', 'Services', 30000, 55000, 0.12, 25000, 15000, 2000000, 0.3, 'Commercial contracts|Eco products|Booking app'),
  ind('airline', 'Airline', 'Transport', 25000000, 300000, 0.12, 55000, 1500000, 200000000, 0.9, 'Airport lounges|Frequent-flyer scheme|New livery|In-flight wifi', { special: 'airline', minAge: 21 }),
  ind('logistics', 'Logistics Firm', 'Transport', 500000, 200000, 0.4, 42000, 90000, 18000000, 0.7, 'Warehouse|Electric fleet|Same-day delivery'),
  ind('realestate', 'Estate Agency', 'Property', 90000, 170000, 0.1, 50000, 45000, 5000000, 1.0, 'Lettings arm|Luxury division|Online valuations'),
  ind('farm', 'Farm', 'Agriculture', 500000, 110000, 0.45, 30000, 30000, 2500000, 0.2, 'Irrigation|Organic certification|Farm shop|Agritourism'),
  ind('filmstudio', 'Film Production Company', 'Media', 400000, 250000, 0.4, 70000, 80000, 30000000, 0.6, 'Sound stage|Streaming deal|Festival campaign'),
  ind('label', 'Record Label', 'Media', 150000, 200000, 0.35, 55000, 40000, 15000000, 0.5, 'Studio|Publishing catalogue|Tour promotion'),
  ind('fashionlabel', 'Fashion Label', 'Media', 200000, 180000, 0.45, 50000, 60000, 12000000, 0.7, 'Runway show|Celebrity partnership|Flagship store'),
  ind('security', 'Security Company', 'Services', 80000, 70000, 0.15, 32000, 25000, 4000000, 0.3, 'Alarm monitoring|Event security|Cyber division'),
  ind('school', 'Private Tutoring Centre', 'Education', 60000, 70000, 0.1, 40000, 30000, 1500000, 0.2, 'Exam programme|Online classes|Scholarship fund'),
  ind('museum', 'Private Museum', 'Culture', 2000000, 60000, 0.1, 35000, 150000, 3000000, 0.4, 'New exhibit hall|Touring exhibition|Education centre|Rare artefact', { special: 'museum' }),
  ind('zoo', 'Zoo & Wildlife Park', 'Culture', 5000000, 80000, 0.25, 32000, 300000, 8000000, 0.4, 'New enclosure|Breeding programme|Conservation centre|Safari ride', { special: 'zoo' }),
  ind('casino', 'Casino', 'Leisure', 8000000, 300000, 0.15, 38000, 500000, 40000000, 0.7, 'High-limit room|Hotel tower|Show theatre|Poker room', { special: 'casino', minAge: 21 }),
];

export const INDUSTRY_BY_ID: Record<string, Industry> = Object.fromEntries(INDUSTRIES.map((x) => [x.id, x]));

export const BIZ_NAME_A = 'Golden|Silver|Blue|Red Door|Northern|Little|Grand|Urban|Wild|Copper|Maple|Harbour|Summit|Kingfisher|Lantern|Oak & Ivy|Brightside|Corner|Sunrise|Riverside'.split('|');
export const BIZ_NAME_B: Record<string, string[]> = {
  default: ['Co.', 'Group', '& Sons', '& Daughters', 'Collective', 'Works', 'House', 'Studio'],
};

export const ZOO_ANIMALS = ['Red pandas', 'Giraffes', 'Penguins', 'Lions', 'Elephants', 'Meerkats', 'Snow leopards', 'Gorillas', 'Komodo dragons', 'Flamingos', 'Rhinos', 'Otters'];
export const MUSEUM_EXHIBITS = ['Bronze Age jewellery', 'A dinosaur skeleton cast', 'Impressionist landscapes (fictional painters)', 'Ancient coins', 'Vintage aircraft', 'Medieval manuscripts', 'Space-race artefacts', 'Folk costume collection', 'Meteorite fragments', 'Lost-city pottery'];
