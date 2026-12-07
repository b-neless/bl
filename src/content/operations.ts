// Hotels and airlines you run: room types and amenities; aircraft, fares and routes.
// Money in US-level dollars (converted with price()).

export type HotelTier = 'budget' | 'mid' | 'luxury';
/** Average nightly rate for a standard room, by tier (USD). */
export const HOTEL_RATE: Record<HotelTier, number> = { budget: 70, mid: 140, luxury: 320 };
export const HOTEL_TIER_NAME: Record<HotelTier, string> = { budget: 'Budget', mid: 'Mid-range', luxury: 'Luxury' };
/** Staff needed per room, by tier. */
export const HOTEL_STAFFING: Record<HotelTier, number> = { budget: 0.25, mid: 0.45, luxury: 1.0 };
export const ROOM_KINDS = { standard: { name: 'Standard rooms', mult: 1, build: 60000 }, deluxe: { name: 'Deluxe rooms', mult: 1.6, build: 110000 }, suite: { name: 'Suites', mult: 3.5, build: 280000 } } as const;
export type RoomKind = keyof typeof ROOM_KINDS;

export interface Amenity { id: string; name: string; cost: number; upkeep: number; stars: number; draw: number; /** share of room revenue it adds */ extra: number; staff: number }
export const AMENITIES: Amenity[] = [
  { id: 'restaurant', name: 'Restaurant', cost: 600000, upkeep: 90000, stars: 0.6, draw: 0.04, extra: 0.22, staff: 10 },
  { id: 'bar', name: 'Rooftop bar', cost: 300000, upkeep: 40000, stars: 0.3, draw: 0.05, extra: 0.08, staff: 5 },
  { id: 'spa', name: 'Spa', cost: 900000, upkeep: 120000, stars: 0.7, draw: 0.06, extra: 0.1, staff: 8 },
  { id: 'pool', name: 'Swimming pool', cost: 700000, upkeep: 80000, stars: 0.5, draw: 0.05, extra: 0, staff: 3 },
  { id: 'gym', name: 'Gym', cost: 150000, upkeep: 20000, stars: 0.2, draw: 0.02, extra: 0, staff: 1 },
  { id: 'conference', name: 'Conference centre', cost: 1200000, upkeep: 100000, stars: 0.4, draw: 0.08, extra: 0.12, staff: 6 },
];
export const AMENITY_BY_ID: Record<string, Amenity> = Object.fromEntries(AMENITIES.map((a) => [a.id, a]));

export interface Aircraft { id: string; name: string; seats: number; range: number; /** yearly lease (USD) */ lease: number; from: number; to?: number; /** fuel burn relative to an A320 per seat-km */ burn: number; long?: boolean }
export const AIRCRAFT: Aircraft[] = [
  { id: 'dc3', name: 'Douglas DC-3', seats: 28, range: 2400, lease: 120000, from: 1936, to: 1975, burn: 2.2 },
  { id: 'dc9', name: 'McDonnell Douglas DC-9', seats: 90, range: 2500, lease: 900000, from: 1965, to: 2010, burn: 1.5 },
  { id: 'b707', name: 'Boeing 707', seats: 150, range: 8000, lease: 2500000, from: 1958, to: 1990, burn: 1.8, long: true },
  { id: 'b747', name: 'Boeing 747', seats: 400, range: 9800, lease: 9000000, from: 1970, burn: 1.35, long: true },
  { id: 'b737', name: 'Boeing 737', seats: 160, range: 5500, lease: 3000000, from: 1968, burn: 1.15 },
  { id: 'atr72', name: 'ATR 72', seats: 70, range: 1500, lease: 1200000, from: 1989, burn: 0.95 },
  { id: 'a320', name: 'Airbus A320', seats: 180, range: 6100, lease: 3800000, from: 1988, burn: 1 },
  { id: 'b777', name: 'Boeing 777', seats: 380, range: 13600, lease: 14000000, from: 1995, burn: 1.05, long: true },
  { id: 'a380', name: 'Airbus A380', seats: 520, range: 14800, lease: 20000000, from: 2007, to: 2035, burn: 1.1, long: true },
  { id: 'b787', name: 'Boeing 787 Dreamliner', seats: 290, range: 14000, lease: 12000000, from: 2011, burn: 0.85, long: true },
  { id: 'a350', name: 'Airbus A350', seats: 315, range: 15000, lease: 13000000, from: 2015, burn: 0.82, long: true },
  { id: 'a321xlr', name: 'Airbus A321XLR', seats: 200, range: 8700, lease: 5000000, from: 2024, burn: 0.8 },
];
export const AIRCRAFT_BY_ID: Record<string, Aircraft> = Object.fromEntries(AIRCRAFT.map((a) => [a.id, a]));

export type FareModel = 'lowcost' | 'full';
export const FARE_NAME: Record<FareModel, string> = { lowcost: 'Low-cost', full: 'Full-service' };
export type Maintenance = 'minimum' | 'standard' | 'gold';
export const MAINT_NAME: Record<Maintenance, string> = { minimum: 'Minimum legal', standard: 'Standard', gold: 'Gold standard' };
export const ALLIANCES = ['SkyBridge', 'OneWorld-ish', 'Star Route'];
