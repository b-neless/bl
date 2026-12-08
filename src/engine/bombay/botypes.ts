// Bombay state (from 1896). Plain JSON, like the rest of the save. Money is counted in pice (64 to the rupee).
import type { BoClass, BoFaith, BoTrack } from '../../content/bombay.js';

export interface BoState {
  cls: BoClass;
  faith: BoFaith;
  history: 'historical' | 'alternate';
  /** Girangaon, the Fort, Kalbadevi or a village in the Konkan */
  place: string;
  /** reads and writes (in Marathi, Gujarati or Urdu) */
  literate?: boolean;
  /** English-educated: matriculation, the key to clerks’ and professional jobs */
  english?: boolean;
  /** studying for matriculation: English when the studies end */
  englishNext?: boolean;
  studyUntil?: number;
  trade?: { id: string; skill: number; since: number };
  oldTrade?: { id: string; skill: number; since: number };
  career?: { track: BoTrack; rank: number; since: number };
  standing: number;
  /** in jail for the movement until this year */
  jailUntil?: number;
  /** on strike this year */
  strike?: boolean;
  films: number;
  shifts: number;
  campaigns: number;
  hard?: number;
  seen: string[];
  altWar?: Record<number, string>;
  news: string[];
}
