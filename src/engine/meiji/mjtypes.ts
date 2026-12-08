// Meiji Japan state (from 1868). Plain JSON, like the rest of the save. Money is counted in sen (1/100 yen).
import type { MjClass, MjHome, MjFaith, MjTrack } from '../../content/meiji.js';

export interface MjState {
  cls: MjClass;
  home: MjHome;
  faith: MjFaith;
  history: 'historical' | 'alternate';
  /** where you live now: the home town, Tokyo, Osaka, Hokkaidō, Hawaii or California */
  place: string;
  /** chō of rice land (about a hectare each) */
  land: number;
  /** a samurai or daimyo stipend in yen a year, until 1876 */
  stipend?: number;
  /** the government bonds the stipend became, in sen */
  bonds: number;
  topknot: boolean;
  degree?: boolean;
  studyUntil?: number;
  studyFor?: 'university' | 'academy';
  trade?: { id: string; skill: number; since: number };
  oldTrade?: { id: string; skill: number; since: number };
  career?: { track: MjTrack; rank: number; since: number; until?: number };
  /** a three-year plantation contract in Hawaii, to this year */
  contract?: number;
  standing: number;
  campaigns: number;
  votes: number;
  hard?: number;
  exile?: boolean;
  seen: string[];
  altWar?: Record<number, string>;
  news: string[];
}
