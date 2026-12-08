// Old Babylon state (from 1792 BC). Plain JSON, like the rest of the save. Money is counted in grains of silver.
import type { BbClass, BbFaith, BbTrack } from '../../content/babylon.js';

export interface BbState {
  cls: BbClass;
  faith: BbFaith;
  history: 'historical' | 'alternate';
  /** Babylon, Sippar, Larsa or a village on the Euphrates */
  place: string;
  /** still a slave (wardum); a freed slave keeps the family but loses the mark */
  slave: boolean;
  /** reads and writes cuneiform */
  literate?: boolean;
  /** years at the tablet house, and the tablets that earned the master’s praise */
  edubba: number;
  tablets: number;
  trade?: { id: string; skill: number; since: number };
  oldTrade?: { id: string; skill: number; since: number };
  career?: { track: BbTrack; rank: number; since: number };
  standing: number;
  /** in a creditor’s house for debt until this year (three years at most, by the law) */
  bondUntil?: number;
  /** the year a creditor agreed to wait */
  grace?: number;
  caravans: number;
  battles: number;
  hard?: number;
  seen: string[];
  altWar?: Record<number, string>;
  news: string[];
}
