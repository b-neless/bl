// Song China state (from AD 1100). Plain JSON, like the rest of the save.
// Money is counted in bronze cash (wen), a thousand to the string.
import type { SongClass, SongFaith } from '../../content/song.js';

export interface SongState {
  cls: SongClass;
  faith: SongFaith;
  history: 'historical' | 'alternate';
  quarter: string;
  /** rice land, in plots of ten mu */
  land: number;
  trade?: { id: string; skill: number; since: number; shop?: boolean };
  career?: { track: 'army' | 'civil' | 'cloister'; rank: number; since: number; protected?: boolean };
  standing: number;
  /** years of study of the classics */
  study: number;
  /** 0 nothing, 1 passed the prefectural examination, 2 jinshi */
  exam: number;
  /** failed attempts at the metropolitan examination */
  fails: number;
  poetry: number;
  campaigns: number;
  cuju: number;
  /** the family fled south when Kaifeng fell in 1127 */
  fled?: boolean;
  famine?: number;
  seen: string[];
  altWar?: Record<number, string>;
  news: string[];
}
