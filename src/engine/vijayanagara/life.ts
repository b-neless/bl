// Vijayanagara: a life in the City of Victory from 1509, lived a year at a time.
// Farm the canal-watered land, work a craft or deal in horses and diamonds; serve
// the Raya in the army (campaigns played as situations), in the accounts, or — in
// a Brahmin family — in the temples; compose verses for the Bhuvana Vijaya (played
// as situations); keep the Mahanavami festival; and live through Raichur, the
// regency of Rama Raya and the catastrophe of Talikota in 1565, when the city was
// sacked and the court moved south. Hindus, Jains and Muslims all lived in the
// city; Muslim soldiers served in the Raya’s army. Women worked, traded and kept
// the palace accounts (the Portuguese noticed), but did not hold office or serve
// in the field army; the game says so where it matters. Deterministic: R(s) only.
import type { GameState, Person, Gender, ActiveShift } from '../types.js';
import type { VijState } from './vtypes.js';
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
  VAR, VIJ_START, VIJ_C, VIJ_CLASS_NAME, VIJ_FAITH_NAME, rayaOf, capitalIn, VIJ_CHRONICLE, vijWarIn, VIJ_TRADES, VIJ_TRADE_BY_ID,
  VIJ_ARMY, VIJ_COURT, VIJ_TEMPLE, LAND_YIELD, LAND_PRICE, HORSE_PRICE, QUARTERS, type VijClass, type VijWar, type VijFaith, type VijRank,
} from '../../content/vijayanagara.js';

export function VS(s: GameState): VijState { if (!s.vij) throw new Error('Not a Vijayanagara game'); return s.vij; }
export const isVijayanagara = (s: GameState) => s.era === 'vijayanagara' && !!s.vij;
export const yearLabel = (y: number): string => `AD ${y}`;
const man = (p: Person) => p.gender === 'male';
const TRACKS: Record<'army' | 'court' | 'temple', VijRank[]> = { army: VIJ_ARMY, court: VIJ_COURT, temple: VIJ_TEMPLE };
export function careerRank(g: VijState): VijRank | undefined { return g.career ? TRACKS[g.career.track][g.career.rank] : undefined; }

// family names follow the household’s station; Muslim households (Deccani soldiers and traders) carry Muslim names
const SURNAMES: Record<VijClass, readonly string[]> = { farmer: ['Gowda', 'Reddi', 'Naidu', 'Kamma'], artisan: ['Achari', 'Achari', 'Kamsali'], merchant: ['Setti', 'Shetty', 'Komati'], brahmin: ['Bhatta', 'Sharma', 'Rao', 'Shastri', 'Dikshita'], nayaka: ['Nayaka', 'Nayaka', 'Raju', 'Naidu'] };
const MUSLIM = { male: ['Ahmad', 'Ali', 'Hasan', 'Husain', 'Yusuf', 'Ibrahim', 'Asad', 'Daud', 'Ismail', 'Mahmud'], female: ['Fatima', 'Aisha', 'Khadija', 'Zainab', 'Mariam', 'Bibi', 'Amina', 'Ruqayya'], last: ['Khan', 'Beg', 'Shaikh', 'Sayyid'] } as const;
function birth(s: GameState, o: { birthYear: number; gender?: Gender; parents?: Person[]; quarter: string; first?: string; last?: string; muslim?: boolean }): Person {
  const x = makePerson(s, { birthYear: o.birthYear, country: VIJ_C, city: o.quarter, wealthClass: 1, ...(o.parents ? { parents: o.parents } : {}), ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  if (o.muslim) {
    const rng = R(s), taken = takenNames(s, o.parents ?? []);
    const pool = x.gender === 'male' ? MUSLIM.male : MUSLIM.female;
    x.first = rng.pick(pool); for (let i = 0; i < 8 && taken.has(x.first); i++) x.first = rng.pick(pool);
    x.last = rng.pick(MUSLIM.last);
  }
  if (o.last) x.last = o.last;
  if (o.first) x.first = o.first;
  return x;
}

// ------------------------------------------------------------ a new life
export interface VijStart { seed?: number; first?: string; gender?: Gender; cls?: VijClass; faith?: VijFaith; start?: 'born' | 'youth' | 'adult'; history?: 'historical' | 'alternate' }
const START: Record<VijClass, { land: number; cash: number; standing: number; trade?: string; study: number }> = {
  farmer: { land: 3, cash: 3, standing: 15, trade: 'farmer', study: 0 },
  artisan: { land: 0, cash: 8, standing: 20, trade: 'weaver', study: 1 },
  merchant: { land: 1, cash: 120, standing: 30, trade: 'merchant', study: 2 },
  brahmin: { land: 4, cash: 30, standing: 40, study: 5 },
  nayaka: { land: 25, cash: 400, standing: 55, study: 2 },
};

export function newVijGame(o: VijStart = {}): GameState {
  const seed = (o.seed ?? Math.floor(Math.random() * 2 ** 31)) >>> 0;
  const s = emptyState(seed, VIJ_START);
  s.era = 'vijayanagara';
  const rng = R(s);
  const cls = o.cls ?? 'farmer';
  const faith: VijFaith = o.faith ?? 'hindu';
  const st = START[cls];
  const quarter = faith === 'muslim' ? 'the Muslim quarter' : faith === 'jain' ? 'the Jain temples quarter' : cls === 'nayaka' ? 'the royal centre' : rng.pick(QUARTERS.slice(0, 6));
  const myAge = o.start === 'born' ? 0 : o.start === 'adult' ? 20 : 16;
  const mus = faith === 'muslim';
  const father = birth(s, { birthYear: VIJ_START - myAge - rng.int(26, 38), gender: 'male', quarter, muslim: mus, ...(mus ? {} : { last: rng.pick(SURNAMES[cls]) }) });
  const mother = birth(s, { birthYear: VIJ_START - myAge - rng.int(18, 28), gender: 'female', quarter, last: father.last, muslim: mus });
  relate(s, father, mother, 'spouse', 'spouse', rng.int(45, 80)); father.spouseId = mother.id; mother.spouseId = father.id;
  const me = birth(s, { birthYear: VIJ_START - myAge, parents: [father, mother], quarter, last: father.last, muslim: mus, ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  s.playerId = me.id; me.wasPlayer = true; me.sig = true;
  relate(s, me, father, 'parent', 'child', 70, 80);
  relate(s, me, mother, 'parent', 'child', 80, 85);
  for (let i = 0; i < rng.int(1, 3); i++) {
    const sb = birth(s, { birthYear: Math.max(mother.birthYear + 15, VIJ_START - rng.int(Math.max(0, myAge - 8), myAge + 8)), parents: [father, mother], quarter, last: father.last, muslim: mus });
    if (ageOf(s, sb) < 0) continue;
    relate(s, me, sb, 'sibling', 'sibling', rng.int(45, 80)); sb.sig = true; sb.flags.keep = 1;
  }
  for (const x of [father, mother]) { x.sig = true; x.flags.keep = 1; }
  father.trade = cls === 'brahmin' ? 'Temple priest' : cls === 'nayaka' ? 'Captain in the Raya’s army' : VIJ_TRADE_BY_ID[st.trade ?? 'farmer']!.name;
  mother.trade = cls === 'artisan' ? 'Weaver' : cls === 'farmer' ? 'Farmer' : 'Mistress of the household';
  const patron = birth(s, { birthYear: VIJ_START - rng.int(40, 58), gender: 'male', quarter: 'the royal centre', first: rng.pick(['Timmarasu', 'Saluva', 'Aliya', 'Krishnappa', 'Ramanuja', 'Venkata']) });
  patron.trade = 'A minister at the Raya’s court'; patron.sig = true; patron.flags.keep = 1; patron.cash = VAR(20000);
  relate(s, me, patron, 'boss', 'coworker', 40, 35);
  for (let i = 0; i < 5; i++) {
    const n = birth(s, { birthYear: VIJ_START - myAge - rng.int(-4, 10), quarter, muslim: mus });
    n.trade = ageOf(s, n) < 12 ? 'Child' : rng.pick(['Farmer', 'Weaver', 'Potter', 'Stone carver', 'Oil presser', 'Bazaar seller', 'Soldier']);
    n.sig = true; n.flags.keep = 1;
    if (myAge >= 6) relate(s, me, n, 'friend', 'friend', rng.int(35, 65));
  }
  const tradeId = st.trade && !man(me) && VIJ_TRADE_BY_ID[st.trade]!.who === 'men' ? 'weaver' : st.trade;
  s.vij = { cls, faith, history: o.history ?? 'historical', quarter, land: st.land, standing: st.standing, poetry: 0, sabha: 0, study: st.study, campaigns: 0, seen: [], news: [],
    ...(cls === 'nayaka' ? { horse: true } : {}),
    ...(tradeId && myAge >= 14 ? { trade: { id: tradeId, skill: 30, since: VIJ_START } } : {}),
    ...(cls === 'nayaka' && myAge >= 18 && man(me) ? { career: { track: 'army' as const, rank: 1, since: VIJ_START } } : {}),
    ...(cls === 'brahmin' && faith === 'hindu' && myAge >= 16 && man(me) ? { career: { track: 'temple' as const, rank: myAge >= 20 ? 1 : 0, since: VIJ_START } } : {}) };
  if (myAge >= 16) me.cash = VAR(st.cash); else father.cash = VAR(st.cash);
  me.trade = occupation(s, me);
  log(s, `I was ${myAge ? `born ${myAge} years ago` : 'born'} in Vijayanagara, in ${quarter}, to a ${VIJ_FAITH_NAME[faith].toLowerCase()} family. ${VIJ_CLASS_NAME[cls]}.`, 'big');
  if (myAge > 0) log(s, `It is ${yearLabel(s.year)}, in the reign of ${rayaOf(s.year)}. I am ${fullName(me)}, ${myAge} years old.`, 'neutral');
  chronicle(s, me);
  snapshot(s, 'year', `Start · ${yearLabel(s.year)}`);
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
function news(s: GameState, t: string, tone: 'good' | 'bad' | 'neutral' | 'big' = 'neutral'): void { log(s, t, tone); VS(s).news.push(t); }
export function occupation(s: GameState, p: Person): string {
  const g = VS(s);
  const age = ageOf(s, p);
  if (age < 7) return 'Child';
  if (age < 14) return g.cls === 'brahmin' && man(p) ? 'Learning the Vedas' : man(p) ? 'At the village school' : 'Helping at home';
  const r = careerRank(g);
  if (r) return r.title.split(' — ')[0]!;
  if (g.trade) return VIJ_TRADE_BY_ID[g.trade.id]!.name;
  if (g.land >= 10) return man(p) ? 'Landholder' : 'Lady of the household';
  if (g.cls === 'brahmin') return man(p) ? 'Household priest' : 'Keeping a Brahmin household';
  return 'Labourer';
}
export function warFor(s: GameState, y = s.year): VijWar | undefined {
  const g = VS(s);
  if (g.history === 'historical') return vijWarIn(y);
  const c = g.altWar?.[y];
  return c ? { id: `alt${y}`, from: y, to: y, name: `War with ${c}`, where: c, card: 'alt', won: true } : undefined;
}
const hungry = (s: GameState) => (VS(s).famine ?? 0) > 0;
const golden = (s: GameState) => VS(s).history === 'historical' && s.year <= 1529;

// ------------------------------------------------------------ actions
export interface VijAction { id: string; label: string; group: string; locked?: string; hint?: string }
export function vijActions(s: GameState, p: Person): VijAction[] {
  const out: VijAction[] = [];
  const add = (id: string, label: string, group: string, locked?: string, hint?: string) => out.push({ id, label, group, ...(locked ? { locked } : {}), ...(hint ? { hint } : {}) });
  if (!p.alive) return out;
  const g = VS(s);
  const age = ageOf(s, p);
  if (s.shift?.kind === 'yuddha' || s.shift?.kind === 'sabha') { add('v_continue', s.shift.kind === 'yuddha' ? 'Back to the campaign' : 'Back to the court', 'Now'); return out; }
  const once = (k: string, n = 1) => (useCount(s, k) >= n ? 'Done this year.' : undefined);
  const cash = purse(s, p);
  const W = 'Work';
  if (age < 7) add('v_play', 'Play in the temple courtyards', W, once('v_play', 2));
  else if (age < 14) {
    add('v_school', g.cls === 'brahmin' && man(p) ? 'Learn the Vedas by heart with your teacher' : 'Learn letters and numbers at the pial school', W, once('v_school'));
    add('v_help', man(p) ? 'Help in the fields or the workshop' : 'Help at home and in the bazaar', W, once('v_help'));
  } else {
    if (g.trade) {
      const t = VIJ_TRADE_BY_ID[g.trade.id]!;
      add('v_work', `Work hard as a ${t.name.toLowerCase()} this year (skill ${Math.round(g.trade.skill)})`, W, once('v_work'), 'More money and skill, at a cost to your health.');
      if (!g.trade.shop && g.trade.skill >= 40) add('v_shop', `Take a shop in the bazaar (${money(s, VAR(60))})`, W, cash < VAR(60) ? `You need ${money(s, VAR(60))}.` : undefined);
      add('v_quit', 'Give up your trade', W);
    } else if (!g.career) {
      for (const t of VIJ_TRADES) {
        const lock = t.who === 'men' && !man(p) ? 'Men’s work.' : t.who === 'women' && man(p) ? 'Women’s work.' : t.min && p.stats.smarts < t.min ? `Needs smarts ${t.min}.` : g.cls === 'nayaka' && !['horsetrader', 'merchant', 'jeweller'].includes(t.id) ? 'Beneath a Nayaka family — you live from your land and your sword.' : undefined;
        add(`v_trade:${t.id}`, `Take up a trade: ${t.name.toLowerCase()}`, 'Choose a trade', lock, t.desc);
      }
    }
    if (age >= 18) add('v_buyland', `Buy a plot of canal land (${money(s, VAR(LAND_PRICE))})`, W, cash < VAR(LAND_PRICE) ? `You need ${money(s, VAR(LAND_PRICE))}.` : undefined, `About ${LAND_YIELD} varahas a year after the king’s share.`);
    if (age >= 18 && g.land > 0) add('v_sellland', `Sell a plot (${money(s, VAR(LAND_PRICE))})`, W);
  }
  // --- careers
  const C = 'Serving the Raya';
  if (age >= 16) {
    const r = careerRank(g);
    if (g.career && r) {
      const next = TRACKS[g.career.track][g.career.rank + 1];
      if (next && g.career.track !== 'army') {
        const lock = once('v_promote') ?? (g.career.track === 'court' && !man(p) && g.career.rank >= 1 ? 'Women kept the palace accounts, but did not rise to the offices of state.' : g.standing < next.standing ? `You need standing ${next.standing}.` : next.smarts && p.stats.smarts < next.smarts ? `Needs smarts ${next.smarts}.` : undefined);
        add('v_promote', `Seek advancement: ${next.title.split(' — ')[0]}`, C, lock);
      }
      add('v_leavecareer', 'Leave your post', C);
    } else if (!g.career) {
      add('v_army', 'Join the Raya’s army', C, !man(p) ? 'Women guarded the palace and wrestled before the king, but did not march with the army.' : age > 40 ? 'Too old to begin.' : undefined, g.faith === 'muslim' ? 'The Raya keeps Muslim cavalry and archers, with their own mosque in the city.' : 'Foot soldiers by the hundred thousand; horsemen for those with a horse.');
      add('v_court', 'Seek a post in the royal accounts', C, p.stats.smarts < 50 ? 'Needs smarts 50.' : g.study < 2 ? 'You need schooling first.' : undefined, man(p) ? 'Clerks, accountants and, at the top, the chief minister.' : 'Women kept the accounts inside the palace.');
      add('v_temple', 'Serve in the temple', C, g.faith !== 'hindu' ? (g.faith === 'jain' ? 'Jain temples have their own priests and monks.' : 'For Hindus.') : g.cls !== 'brahmin' ? 'Temple priests came from Brahmin families.' : !man(p) ? 'Temple priests were men.' : undefined, 'Rituals, recitation, and the management of the temple’s lands and gifts.');
    }
    if (g.career?.track === 'army' && !g.horse) add('v_horse', `Buy a war horse from Goa (${money(s, VAR(HORSE_PRICE))})`, C, cash < VAR(HORSE_PRICE) ? `You need ${money(s, VAR(HORSE_PRICE))} — the Portuguese know how much the Raya needs them.` : undefined, 'Horses do not breed well here; every one is shipped in from Arabia and Persia.');
  }
  // --- war
  const Wr = 'War';
  const w = warFor(s);
  if (g.career?.track === 'army') {
    if (w) add('v_campaign', `March with the army: ${w.name}`, Wr, useCount(s, 'v_campaign') ? 'You have been on campaign this year.' : undefined);
    else add('v_drill', 'Drill and wrestle with your company', Wr, once('v_drill'));
  }
  // --- the court, festivals and faith
  const F = 'Festivals, faith & poetry';
  if (age >= 8 && !g.fled) add('v_mahanavami', 'Watch the Mahanavami festival at the great platform', F, once('v_mahanavami'), 'Nine days of parades, elephants, wrestling and fireworks before the Raya.');
  add('v_pray', g.faith === 'muslim' ? 'Pray at the mosque' : g.faith === 'jain' ? 'Worship at the Jain temple' : s.year >= 1521 && !g.fled ? 'Worship at the Vittala temple' : 'Worship at the Virupaksha temple', F, once('v_pray'));
  if (age >= 12) add('v_wrestle', 'Wrestle in the arena', F, once('v_wrestle'), man(p) ? 'Wrestling is the Raya’s favourite sport.' : 'Women wrestled in the palace too — the Portuguese were astonished.');
  if (age >= 14) add('v_poem', 'Compose verses in Telugu, Kannada or Sanskrit', F, once('v_poem'), `Your skill: ${Math.round(g.poetry)}.`);
  if (age >= 18) add('v_sabha', golden(s) ? 'Recite at the Bhuvana Vijaya, the Raya’s hall of poets' : 'Recite at the court', F, once('v_sabha') ?? (g.poetry < 25 && p.stats.smarts < 60 ? 'You need to be a poet (skill 25) or a sharp mind (smarts 60).' : undefined), 'A good verse can earn a gold bangle — or a village.');
  // --- home
  const H = 'Home & family';
  if (age >= 14) add('v_bazaar', 'Walk the bazaar', H, once('v_bazaar'), 'Diamonds sold by measure, horses, silks, pearls and rice.');
  add('v_river', 'Bathe in the Tungabhadra at dawn', H, once('v_river'));
  if (age >= 16) add('v_feast', `Hold a feast (${money(s, VAR(2))})`, H, once('v_feast') ?? (cash < VAR(2) ? `It costs ${money(s, VAR(2))}.` : undefined));
  if (age >= 16 && !p.spouseId) add('v_marry', 'Arrange a marriage', H, once('v_marry'), 'The families consult the horoscopes, and agree.');
  return out;
}

export function vijAct(s: GameState, p: Person, id: string): string {
  const a = vijActions(s, p).find((x) => x.id === id);
  if (!a) return 'Not now.';
  if (a.locked) return a.locked;
  const g = VS(s);
  const rng = R(s);
  const [verb, arg] = id.split(':');
  switch (verb) {
    case 'v_continue': return 'CONTINUE';
    case 'v_play': use(s, 'v_play'); stat(p, 'happiness', 3); return rng.pick(['You chased the monkeys off the temple steps.', 'You watched an elephant being bathed in the river.', 'A game of tops in the street.']);
    case 'v_school': use(s, 'v_school'); stat(p, 'smarts', 3); g.study += 1; return g.cls === 'brahmin' && man(p) ? 'Verses chanted over and over, until every syllable is right.' : 'Letters traced in sand on the teacher’s veranda.';
    case 'v_help': use(s, 'v_help'); ext(p, 'fitness', 2); return 'A long day of work.';
    case 'v_trade': { const t = VIJ_TRADE_BY_ID[arg!]!; g.trade = { id: t.id, skill: 15, since: s.year }; p.trade = t.name; return `You have taken up a trade: ${t.name.toLowerCase()}. ${t.desc}`; }
    case 'v_work': use(s, 'v_work'); stat(p, 'health', -2); g.trade!.skill = Math.min(100, g.trade!.skill + 4); return 'Dawn to dark. Your work is getting known in the bazaar.';
    case 'v_shop': spend(s, p, VAR(60), 'A shop in the bazaar'); g.trade!.shop = true; g.standing = clamp(g.standing + 4); return 'Your own shop under the colonnade of the bazaar.';
    case 'v_quit': delete g.trade; p.trade = occupation(s, p); return 'You have given up your trade.';
    case 'v_buyland': spend(s, p, VAR(LAND_PRICE), 'A plot of canal land'); g.land += 1; return 'A plot of paddy watered from the canal.';
    case 'v_sellland': g.land -= 1; pay(s, head(s, p), VAR(LAND_PRICE), 'Property', 'Land sold'); return 'Sold.';
    case 'v_army': g.career = { track: 'army', rank: g.horse ? 1 : 0, since: s.year }; delete g.trade; p.trade = occupation(s, p); ext(p, 'fitness', 2); return 'Your name is in the captain’s roll. Pay comes four times a year — sometimes.';
    case 'v_court': g.career = { track: 'court', rank: 0, since: s.year }; delete g.trade; p.trade = occupation(s, p); return man(p) ? 'A clerk in the royal accounts, writing on palm leaves.' : 'You keep accounts inside the palace, among the women who run it.';
    case 'v_temple': g.career = { track: 'temple', rank: ageOf(s, p) >= 20 && g.study >= 5 ? 1 : 0, since: s.year }; delete g.trade; p.trade = occupation(s, p); return 'You serve in the temple: rituals at dawn and dusk, and the god’s needs before your own.';
    case 'v_horse': spend(s, p, VAR(HORSE_PRICE), 'A war horse from Goa'); g.horse = true; if (g.career?.track === 'army' && g.career.rank === 0) { g.career.rank = 1; p.trade = occupation(s, p); } return 'An Arabian stallion, landed at Goa and walked up the ghats. You are a horseman now.';
    case 'v_promote': return promote(s, p);
    case 'v_leavecareer': delete g.career; p.trade = occupation(s, p); return 'You have left.';
    case 'v_campaign': return startCampaign(s, p);
    case 'v_drill': use(s, 'v_drill'); ext(p, 'fitness', 3); p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 2); return 'Sword, shield and spear, then wrestling until dark.';
    case 'v_mahanavami': use(s, 'v_mahanavami'); stat(p, 'happiness', 6); return 'Elephants in armour, horses in silk, dancers, wrestlers and fireworks — and the Raya on his throne on the great platform.';
    case 'v_pray': use(s, 'v_pray'); stat(p, 'happiness', 2); ext(p, 'stress', -3); return g.faith === 'muslim' ? 'You prayed at the mosque in the Muslim quarter.' : 'Lamps, flowers and the sound of the bells.';
    case 'v_wrestle': {
      use(s, 'v_wrestle'); ext(p, 'fitness', 2);
      if (rng.chance(clamp(0.3 + (p.ext.fitness - 50) / 100, 0.1, 0.8))) { g.standing = clamp(g.standing + 2); p.flags.wrestler = (p.flags.wrestler ?? 0) + 1; return 'You pinned your opponent. The crowd threw flowers.'; }
      stat(p, 'health', -3); return 'You were thrown hard. Next year.';
    }
    case 'v_poem': use(s, 'v_poem'); g.poetry = Math.min(100, g.poetry + rng.int(3, 8) + p.stats.smarts / 40); return `You wrote ${rng.pick(['a verse in praise of the Raya', 'a love poem in the manner of the old masters', 'a satire on a greedy official', 'a devotional song to Vittala'])}. Your skill: ${Math.round(g.poetry)}.`;
    case 'v_sabha': return startSabha(s, p);
    case 'v_bazaar': use(s, 'v_bazaar'); stat(p, 'happiness', 2); return 'Diamonds measured out like rice, Persian horses, silks from China, pearls from the south.';
    case 'v_river': use(s, 'v_river'); ext(p, 'stress', -3); return 'Cold water, the sun coming up over the boulders, and the temple bells.';
    case 'v_feast': use(s, 'v_feast'); spend(s, p, VAR(2), 'A feast'); stat(p, 'happiness', 4); g.standing = clamp(g.standing + 1); for (const r of Object.values(p.rels)) if (r.kind === 'friend') r.aff = Math.min(100, r.aff + 3); return 'Rice, dal, sweets and a musician on the veena.';
    case 'v_marry': return marry(s, p);
    default: return 'Not now.';
  }
}

function promote(s: GameState, p: Person): string {
  const g = VS(s);
  const rng = R(s);
  use(s, 'v_promote');
  const next = TRACKS[g.career!.track][g.career!.rank + 1]!;
  const patron = Object.entries(p.rels).find(([id, r]) => r.kind === 'boss' && person(s, id)?.alive)?.[1];
  const chance = clamp(0.3 + (g.standing - next.standing) / 60 + (p.stats.smarts - (next.smarts ?? 40)) / 150 + g.study * 0.01 + (patron ? patron.aff / 400 : 0), 0.06, 0.8);
  if (!rng.chance(chance)) { g.standing = clamp(g.standing - 1); return 'Another was preferred.'; }
  g.career!.rank += 1; g.career!.since = s.year;
  g.standing = clamp(g.standing + 5);
  p.trade = occupation(s, p);
  if (next.id === 'pradhani') { p.flags.pradhani = 1; ext(p, 'fame', 10); }
  if (next.id === 'guru') p.flags.rajaguru = 1;
  log(s, `I became ${next.title.split(' — ')[0]}.`, 'big');
  return `You are ${next.title.split(' — ')[0]} now.`;
}

function marry(s: GameState, p: Person): string {
  const g = VS(s);
  const rng = R(s);
  use(s, 'v_marry');
  const sp = birth(s, { birthYear: s.year - (man(p) ? rng.int(14, 20) : rng.int(20, 30)), gender: man(p) ? 'female' : 'male', quarter: g.quarter, muslim: g.faith === 'muslim', ...(g.faith === 'muslim' ? {} : { last: rng.pick(SURNAMES[g.cls]) }) });
  sp.sig = true; sp.flags.keep = 1;
  sp.trade = man(p) ? (g.cls === 'farmer' ? 'Farmer' : g.cls === 'artisan' ? 'Weaver' : 'Mistress of the household') : rng.pick(['Farmer', 'Weaver', 'Merchant', 'Accountant (karanam)', 'Soldier']);
  relate(s, p, sp, 'spouse', 'spouse', rng.int(45, 75), rng.int(45, 75)); p.spouseId = sp.id; sp.spouseId = p.id;
  const gift = VAR(g.cls === 'nayaka' ? rng.int(100, 500) : g.cls === 'merchant' || g.cls === 'brahmin' ? rng.int(10, 60) : rng.int(1, 6));
  if (man(p)) pay(s, p, gift, 'Family', 'Gifts that came with the bride'); else spend(s, p, Math.min(gift, Math.max(0, purse(s, p))), 'Your marriage gifts');
  stat(p, 'happiness', 6);
  return `You married ${fullName(sp)}, under a pavilion of mango leaves, with drums, fire and the whole street.`;
}

// ------------------------------------------------------------ war (played as situations)
function startCampaign(s: GameState, p: Person): string {
  const g = VS(s);
  const rng = R(s);
  const w = warFor(s)!;
  use(s, 'v_campaign');
  const pick = (deck: string, taken: string[]) => { const pool = deckCards(s, deck).filter((c) => !taken.includes(c.id)); return pool.length ? rng.pick(pool).id : undefined; };
  const decks = ['vj_march', 'vj_battle', 'vj_named', 'vj_after'];
  const cards: string[] = [];
  for (const d of decks) { const id = d === 'vj_named' ? `vj_named.${w.card}` : pick(d, cards); if (id) cards.push(id); }
  const names = shiftNames(s, p);
  names.boss = w.from < 1530 ? rng.pick(['the Raya himself', 'Saluva Timmarasu', 'Krishnappa Nayaka']) : rng.pick(['Aliya Rama Raya', 'Venkatadri', 'Tirumala']);
  s.shift = {
    kind: 'yuddha', track: careerRank(g)?.id ?? 'foot', decks, cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + g.campaigns * 4 + (p.skills.arms ?? 0) / 2 + (g.career?.rank ?? 0) * 6)),
    camp: { id: `${w.id}${s.year}`, name: w.name, where: w.where, days: 0, kind: 'soldier', won: w.won, role: g.horse ? 'cavalry' : 'soldier', how: 'levy', valour: 0, plunder: 0, ransom: 0 },
  };
  return 'YUDDHA';
}
function finishCampaign(s: GameState, p: Person, sh: ActiveShift): string {
  const camp = sh.camp!;
  const g = VS(s);
  const rng = R(s);
  const w = warFor(s);
  const deadly = w?.deadly ?? 1;
  if (camp.fell || p.stats.health <= 0 || (!camp.won && rng.chance(0.06 * deadly) && !survivesAll(s, p))) {
    if (survivesAll(s, p)) p.stats.health = Math.max(15, p.stats.health);
    else { playerDies(s, `Killed in battle at ${camp.where}`); return 'You fell. Your family will set up a hero stone in your village.'; }
  }
  g.campaigns += 1;
  p.flags.vjCampaigns = (p.flags.vjCampaigns ?? 0) + 1;
  if (w?.id === 'raichur') p.flags.raichur = 1;
  if (w?.id === 'talikota') p.flags.talikota = 1;
  const loot = camp.won ? VAR(camp.plunder * rng.int(2, 8)) : 0;
  if (loot) pay(s, p, loot, 'War', `Your share of the spoils at ${camp.where}`);
  p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 3);
  g.standing = clamp(g.standing + Math.min(6, camp.valour * 2));
  const lines = loot ? [`You took ${money(s, loot)} in spoils.`] : [];
  const next = VIJ_ARMY[(g.career?.rank ?? 0) + 1];
  if (g.career?.track === 'army' && next && (next.id !== 'horse' || g.horse) && g.standing >= next.standing && rng.chance(0.25 + camp.valour * 0.1)) {
    g.career.rank += 1; g.career.since = s.year; p.trade = occupation(s, p);
    lines.push(`You have been made ${next.title.split(' — ')[0]}.`);
    if (next.id === 'nayaka') { p.flags.amaranayaka = 1; g.land += 10; ext(p, 'fame', 8); lines.push('The Raya has granted you villages to keep troops for him.'); }
  }
  log(s, `I came back from ${camp.where}${camp.won ? ', victorious' : ''}.`, camp.won ? 'good' : 'neutral');
  return [camp.won ? 'Back from the war, victorious.' : 'Back from the war — not everyone is.', ...lines].join(' ');
}
SHIFT_HOOKS.yuddha = finishCampaign;

// ------------------------------------------------------------ the court of poets (played as situations)
function startSabha(s: GameState, p: Person): string {
  const g = VS(s);
  const rng = R(s);
  use(s, 'v_sabha');
  const cards = rng.shuffle([...deckCards(s, 'vj_sabha')]).slice(0, 3).map((c) => c.id);
  const names = shiftNames(s, p);
  names.boss = rayaOf(s.year).split(',')[0]!;
  names.opp = golden(s) ? rng.pick(['Allasani Peddana', 'Tenali Ramakrishna', 'Nandi Timmana', 'Dhurjati']) : rng.pick(['a court poet', 'a scholar from Kanchi', 'a rival from Penukonda']);
  s.shift = {
    kind: 'sabha', track: 'sabha', decks: ['vj_sabha'], cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + g.poetry / 2 + p.stats.smarts / 4)),
    camp: { id: `sabha${s.year}`, name: golden(s) ? 'The Bhuvana Vijaya' : `The court of ${names.boss}`, where: capitalIn(s.year), days: 1, kind: 'sabha', won: true, role: 'soldier', how: 'volunteer', valour: 0, plunder: 0, ransom: 0 },
  };
  return 'SABHA';
}
function finishSabha(s: GameState, p: Person, sh: ActiveShift): string {
  const g = VS(s);
  const rng = R(s);
  const strength = (g.poetry - 30) / 120 + (p.stats.smarts - 50) / 200 + sh.ok * 0.14;
  if (rng.chance(clamp(strength, 0.05, 0.75))) {
    g.sabha += 1; p.flags.sabha = (p.flags.sabha ?? 0) + 1;
    const gift = VAR(rng.int(20, 200) * (golden(s) ? 2 : 1));
    pay(s, p, gift, 'Gifts', `A gift from ${sh.names.boss}`);
    ext(p, 'fame', 6); g.standing = clamp(g.standing + 5); stat(p, 'happiness', 8);
    if (golden(s) && rng.chance(0.15)) { g.land += 5; p.flags.agrahara = 1; log(s, 'The Raya granted me a village for a verse.', 'big'); addFact(s, p.id, 'fame', 'was given a village by the Raya for a poem', true, [], 8); return `The Raya was delighted. He granted you a village, and ${money(s, gift)} besides.`; }
    log(s, `${sh.names.boss} rewarded my verses.`, 'big');
    return `The hall applauded. ${sh.names.boss} sent you ${money(s, gift)} and a gold anklet — the poet’s anklet.`;
  }
  return rng.pick([`${sh.names.opp} answered your verse with a wittier one. The hall laughed.`, 'Polite nods. No reward.', 'You were not called upon before the Raya rose.']);
}
SHIFT_HOOKS.sabha = finishSabha;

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
export function vijYear(s: GameState): string[] {
  const p = player(s);
  if (!p.alive) return [];
  const g = VS(s);
  if (s.shift) autoShift(s);
  if (!p.alive) return g.news;
  const accounts = yearMoney(s, p);
  snapshot(s, s.year % 10 === 0 ? 'decade' : 'year', `New year ${yearLabel(s.year + 1)}`);
  s.prevUse = s.yearUse; s.yearUse = {};
  s.year += 1;
  s.journal.push({ year: s.year, age: ageOf(s, p), lines: [] });
  g.news = accounts ? [accounts] : [];
  if (g.famine) g.famine -= 1;
  if (R(s).chance(0.035)) { g.famine = 1; news(s, 'The monsoon was weak. The tanks are low and the harvest will be thin.', 'bad'); }
  if (g.history === 'alternate') rollAlt(s);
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
  const g = VS(s);
  const rng = R(s);
  const h = head(s, p);
  const hh = household(s, h).length;
  const notes: string[] = [];
  let income = 0;
  const lean = hungry(s) ? 0.5 : 1;
  const ruin = g.history === 'historical' && (s.year === 1565 || s.year === 1566) && !g.fled ? 0.3 : 1;
  if (g.land > 0) {
    const crop = Math.round(VAR(g.land * LAND_YIELD) * rng.float(0.75, 1.15) * lean * ruin);
    if (crop > 0) { pay(s, h, crop, 'Farm', 'Paddy and sugar cane, after the king’s share'); income += crop; }
  }
  if (g.trade && ageOf(s, p) >= 14) {
    const t = VIJ_TRADE_BY_ID[g.trade.id]!;
    const boom = golden(s) && ['sculptor', 'goldsmith', 'jeweller', 'horsetrader', 'musician'].includes(t.id) ? 1.3 : 1;
    const after = g.history === 'historical' && s.year > 1565 && ['jeweller', 'horsetrader', 'sculptor', 'goldsmith'].includes(t.id) ? 0.6 : 1;
    const earn = Math.round(VAR(t.pay * (0.4 + g.trade.skill / 80) * (useCount(s, 'v_work') ? 1.25 : 1) * (g.trade.shop ? 1.6 : 1) * boom * after * ruin * (t.id === 'farmer' ? lean : 1)));
    pay(s, h, earn, 'Work', `A year as a ${t.name.toLowerCase()}`); income += earn;
    g.trade.skill = Math.min(100, g.trade.skill + 1);
  }
  const r = careerRank(g);
  if (r && r.pay > 0) { const earn = VAR(r.pay); pay(s, h, earn, 'Work', `As ${r.title.split(' — ')[0]}`); income += earn; }
  else if (!g.trade && ageOf(s, p) >= 16 && g.land < 5) { const earn = Math.round(VAR(rng.int(3, 5)) * lean); pay(s, h, earn, 'Work', g.cls === 'brahmin' ? 'Fees for rites, readings and horoscopes' : 'Day labour in the fields and on the building sites'); income += earn; }
  const sp = person(s, h.spouseId);
  if (sp?.alive && ageOf(s, sp) >= 16 && ageOf(s, sp) <= 62 && g.cls !== 'nayaka') {
    // a husband earns at his family’s station; a wife spins, weaves, farms or keeps a stall
    const [lo, hi] = man(sp) ? ({ farmer: [4, 6], artisan: [6, 9], merchant: [15, 30], brahmin: [8, 14] } as Record<string, [number, number]>)[g.cls] ?? [4, 6] : [3, 4];
    const add = Math.round(VAR(rng.int(lo, hi)) * lean); pay(s, h, add, 'Work', `${sp.first}’s work`); income += add;
  }
  if (g.horse) pay(s, h, -VAR(4), 'Living', 'Feeding and keeping your horse');
  const living = Math.round(VAR(hh * 2.4 * (hungry(s) ? 1.5 : 1) + (g.cls === 'nayaka' ? 30 : g.cls === 'merchant' ? 6 : g.cls === 'brahmin' ? 2 : 0)));
  pay(s, h, -living, 'Living', `Rice, oil, cloth and the house for ${yearLabel(s.year)}`);
  if (hungry(s)) notes.push('It was a hungry year.');
  if (h.cash < 0) {
    notes.push('We had to borrow from the moneylender.');
    if (h.cash < -VAR(20) && g.land > 0) { g.land -= 1; pay(s, h, VAR(LAND_PRICE), 'Property', 'Land sold to pay debts'); notes.push('We sold a plot to pay our debts.'); }
  }
  for (const t of notes) log(s, t, 'neutral');
  return [`${yearLabel(s.year)}: ${money(s, income)} came in; the household cost ${money(s, living)}.`, ...notes].join(' ');
}

function people(s: GameState, p: Person): void {
  const g = VS(s);
  const rng = R(s);
  const hunger = hungry(s) ? 1.6 : 1;
  for (const o of Object.values(s.people)) {
    if (!o.alive || o.id === p.id || o.country !== VIJ_C) continue;
    const a = ageOf(s, o);
    const q = (a < 1 ? 0.15 : a < 5 ? 0.035 : a < 15 ? 0.008 : 0.01 * Math.exp(0.055 * (a - 20))) * hunger;
    const fam = p.rels[o.id] && ['parent', 'child', 'spouse', 'sibling'].includes(p.rels[o.id]!.kind);
    if (rng.chance(Math.min(0.6, q)) && !(fam && cheatOn(s, 'protectFamily'))) {
      o.alive = false; o.deathYear = s.year;
      o.deathCause = a < 5 ? 'A childhood fever' : a > 60 ? 'Old age' : rng.pick(['A fever', 'Cholera', 'A snakebite', 'Childbirth', 'A hungry season']);
      if (o.deathCause === 'Childbirth' && o.gender !== 'female') o.deathCause = 'A fever';
      if (p.rels[o.id]) news(s, `${fullName(o)} died (${o.deathCause.toLowerCase()}).`, fam ? 'bad' : 'neutral');
      if (fam) stat(p, 'happiness', -12);
      if (fam && p.parents.includes(o.id) && o.cash > 0) { pay(s, p, o.cash, 'Inheritance', `From ${fullName(o)}`); o.cash = 0; }
    }
  }
  const sp = person(s, p.spouseId);
  const mother = p.gender === 'female' ? p : sp?.gender === 'female' ? sp : undefined;
  const father = mother === p ? sp : p;
  if (sp?.alive && mother && father && ageOf(s, mother) >= 15 && ageOf(s, mother) <= 42 && rng.chance(0.3)) {
    const kid = birth(s, { birthYear: s.year, parents: [father, mother], quarter: g.quarter, last: father.last, muslim: g.faith === 'muslim' });
    kid.sig = true; kid.trade = 'Child'; kid.flags.keep = 1;
    relate(s, p, kid, 'child', 'parent', 90, 90);
    relate(s, sp, kid, 'child', 'parent', 90, 90);
    news(s, `${kid.first} was born. On the eleventh day the baby was named, and the horoscope was cast.`, 'big');
    if (mother === p && !survivesAll(s, p) && rng.chance(0.015)) { playerDies(s, 'Childbirth'); return; }
  }
  const age = ageOf(s, p);
  applyYearCheats(s, p);
  stat(p, 'health', ((86 - Math.max(0, age - 25) * 0.9) - p.stats.health) * 0.25);
  if (age > 30) stat(p, 'looks', -rng.float(0, 1.2));
  const q = (age < 1 ? 0.08 : age < 5 ? 0.02 : age < 15 ? 0.006 : 0.01 * Math.exp(0.055 * (age - 20))) * clamp(Math.exp((60 - p.stats.health) / 25), 0.4, 6) * hunger;
  if (!survivesAll(s, p) && (p.stats.health <= 0 || rng.chance(Math.min(0.6, q)))) { playerDies(s, age > 60 ? 'Old age' : rng.pick(['A fever', 'Cholera', 'An infected wound', 'A snakebite'])); return; }
  if (survivesAll(s, p) && p.stats.health <= 0) p.stats.health = 1;
}

function chronicle(s: GameState, p: Person): void {
  const g = VS(s);
  if (g.history !== 'historical') return;
  const rng = R(s);
  for (const c of VIJ_CHRONICLE) {
    if (c.y !== s.year || g.seen.includes(c.id)) continue;
    g.seen.push(c.id);
    news(s, c.text, c.tone);
    switch (c.fx) {
      case 'building': if (g.trade && ['sculptor', 'smith', 'goldsmith'].includes(g.trade.id)) news(s, 'There is more work than you can take on.', 'good'); break;
      case 'raichur': stat(p, 'happiness', 4); break;
      case 'visitor': if (ageOf(s, p) >= 14) { p.flags.portuguese = 1; news(s, 'I saw the Portuguese visitor in the bazaar, writing in a little book.', 'neutral'); } break;
      case 'famine': g.famine = 2; break;
      case 'talikota': {
        if (g.fled) break;
        const lost = Math.round(Math.max(0, purse(s, p)) * 0.6);
        if (lost) spend(s, p, lost, 'Lost when the City of Victory was sacked');
        const landLost = Math.ceil(g.land / 2); g.land -= landLost;
        if (rng.chance(man(p) ? 0.12 : 0.06) && !survivesAll(s, p)) { playerDies(s, 'Killed when the sultans’ armies sacked the city'); return; }
        g.fled = true; g.quarter = 'Penukonda'; p.flags.fledHampi = 1; p.city = 'Penukonda';
        stat(p, 'happiness', -20);
        news(s, `We fled south with what we could carry. We lost ${money(s, lost)}${landLost ? ` and ${landLost} plot${landLost === 1 ? '' : 's'} of land` : ''}. We are starting again at Penukonda.`, 'bad');
        break;
      }
      default: break;
    }
  }
}

function rollAlt(s: GameState): void {
  const g = VS(s);
  const rng = R(s);
  g.altWar ??= {};
  if (rng.chance(0.25)) g.altWar[s.year] = rng.pick(['Bijapur', 'Golconda', 'Ahmadnagar', 'the Gajapati', 'a rebel Nayaka']);
  for (const k of Object.keys(g.altWar)) if (Number(k) < s.year - 3) delete g.altWar[Number(k)];
}

/** Plain numbers for the screen. */
export function vijView(s: GameState) {
  const g = VS(s);
  const p = player(s);
  const w = warFor(s);
  const r = careerRank(g);
  return {
    year: yearLabel(s.year), raya: rayaOf(s.year), capital: capitalIn(s.year), cls: VIJ_CLASS_NAME[g.cls], faith: VIJ_FAITH_NAME[g.faith], quarter: g.quarter,
    land: g.land, standing: Math.round(g.standing), trade: g.trade ? { ...g.trade, name: VIJ_TRADE_BY_ID[g.trade.id]!.name } : undefined,
    career: r ? r.title.split(' — ')[0] : undefined, horse: !!g.horse, war: w ? { name: w.name, where: w.where } : undefined, famine: hungry(s), fled: !!g.fled,
    poetry: Math.round(g.poetry), sabha: g.sabha, campaigns: g.campaigns, news: g.news, purse: purse(s, p),
  };
}

export function vijHeir(s: GameState, h: Person): void {
  const g = VS(s);
  delete g.career;
  if (g.trade && VIJ_TRADE_BY_ID[g.trade.id]!.who === 'men' && !man(h)) delete g.trade;
  g.poetry = 0; g.sabha = 0; g.campaigns = 0; g.study = Math.min(g.study, 2);
  g.standing = Math.round(g.standing * 0.6);
  h.trade = occupation(s, h);
}
ERA_HOOKS.vijHeir = vijHeir;
