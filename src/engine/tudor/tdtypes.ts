// Tudor London state (from 1530). Plain JSON, like the rest of the save. Money is counted in farthings.
import type { TdClass, TdFaith, TdTrack } from '../../content/tudor.js';

export interface TdState {
  cls: TdClass;
  faith: TdFaith;
  history: 'historical' | 'alternate';
  /** the City, Southwark, the farm — or abroad: Geneva or Massachusetts */
  place: string;
  /** Latin from a grammar school, and perhaps the university */
  learned?: boolean;
  studyUntil?: number;
  /** bound apprentice: the trade, and the year the indenture ends */
  apprentice?: { trade: string; until: number };
  /** the freedom of the City: the right to keep a shop and join the livery */
  freeman?: boolean;
  trade?: { id: string; skill: number; since: number };
  oldTrade?: { id: string; skill: number; since: number };
  career?: { track: TdTrack; rank: number; since: number; until?: number };
  /** the side you took in 1642 */
  side?: 'parliament' | 'royalist';
  /** years left in the Fleet prison for debt */
  prison?: number;
  standing: number;
  campaigns: number;
  voyages: number;
  shows: number;
  votes: number;
  hard?: number;
  seen: string[];
  altWar?: Record<number, string>;
  news: string[];
}
