// Heian-kyō state (from AD 990). Plain JSON, like the rest of the save. Money is counted in shō of rice.
import type { HnClass, HnFaith, HnTrack } from '../../content/heian.js';

export interface HnState {
  cls: HnClass;
  faith: HnFaith;
  history: 'historical' | 'alternate';
  /** the Left Capital, the Right Capital, an estate near the capital, or a province in the east */
  place: string;
  /** reads and writes — kana, and Chinese characters for the men of the court */
  letters?: boolean;
  studyUntil?: number;
  trade?: { id: string; skill: number; since: number };
  oldTrade?: { id: string; skill: number; since: number };
  career?: { track: HnTrack; rank: number; since: number };
  standing: number;
  /** governor of a province until this year */
  governorUntil?: number;
  /** has taken the tonsure and left the world */
  tonsure?: boolean;
  /** the direction the yin-yang masters have closed this year */
  taboo?: string;
  poems: number;
  kemari: number;
  battles: number;
  hard?: number;
  seen: string[];
  altWar?: Record<number, string>;
  news: string[];
}
