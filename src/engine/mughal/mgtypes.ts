// Mughal Agra state (from 1600). Plain JSON, like the rest of the save. Money is counted in hundredths of a rupee.
import type { MgClass, MgFaith, MgTrack } from '../../content/mughal.js';

export type MgPrince = 'dara' | 'shuja' | 'aurangzeb' | 'murad';
export interface MgState {
  cls: MgClass;
  faith: MgFaith;
  history: 'historical' | 'alternate';
  /** Agra, Delhi, the village, Surat — or a prison: Gwalior fort or the Andaman Islands */
  place: string;
  /** where to go home to after prison */
  home?: string;
  /** bighas of land (peasants) */
  land: number;
  /** Persian letters and accounts, from a madrasa or a tutor */
  learned?: boolean;
  studyUntil?: number;
  trade?: { id: string; skill: number; since: number };
  oldTrade?: { id: string; skill: number; since: number };
  career?: { track: MgTrack; rank: number; since: number; until?: number };
  /** years left in prison */
  prison?: number;
  /** the prince you backed in the war of succession (1657) */
  prince?: MgPrince;
  /** with the rebels of 1857 */
  rebel?: boolean;
  standing: number;
  campaigns: number;
  caravans: number;
  shifts: number;
  hard?: number;
  seen: string[];
  altWar?: Record<number, string>;
  news: string[];
}
