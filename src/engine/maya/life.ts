// The Classic Maya: a life at Tikal from AD 682, lived a year at a time, from Jasaw
// Chan K'awiil's accession through the victory over Calakmul, the great temples, the
// captured litters, the katun endings, the droughts and the emptying of the city.
// Work the milpa and paint for the lords (both played as situations); go raiding for
// captives (played as situations); rise from warrior to sajal, or from court scribe to
// lord of the fire. The rules of the time apply: only the noble lineages hold office;
// writing belongs to the nobles and the scribal families; the farmers owe labour on the
// king's temples; a captive taken in war may be sacrificed. Deterministic: R(s) only.
import type { GameState, Person, Gender, ActiveShift } from '../types.js';
import type { MyState } from './mytypes.js';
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
  CB, MY_START, MY_C, TIKAL, UAXACTUN, HAMLET, MY_CLASS_NAME, MY_FAITH_NAME, rulerOf, longCount, katunEnd, MY_CHRONICLE, myWarIn, RAID_TARGETS,
  MY_TRADES, MY_TRADE_BY_ID, MY_TRACKS, droughtChance, priceLevel, KEEP_ADULT,
  type MyClass, type MyFaith, type MyWar, type MyRank,
} from '../../content/maya.js';

export function MYS(s: GameState): MyState { if (!s.maya) throw new Error('Not a Maya game'); return s.maya; }
export const yearLabel = (y: number): string => `AD ${y}`;
const man = (p: Person) => p.gender === 'male';
const hist = (s: GameState) => MYS(s).history === 'historical';
export function careerRank(g: MyState): MyRank | undefined { return g.career ? MY_TRACKS[g.career.track][g.career.rank] : undefined; }
const inTown = (g: MyState) => g.place !== HAMLET;
const noble = (g: MyState) => g.cls === 'ajaw';
const lettered = (g: MyState) => g.cls === 'ajaw' || g.cls === 'tzib';

const NAMES = {
  m: ['Bahlam', 'Chan', 'K’inich', 'Yax Ahk', 'Chak Tok', 'Ek’ Muyal', 'Tuun', 'Ukit', 'Hix', 'Ahiin', 'K’an Mo’', 'Ch’ok', 'Sak Ook', 'Mut'],
  f: ['Ix Ch’ak', 'Ix Wak', 'Ix Kaloomte’', 'Ix Sak K’uk’', 'Ix Tuun', 'Ix Yohl', 'Ix Chan', 'Ix Mo’', 'Ix Naah', 'Ix Huun', 'Ix K’abal', 'Ix Muwaan'],
};
/** A Maya name had no family surname as we know it; this is the lineage, or the house you belong to. */
const SURNAMES: Record<MyClass, readonly string[]> = {
  ajaw: ['of the lineage of Yax Ehb Xook', 'of the house of the founder', 'of the Jaguar Claw lineage'],
  tzib: ['of the scribes’ house', 'of the painters of the north group', 'of the house of the brush'],
  ppolom: ['of the merchants’ house', 'of the salt traders', 'of the cacao house'],
  farmer: ['of the hamlet by the bajo', 'of the hamlet on the ridge', 'of the hamlet by the aguada'],
  artisan: ['of the flint-knappers’ yard', 'of the potters’ ward', 'of the east workshops'],
};
function birth(s: GameState, o: { birthYear: number; gender?: Gender; parents?: Person[]; place: string; first?: string; last?: string; cls: MyClass }): Person {
  const x = makePerson(s, { birthYear: o.birthYear, country: MY_C, city: o.place, wealthClass: 1, ...(o.parents ? { parents: o.parents } : {}), ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  if (!o.first) {
    const taken = takenNames(s, o.parents ?? []);
    const base = x.gender === 'male' ? NAMES.m : NAMES.f;
    const free = base.filter((n) => !taken.has(n));
    x.first = R(s).pick(free.length ? free : base);
  }
  x.last = o.last ?? R(s).pick(SURNAMES[o.cls]);
  if (!o.parents?.length) { const rng = R(s); x.look.skin = rng.int(2, 3); x.look.hairColor = 0; x.look.eyes = 0; }
  return x;
}
function distinct(s: GameState, x: Person, me: Person): void {
  if (x.first !== me.first) return;
  x.first = R(s).pick((x.gender === 'male' ? NAMES.m : NAMES.f).filter((n) => n !== me.first));
}

// ------------------------------------------------------------ a new life
export interface MyStart { seed?: number; first?: string; gender?: Gender; cls?: MyClass; faith?: MyFaith; start?: 'born' | 'youth' | 'adult'; history?: 'historical' | 'alternate' }
const START: Record<MyClass, { cash: number; standing: number; trade?: string; womanTrade?: string; father: string; mother: string; place: string; faith: MyFaith }> = {
  ajaw: { cash: 400, standing: 45, father: 'A lord of the court, kinsman of the king', mother: 'A lady of the court', place: TIKAL, faith: 'kawiil' },
  tzib: { cash: 120, standing: 25, trade: 'scribe', womanTrade: 'weaver', father: 'A scribe-painter of the court', mother: 'Weaver', place: TIKAL, faith: 'itzamnaaj' },
  ppolom: { cash: 200, standing: 20, trade: 'trader', womanTrade: 'weaver', father: 'A trader in salt and cacao', mother: 'Keeps the household and the accounts', place: TIKAL, faith: 'ixchel' },
  farmer: { cash: 10, standing: 5, trade: 'farmer', womanTrade: 'weaver', father: 'Milpa farmer', mother: 'Weaver', place: HAMLET, faith: 'maize' },
  artisan: { cash: 30, standing: 10, trade: 'knapper', womanTrade: 'potter', father: 'Flint-knapper', mother: 'Potter', place: TIKAL, faith: 'chaak' },
};

export function newMyGame(o: MyStart = {}): GameState {
  const seed = (o.seed ?? Math.floor(Math.random() * 2 ** 31)) >>> 0;
  const s = emptyState(seed, MY_START);
  s.era = 'maya';
  const rng = R(s);
  const cls: MyClass = o.cls ?? 'farmer';
  const st = START[cls];
  const faith: MyFaith = o.faith ?? st.faith;
  const place = st.place;
  const myAge = o.start === 'born' ? 0 : o.start === 'adult' ? 20 : 16;
  const fam = rng.pick(SURNAMES[cls]);
  const father = birth(s, { birthYear: MY_START - myAge - rng.int(18, 32), gender: 'male', place, last: fam, cls });
  const mother = birth(s, { birthYear: MY_START - myAge - rng.int(16, 26), gender: 'female', place, last: fam, cls });
  relate(s, father, mother, 'spouse', 'spouse', rng.int(40, 75)); father.spouseId = mother.id; mother.spouseId = father.id;
  const me = birth(s, { birthYear: MY_START - myAge, parents: [father, mother], place, last: fam, cls, ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  s.playerId = me.id; me.wasPlayer = true; me.sig = true;
  relate(s, me, father, 'parent', 'child', 70, 80);
  relate(s, me, mother, 'parent', 'child', 80, 85);
  for (let i = 0; i < rng.int(1, 4); i++) {
    const sb = birth(s, { birthYear: Math.max(mother.birthYear + 15, MY_START - rng.int(Math.max(0, myAge - 8), myAge + 8)), parents: [father, mother], place, last: fam, cls });
    if (ageOf(s, sb) < 0) continue;
    relate(s, me, sb, 'sibling', 'sibling', rng.int(45, 80)); sb.sig = true; sb.flags.keep = 1;
  }
  for (const x of [father, mother]) { x.sig = true; x.flags.keep = 1; }
  father.trade = st.father; mother.trade = st.mother;
  const patron = birth(s, { birthYear: MY_START - rng.int(36, 55), gender: 'male', place: TIKAL, cls: 'ajaw' });
  patron.trade = cls === 'ajaw' ? 'The king’s ajk’uhuun, your uncle' : cls === 'farmer' ? 'The lord who takes your hamlet’s tribute' : 'A lord of the court, who buys your work';
  distinct(s, patron, me);
  patron.sig = true; patron.flags.keep = 1; patron.cash = CB(2000);
  relate(s, me, patron, 'boss', 'coworker', 40, 35);
  for (let i = 0; i < 5; i++) {
    const n = birth(s, { birthYear: MY_START - myAge - rng.int(-4, 10), place, cls: cls === 'ajaw' ? 'tzib' : cls });
    distinct(s, n, me);
    n.trade = ageOf(s, n) < 12 ? 'Child' : place === HAMLET ? rng.pick(['Milpa farmer', 'Hunter', 'Weaver']) : rng.pick(['Potter', 'Flint-knapper', 'Stonemason', 'Weaver', 'Porter']);
    n.sig = true; n.flags.keep = 1;
    if (myAge >= 6) relate(s, me, n, 'friend', 'friend', rng.int(35, 65));
  }
  const adult = myAge >= 14;
  const tradeId = !adult ? undefined : man(me) ? st.trade : st.womanTrade;
  s.maya = {
    cls, faith, history: o.history ?? 'historical', place, standing: st.standing, captives: 0, harvests: 0, paintings: 0, battles: 0, seen: [], news: [],
    ...(tradeId ? { trade: { id: tradeId, skill: 30, since: MY_START } } : {}),
    ...(lettered({ cls } as MyState) && myAge >= 12 ? { literate: true } : {}),
  };
  if (myAge >= 16) me.cash = CB(st.cash); else father.cash = CB(st.cash);
  me.trade = occupation(s, me);
  log(s, `I was ${myAge ? `born ${myAge} years ago` : 'born'} ${place === HAMLET ? 'in a thatched house on a platform, in a hamlet among the milpas, a morning’s walk from Tikal' : 'in Tikal, in a house of stone and plaster on a courtyard'}. ${MY_CLASS_NAME[cls]}.`, 'big');
  if (myAge > 0) log(s, `It is ${yearLabel(s.year)} — ${longCount(s.year)} in the Long Count. I am ${fullName(me)}, ${myAge} years old.`, 'neutral');
  chronicle(s, me);
  snapshot(s, 'year', `Start · ${yearLabel(s.year)}`);
  return s;
}

// ------------------------------------------------------------ helpers
function household(s: GameState, p: Person): Person[] {
  const out = [p];
  const sp = person(s, p.spouseId);
  if (sp?.alive) out.push(sp);
  for (const id of p.children) { const c = person(s, id); if (c?.alive && ageOf(s, c) < 15) out.push(c); }
  for (const id of p.parents) { const c = person(s, id); if (c?.alive && ageOf(s, c) >= 55) out.push(c); }
  return out;
}
function supported(s: GameState, p: Person): boolean { return ageOf(s, p) < 15 && p.parents.some((id) => person(s, id)?.alive); }
function head(s: GameState, p: Person): Person { if (!supported(s, p)) return p; return p.parents.map((id) => person(s, id)).find((x) => x?.alive) ?? p; }
function spend(s: GameState, p: Person, f: number, what: string): void { const h = head(s, p); if (h === p) pay(s, p, -f, 'Living', what); else h.cash -= f; }
function purse(s: GameState, p: Person): number { return head(s, p).cash; }
function news(s: GameState, t: string, tone: 'good' | 'bad' | 'neutral' | 'big' = 'neutral'): void { log(s, t, tone); MYS(s).news.push(t); }
const P$ = (s: GameState, n: number) => Math.round(CB(n) * (hist(s) ? priceLevel(s.year) : 1));
const studying = (s: GameState) => (MYS(s).studyUntil ?? 0) > s.year;
const templeYears = (s: GameState) => hist(s) && s.year >= 720 && s.year <= 741;
export function placeName(_s: GameState, g: MyState): string { return g.place; }
export function occupation(s: GameState, p: Person): string {
  const g = MYS(s);
  const age = ageOf(s, p);
  if (age < 5) return 'Child';
  if (studying(s)) return 'Learning the glyphs';
  if (age < 12) return g.place === HAMLET ? 'Scaring birds off the milpa' : 'Child';
  const r = careerRank(g);
  if (r) return g.captives >= 2 && g.career?.track === 'war' ? `${r.title} — he of ${g.captives} captives` : r.title;
  if (g.trade) return MY_TRADE_BY_ID[g.trade.id]!.name;
  if (noble(g)) return man(p) ? 'A young lord of the court' : 'A lady of the court';
  return man(p) ? 'Labourer' : 'Keeping the house';
}
export function warFor(s: GameState, y = s.year): MyWar | undefined {
  const g = MYS(s);
  const big = g.history === 'historical' ? myWarIn(y) : undefined;
  if (big) return big;
  const c = g.raids?.[y];
  return c ? { id: `raid${y}`, from: y, to: y, name: g.history === 'historical' ? `A raid on ${c}` : `War with ${c}`, where: c, card: 'alt', won: true } : undefined;
}
const hard = (s: GameState) => (MYS(s).hard ?? 0) > 0;

// ------------------------------------------------------------ actions
export interface MyAction { id: string; label: string; group: string; locked?: string; hint?: string }
export function myActions(s: GameState, p: Person): MyAction[] {
  const out: MyAction[] = [];
  const add = (id: string, label: string, group: string, locked?: string, hint?: string) => out.push({ id, label, group, ...(locked ? { locked } : {}), ...(hint ? { hint } : {}) });
  if (!p.alive) return out;
  const g = MYS(s);
  const age = ageOf(s, p);
  const y = s.year;
  const H$ = hist(s);
  if (s.shift?.kind === 'kol' || s.shift?.kind === 'tzib' || s.shift?.kind === 'baak') { add('my_continue', s.shift.kind === 'kol' ? 'Back to the milpa' : s.shift.kind === 'tzib' ? 'Back to the brush' : 'Back to the war', 'Now'); return out; }
  const once = (k: string, n = 1) => (useCount(s, k) >= n ? 'Done this year.' : undefined);
  const cash = purse(s, p);
  const W = 'Work';
  if (age < 5) add('my_play', 'Play with a clay whistle', W, once('my_play', 2));
  else if (age < 12 && !studying(s)) {
    add('my_errand', g.place === HAMLET ? 'Scare the birds off the milpa' : 'Carry water from the reservoir', W, once('my_errand'));
    if (!g.literate) add('my_glyphs', `Learn the glyphs from a scribe (${money(s, P$(s, 3))})`, W, !lettered(g) && g.cls !== 'ppolom' ? 'Writing belongs to the noble and the scribal families.' : cash < P$(s, 3) ? `You need ${money(s, P$(s, 3))}.` : undefined, 'Eight hundred signs, the numbers in bars and dots, and the calendar.');
  }
  if (studying(s)) add('my_study', 'Copy glyphs on a plastered board', W, once('my_study'), `Until ${yearLabel(g.studyUntil!)}.`);
  else if (age >= 12) {
    const r = careerRank(g);
    if (g.trade && !r) {
      const t = MY_TRADE_BY_ID[g.trade.id]!;
      add('my_work', `Work every hour as a ${t.name.toLowerCase()} (skill ${Math.round(g.trade.skill)})`, W, once('my_work'), 'More cacao and skill, at a cost to your health.');
      if (t.kind === 'kol') add('my_kol', 'Work the milpa through the year', W, once('my_kol'), `Good harvests so far: ${g.harvests}.`);
      if (t.kind === 'tzib') add('my_tzib', 'Paint a cup or a book for a lord', W, once('my_tzib'), `Works signed: ${g.paintings}.`);
      add('my_quit', 'Give up your work', W);
    } else if (!r) {
      for (const t of MY_TRADES) {
        const lock = t.town && !inTown(g) ? 'Only in a city.' : t.hamlet && inTown(g) ? 'Only out in a hamlet.' : t.who === 'men' && !man(p) ? 'Men’s work.' : t.who === 'women' && man(p) ? 'Women’s work.'
          : t.cls && !t.cls.includes(g.cls) ? 'Not for your family.' : t.literate && !g.literate ? 'You need to read and write the glyphs.' : t.min && p.stats.smarts < t.min ? `Needs smarts ${t.min}.` : undefined;
        add(`my_trade:${t.id}`, `Take up work: ${t.name.toLowerCase()}`, 'Find work', lock, t.desc);
      }
    }
  }
  if (templeYears(s) && man(p) && age >= 15 && age <= 60 && !noble(g)) add('my_temple', 'Haul stone for the king’s great temple', W, once('my_temple'), 'Every hamlet owes its men: limestone blocks on your back, up the ramp, all through the dry season.');
  // --- moving
  const G = 'Moving';
  if (age >= 16) {
    const move = once('my_moveyear');
    if (g.place !== TIKAL) add('my_totikal', 'Move to Tikal', G, move ?? (H$ && y >= 880 ? 'Tikal is emptying — there is nothing to go there for.' : undefined), 'The Great Plaza, the temples above the forest, the reservoirs and the markets.');
    if (g.place !== UAXACTUN) add('my_touaxactun', 'Move to Uaxactun', G, move, 'An old city a day’s walk to the north, loyal to Tikal.');
    if (g.place !== HAMLET) add('my_tohamlet', 'Move out to a hamlet', G, move, 'A house on a platform, a field in the forest, and quiet.');
  }
  // --- the gods and the town
  const T = 'The gods and the town';
  if (age >= 12) {
    add('my_pray', `Burn copal for ${MY_FAITH_NAME[g.faith].split(',')[0]}`, T, once('my_pray'));
    if (noble(g)) add('my_blood', 'Draw your own blood for the gods', T, once('my_blood'), 'A stingray spine, bark paper, and the smoke rising to the ancestors. The nobility’s duty.');
    if (age >= 14) add('my_market', 'Go to the market in the plaza', T, once('my_market'));
  }
  // --- careers
  const C = 'Careers';
  const r = careerRank(g);
  if (g.career && r) {
    const t = g.career.track;
    const next = MY_TRACKS[t][g.career.rank + 1];
    if (next && !(t === 'war' && g.career.rank < 2)) add('my_promote', `Seek promotion: ${next.title}`, C, once('my_promote')
      ?? (y - g.career.since < (t === 'war' ? 2 : 4) ? `You have been ${r.title.split(' — ')[0].toLowerCase()} only since ${yearLabel(g.career.since)}.` : undefined)
      ?? (!noble(g) && (next.id === 'sajal' || next.id === 'baahsajal' || t === 'court') ? 'Only the noble lineages hold office.' : undefined)
      ?? (H$ && y >= 890 && t === 'court' ? 'There is no king left to serve.' : undefined)
      ?? (g.standing < next.standing ? `You need standing ${next.standing}.` : next.smarts && p.stats.smarts < next.smarts ? `Needs smarts ${next.smarts}.` : undefined));
    add('my_leavecareer', t === 'war' ? 'Lay down your spear' : 'Leave the court', C, t === 'war' && warFor(s) ? 'Not with the war drums beating.' : undefined);
  } else if (age >= 15) {
    add('my_war', 'Join the king’s warriors', C, !man(p) ? 'Women do not go to war.' : age > 50 ? 'Too old.' : undefined, 'A flint spear, a cotton jacket soaked in salt, and captives to take — the only way a commoner rises.');
    add('my_court', 'Enter the court as a scribe', C, !noble(g) && g.cls !== 'tzib' ? 'Only the noble and scribal families serve at court.' : !g.literate ? 'You need to read and write the glyphs.' : H$ && y >= 890 ? 'There is no king left to serve.' : undefined, 'Tribute lists, the king’s deeds, and the dates of his ancestors.');
  }
  const w = warFor(s);
  if (g.career?.track === 'war' && w) add('my_campaign', `Go to war: ${w.where}`, 'War', useCount(s, 'my_campaign') ? 'You have fought this year.' : undefined);
  else if (g.career?.track === 'war') add('my_hunt', 'Hunt jaguar in the forest, for the pelt', 'War', once('my_hunt'));
  // --- home
  if (age >= 15 && !p.spouseId) add('my_marry', 'Marry', 'Home & family', once('my_marry'));
  return out;
}

export function myAct(s: GameState, p: Person, id: string): string {
  const a = myActions(s, p).find((x) => x.id === id);
  if (!a) return 'Not now.';
  if (a.locked) return a.locked;
  const g = MYS(s);
  const rng = R(s);
  const [verb, arg] = id.split(':');
  switch (verb) {
    case 'my_continue': return 'CONTINUE';
    case 'my_play': use(s, 'my_play'); stat(p, 'happiness', 3); return rng.pick(['A clay whistle shaped like a bird.', 'A little ballgame with a rubber ball the size of a fist.', 'Chasing the dogs round the courtyard.']);
    case 'my_errand': use(s, 'my_errand'); ext(p, 'fitness', 2); return g.place === HAMLET ? 'Sling-stones at the parrots, all day.' : 'Two jars from the reservoir, on a tumpline.';
    case 'my_glyphs': spend(s, p, P$(s, 3), 'A scribe’s teaching'); g.studyUntil = s.year + 4; p.trade = occupation(s, p); return 'A board of plaster, a brush of hair, and the old scribe’s patience.';
    case 'my_study': use(s, 'my_study'); stat(p, 'smarts', 4); return 'The day-signs, the month-signs, and the syllables, until you can read your own name.';
    case 'my_trade': { const t = MY_TRADE_BY_ID[arg!]!; g.trade = { id: t.id, skill: 15, since: s.year }; p.trade = occupation(s, p); return `You have taken up work: ${t.name.toLowerCase()}. ${t.desc}`; }
    case 'my_work': use(s, 'my_work'); stat(p, 'health', -3); g.trade!.skill = Math.min(100, g.trade!.skill + 4); return 'From before the sun until after it.';
    case 'my_quit': delete g.trade; p.trade = occupation(s, p); return 'You have given it up.';
    case 'my_kol': use(s, 'my_kol'); return startShift(s, p, 'kol');
    case 'my_tzib': use(s, 'my_tzib'); return startShift(s, p, 'tzib');
    case 'my_temple': use(s, 'my_temple'); p.flags.myTemple = 1; stat(p, 'health', -3); ext(p, 'fitness', 2); g.standing = clamp(g.standing + 1); return 'A season of hauling stone. From the top of the ramp you could see the whole forest, and the other temples standing up out of it like islands.';
    case 'my_totikal': moveTo(s, p, TIKAL); return 'Tikal: the plazas plastered white and painted red, and more people than you have ever seen.';
    case 'my_touaxactun': moveTo(s, p, UAXACTUN); return 'Uaxactun, older than Tikal, and quieter.';
    case 'my_tohamlet': moveTo(s, p, HAMLET); return 'A clearing in the forest, a house on a platform, and the milpa.';
    case 'my_pray': use(s, 'my_pray'); ext(p, 'stress', -3); stat(p, 'happiness', 2); return rng.pick(['Copal smoke, and a prayer for rain.', 'A little maize-dough figure left at the household shrine.', 'An offering at the cave where the earth opens.']);
    case 'my_blood': use(s, 'my_blood'); stat(p, 'health', -2); g.standing = clamp(g.standing + 2); return 'The spine, the paper, the fire — and in the smoke, they say, the ancestors come.';
    case 'my_market': use(s, 'my_market'); stat(p, 'happiness', 2); return rng.pick(['Cacao drink frothed in a painted cup.', 'Obsidian blades from the highlands, sharper than anything.', 'A trader with salt from the north coast, and stories of the sea.']);
    case 'my_war': g.oldTrade = g.trade; delete g.trade; g.career = { track: 'war', rank: noble(g) ? 2 : 0, since: s.year }; p.trade = occupation(s, p); return noble(g) ? 'A lord goes to war in a jaguar pelt, with a war captain’s spear.' : 'A spear, a shield of hide, a jacket of quilted cotton — and the chance to take a captive.';
    case 'my_court': g.career = { track: 'court', rank: 0, since: s.year }; delete g.trade; p.trade = occupation(s, p); return 'A place at the edge of the throne room, a brush, and the king’s deeds to record.';
    case 'my_promote': return promote(s, p);
    case 'my_leavecareer': { const was = g.career?.track; delete g.career; if (was === 'war' && g.oldTrade) { g.trade = g.oldTrade; delete g.oldTrade; } p.trade = occupation(s, p); return 'You have gone home.'; }
    case 'my_campaign': return startCampaign(s, p);
    case 'my_hunt': use(s, 'my_hunt'); ext(p, 'fitness', 2); p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 1); if (rng.chance(0.2)) { g.standing = clamp(g.standing + 2); return 'A jaguar, and its pelt is yours to wear.'; } return 'Tracks, and nothing more.';
    case 'my_marry': return marry(s, p);
    default: return 'Not now.';
  }
}

function moveTo(s: GameState, p: Person, place: string): void {
  const g = MYS(s);
  use(s, 'my_moveyear');
  g.place = place; p.city = place;
  if (g.trade) { const t = MY_TRADE_BY_ID[g.trade.id]!; if ((t.town && place === HAMLET) || (t.hamlet && place !== HAMLET)) delete g.trade; }
  p.trade = occupation(s, p);
}

function promote(s: GameState, p: Person): string {
  const g = MYS(s);
  const rng = R(s);
  use(s, 'my_promote');
  const t = g.career!.track;
  const next = MY_TRACKS[t][g.career!.rank + 1]!;
  const chance = clamp(0.3 + (g.standing - next.standing) / 60 + (p.stats.smarts - (next.smarts ?? 40)) / 150 + g.captives * 0.02, 0.06, 0.75);
  if (!rng.chance(chance)) { g.standing = clamp(g.standing - 1); return 'The king chose a kinsman.'; }
  g.career!.rank += 1; g.career!.since = s.year;
  g.standing = clamp(g.standing + 5);
  p.trade = occupation(s, p);
  if (next.id === 'sajal') { p.flags.mySajal = 1; ext(p, 'fame', 8); addFact(s, p.id, 'fame', 'was a sajal, lord of a town of Tikal', true, [], 8); }
  if (next.id === 'yajawkahk') { p.flags.myFire = 1; ext(p, 'fame', 12); addFact(s, p.id, 'fame', 'was lord of the fire at the court of Tikal', true, [], 9); }
  log(s, `I became ${next.title}.`, 'big');
  return `You are ${next.title} now.`;
}

function marry(s: GameState, p: Person): string {
  const g = MYS(s);
  const rng = R(s);
  use(s, 'my_marry');
  const sp = birth(s, { birthYear: s.year - (man(p) ? rng.int(14, 20) : rng.int(17, 26)), gender: man(p) ? 'female' : 'male', place: g.place, cls: g.cls });
  sp.sig = true; sp.flags.keep = 1;
  sp.trade = man(p) ? (noble(g) ? 'A lady of the court' : 'Weaver') : noble(g) ? 'A lord of the court' : g.place === HAMLET ? 'Milpa farmer' : rng.pick(['Stonemason', 'Potter', 'Flint-knapper', 'Porter']);
  relate(s, p, sp, 'spouse', 'spouse', rng.int(35, 70), rng.int(35, 70)); p.spouseId = sp.id; sp.spouseId = p.id;
  if (man(p)) spend(s, p, P$(s, noble(g) ? 30 : 2), 'Gifts to the bride’s family');
  stat(p, 'happiness', 5);
  return `You married ${fullName(sp)}. ${man(p) ? 'A matchmaker, gifts to her family, and a year of working in her father’s milpa before you could take her home — the old custom.' : 'A feast of tamales, and a new house built on your husband’s family’s platform.'}`;
}

// ------------------------------------------------------------ the milpa and the brush (played as situations)
function startShift(s: GameState, p: Person, kind: 'kol' | 'tzib'): string {
  const g = MYS(s);
  const rng = R(s);
  const deck = kind === 'kol' ? 'my_kol' : 'my_tzib';
  const cards = rng.shuffle([...deckCards(s, deck)]).slice(0, 3).map((c) => c.id);
  const names = shiftNames(s, p);
  names.boss = kind === 'kol' ? 'the elders of the hamlet' : 'the lord who wants it';
  s.shift = {
    kind, track: g.trade?.id ?? kind, decks: [deck], cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + (g.trade?.skill ?? 0) / 2 + (kind === 'kol' ? g.harvests * 2 : g.paintings * 3) - (kind === 'kol' && g.drought ? 15 : 0))),
    camp: { id: `${kind}${s.year}`, name: kind === 'kol' ? 'The milpa year' : 'A painted cup', where: kind === 'kol' ? 'the milpa' : 'the painters’ house', days: 1, kind, won: true, role: 'soldier', how: 'volunteer', valour: 0, plunder: 0, ransom: 0 },
  };
  return kind === 'kol' ? 'KOL' : 'TZIB';
}
function finishWork(s: GameState, p: Person, sh: ActiveShift): string {
  const g = MYS(s);
  const rng = R(s);
  const camp = sh.camp!;
  if (sh.kind === 'kol') {
    if (g.trade) g.trade.skill = Math.min(100, g.trade.skill + 1 + camp.valour);
    const good = camp.valour >= 3 && !g.drought;
    const crop = Math.round(P$(s, (g.drought ? 2 : 6) + camp.valour * 2));
    pay(s, p, crop, 'Work', 'Maize, beans and squash to spare');
    if (good) { g.harvests += 1; if (g.harvests >= 10) p.flags.myHarvests = 1; }
    return g.drought ? `The rains came late and stopped early. You saved what you could: ${money(s, crop)} worth.` : good ? `A full harvest: the cribs are full, and ${money(s, crop)} worth to trade.` : `An ordinary year: ${money(s, crop)} worth to spare.`;
  }
  g.paintings += 1;
  if (g.trade) g.trade.skill = Math.min(100, g.trade.skill + 1 + camp.valour);
  const fee = Math.round(P$(s, 6 + camp.valour * 6));
  pay(s, p, fee, 'Work', 'Payment from a lord');
  const lines = [`The lord paid ${money(s, fee)}${camp.valour >= 3 ? ', and drank from it at a feast before half the court' : ''}.`];
  if (g.paintings >= 6 && camp.valour >= 2 && !p.flags.myPainter) { p.flags.myPainter = 1; g.standing = clamp(g.standing + 5); lines.push('Your name is painted on your work now — “the brush of…” — and lords from other cities ask for you.'); }
  if (camp.valour >= 4 && rng.chance(0.15)) { ext(p, 'fame', 4); lines.push('It will be buried with him, one day — the best thing he owns.'); }
  return lines.join(' ');
}
SHIFT_HOOKS.kol = finishWork;
SHIFT_HOOKS.tzib = finishWork;

// ------------------------------------------------------------ war (played as situations)
function startCampaign(s: GameState, p: Person): string {
  const g = MYS(s);
  const rng = R(s);
  const w = warFor(s)!;
  use(s, 'my_campaign');
  const pick = (deck: string, taken: string[]) => { const pl = deckCards(s, deck).filter((c) => !taken.includes(c.id)); return pl.length ? rng.pick(pl).id : undefined; };
  const decks = ['my_march', 'my_battle', 'my_named', 'my_after'];
  const cards: string[] = [];
  for (const d of decks) { const id = d === 'my_named' ? `my_named.${w.card}` : pick(d, cards); if (id) cards.push(id); }
  const names = shiftNames(s, p);
  names.boss = 'the war captain';
  s.shift = {
    kind: 'baak', track: careerRank(g)?.id ?? 'warrior', decks, cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + g.battles * 4 + (p.skills.arms ?? 0) / 2 + (g.career?.rank ?? 0) * 5)),
    camp: { id: `${w.id}${s.year}`, name: w.name, where: w.where, days: 0, kind: 'soldier', won: w.won, role: 'soldier', how: 'levy', valour: 0, plunder: 0, ransom: 0 },
  };
  return 'BAAK';
}
function finishCampaign(s: GameState, p: Person, sh: ActiveShift): string {
  const camp = sh.camp!;
  const g = MYS(s);
  const rng = R(s);
  const w = warFor(s);
  const deadly = (w?.deadly ?? 1) * (w?.won === false ? 1.5 : 1);
  if (camp.fell || p.stats.health <= 0 || (rng.chance(0.04 * deadly) && !survivesAll(s, p))) {
    if (survivesAll(s, p)) p.stats.health = Math.max(15, p.stats.health);
    else { playerDies(s, rng.chance(0.4) ? `Taken captive at ${camp.where}, and sacrificed` : `Killed at ${camp.where}`); return 'You did not come home. Somewhere, a stairway is being carved with your name on it.'; }
  }
  g.battles += 1;
  if (w?.id === 'calakmul') p.flags.myCalakmul = 1;
  if (w?.id === 'naranjo') p.flags.myNaranjo = 1;
  const lines: string[] = [];
  if (camp.valour >= 3 && rng.chance(0.35 + camp.valour * 0.08)) {
    g.captives += 1; g.standing = clamp(g.standing + 4);
    lines.push(`You took a captive — dragged him home by the hair, stripped, with paper in his ears. You are “he of ${g.captives} captive${g.captives === 1 ? '' : 's'}” now.`);
    if (g.captives >= 5) p.flags.myFiveCaptives = 1;
  }
  if (w?.won) { const loot = P$(s, 4 + camp.plunder * 8 + camp.valour * 2); pay(s, p, loot, 'Gifts', 'Your share of the tribute'); lines.push(`Your share of the spoils: ${money(s, loot)}.`); }
  p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 3);
  g.standing = clamp(g.standing + Math.min(6, camp.valour * 2));
  const next = g.career?.track === 'war' ? MY_TRACKS.war[(g.career?.rank ?? 0) + 1] : undefined;
  if (next && g.career!.rank < 2 && g.standing >= next.standing && rng.chance(0.3 + camp.valour * 0.08 + g.captives * 0.05)) {
    g.career!.rank += 1; g.career!.since = s.year; p.trade = occupation(s, p);
    lines.push(`You have been made ${next.title.split(' — ')[0].toLowerCase()} — ${next.title.split(' — ')[1] ?? ''}.`);
  }
  p.trade = occupation(s, p);
  log(s, `I came home from ${camp.where}.`, camp.won ? 'good' : 'neutral');
  return ['You came home.', ...lines].join(' ');
}
SHIFT_HOOKS.baak = finishCampaign;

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
export function myYear(s: GameState): string[] {
  const p = player(s);
  if (!p.alive) return [];
  const g = MYS(s);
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
  g.drought = rng.chance(hist(s) ? droughtChance(s.year) : 0.08);
  if (g.drought) { g.hard = Math.max(g.hard ?? 0, 1); news(s, 'The rains are late this year. The old men are watching the sky, and the reservoirs are low.', 'bad'); }
  if (g.studyUntil && s.year >= g.studyUntil) { delete g.studyUntil; g.literate = true; stat(p, 'smarts', 3); news(s, 'You can read the glyphs now — the names of kings, the days, the gods.', 'big'); }
  if (g.career && g.career.rank >= 1 && g.career.track === 'court') g.standing = clamp(g.standing + (g.career.rank >= 2 ? 2 : 1));
  rollRaids(s);
  people(s, p);
  if (!p.alive) return g.news;
  chronicle(s, p);
  if (!p.alive) return g.news;
  if (ageOf(s, p) === 5 || ageOf(s, p) === 12) p.trade = occupation(s, p);
  rollEraEvents(s);
  checkAchievements(s);
  return g.news;
}

function yearMoney(s: GameState, p: Person): string {
  const g = MYS(s);
  const rng = R(s);
  const h = head(s, p);
  const house = household(s, h);
  const hh = house.reduce((n, x) => n + (ageOf(s, x) < 12 ? 0.4 : 1), 0);
  const notes: string[] = [];
  const pl = hist(s) ? priceLevel(s.year) : 1;
  const lean = (hard(s) ? 0.8 : 1) * (g.drought ? 0.8 : 1);
  let income = 0;
  if (g.trade && !studying(s) && ageOf(s, p) >= 12 && !g.career) {
    const t = MY_TRADE_BY_ID[g.trade.id]!;
    const earn = Math.round(CB(t.pay * (0.55 + g.trade.skill / 120) * (useCount(s, 'my_work') ? 1.2 : 1) * (useCount(s, 'my_temple') ? 0.85 : 1)) * pl * lean);
    pay(s, h, earn, 'Work', `A year as a ${t.name.toLowerCase()}`); income += earn;
    g.trade.skill = Math.min(100, g.trade.skill + 1);
  }
  const r = careerRank(g);
  if (r && r.pay) { const earn = Math.round(CB(r.pay) * pl); pay(s, h, earn, 'Work', `As ${r.title.split(' — ')[0]}`); income += earn; }
  if (noble(g) && ageOf(s, h) >= 15) { const trib = Math.round(CB(80) * pl * lean); pay(s, h, trib, 'Property', 'Tribute from your lineage’s hamlets: maize, cotton cloth and cacao'); income += trib; }
  if (!r && !g.trade && !studying(s) && ageOf(s, p) >= 15 && !noble(g)) { const earn = Math.round(CB(man(p) ? rng.int(24, 28) : rng.int(16, 20)) * pl * lean); pay(s, h, earn, 'Work', man(p) ? 'Labour for whoever needs it' : 'Weaving and grinding maize for others'); income += earn; }
  const sp = person(s, h.spouseId);
  if (sp?.alive && ageOf(s, sp) >= 15 && ageOf(s, sp) <= 60) {
    const [lo, hi] = man(sp) ? (noble(g) ? [0, 0] : g.cls === 'ppolom' ? [55, 75] : g.cls === 'tzib' ? [40, 50] : [28, 34]) : noble(g) ? [0, 0] : [16, 20];
    if (hi > 0) { const add = Math.round(CB(rng.int(lo, hi)) * pl * lean); pay(s, h, add, 'Work', `${sp.first}’s ${man(sp) ? 'earnings' : 'weaving'}`); income += add; }
  }
  // tribute to the lords: maize, cloth and labour
  let tax = 0;
  if (ageOf(s, h) >= 15 && !noble(g)) { tax = Math.round(CB(g.place === HAMLET ? 3 : 2) * pl); pay(s, h, -tax, 'Tax', 'Tribute to the lords: maize, cotton cloth and labour'); }
  const keep = g.place === HAMLET ? 0.8 : 1;
  const living = Math.round(CB(hh * KEEP_ADULT * keep + (noble(g) ? 30 : 0)) * pl);
  pay(s, h, -living, 'Living', `Maize, beans, chillies, salt and cloth for ${yearLabel(s.year)}${noble(g) ? ', and feasts for the lineage' : ''}`);
  if (hard(s)) notes.push('A hard year.');
  if (h.cash < 0) notes.push('We owe maize to our kin, to be paid back at the harvest.');
  for (const t of notes) log(s, t, 'neutral');
  return [`${yearLabel(s.year)}: ${money(s, income)} came in; the household cost ${money(s, living + tax)}.`, ...notes].join(' ');
}

function people(s: GameState, p: Person): void {
  const g = MYS(s);
  const rng = R(s);
  const y = s.year;
  const famine = g.drought ? 1.5 : 1;
  for (const o of Object.values(s.people)) {
    if (!o.alive || o.id === p.id || o.country !== MY_C) continue;
    const a = ageOf(s, o);
    const q = (a < 1 ? 0.2 : a < 5 ? 0.04 : a < 15 ? 0.007 : 0.01 * Math.exp(0.06 * (a - 20))) * famine;
    const fam = p.rels[o.id] && ['parent', 'child', 'spouse', 'sibling'].includes(p.rels[o.id]!.kind);
    if (rng.chance(Math.min(0.6, q)) && !(fam && cheatOn(s, 'protectFamily'))) {
      o.alive = false; o.deathYear = y;
      o.deathCause = g.drought && rng.chance(0.4) ? 'Hunger, after the rains failed' : a < 5 ? rng.pick(['Fever', 'The flux', 'Worms']) : a > 60 ? 'Old age' : rng.pick(['Fever', 'A snakebite', 'A fall from a temple', 'The coughing sickness']);
      if (p.rels[o.id]) news(s, `${fullName(o)} died (${o.deathCause.toLowerCase()}), and was buried under the floor of the house, with a jade bead in the mouth.`, fam ? 'bad' : 'neutral');
      if (fam) stat(p, 'happiness', -12);
      if (fam && p.parents.includes(o.id) && o.cash > 0) { pay(s, p, o.cash, 'Inheritance', `From ${fullName(o)}`); o.cash = 0; }
    }
  }
  const sp = person(s, p.spouseId);
  const mother = p.gender === 'female' ? p : sp?.gender === 'female' ? sp : undefined;
  const father = mother === p ? sp : p;
  if (sp?.alive && mother && father && ageOf(s, mother) >= 15 && ageOf(s, mother) <= 42 && rng.chance(0.25)) {
    const kid = birth(s, { birthYear: y, parents: [father, mother], place: g.place, last: father.last, cls: g.cls });
    kid.sig = true; kid.trade = 'Child'; kid.flags.keep = 1;
    relate(s, p, kid, 'child', 'parent', 90, 90);
    relate(s, sp, kid, 'child', 'parent', 90, 90);
    news(s, `${kid.first} was born, on a day the daykeeper says is ${rng.pick(['lucky', 'strong', 'difficult, but not bad', 'good for a warrior', 'good for a weaver'])}.`, 'big');
    if (mother === p && !survivesAll(s, p) && rng.chance(0.015)) { playerDies(s, 'Childbed — and she goes to the heaven of warriors'); return; }
  }
  const age = ageOf(s, p);
  applyYearCheats(s, p);
  stat(p, 'health', ((85 - Math.max(0, age - 25) * 0.9) - p.stats.health) * 0.25);
  if (age > 30) stat(p, 'looks', -rng.float(0, 1.1));
  const q = (age < 1 ? 0.14 : age < 5 ? 0.03 : age < 15 ? 0.006 : 0.008 * Math.exp(0.06 * (age - 20))) * clamp(Math.exp((60 - p.stats.health) / 25), 0.4, 6) * famine;
  if (!survivesAll(s, p) && (p.stats.health <= 0 || rng.chance(Math.min(0.6, q)))) { playerDies(s, age > 60 ? 'Old age' : g.drought ? 'Hunger and fever, in a year without rain' : rng.pick(['Fever', 'A snakebite', 'The coughing sickness'])); return; }
  if (survivesAll(s, p) && p.stats.health <= 0) p.stats.health = 1;
}

function chronicle(s: GameState, p: Person): void {
  const g = MYS(s);
  if (!hist(s)) return;
  const k = katunEnd(s.year);
  if (k && !g.seen.includes(`katun${s.year}`)) { g.seen.push(`katun${s.year}`); news(s, `This year the katun ends: ${k}. Twenty years of three hundred and sixty days are complete, and the king will scatter incense and raise a stela.`, 'neutral'); }
  for (const c of MY_CHRONICLE) {
    if (c.y !== s.year || g.seen.includes(c.id)) continue;
    g.seen.push(c.id);
    news(s, c.text, c.tone);
    switch (c.fx) {
      case 'calakmul': stat(p, 'happiness', 4); break;
      case 'last': if (g.place === TIKAL) p.flags.myLast = 1; break;
      case 'abandon': if (g.place === TIKAL || g.place === UAXACTUN) { g.hard = Math.max(g.hard ?? 0, 2); if (g.career?.track === 'court') { delete g.career; p.trade = occupation(s, p); news(s, 'There is no court left to serve.', 'bad'); } } break;
      default: break;
    }
  }
}

function rollRaids(s: GameState): void {
  const g = MYS(s);
  const rng = R(s);
  g.raids ??= {};
  if (rng.chance(hist(s) ? 0.1 : 0.12)) g.raids[s.year] = rng.pick(hist(s) ? RAID_TARGETS : ['Calakmul', 'Naranjo', 'Caracol', 'Dos Pilas', 'a rival city']);
  for (const k of Object.keys(g.raids)) if (Number(k) < s.year - 3) delete g.raids[Number(k)];
}

/** Plain numbers for the screen. */
export function myView(s: GameState) {
  const g = MYS(s);
  const p = player(s);
  const w = warFor(s);
  const r = careerRank(g);
  return {
    year: yearLabel(s.year), longCount: longCount(s.year), katun: hist(s) ? katunEnd(s.year) : undefined, ruler: rulerOf(s.year), cls: MY_CLASS_NAME[g.cls], faith: MY_FAITH_NAME[g.faith], place: placeName(s, g),
    literate: !!g.literate, studying: g.studyUntil ? yearLabel(g.studyUntil) : undefined, standing: Math.round(g.standing), drought: !!g.drought, captives: g.captives,
    trade: g.trade ? { ...g.trade, name: MY_TRADE_BY_ID[g.trade.id]!.name } : undefined, career: r?.title, war: w ? { name: w.name, where: w.where } : undefined, hard: hard(s),
    harvests: g.harvests, paintings: g.paintings, battles: g.battles, news: g.news, purse: purse(s, p),
  };
}

export function myHeir(s: GameState, h: Person): void {
  const g = MYS(s);
  delete g.career; delete g.studyUntil; delete g.oldTrade;
  if (g.trade && MY_TRADE_BY_ID[g.trade.id]!.who === 'men' && !man(h)) delete g.trade;
  if (g.trade && MY_TRADE_BY_ID[g.trade.id]!.who === 'women' && man(h)) delete g.trade;
  if (g.trade && MY_TRADE_BY_ID[g.trade.id]!.literate) delete g.trade;
  if (!lettered(g)) delete g.literate;
  g.captives = 0; g.harvests = 0; g.paintings = 0; g.battles = 0;
  g.standing = Math.round(g.standing * 0.7);
  h.trade = occupation(s, h);
}
ERA_HOOKS.myHeir = myHeir;
