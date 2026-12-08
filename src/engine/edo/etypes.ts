// Edo Japan state (from 1700). Plain JSON, like the rest of the save.
// Money is counted in copper mon, about four thousand to the gold ryō.
import type { EdoClass, EdoFaith } from '../../content/edo.js';

export interface EdoState {
  cls: EdoClass;
  faith: EdoFaith;
  history: 'historical' | 'alternate';
  ward: string;
  /** rice fields */
  land: number;
  /** a samurai family’s hereditary stipend, in koku of rice a year */
  stipend: number;
  trade?: { id: string; skill: number; since: number; shop?: boolean };
  career?: { track: 'service' | 'house' | 'stage'; rank: number; since: number };
  standing: number;
  /** a member of the ward’s fire brigade */
  brigade?: boolean;
  /** a fire broke out somewhere in the city this year */
  fire?: string;
  fires: number;
  performances: number;
  poetry: number;
  prints: number;
  /** a year of mass pilgrimage to Ise, when the road feeds the pilgrims */
  okage?: number;
  famine?: number;
  seen: string[];
  news: string[];
}
