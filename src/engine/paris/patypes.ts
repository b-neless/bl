// Revolutionary Paris state (from 1780). Plain JSON, like the rest of the save. Money is counted in sous.
import type { PaClass, PaFaith, PaTrack } from '../../content/paris.js';

export interface PaState {
  cls: PaClass;
  faith: PaFaith;
  history: 'historical' | 'alternate';
  /** Paris, a village of the Île-de-France — or exile at Koblenz */
  place: string;
  /** the collège and perhaps the faculty: Latin, rhetoric, philosophy */
  learned?: boolean;
  studyUntil?: number;
  /** a master of a guild (before 1791) */
  master?: boolean;
  trade?: { id: string; skill: number; since: number };
  oldTrade?: { id: string; skill: number; since: number };
  career?: { track: PaTrack; rank: number; since: number; until?: number };
  /** a member of the Jacobin club */
  jacobin?: boolean;
  /** years left in prison (a suspect in the Terror, a rebel after a rising) */
  prison?: number;
  /** emigrated, and on the lists */
  emigre?: boolean;
  /** drawn for the army, and replaced or served */
  drawn?: boolean;
  standing: number;
  campaigns: number;
  services: number;
  risings: number;
  hard?: number;
  seen: string[];
  altWar?: Record<number, string>;
  news: string[];
}
