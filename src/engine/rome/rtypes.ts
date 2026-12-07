// Roman Life state (Imperial Rome, from AD 54). Plain JSON, like the rest of the save.
// Money is counted in asses (4 to the sestertius, 16 to the denarius) and shown in sestertii.

export type RomeClass = 'plebs' | 'libertine' | 'equestrian' | 'senatorial';
export type RomeHome = 'garret' | 'flat' | 'domus' | 'barracks' | 'ludus';

export interface RomeLegion {
  legion: string;
  province: string;
  /** 0 miles, 1 immunis, 2 optio, 3 centurion, 4 senior centurion */
  rank: number;
  since: number;
  years: number;
  campaigns: number;
  decorations: string[];
}
export interface RomeLudus {
  school: string;
  /** murmillo, thraex, retiarius, secutor, hoplomachus */
  style: string;
  since: number;
  /** years contracted */
  term: number;
  fights: number;
  wins: number;
  losses: number;
  spared: number;
}

export interface RomeState {
  /** Which Rome this life began in: the Empire (AD 54) or the Republic (133 BC). */
  period?: 'empire' | 'republic';
  cls: RomeClass;
  history: 'historical' | 'alternate';
  home: RomeHome;
  /** your trade, and how good you are at it (0-100) */
  trade?: { id: string; skill: number; since: number; shop?: boolean };
  patron?: string;
  /** standing among your peers (0-100) */
  dignitas: number;
  /** favour with the emperor’s circle (0-100) */
  favour: number;
  /** farmland and rented property, valued in asses; yields about 5% a year */
  estate: number;
  /** owed to moneylenders, in asses (12% a year) */
  debt: number;
  dole: boolean;
  legion?: RomeLegion;
  veteran?: { y: number; legion: string; praemia: number };
  ludus?: RomeLudus;
  /** a freed gladiator’s wooden sword */
  rudis?: number;
  office?: { id: string; y: number };
  offices: { id: string; y: number }[];
  /** chronicle entries already told */
  seen: string[];
  /** Alternate History: wars rolled for each year */
  altWars?: Record<number, string>;
  /** plague years still to run */
  plague?: number;
  /** what happened this year, shown on the Forum screen */
  news: string[];
}
