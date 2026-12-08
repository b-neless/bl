// Mongol Empire state (from 1206). Plain JSON, like the rest of the save. Money is counted in qian of silver.
import type { MnClass, MnFaith, MnTrack } from '../../content/mongol.js';

export interface MnState {
  cls: MnClass;
  faith: MnFaith;
  history: 'historical' | 'alternate';
  /** the steppe, Karakorum, Khanbaliq or Samarkand */
  place: string;
  /** the family herd, counted in sheep (a horse is worth six) */
  herd: number;
  /** reads and writes (the Uighur script, Persian or Chinese) */
  literate?: boolean;
  studyUntil?: number;
  trade?: { id: string; skill: number; since: number };
  oldTrade?: { id: string; skill: number; since: number };
  career?: { track: MnTrack; rank: number; since: number };
  standing: number;
  campaigns: number;
  rides: number;
  bouts: number;
  hard?: number;
  seen: string[];
  altWar?: Record<number, string>;
  news: string[];
}
