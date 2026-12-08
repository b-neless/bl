// New Kingdom Egypt state (from 1350 BC). Plain JSON, like the rest of the save. Money is counted in tenths of a deben.
import type { EgClass, EgFaith, EgTrack } from '../../content/egypt.js';

export interface EgState {
  cls: EgClass;
  faith: EgFaith;
  history: 'historical' | 'alternate';
  /** Thebes, the tomb-builders’ village, a farming village — or Akhetaten, Memphis or Pi-Ramesses */
  place: string;
  /** reading and writing, from the scribes’ school */
  learned?: boolean;
  studyUntil?: number;
  trade?: { id: string; skill: number; since: number };
  oldTrade?: { id: string; skill: number; since: number };
  career?: { track: EgTrack; rank: number; since: number; until?: number };
  /** ready for eternity: a tomb, a coffin and a Book of the Dead */
  tomb?: boolean;
  coffin?: boolean;
  book?: boolean;
  /** years left in the stone quarries, as a punishment */
  quarry?: number;
  /** last year’s flood: 'low' (hunger), 'good' or 'high' (destruction) */
  nile?: 'low' | 'good' | 'high';
  standing: number;
  campaigns: number;
  seasons: number;
  voyages: number;
  hard?: number;
  seen: string[];
  altWar?: Record<number, string>;
  news: string[];
}
