// Qing Canton state (from 1840). Plain JSON, like the rest of the save. Money is counted in fen (1/100 tael).
import type { QgClass, QgPeople, QgTrack } from '../../content/qing.js';

export type QgDegree = 'none' | 'jiansheng' | 'xiucai' | 'juren' | 'jinshi';
export interface QgState {
  cls: QgClass;
  people: QgPeople;
  history: 'historical' | 'alternate';
  hood: string;
  /** Canton, or abroad: Gold Mountain, the Nanyang; or the Heavenly Capital */
  place: string;
  /** mu of rice land (a fifteenth of a hectare each) */
  land: number;
  /** a bannerman’s stipend in taels a year, until 1912 */
  stipend?: number;
  degree: QgDegree;
  /** a modern degree (medicine, Whampoa) */
  diploma?: boolean;
  studyUntil?: number;
  studyFor?: 'medicine' | 'whampoa';
  trade?: { id: string; skill: number; since: number };
  oldTrade?: { id: string; skill: number; since: number };
  career?: { track: QgTrack; rank: number; since: number };
  /** men wear the queue until 1911 */
  queue: boolean;
  bound?: boolean;
  vow?: boolean;
  taiping?: boolean;
  revolutionary?: boolean;
  opium: number;
  standing: number;
  campaigns: number;
  exams: number;
  hard?: number;
  seen: string[];
  altWar?: Record<number, string>;
  news: string[];
}
