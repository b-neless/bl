// Golden Age Amsterdam state (from 1620). Plain JSON, like the rest of the save. Money is counted in stuivers.
import type { AmClass, AmFaith, AmTrack } from '../../content/amsterdam.js';

export interface AmState {
  cls: AmClass;
  faith: AmFaith;
  history: 'historical' | 'alternate';
  /** the Jordaan, the Herengracht, the Vlooienburg or Waterland */
  place: string;
  /** reads and writes */
  literate?: boolean;
  studyUntil?: number;
  trade?: { id: string; skill: number; since: number };
  oldTrade?: { id: string; skill: number; since: number };
  career?: { track: AmTrack; rank: number; since: number };
  standing: number;
  /** parts of East India Company shares, five hundred guilders at par each */
  shares: number;
  /** tulip bulbs bought on paper, and what they cost */
  bulbs: number;
  bulbCost: number;
  /** a member of the civic guard */
  schutter?: boolean;
  /** a master of the Guild of St Luke */
  master?: boolean;
  /** a woman signed on as a man */
  disguised?: boolean;
  voyages: number;
  paintings: number;
  battles: number;
  hard?: number;
  seen: string[];
  altWar?: Record<number, string>;
  news: string[];
}
