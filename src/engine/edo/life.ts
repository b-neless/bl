// Edo Japan: a life in the shogun’s capital from 1700, lived a year at a time.
// Farm, work a craft, run a shop or a bathhouse; serve the shogun as a samurai;
// rise in a merchant house from apprentice to master; act on the kabuki stage
// (performances played as situations); join the ward’s fire brigade (fires played
// as situations — Edo burned every few years); write haiku, buy prints, go on
// pilgrimage to Ise; and live through the forty-seven rōnin, Fuji’s eruption, the
// famines and riots, Perry’s black ships and the end of the shogunate. Women ran
// shops, inns and bathhouses and taught in the temple schools, but did not serve
// the shogun or act on the kabuki stage after 1629; the game says so where it
// matters. Deterministic: R(s) only.
import type { GameState, Person, Gender, ActiveShift } from '../types.js';
import type { EdoState } from './etypes.js';
import { clamp } from '../rng.js';
import { R, player, person, ageOf, log, fullName, relate, pay, stat, ext, money, use, useCount } from '../core.js';
import { makePerson } from '../people.js';
import { emptyState, playerDies, checkAchievements, ERA_HOOKS } from '../sim.js';
import { snapshot } from '../chrono.js';
import { addFact } from '../worldtick.js';
import { survivesAll, applyYearCheats } from '../cheats.js';
import { cheatOn } from '../cheatflags.js';
import { shiftNames, shiftView, shiftChoose, finishShift, SHIFT_HOOKS } from '../shifts.js';
import { rollEraEvents } from '../events.js';
import { deckCards } from '../content.js';
import {
  RYO, EDO_START, EDO_C, EDO_CLASS_NAME, EDO_FAITH_NAME, shogunOf, meiji, EDO_CHRONICLE, EDO_TRADES, EDO_TRADE_BY_ID,
  EDO_SERVICE, EDO_HOUSE, EDO_STAGE, LAND_YIELD, LAND_PRICE, ISE_COST, WARDS, SAMURAI_QUARTER, FARM_VILLAGE,
  type EdoClass, type EdoFaith, type EdoRank,
} from '../../content/edo.js';

export function ES(s: GameState): EdoState { if (!s.edo) throw new Error('Not an Edo game'); return s.edo; }
export const isEdo = (s: GameState) => s.era === 'edo' && !!s.edo;
export const yearLabel = (y: number): string => `${y}`;
const man = (p: Person) => p.gender === 'male';
const TRACKS: Record<'service' | 'house' | 'stage', EdoRank[]> = { service: EDO_SERVICE, house: EDO_HOUSE, stage: EDO_STAGE };
export function careerRank(g: EdoState): EdoRank | undefined { return g.career ? TRACKS[g.career.track][g.career.rank] : undefined; }
const shortTitle = (r: EdoRank) => r.title.replace(/ \(.*\)$/, '');
const city = (s: GameState) => (meiji(s.year) ? 'Tokyo' : 'Edo');

// Japanese names put the family name first. Merchants are known by their shop’s name.
const SURNAMES: Record<EdoClass, readonly string[]> = {
  farmer: ['Tanaka', 'Yamada', 'Suzuki', 'Takahashi', 'Kobayashi', 'Nakamura', 'Ishikawa'],
  artisan: ['Kato', 'Sato', 'Ito', 'Watanabe', 'Kimura', 'Hayashi', 'Inoue'],
  merchant: ['Echigoya', 'Shirokiya', 'Ōmiya', 'Iseya', 'Kinokuniya', 'Daimaruya', 'Masuya'],
  samurai: ['Ōishi', 'Hori', 'Yoshida', 'Mizuno', 'Okada', 'Shimizu', 'Kondō', 'Sakakibara'],
  ronin: ['Horibe', 'Kataoka', 'Okuno', 'Hayami', 'Mase', 'Tominomori', 'Isogai'],
};
function birth(s: GameState, o: { birthYear: number; gender?: Gender; parents?: Person[]; ward: string; first?: string; last?: string }): Person {
  const x = makePerson(s, { birthYear: o.birthYear, country: EDO_C, city: o.ward, wealthClass: 1, ...(o.parents ? { parents: o.parents } : {}), ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  x.flags.sf = 1;
  if (o.last) x.last = o.last;
  if (o.first) x.first = o.first;
  return x;
}

// ------------------------------------------------------------ a new life
export interface EdoStart { seed?: number; first?: string; gender?: Gender; cls?: EdoClass; faith?: EdoFaith; start?: 'born' | 'youth' | 'adult'; history?: 'historical' | 'alternate' }
const START: Record<EdoClass, { land: number; cash: number; standing: number; trade?: string; stipend: number }> = {
  farmer: { land: 3, cash: 2, standing: 15, trade: 'farmer', stipend: 0 },
  artisan: { land: 0, cash: 3, standing: 15, trade: 'carpenter', stipend: 0 },
  merchant: { land: 0, cash: 40, standing: 25, trade: 'bathhouse', stipend: 0 },
  samurai: { land: 0, cash: 6, standing: 40, stipend: 12 },
  ronin: { land: 0, cash: 2, standing: 20, stipend: 0 },
};

export function newEdoGame(o: EdoStart = {}): GameState {
  const seed = (o.seed ?? Math.floor(Math.random() * 2 ** 31)) >>> 0;
  const s = emptyState(seed, EDO_START);
  s.era = 'edo';
  const rng = R(s);
  const cls = o.cls ?? 'farmer';
  const faith: EdoFaith = o.faith ?? 'pureland';
  const st = START[cls];
  const ward = cls === 'samurai' ? SAMURAI_QUARTER : cls === 'farmer' ? FARM_VILLAGE : rng.pick(WARDS);
  const myAge = o.start === 'born' ? 0 : o.start === 'adult' ? 20 : 16;
  const fam = rng.pick(SURNAMES[cls]);
  const father = birth(s, { birthYear: EDO_START - myAge - rng.int(26, 38), gender: 'male', ward, last: fam });
  const mother = birth(s, { birthYear: EDO_START - myAge - rng.int(18, 28), gender: 'female', ward, last: fam });
  relate(s, father, mother, 'spouse', 'spouse', rng.int(45, 80)); father.spouseId = mother.id; mother.spouseId = father.id;
  const me = birth(s, { birthYear: EDO_START - myAge, parents: [father, mother], ward, last: fam, ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  s.playerId = me.id; me.wasPlayer = true; me.sig = true;
  relate(s, me, father, 'parent', 'child', 70, 80);
  relate(s, me, mother, 'parent', 'child', 80, 85);
  for (let i = 0; i < rng.int(1, 3); i++) {
    const sb = birth(s, { birthYear: Math.max(mother.birthYear + 15, EDO_START - rng.int(Math.max(0, myAge - 8), myAge + 8)), parents: [father, mother], ward, last: fam });
    if (ageOf(s, sb) < 0) continue;
    relate(s, me, sb, 'sibling', 'sibling', rng.int(45, 80)); sb.sig = true; sb.flags.keep = 1;
  }
  for (const x of [father, mother]) { x.sig = true; x.flags.keep = 1; }
  father.trade = cls === 'samurai' ? 'Retainer of the shogun' : cls === 'ronin' ? 'Rōnin — teaching swordsmanship' : EDO_TRADE_BY_ID[st.trade ?? 'farmer']!.name;
  mother.trade = cls === 'farmer' ? 'Farmer' : cls === 'merchant' ? 'Mistress of the shop' : cls === 'samurai' ? 'Mistress of the household' : 'Seamstress';
  const patron = birth(s, { birthYear: EDO_START - rng.int(40, 58), gender: 'male', ward: cls === 'samurai' ? SAMURAI_QUARTER : 'Nihonbashi', last: cls === 'samurai' || cls === 'ronin' ? rng.pick(SURNAMES.samurai) : rng.pick(SURNAMES.merchant) });
  patron.trade = cls === 'samurai' || cls === 'ronin' ? 'A bannerman of the shogun' : 'Master of a great house in Nihonbashi'; patron.sig = true; patron.flags.keep = 1; patron.cash = RYO(5000);
  relate(s, me, patron, 'boss', 'coworker', 40, 35);
  for (let i = 0; i < 5; i++) {
    const n = birth(s, { birthYear: EDO_START - myAge - rng.int(-4, 10), ward, last: rng.pick(SURNAMES[rng.pick(['farmer', 'artisan', 'merchant'] as const)]) });
    n.trade = ageOf(s, n) < 12 ? 'Child' : rng.pick(['Carpenter', 'Weaver', 'Soba stall keeper', 'Fishmonger', 'Plasterer', 'Pedlar', 'Fireman']);
    n.sig = true; n.flags.keep = 1;
    if (myAge >= 6) relate(s, me, n, 'friend', 'friend', rng.int(35, 65));
  }
  const tradeId = st.trade && !man(me) && EDO_TRADE_BY_ID[st.trade]!.who === 'men' ? 'weaver' : st.trade;
  s.edo = { cls, faith, history: o.history ?? 'historical', ward, land: st.land, stipend: st.stipend, standing: st.standing, fires: 0, performances: 0, poetry: 0, prints: 0, seen: [], news: [],
    ...(tradeId && myAge >= 14 ? { trade: { id: tradeId, skill: 30, since: EDO_START } } : {}),
    ...(cls === 'samurai' && myAge >= 18 && man(me) ? { career: { track: 'service' as const, rank: 0, since: EDO_START } } : {}) };
  if (myAge >= 16) me.cash = RYO(st.cash); else father.cash = RYO(st.cash);
  me.trade = occupation(s, me);
  log(s, `I was ${myAge ? `born ${myAge} years ago` : 'born'} in ${ward === FARM_VILLAGE ? 'a village outside Edo' : `Edo, in ${ward}`}, to a ${EDO_FAITH_NAME[faith].toLowerCase()} family. ${EDO_CLASS_NAME[cls]}.`, 'big');
  if (faith === 'hidden') log(s, 'Like every family we are registered at the Buddhist temple. In secret, behind a sliding panel, there is a statue of Kannon holding a child — who is really the Virgin Mary.', 'neutral');
  if (myAge > 0) log(s, `It is ${s.year}, in the time of ${shogunOf(s.year)}. I am ${fullName(me)}, ${myAge} years old.`, 'neutral');
  chronicle(s, me);
  snapshot(s, 'year', `Start · ${s.year}`);
  return s;
}

// ------------------------------------------------------------ helpers
function household(s: GameState, p: Person): Person[] {
  const out = [p];
  const sp = person(s, p.spouseId);
  if (sp?.alive) out.push(sp);
  for (const id of p.children) { const c = person(s, id); if (c?.alive && ageOf(s, c) < 18) out.push(c); }
  for (const id of p.parents) { const c = person(s, id); if (c?.alive && ageOf(s, c) >= 60) out.push(c); }
  return out;
}
function supported(s: GameState, p: Person): boolean { return ageOf(s, p) < 18 && p.parents.some((id) => person(s, id)?.alive); }
function head(s: GameState, p: Person): Person { if (!supported(s, p)) return p; return p.parents.map((id) => person(s, id)).find((x) => x?.alive) ?? p; }
function spend(s: GameState, p: Person, f: number, what: string): void { const h = head(s, p); if (h === p) pay(s, p, -f, 'Living', what); else h.cash -= f; }
function purse(s: GameState, p: Person): number { return head(s, p).cash; }
function news(s: GameState, t: string, tone: 'good' | 'bad' | 'neutral' | 'big' = 'neutral'): void { log(s, t, tone); ES(s).news.push(t); }
const samuraiBorn = (g: EdoState) => g.cls === 'samurai' || g.cls === 'ronin';
export function occupation(s: GameState, p: Person): string {
  const g = ES(s);
  const age = ageOf(s, p);
  if (age < 7) return 'Child';
  if (age < 14) return 'At the temple school';
  const r = careerRank(g);
  if (r) return shortTitle(r);
  if (g.trade) return EDO_TRADE_BY_ID[g.trade.id]!.name;
  if (g.cls === 'samurai') return man(p) ? (g.stipend ? 'Samurai awaiting a post' : 'Former samurai') : 'Mistress of a samurai household';
  if (g.cls === 'ronin') return man(p) ? 'Rōnin' : 'Seamstress';
  if (g.land >= 6) return man(p) ? 'Village landowner' : 'Mistress of the household';
  return 'Day labourer';
}
const hungry = (s: GameState) => (ES(s).famine ?? 0) > 0;

// ------------------------------------------------------------ actions
export interface EdoAction { id: string; label: string; group: string; locked?: string; hint?: string }
export function edoActions(s: GameState, p: Person): EdoAction[] {
  const out: EdoAction[] = [];
  const add = (id: string, label: string, group: string, locked?: string, hint?: string) => out.push({ id, label, group, ...(locked ? { locked } : {}), ...(hint ? { hint } : {}) });
  if (!p.alive) return out;
  const g = ES(s);
  const age = ageOf(s, p);
  if (s.shift?.kind === 'hikeshi' || s.shift?.kind === 'butai') { add('e_continue', s.shift.kind === 'hikeshi' ? 'Back to the fire' : 'Back to the stage', 'Now'); return out; }
  const once = (k: string, n = 1) => (useCount(s, k) >= n ? 'Done this year.' : undefined);
  const cash = purse(s, p);
  const W = 'Work';
  if (age < 7) add('e_play', 'Fly kites and spin tops in the lane', W, once('e_play', 2));
  else if (age < 14) {
    add('e_school', 'Learn reading, writing and the abacus at the temple school', W, once('e_school'), 'Boys and girls together — Edo reads more than any city in the world.');
    add('e_help', man(p) ? 'Help in the fields or the workshop' : 'Help at home and in the shop', W, once('e_help'));
  } else {
    if (g.trade) {
      const t = EDO_TRADE_BY_ID[g.trade.id]!;
      add('e_work', `Work hard as a ${t.name.toLowerCase()} this year (skill ${Math.round(g.trade.skill)})`, W, once('e_work'), 'More money and skill, at a cost to your health.');
      if (!g.trade.shop && g.trade.skill >= 40) add('e_shop', `Open a shop under your own curtain (${money(s, RYO(15))})`, W, cash < RYO(15) ? `You need ${money(s, RYO(15))}.` : undefined);
      add('e_quit', 'Give up your trade', W);
    } else if (!g.career) {
      for (const t of EDO_TRADES) {
        const lock = t.who === 'men' && !man(p) ? 'Men’s work.' : t.who === 'women' && man(p) ? 'Women’s work.' : t.min && p.stats.smarts < t.min ? `Needs smarts ${t.min}.` : g.cls === 'samurai' && !['teacher', 'physician'].includes(t.id) ? 'Samurai do not trade — though many poor ones make umbrellas at home, quietly.' : undefined;
        add(`e_trade:${t.id}`, `Take up a trade: ${t.name.toLowerCase()}`, 'Choose a trade', lock, t.desc);
      }
      if (g.cls === 'samurai' && age >= 16) add('e_umbrellas', 'Make umbrellas at home, quietly', W, once('e_umbrellas'), 'A stipend does not go as far as it used to.');
    }
    if (age >= 18 && !samuraiBorn(g)) add('e_buyland', `Buy a rice field (${money(s, RYO(LAND_PRICE))})`, W, cash < RYO(LAND_PRICE) ? `You need ${money(s, RYO(LAND_PRICE))}.` : undefined, `About ${LAND_YIELD} ryō a year after the lord’s half.`);
    if (age >= 18 && g.land > 0) add('e_sellland', `Sell a field (${money(s, RYO(LAND_PRICE))})`, W);
  }
  // --- careers
  const C = 'Careers';
  if (age >= 12) {
    const r = careerRank(g);
    if (g.career && r) {
      const next = TRACKS[g.career.track][g.career.rank + 1];
      if (next && g.career.track !== 'stage') {
        const lock = once('e_promote') ?? (g.standing < next.standing ? `You need standing ${next.standing}.` : next.smarts && p.stats.smarts < next.smarts ? `Needs smarts ${next.smarts}.` : undefined);
        add('e_promote', g.career.track === 'service' ? `Seek a post: ${shortTitle(next)}` : `Seek promotion: ${shortTitle(next)}`, C, lock);
      }
      if (g.career.track === 'stage') add('e_stage', 'Take the stage this season', C, once('e_stage'), 'The season opens in the eleventh month with the face-showing performance.');
      add('e_leavecareer', g.career.track === 'service' ? 'Resign your post' : g.career.track === 'house' ? 'Leave the house' : 'Leave the stage', C);
    } else if (!g.career) {
      if (age >= 16) add('e_service', 'Enter the shogun’s service', C, !man(p) ? 'Women served in the inner palace, but did not hold office.' : !samuraiBorn(g) ? 'Only samurai serve the shogun.' : meiji(s.year) ? 'The shogunate is gone.' : g.cls === 'ronin' && g.standing < 30 ? 'Few are hiring rōnin. You need standing 30.' : undefined, 'A stipend, two swords, and duty.');
      add('e_house', 'Apprentice yourself to a great merchant house', C, !man(p) ? 'The great houses took boys as apprentices; women ran their own shops.' : samuraiBorn(g) ? 'A samurai counting coins behind a counter? Your father would never allow it.' : age > 25 ? 'Too old to start as an apprentice.' : undefined, 'Sweep the floor at ten; run the shop at forty — if you are lucky.');
      if (age >= 14) add('e_kabuki', 'Join a kabuki troupe', C, !man(p) ? 'Women have been banned from the kabuki stage since 1629.' : g.cls === 'samurai' ? 'A samurai on the kabuki stage? Your family would disown you.' : undefined, 'Men play the women’s roles too.');
    }
  }
  // --- the fire brigade
  const Fi = 'The fire brigade';
  if (age >= 16) {
    if (!g.brigade) add('e_brigade', 'Join the ward’s fire brigade', Fi, !man(p) ? 'The brigades were men — the women of the ward kept the buckets filled.' : age > 50 ? 'Too old to start.' : undefined, 'Hooks, ladders, and the brigade’s standard on the roof of the burning house.');
    else {
      if (g.fire) add('e_fire', `Turn out for the fire in ${g.fire}`, Fi, once('e_fire'));
      else add('e_drillfire', 'Drill with the brigade', Fi, once('e_drillfire'));
      add('e_leavebrigade', 'Leave the brigade', Fi);
    }
  }
  // --- the floating world
  const F = 'The floating world';
  if (age >= 6) add('e_hanami', 'View the cherry blossoms at Ueno', F, once('e_hanami'));
  add('e_temple', g.faith === 'hidden' ? 'Pray in secret before the hidden image' : g.faith === 'nichiren' ? 'Chant the Lotus Sutra at the temple' : 'Visit the temple at Asakusa', F, once('e_temple'));
  if (age >= 8) add('e_bath', 'Go to the bathhouse', F, once('e_bath'));
  if (age >= 8) add('e_theatre', `See kabuki${s.year >= 1842 ? ' at Saruwaka-chō' : ' at the Nakamura-za'} (${money(s, RYO(0.2))})`, F, once('e_theatre') ?? (cash < RYO(0.2) ? `It costs ${money(s, RYO(0.2))}.` : undefined));
  if (age >= 10) add('e_print', `Buy a woodblock print (${money(s, 32)})`, F, once('e_print', 3) ?? (cash < 32 ? 'You need 32 mon.' : undefined), `Actors, beauties and views of Fuji, the price of a bowl of noodles. You have ${g.prints}.`);
  if (age >= 14) add('e_haiku', 'Write a haiku', F, once('e_haiku'), `Your skill: ${Math.round(g.poetry)}.`);
  if (age >= 16) add('e_kukai', 'Join a haikai gathering', F, once('e_kukai') ?? (g.poetry < 25 && p.stats.smarts < 60 ? 'You need to be a poet (skill 25) or a sharp mind (smarts 60).' : undefined));
  if (age >= 14 && man(p)) add('e_dojo', 'Practise at a fencing school', F, once('e_dojo'), samuraiBorn(g) ? 'Your swords are your soul, they say.' : 'Townsmen have started learning too.');
  if (age >= 16) add('e_ise', g.okage === s.year ? 'Go on pilgrimage to Ise — the road is feeding pilgrims this year' : `Go on pilgrimage to Ise (${money(s, RYO(ISE_COST))})`, F, p.flags.edoIse ? 'You have made the pilgrimage.' : g.okage !== s.year && cash < RYO(ISE_COST) ? `It costs ${money(s, RYO(ISE_COST))}.` : undefined, 'Three weeks on the Tōkaidō there, three weeks back.');
  // --- home
  const H = 'Home & family';
  if (age >= 18) add('e_feast', `Hold a party at a teahouse (${money(s, RYO(1))})`, H, once('e_feast') ?? (cash < RYO(1) ? `It costs ${money(s, RYO(1))}.` : undefined));
  if (age >= 16 && !p.spouseId) add('e_marry', 'Ask a go-between to arrange a marriage', H, once('e_marry'), 'Families of the same station, and a go-between to smooth everything.');
  return out;
}

export function edoAct(s: GameState, p: Person, id: string): string {
  const a = edoActions(s, p).find((x) => x.id === id);
  if (!a) return 'Not now.';
  if (a.locked) return a.locked;
  const g = ES(s);
  const rng = R(s);
  const [verb, arg] = id.split(':');
  switch (verb) {
    case 'e_continue': return 'CONTINUE';
    case 'e_play': use(s, 'e_play'); stat(p, 'happiness', 3); return rng.pick(['Your kite, painted with a warrior’s face, beat the kite next door.', 'You spun your top longer than anyone in the lane.', 'You watched the street performers at the bridge.']);
    case 'e_school': use(s, 'e_school'); stat(p, 'smarts', 3); return 'Characters copied over and over on old paper until it was black, and the abacus clicking.';
    case 'e_help': use(s, 'e_help'); ext(p, 'fitness', 2); return 'A long day of work.';
    case 'e_trade': { const t = EDO_TRADE_BY_ID[arg!]!; g.trade = { id: t.id, skill: 15, since: s.year }; p.trade = t.name; return `You have taken up a trade: ${t.name.toLowerCase()}. ${t.desc}`; }
    case 'e_work': use(s, 'e_work'); stat(p, 'health', -2); g.trade!.skill = Math.min(100, g.trade!.skill + 4); return 'Dawn to dark. Your name is getting known in the ward.';
    case 'e_shop': spend(s, p, RYO(15), 'A shop'); g.trade!.shop = true; g.standing = clamp(g.standing + 4); return 'Your own shop, with your name dyed white on an indigo curtain over the door.';
    case 'e_quit': delete g.trade; p.trade = occupation(s, p); return 'You have given up your trade.';
    case 'e_umbrellas': { use(s, 'e_umbrellas'); const earn = RYO(rng.float(1, 2)); pay(s, head(s, p), earn, 'Work', 'Umbrellas made at home'); return `Oiled paper on bamboo ribs, late into the night with the shutters closed. You earned ${money(s, earn)}.`; }
    case 'e_buyland': spend(s, p, RYO(LAND_PRICE), 'A rice field'); g.land += 1; return 'A rice field in the village, entered in the village register in your name.';
    case 'e_sellland': g.land -= 1; pay(s, head(s, p), RYO(LAND_PRICE), 'Property', 'Land sold'); return 'Sold.';
    case 'e_service': g.career = { track: 'service', rank: 0, since: s.year }; delete g.trade; p.trade = occupation(s, p); if (g.cls === 'ronin') { g.cls = 'samurai'; g.stipend = 8; } return 'You have entered the shogun’s service. Guard duty at the castle gates, ceremony, and paperwork.';
    case 'e_house': g.career = { track: 'house', rank: 0, since: s.year }; delete g.trade; p.trade = occupation(s, p); return 'You sweep the shop floor before dawn, run errands all day, and sleep under the counter. One day you might be head clerk.';
    case 'e_kabuki': g.career = { track: 'stage', rank: 0, since: s.year }; delete g.trade; p.trade = occupation(s, p); return 'You carry spears in the crowd scenes and practise the poses, the walks and the voices.';
    case 'e_promote': return promote(s, p);
    case 'e_leavecareer': delete g.career; p.trade = occupation(s, p); return 'You have left.';
    case 'e_stage': return startStage(s, p);
    case 'e_brigade': g.brigade = true; ext(p, 'fitness', 2); return 'You have joined the ward’s brigade: a padded coat with the brigade’s mark on the back, and a fire hook.';
    case 'e_leavebrigade': delete g.brigade; return 'You have handed back your coat.';
    case 'e_fire': return startFire(s, p);
    case 'e_drillfire': use(s, 'e_drillfire'); ext(p, 'fitness', 3); return 'Ladders, hooks, and the standard-bearer’s dance on the ladder top at the New Year display.';
    case 'e_hanami': use(s, 'e_hanami'); stat(p, 'happiness', 5); return 'Under the blossoms at Ueno with a picnic box and sake, and everyone in Edo there with you.';
    case 'e_temple': use(s, 'e_temple'); stat(p, 'happiness', 2); ext(p, 'stress', -3); return g.faith === 'hidden' ? 'The panel slid back, the old prayers in words nobody understands any more, and the panel closed.' : g.faith === 'nichiren' ? 'Namu myōhō renge kyō, over and over, with the drums.' : 'Incense smoke at Sensō-ji, and a fortune slip: “middling luck”.';
    case 'e_bath': use(s, 'e_bath'); ext(p, 'stress', -3); stat(p, 'happiness', 2); return 'Hot water up to your chin, and all the news of the ward.';
    case 'e_theatre': use(s, 'e_theatre'); spend(s, p, RYO(0.2), 'The theatre'); stat(p, 'happiness', 5); return rng.pick(['The Chūshingura — the forty-seven rōnin — from dawn to dusk. The whole house wept.', 'A star crossed his eyes in a great mie pose, and the crowd shouted his house name.', 'A ghost play. Lanterns, smoke, and a woman with her face falling off.']);
    case 'e_print': use(s, 'e_print'); spend(s, p, 32, 'A print'); g.prints += 1; p.flags.edoPrints = g.prints; stat(p, 'happiness', 2); return `${rng.pick(['A kabuki star in a fierce pose', 'A beauty of the Yoshiwara looking at herself in a mirror', 'Rain on a bridge', 'A wave, and Fuji behind it'])}. You have ${g.prints} prints now.`;
    case 'e_haiku': use(s, 'e_haiku'); g.poetry = Math.min(100, g.poetry + rng.int(3, 8) + p.stats.smarts / 40); return `You wrote a haiku about ${rng.pick(['a frog and an old pond — no, that has been done', 'the first snow on the roof of the bathhouse', 'a crow on a bare branch at evening', 'the summer grass'])}. Your skill: ${Math.round(g.poetry)}.`;
    case 'e_kukai': {
      use(s, 'e_kukai');
      if (rng.chance(clamp((g.poetry - 20) / 100 + (p.stats.smarts - 50) / 200, 0.05, 0.7))) { g.standing = clamp(g.standing + 3); ext(p, 'fame', 3); p.flags.edoHaiku = (p.flags.edoHaiku ?? 0) + 1; return 'Your verse was chosen best of the evening, and the master wrote it in his book.'; }
      return rng.pick(['The master read your verse and said nothing, which said everything.', 'Someone else’s verse about a cicada won.']);
    }
    case 'e_dojo': use(s, 'e_dojo'); ext(p, 'fitness', 2); p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 2); return 'Bamboo swords and padded armour, and the master’s shout.';
    case 'e_ise': {
      const free = g.okage === s.year;
      if (!free) spend(s, p, RYO(ISE_COST), 'The pilgrimage to Ise');
      p.flags.edoIse = 1; stat(p, 'happiness', 10); ext(p, 'stress', -10);
      log(s, 'I made the pilgrimage to the Grand Shrine at Ise.', 'big');
      return free ? 'Dancing all the way, with strangers giving you rice balls and sandals. You bought a charm at the shrine for the whole ward.' : 'Fifty-three stations of the Tōkaidō, the inns, the river crossings, Fuji on your right going and on your left coming back — and the shrine in its forest, plain and ancient.';
    }
    case 'e_feast': use(s, 'e_feast'); spend(s, p, RYO(1), 'A party'); stat(p, 'happiness', 4); g.standing = clamp(g.standing + 1); for (const r of Object.values(p.rels)) if (r.kind === 'friend') r.aff = Math.min(100, r.aff + 3); return 'Sake, grilled eel, and a blind musician with a shamisen.';
    case 'e_marry': return marry(s, p);
    default: return 'Not now.';
  }
}

function promote(s: GameState, p: Person): string {
  const g = ES(s);
  const rng = R(s);
  use(s, 'e_promote');
  const next = TRACKS[g.career!.track][g.career!.rank + 1]!;
  const patron = Object.entries(p.rels).find(([id, r]) => r.kind === 'boss' && person(s, id)?.alive)?.[1];
  const chance = clamp(0.3 + (g.standing - next.standing) / 60 + (p.stats.smarts - (next.smarts ?? 40)) / 150 + (patron ? patron.aff / 400 : 0), 0.06, 0.75);
  if (!rng.chance(chance)) { g.standing = clamp(g.standing - 1); return 'Another was preferred.'; }
  g.career!.rank += 1; g.career!.since = s.year;
  g.standing = clamp(g.standing + 5);
  p.trade = occupation(s, p);
  if (next.id === 'bugyo') { p.flags.edoBugyo = 1; ext(p, 'fame', 8); }
  if (next.id === 'wakadoshiyori') { p.flags.edoCouncil = 1; ext(p, 'fame', 10); }
  if (next.id === 'master') { p.flags.edoMaster = 1; g.cls = 'merchant'; }
  log(s, `I became ${shortTitle(next)}.`, 'big');
  return `You are ${shortTitle(next)} now.`;
}

function marry(s: GameState, p: Person): string {
  const g = ES(s);
  const rng = R(s);
  use(s, 'e_marry');
  const sp = birth(s, { birthYear: s.year - (man(p) ? rng.int(16, 21) : rng.int(20, 28)), gender: man(p) ? 'female' : 'male', ward: g.ward, last: rng.pick(SURNAMES[g.cls]) });
  sp.sig = true; sp.flags.keep = 1;
  // the bride joins her husband’s house and takes its name
  if (man(p)) sp.last = p.last;
  sp.trade = man(p) ? (g.cls === 'farmer' ? 'Farmer' : g.cls === 'samurai' ? 'Mistress of the household' : 'Seamstress') : g.cls === 'samurai' ? 'Retainer of the shogun' : rng.pick(['Carpenter', 'Plasterer', 'Shop clerk', 'Farmer', 'Fishmonger']);
  relate(s, p, sp, 'spouse', 'spouse', rng.int(45, 75), rng.int(45, 75)); p.spouseId = sp.id; sp.spouseId = p.id;
  if (!man(p)) p.last = sp.last;
  const gifts = RYO(g.cls === 'samurai' ? rng.int(3, 10) : g.cls === 'merchant' ? rng.int(5, 30) : rng.float(0.5, 2));
  if (man(p)) pay(s, p, gifts, 'Family', 'The bride’s trousseau'); else spend(s, p, Math.min(gifts, Math.max(0, purse(s, p))), 'Your trousseau');
  stat(p, 'happiness', 6);
  return `You married ${fullName(sp)}. Three cups of sake, three sips each, nine in all — and the go-between made a speech that went on far too long.`;
}

// ------------------------------------------------------------ fires (played as situations)
function startFire(s: GameState, p: Person): string {
  const g = ES(s);
  const rng = R(s);
  use(s, 'e_fire');
  const cards = rng.shuffle([...deckCards(s, 'ed_fire')]).slice(0, 3).map((c) => c.id);
  const names = shiftNames(s, p);
  names.boss = 'The brigade chief';
  s.shift = {
    kind: 'hikeshi', track: 'hikeshi', decks: ['ed_fire'], cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + g.fires * 4 + p.ext.fitness / 4)),
    camp: { id: `fire${s.year}`, name: `The fire in ${g.fire}`, where: g.fire ?? 'the ward', days: 1, kind: 'hikeshi', won: true, role: 'soldier', how: 'volunteer', valour: 0, plunder: 0, ransom: 0 },
  };
  return 'HIKESHI';
}
function finishFire(s: GameState, p: Person, sh: ActiveShift): string {
  const g = ES(s);
  const rng = R(s);
  const camp = sh.camp!;
  if (camp.fell || p.stats.health <= 0) {
    if (survivesAll(s, p)) p.stats.health = Math.max(15, p.stats.health);
    else { playerDies(s, `Killed fighting the fire in ${camp.where}`); return 'The roof came down. The whole brigade walked behind your coffin, carrying the standard.'; }
  }
  g.fires += 1; p.flags.edoFires = g.fires;
  const reward = RYO(0.3 + camp.valour * 0.25);
  pay(s, p, reward, 'Work', 'A reward from the ward');
  g.standing = clamp(g.standing + Math.min(5, camp.valour + 1)); ext(p, 'fame', Math.min(3, camp.valour));
  if (camp.valour >= 4) { p.flags.edoMatoi = 1; addFact(s, p.id, 'fame', 'held the brigade’s standard on a burning roof', true, [], 6); }
  log(s, `I fought the fire in ${camp.where}.`, 'good');
  return [rng.pick(['The fire was stopped at the firebreak you pulled down.', 'By dawn it was out. Three streets gone, but not four.']), `The ward gave the brigade ${money(s, reward)} each.`].join(' ');
}
SHIFT_HOOKS.hikeshi = finishFire;

// ------------------------------------------------------------ the stage (played as situations)
function startStage(s: GameState, p: Person): string {
  const g = ES(s);
  const rng = R(s);
  use(s, 'e_stage');
  const cards = rng.shuffle([...deckCards(s, 'ed_stage')]).slice(0, 3).map((c) => c.id);
  const names = shiftNames(s, p);
  names.boss = 'The theatre manager';
  names.opp = rng.pick(['a rival from the Ichimura-za', 'the star’s favourite pupil', 'an old actor who hates you']);
  s.shift = {
    kind: 'butai', track: 'butai', decks: ['ed_stage'], cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + g.performances * 3 + (g.career?.rank ?? 0) * 8 + p.stats.looks / 5)),
    camp: { id: `stage${s.year}`, name: s.year >= 1842 && s.year < 1868 ? 'The season at Saruwaka-chō' : 'The season at the Nakamura-za', where: city(s), days: 1, kind: 'butai', won: true, role: 'soldier', how: 'volunteer', valour: 0, plunder: 0, ransom: 0 },
  };
  return 'BUTAI';
}
function finishStage(s: GameState, p: Person, sh: ActiveShift): string {
  const g = ES(s);
  const rng = R(s);
  const camp = sh.camp!;
  g.performances += 1;
  const lines: string[] = [];
  const hit = camp.valour >= 3;
  if (hit) { g.standing = clamp(g.standing + 4); ext(p, 'fame', 4); stat(p, 'happiness', 6); lines.push('The audience shouted your house name from the gallery. Print-makers are already drawing you.'); }
  else lines.push(rng.pick(['A solid season. Nobody threw anything.', 'The crowd came for the star, not for you.']));
  const next = EDO_STAGE[(g.career?.rank ?? 0) + 1];
  if (g.career?.track === 'stage' && next && g.standing >= next.standing && rng.chance(0.2 + camp.valour * 0.08)) {
    g.career.rank += 1; g.career.since = s.year; p.trade = occupation(s, p);
    lines.push(`You are a ${shortTitle(next).toLowerCase()} now.`);
    if (next.id === 'senryo') { p.flags.edoSenryo = 1; ext(p, 'fame', 15); log(s, 'I became a thousand-ryō actor.', 'big'); }
  }
  return lines.join(' ');
}
SHIFT_HOOKS.butai = finishStage;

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
export function edoYear(s: GameState): string[] {
  const p = player(s);
  if (!p.alive) return [];
  const g = ES(s);
  if (s.shift) autoShift(s);
  if (!p.alive) return g.news;
  const accounts = yearMoney(s, p);
  snapshot(s, s.year % 10 === 0 ? 'decade' : 'year', `New year ${s.year + 1}`);
  s.prevUse = s.yearUse; s.yearUse = {};
  s.year += 1;
  s.journal.push({ year: s.year, age: ageOf(s, p), lines: [] });
  g.news = accounts ? [accounts] : [];
  if (g.famine) g.famine -= 1;
  const rng = R(s);
  if (rng.chance(0.025)) { g.famine = 1; news(s, 'A cold, wet summer. The rice did not ripen, and the price in the city has doubled.', 'bad'); }
  delete g.fire;
  if (rng.chance(0.3)) { g.fire = rng.pick([...WARDS, 'Yotsuya', 'Kōjimachi', 'Akasaka', 'Ushigome']); news(s, `A fire broke out in ${g.fire} and burned ${rng.int(2, 40)} streets before it was stopped.`, 'neutral'); }
  people(s, p);
  if (!p.alive) return g.news;
  chronicle(s, p);
  if (!p.alive) return g.news;
  if (ageOf(s, p) === 7 || ageOf(s, p) === 14) p.trade = occupation(s, p);
  rollEraEvents(s);
  checkAchievements(s);
  return g.news;
}

function yearMoney(s: GameState, p: Person): string {
  const g = ES(s);
  const rng = R(s);
  const h = head(s, p);
  const hh = household(s, h).length;
  const notes: string[] = [];
  let income = 0;
  const lean = hungry(s) ? 0.5 : 1;
  if (g.land > 0) {
    const crop = Math.round(RYO(g.land * LAND_YIELD) * rng.float(0.75, 1.15) * lean * (s.edo?.seen.includes('fuji') && s.year === 1707 ? 0.3 : 1));
    if (crop > 0) { pay(s, h, crop, 'Farm', 'Rice, after the lord’s half'); income += crop; }
  }
  if (g.stipend > 0) { const st = Math.round(RYO(g.stipend) * (hungry(s) ? 1.3 : 1)); pay(s, h, st, 'Work', `Your stipend: ${g.stipend} koku of rice, sold through the rice brokers`); income += st; }
  if (g.trade && ageOf(s, p) >= 14) {
    const t = EDO_TRADE_BY_ID[g.trade.id]!;
    const earn = Math.round(RYO(t.pay * (0.4 + g.trade.skill / 80) * (useCount(s, 'e_work') ? 1.25 : 1) * (g.trade.shop ? 1.6 : 1) * (t.id === 'farmer' ? lean : 1) * (t.id === 'carpenter' && g.fire ? 1.3 : 1)));
    pay(s, h, earn, 'Work', `A year as a ${t.name.toLowerCase()}`); income += earn;
    g.trade.skill = Math.min(100, g.trade.skill + 1);
  }
  const r = careerRank(g);
  if (r && r.pay > 0) { const earn = RYO(r.pay); pay(s, h, earn, 'Work', `As ${shortTitle(r)}`); income += earn; }
  else if (!g.trade && !g.career && !g.stipend && ageOf(s, p) >= 16 && g.land < 4) { const earn = Math.round(RYO(g.cls === 'ronin' ? rng.float(2.5, 3.5) : rng.float(1.5, 2.5)) * lean); pay(s, h, earn, 'Work', g.cls === 'ronin' ? 'Teaching swordsmanship and guarding merchants' : 'Day labour on the wharves and building sites'); income += earn; }
  const sp = person(s, h.spouseId);
  if (sp?.alive && ageOf(s, sp) >= 16 && ageOf(s, sp) <= 62 && g.cls !== 'samurai') {
    // a husband earns at his family’s station; a wife spins, sews, does piecework or keeps the shop
    const [lo, hi] = man(sp) ? ({ farmer: [2, 3], artisan: [3.5, 5], merchant: [5, 10], ronin: [1.5, 2.5] } as Record<string, [number, number]>)[g.cls] ?? [2, 3] : [1, 1.6];
    const add = Math.round(RYO(rng.float(lo, hi)) * lean); pay(s, h, add, 'Work', `${sp.first}’s work`); income += add;
  }
  const apprentice = g.career?.track === 'house' && g.career.rank === 0;
  const living = Math.round(RYO((apprentice ? 0.3 : hh * 1.2) * (hungry(s) ? 1.5 : 1) + (g.cls === 'samurai' ? 3 : g.cls === 'merchant' ? 1.5 : 0)));
  pay(s, h, -living, 'Living', apprentice ? 'Your keep as an apprentice' : `Rice, rent, charcoal and clothes for ${s.year}`);
  if (hungry(s)) notes.push('It was a hungry year.');
  if (h.cash < 0) {
    notes.push(g.cls === 'samurai' ? 'We borrowed from the rice broker against next year’s stipend.' : 'We had to pawn our winter clothes.');
    if (h.cash < -RYO(12) && g.land > 0) { g.land -= 1; pay(s, h, RYO(LAND_PRICE), 'Property', 'Land sold to pay debts'); notes.push('We sold a field to pay our debts.'); }
  }
  for (const t of notes) log(s, t, 'neutral');
  return [`${s.year}: ${money(s, income)} came in; the household cost ${money(s, living)}.`, ...notes].join(' ');
}

function people(s: GameState, p: Person): void {
  const g = ES(s);
  const rng = R(s);
  const hunger = hungry(s) ? 1.6 : 1;
  const plague = g.history === 'historical' && s.year === 1858 ? 2.5 : 1;
  for (const o of Object.values(s.people)) {
    if (!o.alive || o.id === p.id || o.country !== EDO_C) continue;
    const a = ageOf(s, o);
    const q = (a < 1 ? 0.13 : a < 5 ? 0.03 : a < 15 ? 0.006 : 0.008 * Math.exp(0.055 * (a - 20))) * hunger * plague;
    const fam = p.rels[o.id] && ['parent', 'child', 'spouse', 'sibling'].includes(p.rels[o.id]!.kind);
    if (rng.chance(Math.min(0.6, q)) && !(fam && cheatOn(s, 'protectFamily'))) {
      o.alive = false; o.deathYear = s.year;
      o.deathCause = a < 5 ? 'Smallpox' : a > 60 ? 'Old age' : plague > 1 ? 'Cholera' : rng.pick(['Measles', 'A fever', 'Consumption', 'Childbirth', 'Beriberi']);
      if (o.deathCause === 'Childbirth' && o.gender !== 'female') o.deathCause = 'A fever';
      if (p.rels[o.id]) news(s, `${fullName(o)} died (${o.deathCause.toLowerCase()}).`, fam ? 'bad' : 'neutral');
      if (fam) stat(p, 'happiness', -12);
      if (fam && p.parents.includes(o.id) && o.cash > 0) { pay(s, p, o.cash, 'Inheritance', `From ${fullName(o)}`); o.cash = 0; }
    }
  }
  const sp = person(s, p.spouseId);
  const mother = p.gender === 'female' ? p : sp?.gender === 'female' ? sp : undefined;
  const father = mother === p ? sp : p;
  if (sp?.alive && mother && father && ageOf(s, mother) >= 16 && ageOf(s, mother) <= 42 && rng.chance(0.26)) {
    const kid = birth(s, { birthYear: s.year, parents: [father, mother], ward: g.ward, last: father.last });
    kid.sig = true; kid.trade = 'Child'; kid.flags.keep = 1;
    relate(s, p, kid, 'child', 'parent', 90, 90);
    relate(s, sp, kid, 'child', 'parent', 90, 90);
    news(s, `${kid.first} was born. On the seventh night the name was written on paper and hung up for the household to see.`, 'big');
    if (mother === p && !survivesAll(s, p) && rng.chance(0.015)) { playerDies(s, 'Childbirth'); return; }
  }
  const age = ageOf(s, p);
  applyYearCheats(s, p);
  stat(p, 'health', ((87 - Math.max(0, age - 25) * 0.9) - p.stats.health) * 0.25);
  if (age > 30) stat(p, 'looks', -rng.float(0, 1.2));
  const q = (age < 1 ? 0.08 : age < 5 ? 0.02 : age < 15 ? 0.005 : 0.008 * Math.exp(0.055 * (age - 20))) * clamp(Math.exp((60 - p.stats.health) / 25), 0.4, 6) * hunger * plague;
  if (!survivesAll(s, p) && (p.stats.health <= 0 || rng.chance(Math.min(0.6, q)))) { playerDies(s, age > 60 ? 'Old age' : plague > 1 ? 'Cholera' : rng.pick(['A fever', 'Consumption', 'Beriberi', 'Measles'])); return; }
  if (survivesAll(s, p) && p.stats.health <= 0) p.stats.health = 1;
}

function chronicle(s: GameState, p: Person): void {
  const g = ES(s);
  if (g.history !== 'historical') return;
  const rng = R(s);
  for (const c of EDO_CHRONICLE) {
    if (c.y !== s.year || g.seen.includes(c.id)) continue;
    g.seen.push(c.id);
    news(s, c.text, c.tone);
    switch (c.fx) {
      case 'ronin': if (ageOf(s, p) >= 8) { p.flags.edoRonin = 1; news(s, 'You saw them walk through the snowy streets to Sengaku-ji, with Kira’s head wrapped in a cloth.', 'neutral'); } break;
      case 'quake': { const lost = Math.round(Math.max(0, purse(s, p)) * 0.2); if (lost) spend(s, p, lost, 'Lost in the earthquake'); stat(p, 'health', -6); news(s, `The house came down around you. You got out, but lost ${money(s, lost)}.`, 'bad'); break; }
      case 'ash': if (g.land > 0) news(s, 'Your fields are under ash. There will be no harvest this year.', 'bad'); break;
      case 'famine': g.famine = 2; break;
      case 'riots': if (g.trade && ['ricebroker', 'brewer'].includes(g.trade.id)) { const lost = Math.round(Math.max(0, purse(s, p)) * 0.25); if (lost) spend(s, p, lost, 'Smashed in the rice riots'); news(s, `The crowd smashed your shop and threw your rice into the street. You lost ${money(s, lost)}.`, 'bad'); } break;
      case 'fire': g.fire = 'half the city'; break;
      case 'ise': g.okage = s.year; break;
      case 'perry': if (ageOf(s, p) >= 8) { p.flags.edoPerry = 1; news(s, 'Prints of the black ships and the long-nosed Americans are selling faster than the print-makers can cut the blocks.', 'neutral'); } break;
      case 'cholera': break;
      case 'theatres': if (g.career?.track === 'stage') news(s, 'Your troupe has packed up and moved to Saruwaka-chō with the others. You may not live among ordinary townspeople now.', 'bad'); break;
      case 'dutch': if (g.trade?.id === 'physician') { g.trade.skill = Math.min(100, g.trade.skill + 8); news(s, 'You copied the new Dutch anatomy by hand. Your patients do not know why you keep asking to look inside.', 'good'); } break;
      case 'meiji': if (g.career?.track === 'service') { delete g.career; p.trade = occupation(s, p); news(s, 'The shogunate is finished. Its retainers have been dismissed; some have followed Yoshinobu to Shizuoka, some have gone to fight in the north.', 'bad'); } break;
      case 'swords': if (g.stipend > 0) { const bond = RYO(g.stipend * 5); pay(s, head(s, p), bond, 'Property', 'Government bonds for your stipend'); g.stipend = 0; news(s, `Your family’s stipend has been turned into government bonds worth ${money(s, bond)}. The swords are in a chest.`, 'bad'); } break;
      default: break;
    }
  }
  void rng;
}

/** Plain numbers for the screen. */
export function edoView(s: GameState) {
  const g = ES(s);
  const p = player(s);
  const r = careerRank(g);
  return {
    year: yearLabel(s.year), city: city(s), shogun: shogunOf(s.year), cls: EDO_CLASS_NAME[g.cls], faith: EDO_FAITH_NAME[g.faith], ward: g.ward,
    land: g.land, stipend: g.stipend, standing: Math.round(g.standing), trade: g.trade ? { ...g.trade, name: EDO_TRADE_BY_ID[g.trade.id]!.name } : undefined,
    career: r ? shortTitle(r) : undefined, brigade: !!g.brigade, fire: g.fire, famine: hungry(s), meiji: meiji(s.year),
    poetry: Math.round(g.poetry), prints: g.prints, fires: g.fires, performances: g.performances, news: g.news, purse: purse(s, p),
  };
}

export function edoHeir(s: GameState, h: Person): void {
  const g = ES(s);
  delete g.career; delete g.brigade;
  if (g.trade && EDO_TRADE_BY_ID[g.trade.id]!.who === 'men' && !man(h)) delete g.trade;
  g.poetry = 0; g.fires = 0; g.performances = 0;
  g.standing = Math.round(g.standing * 0.6);
  h.trade = occupation(s, h);
}
ERA_HOOKS.edoHeir = edoHeir;
