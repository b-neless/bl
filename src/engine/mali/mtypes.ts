// Mali empire state (from 1312). Plain JSON, like the rest of the save.
// Money is counted in cowries (about 1,000 to the mithqal of gold).
import type { MaliClass, MaliFaith, MaliCity } from '../../content/mali.js';

export interface MaliState {
  cls: MaliClass;
  faith: MaliFaith;
  history: 'historical' | 'alternate';
  city: MaliCity;
  /** fields along the river */
  fields: number;
  trade?: { id: string; skill: number; since: number };
  career?: { track: 'army' | 'court' | 'learning'; rank: number; since: number };
  standing: number;
  study: number;
  campaigns: number;
  audiences: number;
  /** a camel-load of salt on its way south */
  salt?: number;
  hajj?: boolean;
  /** away with the Mansa (the Hajj of 1324) or on a long journey */
  away?: { until: number; where: string };
  famine?: number;
  seen: string[];
  altWar?: Record<number, string>;
  news: string[];
}
