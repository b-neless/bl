// Imperial Rio de Janeiro state (from 1850). Plain JSON, like the rest of the save. Money is counted in réis.
import type { RjClass, RjFaith, RjTrack } from '../../content/rio.js';

export interface RjState {
  cls: RjClass;
  faith: RjFaith;
  history: 'historical' | 'alternate';
  /** the city, a coffee fazenda, Petrópolis — or a quilombo in the hills */
  place: string;
  /** held in slavery (until freed, or until 1888) */
  enslaved?: boolean;
  /** a member of a Black lay brotherhood, with a fund for buying freedom */
  brotherhood?: boolean;
  /** reads and writes, from a primary school */
  literate?: boolean;
  /** a degree from the faculty of law or medicine */
  learned?: boolean;
  studyUntil?: number;
  /** studying at a faculty, not a primary school */
  faculty?: boolean;
  trade?: { id: string; skill: number; since: number };
  oldTrade?: { id: string; skill: number; since: number };
  career?: { track: RjTrack; rank: number; since: number; until?: number };
  /** years left on the prison island */
  prison?: number;
  standing: number;
  campaigns: number;
  rodas: number;
  shifts: number;
  hard?: number;
  seen: string[];
  altWar?: Record<number, string>;
  news: string[];
}
