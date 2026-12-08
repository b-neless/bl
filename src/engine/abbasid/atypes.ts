// Abbasid Baghdad state (from AD 786). Plain JSON, like the rest of the save.
// Money is counted in danaqs (6 to the silver dirham).
import type { AbbClass, Faith } from '../../content/abbasid.js';

export interface AbbState {
  cls: AbbClass;
  faith: Faith;
  history: 'historical' | 'alternate';
  quarter: string;
  /** farms on the Sawad, the irrigated land around Baghdad */
  farms: number;
  trade?: { id: string; skill: number; since: number; shop?: boolean };
  /** one career at a time: the diwans, the army or the law */
  career?: { track: 'diwan' | 'army' | 'law'; rank: number; since: number };
  standing: number;
  /** skill as a poet (0-100) and gifts won at the majlis */
  poetry: number;
  majlis: number;
  /** years of study: Qur’an school, grammar, hadith, philosophy */
  study: number;
  translations: number;
  campaigns: number;
  hajj?: boolean;
  /** how you answered the Mihna, if you were asked */
  mihna?: 'created' | 'refused';
  prison?: { until: number; why: string };
  venture?: number;
  seen: string[];
  altWar?: Record<number, string>;
  news: string[];
}
