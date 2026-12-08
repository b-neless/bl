// Vijayanagara state (from 1509). Plain JSON, like the rest of the save.
// Money is counted in fanams (10 to the gold varaha, the Portuguese "pagoda").
import type { VijClass, VijFaith } from '../../content/vijayanagara.js';

export interface VijState {
  cls: VijClass;
  faith: VijFaith;
  history: 'historical' | 'alternate';
  quarter: string;
  /** irrigated land, in plots */
  land: number;
  trade?: { id: string; skill: number; since: number; shop?: boolean };
  career?: { track: 'army' | 'court' | 'temple'; rank: number; since: number };
  horse?: boolean;
  standing: number;
  poetry: number;
  sabha: number;
  study: number;
  campaigns: number;
  /** the city was sacked in 1565; the family lives further south afterwards */
  fled?: boolean;
  famine?: number;
  seen: string[];
  altWar?: Record<number, string>;
  news: string[];
}
