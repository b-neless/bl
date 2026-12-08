// Colonial Boston state (from 1760). Plain JSON, like the rest of the save. Money is counted in farthings of lawful money.
import type { BsClass, BsFaith, BsTrack } from '../../content/boston.js';

export interface BsState {
  cls: BsClass;
  faith: BsFaith;
  history: 'historical' | 'alternate';
  /** Boston, a Middlesex farm, Nantucket, Lowell — or exile in Halifax */
  place: string;
  /** held in slavery (until freed, or until 1783) */
  enslaved?: boolean;
  /** Latin from the grammar school, then perhaps Harvard */
  latin?: boolean;
  /** a Harvard degree (or, from 1837, a female seminary) */
  learned?: boolean;
  studyUntil?: number;
  /** studying at Harvard (or a seminary), not the Latin School */
  college?: boolean;
  trade?: { id: string; skill: number; since: number };
  oldTrade?: { id: string; skill: number; since: number };
  career?: { track: BsTrack; rank: number; since: number; until?: number };
  /** the side you took in 1774–76 */
  side?: 'patriot' | 'loyalist';
  standing: number;
  campaigns: number;
  voyages: number;
  shifts: number;
  hard?: number;
  seen: string[];
  altWar?: Record<number, string>;
  news: string[];
}
