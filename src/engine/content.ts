// Content settings: what a life is allowed to contain. Every switch gates real
// content in the engine — not just a label — and the presets bundle them for a
// family, a teenager or an adult. Defaults (undefined) keep everything on, as
// in earlier versions.
import type { GameState, GameOptions } from './types.js';
import { SHIFT_CARDS, type ShiftCard } from '../content/shifts.js';

export interface ContentPrefs { gambling: boolean; crime: boolean; substances: boolean; violence: 'full' | 'mild'; affairs: boolean; hard: boolean; supernatural: boolean }
export type Rating = 'family' | 'teen' | 'mature';

export const RATINGS: Record<Rating, { name: string; desc: string; prefs: ContentPrefs }> = {
  family: { name: 'Family', desc: 'No gambling, crime, alcohol or drugs, affairs or graphic scenes.', prefs: { gambling: false, crime: false, substances: false, violence: 'mild', affairs: false, hard: false, supernatural: false } },
  teen: { name: 'Teen', desc: 'Petty crime and hard life events, but no gambling, alcohol or drugs, and no graphic scenes.', prefs: { gambling: false, crime: true, substances: false, violence: 'mild', affairs: true, hard: true, supernatural: true } },
  mature: { name: 'Mature', desc: 'Everything the game has.', prefs: { gambling: true, crime: true, substances: true, violence: 'full', affairs: true, hard: true, supernatural: false } },
};
export const CONTENT_LABELS: Record<keyof ContentPrefs, [string, string]> = {
  gambling: ['Gambling', 'Lottery, casinos, betting and chariot races.'],
  crime: ['Crime', 'Committing crimes, investigations, poaching. Illegal drugs also need this.'],
  substances: ['Alcohol, smoking & drugs', 'Drinking, smoking, vaping and drugs, addiction to them, hangovers and drink-and-drug scandals.'],
  violence: ['Graphic violence', 'The bloodiest scenes in wars, the arena, raids and police work. Off: those scenes are left out.'],
  affairs: ['Affairs & infidelity', 'A partner’s affair, and flirting with someone else while you’re in a relationship.'],
  hard: ['Hard life events', 'Bullying at school and drug overdoses.'],
  supernatural: ['Supernatural', 'Vampires and other uncanny things.'],
};

export function prefsOf(o: GameOptions): ContentPrefs {
  return { gambling: o.gambling, crime: o.crime, substances: o.substances !== false, violence: o.violence ?? 'full', affairs: o.affairs !== false, hard: o.hard !== false, supernatural: !!o.supernatural };
}
export function applyPrefs(o: GameOptions, c: Partial<ContentPrefs>): void {
  if (c.gambling !== undefined) o.gambling = c.gambling;
  if (c.crime !== undefined) o.crime = c.crime;
  if (c.substances !== undefined) o.substances = c.substances;
  if (c.violence !== undefined) o.violence = c.violence;
  if (c.affairs !== undefined) o.affairs = c.affairs;
  if (c.hard !== undefined) o.hard = c.hard;
  if (c.supernatural !== undefined) o.supernatural = c.supernatural;
}
export function ratingOf(c: ContentPrefs): Rating | 'custom' {
  for (const [k, r] of Object.entries(RATINGS) as [Rating, (typeof RATINGS)[Rating]][]) {
    // the supernatural switch is a game mode, not a maturity level
    if ((Object.keys(r.prefs) as (keyof ContentPrefs)[]).every((x) => x === 'supernatural' || r.prefs[x] === c[x])) return k;
  }
  return 'custom';
}

// ------------------------------------------------------------ gates
export const SUBSTANCE_HABITS = new Set(['alcohol', 'nicotine', 'cannabis', 'stimulants']);
export const substancesOn = (s: GameState) => s.opts.substances !== false;
export const affairsOn = (s: GameState) => s.opts.affairs !== false;
export const hardOn = (s: GameState) => s.opts.hard !== false;
export const graphicOn = (s: GameState) => s.opts.violence !== 'mild';
export const OFF = {
  substances: 'Alcohol, smoking and drugs are turned off in content settings.',
  affairs: 'Affairs are turned off in content settings.',
};

// ------------------------------------------------------------ graphic scenes
const VIOLENT_DECKS = /^(war_|leg_|arena_|vik_|combat|police|military|guard)/;
const GRAPHIC = /\b(blood(y|ied)?|bleed\w*|filth|guts|entrails|intestines|corpses?|severed|throats?|skulls?|brains|maggots|rott(ing|ed)|disembowel\w*|impal\w*|burn(ed|t) alive|hacked|butcher\w*|gore|slaughter\w*|beheaded|stabb\w*|run through|spear through|torture\w*|crucif\w*|mutilat\w*)\b/i;
const cardText = (c: ShiftCard) => [c.title, c.text, ...c.choices.flatMap((ch) => [ch.label, ch.ok[0], ch.fail?.[0] ?? ''])].join(' ');
/** Cards whose scenes are graphic violence (found from their own words, in violent decks). */
export const GRAPHIC_CARDS = new Set(SHIFT_CARDS.filter((c) => VIOLENT_DECKS.test(c.deck) && GRAPHIC.test(cardText(c))).map((c) => c.id));
/** The cards of a deck this life may see. A deck is never emptied by the filter. */
export function deckCards(s: GameState, deck: string): ShiftCard[] {
  const all = SHIFT_CARDS.filter((c) => c.deck === deck);
  if (graphicOn(s)) return all;
  const mild = all.filter((c) => !GRAPHIC_CARDS.has(c.id));
  return mild.length ? mild : all;
}
