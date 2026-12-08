// St Petersburg state (from 1861). Plain JSON, like the rest of the save. Money is counted in kopecks (1/100 ruble).
import type { RuClass, RuFaith, RuTrack } from '../../content/russia.js';

export interface RuState {
  cls: RuClass;
  faith: RuFaith;
  history: 'historical' | 'alternate';
  /** St Petersburg, the village, Vilna (in the Pale), Siberia (in exile) or New York */
  place: string;
  /** desyatinas of commune allotment (peasants) */
  land: number;
  /** years of redemption payments left (peasants, from 1861) */
  redemption?: number;
  degree?: boolean;
  studyUntil?: number;
  studyFor?: 'university' | 'junker' | 'bestuzhev';
  trade?: { id: string; skill: number; since: number };
  oldTrade?: { id: string; skill: number; since: number };
  career?: { track: RuTrack; rank: number; since: number; until?: number };
  /** an underground revolutionary */
  revolutionary?: boolean;
  /** how much the Okhrana (or later the NKVD) knows */
  heat: number;
  /** years left in Siberian exile or the camps */
  exile?: number;
  /** a "former person" under Soviet rule: noble, priest, merchant or kulak */
  former?: boolean;
  standing: number;
  campaigns: number;
  leaflets: number;
  shifts: number;
  votes: number;
  hard?: number;
  seen: string[];
  altWar?: Record<number, string>;
  news: string[];
}
