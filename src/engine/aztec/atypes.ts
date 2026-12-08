// Tenochtitlan state (from 1500). Plain JSON, like the rest of the save.
// Money is counted in cacao beans, about a hundred to the quachtli cloak.
import type { AzClass } from '../../content/aztec.js';

export interface AzState {
  cls: AzClass;
  history: 'historical' | 'alternate';
  /** the calpulli (ward) — after the conquest, the barrio */
  calpulli: string;
  /** chinampa plots */
  land: number;
  trade?: { id: string; skill: number; since: number; shop?: boolean };
  career?: { track: 'warrior' | 'priest' | 'pochteca'; rank: number; since: number };
  standing: number;
  captives: number;
  campaigns: number;
  /** ball games won */
  games: number;
  songs: number;
  /** years at the Colegio de Santa Cruz in Tlatelolco */
  colegio: number;
  baptised?: boolean;
  famine?: number;
  seen: string[];
  altWar?: Record<number, string>;
  news: string[];
}
