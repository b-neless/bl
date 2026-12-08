// Victorian London state (from 1840). Plain JSON, like the rest of the save.
// Money is counted in farthings: four to the penny, 960 to the pound.
import type { VicClass, VicFaith, VIC_TRACKS } from '../../content/victorian.js';

export type VicTrack = keyof typeof VIC_TRACKS;
export interface VicState {
  cls: VicClass;
  faith: VicFaith;
  history: 'historical' | 'alternate';
  district: string;
  /** rents from land in the country, per year (gentry) */
  estate: number;
  trade?: { id: string; skill: number; since: number };
  career?: { track: VicTrack; rank: number; since: number };
  standing: number;
  campaigns: number;
  beats: number;
  votes: number;
  arrests: number;
  schooling: number;
  hard?: number;
  seen: string[];
  altWar?: Record<number, string>;
  news: string[];
}
