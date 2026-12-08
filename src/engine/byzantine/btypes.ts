// Constantinople state (from AD 527). Plain JSON, like the rest of the save.
// Money is counted in folles (180 to the gold solidus).
import type { ByzClass, Faction } from '../../content/byzantine.js';

export interface ByzState {
  cls: ByzClass;
  history: 'historical' | 'alternate';
  /** the quarter of the city you live in */
  quarter: string;
  faction?: Faction;
  /** estates in Thrace and Bithynia, each worked by tenants */
  estates: number;
  trade?: { id: string; skill: number; since: number; shop?: boolean };
  /** one career at a time: the imperial service, the army or the Church */
  career?: { track: 'civil' | 'army' | 'church'; rank: number; since: number };
  monk?: boolean;
  /** what people think of you (0-100) */
  standing: number;
  /** a charioteer’s record */
  races: number;
  wins: number;
  campaigns: number;
  /** schooling and study (years) */
  study: number;
  /** money out on a trading voyage this year */
  venture?: number;
  /** banished from the city until this year */
  exile?: { until: number; where: string; why: string };
  pilgrim?: boolean;
  plague?: number;
  seen: string[];
  /** Alternate History: wars rolled for each year */
  altWar?: Record<number, string>;
  news: string[];
}
