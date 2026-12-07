// Classical Athens state (from 480 BC). Plain JSON, like the rest of the save.
// Money is counted in obols (6 to the drachma).
import type { GreekClass } from '../../content/greek.js';

export interface GreekState {
  cls: GreekClass;
  history: 'historical' | 'alternate';
  /** your deme (citizens) */
  deme: string;
  /** where a metic family came from */
  origin?: string;
  /** farmland in Attica, in fields of about a hectare (citizens only) */
  land: number;
  trade?: { id: string; skill: number; since: number; shop?: boolean };
  /** what people think of you: honour, influence (0-100) */
  standing: number;
  panoply?: boolean;
  horse?: boolean;
  /** skill as a playwright (0-100) and your results at the Dionysia */
  poetry: number;
  plays: { y: number; place: number }[];
  /** philosophy and rhetoric studied (years) */
  study: number;
  council: number[];
  generalships: number[];
  juries: number;
  /** away from Athens until this year (ostracism, flight) */
  exile?: { until: number; where: string; why: string };
  campaigns: number;
  olympics: { y: number; event: string; won: boolean }[];
  liturgies: number;
  mysteries?: boolean;
  /** money out on a sea loan this year */
  seaLoan?: number;
  seen: string[];
  /** Alternate History: wars rolled for each year */
  altWar?: Record<number, string>;
  plague?: number;
  news: string[];
}
