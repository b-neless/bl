// Chicago state (from 1920). Plain JSON, like the rest of the save. Money is counted in cents.
import type { ChiClass, ChiOrigin } from '../../content/chicago.js';

export type ChiTrack = 'police' | 'machine' | 'outfit' | 'army';
export interface ChiState {
  cls: ChiClass;
  origin: ChiOrigin;
  history: 'historical' | 'alternate';
  hood: string;
  house?: 'bungalow' | 'mansion';
  /** years of mortgage payments left */
  mortgage?: number;
  /** what your stocks are worth, in cents */
  stocks: number;
  degree?: boolean;
  /** at college until this year */
  studyUntil?: number;
  trade?: { id: string; skill: number; since: number };
  /** laid off: the trade is kept but there is no work */
  idle?: boolean;
  /** the trade you had before you went into the army */
  oldTrade?: { id: string; skill: number; since: number };
  career?: { track: ChiTrack; rank: number; since: number };
  standing: number;
  /** how much the police and the federal agents know about you */
  heat: number;
  /** years left to serve */
  prison?: number;
  runs: number;
  gigs: number;
  campaigns: number;
  votes: number;
  hard?: number;
  seen: string[];
  altWar?: Record<number, string>;
  news: string[];
}
