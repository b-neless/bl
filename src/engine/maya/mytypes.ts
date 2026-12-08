// Classic Maya state (Tikal, from AD 682). Plain JSON, like the rest of the save. Money is counted in cacao beans.
import type { MyClass, MyFaith, MyTrack } from '../../content/maya.js';

export interface MyState {
  cls: MyClass;
  faith: MyFaith;
  history: 'historical' | 'alternate';
  /** Tikal, Uaxactun or a hamlet among the milpas */
  place: string;
  /** reads and writes the glyphs */
  literate?: boolean;
  studyUntil?: number;
  trade?: { id: string; skill: number; since: number };
  oldTrade?: { id: string; skill: number; since: number };
  career?: { track: MyTrack; rank: number; since: number };
  standing: number;
  /** captives taken in war — a warrior's title counted them */
  captives: number;
  /** good harvests brought in, books and cups painted, battles fought */
  harvests: number;
  paintings: number;
  battles: number;
  /** the rains failed this year */
  drought?: boolean;
  hard?: number;
  seen: string[];
  /** the small wars: a raid for captives, by year */
  raids?: Record<number, string>;
  news: string[];
}
