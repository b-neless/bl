// Safavid Isfahan state (from 1598). Plain JSON, like the rest of the save. Money is counted in hundredths of a tuman.
import type { PrClass, PrFaith, PrTrack } from '../../content/persia.js';

export interface PrState {
  cls: PrClass;
  faith: PrFaith;
  history: 'historical' | 'alternate';
  /** Isfahan, New Julfa, the village, Bandar Abbas or Tehran */
  place: string;
  /** Persian and Arabic letters, from a madrasa */
  learned?: boolean;
  studyUntil?: number;
  trade?: { id: string; skill: number; since: number };
  oldTrade?: { id: string; skill: number; since: number };
  career?: { track: PrTrack; rank: number; since: number; until?: number };
  /** fighting for the constitution (1908–09) */
  mojahed?: boolean;
  /** points earned in the zurkhaneh; a pahlavan at 10, a champion at 25 */
  zur: number;
  /** forced to profess Islam (the Jews of 1656–61) */
  forced?: boolean;
  standing: number;
  campaigns: number;
  caravans: number;
  hard?: number;
  seen: string[];
  altWar?: Record<number, string>;
  news: string[];
}
