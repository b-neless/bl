// New Kingdom Egypt: a life from 1350 BC, lived a year at a time, from Akhenaten's
// Aten and the city of Akhetaten, through the restoration, Seti and Ramesses the
// Great, Kadesh and the Hittite peace, the sea peoples, the tomb-builders' strike
// and the murder of Ramesses III, to the tomb-robbery trials and the end of the New
// Kingdom. Cut the kings' tombs in the Valley and carry cargoes on the river (both
// played as situations); go to war (played as situations); rise from scribe to
// vizier, from wab priest to High Priest of Amun, or from the ranks to general. The
// rules of the time apply: the Nile's flood decides the harvest; farmers are called
// up for the corvée; girls are not sent to the scribes' school; under Akhenaten
// Amun's temples are shut; tomb robbers are impaled. Prepare for eternity: a tomb,
// a coffin and a Book of the Dead. Deterministic: R(s) only.
import type { GameState, Person, Gender, ActiveShift } from '../types.js';
import type { EgState } from './egtypes.js';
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
  DBN, BC, EG_START, EG_C, THEBES, DEIR, VILLAGE, AMARNA, MEMPHIS, PIRAMESSE, EG_CLASS_NAME, EG_FAITH_NAME, rulerOf, atenYears, amunClosed, capital, EG_CHRONICLE, egWarIn,
  EG_TRADES, EG_TRADE_BY_ID, EG_TRACKS, priceLevel, KEEP_ADULT, SCHOOL, TOMB, COFFIN, BOOK,
  type EgClass, type EgFaith, type EgWar, type EgRank,
} from '../../content/egypt.js';

export function EGS(s: GameState): EgState { if (!s.egy) throw new Error('Not an Egyptian game'); return s.egy; }
export const yearLabel = (y: number): string => (y > 0 ? `AD ${y}` : `${1 - y} BC`);
const man = (p: Person) => p.gender === 'male';
const hist = (s: GameState) => EGS(s).history === 'historical';
export function careerRank(g: EgState): EgRank | undefined { return g.career ? EG_TRACKS[g.career.track][g.career.rank] : undefined; }
const theban = (g: EgState) => g.place === THEBES || g.place === DEIR;
const elite = (g: EgState) => g.cls === 'noble' || g.cls === 'priest' || g.cls === 'scribe';

const NAMES = {
  male: ['Amenmose', 'Ahmose', 'Thutmose', 'Ramose', 'Paneb', 'Sennedjem', 'Khabekhnet', 'Nakhtamun', 'Kha', 'Neferhotep', 'Hay', 'Pashedu', 'Ipuy', 'Huy', 'Penbuy', 'Amennakht', 'Djehutymose', 'Paser', 'Nebamun', 'Menna', 'Userhat', 'Nakht', 'Khonsu', 'Bakenkhonsu', 'Pentu', 'Mahu'],
  female: ['Iyneferti', 'Meritamun', 'Tiy', 'Henutmehyt', 'Baketamun', 'Mutemwia', 'Takhat', 'Hunero', 'Iuy', 'Nebettawy', 'Iset', 'Tuy', 'Naunakhte', 'Sitamun', 'Henutawy', 'Nefertari', 'Wiay', 'Renenutet', 'Mutnofret', 'Tamit'],
  atenMale: ['Ptahmay', 'Meryra', 'Panehesy', 'Ra-hotep'],
  atenFemale: ['Meritaten', 'Ankhesenpaaten', 'Neferneferuaten', 'Setepenra'],
};
const surname = (gender: Gender, father: string) => `${gender === 'male' ? 'son' : 'daughter'} of ${father}`;
function birth(s: GameState, o: { birthYear: number; gender?: Gender; parents?: Person[]; place: string; first?: string; father?: string; faith: EgFaith }): Person {
  const x = makePerson(s, { birthYear: o.birthYear, country: EG_C, city: o.place, wealthClass: 1, ...(o.parents ? { parents: o.parents } : {}), ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  if (!o.first) {
    const taken = takenNames(s, o.parents ?? []);
    const aten = o.faith === 'aten' && atenYears(o.birthYear) && R(s).chance(0.5);
    const base = x.gender === 'male' ? (aten ? NAMES.atenMale : NAMES.male) : (aten ? NAMES.atenFemale : NAMES.female);
    const pool = base.filter((n) => !taken.has(n));
    x.first = R(s).pick(pool.length ? pool : base);
  }
  const dad = o.parents?.find((q) => q.gender === 'male')?.first ?? o.father ?? R(s).pick(NAMES.male);
  x.last = surname(x.gender, dad);
  if (!o.parents?.length) { const rng = R(s); x.look.skin = rng.int(2, 4); x.look.hairColor = 0; x.look.eyes = rng.pick([0, 0, 1, 2]); }
  return x;
}
function distinct(s: GameState, x: Person, me: Person): void {
  if (x.first !== me.first) return;
  x.first = R(s).pick((x.gender === 'male' ? NAMES.male : NAMES.female).filter((n) => n !== me.first));
}

// ------------------------------------------------------------ a new life
export interface EgStart { seed?: number; first?: string; gender?: Gender; cls?: EgClass; start?: 'born' | 'youth' | 'adult'; history?: 'historical' | 'alternate' }
const START: Record<EgClass, { cash: number; standing: number; father: string; place: string }> = {
  farmer: { cash: 20, standing: 10, father: 'Farmer', place: VILLAGE },
  craftsman: { cash: 60, standing: 20, father: 'Stonecutter of the tomb', place: DEIR },
  scribe: { cash: 150, standing: 30, father: 'Scribe of the granary', place: THEBES },
  priest: { cash: 200, standing: 35, father: 'Wab priest of Amun', place: THEBES },
  noble: { cash: 3000, standing: 55, father: 'Fan-bearer on the king’s right hand', place: THEBES },
};

export function newEgGame(o: EgStart = {}): GameState {
  const seed = (o.seed ?? Math.floor(Math.random() * 2 ** 31)) >>> 0;
  const s = emptyState(seed, EG_START);
  s.era = 'egypt';
  const rng = R(s);
  const faith: EgFaith = 'amun';
  const cls: EgClass = o.cls ?? 'craftsman';
  const st = START[cls];
  const place = st.place;
  const myAge = o.start === 'born' ? 0 : o.start === 'adult' ? 20 : 16;
  const father = birth(s, { birthYear: EG_START - myAge - rng.int(22, 36), gender: 'male', place, faith });
  const mother = birth(s, { birthYear: EG_START - myAge - rng.int(16, 26), gender: 'female', place, faith });
  relate(s, father, mother, 'spouse', 'spouse', rng.int(40, 75)); father.spouseId = mother.id; mother.spouseId = father.id;
  const me = birth(s, { birthYear: EG_START - myAge, parents: [father, mother], place, faith, ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  s.playerId = me.id; me.wasPlayer = true; me.sig = true;
  relate(s, me, father, 'parent', 'child', 70, 80);
  relate(s, me, mother, 'parent', 'child', 80, 85);
  for (let i = 0; i < rng.int(1, 4); i++) {
    const sb = birth(s, { birthYear: Math.max(mother.birthYear + 15, EG_START - rng.int(Math.max(0, myAge - 8), myAge + 8)), parents: [father, mother], place, faith });
    if (ageOf(s, sb) < 0) continue;
    relate(s, me, sb, 'sibling', 'sibling', rng.int(45, 80)); sb.sig = true; sb.flags.keep = 1;
  }
  for (const x of [father, mother]) { x.sig = true; x.flags.keep = 1; }
  father.trade = st.father;
  mother.trade = cls === 'farmer' ? 'Farmer' : cls === 'priest' ? 'Chantress of Amun' : cls === 'noble' ? 'Lady of the house' : 'Weaver';
  const patron = birth(s, { birthYear: EG_START - rng.int(40, 58), gender: 'male', place, faith });
  patron.trade = cls === 'farmer' ? 'The scribe of the fields who measures your harvest' : cls === 'craftsman' ? 'The foreman of the gang' : cls === 'noble' ? 'A courtier, your father’s friend' : cls === 'priest' ? 'The Third Prophet of Amun' : 'The overseer of the granaries';
  distinct(s, patron, me);
  patron.sig = true; patron.flags.keep = 1; patron.cash = DBN(2000);
  relate(s, me, patron, 'boss', 'coworker', 40, 35);
  for (let i = 0; i < 5; i++) {
    const n = birth(s, { birthYear: EG_START - myAge - rng.int(-4, 10), place, faith });
    distinct(s, n, me);
    n.trade = ageOf(s, n) < 12 ? 'Child' : rng.pick(cls === 'farmer' ? ['Farmer', 'Farmer', 'Herdsman'] : cls === 'craftsman' ? ['Stonecutter of the tomb', 'Stonecutter of the tomb', 'Weaver', 'Water-carrier'] : ['Potter', 'Washerman', 'Brewer', 'Carpenter', 'Fisherman']);
    n.sig = true; n.flags.keep = 1;
    if (myAge >= 6) relate(s, me, n, 'friend', 'friend', rng.int(35, 65));
  }
  const adult = myAge >= 16;
  const tradeId = !adult ? undefined : man(me)
    ? ({ farmer: 'farmer', craftsman: 'stonecutter', scribe: 'scribe', priest: undefined, noble: undefined } as Record<EgClass, string | undefined>)[cls]
    : ({ farmer: 'farmer', craftsman: 'weaver', scribe: 'weaver', priest: 'chantress', noble: undefined } as Record<EgClass, string | undefined>)[cls];
  s.egy = {
    cls, faith, history: o.history ?? 'historical', place, standing: st.standing, campaigns: 0, seasons: 0, voyages: 0, seen: [], news: [],
    ...(tradeId ? { trade: { id: tradeId, skill: 30, since: EG_START } } : {}),
    ...(elite({ cls } as EgState) && adult && man(me) ? { learned: true } : {}),
    ...(cls === 'priest' && adult && man(me) ? { career: { track: 'temple' as const, rank: 0, since: EG_START } } : {}),
    ...(cls === 'noble' ? { tomb: true } : {}),
  };
  if (adult) me.cash = DBN(st.cash); else father.cash = DBN(st.cash);
  me.trade = occupation(s, me);
  log(s, `I was ${myAge ? `born ${myAge} years ago` : 'born'} ${place === VILLAGE ? 'in a village of mud-brick houses above the fields, in the Thebaid' : place === DEIR ? 'at Set Maat, the walled village of the tomb-builders on the west bank of Thebes' : 'in Thebes, the city of Amun'}. ${EG_CLASS_NAME[cls]}.`, 'big');
  if (myAge > 0) log(s, `It is ${yearLabel(s.year)}, in the reign of ${rulerOf(s.year)}. I am ${fullName(me)}, ${myAge} years old.`, 'neutral');
  chronicle(s, me);
  snapshot(s, 'year', `Start · ${yearLabel(s.year)}`);
  return s;
}

// ------------------------------------------------------------ helpers
function household(s: GameState, p: Person): Person[] {
  const out = [p];
  const sp = person(s, p.spouseId);
  if (sp?.alive) out.push(sp);
  for (const id of p.children) { const c = person(s, id); if (c?.alive && ageOf(s, c) < 16) out.push(c); }
  for (const id of p.parents) { const c = person(s, id); if (c?.alive && ageOf(s, c) >= 55) out.push(c); }
  return out;
}
function supported(s: GameState, p: Person): boolean { return ageOf(s, p) < 16 && p.parents.some((id) => person(s, id)?.alive); }
function head(s: GameState, p: Person): Person { if (!supported(s, p)) return p; return p.parents.map((id) => person(s, id)).find((x) => x?.alive) ?? p; }
function spend(s: GameState, p: Person, f: number, what: string): void { const h = head(s, p); if (h === p) pay(s, p, -f, 'Living', what); else h.cash -= f; }
function purse(s: GameState, p: Person): number { return head(s, p).cash; }
function news(s: GameState, t: string, tone: 'good' | 'bad' | 'neutral' | 'big' = 'neutral'): void { log(s, t, tone); EGS(s).news.push(t); }
const P$ = (s: GameState, n: number) => Math.round(DBN(n) * (hist(s) ? priceLevel(s.year) : 1));
const studying = (s: GameState) => { const u = EGS(s).studyUntil; return u !== undefined && u > s.year; };
export function placeName(_s: GameState, g: EgState): string { return g.place; }
export function occupation(s: GameState, p: Person): string {
  const g = EGS(s);
  const age = ageOf(s, p);
  if (g.quarry) return 'A convict in the quarries';
  if (age < 6) return 'Child';
  if (age < 10) return man(p) ? 'A boy' : 'A girl';
  if (studying(s)) return 'Pupil at the scribes’ school';
  const r = careerRank(g);
  if (r) return r.title;
  if (g.trade) return EG_TRADE_BY_ID[g.trade.id]!.name;
  if (g.cls === 'noble') return man(p) ? 'A nobleman' : 'Lady of the house';
  if (!man(p)) return 'Lady of the house';
  return 'Labourer';
}
export function warFor(s: GameState, y = s.year): EgWar | undefined {
  const g = EGS(s);
  const navy = g.career?.track === 'navy';
  if (g.history === 'historical') return egWarIn(y, navy);
  const c = g.altWar?.[y];
  return c ? { id: `alt${y}`, from: y, to: y, name: `War with ${c}`, where: c, card: 'alt', won: true } : undefined;
}
const hard = (s: GameState) => (EGS(s).hard ?? 0) > 0;
/** Where the king can be seen: the Window of Appearances at the capital (or at Thebes for the festivals). */
const atCourt = (s: GameState, g: EgState) => g.place === (hist(s) ? capital(s.year) : MEMPHIS) || (g.place === THEBES && !(hist(s) && atenYears(s.year)));
function eternal(s: GameState, p: Person): void {
  const g = EGS(s);
  if (g.tomb && g.coffin && g.book && !p.flags.egJustified) { p.flags.egJustified = 1; news(s, 'Your tomb is ready, your coffin is painted and your Book of the Dead is written. When your heart is weighed against the feather of Maat, you will be ready.', 'big'); }
}

// ------------------------------------------------------------ actions
export interface EgAction { id: string; label: string; group: string; locked?: string; hint?: string }
export function egActions(s: GameState, p: Person): EgAction[] {
  const out: EgAction[] = [];
  const add = (id: string, label: string, group: string, locked?: string, hint?: string) => out.push({ id, label, group, ...(locked ? { locked } : {}), ...(hint ? { hint } : {}) });
  if (!p.alive) return out;
  const g = EGS(s);
  const age = ageOf(s, p);
  const y = s.year;
  if (s.shift?.kind === 'tomb' || s.shift?.kind === 'barge' || s.shift?.kind === 'mesha') { add('e_continue', s.shift.kind === 'tomb' ? 'Back to the tomb' : s.shift.kind === 'barge' ? 'Back on the boat' : 'Back to the war', 'Now'); return out; }
  const once = (k: string, n = 1) => (useCount(s, k) >= n ? 'Done this year.' : undefined);
  const cash = purse(s, p);
  if (g.quarry) {
    add('e_haul', 'Haul stone in the quarry', 'The quarries', once('e_haul'), `Years left: ${g.quarry}.`);
    add('e_escape', 'Run away into the desert', 'The quarries', once('e_escape'), 'The desert police track runaways, and the desert kills the rest.');
    return out;
  }
  const W = 'Work';
  if (age < 6) add('e_play', 'Play in the lane', W, once('e_play', 2));
  else if (age < 10) {
    add('e_chores', g.place === VILLAGE ? 'Scare birds off the ripening barley' : 'Carry water and bread for the household', W, once('e_chores'));
  }
  if (age >= 6 && age < 16 && !g.learned && !studying(s)) add('e_school', `Go to the scribes’ school (${money(s, P$(s, SCHOOL))})`, W, !man(p) ? 'Girls are not sent to the scribes’ school.' : cash < P$(s, SCHOOL) ? `You need ${money(s, P$(s, SCHOOL))}.` : undefined, '“Be a scribe! It saves you from toil”: the signs, the Satire of the Trades copied on flakes of limestone, and the stick.');
  if (studying(s)) add('e_study', 'Copy the classics onto a flake of limestone', W, once('e_study'), `Until ${yearLabel(g.studyUntil!)}.`);
  else if (age >= 10) {
    const r = careerRank(g);
    if (g.trade && !r) {
      const t = EG_TRADE_BY_ID[g.trade.id]!;
      add('e_work', `Work every hour as a ${t.name.toLowerCase()} (skill ${Math.round(g.trade.skill)})`, W, once('e_work'), 'More grain and skill, at a cost to your health.');
      if (t.kind === 'tomb') add('e_tomb', 'Go up to the Valley for a season in the tomb', W, once('e_tomb') ?? (g.place === DEIR ? undefined : 'The gang lives at Set Maat.'), `Seasons in the Valley: ${g.seasons}.`);
      if (t.kind === 'barge') add('e_barge', t.id === 'shuty' ? 'Take a cargo for the estate of Amun' : 'Take a cargo down the river', W, once('e_barge'), `Voyages: ${g.voyages}.`);
      add('e_quit', 'Give up your work', W);
    } else if (!r && age >= 12) {
      for (const t of EG_TRADES) {
        const lock = t.farm && g.place !== VILLAGE ? 'Only in a farming village.' : t.deir && g.place !== DEIR ? 'Only for the gang of the tomb, at Set Maat.' : t.who === 'men' && !man(p) ? (g.cls === 'noble' ? 'Not for a lady.' : 'Men’s work.') : t.who === 'women' && man(p) ? 'Women’s work.'
          : t.cls && !t.cls.includes(g.cls) ? 'Only for families of the temple and the court.' : t.learned && !g.learned ? 'You need to read and write.' : t.min && p.stats.smarts < t.min ? `Needs smarts ${t.min}.` : g.cls === 'noble' && t.pay < 100 ? 'Beneath your family.' : undefined;
        add(`e_trade:${t.id}`, `Take up work: ${t.name.toLowerCase()}`, 'Find work', lock, t.desc);
      }
    }
  }
  // --- moving
  const G = 'Moving';
  if (age >= 16) {
    const move = once('e_moveyear');
    if (g.place !== THEBES) add('e_tothebes', 'Go to Thebes', G, move, 'Karnak, the harbour, the markets, and a hundred thousand people.');
    if (g.place === THEBES || g.place === DEIR) add('e_tovillage', 'Go back to the land', G, move ?? (g.cls === 'farmer' || g.cls === 'craftsman' ? undefined : 'Your family has no land to farm.'));
    if (g.place === THEBES) add('e_todeir', 'Join the gang of the tomb at Set Maat', G, move ?? (!man(p) ? 'The gang is men; their wives come with them.' : g.cls === 'craftsman' || g.standing >= 25 ? undefined : 'The gang takes its own sons — or men the foreman knows (standing 25).'), 'The walled village behind the hill, the Valley of the Kings, and the king’s rations.');
    if (hist(s) && atenYears(y) && g.place !== AMARNA) add('e_toamarna', 'Go to Akhetaten, the new city of the Aten', G, move, 'The city is going up in the desert: palaces, open-air temples, and work for everyone.');
    if (!atenYears(y) || !hist(s)) {
      const cap = hist(s) ? capital(y) : MEMPHIS;
      if (g.place !== cap && cap !== AMARNA) add(cap === PIRAMESSE ? 'e_topiramesse' : 'e_tomemphis', `Go north to ${cap}`, G, move, cap === PIRAMESSE ? 'The king’s new city in the Delta: the court, the chariot works and the army.' : 'The old capital: the court, the temple of Ptah, the harbour of Perunefer.');
    }
  }
  // --- careers
  const C = 'Careers';
  const r = careerRank(g);
  if (g.career && r) {
    const t = g.career.track;
    const next = EG_TRACKS[t][g.career.rank + 1];
    if (next && ((t !== 'army' && t !== 'navy') || g.career.rank >= 2)) add('e_promote', `Seek promotion: ${next.title}`, C, once('e_promote') ?? (y - g.career.since < (t === 'army' || t === 'navy' ? 2 : t === 'medjay' ? 3 : 5) ? `You have been ${r.title.toLowerCase()} only since ${yearLabel(g.career.since)}.` : undefined) ?? (t === 'temple' && hist(s) && amunClosed(y) ? 'The temples of Amun are shut.' : undefined) ?? ((t === 'scribe' || t === 'temple') && !g.learned ? 'You need to read and write.' : undefined) ?? (g.standing < next.standing ? `You need standing ${next.standing}.` : next.smarts && p.stats.smarts < next.smarts ? `Needs smarts ${next.smarts}.` : undefined));
    add('e_leavecareer', t === 'army' || t === 'navy' ? 'Leave the army' : t === 'temple' ? 'Leave the temple' : t === 'medjay' ? 'Leave the Medjay' : 'Leave the office', C, (t === 'army' || t === 'navy') && g.career.until && g.career.until > y ? `You serve until ${yearLabel(g.career.until)}.` : (t === 'army' || t === 'navy') && warFor(s) ? 'Not in wartime.' : undefined);
  } else if (age >= 16) {
    add('e_scribecareer', 'Enter the office of the granary as a scribe', C, !man(p) ? 'Women do not hold office.' : !g.learned ? 'You need to read and write.' : undefined, 'Measuring harvests, counting cattle, writing the reports — “the scribe is the one who directs the work of everyone”.');
    add('e_temple', 'Become a wab priest of Amun', C, !man(p) ? 'Women serve as chantresses, not priests.' : hist(s) && amunClosed(y) ? 'The temples of Amun are shut.' : g.faith === 'aten' && hist(s) && !atenYears(y) ? 'Not a servant of the heretic.' : g.cls !== 'priest' && g.cls !== 'noble' && g.standing < 25 ? 'The temple takes priests’ sons — or men of standing 25.' : undefined, 'Shaved head and body, linen only, and a month’s service in four: washing, feeding and clothing the god.');
    add('e_army', g.cls === 'noble' ? 'Take the reins of a chariot' : 'Join the army', C, !man(p) ? 'Women did not serve.' : age > 40 ? 'Too old.' : undefined, g.cls === 'noble' ? 'Two horses, a light chariot, a shield-bearer and a bow: a charioteer of the king.' : 'A shield, a spear or a bow, and rations — and a share of the plunder.');
    add('e_navy', 'Join the fleet', C, !man(p) ? 'Women did not serve.' : age > 40 ? 'Too old.' : undefined, 'Rowing the king’s warships and fighting from their decks.');
    if (theban(g)) add('e_medjay', 'Join the Medjay of the west bank', C, !man(p) ? 'Women did not serve.' : age > 40 ? 'Too old.' : undefined, 'The desert police: guarding the Valley of the Kings, and chasing robbers.');
  }
  const w = warFor(s);
  if ((g.career?.track === 'army' || g.career?.track === 'navy') && w) add('e_campaign', `Go to war: ${w.where}`, 'War', useCount(s, 'e_campaign') ? 'You have fought this year.' : undefined);
  else if (g.career?.track === 'army' || g.career?.track === 'navy') add('e_drill', g.career.track === 'navy' ? 'Row in the war galleys' : 'Drill with bow and chariot', 'War', once('e_drill'));
  // --- the court
  if (age >= 16 && atCourt(s, g) && (g.career || g.cls === 'noble')) add('e_window', 'Stand below the Window of Appearances', 'The court', once('e_window') ?? (g.standing < 40 ? 'You need standing 40 to be called forward.' : undefined), 'The king rewards the loyal with gold collars thrown from the window: the gold of honour.');
  // --- the gods
  const F = 'The gods';
  add('e_shrine', 'Offer to Bes and Taweret at the household shrine', F, once('e_shrine'));
  if (theban(g)) add('e_oracle', 'Ask the oracle of the god Amenhotep', F, once('e_oracle'), 'The god’s statue is carried out on a litter: it nods forward for yes, and draws back for no.');
  if (theban(g)) add('e_opet', 'Follow the barque of Amun at the Opet festival', F, once('e_opet') ?? (hist(s) && amunClosed(y) ? 'There is no Opet festival while the temples are shut.' : undefined), 'The god sails from Karnak to Luxor, and the whole city follows: bread, beer and the god’s oracle for twenty-four days.');
  if (hist(s) && atenYears(y) && g.faith === 'amun') add('e_aten', 'Worship the Aten', F, undefined, 'The disc of the sun, whose rays end in hands — and the king and queen as the only way to it.');
  if (g.faith === 'aten' && (!hist(s) || !atenYears(y))) add('e_amun', 'Return to Amun', F, undefined, 'Like everyone else, quietly.');
  // --- eternity
  const E = 'Eternity';
  if (age >= 25) {
    const tombCost = g.place === DEIR ? Math.round(TOMB / 4) : TOMB;
    if (!g.tomb) add('e_buildtomb', `Have your tomb cut and painted (${money(s, P$(s, tombCost))})`, E, cash < P$(s, tombCost) ? `You need ${money(s, P$(s, tombCost))}.` : undefined, g.place === DEIR ? 'Your workmates will cut it in the hill above the village, in their days off.' : 'A chapel in the hill, painted with your life, and a shaft to the burial chamber.');
    if (!g.coffin) add('e_coffin', `Buy a coffin (${money(s, P$(s, COFFIN))})`, E, cash < P$(s, COFFIN) ? `You need ${money(s, P$(s, COFFIN))}.` : undefined, 'Sycamore, plastered and painted, with your face on the lid.');
    if (!g.book) add('e_book', `Buy a Book of the Dead (${money(s, P$(s, BOOK))})`, E, cash < P$(s, BOOK) ? `You need ${money(s, P$(s, BOOK))}.` : undefined, 'A papyrus of spells for the journey: a scribe writes your name in the gaps.');
  }
  // --- the town
  const T = 'The town';
  if (g.place === VILLAGE) add('e_market', 'Barter at the riverbank market', T, once('e_market'));
  else add('e_beer', 'Drink at the beer house', T, once('e_beer'));
  add('e_senet', 'Play senet', T, once('e_senet'));
  if (age >= 16 && elite(g)) add('e_marsh', 'Hunt birds in the marshes with a throwstick', T, once('e_marsh'));
  if (age >= 16 && theban(g)) add('e_valley', 'Feast at the family tombs: the Beautiful Festival of the Valley', T, once('e_valley'));
  if (age >= 16 && man(p) && theban(g) && g.career?.track !== 'medjay') add('e_rob', 'Break into a tomb in the Valley at night', T, once('e_rob'), 'Gold, and the stick, and the stake.');
  // --- home
  const H = 'Home & family';
  if (age >= 14 && !p.spouseId) add('e_marry', 'Marry', H, once('e_marry'));
  return out;
}

export function egAct(s: GameState, p: Person, id: string): string {
  const a = egActions(s, p).find((x) => x.id === id);
  if (!a) return 'Not now.';
  if (a.locked) return a.locked;
  const g = EGS(s);
  const rng = R(s);
  const [verb, arg] = id.split(':');
  switch (verb) {
    case 'e_continue': return 'CONTINUE';
    case 'e_haul': use(s, 'e_haul'); stat(p, 'health', -4); ext(p, 'fitness', 2); return 'Dragging blocks on a sledge, with a man pouring water on the sand in front of it.';
    case 'e_escape': {
      use(s, 'e_escape');
      if (rng.chance(0.3)) { delete g.quarry; g.place = VILLAGE; p.city = g.place; delete g.trade; p.trade = occupation(s, p); g.standing = clamp(g.standing - 10); return 'Three nights across the desert, and then a village where nobody knew your face. You are free — and nobody.'; }
      if (!survivesAll(s, p) && rng.chance(0.25)) { playerDies(s, 'Thirst, in the desert'); return 'The desert.'; }
      g.quarry = (g.quarry ?? 0) + 2; stat(p, 'health', -10); return 'The Medjay brought you back with a rope round your neck. Two more years.';
    }
    case 'e_play': use(s, 'e_play'); stat(p, 'happiness', 3); return rng.pick(['You played tug-of-war and leapfrog in the lane.', 'You made a crocodile out of mud and frightened your sister with it.', 'You played with a wooden horse on wheels.']);
    case 'e_chores': use(s, 'e_chores'); ext(p, 'fitness', 2); return g.place === VILLAGE ? 'Sling stones at the sparrows all day.' : 'Water from the well, two jars on a yoke.';
    case 'e_school': spend(s, p, P$(s, SCHOOL), 'The scribes’ school'); g.studyUntil = s.year + (ageOf(s, p) < 12 ? 6 : 4); p.trade = occupation(s, p); return 'The school: a reed brush, a palette of red and black ink, a flake of limestone, and “a boy’s ear is on his back: he listens when he is beaten”.';
    case 'e_study': use(s, 'e_study'); stat(p, 'smarts', 4); return rng.pick(['The Instruction of Amenemope, copied badly, with your teacher’s corrections in red.', 'Lists: of birds, of fish, of towns, of the names of the gods.', 'A model letter to your superior, full of compliments.']);
    case 'e_trade': { const t = EG_TRADE_BY_ID[arg!]!; g.trade = { id: t.id, skill: 15, since: s.year }; p.trade = t.name; return `You have taken up work: ${t.name.toLowerCase()}. ${t.desc}`; }
    case 'e_work': use(s, 'e_work'); stat(p, 'health', -3); g.trade!.skill = Math.min(100, g.trade!.skill + 4); return 'From before dawn until the heat stops you, and again in the evening.';
    case 'e_quit': delete g.trade; p.trade = occupation(s, p); return 'You have given it up.';
    case 'e_tomb': use(s, 'e_tomb'); return startShift(s, p, 'tomb');
    case 'e_barge': use(s, 'e_barge'); return startShift(s, p, 'barge');
    case 'e_tothebes': moveTo(s, p, THEBES); return 'Thebes: the pylons of Karnak, the harbour full of boats, and the smell of bread, beer and the river.';
    case 'e_tovillage': moveTo(s, p, VILLAGE); g.trade = { id: 'farmer', skill: 20, since: s.year }; p.trade = occupation(s, p); return 'Back to the land: the fields, the canals, and the tax scribes.';
    case 'e_todeir': moveTo(s, p, DEIR); g.trade = { id: 'stonecutter', skill: g.oldTrade?.id === 'stonecutter' ? g.oldTrade.skill : 15, since: s.year }; delete g.career; p.trade = occupation(s, p); return 'The foreman has taken you on. A house in the walled village, the path over the hill to the Valley, and the king’s grain every month.';
    case 'e_toamarna': moveTo(s, p, AMARNA); p.flags.egAten = 1; return 'Akhetaten: a city built in two years on empty desert, with temples open to the sky and the king driving his chariot down the royal road every morning.';
    case 'e_tomemphis': moveTo(s, p, MEMPHIS); return 'Memphis: white walls, the temple of Ptah, and the dockyards of Perunefer.';
    case 'e_topiramesse': moveTo(s, p, PIRAMESSE); return 'Pi-Ramesses: blue-glazed tiles on the palace, the stables of the chariotry, and the king’s statues everywhere.';
    case 'e_scribecareer': g.career = { track: 'scribe', rank: 0, since: s.year }; delete g.trade; p.trade = occupation(s, p); return 'A palette, a seat at the granary, and a superior who reads everything you write.';
    case 'e_temple': g.career = { track: 'temple', rank: 0, since: s.year }; delete g.trade; p.trade = occupation(s, p); return 'Shaved from head to foot, washed in the sacred lake: you are a wab — a pure one.';
    case 'e_army': g.oldTrade = g.trade; delete g.trade; g.career = { track: 'army', rank: g.cls === 'noble' ? 2 : 0, since: s.year, until: s.year + 4 }; p.trade = occupation(s, p); return g.cls === 'noble' ? 'A chariot of your own, and a charioteer’s collar.' : 'A shield of cowhide, a spear, and a sergeant.';
    case 'e_navy': g.oldTrade = g.trade; delete g.trade; g.career = { track: 'navy', rank: g.cls === 'noble' ? 2 : 0, since: s.year, until: s.year + 4 }; p.trade = occupation(s, p); return 'An oar on a war galley, and a song to row by.';
    case 'e_medjay': g.oldTrade = g.trade; delete g.trade; g.career = { track: 'medjay', rank: 0, since: s.year }; p.trade = occupation(s, p); return 'A staff, a dog, and the desert paths round the Valley.';
    case 'e_promote': return promote(s, p);
    case 'e_leavecareer': { const was = g.career?.track; delete g.career; if ((was === 'army' || was === 'navy' || was === 'medjay') && g.oldTrade) { g.trade = g.oldTrade; delete g.oldTrade; } p.trade = occupation(s, p); return 'You have left.'; }
    case 'e_campaign': return startCampaign(s, p);
    case 'e_drill': use(s, 'e_drill'); ext(p, 'fitness', 3); p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 2); return g.career?.track === 'navy' ? 'Rowing in time to the drum, up and down the river.' : 'Shooting at a copper target from a moving chariot.';
    case 'e_window': {
      use(s, 'e_window');
      if (rng.chance(clamp(0.12 + (g.standing - 40) / 200, 0.1, 0.4))) { p.flags.egGold = (p.flags.egGold ?? 0) + 1; g.standing = clamp(g.standing + 6); const gift = P$(s, 100); pay(s, p, gift, 'Gifts', 'The gold of honour'); return `You were called forward. From the window, ${rulerOf(s.year)} threw down collars of gold, and the scribes wrote your name: the gold of honour, worth ${money(s, gift)}.`; }
      return 'You stood in the crowd of courtiers below the window, and bowed to the ground. The king did not look your way.';
    }
    case 'e_shrine': use(s, 'e_shrine'); ext(p, 'stress', -3); stat(p, 'happiness', 2); return 'Bread and a little beer for Bes, who frightens off demons, and Taweret, who watches over childbirth.';
    case 'e_oracle': {
      use(s, 'e_oracle');
      const q = rng.pick(['whether your neighbour stole your cloak', 'whether you should marry', 'whether the donkey you bought is sound', 'whether you will be well again']);
      return `You asked the god ${q}. ${rng.chance(0.5) ? 'The litter dipped forward: yes.' : 'The litter drew back: no.'}`;
    }
    case 'e_opet': use(s, 'e_opet'); stat(p, 'happiness', 5); return 'The barque of Amun on the shoulders of the priests, then on the river, towed to Luxor, with acrobats, Nubian drummers, and free bread and beer for everyone.';
    case 'e_aten': g.faith = 'aten'; if (atCourt(s, g) || g.place === AMARNA) g.standing = clamp(g.standing + 3); return 'You bowed to the sun disc and sang the king’s hymn: “How manifold are your works! They are hidden from the face of man.”';
    case 'e_amun': g.faith = 'amun'; return 'You went back to Amun, like everyone else, and do not mention the years at Akhetaten.';
    case 'e_buildtomb': { const cost = P$(s, g.place === DEIR ? Math.round(TOMB / 4) : TOMB); spend(s, p, cost, 'Your tomb'); g.tomb = true; eternal(s, p); return g.place === DEIR ? 'Your workmates have cut a small tomb above the village, with a little pyramid on top, and painted it with you and your wife in the fields of the blessed.' : 'A chapel in the hill, painted with banquets and harvests, and the shaft to the burial chamber.'; }
    case 'e_coffin': spend(s, p, P$(s, COFFIN), 'A coffin'); g.coffin = true; eternal(s, p); return 'A coffin of sycamore, with your face painted on the lid, smiling.';
    case 'e_book': spend(s, p, P$(s, BOOK), 'A Book of the Dead'); g.book = true; eternal(s, p); return 'A roll of papyrus: the spells for coming forth by day, the negative confession — “I have not stolen, I have not killed, I have not made anyone weep” — and your name in the gaps.';
    case 'e_market': use(s, 'e_market'); stat(p, 'happiness', 2); return 'A jar of oil for a pair of sandals, a basket of fish for a loaf: everything priced in deben, though no one has any.';
    case 'e_beer': use(s, 'e_beer'); stat(p, 'happiness', 3); return rng.pick(['Thick beer through a straw, and a harpist singing that life is short.', 'You drank too much, and woke up on the floor.', 'Beer, onions and a long argument about the foreman.']);
    case 'e_senet': use(s, 'e_senet'); stat(p, 'happiness', 2); stat(p, 'smarts', 1); return rng.pick(['Senet in the shade: you got all your pieces off the board first.', 'Senet with your neighbour. He cheated, and you let him.']);
    case 'e_marsh': use(s, 'e_marsh'); stat(p, 'happiness', 4); return 'A papyrus skiff in the marshes, a throwstick, a trained cat, and the birds rising in clouds.';
    case 'e_valley': use(s, 'e_valley'); stat(p, 'happiness', 4); return 'The barque of Amun crossed to the west bank, and the families feasted all night at their ancestors’ tombs, drunk, among the dead.';
    case 'e_rob': return rob(s, p);
    case 'e_marry': return marry(s, p);
    default: return 'Not now.';
  }
}

function moveTo(s: GameState, p: Person, place: string): void {
  const g = EGS(s);
  use(s, 'e_moveyear');
  g.place = place; p.city = place;
  if (g.trade && EG_TRADE_BY_ID[g.trade.id]!.farm && place !== VILLAGE) delete g.trade;
  if (g.trade && EG_TRADE_BY_ID[g.trade.id]!.deir && place !== DEIR) { g.oldTrade = g.trade; delete g.trade; }
  if (g.career?.track === 'medjay' && place !== THEBES && place !== DEIR) delete g.career;
  p.trade = occupation(s, p);
}

function rob(s: GameState, p: Person): string {
  const g = EGS(s);
  const rng = R(s);
  use(s, 'e_rob');
  const guarded = hist(s) && s.year < BC(1150) ? 0.3 : 0.15;
  if (rng.chance(guarded)) {
    if (!survivesAll(s, p) && rng.chance(0.5)) { playerDies(s, 'Impaled for robbing a tomb'); return 'They beat you on the feet until you confessed, and then they put you on the stake.'; }
    g.quarry = 4; delete g.career; p.trade = occupation(s, p); g.standing = clamp(g.standing - 20);
    return 'The Medjay caught you in the shaft with a lamp. You were beaten with the stick and sent to the quarries for four years.';
  }
  if (rng.chance(0.45)) return 'Someone had been there before you, long ago. Smashed pots, a torn shroud, and nothing else.';
  const gold = P$(s, rng.int(150, 600));
  pay(s, p, gold, 'Gifts', 'Gold from a tomb');
  p.flags.egRobber = (p.flags.egRobber ?? 0) + 1;
  ext(p, 'stress', 6);
  return `Through the rock, past the plaster seal, into the dark: gold on the coffin, amulets in the wrappings. You stripped them and burned the rest. ${money(s, gold)} in gold, to be melted down quietly.`;
}

function promote(s: GameState, p: Person): string {
  const g = EGS(s);
  const rng = R(s);
  use(s, 'e_promote');
  const t = g.career!.track;
  const next = EG_TRACKS[t][g.career!.rank + 1]!;
  const chance = clamp(0.3 + (g.standing - next.standing) / 60 + (p.stats.smarts - (next.smarts ?? 40)) / 150 + (g.cls === 'noble' ? 0.08 : 0), 0.06, 0.75);
  if (!rng.chance(chance)) { g.standing = clamp(g.standing - 1); return 'Somebody else got it — somebody’s son.'; }
  g.career!.rank += 1; g.career!.since = s.year; delete g.career!.until;
  g.standing = clamp(g.standing + 5);
  p.trade = occupation(s, p);
  if (next.id === 'vizier') { p.flags.egVizier = 1; ext(p, 'fame', 15); addFact(s, p.id, 'fame', 'was Vizier of Egypt', true, [], 9); }
  if (next.id === 'hpa') { p.flags.egHPA = 1; ext(p, 'fame', 15); addFact(s, p.id, 'fame', 'was High Priest of Amun', true, [], 9); }
  if (next.id === 'general') { ext(p, 'fame', 12); addFact(s, p.id, 'fame', 'was Great Overseer of the Army', true, [], 8); }
  log(s, `I became ${next.title}.`, 'big');
  return next.id === 'vizier' ? 'You are Vizier: every morning the reports of the whole land are read to you, and you report to the king alone.' : `You are ${next.title} now.`;
}

function marry(s: GameState, p: Person): string {
  const g = EGS(s);
  const rng = R(s);
  use(s, 'e_marry');
  const sp = birth(s, { birthYear: s.year - (man(p) ? rng.int(14, 22) : rng.int(18, 30)), gender: man(p) ? 'female' : 'male', place: g.place, faith: g.faith });
  sp.sig = true; sp.flags.keep = 1;
  sp.trade = man(p) ? (g.place === VILLAGE ? 'Farmer' : g.cls === 'noble' ? 'Lady of the house' : g.cls === 'priest' ? 'Chantress of Amun' : rng.pick(['Weaver', 'Brewer', 'Lady of the house'])) : g.cls === 'noble' ? 'Fan-bearer' : g.place === DEIR ? 'Stonecutter of the tomb' : g.place === VILLAGE ? 'Farmer' : rng.pick(['Potter', 'Carpenter', 'Fisherman', 'Washerman', 'Scribe']);
  relate(s, p, sp, 'spouse', 'spouse', rng.int(35, 70), rng.int(35, 70)); p.spouseId = sp.id; sp.spouseId = p.id;
  spend(s, p, P$(s, g.cls === 'noble' ? 200 : elite(g) ? 30 : 5), 'Setting up house');
  stat(p, 'happiness', 5);
  return `You married ${fullName(sp)}. There was no ceremony: ${man(p) ? 'she moved into your house' : 'you moved into his house'}, and a scribe wrote down what each of you brought — a wife keeps hers, and a third of what you make together, if you ever part.`;
}

// ------------------------------------------------------------ the tomb and the river (played as situations)
function startShift(s: GameState, p: Person, kind: 'tomb' | 'barge'): string {
  const g = EGS(s);
  const rng = R(s);
  const deck = kind === 'tomb' ? 'eg_tomb' : 'eg_barge';
  const cards = rng.shuffle([...deckCards(s, deck)]).slice(0, 3).map((c) => c.id);
  const names = shiftNames(s, p);
  names.boss = kind === 'tomb' ? 'the foreman of the gang' : g.trade?.id === 'shuty' ? 'the steward of the estate of Amun' : 'the captain of the boat';
  const punt = hist(s) && g.trade?.id === 'shuty' && s.year >= BC(1175) && s.year <= BC(1168);
  s.shift = {
    kind, track: g.trade?.id ?? kind, decks: [deck], cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + (g.trade?.skill ?? 0) / 2 + (kind === 'tomb' ? g.seasons : g.voyages * 2))),
    camp: { id: `${kind}${s.year}`, name: kind === 'tomb' ? `The tomb of ${rulerOf(s.year)}` : punt ? 'The voyage to Punt' : 'A cargo on the river', where: kind === 'tomb' ? 'the Valley of the Kings' : punt ? 'Punt' : 'the river', days: 1, kind, won: true, role: 'soldier', how: 'volunteer', valour: 0, plunder: 0, ransom: 0 },
  };
  return kind === 'tomb' ? 'TOMB' : 'BARGE';
}
function finishWork(s: GameState, p: Person, sh: ActiveShift): string {
  const g = EGS(s);
  const camp = sh.camp!;
  if (camp.fell || p.stats.health <= 0) {
    if (survivesAll(s, p)) p.stats.health = Math.max(15, p.stats.health);
    else { playerDies(s, sh.kind === 'tomb' ? 'A rockfall in the Valley of the Kings' : 'Drowned in the river'); return sh.kind === 'tomb' ? 'The ceiling of the corridor came down.' : 'The boat went over in the wind, and the river took you.'; }
  }
  if (sh.kind === 'tomb') {
    g.seasons += 1;
    if (g.trade) g.trade.skill = Math.min(100, g.trade.skill + 1 + camp.valour);
    const extra = Math.round(P$(s, 6) * (0.5 + camp.valour / 2));
    pay(s, p, extra, 'Work', 'Extra rations from the foreman');
    if (g.seasons >= 10) p.flags.egTombBuilder = 1;
    g.standing = clamp(g.standing + (camp.valour >= 3 ? 2 : 0));
    return camp.valour >= 3 ? `The vizier came to inspect, and praised the gang. ${money(s, extra)} in extra rations.` : `A season in the Valley. ${money(s, extra)} in extra rations.`;
  }
  g.voyages += 1;
  if (g.trade) g.trade.skill = Math.min(100, g.trade.skill + 1);
  if (camp.where === 'Punt') p.flags.egPunt = 1;
  if (camp.valour >= 2) {
    const gain = Math.round(P$(s, g.trade?.id === 'shuty' ? (camp.where === 'Punt' ? 120 : 40) : 10) * camp.valour * (0.6 + (g.trade?.skill ?? 30) / 100));
    pay(s, p, gain, 'Trade', 'Profit on a cargo');
    return `${camp.where === 'Punt' ? 'Home from Punt with myrrh trees in baskets, ebony, ivory and gold.' : 'A good trip, and a good bargain at the end of it.'} ${money(s, gain)} for you.`;
  }
  const loss = P$(s, g.trade?.id === 'shuty' ? 20 : 3);
  pay(s, p, -loss, 'Trade', 'A loss on a cargo');
  return `A poor trip. You lost ${money(s, loss)}.`;
}
SHIFT_HOOKS.tomb = finishWork;
SHIFT_HOOKS.barge = finishWork;

// ------------------------------------------------------------ war (played as situations)
function startCampaign(s: GameState, p: Person): string {
  const g = EGS(s);
  const rng = R(s);
  const w = warFor(s)!;
  use(s, 'e_campaign');
  const pick = (deck: string, taken: string[]) => { const pool = deckCards(s, deck).filter((c) => !taken.includes(c.id)); return pool.length ? rng.pick(pool).id : undefined; };
  const decks = ['eg_march', 'eg_battle', 'eg_named', 'eg_after'];
  const cards: string[] = [];
  for (const d of decks) { const id = d === 'eg_named' ? `eg_named.${w.card}` : pick(d, cards); if (id) cards.push(id); }
  const names = shiftNames(s, p);
  names.boss = g.career?.track === 'navy' ? 'the captain of the ship' : 'the commander of the troop';
  s.shift = {
    kind: 'mesha', track: careerRank(g)?.id ?? 'soldier', decks, cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + g.campaigns * 4 + (p.skills.arms ?? 0) / 2 + (g.career?.rank ?? 0) * 5)),
    camp: { id: `${w.id}${s.year}`, name: w.name, where: w.where, days: 0, kind: 'soldier', won: w.won, role: 'soldier', how: 'levy', valour: 0, plunder: 0, ransom: 0 },
  };
  return 'MESHA';
}
function finishCampaign(s: GameState, p: Person, sh: ActiveShift): string {
  const camp = sh.camp!;
  const g = EGS(s);
  const rng = R(s);
  const w = warFor(s);
  const deadly = w?.deadly ?? 1;
  if (camp.fell || p.stats.health <= 0 || (rng.chance(0.035 * deadly) && !survivesAll(s, p))) {
    if (survivesAll(s, p)) p.stats.health = Math.max(15, p.stats.health);
    else { playerDies(s, rng.chance(0.3) ? 'Fever, on campaign' : `Killed at ${camp.where}`); return 'Your name was read out at the roll-call, and no one answered.'; }
  }
  g.campaigns += 1;
  p.flags.egCampaigns = (p.flags.egCampaigns ?? 0) + 1;
  if (w?.id === 'kadesh') p.flags.egKadesh = 1;
  if (w?.id === 'djahy' || w?.id === 'delta') p.flags.egSeaPeoples = 1;
  const lines: string[] = [];
  if (camp.valour >= 4 && rng.chance(0.15)) { p.flags.egValour = 1; ext(p, 'fame', 6); g.standing = clamp(g.standing + 8); lines.push('The king has given you the gold of valour: golden flies, for stinging the enemy.'); }
  if (camp.plunder > 0 || (w?.won && rng.chance(0.4))) { const loot = P$(s, 20 + camp.plunder * 30); pay(s, p, loot, 'Gifts', 'Your share of the plunder'); lines.push(`Your share of the plunder: ${money(s, loot)}.`); }
  p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 3);
  g.standing = clamp(g.standing + Math.min(6, camp.valour * 2));
  const track = g.career?.track;
  const next = track ? EG_TRACKS[track][(g.career?.rank ?? 0) + 1] : undefined;
  if ((track === 'army' || track === 'navy') && next && g.career!.rank < 2 && g.standing >= next.standing && rng.chance(0.3 + camp.valour * 0.08)) {
    g.career!.rank += 1; g.career!.since = s.year; p.trade = occupation(s, p);
    lines.push(`You have been made ${next.title.toLowerCase()}.`);
  }
  log(s, `I came back from ${camp.where}.`, camp.won ? 'good' : 'neutral');
  return ['You came back.', ...lines].join(' ');
}
SHIFT_HOOKS.mesha = finishCampaign;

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
export function egYear(s: GameState): string[] {
  const p = player(s);
  if (!p.alive) return [];
  const g = EGS(s);
  if (s.shift) autoShift(s);
  if (!p.alive) return g.news;
  const accounts = yearMoney(s, p);
  snapshot(s, s.year % 10 === 0 ? 'decade' : 'year', `New year ${yearLabel(s.year + 1)}`);
  s.prevUse = s.yearUse; s.yearUse = {};
  s.year += 1;
  s.journal.push({ year: s.year, age: ageOf(s, p), lines: [] });
  g.news = accounts ? [accounts] : [];
  if (g.hard) g.hard -= 1;
  const rng = R(s);
  // the inundation
  const lowOdds = hist(s) && s.year >= BC(1160) ? 0.18 : 0.1;
  const roll = rng.float(0, 1);
  g.nile = roll < lowOdds ? 'low' : roll > 0.94 ? 'high' : 'good';
  if (g.nile === 'low') { g.hard = Math.max(g.hard ?? 0, 1); news(s, 'The Nile rose late and low. Half the fields stayed dry, and the granaries will have to feed the land.', 'bad'); }
  else if (g.nile === 'high') news(s, 'A great flood: the river came over the dykes and took houses, cattle and the boundary stones.', 'bad');
  if (g.quarry) { g.quarry -= 1; if (!g.quarry) { delete g.quarry; p.trade = occupation(s, p); news(s, 'Your years in the quarries are over. You walked home with nothing.', 'big'); } }
  if (g.studyUntil !== undefined && s.year >= g.studyUntil) {
    delete g.studyUntil; g.learned = true; stat(p, 'smarts', 3);
    news(s, 'You have finished at the scribes’ school. You can read and write — one person in a hundred can.', 'big');
  }
  if ((g.career?.track === 'army' || g.career?.track === 'navy') && g.career.until && s.year >= g.career.until && g.career.rank < 3 && !warFor(s)) {
    delete g.career; if (g.oldTrade) { g.trade = g.oldTrade; delete g.oldTrade; } p.trade = occupation(s, p);
    news(s, 'Your service is over. You have come home.', 'neutral');
  }
  if (g.career && g.career.rank >= 1 && g.career.track !== 'army' && g.career.track !== 'navy' && !g.quarry) g.standing = clamp(g.standing + (g.career.rank >= 2 ? 2 : 1));
  // the corvée
  const age = ageOf(s, p);
  const building = hist(s) && ((s.year >= BC(1346) && s.year <= BC(1343)) || (s.year >= BC(1278) && s.year <= BC(1270)));
  if (man(p) && age >= 16 && age <= 50 && g.place === VILLAGE && !g.learned && !g.career && rng.chance(building ? 0.3 : 0.12)) {
    p.flags.egCorvee = (p.flags.egCorvee ?? 0) + 1; stat(p, 'health', -6);
    news(s, building ? `You have been called up for the corvée, to haul stone and make bricks for the king’s new city at ${s.year <= BC(1343) ? 'Akhetaten' : 'Pi-Ramesses'}.` : 'You have been called up for the corvée: two months digging canals and hauling stone for the king.', 'bad');
  }
  if (g.history === 'alternate') rollAlt(s);
  people(s, p);
  if (!p.alive) return g.news;
  chronicle(s, p);
  if (!p.alive) return g.news;
  if (ageOf(s, p) === 6 || ageOf(s, p) === 10) p.trade = occupation(s, p);
  rollEraEvents(s);
  checkAchievements(s);
  return g.news;
}

function yearMoney(s: GameState, p: Person): string {
  const g = EGS(s);
  const rng = R(s);
  const h = head(s, p);
  const house = household(s, h);
  const hh = house.reduce((n, x) => n + (ageOf(s, x) < 12 ? 0.4 : 1), 0);
  const notes: string[] = [];
  const pl = hist(s) ? priceLevel(s.year) : 1;
  const flood = g.nile === 'low' ? 0.5 : g.nile === 'high' ? 0.8 : 1;
  let income = 0;
  if (g.quarry) notes.push('A year in the quarries.');
  else {
    if (g.trade && !studying(s) && ageOf(s, p) >= 10 && !g.career) {
      const t = EG_TRADE_BY_ID[g.trade.id]!;
      const late = hist(s) && t.deir && [BC(1157), BC(1146), BC(1085)].includes(s.year) ? 0.7 : 1;
      const earn = Math.round(DBN(t.pay * (0.55 + g.trade.skill / 120) * (useCount(s, 'e_work') ? 1.2 : 1)) * pl * (t.farm ? flood : 1) * late);
      pay(s, h, earn, 'Work', `A year as a ${t.name.toLowerCase()}`); income += earn;
      if (t.farm) { const tax = Math.round(earn * 0.3); pay(s, h, -tax, 'Tax', 'The harvest tax, measured by the scribes of the fields'); income -= tax; }
      g.trade.skill = Math.min(100, g.trade.skill + 1);
      if (late < 1) notes.push('The rations from the granary came late, and short.');
    }
    const r = careerRank(g);
    if (r && r.pay && !(r.id !== 'wab' && g.career?.track === 'temple' && hist(s) && amunClosed(s.year) && g.faith === 'amun')) { const earn = Math.round(DBN(r.pay) * pl); pay(s, h, earn, 'Work', `As ${r.title}`); income += earn; }
    if (!r && !g.trade && !studying(s) && ageOf(s, p) >= 16 && g.cls !== 'noble') { const earn = Math.round(DBN(man(p) ? rng.int(45, 60) : rng.int(25, 35)) * pl * (g.place === VILLAGE ? flood : 1)); pay(s, h, earn, 'Work', man(p) ? 'Day labour' : 'Spinning, grinding and brewing'); income += earn; }
  }
  if (g.cls === 'noble') { const r2 = Math.round(DBN(rng.int(600, 900)) * pl * flood); pay(s, h, r2, 'Property', 'The harvest of your estate'); income += r2; }
  if (g.cls === 'priest' && !g.career && ageOf(s, p) >= 16 && !(hist(s) && amunClosed(s.year))) { const r2 = Math.round(DBN(man(p) ? rng.int(40, 60) : rng.int(20, 30)) * pl); pay(s, h, r2, 'Property', 'Your share of the god’s offerings'); income += r2; }
  const sp = person(s, h.spouseId);
  if (sp?.alive && ageOf(s, sp) >= 14 && ageOf(s, sp) <= 60 && g.cls !== 'noble') {
    const [lo, hi] = man(sp) ? (g.place === VILLAGE ? [50, 70] : g.place === DEIR ? [110, 130] : g.cls === 'scribe' || g.cls === 'priest' ? [100, 140] : [60, 90]) : [15, 25];
    const add = Math.round(DBN(rng.int(lo, hi)) * pl * (g.place === VILLAGE ? flood : 1)); pay(s, h, add, 'Work', `${sp.first}’s ${man(sp) ? 'earnings' : 'weaving and brewing'}`); income += add;
  }
  const kids = house.filter((x) => x !== p && ageOf(s, x) >= 10 && ageOf(s, x) < 16).length;
  if (kids && g.cls !== 'noble') { const m = Math.round(DBN(8) * pl * kids); pay(s, h, m, 'Work', 'The older children’s work'); income += m; }
  const placeKeep = g.place === VILLAGE ? 0.6 : g.cls === 'farmer' ? 0.7 : 0.85;
  const living = g.quarry ? 0 : Math.round(DBN((0.5 + hh * KEEP_ADULT * placeKeep) * (g.nile === 'low' ? 1.25 : 1)) * pl + (g.cls === 'noble' ? DBN(300) * pl : (g.cls === 'priest' || g.cls === 'scribe') && man(h) ? DBN(10) * pl : 0));
  if (living) pay(s, h, -living, 'Living', `Bread, beer, onions, fish, oil and linen for ${yearLabel(s.year)}${g.cls === 'noble' ? ', and the household’s servants' : ''}`);
  if (hard(s)) notes.push('A hungry year.');
  if (h.cash < 0) notes.push('We borrowed grain from a neighbour, to be paid back with interest after the harvest.');
  for (const t of notes) log(s, t, 'neutral');
  return [`${yearLabel(s.year)}: ${money(s, income)} came in; ${living ? `the household cost ${money(s, living)}` : 'the quarry overseers feed you, barely'}.`, ...notes].join(' ');
}

function people(s: GameState, p: Person): void {
  const g = EGS(s);
  const rng = R(s);
  const y = s.year;
  const famine = g.nile === 'low' ? 1.3 : 1;
  for (const o of Object.values(s.people)) {
    if (!o.alive || o.id === p.id || o.country !== EG_C) continue;
    const a = ageOf(s, o);
    const q = (a < 1 ? 0.2 : a < 5 ? 0.04 : a < 15 ? 0.006 : 0.01 * Math.exp(0.06 * (a - 20))) * famine;
    const fam = p.rels[o.id] && ['parent', 'child', 'spouse', 'sibling'].includes(p.rels[o.id]!.kind);
    if (rng.chance(Math.min(0.6, q)) && !(fam && cheatOn(s, 'protectFamily'))) {
      o.alive = false; o.deathYear = y;
      o.deathCause = a < 5 ? rng.pick(['Fever', 'The bloody flux', 'A scorpion']) : a > 60 ? 'Old age' : rng.pick(['Fever', 'Worms of the belly', 'A crocodile', 'A wound that festered', 'Consumption', 'Childbed']);
      if (o.deathCause === 'Childbed' && o.gender !== 'female') o.deathCause = 'Fever';
      if (p.rels[o.id]) news(s, `${fullName(o)} died (${o.deathCause.toLowerCase()}). Seventy days with the embalmers, then the tomb.`, fam ? 'bad' : 'neutral');
      if (fam) stat(p, 'happiness', -12);
      if (fam && p.parents.includes(o.id) && o.cash > 0) { pay(s, p, o.cash, 'Inheritance', `From ${fullName(o)}`); o.cash = 0; }
    }
  }
  const sp = person(s, p.spouseId);
  const mother = p.gender === 'female' ? p : sp?.gender === 'female' ? sp : undefined;
  const father = mother === p ? sp : p;
  if (sp?.alive && mother && father && !g.quarry && ageOf(s, mother) >= 14 && ageOf(s, mother) <= 40 && rng.chance(0.27)) {
    const kid = birth(s, { birthYear: y, parents: [father, mother], place: g.place, faith: g.faith });
    kid.sig = true; kid.trade = 'Child'; kid.flags.keep = 1;
    relate(s, p, kid, 'child', 'parent', 90, 90);
    relate(s, sp, kid, 'child', 'parent', 90, 90);
    news(s, `${kid.first} was born, on the birth-bricks, with Taweret watching.`, 'big');
    if (mother === p && !survivesAll(s, p) && rng.chance(0.015)) { playerDies(s, 'Childbed'); return; }
  }
  const age = ageOf(s, p);
  applyYearCheats(s, p);
  stat(p, 'health', ((84 - Math.max(0, age - 25) * 0.9) - p.stats.health) * 0.25);
  if (age > 30) stat(p, 'looks', -rng.float(0, 1.1));
  const q = (age < 1 ? 0.12 : age < 5 ? 0.028 : age < 15 ? 0.005 : 0.008 * Math.exp(0.06 * (age - 20))) * clamp(Math.exp((60 - p.stats.health) / 25), 0.4, 6) * famine;
  if (!survivesAll(s, p) && (p.stats.health <= 0 || rng.chance(Math.min(0.6, q)))) { playerDies(s, age > 60 ? 'Old age' : rng.pick(['Fever', 'Worms of the belly', 'A wound that festered', 'Consumption'])); return; }
  if (survivesAll(s, p) && p.stats.health <= 0) p.stats.health = 1;
}

function chronicle(s: GameState, p: Person): void {
  const g = EGS(s);
  if (!hist(s)) return;
  const rng = R(s);
  for (const c of EG_CHRONICLE) {
    if (c.y !== s.year || g.seen.includes(c.id)) continue;
    g.seen.push(c.id);
    news(s, c.text, c.tone);
    switch (c.fx) {
      case 'closure':
        if (g.career?.track === 'temple' && g.faith === 'amun') { p.flags.egLostTemple = g.career.rank + 1; delete g.career; p.trade = occupation(s, p); news(s, 'Your temple is shut, and its priests sent home. The god’s fields and herds belong to the Aten now.', 'bad'); }
        if (g.trade?.id === 'chantress') { delete g.trade; p.trade = occupation(s, p); news(s, 'Amun has no chantresses any more.', 'bad'); }
        break;
      case 'restoration':
        if (g.place === AMARNA) { g.place = THEBES; p.city = g.place; if (g.trade && EG_TRADE_BY_ID[g.trade.id]!.deir) delete g.trade; p.trade = occupation(s, p); news(s, 'The court has gone, and the city of the Aten is emptying. You loaded your goods on a boat and went home to Thebes.', 'neutral'); }
        if (g.faith === 'aten') { g.standing = clamp(g.standing - 5); news(s, 'Those who sang loudest for the Aten are keeping quiet now.', 'neutral'); }
        if (p.flags.egLostTemple && !g.career && g.faith === 'amun' && man(p)) { g.career = { track: 'temple', rank: p.flags.egLostTemple - 1, since: s.year }; delete g.trade; delete p.flags.egLostTemple; p.trade = occupation(s, p); news(s, 'The king is filling the temples with priests again, from the sons of known men. You are back in the house of Amun.', 'good'); }
        break;
      case 'strike':
        if (g.place === DEIR) { const h = head(s, p); const lost = Math.round(Math.max(0, h.cash) * 0.1); h.cash -= lost; }
        break;
      case 'conspiracy':
        if ((g.career?.track === 'scribe' || g.career?.track === 'temple') && g.career.rank >= 2) { g.standing = clamp(g.standing + 3); news(s, 'You have been named one of the judges of the conspirators. Two of the other judges have been caught feasting with the accused women, and had their noses and ears cut off.', 'neutral'); }
        break;
      case 'robbery':
        if (p.flags.egRobber && rng.chance(0.4)) {
          if (!survivesAll(s, p) && rng.chance(0.6)) { playerDies(s, 'Impaled for robbing the tombs'); return; }
          g.quarry = 4; delete g.career; p.trade = occupation(s, p); news(s, 'One of the robbers named you under the stick. You have been sent to the quarries.', 'bad');
        }
        break;
      case 'panehsy':
        if (theban(g)) { g.hard = Math.max(g.hard ?? 0, 2); const h = head(s, p); const lost = Math.round(Math.max(0, h.cash) * 0.2); h.cash -= lost; news(s, `Nubian soldiers searched your house and took what they found: ${money(s, lost)}.`, 'bad'); }
        break;
      default: break;
    }
  }
}

function rollAlt(s: GameState): void {
  const g = EGS(s);
  const rng = R(s);
  g.altWar ??= {};
  if (rng.chance(0.06)) g.altWar[s.year] = rng.pick(['the Hittites', 'the Libyans', 'Kush', 'the Mitanni', 'the sea peoples']);
  for (const k of Object.keys(g.altWar)) if (Number(k) < s.year - 3) delete g.altWar[Number(k)];
}

/** Plain numbers for the screen. */
export function egView(s: GameState) {
  const g = EGS(s);
  const p = player(s);
  const w = warFor(s);
  const r = careerRank(g);
  return {
    year: yearLabel(s.year), ruler: rulerOf(s.year), cls: EG_CLASS_NAME[g.cls], faith: EG_FAITH_NAME[g.faith], place: placeName(s, g),
    aten: hist(s) && atenYears(s.year), closed: hist(s) && amunClosed(s.year), learned: !!g.learned, studying: g.studyUntil ? yearLabel(g.studyUntil) : undefined,
    quarry: g.quarry, nile: g.nile, standing: Math.round(g.standing), trade: g.trade ? { ...g.trade, name: EG_TRADE_BY_ID[g.trade.id]!.name } : undefined,
    career: r?.title, war: w ? { name: w.name, where: w.where } : undefined, hard: hard(s),
    eternity: [g.tomb ? 'tomb' : '', g.coffin ? 'coffin' : '', g.book ? 'Book of the Dead' : ''].filter(Boolean),
    campaigns: g.campaigns, seasons: g.seasons, voyages: g.voyages, news: g.news, purse: purse(s, p),
  };
}

export function egHeir(s: GameState, h: Person): void {
  const g = EGS(s);
  delete g.career; delete g.studyUntil; delete g.oldTrade; delete g.quarry; delete g.coffin; delete g.book;
  if (g.cls !== 'noble') delete g.tomb;
  if (g.place === AMARNA && !(g.history === 'historical' && atenYears(s.year))) { g.place = THEBES; h.city = g.place; }
  if (g.trade && EG_TRADE_BY_ID[g.trade.id]!.who === 'men' && !man(h)) delete g.trade;
  if (g.trade && EG_TRADE_BY_ID[g.trade.id]!.who === 'women' && man(h)) delete g.trade;
  if (g.trade && EG_TRADE_BY_ID[g.trade.id]!.learned) delete g.trade;
  if (!(elite(g) && man(h) && ageOf(s, h) >= 16)) delete g.learned;
  g.campaigns = 0; g.seasons = 0; g.voyages = 0;
  g.standing = Math.round(g.standing * 0.7);
  h.trade = occupation(s, h);
}
ERA_HOOKS.egHeir = egHeir;
