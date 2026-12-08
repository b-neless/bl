// Tenochtitlan: a life in the Mexica capital from 1500, lived a year at a time.
// Farm the chinampas, fish the lake, work feathers, gold or jade, trade as a
// pochteca; go to war to take captives — a Mexica warrior rose by captives, not by
// birth (campaigns played as situations); play the ball game (played as
// situations); serve in the temples. Then the strangers from the sea, the smallpox,
// the siege of 1521, and life in the new Mexico City under Spain: baptism, the
// friars, the Colegio at Tlatelolco, the epidemics and the floods. Women wove, ran
// market stalls, healed and served as priestesses, but did not go to war; the game
// says so where it matters. Deterministic: R(s) only.
import type { GameState, Person, Gender, ActiveShift } from '../types.js';
import type { AzState } from './atypes.js';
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
  QU, AZ_START, AZ_C, AZ_CLASS_NAME, rulerOf, colonial, cityName, AZ_CHRONICLE, azWarIn, AZ_TRADES, AZ_TRADE_BY_ID,
  AZ_WARRIOR, AZ_PRIEST, AZ_POCHTECA, LAND_YIELD, LAND_PRICE, CALPULLI,
  type AzClass, type AzWar, type AzRank,
} from '../../content/aztec.js';

export function AS(s: GameState): AzState { if (!s.az) throw new Error('Not a Tenochtitlan game'); return s.az; }
export const isAztec = (s: GameState) => s.era === 'aztec' && !!s.az;
export const yearLabel = (y: number): string => `${y}`;
const man = (p: Person) => p.gender === 'male';
const TRACKS: Record<'warrior' | 'priest' | 'pochteca', AzRank[]> = { warrior: AZ_WARRIOR, priest: AZ_PRIEST, pochteca: AZ_POCHTECA };
export function careerRank(g: AzState): AzRank | undefined { return g.career ? TRACKS[g.career.track][g.career.rank] : undefined; }
export function rankTitle(g: AzState, p: Person, r: AzRank): string {
  if (g.career?.track === 'priest' && !man(p)) return r.id === 'priest' ? 'Priestess' : r.id === 'keeper' ? 'Keeper of a goddess’s temple' : r.title;
  return r.title.replace(/ \(.*\)$/, '');
}
const BARRIO: Record<string, string> = { Moyotlan: 'San Juan Moyotlan', Teopan: 'San Pablo Teopan', Atzacoalco: 'San Sebastián Atzacoalco', Cuepopan: 'Santa María Cuepopan', Tlatelolco: 'Santiago Tlatelolco' };
const CHRISTIAN = { male: ['Juan', 'Pedro', 'Francisco', 'Martín', 'Diego', 'Antonio', 'Pablo', 'Andrés'], female: ['María', 'Ana', 'Juana', 'Catalina', 'Isabel', 'Magdalena', 'Luisa'] } as const;

// Nahua names had no family name; people were known by their calpulli.
function birth(s: GameState, o: { birthYear: number; gender?: Gender; parents?: Person[]; calpulli: string; first?: string }): Person {
  const x = makePerson(s, { birthYear: o.birthYear, country: AZ_C, city: o.calpulli, wealthClass: 1, ...(o.parents ? { parents: o.parents } : {}), ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  x.last = `of ${o.calpulli.replace(/^(San|Santa|Santiago) ([^ ]+ )?/, '')}`;
  if (o.first) x.first = o.first;
  return x;
}

// ------------------------------------------------------------ a new life
export interface AzStart { seed?: number; first?: string; gender?: Gender; cls?: AzClass; start?: 'born' | 'youth' | 'adult'; history?: 'historical' | 'alternate' }
const START: Record<AzClass, { land: number; cash: number; standing: number; trade?: string }> = {
  farmer: { land: 2, cash: 30, standing: 15, trade: 'farmer' },
  fisher: { land: 0, cash: 30, standing: 12, trade: 'fisher' },
  artisan: { land: 0, cash: 80, standing: 25, trade: 'feather' },
  merchant: { land: 0, cash: 600, standing: 30, trade: 'vendor' },
  noble: { land: 15, cash: 800, standing: 50 },
};

export function newAztecGame(o: AzStart = {}): GameState {
  const seed = (o.seed ?? Math.floor(Math.random() * 2 ** 31)) >>> 0;
  const s = emptyState(seed, AZ_START);
  s.era = 'aztec';
  const rng = R(s);
  const cls = o.cls ?? 'farmer';
  const st = START[cls];
  const calpulli = cls === 'merchant' ? 'Tlatelolco' : rng.pick(CALPULLI.slice(0, 4));
  const myAge = o.start === 'born' ? 0 : o.start === 'adult' ? 20 : 16;
  const father = birth(s, { birthYear: AZ_START - myAge - rng.int(26, 38), gender: 'male', calpulli });
  const mother = birth(s, { birthYear: AZ_START - myAge - rng.int(18, 28), gender: 'female', calpulli });
  relate(s, father, mother, 'spouse', 'spouse', rng.int(45, 80)); father.spouseId = mother.id; mother.spouseId = father.id;
  const me = birth(s, { birthYear: AZ_START - myAge, parents: [father, mother], calpulli, ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  s.playerId = me.id; me.wasPlayer = true; me.sig = true;
  relate(s, me, father, 'parent', 'child', 70, 80);
  relate(s, me, mother, 'parent', 'child', 80, 85);
  for (let i = 0; i < rng.int(1, 3); i++) {
    const sb = birth(s, { birthYear: Math.max(mother.birthYear + 15, AZ_START - rng.int(Math.max(0, myAge - 8), myAge + 8)), parents: [father, mother], calpulli });
    if (ageOf(s, sb) < 0) continue;
    relate(s, me, sb, 'sibling', 'sibling', rng.int(45, 80)); sb.sig = true; sb.flags.keep = 1;
  }
  for (const x of [father, mother]) { x.sig = true; x.flags.keep = 1; }
  father.trade = cls === 'noble' ? 'A lord of the city' : cls === 'merchant' ? 'Pochteca merchant' : AZ_TRADE_BY_ID[st.trade ?? 'farmer']!.name;
  mother.trade = cls === 'noble' ? 'Lady of the household' : cls === 'merchant' ? 'Market vendor' : 'Weaver';
  const patron = birth(s, { birthYear: AZ_START - rng.int(40, 58), gender: 'male', calpulli });
  patron.trade = cls === 'merchant' ? 'Principal merchant of Tlatelolco' : 'Elder of the calpulli'; patron.sig = true; patron.flags.keep = 1; patron.cash = QU(20000);
  relate(s, me, patron, 'boss', 'coworker', 40, 35);
  for (let i = 0; i < 5; i++) {
    const n = birth(s, { birthYear: AZ_START - myAge - rng.int(-4, 10), calpulli });
    n.trade = ageOf(s, n) < 12 ? 'Child' : rng.pick(['Chinampa farmer', 'Fisher of the lake', 'Weaver', 'Mat maker', 'Porter', 'Market vendor', 'Warrior']);
    n.sig = true; n.flags.keep = 1;
    if (myAge >= 6) relate(s, me, n, 'friend', 'friend', rng.int(35, 65));
  }
  const tradeId = st.trade && !man(me) && AZ_TRADE_BY_ID[st.trade]!.who === 'men' ? 'weaver' : st.trade && man(me) && AZ_TRADE_BY_ID[st.trade]!.who === 'women' ? 'farmer' : st.trade;
  s.az = { cls, history: o.history ?? 'historical', calpulli, land: st.land, standing: st.standing, captives: 0, campaigns: 0, games: 0, songs: 0, colegio: 0, seen: [], news: [],
    ...(tradeId && myAge >= 14 ? { trade: { id: tradeId, skill: 30, since: AZ_START } } : {}),
    ...(cls === 'merchant' && myAge >= 16 && man(me) ? { career: { track: 'pochteca' as const, rank: 1, since: AZ_START } } : {}) };
  if (s.az.career) delete s.az.trade;
  if (myAge >= 16) me.cash = QU(st.cash); else father.cash = QU(st.cash);
  me.trade = occupation(s, me);
  log(s, `I was ${myAge ? `born ${myAge} years ago` : 'born'} in Tenochtitlan, in the calpulli of ${calpulli}. ${AZ_CLASS_NAME[cls]}.`, 'big');
  if (myAge > 0) log(s, `It is ${s.year}, in the reign of ${rulerOf(s.year)}. I am ${fullName(me)}, ${myAge} years old.`, 'neutral');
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
function news(s: GameState, t: string, tone: 'good' | 'bad' | 'neutral' | 'big' = 'neutral'): void { log(s, t, tone); AS(s).news.push(t); }
const spanish = (s: GameState) => AS(s).history === 'historical' && colonial(s.year);
export function occupation(s: GameState, p: Person): string {
  const g = AS(s);
  const age = ageOf(s, p);
  if (age < 7) return 'Child';
  if (age < 14) return man(p) ? (g.cls === 'noble' ? 'At the calmecac' : 'At the house of youth') : 'Learning to weave at home';
  const r = careerRank(g);
  if (r) return rankTitle(g, p, r);
  if (g.trade) return AZ_TRADE_BY_ID[g.trade.id]!.name;
  if (g.cls === 'noble') return man(p) ? (spanish(s) ? 'Native lord (cacique)' : 'Lord') : 'Lady of the household';
  if (g.land >= 6) return man(p) ? 'Landholder' : 'Lady of the household';
  return spanish(s) ? 'Labourer on the Spaniards’ buildings' : 'Porter';
}
export function warFor(s: GameState, y = s.year): AzWar | undefined {
  const g = AS(s);
  if (g.history === 'historical') return azWarIn(y);
  const c = g.altWar?.[y];
  return c ? { id: `alt${y}`, from: y, to: y, name: `War with ${c}`, where: c, card: 'alt', won: true } : undefined;
}
const hungry = (s: GameState) => (AS(s).famine ?? 0) > 0;

// ------------------------------------------------------------ actions
export interface AzAction { id: string; label: string; group: string; locked?: string; hint?: string }
export function azActions(s: GameState, p: Person): AzAction[] {
  const out: AzAction[] = [];
  const add = (id: string, label: string, group: string, locked?: string, hint?: string) => out.push({ id, label, group, ...(locked ? { locked } : {}), ...(hint ? { hint } : {}) });
  if (!p.alive) return out;
  const g = AS(s);
  const age = ageOf(s, p);
  if (s.shift?.kind === 'yaoyotl' || s.shift?.kind === 'ollama') { add('a_continue', s.shift.kind === 'yaoyotl' ? 'Back to the battle' : 'Back to the ball court', 'Now'); return out; }
  const once = (k: string, n = 1) => (useCount(s, k) >= n ? 'Done this year.' : undefined);
  const cash = purse(s, p);
  const W = 'Work';
  if (age < 7) add('a_play', 'Play in the canals and on the chinampas', W, once('a_play', 2));
  else if (age < 14) {
    add('a_school', man(p) ? (g.cls === 'noble' ? 'Study at the calmecac: the calendar, the songs, the painted books' : 'Train at the house of youth: sweeping, carrying, the shield and the club') : 'Learn to spin, weave and grind maize', W, once('a_school'));
    add('a_help', 'Help the family', W, once('a_help'));
    if (spanish(s) && man(p) && g.cls === 'noble' && age >= 10) add('a_colegio', 'Study at the Colegio de Santa Cruz in Tlatelolco', W, s.year < 1536 ? 'The college opens in 1536.' : once('a_colegio'), 'Latin, rhetoric, music and medicine with the friars.');
  } else {
    if (g.trade) {
      const t = AZ_TRADE_BY_ID[g.trade.id]!;
      add('a_work', `Work hard as a ${t.name.toLowerCase()} this year (skill ${Math.round(g.trade.skill)})`, W, once('a_work'), 'More cloaks and skill, at a cost to your health.');
      add('a_quit', 'Give up your trade', W);
    } else if (!g.career) {
      for (const t of AZ_TRADES) {
        const lock = t.who === 'men' && !man(p) ? 'Men’s work.' : t.who === 'women' && man(p) ? 'Weaving is women’s work.' : t.min && p.stats.smarts < t.min ? `Needs smarts ${t.min}.` : undefined;
        add(`a_trade:${t.id}`, `Take up a trade: ${t.name.toLowerCase()}`, 'Choose a trade', lock, t.desc);
      }
    }
    if (age >= 18) add('a_buyland', `Build a new chinampa (${money(s, QU(LAND_PRICE))})`, W, cash < QU(LAND_PRICE) ? `You need ${money(s, QU(LAND_PRICE))}.` : undefined, `Mud from the lake bed, stakes and willows. About ${LAND_YIELD} cloaks a year.`);
    if (age >= 18 && g.land > 0) add('a_sellland', `Sell a chinampa (${money(s, QU(LAND_PRICE))})`, W);
    if (spanish(s) && man(p) && g.cls === 'noble' && age < 20) add('a_colegio', 'Study at the Colegio de Santa Cruz in Tlatelolco', W, s.year < 1536 ? 'The college opens in 1536.' : once('a_colegio'), 'Latin, rhetoric, music and medicine with the friars.');
  }
  // --- careers
  const C = 'War, temples and trade';
  if (age >= 15) {
    const r = careerRank(g);
    if (g.career && r) {
      const t = g.career.track;
      const next = TRACKS[t][g.career.rank + 1];
      if (next && t !== 'warrior') {
        const lock = once('a_promote') ?? (next.id === 'high' && !man(p) ? 'The high priests were men.' : g.standing < (next.standing ?? 0) ? `You need standing ${next.standing}.` : next.smarts && p.stats.smarts < next.smarts ? `Needs smarts ${next.smarts}.` : undefined);
        add('a_promote', `Seek advancement: ${rankTitle(g, p, next)}`, C, lock);
      }
      if (t === 'warrior') add('a_warinfo', `Captives taken: ${g.captives}. Next: ${next ? `${rankTitle(g, p, next)} at ${next.captives}` : 'the highest rank'}`, C, 'Rank comes from captives taken in battle.');
      if (t === 'pochteca') add('a_caravan', 'Lead a caravan south to Xicalanco', C, once('a_caravan'), 'Months on the road with porters: obsidian and cloth going out, cacao, jade and quetzal feathers coming back.');
      add('a_leavecareer', t === 'warrior' ? 'Lay down your shield' : t === 'priest' ? 'Leave the temple' : 'Leave the guild', C);
    } else if (!g.career) {
      add('a_warrior', 'Go to war with your calpulli’s company', C, !man(p) ? 'Women did not go to war — though they shouted the warriors on, and some fought on the walls in 1521.' : spanish(s) ? 'The Spaniards have forbidden native armies.' : age > 40 ? 'Too old to begin.' : undefined, 'Every Mexica man is a warrior. Take captives, and rise.');
      add('a_priest', man(p) ? 'Enter the temple as a priest' : 'Enter the temple as a priestess', C, spanish(s) ? 'The temples are torn down.' : undefined, 'Fasting, night vigils, the calendar and the painted books.');
      add('a_pochteca', 'Join the merchants’ guild of Tlatelolco', C, !man(p) ? 'The long-distance merchants were men; women sold in the markets.' : g.cls === 'noble' ? 'Nobles did not trade.' : undefined, 'Long journeys, great wealth — kept quietly, for the nobles resent rich merchants.');
    }
  }
  // --- war
  const w = warFor(s);
  if (g.career?.track === 'warrior') {
    if (w) add('a_campaign', `March with the army: ${w.name}`, 'War', useCount(s, 'a_campaign') ? 'You have been on campaign this year.' : undefined);
    else add('a_drill', 'Train with the macuahuitl and the shield', 'War', once('a_drill'));
  }
  // --- the city
  const F = 'The city';
  if (age >= 14 && man(p)) add('a_ball', 'Play the ball game', F, once('a_ball') ?? (spanish(s) && s.year >= 1530 ? 'The friars have forbidden the ball game.' : undefined), `Hips only, through the stone ring if the gods allow. Games won: ${g.games}.`);
  add('a_market', 'Go to the great market at Tlatelolco', F, once('a_market'), 'Everything in the world, in rows: gold, slaves, dogs, chocolate, obsidian, cotton, turkeys, honey, paper.');
  add('a_festival', spanish(s) ? 'Join the procession on a saint’s day' : 'Watch the feast at the Great Temple', F, once('a_festival'));
  add('a_pray', spanish(s) ? (g.baptised ? 'Hear mass at San José de los Naturales' : 'Leave offerings at the old shrine on the hill, quietly') : 'Make offerings to Tlaloc for rain', F, once('a_pray'));
  if (age >= 8) add('a_steam', 'Take a steam bath in the temazcal', F, once('a_steam'));
  if (age >= 14) add('a_song', 'Compose a flower song', F, once('a_song'), `Songs and poems, in the tradition of the poet-king Nezahualcoyotl. Your skill: ${Math.round(g.songs)}.`);
  if (age >= 12) add('a_canoe', 'Paddle out on the lake at dawn', F, once('a_canoe'));
  if (spanish(s) && s.year >= 1524 && !g.baptised && age >= 8) add('a_baptism', 'Be baptised', F, undefined, 'The friars give you a Christian name. Everyone is being baptised.');
  // --- home
  const H = 'Home & family';
  if (age >= 18) add('a_feast', `Hold a feast with tamales and chocolate (${money(s, QU(12))})`, H, once('a_feast') ?? (cash < QU(12) ? `It costs ${money(s, QU(12))}.` : undefined));
  if (age >= 16 && !p.spouseId && g.career?.track !== 'priest') add('a_marry', 'Ask the matchmakers to arrange a marriage', H, once('a_marry'), 'Old women go between the families, and the cloaks of the couple are tied together.');
  return out;
}

export function azAct(s: GameState, p: Person, id: string): string {
  const a = azActions(s, p).find((x) => x.id === id);
  if (!a) return 'Not now.';
  if (a.locked) return a.locked;
  const g = AS(s);
  const rng = R(s);
  const [verb, arg] = id.split(':');
  switch (verb) {
    case 'a_continue': return 'CONTINUE';
    case 'a_play': use(s, 'a_play'); stat(p, 'happiness', 3); return rng.pick(['You caught a frog in the canal and brought it home in your hands.', 'You and your friends raced canoes made of reeds.', 'You watched the herons on the chinampas.']);
    case 'a_school': use(s, 'a_school'); if (g.cls === 'noble' || !man(p)) stat(p, 'smarts', 3); else { ext(p, 'fitness', 3); stat(p, 'smarts', 1); } return man(p) ? (g.cls === 'noble' ? 'The day-signs, the hymns to the gods, and the old histories painted on deerskin.' : 'Hard work and hard discipline. The older boys say you will be a warrior soon.') : 'Spinning, weaving and grinding maize — and the speeches your mother says every girl must know by heart.';
    case 'a_help': use(s, 'a_help'); ext(p, 'fitness', 2); return 'A long day of work.';
    case 'a_colegio': use(s, 'a_colegio'); g.colegio += 1; stat(p, 'smarts', 4); p.flags.azColegio = 1; return rng.pick(['Latin grammar in the morning, Nahuatl in the afternoon — you are better at both than the friars.', 'You helped the old men tell Father Sahagún how things were done before. He wrote it all down.']);
    case 'a_trade': { const t = AZ_TRADE_BY_ID[arg!]!; g.trade = { id: t.id, skill: 15, since: s.year }; p.trade = t.name; return `You have taken up a trade: ${t.name.toLowerCase()}. ${t.desc}`; }
    case 'a_work': use(s, 'a_work'); stat(p, 'health', -2); g.trade!.skill = Math.min(100, g.trade!.skill + 4); return 'Dawn to dark. People in the market know your work.';
    case 'a_quit': delete g.trade; p.trade = occupation(s, p); return 'You have given up your trade.';
    case 'a_buyland': spend(s, p, QU(LAND_PRICE), 'A new chinampa'); g.land += 1; if (g.land >= 10) p.flags.azChinampas = 1; return 'Stakes driven into the lake bed, reeds woven between them, mud piled up, and willows planted at the corners to hold it.';
    case 'a_sellland': g.land -= 1; pay(s, head(s, p), QU(LAND_PRICE), 'Property', 'Land sold'); return 'Sold.';
    case 'a_warrior': g.career = { track: 'warrior', rank: 0, since: s.year }; delete g.trade; p.trade = occupation(s, p); ext(p, 'fitness', 2); return 'Your hair is long at the back — the lock of a warrior who has never taken a captive. Until you do, the girls will tease you.';
    case 'a_priest': g.career = { track: 'priest', rank: 0, since: s.year }; delete g.trade; p.trade = occupation(s, p); return 'Night vigils, fasting, incense of copal, and the painted books of the calendar.';
    case 'a_pochteca': g.career = { track: 'pochteca', rank: 0, since: s.year }; delete g.trade; p.trade = occupation(s, p); return 'You will carry loads behind the old merchants until you know every road and every language.';
    case 'a_promote': return promote(s, p);
    case 'a_leavecareer': delete g.career; p.trade = occupation(s, p); return 'You have left.';
    case 'a_warinfo': return `Captives taken: ${g.captives}.`;
    case 'a_caravan': return caravan(s, p);
    case 'a_campaign': return startCampaign(s, p);
    case 'a_drill': use(s, 'a_drill'); ext(p, 'fitness', 3); p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 2); return 'The obsidian-edged club, the shield, and the trick of stunning a man without killing him — a dead enemy is no captive.';
    case 'a_ball': return startBall(s, p);
    case 'a_market': use(s, 'a_market'); stat(p, 'happiness', 3); return rng.pick(['Chocolate frothed from a height, a bag of chillies, and an hour of gossip.', 'A judge sat in the middle of the market settling a quarrel about a turkey.', 'You watched a featherworker’s shield sell for more than a farmer earns in a year.']);
    case 'a_festival': use(s, 'a_festival'); stat(p, 'happiness', 5); return spanish(s) ? 'Dancers in feathers in front of the saint, and the friars pretending not to notice which dances they were.' : 'Drums, conch shells and dancers on the steps of the Great Temple, and the smoke of copal over the whole city.';
    case 'a_pray': use(s, 'a_pray'); ext(p, 'stress', -3); stat(p, 'happiness', 2); return spanish(s) ? (g.baptised ? 'Mass in Latin, the sermon in Nahuatl.' : 'Flowers and copal where the old shrine was. A friar saw, and pretended not to.') : 'Rubber and paper, copal and maize for Tlaloc. The rain will come.';
    case 'a_steam': use(s, 'a_steam'); ext(p, 'stress', -4); stat(p, 'health', 2); return 'Water on the hot stones, herbs in the steam, and the old woman beating your back with leaves.';
    case 'a_song': use(s, 'a_song'); g.songs = Math.min(100, g.songs + rng.int(3, 8) + p.stats.smarts / 40); return `You made a song about ${rng.pick(['flowers that last only a moment, like us', 'the warriors who go to the house of the sun', 'the lake at dawn, green as jade'])}. Your skill: ${Math.round(g.songs)}.`;
    case 'a_canoe': use(s, 'a_canoe'); ext(p, 'stress', -3); stat(p, 'happiness', 2); return 'Mist on the water, the volcanoes white in the east, and the city rising out of the lake like a dream.';
    case 'a_baptism': {
      g.baptised = true; p.flags.azBaptised = 1;
      const nm = rng.pick(man(p) ? CHRISTIAN.male : CHRISTIAN.female);
      if (!p.first.includes(' ')) p.first = `${nm} ${p.first}`;
      return `Water on your head, words in Latin. You are ${p.first} now.`;
    }
    case 'a_feast': use(s, 'a_feast'); spend(s, p, QU(12), 'A feast'); stat(p, 'happiness', 4); g.standing = clamp(g.standing + 1); for (const r of Object.values(p.rels)) if (r.kind === 'friend') r.aff = Math.min(100, r.aff + 3); return 'Tamales, turkey in mole, and chocolate with honey and vanilla for everyone.';
    case 'a_marry': return marry(s, p);
    default: return 'Not now.';
  }
}

function promote(s: GameState, p: Person): string {
  const g = AS(s);
  const rng = R(s);
  use(s, 'a_promote');
  const next = TRACKS[g.career!.track][g.career!.rank + 1]!;
  const chance = clamp(0.3 + (g.standing - (next.standing ?? 0)) / 60 + (p.stats.smarts - (next.smarts ?? 40)) / 150, 0.06, 0.75);
  if (!rng.chance(chance)) { g.standing = clamp(g.standing - 1); return 'Another was preferred.'; }
  g.career!.rank += 1; g.career!.since = s.year;
  g.standing = clamp(g.standing + 5);
  p.trade = occupation(s, p);
  if (next.id === 'principal') { p.flags.azPrincipal = 1; ext(p, 'fame', 8); }
  log(s, `I became ${rankTitle(g, p, next)}.`, 'big');
  return `You are ${rankTitle(g, p, next)} now.`;
}

function caravan(s: GameState, p: Person): string {
  const g = AS(s);
  const rng = R(s);
  use(s, 'a_caravan');
  const rank = g.career?.rank ?? 0;
  if (rng.chance(0.08)) { stat(p, 'health', -15); return 'Bandits in the mountains of the Mixteca. You lost the loads, and nearly your life.'; }
  const profit = Math.round(QU((30 + rank * 40) * rng.float(0.6, 1.6)));
  pay(s, p, profit, 'Work', 'Profit from the caravan');
  g.standing = clamp(g.standing + 2);
  if (rank >= 2 && !spanish(s) && rng.chance(0.3)) { g.standing = clamp(g.standing + 2); return `Back after five months, in disguise as a local, with news for Moctezuma of the towns on the road. Profit: ${money(s, profit)}.`; }
  return `Back after five months with cacao, jade and quetzal feathers. You came into the city at night, so nobody would see how much. Profit: ${money(s, profit)}.`;
}

function marry(s: GameState, p: Person): string {
  const g = AS(s);
  const rng = R(s);
  use(s, 'a_marry');
  const sp = birth(s, { birthYear: s.year - (man(p) ? rng.int(15, 20) : rng.int(20, 26)), gender: man(p) ? 'female' : 'male', calpulli: g.calpulli });
  sp.sig = true; sp.flags.keep = 1;
  sp.trade = man(p) ? (g.cls === 'noble' ? 'Lady of the household' : rng.pick(['Weaver', 'Market vendor', 'Weaver'])) : g.cls === 'noble' ? 'Lord' : rng.pick(['Chinampa farmer', 'Fisher of the lake', 'Stonecutter', 'Warrior', 'Mat maker']);
  relate(s, p, sp, 'spouse', 'spouse', rng.int(45, 75), rng.int(45, 75)); p.spouseId = sp.id; sp.spouseId = p.id;
  const cost = QU(g.cls === 'noble' ? rng.int(40, 120) : g.cls === 'merchant' ? rng.int(20, 60) : rng.int(4, 12));
  spend(s, p, Math.min(cost, Math.max(0, purse(s, p))), 'The wedding feast');
  stat(p, 'happiness', 6);
  return `You married ${fullName(sp)}. The old women gave long speeches, and your cloaks were tied together by the hearth.`;
}

// ------------------------------------------------------------ war (played as situations)
function startCampaign(s: GameState, p: Person): string {
  const g = AS(s);
  const rng = R(s);
  const w = warFor(s)!;
  use(s, 'a_campaign');
  const pick = (deck: string, taken: string[]) => { const pool = deckCards(s, deck).filter((c) => !taken.includes(c.id)); return pool.length ? rng.pick(pool).id : undefined; };
  const decks = ['az_march', 'az_battle', 'az_named', 'az_after'];
  const cards: string[] = [];
  for (const d of decks) { const id = d === 'az_named' ? `az_named.${w.card}` : pick(d, cards); if (id) cards.push(id); }
  const names = shiftNames(s, p);
  names.boss = w.id === 'siege' || w.id === 'nochetriste' ? 'Cuauhtemoc' : w.from <= 1502 ? 'Ahuitzotl' : 'Moctezuma';
  s.shift = {
    kind: 'yaoyotl', track: careerRank(g)?.id ?? 'novice', decks, cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + g.campaigns * 4 + (p.skills.arms ?? 0) / 2 + g.captives * 3)),
    camp: { id: `${w.id}${s.year}`, name: w.name, where: w.where, days: 0, kind: 'soldier', won: w.won, role: 'soldier', how: 'levy', valour: 0, plunder: 0, ransom: 0 },
  };
  return 'YAOYOTL';
}
function finishCampaign(s: GameState, p: Person, sh: ActiveShift): string {
  const camp = sh.camp!;
  const g = AS(s);
  const rng = R(s);
  const w = warFor(s);
  const deadly = w?.deadly ?? 1;
  if (camp.fell || p.stats.health <= 0 || (!camp.won && rng.chance(0.06 * deadly) && !survivesAll(s, p))) {
    if (survivesAll(s, p)) p.stats.health = Math.max(15, p.stats.health);
    else { playerDies(s, `Killed in battle at ${camp.where}`); return 'You fell. A warrior who dies in battle goes to the house of the sun, and comes back as a hummingbird.'; }
  }
  g.campaigns += 1;
  p.flags.azCampaigns = (p.flags.azCampaigns ?? 0) + 1;
  if (w?.id === 'nochetriste') p.flags.azTriste = 1;
  const lines: string[] = [];
  const took = w && (w.id === 'nochetriste' || w.id === 'siege') ? 0 : camp.valour >= 4 ? 2 : camp.valour >= 2 && rng.chance(0.6) ? 1 : 0;
  if (took) {
    g.captives += took; p.flags.azCaptives = g.captives;
    const gift = QU(took * rng.int(6, 12));
    pay(s, p, gift, 'War', 'Cloaks from the tlatoani for your captives');
    g.standing = clamp(g.standing + took * 3);
    lines.push(`You took ${took === 1 ? 'a captive' : 'two captives'} — ${g.captives} in all. The tlatoani gave you ${money(s, gift)} in cloaks.`);
  } else lines.push(w?.id === 'siege' || w?.id === 'nochetriste' ? 'There was no taking of captives in this war. Only killing.' : 'You came back without a captive.');
  p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 3);
  const next = AZ_WARRIOR[(g.career?.rank ?? 0) + 1];
  if (g.career?.track === 'warrior' && next && g.captives >= (next.captives ?? 99)) {
    g.career.rank += 1; g.career.since = s.year; p.trade = occupation(s, p);
    lines.push(`You have the right to wear the insignia of a ${rankTitle(g, p, next).toLowerCase()}.`);
    if (next.id === 'tequihua') p.flags.azFour = 1;
    if (next.id === 'eagle') { p.flags.azEagle = 1; ext(p, 'fame', 8); addFact(s, p.id, 'fame', 'became an eagle warrior', true, [], 7); }
    if (next.id === 'general') ext(p, 'fame', 12);
  }
  log(s, `I came back from ${camp.where}${took ? ` with ${took === 1 ? 'a captive' : 'two captives'}` : ''}.`, took ? 'good' : 'neutral');
  return [camp.won ? 'Back from the war, victorious.' : 'Back from the war — not everyone is.', ...lines].join(' ');
}
SHIFT_HOOKS.yaoyotl = finishCampaign;

// ------------------------------------------------------------ the ball game (played as situations)
function startBall(s: GameState, p: Person): string {
  const g = AS(s);
  const rng = R(s);
  use(s, 'a_ball');
  const cards = rng.shuffle([...deckCards(s, 'az_ball')]).slice(0, 3).map((c) => c.id);
  const names = shiftNames(s, p);
  names.boss = rng.pick(['a lord of Texcoco', 'the captain of the Tlatelolco team', 'a famous player from Xochimilco']);
  s.shift = {
    kind: 'ollama', track: 'ollama', decks: ['az_ball'], cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + g.games * 3 + p.ext.fitness / 4)),
    camp: { id: `ball${s.year}`, name: 'The ball court', where: cityName(s.year), days: 1, kind: 'ollama', won: true, role: 'soldier', how: 'volunteer', valour: 0, plunder: 0, ransom: 0 },
  };
  return 'OLLAMA';
}
function finishBall(s: GameState, p: Person, sh: ActiveShift): string {
  const g = AS(s);
  const rng = R(s);
  const camp = sh.camp!;
  if (camp.valour >= 3 || (camp.valour >= 2 && rng.chance(0.5))) {
    g.games += 1; p.flags.azBall = g.games; g.standing = clamp(g.standing + 2); stat(p, 'happiness', 5);
    const prize = QU(rng.int(2, 8));
    pay(s, p, prize, 'Gifts', 'Won at the ball game');
    return `Your side won. The spectators who bet on you threw cloaks and jewels onto the court: ${money(s, prize)} for you.`;
  }
  stat(p, 'health', -2);
  return rng.pick(['Your side lost. Your hips are black and blue.', 'The other side won by a point. Next year.']);
}
SHIFT_HOOKS.ollama = finishBall;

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
export function azYear(s: GameState): string[] {
  const p = player(s);
  if (!p.alive) return [];
  const g = AS(s);
  if (s.shift) autoShift(s);
  if (!p.alive) return g.news;
  const accounts = yearMoney(s, p);
  snapshot(s, s.year % 10 === 0 ? 'decade' : 'year', `New year ${s.year + 1}`);
  s.prevUse = s.yearUse; s.yearUse = {};
  s.year += 1;
  s.journal.push({ year: s.year, age: ageOf(s, p), lines: [] });
  g.news = accounts ? [accounts] : [];
  if (g.famine) g.famine -= 1;
  if (R(s).chance(0.03)) { g.famine = 1; news(s, R(s).pick(['Frost came early and killed the maize in the fields.', 'The rains failed. Maize is dear in the market.']), 'bad'); }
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
  const g = AS(s);
  const rng = R(s);
  const h = head(s, p);
  // a child eats about half what a grown person does
  const hh = household(s, h).reduce((n, x) => n + (ageOf(s, x) < 14 ? 0.5 : 1), 0);
  const notes: string[] = [];
  let income = 0;
  const lean = hungry(s) ? 0.5 : 1;
  const war = g.history === 'historical' && (s.year === 1520 || s.year === 1521) ? 0.3 : 1;
  if (g.land > 0) {
    const crop = Math.round(QU(g.land * LAND_YIELD) * rng.float(0.75, 1.15) * lean * war);
    if (crop > 0) { pay(s, h, crop, 'Farm', 'Maize, beans and flowers from the chinampas, after tribute'); income += crop; }
  }
  if (g.trade && ageOf(s, p) >= 14) {
    const t = AZ_TRADE_BY_ID[g.trade.id]!;
    const earn = Math.round(QU(t.pay * (0.4 + g.trade.skill / 80) * (useCount(s, 'a_work') ? 1.25 : 1) * war * (t.id === 'farmer' ? lean : 1) * (spanish(s) && ['feather', 'goldsmith', 'lapidary'].includes(t.id) ? 0.6 : 1)));
    pay(s, h, earn, 'Work', `A year as a ${t.name.toLowerCase()}`); income += earn;
    g.trade.skill = Math.min(100, g.trade.skill + 1);
  }
  const r = careerRank(g);
  if (r && r.pay > 0) { const earn = QU(r.pay); pay(s, h, earn, 'Work', `As ${rankTitle(g, p, r)}`); income += earn; }
  else if (!g.trade && !g.career && ageOf(s, p) >= 16 && g.land < 4) { const earn = Math.round(QU(rng.int(30, 40)) * lean); pay(s, h, earn, 'Work', spanish(s) ? 'Labour on the Spaniards’ churches and houses' : 'Carrying loads as a porter'); income += earn; }
  const sp = person(s, h.spouseId);
  if (sp?.alive && ageOf(s, sp) >= 16 && ageOf(s, sp) <= 62 && g.cls !== 'noble') {
    // a husband earns at his family’s station; a wife weaves, sells in the market, or heals
    const [lo, hi] = man(sp) ? ({ farmer: [35, 45], fisher: [32, 42], artisan: [60, 80], merchant: [100, 200] } as Record<string, [number, number]>)[g.cls] ?? [35, 45] : [15, 25];
    const add = Math.round(QU(rng.int(lo, hi)) * lean); pay(s, h, add, 'Work', `${sp.first}’s work`); income += add;
  }
  const living = Math.round(QU(hh * 18 * (hungry(s) ? 1.5 : 1) * (spanish(s) ? 1.1 : 1) + (g.cls === 'noble' ? 60 : g.cls === 'merchant' ? 20 : 0)));
  pay(s, h, -living, 'Living', spanish(s) ? `Maize, cloth, the house, and tribute to the encomendero for ${s.year}` : `Maize, beans, cloth, firewood and the calpulli’s tribute for ${s.year}`);
  if (hungry(s)) notes.push('It was a hungry year.');
  if (h.cash < 0) {
    notes.push('We had to borrow, and owe service in return.');
    if (h.cash < -QU(200) && g.land > 0) { g.land -= 1; pay(s, h, QU(LAND_PRICE), 'Property', 'Land sold to pay debts'); notes.push('We sold a chinampa to pay our debts.'); }
  }
  for (const t of notes) log(s, t, 'neutral');
  return [`${s.year}: ${money(s, income)} came in; the household cost ${money(s, living)}.`, ...notes].join(' ');
}

function people(s: GameState, p: Person): void {
  const g = AS(s);
  const rng = R(s);
  const hunger = hungry(s) ? 1.6 : 1;
  const plague = g.history !== 'historical' ? 1 : s.year === 1520 ? 5 : s.year === 1545 || s.year === 1576 ? 4 : 1;
  for (const o of Object.values(s.people)) {
    if (!o.alive || o.id === p.id || o.country !== AZ_C) continue;
    const a = ageOf(s, o);
    const q = (a < 1 ? 0.13 : a < 5 ? 0.03 : a < 15 ? 0.006 : 0.009 * Math.exp(0.055 * (a - 20))) * hunger * plague;
    const fam = p.rels[o.id] && ['parent', 'child', 'spouse', 'sibling'].includes(p.rels[o.id]!.kind);
    if (rng.chance(Math.min(0.6, q)) && !(fam && cheatOn(s, 'protectFamily'))) {
      o.alive = false; o.deathYear = s.year;
      o.deathCause = plague > 1 ? (s.year === 1520 ? 'Smallpox' : 'Cocoliztli') : a < 5 ? 'A fever' : a > 60 ? 'Old age' : rng.pick(['A fever', 'A cough', 'Childbirth', 'A wound that festered', 'Dysentery']);
      if (o.deathCause === 'Childbirth' && o.gender !== 'female') o.deathCause = 'A fever';
      if (p.rels[o.id]) news(s, `${fullName(o)} died (${o.deathCause.toLowerCase()}).`, fam ? 'bad' : 'neutral');
      if (fam) stat(p, 'happiness', -12);
      if (fam && p.parents.includes(o.id) && o.cash > 0) { pay(s, p, o.cash, 'Inheritance', `From ${fullName(o)}`); o.cash = 0; }
    }
  }
  const sp = person(s, p.spouseId);
  const mother = p.gender === 'female' ? p : sp?.gender === 'female' ? sp : undefined;
  const father = mother === p ? sp : p;
  if (sp?.alive && mother && father && ageOf(s, mother) >= 15 && ageOf(s, mother) <= 42 && rng.chance(0.28)) {
    const kid = birth(s, { birthYear: s.year, parents: [father, mother], calpulli: g.calpulli });
    kid.sig = true; kid.trade = 'Child'; kid.flags.keep = 1;
    if (spanish(s) && g.baptised) kid.first = `${rng.pick(kid.gender === 'male' ? CHRISTIAN.male : CHRISTIAN.female)} ${kid.first}`;
    relate(s, p, kid, 'child', 'parent', 90, 90);
    relate(s, sp, kid, 'child', 'parent', 90, 90);
    news(s, spanish(s) && g.baptised ? `${kid.first} was born, and baptised at the chapel within the week.` : `${kid.first} was born. The midwife gave the warrior’s cry, and the reader of the day-signs chose a good day for the naming.`, 'big');
    if (mother === p && !survivesAll(s, p) && rng.chance(0.015)) { playerDies(s, 'Childbirth'); return; }
  }
  const age = ageOf(s, p);
  applyYearCheats(s, p);
  stat(p, 'health', ((86 - Math.max(0, age - 25) * 0.9) - p.stats.health) * 0.25);
  if (age > 30) stat(p, 'looks', -rng.float(0, 1.2));
  const q = (age < 1 ? 0.08 : age < 5 ? 0.02 : age < 15 ? 0.006 : 0.009 * Math.exp(0.055 * (age - 20))) * clamp(Math.exp((60 - p.stats.health) / 25), 0.4, 6) * hunger * Math.min(plague, 3);
  if (!survivesAll(s, p) && (p.stats.health <= 0 || rng.chance(Math.min(0.6, q)))) { playerDies(s, plague > 1 ? (s.year === 1520 ? 'Smallpox' : 'Cocoliztli') : age > 60 ? 'Old age' : rng.pick(['A fever', 'A wound that festered', 'Dysentery'])); return; }
  if (survivesAll(s, p) && p.stats.health <= 0) p.stats.health = 1;
}

function chronicle(s: GameState, p: Person): void {
  const g = AS(s);
  if (g.history !== 'historical') return;
  const rng = R(s);
  for (const c of AZ_CHRONICLE) {
    if (c.y !== s.year || g.seen.includes(c.id)) continue;
    g.seen.push(c.id);
    news(s, c.text, c.tone);
    switch (c.fx) {
      case 'flood': { const lost = Math.round(Math.max(0, purse(s, p)) * 0.1); if (lost) spend(s, p, lost, 'Lost in the flood'); if (g.land > 0) news(s, 'Your chinampas are under water. It will be a poor harvest.', 'bad'); g.famine = Math.max(g.famine ?? 0, g.land > 0 ? 1 : 0); break; }
      case 'newfire': if (ageOf(s, p) >= 4) { p.flags.azNewFire = 1; news(s, 'You broke every pot in the house and put on new clothes, and when the new fire came across the lake by runners with torches, you cried.', 'good'); } break;
      case 'fall': {
        const lost = Math.round(Math.max(0, purse(s, p)) * 0.7);
        if (lost) spend(s, p, lost, 'Lost when the city fell');
        const landLost = g.land - Math.floor(g.land / (g.cls === 'noble' ? 3 : 2)); g.land -= landLost;
        if (rng.chance(man(p) ? 0.12 : 0.08) && !survivesAll(s, p)) { playerDies(s, 'Killed in the fall of Tenochtitlan'); return; }
        if (g.career && g.career.track !== 'pochteca') { delete g.career; p.trade = occupation(s, p); }
        p.flags.azFall = 1;
        g.calpulli = BARRIO[g.calpulli] ?? g.calpulli; p.city = g.calpulli;
        stat(p, 'happiness', -25);
        news(s, `We walked out across the causeway with what we could carry, past the Spaniards searching everyone for gold. We lost ${money(s, lost)}${landLost ? ' and half our land' : ''}. When we came back, the city was rubble.`, 'bad');
        break;
      }
      case 'friars': break;
      case 'colegio': if (g.cls === 'noble' && man(p) && ageOf(s, p) < 20) news(s, 'You could go — the college takes the sons of lords.', 'good'); break;
      case 'press': break;
      case 'cocoliztli': break;
      case 'guadalupe': break;
      case 'omens': case 'strangers': case 'smallpox': default: break;
    }
  }
}

function rollAlt(s: GameState): void {
  const g = AS(s);
  const rng = R(s);
  g.altWar ??= {};
  if (rng.chance(0.3)) g.altWar[s.year] = rng.pick(['Tlaxcala', 'Huexotzinco', 'the Tarascans', 'the Mixtec kingdoms', 'the Huastecs']);
  for (const k of Object.keys(g.altWar)) if (Number(k) < s.year - 3) delete g.altWar[Number(k)];
}

/** Plain numbers for the screen. */
export function azView(s: GameState) {
  const g = AS(s);
  const p = player(s);
  const w = warFor(s);
  const r = careerRank(g);
  return {
    year: yearLabel(s.year), city: g.history === 'historical' ? cityName(s.year) : 'Tenochtitlan', ruler: g.history === 'historical' ? rulerOf(s.year) : 'the tlatoani', cls: AZ_CLASS_NAME[g.cls], calpulli: g.calpulli,
    land: g.land, standing: Math.round(g.standing), trade: g.trade ? { ...g.trade, name: AZ_TRADE_BY_ID[g.trade.id]!.name } : undefined,
    career: r ? rankTitle(g, p, r) : undefined, war: w ? { name: w.name, where: w.where } : undefined, famine: hungry(s), spanish: spanish(s),
    captives: g.captives, games: g.games, songs: Math.round(g.songs), campaigns: g.campaigns, baptised: !!g.baptised, news: g.news, purse: purse(s, p),
  };
}

export function azHeir(s: GameState, h: Person): void {
  const g = AS(s);
  delete g.career;
  if (g.trade && AZ_TRADE_BY_ID[g.trade.id]!.who === 'men' && !man(h)) delete g.trade;
  if (g.trade && AZ_TRADE_BY_ID[g.trade.id]!.who === 'women' && man(h)) delete g.trade;
  g.captives = 0; g.campaigns = 0; g.games = 0; g.songs = 0; g.colegio = 0;
  if (h.first.includes(' ')) g.baptised = true; else delete g.baptised;
  g.standing = Math.round(g.standing * 0.6);
  h.trade = occupation(s, h);
}
ERA_HOOKS.azHeir = azHeir;
