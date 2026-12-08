// Ottoman Istanbul state (from 1850). Plain JSON, like the rest of the save. Money is counted in kuruş (1/100 lira).
import type { OtClass, OtMillet, OtTrack } from '../../content/ottoman.js';

export interface OtState {
  cls: OtClass;
  millet: OtMillet;
  history: 'historical' | 'alternate';
  hood: string;
  /** Istanbul, or New York after emigrating */
  place: string;
  house?: 'wood' | 'stone';
  degree?: boolean;
  studyUntil?: number;
  studyFor?: 'medicine' | 'harbiye';
  trade?: { id: string; skill: number; since: number };
  oldTrade?: { id: string; skill: number; since: number };
  career?: { track: OtTrack; rank: number; since: number; until?: number };
  nationalist?: boolean;
  standing: number;
  campaigns: number;
  fires: number;
  votes: number;
  hard?: number;
  seen: string[];
  altWar?: Record<number, string>;
  news: string[];
}
