// Medieval Life (England, c. 1340) — state that only exists in historical saves.

export type WeatherKind = 'clear' | 'cloud' | 'rain' | 'storm' | 'snow' | 'frost' | 'fog' | 'heat';
export interface Weather { kind: WeatherKind; temp: number; wet: number }

export type Stage = 'fallow' | 'stubble' | 'ploughed' | 'sown' | 'ripe' | 'harvested';
export interface Plot {
  id: string;
  name: string;
  acres: number;
  field: string;            // open-field name or 'croft'
  crop?: string;            // crop id when sown
  stage: Stage;
  growth: number;           // 0-100 towards ripeness
  fert: number;             // soil fertility 0-100
  moist: number;            // 0-100
  weeds: number;            // 0-100
  pests: number;            // 0-100
  sown?: number;            // day stamp
  dmg: number;              // weather damage 0-100
  tenure: 'customary' | 'free' | 'leased';
  rent: number;             // pence per year for this plot
  hist: string[];           // last crops grown (rotation)
}

export interface Beast {
  id: string;
  sp: string;               // species id
  name: string;
  sex: 'f' | 'm';
  born: number;             // day stamp
  health: number;
  fed: number;              // 0-100, falls daily
  temper: string;
  prod: number;             // productivity 0-100
  owner: string;
  trained?: boolean;        // oxen/horses broken to work
  last?: number;            // day stamp of last product taken
  offspring: number;
  notes: string[];
}

export interface Good { id: string; stock: number; base: number }
export interface Market { place: string; goods: Record<string, Good>; cash: number; day: number; traders: string[] }

export interface Obligation {
  id: string;
  kind: 'rent' | 'labour' | 'tithe' | 'fine';
  label: string;
  due: number;              // day stamp
  amount: number;           // pence, or days of labour
  done: number;
  state: 'open' | 'paid' | 'late';
}

export interface MedState {
  year0: number;
  doy: number;              // day of year 0-364
  hour: number;             // 5..22 waking hours
  weather: Weather;
  village: string;          // settlement name
  manor: string;
  lord: string;             // NPC ids
  reeve: string;
  priest: string;
  miller: string;
  smith: string;
  alewife: string;
  neighbours: string[];
  status: 'villein' | 'free';
  plots: Plot[];
  beasts: Record<string, Beast>;
  market: Market;
  obligations: Obligation[];
  rep: { lord: number; village: number; church: number };
  harvest: number;          // village harvest index of the last season (100 = normal)
  routine: { work: string; meals: number };
  wild: Record<string, number>; // forest resource stocks (regenerate slowly)
  daysPlayed: number;
  events: { d: number; t: string }[];
}
