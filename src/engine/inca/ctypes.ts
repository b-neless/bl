// Cusco state (from 1500). Plain JSON, like the rest of the save.
// Wealth is counted in measures of maize, twenty to the bolt of cloth.
import type { IncaClass } from '../../content/inca.js';

export interface IncaState {
  cls: IncaClass;
  history: 'historical' | 'alternate';
  ayllu: string;
  /** terrace fields */
  land: number;
  trade?: { id: string; skill: number; since: number };
  career?: { track: 'army' | 'quipu' | 'aclla'; rank: number; since: number };
  standing: number;
  campaigns: number;
  /** relays run as a chasqui on the royal road */
  runs: number;
  baptised?: boolean;
  famine?: number;
  seen: string[];
  altWar?: Record<number, string>;
  news: string[];
}
