// American frontier state (from 1850). Plain JSON, like the rest of the save.
// Money is counted in cents.
import type { WestClass, WestOrigin, WestRegion } from '../../content/frontier.js';

export interface WestState {
  cls: WestClass;
  origin: WestOrigin;
  history: 'historical' | 'alternate';
  region: WestRegion;
  /** quarter-sections of land */
  land: number;
  /** a homestead claim filed in this year, proved up after five */
  homestead?: number;
  trade?: { id: string; skill: number; since: number };
  career?: { track: 'army' | 'law'; rank: number; since: number };
  standing: number;
  campaigns: number;
  claims: number;
  votes: number;
  hard?: number;
  seen: string[];
  altWar?: Record<number, string>;
  news: string[];
}
