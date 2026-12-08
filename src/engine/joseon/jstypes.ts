// Joseon state (from 1592). Plain JSON, like the rest of the save. Money is counted in pun (1/100 nyang).
import type { JsClass, JsFaith, JsFaction, JsSide, JsTrack } from '../../content/joseon.js';

export interface JsState {
  cls: JsClass;
  /** born a slave (for the achievement, once free) */
  bornNobi?: boolean;
  faith: JsFaith;
  history: 'historical' | 'alternate';
  /** Hanseong, the village, a mountain temple, Uiju — or exile on a far island */
  place: string;
  home?: string;
  /** the Four Books and the Five Classics, from a seowon */
  learned?: boolean;
  studyUntil?: number;
  /** a bought certificate of office: yangban in all but birth */
  bought?: boolean;
  trade?: { id: string; skill: number; since: number };
  oldTrade?: { id: string; skill: number; since: number };
  career?: { track: JsTrack; rank: number; since: number; until?: number };
  /** fighting outside the King’s army: a righteous army or the Donghak */
  irregular?: Exclude<JsSide, 'joseon'>;
  faction?: JsFaction;
  exile?: number;
  standing: number;
  campaigns: number;
  markets: number;
  hard?: number;
  seen: string[];
  altWar?: Record<number, string>;
  news: string[];
}
