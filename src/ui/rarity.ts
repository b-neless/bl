// Achievement rarity, from the share of simulated lives that earn each one.
import { ACH_RARITY } from '../content/rarity.js';
import { RARITY_COL, type Rarity } from './art.js';
import { I } from './icons.js';

export function rarityPct(id: string): number { return ACH_RARITY[id] ?? 0; }
export function rarityOf(id: string): Rarity {
  const p = rarityPct(id);
  return p >= 25 ? 'common' : p >= 6 ? 'rare' : p >= 1 ? 'epic' : 'legendary';
}
export const RARITY_NAME: Record<Rarity, string> = { common: 'Common', rare: 'Rare', epic: 'Epic', legendary: 'Legendary' };
export function rarityHex(r: Rarity): string { return RARITY_COL[r][0]; }

export const ACH_ICON: Record<string, string> = {
  Milestones: I.cake, Legacy: I.tree, Education: I.cap, Character: I.flame, Career: I.work, Fame: I.star, Money: I.coin,
  Business: I.store, Royalty: I.crown, Supernatural: I.fang, Relationships: I.heart, Crime: I.gavel, Minigames: I.dice, Medieval: I.crown, Roman: I.building, Viking: I.plane, Greek: I.ballot, Byzantine: I.crown, Abbasid: I.book, Mali: I.coin, Vijayanagara: I.building, Song: I.book, Edo: I.fire, Aztec: I.sun, Inca: I.moon, Victorian: I.crown, Frontier: I.sun, Chicago: I.music, Meiji: I.flag, Ottoman: I.moon, Qing: I.book, Russia: I.star, Mughal: I.crown, Florence: I.palette, Joseon: I.book, Persia: I.gem, Tudor: I.mask, Egypt: I.sun, Boston: I.flag, Paris: I.fire, Rio: I.music, Mongol: I.shield, Amsterdam: I.coin, Babylon: I.book, Maya: I.leaf, Bombay: I.flag, Heian: I.moon,
};
