// Revolutionary Paris: a life from 1780, lived a year at a time, through the bread
// riots and the Bastille, the Terror, Napoleon's Empire, the Restoration, the
// barricades of 1830, 1832 and 1848, the cholera, Haussmann's Paris, the siege and
// the Commune. Cook in the new restaurants and fight on the barricades (both played
// as situations); go to war with the Grande Armée (played as situations); rise from
// the ranks to Marshal, from the section to the ministry, from curate to Archbishop
// of Paris, from law student to the Court of Cassation. The rules of the time apply:
// the guilds until 1791; officers noble until 1789; the oath of the clergy; the law
// of suspects; the conscription and the paid replacement; the property franchise.
// The price of bread is the price of life. Deterministic: R(s) only.
import type { GameState, Person, Gender, ActiveShift } from '../types.js';
import type { PaState } from './patypes.js';
import { clamp } from '../rng.js';
import { R, player, person, ageOf, log, fullName, relate, pay, stat, ext, money, use, useCount } from '../core.js';
import { makePerson, takenNames } from '../people.js';
import { emptyState, playerDies, checkAchievements, ERA_HOOKS } from '../sim.js';
import { snapshot } from '../chrono.js';
import { addFact } from '../worldtick.js';
import { survivesAll, applyYearCheats } from '../cheats.js';
import { cheatOn } from '../cheatflags.js';
import { shiftNames, shiftView, shiftChoose, finishShift, SHIFT_HOOKS } from '../shifts.js';
import { rollEraEvents } from '../events.js';
import { deckCards } from '../content.js';
import {
  LV, PA_START, PA_C, PA_C2, FRANC_YEAR, PARIS, VILLAGE, KOBLENZ, PA_CLASS_NAME, PA_FAITH_NAME, rulerOf, bread, guilds, terror, churchesShut, franchise, PA_CHRONICLE, paWarIn, RISINGS,
  PA_TRADES, PA_TRADE_BY_ID, PA_TRACKS, priceLevel, KEEP_ADULT, COLLEGE, MASTERSHIP,
  type PaClass, type PaFaith, type PaWar, type PaRank,
} from '../../content/paris.js';

export function PAS(s: GameState): PaState { if (!s.par) throw new Error('Not a Paris game'); return s.par; }
export const yearLabel = (y: number): string => `${y}`;
const man = (p: Person) => p.gender === 'male';
const hist = (s: GameState) => PAS(s).history === 'historical';
export function careerRank(g: PaState): PaRank | undefined { return g.career ? PA_TRACKS[g.career.track][g.career.rank] : undefined; }
const inParis = (g: PaState) => g.place === PARIS;
const exiled = (g: PaState) => g.place === KOBLENZ;
const elite = (g: PaState) => g.cls === 'noble' || g.cls === 'bourgeois';
/** Which country a Parisian born now belongs to: livres before 1795, francs after. */
export const paCountry = (s: GameState): string => (hist(s) && s.year >= FRANC_YEAR ? PA_C2 : PA_C);
export const parisian = (o: Person): boolean => o.country === PA_C || o.country === PA_C2;

const NAMES = {
  male: ['Jean', 'Pierre', 'Jacques', 'Louis', 'François', 'Antoine', 'Nicolas', 'Michel', 'Étienne', 'Claude', 'Denis', 'Joseph', 'Charles', 'Honoré'],
  female: ['Marie', 'Marguerite', 'Jeanne', 'Catherine', 'Anne', 'Geneviève', 'Madeleine', 'Louise', 'Françoise', 'Élisabeth', 'Victoire', 'Thérèse'],
  revMale: ['Brutus', 'Gracchus', 'Spartacus', 'Floréal', 'Civilis'],
  revFemale: ['Liberté', 'Égalité', 'Victoire', 'Raison', 'Floréale'],
  jewishMale: ['Abraham', 'Isaac', 'Salomon', 'Moïse', 'David', 'Lévy'],
  jewishFemale: ['Sarah', 'Rachel', 'Esther', 'Rébecca', 'Judith'],
};
const SURNAMES: Record<PaClass, readonly string[]> = {
  menu: ['Martin', 'Bernard', 'Durand', 'Petit', 'Lefèvre', 'Moreau', 'Roux', 'Fournier', 'Girard', 'Bonnet'],
  artisan: ['Riesener', 'Jacob', 'Weisweiler', 'Lelarge', 'Saunier', 'Delorme', 'Boulard', 'Sené'],
  bourgeois: ['Duval', 'Lambert', 'Mercier', 'Guérin', 'Rousseau', 'Leroy', 'Gauthier', 'Chevalier'],
  noble: ['de Montmorency', 'de Noailles', 'de Brissac', 'de Clermont', 'de Talmont', 'de Lusignan', 'de Saint-Simon', 'd’Aiguillon'],
  peasant: ['Dubois', 'Lemoine', 'Garnier', 'Fontaine', 'Perrin', 'Morel', 'Masson', 'Blanchard'],
};
const JEWISH_SURNAMES = ['Cerf', 'Lévy', 'Worms', 'Halphen', 'Rodrigues', 'Furtado'];
function birth(s: GameState, o: { birthYear: number; gender?: Gender; parents?: Person[]; place: string; first?: string; last?: string; cls: PaClass; faith: PaFaith }): Person {
  const x = makePerson(s, { birthYear: o.birthYear, country: paCountry(s), city: o.place, wealthClass: 1, ...(o.parents ? { parents: o.parents } : {}), ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  if (!o.first) {
    const taken = takenNames(s, o.parents ?? []);
    const rev = o.birthYear >= 1792 && o.birthYear <= 1799 && o.cls !== 'noble' && R(s).chance(0.25);
    const base = x.gender === 'male' ? (o.faith === 'jewish' ? NAMES.jewishMale : rev ? NAMES.revMale : NAMES.male) : (o.faith === 'jewish' ? NAMES.jewishFemale : rev ? NAMES.revFemale : NAMES.female);
    const pool = base.filter((n) => !taken.has(n));
    x.first = R(s).pick(pool.length ? pool : base);
  }
  x.last = o.last ?? R(s).pick(o.faith === 'jewish' ? JEWISH_SURNAMES : SURNAMES[o.cls]);
  if (!o.parents?.length) { const rng = R(s); x.look.skin = rng.int(0, 1); x.look.hairColor = rng.int(0, 4); x.look.eyes = rng.pick([0, 1, 1, 2, 3]); }
  return x;
}
function distinct(s: GameState, x: Person, me: Person): void {
  if (x.first !== me.first) return;
  x.first = R(s).pick((x.gender === 'male' ? NAMES.male : NAMES.female).filter((n) => n !== me.first));
}

// ------------------------------------------------------------ a new life
export interface PaStart { seed?: number; first?: string; gender?: Gender; cls?: PaClass; faith?: PaFaith; start?: 'born' | 'youth' | 'adult'; history?: 'historical' | 'alternate' }
const START: Record<PaClass, { cash: number; standing: number; trade?: string; womanTrade?: string; father: string; place: string }> = {
  menu: { cash: 10, standing: 5, trade: 'journeyman', womanTrade: 'laundress', father: 'Journeyman cabinetmaker', place: PARIS },
  artisan: { cash: 150, standing: 20, trade: 'cabinetmaker', womanTrade: 'seamstress', father: 'Master cabinetmaker', place: PARIS },
  bourgeois: { cash: 2000, standing: 40, father: 'Avocat at the Parlement', place: PARIS },
  noble: { cash: 20000, standing: 65, father: 'The Marquis', place: PARIS },
  peasant: { cash: 40, standing: 10, trade: 'laboureur', womanTrade: 'vigneron', father: 'Ploughman', place: VILLAGE },
};

export function newPaGame(o: PaStart = {}): GameState {
  const seed = (o.seed ?? Math.floor(Math.random() * 2 ** 31)) >>> 0;
  const s = emptyState(seed, PA_START);
  s.era = 'paris';
  const rng = R(s);
  const cls: PaClass = o.cls ?? 'artisan';
  const faith: PaFaith = o.faith ?? 'catholic';
  s.par = { cls, faith, history: o.history ?? 'historical', place: START[cls].place, standing: START[cls].standing, campaigns: 0, services: 0, risings: 0, seen: [], news: [] };
  const st = START[cls];
  const place = st.place;
  const myAge = o.start === 'born' ? 0 : o.start === 'adult' ? 20 : 16;
  const fam = rng.pick(faith === 'jewish' ? JEWISH_SURNAMES : SURNAMES[cls]);
  const father = birth(s, { birthYear: PA_START - myAge - rng.int(24, 38), gender: 'male', place, last: fam, cls, faith });
  const mother = birth(s, { birthYear: PA_START - myAge - rng.int(18, 27), gender: 'female', place, last: fam, cls, faith });
  relate(s, father, mother, 'spouse', 'spouse', rng.int(40, 75)); father.spouseId = mother.id; mother.spouseId = father.id;
  const me = birth(s, { birthYear: PA_START - myAge, parents: [father, mother], place, last: fam, cls, faith, ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  s.playerId = me.id; me.wasPlayer = true; me.sig = true;
  relate(s, me, father, 'parent', 'child', 70, 80);
  relate(s, me, mother, 'parent', 'child', 80, 85);
  for (let i = 0; i < rng.int(1, 4); i++) {
    const sb = birth(s, { birthYear: Math.max(mother.birthYear + 15, PA_START - rng.int(Math.max(0, myAge - 8), myAge + 8)), parents: [father, mother], place, last: fam, cls, faith });
    if (ageOf(s, sb) < 0) continue;
    relate(s, me, sb, 'sibling', 'sibling', rng.int(45, 80)); sb.sig = true; sb.flags.keep = 1;
  }
  for (const x of [father, mother]) { x.sig = true; x.flags.keep = 1; }
  father.trade = st.father;
  mother.trade = cls === 'peasant' ? 'Vine-grower' : cls === 'menu' ? 'Laundress' : cls === 'noble' ? 'The Marquise' : 'Keeping house';
  const patron = birth(s, { birthYear: PA_START - rng.int(40, 58), gender: 'male', place, cls: cls === 'menu' ? 'artisan' : cls === 'peasant' ? 'noble' : cls, faith });
  patron.trade = cls === 'menu' ? 'The master you work for' : cls === 'peasant' ? 'The seigneur of the village' : cls === 'artisan' ? 'The syndic of the guild' : cls === 'noble' ? 'A duke, your father’s cousin, at court' : 'A président at the Parlement';
  distinct(s, patron, me);
  patron.sig = true; patron.flags.keep = 1; patron.cash = LV(20000);
  relate(s, me, patron, 'boss', 'coworker', 40, 35);
  for (let i = 0; i < 5; i++) {
    const n = birth(s, { birthYear: PA_START - myAge - rng.int(-4, 10), place, cls: elite(s.par) ? 'artisan' : cls, faith });
    distinct(s, n, me);
    n.trade = ageOf(s, n) < 12 ? 'Child' : rng.pick(cls === 'peasant' ? ['Vine-grower', 'Ploughman', 'Day labourer'] : ['Journeyman cabinetmaker', 'Porter', 'Water-carrier', 'Laundress', 'Market woman', 'Seamstress']);
    n.sig = true; n.flags.keep = 1;
    if (myAge >= 6) relate(s, me, n, 'friend', 'friend', rng.int(35, 65));
  }
  const g = s.par;
  const adult = myAge >= 14;
  const tradeId = !adult ? undefined : man(me) ? st.trade : st.womanTrade;
  if (tradeId) g.trade = { id: tradeId, skill: 30, since: PA_START };
  if (cls === 'artisan' && man(me) && myAge >= 20) g.master = true;
  if (elite(g) && man(me) && myAge >= 16) g.learned = true;
  if (cls === 'bourgeois' && man(me) && myAge >= 20) g.career = { track: 'law', rank: 1, since: PA_START };
  if (myAge >= 16) me.cash = LV(st.cash); else father.cash = LV(st.cash);
  me.trade = occupation(s, me);
  log(s, `I was ${myAge ? `born ${myAge} years ago` : 'born'} ${place === VILLAGE ? 'in a village of the Île-de-France, a day’s walk from Paris' : 'in Paris'}. ${PA_CLASS_NAME[cls]}.`, 'big');
  if (myAge > 0) log(s, `It is ${s.year}. ${rulerOf(s.year)} reigns. I am ${fullName(me)}, ${myAge} years old.`, 'neutral');
  chronicle(s, me);
  snapshot(s, 'year', `Start · ${s.year}`);
  return s;
}

// ------------------------------------------------------------ helpers
function household(s: GameState, p: Person): Person[] {
  const out = [p];
  const sp = person(s, p.spouseId);
  if (sp?.alive) out.push(sp);
  for (const id of p.children) { const c = person(s, id); if (c?.alive && ageOf(s, c) < 16) out.push(c); }
  for (const id of p.parents) { const c = person(s, id); if (c?.alive && ageOf(s, c) >= 60) out.push(c); }
  return out;
}
function supported(s: GameState, p: Person): boolean { return ageOf(s, p) < 16 && p.parents.some((id) => person(s, id)?.alive); }
function head(s: GameState, p: Person): Person { if (!supported(s, p)) return p; return p.parents.map((id) => person(s, id)).find((x) => x?.alive) ?? p; }
function spend(s: GameState, p: Person, f: number, what: string): void { const h = head(s, p); if (h === p) pay(s, p, -f, 'Living', what); else h.cash -= f; }
function purse(s: GameState, p: Person): number { return head(s, p).cash; }
function news(s: GameState, t: string, tone: 'good' | 'bad' | 'neutral' | 'big' = 'neutral'): void { log(s, t, tone); PAS(s).news.push(t); }
const P$ = (s: GameState, n: number) => Math.round(LV(n) * (hist(s) ? priceLevel(s.year) : 1));
const studying = (s: GameState) => (PAS(s).studyUntil ?? 0) > s.year;
export function placeName(_s: GameState, g: PaState): string { return g.place; }
export function occupation(s: GameState, p: Person): string {
  const g = PAS(s);
  const age = ageOf(s, p);
  if (g.prison) return hist(s) && s.year >= 1871 ? 'A deported Communard' : 'A prisoner';
  if (age < 6) return 'Child';
  if (studying(s)) return 'Pupil at the collège';
  if (age < 12) return 'At the parish school';
  const r = careerRank(g);
  if (r) return r.title;
  if (g.trade) return PA_TRADE_BY_ID[g.trade.id]!.name;
  if (exiled(g)) return 'An émigré';
  if (g.cls === 'noble') return man(p) ? 'A gentleman' : 'A lady';
  if (g.cls === 'bourgeois') return man(p) ? 'Living on his rentes' : 'Keeping house';
  return man(p) ? 'Day labourer' : 'Keeping house';
}
export function warFor(s: GameState, y = s.year): PaWar | undefined {
  const g = PAS(s);
  if (g.history === 'historical') return paWarIn(y);
  const c = g.altWar?.[y];
  return c ? { id: `alt${y}`, from: y, to: y, name: `War with ${c}`, where: c, card: 'alt', won: true } : undefined;
}
const hard = (s: GameState) => (PAS(s).hard ?? 0) > 0;
/** Who may stand for office, year by year. */
export function canStand(s: GameState, p: Person): string | undefined {
  const g = PAS(s);
  if (!man(p)) return 'Women may not vote or stand.';
  if (ageOf(s, p) < 25) return 'You must be twenty-five.';
  if (exiled(g)) return 'You are an émigré.';
  if (g.prison) return 'You are in prison.';
  const f = hist(s) ? franchise(s.year) : 'rich';
  if (f === 'none') return 'There are no elections under the King.';
  if (hist(s) && s.year >= 1804 && s.year < 1814) return 'Under the Empire, the Senate chooses the deputies.';
  if (f === 'rich' && !elite(g) && purse(s, p) < P$(s, 3000)) return 'Only men who pay the tax of the rich may vote and stand.';
  return undefined;
}

// ------------------------------------------------------------ actions
export interface PaAction { id: string; label: string; group: string; locked?: string; hint?: string }
export function paActions(s: GameState, p: Person): PaAction[] {
  const out: PaAction[] = [];
  const add = (id: string, label: string, group: string, locked?: string, hint?: string) => out.push({ id, label, group, ...(locked ? { locked } : {}), ...(hint ? { hint } : {}) });
  if (!p.alive) return out;
  const g = PAS(s);
  const age = ageOf(s, p);
  const y = s.year;
  const H$ = hist(s);
  if (s.shift?.kind === 'barricade' || s.shift?.kind === 'cuisine' || s.shift?.kind === 'grognard') { add('pa_continue', s.shift.kind === 'barricade' ? 'Back to the barricade' : s.shift.kind === 'cuisine' ? 'Back to the stove' : 'Back to the war', 'Now'); return out; }
  const once = (k: string, n = 1) => (useCount(s, k) >= n ? 'Done this year.' : undefined);
  const cash = purse(s, p);
  if (g.prison) {
    add('pa_wait', 'Wait, and listen for the names read out each morning', 'Prison', once('pa_wait'), `Years left, if all goes well: ${g.prison}.`);
    add('pa_petition', 'Write a petition for your release', 'Prison', once('pa_petition'));
    return out;
  }
  const W = 'Work';
  if (age < 6) add('pa_play', 'Play in the street', W, once('pa_play', 2));
  else if (age < 12 && !studying(s)) {
    add('pa_school', man(p) ? 'Go to the parish school' : 'Go to the sisters’ school', W, once('pa_school'), 'Reading, the catechism, and — for the lucky — writing.');
    add('pa_chores', g.place === VILLAGE ? 'Mind the geese and glean the fields' : 'Fetch water from the fountain and queue for bread', W, once('pa_chores'));
  }
  if (age >= 8 && age <= 14 && !g.learned && !studying(s) && man(p)) add('pa_college', `Go to the collège (${money(s, P$(s, COLLEGE))})`, W, cash < P$(s, COLLEGE) ? `You need ${money(s, P$(s, COLLEGE))}.` : undefined, 'Louis-le-Grand, or later a lycée: Latin, Greek, rhetoric and philosophy, a uniform, and a drum for every lesson.');
  if (studying(s)) add('pa_study', 'Translate Virgil and Tacitus', W, once('pa_study'), `Until ${g.studyUntil}.`);
  else if (age >= 12) {
    const r = careerRank(g);
    if (g.trade && !r) {
      const t = PA_TRADE_BY_ID[g.trade.id]!;
      add('pa_work', `Work every hour as a ${t.name.toLowerCase()} (skill ${Math.round(g.trade.skill)})`, W, once('pa_work'), 'More money and skill, at a cost to your health.');
      if (t.kind === 'cuisine') add('pa_cook', H$ && y >= 1782 ? 'Cook a service in a restaurant' : 'Cook a great dinner for the household', W, once('pa_cook'), `Services: ${g.services}.`);
      if (t.id === 'journeyman' && man(p) && !g.master && H$ && guilds(y)) add('pa_master', `Buy the mastership of the guild (${money(s, P$(s, MASTERSHIP))})`, W, g.trade.skill < 40 ? 'You need skill 40 — and a masterpiece.' : cash < P$(s, MASTERSHIP) ? `You need ${money(s, P$(s, MASTERSHIP))}.` : g.faith === 'jewish' ? 'The guilds do not admit Jews.' : undefined, 'A masterpiece judged by the jurés, and the fees: then your own workshop and your own stamp.');
      add('pa_quit', 'Give up your work', W);
    } else if (!r && !exiled(g)) {
      for (const t of PA_TRADES) {
        const lock = t.farm && g.place !== VILLAGE ? 'Only in the country.' : !t.farm && g.place === VILLAGE && t.id !== 'servant' ? 'You must go to Paris for that.' : t.who === 'men' && !man(p) ? 'Men’s work, in these years.' : t.who === 'women' && man(p) ? 'Women’s work, in these years.'
          : t.guild && H$ && guilds(y) && !g.master ? (g.faith === 'jewish' ? 'The guilds do not admit Jews.' : 'Until the guilds are abolished, only a master may keep a shop.') : t.cls && !t.cls.includes(g.cls) ? 'Not for your family.' : t.learned && !g.learned ? 'You need the collège.' : t.min && p.stats.smarts < t.min ? `Needs smarts ${t.min}.` : t.from && H$ && y < t.from ? `Not until ${t.from}.` : g.cls === 'noble' && t.pay < 1000 ? 'Beneath your family — a noble who works with his hands loses his nobility.' : undefined;
        add(`pa_trade:${t.id}`, `Take up work: ${t.name.toLowerCase()}`, 'Find work', lock, t.desc);
      }
    }
  }
  // --- moving
  const G = 'Moving';
  if (age >= 16) {
    const move = once('pa_moveyear');
    if (g.place === VILLAGE) add('pa_toparis', 'Go to Paris', G, move, 'Through the tax wall at the barrière, with everything you own on your back.');
    if (inParis(g)) add('pa_tovillage', 'Go back to the village', G, move ?? (g.cls === 'peasant' ? undefined : 'Your family has no land.'));
    if (H$ && g.cls === 'noble' && !exiled(g) && y >= 1789 && y <= 1792) add('pa_emigrate', 'Emigrate, with the princes, to Koblenz', G, move, 'Across the Rhine, to wait for the Austrians to put things right. Your lands will be seized.');
    if (exiled(g)) add('pa_return', 'Come home to France', G, move ?? (H$ && y < 1802 ? 'Your name is on the list of émigrés: to come back is death.' : undefined), 'The amnesty of 1802 lets most émigrés home — to find their lands sold.');
  }
  // --- the Revolution
  const RV = 'The Revolution';
  if (H$ && inParis(g) && age >= 16) {
    if (man(p) && y >= 1790 && y <= 1794 && !g.jacobin) add('pa_jacobins', 'Join the Jacobin club', RV, undefined, 'The old Dominican convent on the Rue Saint-Honoré, debates every night, and Robespierre.');
    if (y >= 1790 && y <= 1795 && man(p)) add('pa_section', 'Speak at your section assembly', RV, once('pa_section'), 'Forty-eight sections, meeting every night: pikes, bread, and the names of suspects.');
    if (!man(p) && y === 1793) add('pa_women', 'Join the Society of Revolutionary Republican Women', RV, once('pa_women'), 'Red caps, cockades, and pikes for women — until the Convention shuts all women’s clubs in October.');
    if (y >= 1792 && y <= 1795) add('pa_guillotine', 'Watch the guillotine in the Place de la Révolution', RV, once('pa_guillotine'));
  }
  if (H$ && inParis(g) && age >= 14 && RISINGS[y]) add('pa_barricade', `Go to the barricades: ${RISINGS[y]!.name}`, RV, once('pa_barricade'), 'Paving stones, overturned carts, muskets from the gunsmiths’ shops, and the drums of the National Guard.');
  // --- careers
  const C = 'Careers';
  const r = careerRank(g);
  if (g.career && r) {
    const t = g.career.track;
    const next = PA_TRACKS[t][g.career.rank + 1];
    if (next && (t !== 'army' || g.career.rank >= 2) && !(t === 'law' && g.career.rank === 0)) add('pa_promote', `Seek promotion: ${next.title}`, C, once('pa_promote')
      ?? (y - g.career.since < (t === 'army' ? 2 : t === 'politics' ? 3 : 4) ? `You have been ${r.title.toLowerCase()} only since ${g.career.since}.` : undefined)
      ?? (t === 'army' && H$ && y < 1789 && next.id === 'lieutenant' && g.cls !== 'noble' ? 'The Ségur ordinance: only men with four generations of nobility may hold a commission.' : undefined)
      ?? (t === 'army' && next.id === 'marshal' && H$ && y >= 1793 && y < 1804 ? 'The Republic has abolished the marshals.' : undefined)
      ?? (t === 'politics' ? canStand(s, p) : undefined)
      ?? (t === 'church' && H$ && churchesShut(y) ? 'The churches are shut.' : undefined)
      ?? (g.standing < next.standing ? `You need standing ${next.standing}.` : next.smarts && p.stats.smarts < next.smarts ? `Needs smarts ${next.smarts}.` : undefined));
    add('pa_leavecareer', t === 'army' ? 'Leave the army' : t === 'church' ? 'Leave the priesthood' : t === 'politics' ? 'Retire from politics' : 'Leave the law', C, t === 'army' && g.career.until && g.career.until > y ? `You serve until ${g.career.until}.` : t === 'army' && warFor(s) ? 'Not in wartime.' : undefined);
  } else if (age >= 16 && !exiled(g)) {
    add('pa_army', g.cls === 'noble' && (!H$ || y < 1789) ? 'Take a commission as a sub-lieutenant' : 'Enlist in the army', C, !man(p) ? 'Women may not enlist — though a few have, disguised.' : age > 40 ? 'Too old.' : undefined, 'The white coat of the King’s army, the blue of the Republic, the bearskins of the Guard.');
    add('pa_politics', 'Stand for your section’s council', C, canStand(s, p), 'From the section to the Hôtel de Ville, and perhaps to the Assembly.');
    add('pa_church', 'Take holy orders', C, !man(p) ? 'Women may become nuns, not priests.' : g.faith !== 'catholic' ? 'Only Catholics.' : !g.learned ? 'You need the collège and the seminary.' : H$ && churchesShut(y) ? 'The churches are shut.' : undefined, 'Saint-Sulpice seminary, the tonsure, and a vow of celibacy.');
    add('pa_law', 'Enter the Faculty of Law', C, !man(p) ? 'Women may not practise law.' : !g.learned ? 'You need the collège.' : g.faith === 'jewish' && H$ && y < 1791 ? 'Jews are not admitted to the bar.' : g.faith === 'protestant' && H$ && y < 1787 ? 'Protestants have no civil status before 1787.' : undefined, 'Three years of the Institutes, the Pandects and — after 1804 — the Code.');
  }
  const w = warFor(s);
  if (g.career?.track === 'army' && w) add('pa_campaign', `Go to war: ${w.where}`, 'War', useCount(s, 'pa_campaign') ? 'You have fought this year.' : undefined);
  else if (g.career?.track === 'army') add('pa_drill', 'Drill on the Champ de Mars', 'War', once('pa_drill'));
  // --- faith
  const F = 'Faith';
  if (g.faith === 'catholic') add('pa_mass', H$ && churchesShut(y) ? 'Hear a refractory priest say Mass in a cellar' : 'Go to Mass', F, once('pa_mass'));
  else add('pa_mass', g.faith === 'protestant' ? 'Go to the temple' : 'Go to the synagogue', F, once('pa_mass'));
  if (H$ && y >= 1793 && y <= 1794 && inParis(g)) add('pa_reason', 'Go to the Festival of Reason', F, once('pa_reason'), 'An actress as the Goddess of Reason, in Notre-Dame.');
  // --- the town
  const T = 'The town';
  if (g.place === VILLAGE) add('pa_market', 'Take the cart to Les Halles', T, once('pa_market'));
  if (inParis(g)) {
    add('pa_cafe', 'Argue in a café at the Palais-Royal', T, once('pa_cafe'), 'Pamphlets, gossip, newsmen, and the Café de Foy.');
    add('pa_theatre', 'See a melodrama on the Boulevard du Temple', T, once('pa_theatre'), 'The Boulevard of Crime: murders, abductions and heroines every night.');
    add('pa_guinguette', 'Drink at a guinguette outside the walls', T, once('pa_guinguette'), 'Cheap wine, untaxed, and dancing in the open air.');
    if (elite(g) && !man(p)) add('pa_salon', 'Hold a salon', T, once('pa_salon'), 'Wit, philosophy and politics in your drawing room, every Tuesday.');
  }
  if (exiled(g)) add('pa_exilelife', 'Teach French and dancing to German children', T, once('pa_exilelife'));
  // --- home
  if (age >= 16 && !p.spouseId) add('pa_marry', 'Marry', 'Home & family', once('pa_marry') ?? (g.career?.track === 'church' ? 'A priest may not marry.' : undefined));
  return out;
}

export function paAct(s: GameState, p: Person, id: string): string {
  const a = paActions(s, p).find((x) => x.id === id);
  if (!a) return 'Not now.';
  if (a.locked) return a.locked;
  const g = PAS(s);
  const rng = R(s);
  const [verb, arg] = id.split(':');
  switch (verb) {
    case 'pa_continue': return 'CONTINUE';
    case 'pa_wait': use(s, 'pa_wait'); ext(p, 'stress', 6); return 'Every morning a man with a list reads out the names of those who go before the Tribunal. Every morning you listen.';
    case 'pa_petition': use(s, 'pa_petition'); if (rng.chance(0.15)) { delete g.prison; p.trade = occupation(s, p); news(s, 'Your petition was read, and a friend vouched for you. You are free.', 'big'); return 'Released.'; } return 'Your petition went into a pile with ten thousand others.';
    case 'pa_play': use(s, 'pa_play'); stat(p, 'happiness', 3); return rng.pick(['You played at soldiers in the street with a broom for a musket.', 'You watched the puppet show on the Pont-Neuf.', 'You splashed in the gutter until a coachman shouted.']);
    case 'pa_school': use(s, 'pa_school'); stat(p, 'smarts', 3); return 'The catechism and the alphabet, learned by heart.';
    case 'pa_chores': use(s, 'pa_chores'); ext(p, 'fitness', 2); return g.place === VILLAGE ? 'Geese, gleaning, and stones out of the furrows.' : 'Two hours in the bread queue before dawn.';
    case 'pa_college': spend(s, p, P$(s, COLLEGE), 'The collège'); g.studyUntil = s.year + 6; p.trade = occupation(s, p); return 'The collège: Latin at six in the morning, Greek after Mass, and a black uniform with a white collar.';
    case 'pa_study': use(s, 'pa_study'); stat(p, 'smarts', 4); return rng.pick(['Virgil, the second book, by heart.', 'A Latin oration in praise of the King — or, later, of the Republic, or the Emperor.', 'Detention, for reading Rousseau under the desk.']);
    case 'pa_trade': { const t = PA_TRADE_BY_ID[arg!]!; g.trade = { id: t.id, skill: 15, since: s.year }; p.trade = occupation(s, p); return `You have taken up work: ${t.name.toLowerCase()}. ${t.desc}`; }
    case 'pa_work': use(s, 'pa_work'); stat(p, 'health', -3); g.trade!.skill = Math.min(100, g.trade!.skill + 4); return 'From the bell at six until the lamps are lit.';
    case 'pa_quit': delete g.trade; p.trade = occupation(s, p); return 'You have given it up.';
    case 'pa_cook': use(s, 'pa_cook'); return startShift(s, p, 'cuisine');
    case 'pa_master': spend(s, p, P$(s, MASTERSHIP), 'The mastership of the guild'); g.master = true; g.trade = { id: 'cabinetmaker', skill: g.trade!.skill, since: s.year }; g.standing = clamp(g.standing + 5); p.trade = occupation(s, p); return 'Your masterpiece — a writing desk, veneered in tulipwood — was approved. You are a master of the guild of menuisiers-ébénistes.';
    case 'pa_toparis': moveTo(s, p, PARIS); return 'Paris: the noise, the mud, the smell, the lights, and six hundred thousand people.';
    case 'pa_tovillage': moveTo(s, p, VILLAGE); g.trade = { id: man(p) ? 'laboureur' : 'vigneron', skill: 30, since: s.year }; p.trade = occupation(s, p); return 'Back to the village.';
    case 'pa_emigrate': {
      use(s, 'pa_moveyear');
      const h = head(s, p); const left = Math.round(Math.max(0, h.cash) * 0.6); h.cash -= left;
      g.place = KOBLENZ; p.city = g.place; g.emigre = true; p.flags.paEmigre = 1; delete g.career; delete g.trade; p.trade = occupation(s, p);
      return `You left by night, with the jewels sewn into your clothes. Everything else — ${money(s, left)} of it — stays behind, to be seized.`;
    }
    case 'pa_return': moveTo(s, p, PARIS); delete g.emigre; g.standing = clamp(g.standing - 5); return 'Paris again. Your hôtel belongs to a banker now, and the servants call you “citizen”.';
    case 'pa_jacobins': g.jacobin = true; g.standing = clamp(g.standing + 3); return 'You have been admitted to the Society of the Friends of the Constitution. They read the newspapers aloud, and vote on everything.';
    case 'pa_section': use(s, 'pa_section'); g.standing = clamp(g.standing + 1); return 'You spoke for an hour about the price of bread and the treachery of the rich. They applauded.';
    case 'pa_women': use(s, 'pa_women'); g.standing = clamp(g.standing + 1); return 'Red caps and tricolour cockades, and a motion that every woman should wear one.';
    case 'pa_guillotine': use(s, 'pa_guillotine'); ext(p, 'stress', 4); stat(p, 'happiness', -2); return rng.pick(['The tumbrils came up the Rue Saint-Honoré, and the knitting women counted the heads.', 'Twenty-one in an afternoon. The crowd was bored by the end.', 'A man you knew from the café went up the steps without a word.']);
    case 'pa_barricade': use(s, 'pa_barricade'); return startShift(s, p, 'barricade');
    case 'pa_army': g.oldTrade = g.trade; delete g.trade; g.career = { track: 'army', rank: g.cls === 'noble' && (!hist(s) || s.year < 1789) ? 3 : 0, since: s.year, until: s.year + 4 }; p.trade = occupation(s, p); return g.cls === 'noble' && (!hist(s) || s.year < 1789) ? 'A commission bought in a fine regiment, and a uniform from the best tailor in Paris.' : 'A musket, a pack, a pair of shoes that do not fit, and four years.';
    case 'pa_politics': g.career = { track: 'politics', rank: 0, since: s.year }; g.standing = clamp(g.standing + 2); return 'You are an active citizen, with a voice in your section. It is a beginning.';
    case 'pa_church': g.career = { track: 'church', rank: 0, since: s.year }; delete g.trade; p.trade = occupation(s, p); return 'The tonsure, the soutane, and a curacy in a Paris parish.';
    case 'pa_law': g.career = { track: 'law', rank: 0, since: s.year }; delete g.trade; p.trade = occupation(s, p); return 'The Faculty of Law: lectures in Latin, and the cafés of the Latin Quarter.';
    case 'pa_promote': return promote(s, p);
    case 'pa_leavecareer': { const was = g.career?.track; delete g.career; if (was === 'army' && g.oldTrade) { g.trade = g.oldTrade; delete g.oldTrade; } p.trade = occupation(s, p); return 'You have left.'; }
    case 'pa_campaign': return startCampaign(s, p);
    case 'pa_drill': use(s, 'pa_drill'); ext(p, 'fitness', 3); p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 2); return 'Drill on the Champ de Mars, and a sergeant who has been to Italy.';
    case 'pa_mass': use(s, 'pa_mass'); ext(p, 'stress', -3); stat(p, 'happiness', 2); if (hist(s) && terror(s.year) && g.faith === 'catholic' && churchesShut(s.year) && rng.chance(0.05)) { g.prison = 1795 - s.year || 1; p.flags.paSuspect = 1; p.trade = occupation(s, p); return 'The section’s men came down the cellar steps in the middle of the Mass. You are a suspect now.'; } return g.faith === 'catholic' ? 'Latin, incense, and the old women in black.' : g.faith === 'protestant' ? 'The psalms in French, and a long sermon.' : 'The prayers in Hebrew, and the men arguing politics after.';
    case 'pa_reason': use(s, 'pa_reason'); stat(p, 'happiness', 2); return 'A mountain of painted canvas in the nave of Notre-Dame, a Temple of Philosophy on top, and an actress in white as Liberty.';
    case 'pa_market': use(s, 'pa_market'); stat(p, 'happiness', 2); return 'Les Halles before dawn: cabbages, cheeses, and the market women shouting.';
    case 'pa_cafe': use(s, 'pa_cafe'); stat(p, 'happiness', 3); stat(p, 'smarts', 1); return rng.pick(['Coffee, a newspaper, and a shouting match about the King’s veto.', 'A young man stood on a table and called the crowd to arms.', 'Lemonade and chess at the Café de la Régence.']);
    case 'pa_theatre': use(s, 'pa_theatre'); stat(p, 'happiness', 4); return 'A villain in a black cloak, a heroine in white, and the gallery hissing.';
    case 'pa_guinguette': use(s, 'pa_guinguette'); stat(p, 'happiness', 4); return 'Wine at three sous the pint, outside the tax wall, and dancing until dark.';
    case 'pa_salon': use(s, 'pa_salon'); g.standing = clamp(g.standing + 2); stat(p, 'smarts', 1); return 'A philosopher, a deputy, a painter and a banker, all trying to be the wittiest man in your drawing room.';
    case 'pa_exilelife': use(s, 'pa_exilelife'); { const k = P$(s, 40); pay(s, p, k, 'Work', 'Lessons'); return `French grammar and the minuet, for ${money(s, k)}. The Marquis teaches fencing.`; }
    case 'pa_marry': return marry(s, p);
    default: return 'Not now.';
  }
}

function moveTo(s: GameState, p: Person, place: string): void {
  const g = PAS(s);
  use(s, 'pa_moveyear');
  g.place = place; p.city = place;
  if (g.trade && PA_TRADE_BY_ID[g.trade.id]!.farm && place !== VILLAGE) delete g.trade;
  p.trade = occupation(s, p);
}

function promote(s: GameState, p: Person): string {
  const g = PAS(s);
  const rng = R(s);
  use(s, 'pa_promote');
  const t = g.career!.track;
  const next = PA_TRACKS[t][g.career!.rank + 1]!;
  const chance = clamp(0.3 + (g.standing - next.standing) / 60 + (p.stats.smarts - (next.smarts ?? 40)) / 150 + (elite(g) ? 0.06 : 0), 0.06, 0.75);
  if (!rng.chance(chance)) { g.standing = clamp(g.standing - 1); return t === 'politics' ? 'The voters chose someone else.' : 'Somebody else got it — somebody with a patron.'; }
  g.career!.rank += 1; g.career!.since = s.year; delete g.career!.until;
  g.standing = clamp(g.standing + 5);
  p.trade = occupation(s, p);
  if (next.id === 'marshal') { p.flags.paMarshal = 1; ext(p, 'fame', 15); addFact(s, p.id, 'fame', 'was a Marshal of France', true, [], 9); }
  if (next.id === 'minister') { p.flags.paMinister = 1; ext(p, 'fame', 14); addFact(s, p.id, 'fame', 'was a minister of France', true, [], 9); }
  if (next.id === 'archbishop') { ext(p, 'fame', 12); addFact(s, p.id, 'fame', 'was Archbishop of Paris', true, [], 8); }
  log(s, `I became ${next.title}.`, 'big');
  return next.id === 'marshal' ? 'The baton of a Marshal of France, blue velvet sewn with golden eagles. Every soldier carries one in his knapsack — and you found yours.' : `You are ${next.title} now.`;
}

function marry(s: GameState, p: Person): string {
  const g = PAS(s);
  const rng = R(s);
  use(s, 'pa_marry');
  const sp = birth(s, { birthYear: s.year - (man(p) ? rng.int(18, 26) : rng.int(22, 32)), gender: man(p) ? 'female' : 'male', place: g.place, cls: g.cls, faith: g.faith });
  sp.sig = true; sp.flags.keep = 1;
  if (!man(p)) p.last = sp.last;
  sp.trade = man(p) ? (g.place === VILLAGE ? 'Vine-grower' : elite(g) ? 'Keeping house' : rng.pick(['Laundress', 'Seamstress', 'Market woman'])) : g.cls === 'noble' ? 'A gentleman' : g.cls === 'bourgeois' ? 'Avocat' : g.place === VILLAGE ? 'Ploughman' : rng.pick(['Journeyman cabinetmaker', 'Porter', 'Baker', 'Printer']);
  relate(s, p, sp, 'spouse', 'spouse', rng.int(35, 70), rng.int(35, 70)); p.spouseId = sp.id; sp.spouseId = p.id;
  spend(s, p, P$(s, g.cls === 'noble' ? 2000 : g.cls === 'bourgeois' ? 300 : 10), 'The wedding');
  stat(p, 'happiness', 5);
  const civil = hist(s) && s.year >= 1792;
  return `You married ${fullName(sp)}. ${civil ? 'At the mairie first, before the mayor in his sash — that is the marriage now — and then, if you wish, the church.' : 'The banns, a Mass, the notary’s contract, and a wedding feast.'}`;
}

// ------------------------------------------------------------ the barricade and the kitchen (played as situations)
function startShift(s: GameState, p: Person, kind: 'barricade' | 'cuisine'): string {
  const g = PAS(s);
  const rng = R(s);
  const deck = kind === 'barricade' ? 'pa_barricade' : 'pa_cuisine';
  const cards = rng.shuffle([...deckCards(s, deck)]).slice(0, 3).map((c) => c.id);
  const names = shiftNames(s, p);
  names.boss = kind === 'barricade' ? 'the old soldier who knows how to build a barricade' : 'the chef';
  const rising = RISINGS[s.year];
  s.shift = {
    kind, track: g.trade?.id ?? kind, decks: [deck], cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + (g.trade?.skill ?? 0) / 2 + (kind === 'cuisine' ? g.services : g.risings * 5 + (p.skills.arms ?? 0) / 3))),
    camp: { id: `${kind}${s.year}`, name: kind === 'barricade' ? rising?.name ?? 'The barricades' : 'A service', where: kind === 'barricade' ? 'the barricades' : 'the kitchen', days: 1, kind, won: rising?.won ?? true, role: 'soldier', how: 'volunteer', valour: 0, plunder: 0, ransom: 0 },
  };
  return kind === 'barricade' ? 'BARRICADE' : 'CUISINE';
}
function finishWork(s: GameState, p: Person, sh: ActiveShift): string {
  const g = PAS(s);
  const rng = R(s);
  const camp = sh.camp!;
  if (camp.fell || p.stats.health <= 0) {
    if (survivesAll(s, p)) p.stats.health = Math.max(15, p.stats.health);
    else { playerDies(s, sh.kind === 'barricade' ? 'Shot on the barricades' : 'Burns, from a kitchen fire'); return sh.kind === 'barricade' ? 'A volley from the troops, and the barricade was taken.' : 'The fat caught.'; }
  }
  if (sh.kind === 'cuisine') {
    g.services += 1;
    if (g.trade) g.trade.skill = Math.min(100, g.trade.skill + 1 + camp.valour);
    const extra = Math.round(P$(s, 20) * (0.5 + camp.valour / 2));
    pay(s, p, extra, 'Work', 'A share of the takings');
    if (hist(s) && s.year >= 1803 && camp.valour >= 3) { p.flags.paAlmanach = 1; g.standing = clamp(g.standing + 3); return `Monsieur Grimod de La Reynière dined, and has written you up in the Almanach des Gourmands. ${money(s, extra)} extra.`; }
    return camp.valour >= 3 ? `The dining room sent its compliments to the kitchen. ${money(s, extra)} extra.` : `A service like any other. ${money(s, extra)} extra.`;
  }
  g.risings += 1;
  const y = s.year;
  const lines: string[] = [];
  if (hist(s) && y === 1830) p.flags.paBarricade = 1;
  if (hist(s) && y === 1871) p.flags.paCommune = 1;
  g.standing = clamp(g.standing + (camp.valour >= 3 ? 2 : 0));
  p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 2);
  const lost = hist(s) && (y === 1832 || y === 1871 || (y === 1848 && rng.chance(0.5)));
  if (lost) {
    const shot = y === 1871 ? 0.25 : 0.08;
    if (!survivesAll(s, p) && rng.chance(shot)) { playerDies(s, y === 1871 ? 'Shot against a wall in the Bloody Week' : 'Shot on the barricades'); return y === 1871 ? 'Taken with a rifle in your hands, and shot at the Père-Lachaise wall.' : 'The troops came over the barricade with the bayonet.'; }
    if (rng.chance(y === 1871 ? 0.45 : 0.25)) {
      g.prison = y === 1871 ? 1880 - y : y === 1848 ? 3 : 2; p.trade = occupation(s, p);
      lines.push(y === 1871 ? 'You were taken, tried by a council of war, and transported to New Caledonia.' : y === 1848 ? 'You were arrested in the June days, and are to be transported to Algeria.' : 'You were arrested, and sent to Sainte-Pélagie.');
    } else lines.push('When it was lost, you got away over the rooftops.');
  } else lines.push('The troops went over to the people. The barricades held.');
  log(s, `I fought on the barricades in ${y}.`, 'big');
  return lines.join(' ');
}
SHIFT_HOOKS.barricade = finishWork;
SHIFT_HOOKS.cuisine = finishWork;

// ------------------------------------------------------------ war (played as situations)
function startCampaign(s: GameState, p: Person): string {
  const g = PAS(s);
  const rng = R(s);
  const w = warFor(s)!;
  use(s, 'pa_campaign');
  const pick = (deck: string, taken: string[]) => { const pool = deckCards(s, deck).filter((c) => !taken.includes(c.id)); return pool.length ? rng.pick(pool).id : undefined; };
  const decks = ['pa_march', 'pa_battle', 'pa_named', 'pa_after'];
  const cards: string[] = [];
  for (const d of decks) { const id = d === 'pa_named' ? `pa_named.${w.card}` : pick(d, cards); if (id) cards.push(id); }
  const names = shiftNames(s, p);
  names.boss = 'your colonel';
  s.shift = {
    kind: 'grognard', track: careerRank(g)?.id ?? 'soldier', decks, cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + g.campaigns * 4 + (p.skills.arms ?? 0) / 2 + (g.career?.rank ?? 0) * 4)),
    camp: { id: `${w.id}${s.year}`, name: w.name, where: w.where, days: 0, kind: 'soldier', won: w.won, role: 'soldier', how: 'levy', valour: 0, plunder: 0, ransom: 0 },
  };
  return 'GROGNARD';
}
function finishCampaign(s: GameState, p: Person, sh: ActiveShift): string {
  const camp = sh.camp!;
  const g = PAS(s);
  const rng = R(s);
  const w = warFor(s);
  const deadly = w?.deadly ?? 1;
  if (camp.fell || p.stats.health <= 0 || (rng.chance(0.035 * deadly) && !survivesAll(s, p))) {
    if (survivesAll(s, p)) p.stats.health = Math.max(15, p.stats.health);
    else { playerDies(s, w?.id === 'borodino' ? 'Cold and hunger on the retreat from Moscow' : rng.chance(0.3) ? 'Typhus, on campaign' : `Killed at ${camp.where}`); return 'Your name was read out at the roll-call, and no one answered.'; }
  }
  g.campaigns += 1;
  p.flags.paCampaigns = (p.flags.paCampaigns ?? 0) + 1;
  if (w?.id === 'austerlitz') p.flags.paAusterlitz = 1;
  if (w?.id === 'borodino') p.flags.paBerezina = 1;
  const lines: string[] = [];
  if (camp.valour >= 4 && rng.chance(0.2)) { p.flags.paLegion = 1; ext(p, 'fame', 6); g.standing = clamp(g.standing + 8); lines.push(hist(s) && s.year >= 1802 ? 'The Emperor himself pinned the cross of the Legion of Honour on your coat.' : 'Your name was read out to the army for bravery.'); }
  p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 3);
  g.standing = clamp(g.standing + Math.min(6, camp.valour * 2));
  const next = g.career?.track === 'army' ? PA_TRACKS.army[(g.career?.rank ?? 0) + 1] : undefined;
  if (next && g.career!.rank < 2 && g.standing >= next.standing && rng.chance(0.3 + camp.valour * 0.08)) {
    g.career!.rank += 1; g.career!.since = s.year; p.trade = occupation(s, p);
    lines.push(`You have been made ${next.title.toLowerCase()}.`);
  }
  log(s, `I came back from ${camp.where}.`, camp.won ? 'good' : 'neutral');
  return [w?.id === 'borodino' ? 'You came back across the Berezina, one of the few.' : 'You came back.', ...lines].join(' ');
}
SHIFT_HOOKS.grognard = finishCampaign;

function autoShift(s: GameState): void {
  const p = player(s);
  let guard = 0;
  while (s.shift && guard++ < 12) {
    const v = shiftView(s, p);
    if (!v || v.done || !v.card) break;
    let best = 0;
    v.choices.forEach((c, i) => { if (c.chance > v.choices[best]!.chance) best = i; });
    shiftChoose(s, p, best);
  }
  if (s.shift) finishShift(s, p);
}

// ------------------------------------------------------------ the year turns
export function paYear(s: GameState): string[] {
  const p = player(s);
  if (!p.alive) return [];
  const g = PAS(s);
  if (s.shift) autoShift(s);
  if (!p.alive) return g.news;
  const accounts = yearMoney(s, p);
  snapshot(s, s.year % 10 === 0 ? 'decade' : 'year', `New year ${s.year + 1}`);
  s.prevUse = s.yearUse; s.yearUse = {};
  s.year += 1;
  s.journal.push({ year: s.year, age: ageOf(s, p), lines: [] });
  g.news = accounts ? [accounts] : [];
  if (g.hard) g.hard -= 1;
  const rng = R(s);
  const y = s.year;
  if (g.prison) {
    g.prison -= 1;
    if (!g.prison) { delete g.prison; p.trade = occupation(s, p); if (p.flags.paSuspect && y >= 1795) p.flags.paPrison = 1; news(s, y >= 1880 ? 'The amnesty: you have come home from New Caledonia.' : y === 1795 ? 'The Terror is over. The prison doors have opened, and you walked out into the street, alive.' : 'You are free.', 'big'); }
  }
  if (g.studyUntil && y >= g.studyUntil) { delete g.studyUntil; g.learned = true; stat(p, 'smarts', 3); news(s, 'You have finished at the collège, with your Latin and your philosophy.', 'big'); }
  if (g.career?.track === 'law' && g.career.rank === 0 && y - g.career.since >= 3) { g.career.rank = 1; g.career.since = y; g.standing = clamp(g.standing + 3); p.trade = occupation(s, p); news(s, 'You have taken your licence in law, and been sworn as an avocat.', 'big'); }
  if (g.career?.track === 'army' && g.career.until && y >= g.career.until && g.career.rank < 3 && !warFor(s)) {
    delete g.career; if (g.oldTrade) { g.trade = g.oldTrade; delete g.oldTrade; } p.trade = occupation(s, p);
    news(s, 'Your time is served. You have come home.', 'neutral');
  }
  if (g.career && g.career.rank >= 1 && g.career.track !== 'army' && !g.prison) g.standing = clamp(g.standing + (g.career.rank >= 2 ? 2 : 1));
  // the Terror
  if (hist(s) && terror(y) && inParis(g) && !g.prison && ageOf(s, p) >= 16) {
    const risk = g.cls === 'noble' ? 0.25 : g.career?.track === 'church' && p.flags.paRefractory ? 0.3 : g.cls === 'bourgeois' ? 0.05 : g.jacobin ? 0.02 : 0.015;
    if (rng.chance(risk)) {
      p.flags.paSuspect = 1;
      if (!survivesAll(s, p) && rng.chance(0.35)) { playerDies(s, 'The guillotine'); news(s, 'Arrested as a suspect, tried in twenty minutes by the Revolutionary Tribunal, and taken in the tumbril to the Place de la Révolution.', 'bad'); return g.news; }
      g.prison = 1795 - y; delete g.career; p.trade = occupation(s, p);
      news(s, 'The section’s commissioners came at night with a warrant: you are a suspect. You are in the prison of the Carmes, waiting.', 'bad');
    }
  }
  if (hist(s) && y === 1795 && g.jacobin && inParis(g) && rng.chance(0.15)) { g.prison = 1; news(s, 'The young men of the jeunesse dorée are hunting Jacobins with loaded canes. You have been arrested as a terrorist.', 'bad'); }
  if (rng.chance(0.04)) { g.hard = 1; news(s, rng.pick(['A hard winter: the Seine froze, and firewood is dearer than bread.', 'A wet summer and a poor harvest.', 'Smallpox in the quarter.']), 'bad'); }
  if (g.history === 'alternate') rollAlt(s);
  people(s, p);
  if (!p.alive) return g.news;
  chronicle(s, p);
  if (!p.alive) return g.news;
  if (ageOf(s, p) === 6 || ageOf(s, p) === 12) p.trade = occupation(s, p);
  rollEraEvents(s);
  checkAchievements(s);
  return g.news;
}

function yearMoney(s: GameState, p: Person): string {
  const g = PAS(s);
  const rng = R(s);
  const h = head(s, p);
  const house = household(s, h);
  const hh = house.reduce((n, x) => n + (ageOf(s, x) < 12 ? 0.4 : 1), 0);
  const notes: string[] = [];
  const H$ = hist(s);
  const y = s.year;
  const pl = H$ ? priceLevel(y) : 1;
  const lean = hard(s) ? 0.75 : 1;
  const unrest = H$ && [1789, 1795, 1830, 1848, 1870, 1871].includes(y) ? 0.8 : 1;
  let income = 0;
  let farm = 0;
  if (g.prison) notes.push('A year in prison.');
  else {
    if (g.trade && !studying(s) && ageOf(s, p) >= 12 && !g.career) {
      const t = PA_TRADE_BY_ID[g.trade.id]!;
      const earn = Math.round(LV(t.pay * (0.55 + g.trade.skill / 120) * (useCount(s, 'pa_work') ? 1.2 : 1)) * pl * (t.farm ? lean : unrest));
      pay(s, h, earn, 'Work', `A year as a ${t.name.toLowerCase()}`); income += earn;
      if (t.farm) farm = earn;
      g.trade.skill = Math.min(100, g.trade.skill + 1);
    }
    const r = careerRank(g);
    if (r && r.pay && !(g.career?.track === 'church' && H$ && churchesShut(y))) { const earn = Math.round(LV(r.pay) * pl); pay(s, h, earn, 'Work', `As ${r.title}`); income += earn; }
    if ((!r || r.pay === 0) && !g.trade && !studying(s) && ageOf(s, p) >= 16 && !elite(g) && !exiled(g)) { const earn = Math.round(LV(man(p) ? rng.int(180, 230) : rng.int(90, 120)) * pl * lean * unrest); pay(s, h, earn, 'Work', man(p) ? 'Day labour' : 'Sewing, washing and spinning'); income += earn; }
  }
  if (g.cls === 'noble' && !g.emigre) {
    const dues = H$ && y >= 1790 ? 0.6 : 1;
    const seized = H$ && terror(y) ? 0.5 : 1;
    const r2 = Math.round(LV(rng.int(12000, 18000)) * pl * lean * dues * seized);
    pay(s, h, r2, 'Property', H$ && y >= 1790 ? 'Rents from your lands (the feudal dues are gone)' : 'Rents and dues from your lands'); income += r2;
  }
  if (g.cls === 'bourgeois' && !g.trade && (!g.career || careerRank(g)?.pay === 0) && ageOf(s, p) >= 16) { const r2 = Math.round(LV(man(p) ? rng.int(800, 1200) : rng.int(600, 900)) * pl * (H$ && y >= 1793 && y <= 1797 ? 0.4 : 1)); pay(s, h, r2, 'Property', 'Your rentes'); income += r2; if (H$ && y >= 1793 && y <= 1797) notes.push('The rentes are paid in assignats, worth almost nothing.'); }
  const sp = person(s, h.spouseId);
  if (sp?.alive && ageOf(s, sp) >= 15 && ageOf(s, sp) <= 60 && g.cls !== 'noble' && !(g.cls === 'bourgeois' && !man(sp))) {
    const [lo, hi] = man(sp) ? (g.place === VILLAGE ? [200, 300] : ({ menu: [220, 280], artisan: [400, 600], bourgeois: [1000, 1800], peasant: [200, 300] } as Record<string, [number, number]>)[g.cls] ?? [220, 280]) : [80, 140];
    const add = Math.round(LV(rng.int(lo, hi)) * pl * lean); pay(s, h, add, 'Work', `${sp.first}’s ${man(sp) ? 'earnings' : 'washing and sewing'}`); income += add;
  }
  const kids = house.filter((x) => x !== p && ageOf(s, x) >= 12 && ageOf(s, x) < 16).length;
  if (kids && !elite(g)) { const m = Math.round(LV(60) * pl * kids); pay(s, h, m, 'Work', 'The older children’s earnings'); income += m; }
  let tax = 0;
  if (!exiled(g) && ageOf(s, h) >= 16) {
    tax = H$ && y < 1789 ? (g.place === VILLAGE ? Math.round(farm * 0.3) + LV(10) : g.cls === 'noble' ? LV(300) : g.cls === 'bourgeois' ? LV(120) : LV(8)) : Math.round(LV(g.cls === 'noble' ? 800 : g.cls === 'bourgeois' ? 150 : 6) * pl) + Math.round(farm * 0.12);
    pay(s, h, -tax, 'Tax', H$ && y < 1789 ? (g.place === VILLAGE ? 'The taille, the tithe and the lord’s dues' : g.cls === 'noble' ? 'The vingtième' : 'The capitation') : 'The contributions');
  }
  const bp = H$ ? bread(y) : 9.5;
  const food = 0.45 + 0.55 * (bp / 9.5);
  const keep = g.place === VILLAGE ? 0.75 : g.cls === 'menu' ? (H$ && y >= 1855 ? 1 : 0.9) : 1;
  const living = g.prison ? 0 : Math.round(LV((0.5 + hh * KEEP_ADULT * keep) * food) * pl + (g.cls === 'noble' ? LV(6000) * pl : g.cls === 'bourgeois' ? LV(man(h) ? 800 : 300) * pl : g.cls === 'artisan' && man(h) && g.trade ? LV(120) * pl : 0));
  if (living) pay(s, h, -living, 'Living', `Bread at ${bp} sous the loaf, wine, firewood, candles and rent for ${y}${g.cls === 'noble' ? ', and the household, the horses and the box at the Opéra' : g.cls === 'bourgeois' ? ', and a maid, books and the theatre' : g.cls === 'artisan' && man(h) && g.trade ? ', and the workshop' : ''}`);
  if (bp >= 13) notes.push(`Bread is ${bp} sous the four-pound loaf.`);
  if (hard(s)) notes.push('A hard year.');
  if (h.cash < 0) notes.push('We have pawned the sheets and the winter coats at the Mont-de-Piété.');
  for (const t of notes) log(s, t, 'neutral');
  return [`${y}: ${money(s, income)} came in; ${living ? `the household cost ${money(s, living + tax)}` : 'the prison feeds you, after a fashion'}.`, ...notes].join(' ');
}

function people(s: GameState, p: Person): void {
  const g = PAS(s);
  const rng = R(s);
  const y = s.year;
  const H$ = hist(s);
  const cholera = H$ && [1832, 1849, 1854].includes(y) && inParis(g) ? 1.7 : H$ && (y === 1795 || y === 1871) && inParis(g) ? 1.3 : 1;
  for (const o of Object.values(s.people)) {
    if (!o.alive || o.id === p.id || !parisian(o)) continue;
    const a = ageOf(s, o);
    const q = (a < 1 ? 0.2 : a < 5 ? 0.035 : a < 15 ? 0.005 : 0.008 * Math.exp(0.06 * (a - 20))) * cholera;
    const fam = p.rels[o.id] && ['parent', 'child', 'spouse', 'sibling'].includes(p.rels[o.id]!.kind);
    if (rng.chance(Math.min(0.6, q)) && !(fam && cheatOn(s, 'protectFamily'))) {
      o.alive = false; o.deathYear = y;
      o.deathCause = cholera > 1.5 ? 'Cholera' : a < 5 ? rng.pick(['Smallpox', 'Fever', 'Croup']) : a > 65 ? 'Old age' : rng.pick(['Consumption', 'Fever', 'Pleurisy', 'Smallpox', 'An apoplexy']);
      if (p.rels[o.id]) news(s, `${fullName(o)} died (${o.deathCause.toLowerCase()}).`, fam ? 'bad' : 'neutral');
      if (fam) stat(p, 'happiness', -12);
      if (fam && p.parents.includes(o.id) && o.cash > 0) { pay(s, p, o.cash, 'Inheritance', `From ${fullName(o)}`); o.cash = 0; }
    }
  }
  const sp = person(s, p.spouseId);
  const mother = p.gender === 'female' ? p : sp?.gender === 'female' ? sp : undefined;
  const father = mother === p ? sp : p;
  if (sp?.alive && mother && father && !g.prison && ageOf(s, mother) >= 16 && ageOf(s, mother) <= 42 && rng.chance(0.25)) {
    const kid = birth(s, { birthYear: y, parents: [father, mother], place: g.place, last: father.last, cls: g.cls, faith: g.faith });
    kid.sig = true; kid.trade = 'Child'; kid.flags.keep = 1;
    relate(s, p, kid, 'child', 'parent', 90, 90);
    relate(s, sp, kid, 'child', 'parent', 90, 90);
    news(s, `${kid.first} was born${g.cls === 'menu' || g.cls === 'artisan' ? ', and sent to a wet nurse in the country, as Paris babies are' : ''}.`, 'big');
    if (mother === p && !survivesAll(s, p) && rng.chance(0.012)) { playerDies(s, 'Childbed fever'); return; }
  }
  const age = ageOf(s, p);
  applyYearCheats(s, p);
  stat(p, 'health', ((86 - Math.max(0, age - 25) * 0.85) - p.stats.health) * 0.25);
  if (age > 30) stat(p, 'looks', -rng.float(0, 1.1));
  const q = (age < 1 ? 0.12 : age < 5 ? 0.025 : age < 15 ? 0.004 : 0.007 * Math.exp(0.06 * (age - 20))) * clamp(Math.exp((60 - p.stats.health) / 25), 0.4, 6) * cholera;
  if (!survivesAll(s, p) && (p.stats.health <= 0 || rng.chance(Math.min(0.6, q)))) { playerDies(s, cholera > 1.5 ? 'Cholera' : age > 65 ? 'Old age' : rng.pick(['Consumption', 'Fever', 'Pleurisy'])); return; }
  if (survivesAll(s, p) && p.stats.health <= 0) p.stats.health = 1;
}

function chronicle(s: GameState, p: Person): void {
  const g = PAS(s);
  if (!hist(s)) return;
  for (const c of PA_CHRONICLE) {
    if (c.y !== s.year || g.seen.includes(c.id)) continue;
    g.seen.push(c.id);
    news(s, c.text, c.tone);
    switch (c.fx) {
      case 'flour': g.hard = Math.max(g.hard ?? 0, 1); break;
      case 'guilds': if (g.trade?.id === 'journeyman' && (g.trade.skill >= 50)) news(s, 'You could open your own workshop now, without a mastership.', 'neutral'); break;
      case 'franc':
        for (const o of Object.values(s.people)) if (o.country === PA_C) o.country = PA_C2;
        break;
      case 'concordat': if (g.career?.track === 'church') news(s, 'The churches are open again, and you are paid by the State.', 'good'); break;
      case 'indemnity': if (p.flags.paEmigre || g.emigre || (g.cls === 'noble' && g.seen.includes('emigres'))) { const k = P$(s, 15000); pay(s, p, k, 'Inheritance', 'The émigrés’ indemnity'); news(s, `Your share of the billion for the émigrés: ${money(s, k)}.`, 'good'); } break;
      case 'haussmann': if (g.cls === 'menu' && inParis(g)) news(s, 'Your building is to come down for the new boulevard. You have moved out to Belleville, where the rents are cheaper and the air is better.', 'neutral'); break;
      case 'siege': if (inParis(g)) { g.hard = Math.max(g.hard ?? 0, 2); news(s, 'The siege: horse meat, then cat and rat. The butchers on the Boulevard Haussmann are selling the elephants from the zoo.', 'bad'); } break;
      case 'amnesty': if (g.prison) { delete g.prison; p.trade = occupation(s, p); news(s, 'The amnesty: you are free, and home.', 'big'); } break;
      default: break;
    }
  }
}

function rollAlt(s: GameState): void {
  const g = PAS(s);
  const rng = R(s);
  g.altWar ??= {};
  if (rng.chance(0.06)) g.altWar[s.year] = rng.pick(['Austria', 'Prussia', 'Britain', 'Spain', 'Russia']);
  for (const k of Object.keys(g.altWar)) if (Number(k) < s.year - 3) delete g.altWar[Number(k)];
}

/** Plain numbers for the screen. */
export function paView(s: GameState) {
  const g = PAS(s);
  const p = player(s);
  const w = warFor(s);
  const r = careerRank(g);
  return {
    year: yearLabel(s.year), ruler: rulerOf(s.year), cls: PA_CLASS_NAME[g.cls], faith: PA_FAITH_NAME[g.faith], place: placeName(s, g),
    bread: hist(s) ? bread(s.year) : 9.5, terror: hist(s) && terror(s.year), prison: g.prison, emigre: !!g.emigre, jacobin: !!g.jacobin, master: !!g.master,
    learned: !!g.learned, studying: g.studyUntil, standing: Math.round(g.standing), trade: g.trade ? { ...g.trade, name: PA_TRADE_BY_ID[g.trade.id]!.name } : undefined,
    career: r?.title, war: w ? { name: w.name, where: w.where } : undefined, rising: hist(s) ? RISINGS[s.year]?.name : undefined, hard: hard(s),
    campaigns: g.campaigns, services: g.services, risings: g.risings, news: g.news, purse: purse(s, p),
  };
}

export function paHeir(s: GameState, h: Person): void {
  const g = PAS(s);
  delete g.career; delete g.studyUntil; delete g.oldTrade; delete g.prison; delete g.jacobin; delete g.master;
  if (g.trade && PA_TRADE_BY_ID[g.trade.id]!.who === 'men' && !man(h)) delete g.trade;
  if (g.trade && PA_TRADE_BY_ID[g.trade.id]!.who === 'women' && man(h)) delete g.trade;
  if (g.trade && PA_TRADE_BY_ID[g.trade.id]!.learned) delete g.trade;
  if (!(elite(g) && man(h) && ageOf(s, h) >= 16)) delete g.learned;
  g.campaigns = 0; g.services = 0; g.risings = 0;
  g.standing = Math.round(g.standing * 0.7);
  h.trade = occupation(s, h);
}
ERA_HOOKS.paHeir = paHeir;
