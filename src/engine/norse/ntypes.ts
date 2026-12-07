// Viking Life state (Scandinavia from AD 860). Plain JSON, like the rest of the save.
// Money is grams of hack-silver (a mark is about 200 g).

export type NorseClass = 'bondi' | 'landless' | 'smith' | 'jarl';
export type NorseFaith = 'old' | 'primsigned' | 'christian';

export interface NorseFeud {
  /** the other family, by its head’s person id */
  with: string;
  family: string;
  since: number;
  /** how bitter it is, 1-5 */
  heat: number;
  /** their dead and yours */
  theirDead: number;
  ourDead: number;
}

export interface NorseState {
  cls: NorseClass;
  history: 'historical' | 'alternate';
  /** where the family farm is (a region of Norway, or Iceland/Greenland after settling) */
  region: string;
  /** the farm: 0 none, otherwise its size in cows’ worth of land */
  farm: number;
  /** the farm is leased, not owned */
  leased?: boolean;
  cattle: number;
  sheep: number;
  /** food in store, in months for the household */
  stores: number;
  /** honour — what people say of you (0-100) */
  honour: number;
  faith: NorseFaith;
  /** your own ship, if any */
  ship?: { name: string; oars: number; built: number };
  /** men who follow you (your crew, your hird) */
  followers: number;
  /** the craft you know (smith, boatwright, weaver…) */
  craft?: { id: string; skill: number };
  feuds: NorseFeud[];
  /** outlawed at the Thing until this year */
  outlaw?: number;
  /** in the emperor’s Varangian Guard in Miklagard */
  varangian?: { since: number; years: number; gold: number };
  /** summers spent raiding / trading */
  raids: number;
  voyages: number;
  /** skaldic verses made and the rings they earned */
  poems: number;
  seen: string[];
  /** Alternate History: raids rolled for each year */
  altRaid?: Record<number, string>;
  /** famine years still to run */
  famine?: number;
  news: string[];
}
