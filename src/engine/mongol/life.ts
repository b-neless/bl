// The Mongol Empire: a life from 1206, lived a year at a time, from the great
// kurultai through the conquests of Chinggis Khan and his sons, Karakorum, the sack
// of Baghdad, Kublai's Yuan, the fleets against Japan, the plague and the flight
// back to the steppe in 1368. Ride the yam and wrestle at the naadam (both played as
// situations); go to war with the tümen (played as situations); rise from horse
// archer to orlok, or from scribe to chancellor. The rules of the time apply: every
// man from fifteen to sixty is a soldier of his ten; the herd is the family's
// wealth, and a bad winter can take half of it; under the Yuan the peoples are
// ranked, and a Han may not be darughachi. Deterministic: R(s) only.
import type { GameState, Person, Gender, ActiveShift } from '../types.js';
import type { MnState } from './mntypes.js';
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
  LG, MN_START, MN_C, STEPPE, KARAKORUM, KHANBALIQ, SAMARKAND, MN_CLASS_NAME, MN_FAITH_NAME, rulerOf, capital, yuan, MN_CHRONICLE, mnWarIn,
  MN_TRADES, MN_TRADE_BY_ID, MN_TRACKS, priceLevel, KEEP_ADULT, SHEEP,
  type MnClass, type MnFaith, type MnWar, type MnRank,
} from '../../content/mongol.js';

export function MNS(s: GameState): MnState { if (!s.mon) throw new Error('Not a Mongol game'); return s.mon; }
export const yearLabel = (y: number): string => `${y}`;
const man = (p: Person) => p.gender === 'male';
const hist = (s: GameState) => MNS(s).history === 'historical';
export function careerRank(g: MnState): MnRank | undefined { return g.career ? MN_TRACKS[g.career.track][g.career.rank] : undefined; }
const onSteppe = (g: MnState) => g.place === STEPPE;
const mongol = (g: MnState) => g.cls === 'arat' || g.cls === 'noyan' || g.cls === 'smith';

const NAMES: Record<'mongol' | 'muslim' | 'han', { m: readonly string[]; f: readonly string[] }> = {
  mongol: { m: ['Batu', 'Jebe', 'Bo’orchu', 'Mukhali', 'Chilaun', 'Sorkhan', 'Temür', 'Bayan', 'Khasar', 'Bujir', 'Tolun', 'Arslan', 'Sübe’etei', 'Kökö'], f: ['Börte', 'Khojin', 'Checheyigen', 'Altani', 'Khutulun', 'Sorkhakhtani', 'Chabi', 'Oghul', 'Börekchin', 'Tegüdei', 'Altan', 'Gerel'] },
  muslim: { m: ['Mahmud', 'Yalavach', 'Ahmad', 'Ali', 'Hasan', 'Yusuf', 'Umar', 'Ibrahim'], f: ['Fatima', 'Aisha', 'Zaynab', 'Maryam', 'Khadija', 'Safiya'] },
  han: { m: ['Wenbing', 'Shoujing', 'Zhongyi', 'Mengfu', 'Shixian', 'Haowen', 'Jun', 'Zhen'], f: ['Daosheng', 'Shuying', 'Yulan', 'Meiniang', 'Xiulan', 'Huizhen'] },
};
const SURNAMES: Record<MnClass, readonly string[]> = {
  arat: ['of the Jalayir', 'of the Besüd', 'of the Urianghai', 'of the Sünit', 'of the Arulat', 'of the Baarin'],
  noyan: ['of the Borjigin', 'of the Khongirad', 'of the Kerait', 'of the Ikires', 'of the Manghud', 'of the Uru’ud'],
  smith: ['of the Urianghai', 'of the Jalayir', 'of the Baarin'],
  merchant: ['al-Khwarazmi', 'al-Bukhari', 'al-Samarqandi', 'al-Harawi', 'al-Utrari'],
  han: ['Liu', 'Zhang', 'Wang', 'Zhao', 'Guo', 'Li', 'Yang', 'Song'],
};
const pool = (cls: MnClass) => (cls === 'merchant' ? NAMES.muslim : cls === 'han' ? NAMES.han : NAMES.mongol);
function birth(s: GameState, o: { birthYear: number; gender?: Gender; parents?: Person[]; place: string; first?: string; last?: string; cls: MnClass }): Person {
  const x = makePerson(s, { birthYear: o.birthYear, country: MN_C, city: o.place, wealthClass: 1, ...(o.parents ? { parents: o.parents } : {}), ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  if (!o.first) {
    const taken = takenNames(s, o.parents ?? []);
    const base = x.gender === 'male' ? pool(o.cls).m : pool(o.cls).f;
    const free = base.filter((n) => !taken.has(n));
    x.first = R(s).pick(free.length ? free : base);
  }
  x.last = o.last ?? R(s).pick(SURNAMES[o.cls]);
  if (o.cls === 'han') x.flags.sf = 1;
  if (!o.parents?.length) { const rng = R(s); x.look.skin = o.cls === 'merchant' ? rng.int(1, 3) : rng.int(1, 2); x.look.hairColor = 0; x.look.eyes = 0; }
  return x;
}
function distinct(s: GameState, x: Person, me: Person, cls: MnClass): void {
  if (x.first !== me.first) return;
  x.first = R(s).pick((x.gender === 'male' ? pool(cls).m : pool(cls).f).filter((n) => n !== me.first));
}

// ------------------------------------------------------------ a new life
export interface MnStart { seed?: number; first?: string; gender?: Gender; cls?: MnClass; faith?: MnFaith; start?: 'born' | 'youth' | 'adult'; history?: 'historical' | 'alternate' }
const START: Record<MnClass, { cash: number; standing: number; herd: number; trade?: string; womanTrade?: string; father: string; place: string; faith: MnFaith }> = {
  arat: { cash: 3, standing: 10, herd: 80, trade: 'herder', womanTrade: 'felt', father: 'Herder', place: STEPPE, faith: 'tengri' },
  noyan: { cash: 60, standing: 50, herd: 1200, father: 'Commander of a thousand', place: STEPPE, faith: 'tengri' },
  smith: { cash: 10, standing: 20, herd: 40, trade: 'smith', womanTrade: 'felt', father: 'Blacksmith', place: STEPPE, faith: 'tengri' },
  merchant: { cash: 150, standing: 30, herd: 0, trade: 'trader', womanTrade: 'shopkeeper', father: 'An ortogh merchant', place: SAMARKAND, faith: 'muslim' },
  han: { cash: 40, standing: 25, herd: 0, trade: 'tutor', womanTrade: 'weaver', father: 'A scholar of the Jin court', place: KHANBALIQ, faith: 'buddhist' },
};

export function newMnGame(o: MnStart = {}): GameState {
  const seed = (o.seed ?? Math.floor(Math.random() * 2 ** 31)) >>> 0;
  const s = emptyState(seed, MN_START);
  s.era = 'mongol';
  const rng = R(s);
  const cls: MnClass = o.cls ?? 'arat';
  const st = START[cls];
  const faith: MnFaith = o.faith ?? st.faith;
  const place = st.place;
  const myAge = o.start === 'born' ? 0 : o.start === 'adult' ? 20 : 16;
  const fam = rng.pick(SURNAMES[cls]);
  const father = birth(s, { birthYear: MN_START - myAge - rng.int(20, 34), gender: 'male', place, last: fam, cls });
  const mother = birth(s, { birthYear: MN_START - myAge - rng.int(16, 26), gender: 'female', place, last: fam, cls });
  relate(s, father, mother, 'spouse', 'spouse', rng.int(40, 75)); father.spouseId = mother.id; mother.spouseId = father.id;
  const me = birth(s, { birthYear: MN_START - myAge, parents: [father, mother], place, last: fam, cls, ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  s.playerId = me.id; me.wasPlayer = true; me.sig = true;
  relate(s, me, father, 'parent', 'child', 70, 80);
  relate(s, me, mother, 'parent', 'child', 80, 85);
  for (let i = 0; i < rng.int(1, 4); i++) {
    const sb = birth(s, { birthYear: Math.max(mother.birthYear + 15, MN_START - rng.int(Math.max(0, myAge - 8), myAge + 8)), parents: [father, mother], place, last: fam, cls });
    if (ageOf(s, sb) < 0) continue;
    relate(s, me, sb, 'sibling', 'sibling', rng.int(45, 80)); sb.sig = true; sb.flags.keep = 1;
  }
  for (const x of [father, mother]) { x.sig = true; x.flags.keep = 1; }
  father.trade = st.father;
  mother.trade = mongol({ cls } as MnState) ? 'Keeper of the ger and the herds' : 'Keeping house';
  const patron = birth(s, { birthYear: MN_START - rng.int(36, 52), gender: 'male', place, cls: mongol({ cls } as MnState) ? 'noyan' : cls });
  patron.trade = mongol({ cls } as MnState) ? 'The commander of your thousand' : cls === 'merchant' ? 'A prince’s treasurer, who lends you silver' : 'A Khitan official';
  distinct(s, patron, me, cls);
  patron.sig = true; patron.flags.keep = 1; patron.cash = LG(500);
  relate(s, me, patron, 'boss', 'coworker', 40, 35);
  for (let i = 0; i < 5; i++) {
    const n = birth(s, { birthYear: MN_START - myAge - rng.int(-4, 10), place, cls: cls === 'noyan' ? 'arat' : cls });
    distinct(s, n, me, cls);
    n.trade = ageOf(s, n) < 12 ? 'Child' : mongol({ cls } as MnState) ? rng.pick(['Herder', 'Herder', 'Horse archer', 'Felt-maker']) : rng.pick(['Craftsman', 'Shopkeeper', 'Weaver']);
    n.sig = true; n.flags.keep = 1;
    if (myAge >= 6) relate(s, me, n, 'friend', 'friend', rng.int(35, 65));
  }
  const adult = myAge >= 14;
  const tradeId = !adult ? undefined : man(me) ? st.trade : st.womanTrade;
  s.mon = {
    cls, faith, history: o.history ?? 'historical', place, herd: st.herd, standing: st.standing, campaigns: 0, rides: 0, bouts: 0, seen: [], news: [],
    ...(tradeId ? { trade: { id: tradeId, skill: 30, since: MN_START } } : {}),
    ...(cls === 'merchant' || cls === 'han' ? { literate: true } : {}),
    ...(cls === 'noyan' && man(me) && myAge >= 15 ? { career: { track: 'army' as const, rank: 2, since: MN_START } } : {}),
  };
  if (myAge >= 16) me.cash = LG(st.cash); else father.cash = LG(st.cash);
  me.trade = occupation(s, me);
  log(s, `I was ${myAge ? `born ${myAge} years ago` : 'born'} ${place === STEPPE ? 'in a felt ger on the steppe, by the Onon river' : place === SAMARKAND ? 'in Samarkand, in the lands of the Shah of Khwarazm' : 'in Zhongdu, the capital of the Jin'}. ${MN_CLASS_NAME[cls]}.`, 'big');
  if (myAge > 0) log(s, `It is ${s.year}. I am ${fullName(me)}, ${myAge} years old.`, 'neutral');
  chronicle(s, me);
  snapshot(s, 'year', `Start · ${s.year}`);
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
function news(s: GameState, t: string, tone: 'good' | 'bad' | 'neutral' | 'big' = 'neutral'): void { log(s, t, tone); MNS(s).news.push(t); }
const P$ = (s: GameState, n: number) => Math.round(LG(n) * (hist(s) ? priceLevel(s.year) : 1));
const studying = (s: GameState) => (MNS(s).studyUntil ?? 0) > s.year;
export function placeName(_s: GameState, g: MnState): string { return g.place === KHANBALIQ && hist(_s) && _s.year < 1267 ? 'Zhongdu' : g.place; }
export function occupation(s: GameState, p: Person): string {
  const g = MNS(s);
  const age = ageOf(s, p);
  if (age < 5) return 'Child';
  if (studying(s)) return 'Learning to read and write';
  if (age < 12) return onSteppe(g) ? 'Herding the lambs' : 'Child';
  const r = careerRank(g);
  if (r) return r.title;
  if (g.trade) return MN_TRADE_BY_ID[g.trade.id]!.name;
  if (g.cls === 'noyan') return man(p) ? 'A noyan' : 'A khatun of the camp';
  return man(p) ? 'Herder' : 'Keeper of the ger';
}
export function warFor(s: GameState, y = s.year): MnWar | undefined {
  const g = MNS(s);
  if (g.history === 'historical') return mnWarIn(y);
  const c = g.altWar?.[y];
  return c ? { id: `alt${y}`, from: y, to: y, name: `War with ${c}`, where: c, card: 'alt', won: true } : undefined;
}
const hard = (s: GameState) => (MNS(s).hard ?? 0) > 0;

// ------------------------------------------------------------ actions
export interface MnAction { id: string; label: string; group: string; locked?: string; hint?: string }
export function mnActions(s: GameState, p: Person): MnAction[] {
  const out: MnAction[] = [];
  const add = (id: string, label: string, group: string, locked?: string, hint?: string) => out.push({ id, label, group, ...(locked ? { locked } : {}), ...(hint ? { hint } : {}) });
  if (!p.alive) return out;
  const g = MNS(s);
  const age = ageOf(s, p);
  const y = s.year;
  const H$ = hist(s);
  if (s.shift?.kind === 'yam' || s.shift?.kind === 'bokh' || s.shift?.kind === 'tumen') { add('mn_continue', s.shift.kind === 'yam' ? 'Back in the saddle' : s.shift.kind === 'bokh' ? 'Back to the bout' : 'Back to the war', 'Now'); return out; }
  const once = (k: string, n = 1) => (useCount(s, k) >= n ? 'Done this year.' : undefined);
  const cash = purse(s, p);
  const W = 'Work';
  if (age < 5) add('mn_play', 'Play with knucklebones', W, once('mn_play', 2));
  else if (age < 12 && !studying(s)) {
    add('mn_ride', onSteppe(g) ? 'Ride, and shoot arrows at marmots' : 'Run errands in the market', W, once('mn_ride'), onSteppe(g) ? 'Mongol children ride before they can walk.' : undefined);
    if (!g.literate) add('mn_letters', 'Learn your letters', W, cash < P$(s, 3) ? `A teacher costs ${money(s, P$(s, 3))}.` : undefined, mongol(g) ? 'The Uighur script, from a scribe of the camp.' : g.cls === 'han' ? 'The Thousand Character Classic.' : 'The Qur’an, and Persian.');
  }
  if (studying(s)) add('mn_study', 'Copy characters until your hand aches', W, once('mn_study'), `Until ${g.studyUntil}.`);
  else if (age >= 12) {
    const r = careerRank(g);
    if (g.trade && !r) {
      const t = MN_TRADE_BY_ID[g.trade.id]!;
      add('mn_work', `Work every hour as a ${t.name.toLowerCase()} (skill ${Math.round(g.trade.skill)})`, W, once('mn_work'), 'More silver and skill, at a cost to your health.');
      if (t.kind === 'yam') add('mn_yam', 'Ride a relay of the yam', W, once('mn_yam') ?? (H$ && y < 1229 ? 'The yam is not built until Ögedei.' : undefined), `Relays ridden: ${g.rides}.`);
      add('mn_quit', 'Give up your work', W);
    } else if (!r) {
      for (const t of MN_TRADES) {
        const lock = t.steppe && !onSteppe(g) ? 'Only on the steppe.' : t.town && onSteppe(g) ? 'Only in a city.' : t.who === 'men' && !man(p) ? 'Men’s work.' : t.who === 'women' && man(p) ? 'Women’s work.'
          : t.cls && !t.cls.includes(g.cls) ? 'Not for your family.' : t.literate && !g.literate ? 'You need to read and write.' : t.min && p.stats.smarts < t.min ? `Needs smarts ${t.min}.` : t.from && H$ && y < t.from ? `Not until ${t.from}.` : undefined;
        add(`mn_trade:${t.id}`, `Take up work: ${t.name.toLowerCase()}`, 'Find work', lock, t.desc);
      }
    }
  }
  // --- the herd
  if (onSteppe(g) && age >= 12) {
    const HD = 'The herd';
    add('mn_sell', `Sell ten sheep at the market (${money(s, P$(s, 10 * SHEEP))})`, HD, once('mn_sell', 3) ?? (g.herd < 10 ? 'Your herd is too small.' : undefined));
    add('mn_buy', `Buy ten sheep (${money(s, P$(s, 10 * SHEEP * 1.2))})`, HD, once('mn_buy', 3) ?? (cash < P$(s, 10 * SHEEP * 1.2) ? `You need ${money(s, P$(s, 10 * SHEEP * 1.2))}.` : undefined));
    add('mn_migrate', 'Lead the herds to better pasture', HD, once('mn_migrate'), 'Four moves a year: winter camp, spring pastures, summer by the river, autumn back.');
  }
  // --- moving
  const G = 'Moving';
  if (age >= 16) {
    const move = once('mn_moveyear');
    if (!onSteppe(g)) add('mn_tosteppe', 'Go back to the steppe', G, move ?? (mongol(g) ? undefined : 'You have no herd and no camp.'));
    const cap = H$ ? capital(y) : KARAKORUM;
    if (g.place !== KARAKORUM && (!H$ || (y >= 1235 && y < 1380))) add('mn_tokarakorum', 'Go to Karakorum', G, move, 'The khan’s city on the Orkhon: walls, palaces, mosques, temples and a church, and the Muslim and Chinese quarters.');
    if (g.place !== KHANBALIQ && (!H$ || y >= 1215)) add('mn_tokhanbaliq', H$ && y < 1267 ? 'Go to Zhongdu' : 'Go to Khanbaliq', G, move, 'The great city of the north China plain.');
    if (g.place !== SAMARKAND && (!H$ || y >= 1221)) add('mn_tosamarkand', 'Go to Samarkand', G, move, 'Rebuilt after the conquest: gardens, the silk road, and craftsmen from everywhere.');
    void cap;
  }
  // --- the naadam and the court
  const NC = 'The naadam and the court';
  if (onSteppe(g) && man(p) && age >= 14) add('mn_bokh', 'Wrestle at the naadam', NC, once('mn_bokh'), 'Wrestling, archery and horse-racing: the three games of men.');
  if (onSteppe(g) && !man(p) && age >= 14 && age <= 30) add('mn_bokh', 'Wrestle the men at the naadam, like Khutulun', NC, once('mn_bokh') ?? (H$ && y < 1260 ? 'Not yet — not until a princess shows the way.' : undefined), 'Khutulun, Khaidu’s daughter, wagers horses against suitors, and has won ten thousand.');
  if (age >= 16 && (g.place === (H$ ? capital(y) : KARAKORUM)) && (g.cls === 'noyan' || g.career)) add('mn_court', 'Attend the khan’s feast', NC, once('mn_court') ?? (g.standing < 35 ? 'You need standing 35.' : undefined), 'Kumis from the silver tree, robes of one colour for each day, and the khan watching who drinks with whom.');
  // --- careers
  const C = 'Careers';
  const r = careerRank(g);
  if (g.career && r) {
    const t = g.career.track;
    const next = MN_TRACKS[t][g.career.rank + 1];
    if (next && !(t === 'army' && g.career.rank < 2)) add('mn_promote', `Seek promotion: ${next.title}`, C, once('mn_promote')
      ?? (y - g.career.since < (t === 'army' ? 2 : 4) ? `You have been ${r.title.toLowerCase()} only since ${g.career.since}.` : undefined)
      ?? (t === 'court' && H$ && yuan(y) && g.cls === 'han' && next.id === 'darughachi' ? 'Under the Yuan, no Han may be darughachi.' : undefined)
      ?? (t === 'court' && H$ && yuan(y) && g.cls === 'han' && next.id === 'chancellor' ? 'The Secretariat is for Mongols and Semu.' : undefined)
      ?? (g.standing < next.standing ? `You need standing ${next.standing}.` : next.smarts && p.stats.smarts < next.smarts ? `Needs smarts ${next.smarts}.` : undefined));
    add('mn_leavecareer', t === 'army' ? 'Go back to your herds' : 'Leave the court', C, t === 'army' && warFor(s) ? 'Not in wartime — the Yassa punishes deserters with death.' : undefined);
  } else if (age >= 15) {
    add('mn_army', g.cls === 'han' ? 'Join the Han auxiliaries' : 'Ride with your ten', C, !man(p) ? 'Women keep the camp, the herds and the wagons — and fight only when the camp is attacked.' : age > 60 ? 'Too old.' : undefined, g.cls === 'han' ? 'Siege engineers, infantry, and the catapults.' : 'Every man from fifteen to sixty: three horses, two bows, sixty arrows, a saber and a felt cloak.');
    add('mn_scribe', 'Enter the khan’s service as a scribe', C, !man(p) ? 'Women do not hold office — though the khatuns rule more than the men admit.' : !g.literate ? 'You need to read and write.' : undefined, 'Orders in the Uighur script, Persian accounts, Chinese registers.');
  }
  const w = warFor(s);
  if (g.career?.track === 'army' && w) add('mn_campaign', `Go to war: ${w.where}`, 'War', useCount(s, 'mn_campaign') ? 'You have fought this year.' : undefined);
  else if (g.career?.track === 'army') add('mn_hunt', 'Ride in the great ring hunt', 'War', once('mn_hunt'), 'The army in a circle a hundred miles wide, closing on the game: practice for war.');
  // --- faith
  const F = 'Faith';
  add('mn_pray', g.faith === 'tengri' ? 'Make an offering at the ovoo' : g.faith === 'buddhist' ? 'Visit the temple' : g.faith === 'muslim' ? 'Pray at the mosque' : 'Go to the church of the East', F, once('mn_pray'));
  if (g.faith === 'tengri') add('mn_shaman', 'Ask the shaman to read a sheep’s shoulder blade', F, once('mn_shaman'));
  if (g.faith !== 'buddhist' && H$ && y >= 1260) add('mn_faith:buddhist', 'Take refuge with the Tibetan lamas', F, once('mn_faith'), 'Phagpa the lama is Kublai’s teacher.');
  if (g.faith !== 'muslim') add('mn_faith:muslim', 'Embrace Islam', F, once('mn_faith'));
  // --- home
  if (age >= 15 && !p.spouseId) add('mn_marry', man(p) ? 'Pay the bride-price and marry' : 'Marry', 'Home & family', once('mn_marry'));
  return out;
}

export function mnAct(s: GameState, p: Person, id: string): string {
  const a = mnActions(s, p).find((x) => x.id === id);
  if (!a) return 'Not now.';
  if (a.locked) return a.locked;
  const g = MNS(s);
  const rng = R(s);
  const [verb, arg] = id.split(':');
  switch (verb) {
    case 'mn_continue': return 'CONTINUE';
    case 'mn_play': use(s, 'mn_play'); stat(p, 'happiness', 3); return rng.pick(['Knucklebones: horse, camel, sheep, goat — you threw four horses.', 'A race on a two-year-old pony, bareback.', 'You chased the lambs round the ger.']);
    case 'mn_ride': use(s, 'mn_ride'); ext(p, 'fitness', 3); p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 1); return onSteppe(g) ? 'You hit a marmot at forty paces, from a galloping pony.' : 'Errands through the market, between the camels.';
    case 'mn_letters': spend(s, p, P$(s, 3), 'A teacher'); g.studyUntil = s.year + 3; p.trade = occupation(s, p); return 'A wooden board covered in sand, a stick, and a scribe who has no patience.';
    case 'mn_study': use(s, 'mn_study'); stat(p, 'smarts', 4); return 'Line after line, until the characters stop wriggling.';
    case 'mn_trade': { const t = MN_TRADE_BY_ID[arg!]!; g.trade = { id: t.id, skill: 15, since: s.year }; p.trade = occupation(s, p); return `You have taken up work: ${t.name.toLowerCase()}. ${t.desc}`; }
    case 'mn_work': use(s, 'mn_work'); stat(p, 'health', -3); g.trade!.skill = Math.min(100, g.trade!.skill + 4); return 'From the first light on the felt to the last.';
    case 'mn_quit': delete g.trade; p.trade = occupation(s, p); return 'You have given it up.';
    case 'mn_yam': use(s, 'mn_yam'); return startShift(s, p, 'yam');
    case 'mn_bokh': use(s, 'mn_bokh'); return startShift(s, p, 'bokh');
    case 'mn_sell': use(s, 'mn_sell'); g.herd -= 10; pay(s, p, P$(s, 10 * SHEEP), 'Trade', 'Ten sheep sold'); return 'Ten sheep to a Muslim merchant, for silver.';
    case 'mn_buy': use(s, 'mn_buy'); spend(s, p, P$(s, 10 * SHEEP * 1.2), 'Ten sheep'); g.herd += 10; return 'Ten good ewes for the flock.';
    case 'mn_migrate': use(s, 'mn_migrate'); g.herd = Math.round(g.herd * 1.04); stat(p, 'happiness', 2); return 'The gers down and on the carts in an hour; three days’ journey; good grass and a clear river.';
    case 'mn_tosteppe': moveTo(s, p, STEPPE); return 'The open steppe, the wind, and the smell of dung fires.';
    case 'mn_tokarakorum': moveTo(s, p, KARAKORUM); return 'Karakorum: smaller than a French town, a friar would say — but every people on earth is in its markets.';
    case 'mn_tokhanbaliq': moveTo(s, p, KHANBALIQ); return hist(s) && s.year < 1267 ? 'Zhongdu, rebuilt among its ruins.' : 'Khanbaliq: the Khan’s great city, its walls twenty miles round.';
    case 'mn_tosamarkand': moveTo(s, p, SAMARKAND); return 'Samarkand: melons, gardens, and the caravans from the west.';
    case 'mn_scribe': g.career = { track: 'court', rank: 0, since: s.year }; delete g.trade; p.trade = occupation(s, p); return 'A scribe’s tablet, a seal, and the khan’s orders to copy in three scripts.';
    case 'mn_court': {
      use(s, 'mn_court'); g.standing = clamp(g.standing + 2); stat(p, 'happiness', 3);
      if (rng.chance(0.2)) { const gift = P$(s, 20); pay(s, p, gift, 'Gifts', 'A gift from the khan'); return `The khan noticed you, and sent a robe and ${money(s, gift)} of silver.`; }
      return 'Three days of feasting, kumis and wrestling, and you remembered to bow.';
    }
    case 'mn_army': g.oldTrade = g.trade; delete g.trade; g.career = { track: 'army', rank: g.cls === 'noyan' ? 2 : 0, since: s.year }; p.trade = occupation(s, p); return g.cls === 'han' ? 'A crossbow, a pike, and the siege train.' : 'Your ten: you eat together, ride together, and if one of you runs, all ten are put to death.';
    case 'mn_promote': return promote(s, p);
    case 'mn_leavecareer': { const was = g.career?.track; delete g.career; if (was === 'army' && g.oldTrade) { g.trade = g.oldTrade; delete g.oldTrade; } p.trade = occupation(s, p); return 'You have gone home.'; }
    case 'mn_campaign': return startCampaign(s, p);
    case 'mn_hunt': use(s, 'mn_hunt'); ext(p, 'fitness', 3); p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 2); return 'A month closing the ring, and then the killing: the khan first, then the princes, then everyone.';
    case 'mn_pray': use(s, 'mn_pray'); ext(p, 'stress', -3); stat(p, 'happiness', 2); return g.faith === 'tengri' ? 'A blue scarf on the cairn, a splash of milk to the sky.' : g.faith === 'buddhist' ? 'Butter lamps and chanting monks.' : g.faith === 'muslim' ? 'Friday prayers, and the merchants’ gossip after.' : 'Bells, censers, and a priest who drinks.';
    case 'mn_shaman': use(s, 'mn_shaman'); return `The shaman cracked the shoulder blade in the fire. ${rng.chance(0.5) ? 'The crack ran straight: a good year.' : 'The crack forked: be careful in the spring.'}`;
    case 'mn_faith': use(s, 'mn_faith'); g.faith = arg as MnFaith; return arg === 'buddhist' ? 'A lama blessed you and gave you a red string.' : 'You spoke the shahada before witnesses.';
    case 'mn_marry': return marry(s, p);
    default: return 'Not now.';
  }
}

function moveTo(s: GameState, p: Person, place: string): void {
  const g = MNS(s);
  use(s, 'mn_moveyear');
  g.place = place; p.city = place;
  if (g.trade) { const t = MN_TRADE_BY_ID[g.trade.id]!; if ((t.steppe && place !== STEPPE) || (t.town && place === STEPPE)) delete g.trade; }
  p.trade = occupation(s, p);
}

function promote(s: GameState, p: Person): string {
  const g = MNS(s);
  const rng = R(s);
  use(s, 'mn_promote');
  const t = g.career!.track;
  const next = MN_TRACKS[t][g.career!.rank + 1]!;
  const chance = clamp(0.3 + (g.standing - next.standing) / 60 + (p.stats.smarts - (next.smarts ?? 40)) / 150 + (g.cls === 'noyan' ? 0.08 : 0), 0.06, 0.75);
  if (!rng.chance(chance)) { g.standing = clamp(g.standing - 1); return 'Someone else got it — someone closer to the khan’s family.'; }
  g.career!.rank += 1; g.career!.since = s.year;
  g.standing = clamp(g.standing + 5);
  p.trade = occupation(s, p);
  if (next.id === 'tumen') { p.flags.mnTumen = 1; ext(p, 'fame', 10); addFact(s, p.id, 'fame', 'commanded a tümen of ten thousand', true, [], 8); }
  if (next.id === 'orlok') { ext(p, 'fame', 14); addFact(s, p.id, 'fame', 'was an orlok of the Mongol Empire', true, [], 9); }
  if (next.id === 'chancellor') { p.flags.mnChancellor = 1; ext(p, 'fame', 14); addFact(s, p.id, 'fame', 'was chancellor of the empire', true, [], 9); }
  if (t === 'army') g.herd += 60 * (g.career!.rank);
  log(s, `I became ${next.title}.`, 'big');
  return `You are ${next.title} now.${t === 'army' ? ' The khan has given you herds and people to go with it.' : ''}`;
}

function marry(s: GameState, p: Person): string {
  const g = MNS(s);
  const rng = R(s);
  use(s, 'mn_marry');
  const sp = birth(s, { birthYear: s.year - (man(p) ? rng.int(15, 22) : rng.int(18, 30)), gender: man(p) ? 'female' : 'male', place: g.place, cls: g.cls });
  sp.sig = true; sp.flags.keep = 1;
  sp.trade = man(p) ? (onSteppe(g) ? 'Keeper of the ger and the herds' : 'Keeping house') : onSteppe(g) ? 'Herder' : g.cls === 'merchant' ? 'Ortogh merchant' : 'Craftsman';
  relate(s, p, sp, 'spouse', 'spouse', rng.int(35, 70), rng.int(35, 70)); p.spouseId = sp.id; sp.spouseId = p.id;
  if (man(p) && mongol(g)) { const price = Math.min(g.herd, g.cls === 'noyan' ? 60 : 10); g.herd -= price; }
  else spend(s, p, P$(s, 5), 'The wedding');
  stat(p, 'happiness', 5);
  return `You married ${fullName(sp)}. ${mongol(g) ? (man(p) ? 'The bride-price was paid in horses and sheep; she brought a new ger as her dowry, and set it up to the east of your mother’s.' : 'You rode away to his camp with your ger on a cart, and your mother’s blessing in milk sprinkled to the sky.') : 'A feast, gifts, and the whole quarter invited.'}`;
}

// ------------------------------------------------------------ the yam and the naadam (played as situations)
function startShift(s: GameState, p: Person, kind: 'yam' | 'bokh'): string {
  const g = MNS(s);
  const rng = R(s);
  const deck = kind === 'yam' ? 'mn_yam' : 'mn_bokh';
  const cards = rng.shuffle([...deckCards(s, deck)]).slice(0, 3).map((c) => c.id);
  const names = shiftNames(s, p);
  names.boss = kind === 'yam' ? 'the keeper of the station' : 'the judges of the naadam';
  s.shift = {
    kind, track: g.trade?.id ?? kind, decks: [deck], cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + (g.trade?.skill ?? 0) / 2 + (kind === 'bokh' ? g.bouts * 3 + (p.ext.fitness ?? 50) / 4 : g.rides * 2))),
    camp: { id: `${kind}${s.year}`, name: kind === 'yam' ? 'A relay of the yam' : 'The naadam', where: kind === 'yam' ? 'the yam road' : 'the naadam', days: 1, kind, won: true, role: 'soldier', how: 'volunteer', valour: 0, plunder: 0, ransom: 0 },
  };
  return kind === 'yam' ? 'YAM' : 'BOKH';
}
function finishWork(s: GameState, p: Person, sh: ActiveShift): string {
  const g = MNS(s);
  const camp = sh.camp!;
  if (camp.fell || p.stats.health <= 0) {
    if (survivesAll(s, p)) p.stats.health = Math.max(15, p.stats.health);
    else { playerDies(s, sh.kind === 'yam' ? 'A fall from a horse on the yam road' : 'A broken neck at the naadam'); return sh.kind === 'yam' ? 'The horse went down in a marmot hole at full gallop.' : 'You landed wrong.'; }
  }
  if (sh.kind === 'yam') {
    g.rides += 1;
    if (g.trade) g.trade.skill = Math.min(100, g.trade.skill + 1 + camp.valour);
    const extra = Math.round(P$(s, 2) * (0.5 + camp.valour / 2));
    pay(s, p, extra, 'Work', 'A reward for speed');
    if (g.rides >= 10) p.flags.mnYam = 1;
    return camp.valour >= 3 ? `Two hundred miles in a day. The keeper at the end wrote the time on your tablet, and the reward is ${money(s, extra)}.` : `The message got through. ${money(s, extra)}.`;
  }
  g.bouts += 1;
  ext(p, 'fitness', 2);
  if (camp.valour >= 4) { p.flags.mnWrestler = 1; g.standing = clamp(g.standing + 5); const prize = P$(s, 10); pay(s, p, prize, 'Gifts', 'The naadam prize'); g.herd += 12; return `You threw every man you faced. Champion of the naadam: a title, ${money(s, prize)}, and horses.`; }
  return camp.valour >= 2 ? 'You won three bouts before you were thrown. You did the eagle dance anyway.' : 'Thrown in the first round, in front of everyone.';
}
SHIFT_HOOKS.yam = finishWork;
SHIFT_HOOKS.bokh = finishWork;

// ------------------------------------------------------------ war (played as situations)
function startCampaign(s: GameState, p: Person): string {
  const g = MNS(s);
  const rng = R(s);
  const w = warFor(s)!;
  use(s, 'mn_campaign');
  const pick = (deck: string, taken: string[]) => { const pl = deckCards(s, deck).filter((c) => !taken.includes(c.id)); return pl.length ? rng.pick(pl).id : undefined; };
  const decks = ['mn_march', 'mn_battle', 'mn_named', 'mn_after'];
  const cards: string[] = [];
  for (const d of decks) { const id = d === 'mn_named' ? `mn_named.${w.card}` : pick(d, cards); if (id) cards.push(id); }
  const names = shiftNames(s, p);
  names.boss = 'the commander of your thousand';
  s.shift = {
    kind: 'tumen', track: careerRank(g)?.id ?? 'soldier', decks, cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + g.campaigns * 4 + (p.skills.arms ?? 0) / 2 + (g.career?.rank ?? 0) * 5)),
    camp: { id: `${w.id}${s.year}`, name: w.name, where: w.where, days: 0, kind: 'soldier', won: w.won, role: 'soldier', how: 'levy', valour: 0, plunder: 0, ransom: 0 },
  };
  return 'TUMEN';
}
function finishCampaign(s: GameState, p: Person, sh: ActiveShift): string {
  const camp = sh.camp!;
  const g = MNS(s);
  const rng = R(s);
  const w = warFor(s);
  const deadly = w?.deadly ?? 1;
  if (camp.fell || p.stats.health <= 0 || (rng.chance(0.035 * deadly) && !survivesAll(s, p))) {
    if (survivesAll(s, p)) p.stats.health = Math.max(15, p.stats.health);
    else { playerDies(s, w?.id === 'koan' ? 'Drowned in the divine wind' : rng.chance(0.3) ? 'Fever, on campaign' : `Killed at ${camp.where}`); return 'Your horse came home without you.'; }
  }
  g.campaigns += 1;
  p.flags.mnCampaigns = (p.flags.mnCampaigns ?? 0) + 1;
  if (w?.id === 'bukhara') p.flags.mnSamarkand = 1;
  if (w?.id === 'mohi') p.flags.mnMohi = 1;
  if (w?.id === 'baghdad') p.flags.mnBaghdad = 1;
  if (w?.id === 'koan') p.flags.mnKamikaze = 1;
  const lines: string[] = [];
  if (w?.won) { const loot = P$(s, 5 + camp.plunder * 8 + camp.valour * 2); pay(s, p, loot, 'Gifts', 'Your share of the plunder'); g.herd += 5 + camp.valour * 3; lines.push(`Your share of the plunder: ${money(s, loot)}, and captured horses.`); }
  if (camp.valour >= 4 && rng.chance(0.2)) { p.flags.mnBaatar = 1; ext(p, 'fame', 6); g.standing = clamp(g.standing + 8); lines.push('The khan has called you baatar — a hero — and given you a golden paiza.'); }
  p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 3);
  g.standing = clamp(g.standing + Math.min(6, camp.valour * 2));
  const next = g.career?.track === 'army' ? MN_TRACKS.army[(g.career?.rank ?? 0) + 1] : undefined;
  if (next && g.career!.rank < 2 && g.standing >= next.standing && rng.chance(0.3 + camp.valour * 0.08)) {
    g.career!.rank += 1; g.career!.since = s.year; p.trade = occupation(s, p);
    lines.push(`You have been made ${next.title.toLowerCase()}.`);
  }
  log(s, `I came back from ${camp.where}.`, camp.won ? 'good' : 'neutral');
  return ['You came back.', ...lines].join(' ');
}
SHIFT_HOOKS.tumen = finishCampaign;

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
export function mnYear(s: GameState): string[] {
  const p = player(s);
  if (!p.alive) return [];
  const g = MNS(s);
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
  // the herd: lambing, winters, and the dzud
  if (g.herd > 0) {
    const tended = onSteppe(g) ? 1 : 0.5;
    const mouths = household(s, head(s, p)).reduce((n, x) => n + (ageOf(s, x) < 12 ? 0.4 : 1), 0);
    const eaten = onSteppe(g) ? Math.round(Math.min(g.herd * 0.12, Math.max(mouths * 3, g.herd * 0.08)) + (g.herd > 400 ? g.herd * 0.04 : 0)) : 0;
    g.herd = Math.max(0, Math.round(g.herd * (1 + 0.15 * tended)) - eaten);
    if (rng.chance(0.08)) { const lost = Math.round(g.herd * rng.float(0.3, 0.6)); g.herd -= lost; g.hard = Math.max(g.hard ?? 0, 1); news(s, `A dzud: a summer drought and then a winter of ice over the grass. ${lost} of your animals starved standing up.`, 'bad'); }
    g.herd = Math.min(g.herd, 5000);
  }
  if (g.studyUntil && s.year >= g.studyUntil) { delete g.studyUntil; g.literate = true; stat(p, 'smarts', 3); news(s, 'You can read and write now.', 'big'); }
  if (g.career && g.career.rank >= 1 && g.career.track === 'court') g.standing = clamp(g.standing + (g.career.rank >= 2 ? 2 : 1));
  if (g.history === 'alternate') rollAlt(s);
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
  const g = MNS(s);
  const rng = R(s);
  const h = head(s, p);
  const house = household(s, h);
  const hh = house.reduce((n, x) => n + (ageOf(s, x) < 12 ? 0.4 : 1), 0);
  const notes: string[] = [];
  const pl = hist(s) ? priceLevel(s.year) : 1;
  const lean = hard(s) ? 0.75 : 1;
  let income = 0;
  if (g.trade && !studying(s) && ageOf(s, p) >= 12 && !g.career) {
    const t = MN_TRADE_BY_ID[g.trade.id]!;
    const earn = Math.round(LG(t.pay * (0.55 + g.trade.skill / 120) * (useCount(s, 'mn_work') ? 1.2 : 1)) * pl * lean);
    pay(s, h, earn, 'Work', `A year as a ${t.name.toLowerCase()}`); income += earn;
    g.trade.skill = Math.min(100, g.trade.skill + 1);
  }
  const r = careerRank(g);
  if (r && r.pay) { const earn = Math.round(LG(r.pay) * pl); pay(s, h, earn, 'Work', `As ${r.title}`); income += earn; }
  if (g.herd > 0) { const yieldd = Math.round(LG(g.herd * 0.1) * pl * lean * (onSteppe(g) ? 1 : 0.5)); pay(s, h, yieldd, 'Property', 'Milk, meat, wool and hides from the herd'); income += yieldd; }
  if (!r && !g.trade && !studying(s) && ageOf(s, p) >= 15 && g.cls !== 'noyan' && g.herd < 20) { const earn = Math.round(LG(man(p) ? rng.int(5, 7) : rng.int(3, 5)) * pl * lean); pay(s, h, earn, 'Work', 'Hired work'); income += earn; }
  const sp = person(s, h.spouseId);
  if (sp?.alive && ageOf(s, sp) >= 15 && ageOf(s, sp) <= 60 && g.cls !== 'noyan') {
    const [lo, hi] = man(sp) ? (g.cls === 'merchant' ? [25, 40] : [6, 9]) : [3, 5];
    const add = Math.round(LG(rng.int(lo, hi)) * pl * lean); pay(s, h, add, 'Work', `${sp.first}’s ${man(sp) ? 'earnings' : 'felt, dairy and sewing'}`); income += add;
  }
  // the khan's tax: the qubchur, a hundredth of the herd, and silver from the towns
  let tax = 0;
  if (ageOf(s, h) >= 15 && g.cls !== 'smith') { tax = g.herd > 0 ? Math.round(LG(g.herd * 0.01 * SHEEP) * pl) : Math.round(LG(g.cls === 'merchant' ? 6 : 1) * pl); pay(s, h, -tax, 'Tax', g.herd > 0 ? 'The qubchur: one beast in a hundred to the khan' : 'The khan’s tax'); }
  const keep = onSteppe(g) ? 1 : 1.3;
  const living = Math.round(LG(0.5 + hh * KEEP_ADULT * keep) * pl + (g.cls === 'noyan' ? LG(40) * pl : g.cls === 'merchant' ? LG(10) * pl : 0));
  pay(s, h, -living, 'Living', `Tea, grain, iron, cloth and the rest for ${s.year}${g.cls === 'noyan' ? ', and gifts to your followers' : ''}`);
  if (hard(s)) notes.push('A hard year.');
  if (h.cash < 0) notes.push(g.cls === 'merchant' ? 'We owe the prince’s treasury, at ten per cent a month.' : 'We have borrowed from the commander of our hundred.');
  for (const t of notes) log(s, t, 'neutral');
  return [`${s.year}: ${money(s, income)} came in; the household cost ${money(s, living + tax)}.${g.herd > 0 ? ` The herd: ${g.herd} head (counted in sheep).` : ''}`, ...notes].join(' ');
}

function people(s: GameState, p: Person): void {
  const g = MNS(s);
  const rng = R(s);
  const y = s.year;
  const H$ = hist(s);
  const plague = H$ && (y === 1331 || y === 1332 || y === 1353) && !onSteppe(g) ? 1.8 : 1;
  for (const o of Object.values(s.people)) {
    if (!o.alive || o.id === p.id || o.country !== MN_C) continue;
    const a = ageOf(s, o);
    const q = (a < 1 ? 0.18 : a < 5 ? 0.035 : a < 15 ? 0.006 : 0.009 * Math.exp(0.06 * (a - 20))) * plague;
    const fam = p.rels[o.id] && ['parent', 'child', 'spouse', 'sibling'].includes(p.rels[o.id]!.kind);
    if (rng.chance(Math.min(0.6, q)) && !(fam && cheatOn(s, 'protectFamily'))) {
      o.alive = false; o.deathYear = y;
      o.deathCause = plague > 1 ? 'The pestilence' : a < 5 ? rng.pick(['Fever', 'Smallpox', 'The cold']) : a > 60 ? 'Old age' : rng.pick(['Fever', 'A fall from a horse', 'Consumption', 'Smallpox', 'The cold']);
      if (p.rels[o.id]) news(s, `${fullName(o)} died (${o.deathCause.toLowerCase()}).`, fam ? 'bad' : 'neutral');
      if (fam) stat(p, 'happiness', -12);
      if (fam && p.parents.includes(o.id) && o.cash > 0) { pay(s, p, o.cash, 'Inheritance', `From ${fullName(o)}`); o.cash = 0; }
    }
  }
  const sp = person(s, p.spouseId);
  const mother = p.gender === 'female' ? p : sp?.gender === 'female' ? sp : undefined;
  const father = mother === p ? sp : p;
  if (sp?.alive && mother && father && ageOf(s, mother) >= 15 && ageOf(s, mother) <= 42 && rng.chance(0.26)) {
    const kid = birth(s, { birthYear: y, parents: [father, mother], place: g.place, last: father.last, cls: g.cls });
    kid.sig = true; kid.trade = 'Child'; kid.flags.keep = 1;
    relate(s, p, kid, 'child', 'parent', 90, 90);
    relate(s, sp, kid, 'child', 'parent', 90, 90);
    news(s, `${kid.first} was born${mongol(g) ? ', and a red cloth hung over the door of the ger so that no stranger would enter' : ''}.`, 'big');
    if (mother === p && !survivesAll(s, p) && rng.chance(0.012)) { playerDies(s, 'Childbed'); return; }
  }
  const age = ageOf(s, p);
  applyYearCheats(s, p);
  stat(p, 'health', ((85 - Math.max(0, age - 25) * 0.9) - p.stats.health) * 0.25);
  if (age > 30) stat(p, 'looks', -rng.float(0, 1.1));
  const q = (age < 1 ? 0.12 : age < 5 ? 0.025 : age < 15 ? 0.005 : 0.0075 * Math.exp(0.06 * (age - 20))) * clamp(Math.exp((60 - p.stats.health) / 25), 0.4, 6) * plague;
  if (!survivesAll(s, p) && (p.stats.health <= 0 || rng.chance(Math.min(0.6, q)))) { playerDies(s, plague > 1 ? 'The pestilence' : age > 60 ? 'Old age' : rng.pick(['Fever', 'Consumption', 'The cold'])); return; }
  if (survivesAll(s, p) && p.stats.health <= 0) p.stats.health = 1;
}

function chronicle(s: GameState, p: Person): void {
  const g = MNS(s);
  if (!hist(s)) return;
  for (const c of MN_CHRONICLE) {
    if (c.y !== s.year || g.seen.includes(c.id)) continue;
    g.seen.push(c.id);
    news(s, c.text, c.tone);
    switch (c.fx) {
      case 'zhongdu': if (g.cls === 'han' && g.place === KHANBALIQ) { const h = head(s, p); const lost = Math.round(Math.max(0, h.cash) * 0.5); h.cash -= lost; g.hard = Math.max(g.hard ?? 0, 2); news(s, `Your house burned with the city. You saved your books and ${money(s, Math.max(0, h.cash))}.`, 'bad'); } break;
      case 'otrar': if (g.cls === 'merchant' && g.place === SAMARKAND) news(s, 'The merchants of the bazaar are whispering: when the Mongols come, it will be terrible.', 'bad'); break;
      case 'civilwar': if (g.place === KARAKORUM) g.hard = Math.max(g.hard ?? 0, 2); break;
      case 'paper': { const h = head(s, p); if (h.cash > 0) { const lost = Math.round(h.cash * 0.1); h.cash -= lost; news(s, `Your silver has been exchanged for paper notes, at the government’s rate: ${money(s, lost)} lost on the exchange.`, 'neutral'); } } break;
      case 'flood': if (g.place === KHANBALIQ) g.hard = Math.max(g.hard ?? 0, 1); break;
      case 'fall': if (g.place === KHANBALIQ && mongol(g)) { moveTo(s, p, STEPPE); news(s, 'You fled north with the court, through the Jiande gate, to the steppe your grandfathers came from.', 'bad'); } break;
      default: break;
    }
  }
}

function rollAlt(s: GameState): void {
  const g = MNS(s);
  const rng = R(s);
  g.altWar ??= {};
  if (rng.chance(0.08)) g.altWar[s.year] = rng.pick(['the Jin', 'the Tanguts', 'Khwarazm', 'the Kipchaks', 'the Song', 'a rival khan']);
  for (const k of Object.keys(g.altWar)) if (Number(k) < s.year - 3) delete g.altWar[Number(k)];
}

/** Plain numbers for the screen. */
export function mnView(s: GameState) {
  const g = MNS(s);
  const p = player(s);
  const w = warFor(s);
  const r = careerRank(g);
  return {
    year: yearLabel(s.year), ruler: rulerOf(s.year), cls: MN_CLASS_NAME[g.cls], faith: MN_FAITH_NAME[g.faith], place: placeName(s, g), herd: g.herd,
    yuan: hist(s) && yuan(s.year), literate: !!g.literate, studying: g.studyUntil, standing: Math.round(g.standing), trade: g.trade ? { ...g.trade, name: MN_TRADE_BY_ID[g.trade.id]!.name } : undefined,
    career: r?.title, war: w ? { name: w.name, where: w.where } : undefined, hard: hard(s),
    campaigns: g.campaigns, rides: g.rides, bouts: g.bouts, news: g.news, purse: purse(s, p),
  };
}

export function mnHeir(s: GameState, h: Person): void {
  const g = MNS(s);
  delete g.career; delete g.studyUntil; delete g.oldTrade;
  if (g.trade && MN_TRADE_BY_ID[g.trade.id]!.who === 'men' && !man(h)) delete g.trade;
  if (g.trade && MN_TRADE_BY_ID[g.trade.id]!.who === 'women' && man(h)) delete g.trade;
  if (g.trade && MN_TRADE_BY_ID[g.trade.id]!.literate) delete g.trade;
  if (g.cls !== 'merchant' && g.cls !== 'han') delete g.literate;
  if (g.cls === 'noyan' && man(h) && ageOf(s, h) >= 15) g.career = { track: 'army', rank: 2, since: s.year };
  g.campaigns = 0; g.rides = 0; g.bouts = 0;
  g.standing = Math.round(g.standing * 0.7);
  h.trade = occupation(s, h);
}
ERA_HOOKS.mnHeir = mnHeir;
