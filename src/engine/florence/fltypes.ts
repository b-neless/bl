// Florence state (from 1490). Plain JSON, like the rest of the save. Money is counted in hundredths of a lira.
import type { FlClass, FlFaith, FlFaction, FlTrack } from '../../content/florence.js';

export interface FlState {
  cls: FlClass;
  faith: FlFaith;
  history: 'historical' | 'alternate';
  /** Florence, the farm in the Mugello, Livorno — or in exile */
  place: string;
  /** where to go home to after exile */
  home?: string;
  /** Latin and rhetoric, from a humanist master */
  learned?: boolean;
  studyUntil?: number;
  trade?: { id: string; skill: number; since: number };
  oldTrade?: { id: string; skill: number; since: number };
  career?: { track: FlTrack; rank: number; since: number; until?: number };
  /** the party you belong to, until the duchy ends the parties (1537) */
  faction?: FlFaction;
  /** years left in exile */
  exile?: number;
  standing: number;
  campaigns: number;
  deals: number;
  shifts: number;
  votes: number;
  hard?: number;
  seen: string[];
  altWar?: Record<number, string>;
  news: string[];
}
