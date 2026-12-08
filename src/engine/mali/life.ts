// The Mali empire: a life from 1312, lived a year at a time, in Niani, Timbuktu,
// Djenné, Gao or Walata. Farm and fish along the Niger, work a craft — or the
// craft you were born to, if your family is nyamakala — trade gold, salt and
// kola, dig at Bure in the dry season, study at Sankore, serve the Mansa at war
// or at court (audiences played as situations), and live through the Hajj of
// 1324, Ibn Battuta’s visit, the troubles after Sulayman and the coming of the
// Tuareg and Songhai. Women in Mali traded and moved freely (Ibn Battuta was
// shocked), but did not serve as soldiers, officials or judges; the game says so
// where it matters. Deterministic: R(s) only.
import type { GameState, Person, Gender, ActiveShift } from '../types.js';
import type { MaliState } from './mtypes.js';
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
  MQ, MALI_START, MALI_C, MALI_CLASS_NAME, MALI_FAITH_NAME, mansaOf, MALI_CHRONICLE, maliWarIn, MALI_TRADES, MALI_TRADE_BY_ID,
  MALI_ARMY, MALI_COURT, MALI_LEARNING, FIELD_YIELD, FIELD_PRICE, SALT_BUY, type MaliClass, type MaliWar, type MaliFaith, type MaliCity, type MaliRank,
} from '../../content/mali.js';

export function MS(s: GameState): MaliState { if (!s.mali) throw new Error('Not a Mali game'); return s.mali; }
export const isMali = (s: GameState) => s.era === 'mali' && !!s.mali;
export const yearLabel = (y: number): string => `AD ${y}`;
const man = (p: Person) => p.gender === 'male';
const muslim = (s: GameState) => MS(s).faith === 'muslim';
const TRACKS: Record<'army' | 'court' | 'learning', MaliRank[]> = { army: MALI_ARMY, court: MALI_COURT, learning: MALI_LEARNING };
export function careerRank(g: MaliState): MaliRank | undefined { return g.career ? TRACKS[g.career.track][g.career.rank] : undefined; }

function birth(s: GameState, o: { birthYear: number; gender?: Gender; parents?: Person[]; city: string; first?: string; last?: string }): Person {
  const x = makePerson(s, { birthYear: o.birthYear, country: MALI_C, city: o.city, wealthClass: 1, ...(o.parents ? { parents: o.parents } : {}), ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  if (o.last) x.last = o.last;
  if (o.first) x.first = o.first;
  return x;
}
/** Clan names: nobles, nyamakala and others each have their own. */
const CLANS: Record<MaliClass, string[]> = {
  noble: ['Keita', 'Traoré', 'Konaté', 'Camara', 'Diarra'],
  nyamakala: ['Kouyaté', 'Diabaté', 'Kanté', 'Fané', 'Sissoko'],
  farmer: ['Coulibaly', 'Diallo', 'Sangaré', 'Doumbia', 'Kéita', 'Bagayoko'],
  trader: ['Touré', 'Cissé', 'Sylla', 'Dramé', 'Sakho'],
  scholar: ['Aqit', 'Baghayogho', 'Kati', 'Touré', 'Sidibé'],
};

// ------------------------------------------------------------ a new life
export interface MaliStart { seed?: number; first?: string; gender?: Gender; cls?: MaliClass; faith?: MaliFaith; city?: MaliCity; start?: 'born' | 'youth' | 'adult'; history?: 'historical' | 'alternate' }
const START: Record<MaliClass, { fields: number; cash: number; standing: number; study: number }> = {
  farmer: { fields: 3, cash: 2, standing: 15, study: 0 },
  nyamakala: { fields: 1, cash: 4, standing: 25, study: 0 },
  trader: { fields: 1, cash: 40, standing: 30, study: 2 },
  scholar: { fields: 1, cash: 15, standing: 40, study: 5 },
  noble: { fields: 20, cash: 150, standing: 60, study: 2 },
};
function startTrade(cls: MaliClass, male: boolean, rng: ReturnType<typeof R>): string | undefined {
  if (cls === 'farmer') return 'farmer';
  if (cls === 'trader') return 'trader';
  if (cls === 'nyamakala') return male ? rng.pick(['smith', 'jeli', 'leather']) : rng.pick(['potter', 'jeli']);
  return undefined;
}

export function newMaliGame(o: MaliStart = {}): GameState {
  const seed = (o.seed ?? Math.floor(Math.random() * 2 ** 31)) >>> 0;
  const s = emptyState(seed, MALI_START);
  s.era = 'mali';
  const rng = R(s);
  const cls = o.cls ?? 'farmer';
  const faith = o.faith ?? (cls === 'scholar' || cls === 'trader' ? 'muslim' : 'traditional');
  const city = o.city ?? (cls === 'scholar' ? 'Timbuktu' : cls === 'noble' ? 'Niani' : rng.pick(['Niani', 'Djenné', 'Timbuktu'] as MaliCity[]));
  const st = START[cls];
  const clan = rng.pick(CLANS[cls]);
  const myAge = o.start === 'born' ? 0 : o.start === 'adult' ? 20 : 16;
  const father = birth(s, { birthYear: MALI_START - myAge - rng.int(26, 40), gender: 'male', city, last: clan });
  const mother = birth(s, { birthYear: MALI_START - myAge - rng.int(18, 28), gender: 'female', city, last: rng.pick(CLANS[cls]) });
  relate(s, father, mother, 'spouse', 'spouse', rng.int(45, 80)); father.spouseId = mother.id; mother.spouseId = father.id;
  const me = birth(s, { birthYear: MALI_START - myAge, parents: [father, mother], city, last: clan, ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  s.playerId = me.id; me.wasPlayer = true; me.sig = true;
  relate(s, me, father, 'parent', 'child', 70, 80);
  relate(s, me, mother, 'parent', 'child', 80, 85);
  for (let i = 0; i < rng.int(2, 4); i++) {
    const sb = birth(s, { birthYear: Math.max(mother.birthYear + 15, MALI_START - rng.int(Math.max(0, myAge - 8), myAge + 8)), parents: [father, mother], city, last: clan });
    if (ageOf(s, sb) < 0) continue;
    relate(s, me, sb, 'sibling', 'sibling', rng.int(45, 80)); sb.sig = true; sb.flags.keep = 1;
  }
  for (const x of [father, mother]) { x.sig = true; x.flags.keep = 1; }
  const fTrade = startTrade(cls, true, rng);
  father.trade = cls === 'scholar' ? 'Teacher of the Qur’an' : cls === 'noble' ? 'Horseman of the Mansa' : MALI_TRADE_BY_ID[fTrade!]!.name;
  mother.trade = cls === 'nyamakala' ? 'Potter' : cls === 'farmer' ? 'Farmer' : 'Mistress of the household';
  const patron = birth(s, { birthYear: MALI_START - rng.int(40, 58), gender: 'male', city: 'Niani', last: rng.pick(CLANS.noble), first: rng.pick(['Sagmandia', 'Suleyman', 'Mari', 'Kankoro', 'Dugha']) });
  patron.trade = 'A great man at the Mansa’s court'; patron.sig = true; patron.flags.keep = 1; patron.cash = MQ(3000);
  relate(s, me, patron, 'boss', 'coworker', 40, 35);
  for (let i = 0; i < 5; i++) {
    const n = birth(s, { birthYear: MALI_START - myAge - rng.int(-4, 10), city });
    n.trade = ageOf(s, n) < 12 ? 'Child' : rng.pick(['Farmer', 'Fisher', 'Weaver', 'Trader', 'Boatman', 'Herder', 'Mud mason']);
    n.sig = true; n.flags.keep = 1;
    if (myAge >= 6) relate(s, me, n, 'friend', 'friend', rng.int(35, 65));
  }
  const myTrade = startTrade(cls, man(me), rng);
  s.mali = { cls, faith, history: o.history ?? 'historical', city, fields: st.fields, standing: st.standing, study: st.study, campaigns: 0, audiences: 0, seen: [], news: [],
    ...(myTrade && myAge >= 14 ? { trade: { id: myTrade, skill: 30, since: MALI_START } } : {}),
    ...(cls === 'noble' && myAge >= 18 && man(me) ? { career: { track: 'army' as const, rank: 1, since: MALI_START } } : {}),
    ...(cls === 'scholar' && myAge >= 16 && man(me) ? { career: { track: 'learning' as const, rank: 0, since: MALI_START } } : {}) };
  if (myAge >= 16) me.cash = MQ(st.cash); else father.cash = MQ(st.cash);
  me.trade = occupation(s, me);
  log(s, `I was ${myAge ? `born ${myAge} years ago` : 'born'} in ${city}, of the ${clan} clan. ${MALI_CLASS_NAME[cls]}.`, 'big');
  if (myAge > 0) log(s, `It is ${yearLabel(s.year)}, in the reign of ${mansaOf(s.year)}. I am ${fullName(me)}, ${myAge} years old.`, 'neutral');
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
function spend(s: GameState, p: Person, c: number, what: string): void { const h = head(s, p); if (h === p) pay(s, p, -c, 'Living', what); else h.cash -= c; }
function purse(s: GameState, p: Person): number { return head(s, p).cash; }
function news(s: GameState, t: string, tone: 'good' | 'bad' | 'neutral' | 'big' = 'neutral'): void { log(s, t, tone); MS(s).news.push(t); }
export function occupation(s: GameState, p: Person): string {
  const g = MS(s);
  const age = ageOf(s, p);
  if (age < 7) return 'Child';
  if (age < 14) return muslim(s) && man(p) ? 'At the Qur’an school' : man(p) ? 'Herding the goats' : 'Helping at home';
  if (g.away && g.away.until >= s.year) return `Away — ${g.away.where}`;
  const r = careerRank(g);
  if (r) return r.title.split(' — ')[0]!;
  if (g.trade) return MALI_TRADE_BY_ID[g.trade.id]!.name;
  if (g.fields >= 10) return man(p) ? 'Landholder' : 'Lady of the household';
  return 'Farmer';
}
export function warFor(s: GameState, y = s.year): MaliWar | undefined {
  const g = MS(s);
  if (g.history === 'historical') return maliWarIn(y);
  const c = g.altWar?.[y];
  return c ? { id: `alt${y}`, from: y, to: y, name: `War with ${c}`, where: c, card: 'alt', won: true } : undefined;
}
const gone = (s: GameState) => { const g = MS(s); return g.away && g.away.until >= s.year ? `You are away — ${g.away.where} — until ${yearLabel(g.away.until + 1)}.` : undefined; };
const dry = (s: GameState) => (MS(s).famine ?? 0) > 0;

// ------------------------------------------------------------ actions
export interface MaliAction { id: string; label: string; group: string; locked?: string; hint?: string }
export function maliActions(s: GameState, p: Person): MaliAction[] {
  const out: MaliAction[] = [];
  const add = (id: string, label: string, group: string, locked?: string, hint?: string) => out.push({ id, label, group, ...(locked ? { locked } : {}), ...(hint ? { hint } : {}) });
  if (!p.alive) return out;
  const g = MS(s);
  const age = ageOf(s, p);
  if (s.shift?.kind === 'kele' || s.shift?.kind === 'audience') { add('m_continue', s.shift.kind === 'kele' ? 'Back to the campaign' : 'Back to the audience', 'Now'); return out; }
  const once = (k: string, n = 1) => (useCount(s, k) >= n ? 'Done this year.' : undefined);
  const cash = purse(s, p);
  const away = gone(s);
  const W = 'Work';
  if (age < 7) add('m_play', 'Play by the river', W, once('m_play', 2));
  else if (age < 14) {
    if (muslim(s)) add('m_quran', 'Learn the Qur’an with the marabout, by the firelight', W, once('m_quran'));
    add('m_help', man(p) ? 'Help in the fields and herd the goats' : 'Help your mother at the market and with the cooking', W, once('m_help'));
    if (g.cls === 'nyamakala') add('m_learncraft', 'Learn your family’s craft', W, once('m_learncraft'), 'Smiths, griots and leatherworkers are born, not made.');
  } else {
    if (g.trade) {
      const t = MALI_TRADE_BY_ID[g.trade.id]!;
      add('m_work', `Work hard as a ${t.name.toLowerCase()} this year (skill ${Math.round(g.trade.skill)})`, W, away ?? once('m_work'), 'More gold and skill, at a cost to your health.');
      if (!t.caste) add('m_quit', 'Give up your trade', W);
    } else if (!g.career) {
      for (const t of MALI_TRADES) {
        const lock = t.caste && g.cls !== 'nyamakala' ? 'Only those born into nyamakala families do this work.' : g.cls === 'nyamakala' && !t.caste ? 'Your family’s craft is yours by birth.' : t.who === 'men' && !man(p) ? 'Men’s work.' : t.who === 'women' && man(p) ? 'Women’s work.' : t.min && p.stats.smarts < t.min ? `Needs smarts ${t.min}.` : g.cls === 'noble' && !['trader', 'herder'].includes(t.id) ? 'Beneath a noble clan — you live from your land and your followers.' : undefined;
        add(`m_trade:${t.id}`, `Take up a trade: ${t.name.toLowerCase()}`, 'Choose a trade', lock, t.desc);
      }
    }
    add('m_buyfield', `Clear and plant a new field (${money(s, MQ(FIELD_PRICE))})`, W, cash < MQ(FIELD_PRICE) ? `You need ${money(s, MQ(FIELD_PRICE))}.` : age < 18 ? 'From eighteen.' : undefined, `About ${FIELD_YIELD} mithqals a year in surplus.`);
    if (age >= 16) add('m_gold', 'Go to the gold diggings at Bure in the dry season', W, away ?? once('m_gold'), 'Pits and washing pans. Some years you find nothing; some years you find a nugget.');
    if (age >= 18) add('m_salt', `Send a camel-load of salt south from Walata (${money(s, MQ(SALT_BUY))})`, W, away ?? once('m_salt') ?? (cash < MQ(SALT_BUY) ? `You need ${money(s, MQ(SALT_BUY))}.` : undefined), 'Sold in the south for twice the price — if the caravan arrives.');
  }
  // --- learning and faith
  const F = 'Faith & learning';
  if (muslim(s)) {
    add('m_pray', g.city === 'Timbuktu' && s.year >= 1327 ? 'Pray the Friday prayer at Djinguereber' : 'Pray the Friday prayer at the mosque', F, once('m_pray'));
    if (age >= 14) add('m_study', 'Study with the scholars: law, grammar and the hadith', F, away ?? once('m_study'), 'Timbuktu’s scholars are the most famous in the land of the blacks.');
    if (age >= 18 && !g.hajj) add('m_hajj', s.year === 1324 && g.history === 'historical' ? 'Go to Mecca with Mansa Musa’s caravan' : `Make the Hajj to Mecca (${money(s, MQ(30))})`, F, away ?? (s.year === 1324 && g.history === 'historical' ? undefined : cash < MQ(30) ? 'You cannot afford the journey yet.' : undefined), s.year === 1324 && g.history === 'historical' ? 'The greatest caravan anyone has ever seen — and the Mansa pays.' : 'A year across the desert and back.');
  } else {
    add('m_shrine', 'Make a sacrifice at the ancestors’ shrine', F, once('m_shrine'));
    if (age >= 14) add('m_diviner', 'Consult the diviner', F, once('m_diviner'), 'Cowries thrown in the sand.');
    if (age >= 14 && man(p)) add('m_komo', 'Dance with the Komo society at the masked festival', F, once('m_komo'), 'The blacksmiths keep its secrets. Women and the uninitiated stay indoors.');
  }
  // --- careers
  const C = 'Serving the Mansa';
  if (age >= 16) {
    const r = careerRank(g);
    if (g.career && r) {
      const next = TRACKS[g.career.track][g.career.rank + 1];
      if (next && g.career.track !== 'army') add('m_promote', `Seek advancement: ${next.title.split(' — ')[0]}`, C, away ?? once('m_promote') ?? (g.standing < next.standing ? `You need standing ${next.standing}.` : next.smarts && p.stats.smarts < next.smarts ? `Needs smarts ${next.smarts}.` : undefined));
      add('m_leavecareer', 'Leave your post', C);
    } else if (!g.career) {
      add('m_army', 'Join the Mansa’s army as an archer', C, !man(p) ? 'Women did not serve in the army.' : age > 40 ? 'Too old to begin.' : undefined, 'Archers on foot, and horsemen for those who can afford a horse.');
      add('m_court', 'Seek service at the Mansa’s court in Niani', C, !man(p) ? 'Women did not hold office at court.' : g.standing < 15 ? 'You need standing 15 and someone to speak for you.' : undefined, 'Carry messages, attend audiences, perhaps one day govern a town.');
      add('m_learning', 'Become a student at the Sankore mosque', C, !muslim(s) ? 'For Muslims.' : !man(p) ? 'The mosque schools were for men; women learned at home.' : p.stats.smarts < 45 ? 'Needs smarts 45.' : undefined, 'Students came from all over the Sahel.');
    }
  }
  if (age >= 18 && (g.standing >= 20 || g.trade?.id === 'jeli')) add('m_audience', g.trade?.id === 'jeli' ? 'Sing at the Mansa’s audience' : 'Attend the Mansa’s audience at the palace', C, away ?? once('m_audience'), 'Sitting under the silk dome with the griots and the guards. One wrong move and you are in disgrace.');
  // --- war
  const Wr = 'War';
  const w = warFor(s);
  if (g.career?.track === 'army') {
    if (w) add('m_campaign', `March with the army: ${w.name}`, Wr, away ?? (useCount(s, 'm_campaign') ? 'You have been on campaign this year.' : undefined));
    else add('m_drill', 'Practise archery and riding', Wr, once('m_drill'));
  }
  // --- home
  const H = 'Home & family';
  add('m_river', 'Spend an evening by the Niger', H, once('m_river'));
  if (age >= 14) add('m_market', 'Go to the great market', H, once('m_market'), g.city === 'Djenné' ? 'The Monday market at Djenné draws people from three days away.' : 'Cloth, kola, salt, dried fish and gossip.');
  if (age >= 16) add('m_feast', `Hold a feast for your family and neighbours (${money(s, MQ(1))})`, H, once('m_feast') ?? (cash < MQ(1) ? `It costs ${money(s, MQ(1))}.` : undefined));
  if (age >= 16 && !p.spouseId) add('m_marry', 'Arrange a marriage', H, once('m_marry'), 'The families agree, the bridewealth is paid, and the griots sing.');
  return out;
}

export function maliAct(s: GameState, p: Person, id: string): string {
  const a = maliActions(s, p).find((x) => x.id === id);
  if (!a) return 'Not now.';
  if (a.locked) return a.locked;
  const g = MS(s);
  const rng = R(s);
  const [verb, arg] = id.split(':');
  switch (verb) {
    case 'm_continue': return 'CONTINUE';
    case 'm_play': use(s, 'm_play'); stat(p, 'happiness', 3); return rng.pick(['You swam where the women wash clothes and got chased off.', 'You raced the other children along the riverbank.', 'You watched the canoes come in loaded with salt.']);
    case 'm_quran': use(s, 'm_quran'); stat(p, 'smarts', 3); g.study += 1; return 'Verses written on a wooden board, learned by heart, then washed away for the next.';
    case 'm_help': use(s, 'm_help'); ext(p, 'fitness', 2); return 'A long day in the sun.';
    case 'm_learncraft': use(s, 'm_learncraft'); ext(p, 'discipline', 2); return 'You learned at your parent’s side, the way it has always been done.';
    case 'm_trade': { const t = MALI_TRADE_BY_ID[arg!]!; g.trade = { id: t.id, skill: 15, since: s.year }; p.trade = t.name; return `You have taken up the trade: ${t.name.toLowerCase()}. ${t.desc}`; }
    case 'm_work': use(s, 'm_work'); stat(p, 'health', -2); g.trade!.skill = Math.min(100, g.trade!.skill + 4); return 'From the first light to the last. People know your work now.';
    case 'm_quit': delete g.trade; p.trade = occupation(s, p); return 'You have given up your trade.';
    case 'm_buyfield': spend(s, p, MQ(FIELD_PRICE), 'Clearing a new field'); g.fields += 1; return 'Cleared, burned and planted with millet.';
    case 'm_gold': {
      use(s, 'm_gold'); ext(p, 'fitness', 1); stat(p, 'health', -2);
      const found = rng.chance(0.04) ? MQ(rng.int(5, 25)) : rng.chance(0.6) ? MQ(rng.int(1, 4)) : 0;
      if (found) pay(s, head(s, p), found, 'Work', 'Gold dust from Bure');
      if (found >= MQ(5)) p.flags.nugget = 1;
      return found >= MQ(5) ? `A nugget! You came home with ${money(s, found)} of gold. (By law, nuggets belong to the Mansa — the dust is yours. You kept quiet.)` : found ? `Three months of digging and washing: ${money(s, found)} of gold dust.` : 'Three months of digging and nothing to show for it.';
    }
    case 'm_salt': use(s, 'm_salt'); spend(s, p, MQ(SALT_BUY), 'A camel-load of salt at Walata'); g.salt = MQ(SALT_BUY); return 'Two slabs of salt from Taghaza, tied on a camel and on their way south.';
    case 'm_pray': use(s, 'm_pray'); stat(p, 'happiness', 2); ext(p, 'stress', -3); return 'The mosque was full; children were sent ahead at dawn to save places.';
    case 'm_study': use(s, 'm_study'); g.study += 1; stat(p, 'smarts', 2); g.standing = clamp(g.standing + 1); return 'You copied a commentary by lamplight and argued about it all morning.';
    case 'm_hajj': {
      g.hajj = true; p.flags.maliHajj = 1;
      const withMusa = s.year === 1324 && g.history === 'historical';
      if (!withMusa) spend(s, p, MQ(30), 'The Hajj');
      g.away = { until: s.year, where: withMusa ? 'on the Hajj with Mansa Musa' : 'on the Hajj' };
      g.standing = clamp(g.standing + (withMusa ? 12 : 6)); ext(p, 'karma', 5); stat(p, 'happiness', 6);
      if (withMusa) { p.flags.withMusa = 1; addFact(s, p.id, 'fame', 'went to Mecca with Mansa Musa', true, [], 7); }
      return withMusa ? 'You walked out of Niani with the Mansa’s caravan: five hundred servants each carrying a staff of gold, camels loaded with gold dust, and more people than you knew existed. Cairo, Mecca, and the long road home.' : 'A year on the road across the desert, by Walata and Cairo to Mecca.';
    }
    case 'm_shrine': use(s, 'm_shrine'); stat(p, 'happiness', 2); ext(p, 'stress', -2); return 'A chicken, millet beer poured on the ground, and the names of the ancestors spoken.';
    case 'm_diviner': use(s, 'm_diviner'); return rng.pick(['The cowries said: a good harvest, if you make a sacrifice.', 'The cowries said: beware of a man who smiles too much.', 'The cowries said: a journey, and a child.']);
    case 'm_komo': use(s, 'm_komo'); stat(p, 'happiness', 3); g.standing = clamp(g.standing + 1); return 'The Komo mask came out at night. What happened is not spoken of.';
    case 'm_army': g.career = { track: 'army', rank: 0, since: s.year }; delete g.trade; p.trade = MALI_ARMY[0]!.title; ext(p, 'fitness', 2); return 'A bow, a quiver of poisoned arrows, and your name given to the captain.';
    case 'm_court': g.career = { track: 'court', rank: 0, since: s.year }; delete g.trade; p.trade = MALI_COURT[0]!.title; return 'You have gone to Niani to serve at the court. The first thing you learn is to throw dust on your head when the Mansa speaks.';
    case 'm_learning': g.career = { track: 'learning', rank: 0, since: s.year }; delete g.trade; p.trade = MALI_LEARNING[0]!.title; g.study += 1; return 'You have joined the students around a teacher at the Sankore mosque.';
    case 'm_promote': return promote(s, p);
    case 'm_leavecareer': delete g.career; p.trade = occupation(s, p); return 'You have left.';
    case 'm_audience': return startAudience(s, p);
    case 'm_campaign': return startCampaign(s, p);
    case 'm_drill': use(s, 'm_drill'); ext(p, 'fitness', 3); p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 2); return 'Arrows into a target of straw, then riding until dark.';
    case 'm_river': use(s, 'm_river'); stat(p, 'happiness', 3); ext(p, 'stress', -2); return 'The sun going down over the water, and the fishermen singing.';
    case 'm_market': use(s, 'm_market'); stat(p, 'happiness', 2); return 'Salt, cloth, kola nuts and dried fish, and everyone you know.';
    case 'm_feast': use(s, 'm_feast'); spend(s, p, MQ(1), 'A feast'); stat(p, 'happiness', 4); g.standing = clamp(g.standing + 1); for (const r of Object.values(p.rels)) if (r.kind === 'friend') r.aff = Math.min(100, r.aff + 3); return 'Rice, a goat, shea-butter sauce, and a griot to sing your family’s praises.';
    case 'm_marry': return marry(s, p);
    default: return 'Not now.';
  }
}

function promote(s: GameState, p: Person): string {
  const g = MS(s);
  const rng = R(s);
  use(s, 'm_promote');
  const track = g.career!.track;
  const next = TRACKS[track][g.career!.rank + 1]!;
  const patron = Object.entries(p.rels).find(([id, r]) => r.kind === 'boss' && person(s, id)?.alive)?.[1];
  const chance = clamp(0.3 + (g.standing - next.standing) / 60 + (p.stats.smarts - (next.smarts ?? 40)) / 150 + g.study * 0.01 + (patron ? patron.aff / 400 : 0), 0.06, 0.8);
  if (!rng.chance(chance)) { g.standing = clamp(g.standing - 1); return 'Someone else was chosen.'; }
  g.career!.rank += 1; g.career!.since = s.year;
  g.standing = clamp(g.standing + 5);
  p.trade = occupation(s, p);
  if (next.id === 'farba') p.flags.farba = 1;
  if (next.id === 'qadi') p.flags.maliQadi = 1;
  log(s, `I became ${next.title.split(' — ')[0]}.`, 'big');
  return `You are ${next.title.split(' — ')[0]} now.`;
}

function marry(s: GameState, p: Person): string {
  const g = MS(s);
  const rng = R(s);
  use(s, 'm_marry');
  const sp = birth(s, { birthYear: s.year - (man(p) ? rng.int(15, 22) : rng.int(22, 32)), gender: man(p) ? 'female' : 'male', city: g.city, last: rng.pick(CLANS[g.cls]) });
  sp.sig = true; sp.flags.keep = 1;
  sp.trade = man(p) ? (g.cls === 'nyamakala' ? 'Potter' : 'Farmer') : MALI_TRADE_BY_ID[startTrade(g.cls, true, rng) ?? 'farmer']!.name;
  relate(s, p, sp, 'spouse', 'spouse', rng.int(45, 75), rng.int(45, 75)); p.spouseId = sp.id; sp.spouseId = p.id;
  const bride = MQ(g.cls === 'noble' ? rng.int(20, 80) : g.cls === 'trader' ? rng.int(5, 20) : rng.int(1, 4));
  if (man(p)) spend(s, p, Math.min(bride, Math.max(0, purse(s, p))), 'Bridewealth');
  stat(p, 'happiness', 6);
  return man(p) ? `You married ${fullName(sp)}. Your family paid ${money(s, bride)} in bridewealth — cloth, kola nuts and gold — and the griots sang all night.` : `You married ${fullName(sp)}, and moved to his family’s compound. The griots sang all night.`;
}

// ------------------------------------------------------------ war (played as situations)
function startCampaign(s: GameState, p: Person): string {
  const g = MS(s);
  const rng = R(s);
  const w = warFor(s)!;
  use(s, 'm_campaign');
  const pick = (deck: string, taken: string[]) => { const pool = deckCards(s, deck).filter((c) => !taken.includes(c.id)); return pool.length ? rng.pick(pool).id : undefined; };
  const decks = ['ml_march', 'ml_battle', 'ml_named', 'ml_after'];
  const cards: string[] = [];
  for (const d of decks) { const id = d === 'ml_named' ? `ml_named.${w.card}` : pick(d, cards); if (id) cards.push(id); }
  const names = shiftNames(s, p);
  names.boss = w.from < 1340 ? rng.pick(['Sagmandia', 'the Mansa’s farari']) : rng.pick(['Mari Djata the minister', 'the farari of the east', 'the Mansa’s brother']);
  s.shift = {
    kind: 'kele', track: careerRank(g)?.id ?? 'archer', decks, cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + g.campaigns * 4 + (p.skills.arms ?? 0) / 2 + (g.career?.rank ?? 0) * 6)),
    camp: { id: `${w.id}${s.year}`, name: w.name, where: w.where, days: 0, kind: 'soldier', won: w.won, role: 'soldier', how: 'levy', valour: 0, plunder: 0, ransom: 0 },
  };
  return 'KELE';
}
function finishCampaign(s: GameState, p: Person, sh: ActiveShift): string {
  const camp = sh.camp!;
  const g = MS(s);
  const rng = R(s);
  const deadly = warFor(s)?.deadly ?? 1;
  if (camp.fell || p.stats.health <= 0 || (!camp.won && rng.chance(0.05 * deadly) && !survivesAll(s, p))) {
    if (survivesAll(s, p)) p.stats.health = Math.max(15, p.stats.health);
    else { playerDies(s, `Killed in battle at ${camp.where}`); return 'You fell. The griots will sing your name.'; }
  }
  g.campaigns += 1;
  p.flags.mlCampaigns = (p.flags.mlCampaigns ?? 0) + 1;
  if (camp.where === 'Gao') p.flags.gao = 1;
  const loot = camp.won ? MQ(camp.plunder * rng.int(1, 4)) : 0;
  if (loot) pay(s, p, loot, 'War', `Your share of the spoils at ${camp.where}`);
  p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 3);
  g.standing = clamp(g.standing + Math.min(6, camp.valour * 2));
  const lines = loot ? [`You took ${money(s, loot)} in spoils.`] : [];
  const next = MALI_ARMY[(g.career?.rank ?? 0) + 1];
  if (g.career?.track === 'army' && next && g.standing >= next.standing && rng.chance(0.25 + camp.valour * 0.1)) {
    g.career.rank += 1; g.career.since = s.year; p.trade = occupation(s, p);
    lines.push(`You have been made ${next.title.split(' — ')[0]}.`);
    if (next.id === 'farari') { p.flags.farari = 1; ext(p, 'fame', 8); }
  }
  log(s, `I came back from ${camp.where}${camp.won ? ', victorious' : ''}.`, camp.won ? 'good' : 'neutral');
  return [camp.won ? 'Back from the war, victorious.' : 'Back from the war — not everyone is.', ...lines].join(' ');
}
SHIFT_HOOKS.kele = finishCampaign;

// ------------------------------------------------------------ the Mansa’s audience (played as situations)
function startAudience(s: GameState, p: Person): string {
  const g = MS(s);
  const rng = R(s);
  use(s, 'm_audience');
  const cards = rng.shuffle([...deckCards(s, 'ml_court')]).slice(0, 3).map((c) => c.id);
  const names = shiftNames(s, p);
  names.boss = mansaOf(s.year);
  names.opp = rng.pick(['Dugha the griot', 'the farba of Walata', 'a rival from the Traoré clan', 'an envoy from Cairo']);
  s.shift = {
    kind: 'audience', track: g.trade?.id === 'jeli' ? 'jeli' : 'courtier', decks: ['ml_court'], cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + g.standing / 3 + p.stats.smarts / 5 + (g.trade?.id === 'jeli' ? g.trade.skill / 4 : 0))),
    camp: { id: `audience${s.year}`, name: `The audience of ${names.boss}`, where: 'Niani', days: 1, kind: 'audience', won: true, role: 'soldier', how: 'volunteer', valour: 0, plunder: 0, ransom: 0 },
  };
  return 'AUDIENCE';
}
function finishAudience(s: GameState, p: Person, sh: ActiveShift): string {
  const g = MS(s);
  const rng = R(s);
  const strength = (g.standing - 30) / 150 + (p.stats.smarts - 50) / 200 + sh.ok * 0.14 + (g.trade?.id === 'jeli' ? 0.1 : 0);
  if (rng.chance(clamp(strength, 0.05, 0.75))) {
    g.audiences += 1; p.flags.audience = (p.flags.audience ?? 0) + 1;
    const gift = MQ(rng.int(5, 40));
    pay(s, p, gift, 'Gifts', `A gift from ${sh.names.boss}`);
    ext(p, 'fame', 4); g.standing = clamp(g.standing + 5); stat(p, 'happiness', 6);
    log(s, `${sh.names.boss} honoured me at the audience.`, 'big');
    return `The Mansa’s spokesman repeated your words to him, and he was pleased. You were given ${money(s, gift)} of gold${rng.chance(0.3) ? ' and a horse' : ''} and the right to wear wide trousers.`;
  }
  return rng.pick(['You sat in the dust all afternoon and were not called.', 'The Mansa looked at you once and looked away.', `${sh.names.opp} spoke first and took the Mansa’s attention.`]);
}
SHIFT_HOOKS.audience = finishAudience;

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
export function maliYear(s: GameState): string[] {
  const p = player(s);
  if (!p.alive) return [];
  const g = MS(s);
  if (s.shift) autoShift(s);
  if (!p.alive) return g.news;
  const accounts = yearMoney(s, p);
  snapshot(s, s.year % 10 === 0 ? 'decade' : 'year', `New year ${yearLabel(s.year + 1)}`);
  s.prevUse = s.yearUse; s.yearUse = {};
  s.year += 1;
  s.journal.push({ year: s.year, age: ageOf(s, p), lines: [] });
  g.news = accounts ? [accounts] : [];
  if (g.famine) g.famine -= 1;
  if (R(s).chance(0.04)) { g.famine = 1; news(s, 'The rains came late and stopped early. The harvest will be thin.', 'bad'); }
  if (g.history === 'alternate') rollAlt(s);
  people(s, p);
  if (!p.alive) return g.news;
  chronicle(s, p);
  if (!p.alive) return g.news;
  if (g.away && g.away.until < s.year) { news(s, `I am home in ${g.city}.`, 'good'); delete g.away; p.trade = occupation(s, p); }
  if (ageOf(s, p) === 7 || ageOf(s, p) === 14) p.trade = occupation(s, p);
  if (ageOf(s, p) === 14 && g.cls === 'nyamakala' && !g.trade) { const t = startTrade('nyamakala', man(p), R(s))!; g.trade = { id: t, skill: 25, since: s.year }; p.trade = occupation(s, p); news(s, `I work at my family’s craft now: ${MALI_TRADE_BY_ID[t]!.name.toLowerCase()}.`, 'neutral'); }
  rollEraEvents(s);
  checkAchievements(s);
  return g.news;
}

function yearMoney(s: GameState, p: Person): string {
  const g = MS(s);
  const rng = R(s);
  const h = head(s, p);
  const hh = household(s, h).length;
  const notes: string[] = [];
  let income = 0;
  const lean = dry(s) ? 0.5 : 1;
  const hist = g.history === 'historical';
  const raided = hist && ((g.city === 'Timbuktu' && (s.year === 1337 || s.year === 1433 || s.year === 1468)) || (g.city === 'Gao' && s.year === 1468));
  if (g.fields > 0) {
    const crop = Math.round(MQ(g.fields * FIELD_YIELD) * rng.float(0.7, 1.2) * lean * (raided ? 0.5 : 1));
    if (crop > 0) { pay(s, h, crop, 'Farm', 'Millet, rice and sorghum to spare'); income += crop; }
  }
  if (g.trade && ageOf(s, p) >= 14 && !(g.away && g.away.until >= s.year)) {
    const t = MALI_TRADE_BY_ID[g.trade.id]!;
    const mult = (t.id === 'mason' && hist && s.year >= 1325 && s.year <= 1330 ? 1.5 : 1) * (t.id === 'copyist' && g.city === 'Timbuktu' ? 1.4 : 1) * (['farmer', 'fisher', 'herder'].includes(t.id) ? lean : 1) * (raided ? 0.6 : 1);
    const earn = Math.round(MQ(t.pay * (0.4 + g.trade.skill / 80) * (useCount(s, 'm_work') ? 1.25 : 1) * mult));
    pay(s, h, earn, 'Work', `A year as a ${t.name.toLowerCase()}`); income += earn;
    g.trade.skill = Math.min(100, g.trade.skill + 1);
  }
  const r = careerRank(g);
  if (r && r.pay > 0 && !(g.away && g.away.until >= s.year)) { const earn = MQ(r.pay); pay(s, h, earn, 'Work', `As ${r.title.split(' — ')[0]}`); income += earn; }
  else if (!g.trade && ageOf(s, p) >= 16 && g.fields < 5 && !(g.away && g.away.until >= s.year)) {
    const earn = Math.round(MQ(g.cls === 'scholar' ? rng.int(5, 8) : rng.int(3, 5)) * lean);
    pay(s, h, earn, 'Work', g.cls === 'scholar' ? 'Teaching children their letters, and copying' : 'Work in the fields and the market'); income += earn;
  }
  // a working spouse: in Mali, wives farmed, spun, dyed, potted and traded in their own right
  const sp = person(s, h.spouseId);
  if (sp?.alive && ageOf(s, sp) >= 16 && ageOf(s, sp) <= 62) { const add = Math.round(MQ(rng.int(2, 4)) * lean); pay(s, h, add, 'Work', `${sp.first}’s work`); income += add; }
  if (g.salt) {
    if (rng.chance(0.85)) { const back = MQ(rng.int(18, 30)); pay(s, h, back, 'Trade', 'A camel-load of salt sold in the south'); notes.push(`Your salt reached the south and sold for ${money(s, back)} in gold.`); }
    else notes.push('The salt caravan was lost in a sandstorm north of Walata.');
    delete g.salt;
  }
  const living = Math.round(MQ(hh * 2.6 * (dry(s) ? 1.5 : 1) + (g.cls === 'noble' ? 18 : g.cls === 'trader' ? 6 : g.cls === 'scholar' ? 2 : 0)));
  pay(s, h, -living, 'Living', `Food, cloth and the compound for ${yearLabel(s.year)}`);
  if (dry(s)) notes.push('It was a hungry year.');
  if (h.cash < 0) {
    notes.push('We had to borrow grain to get through.');
    if (h.cash < -MQ(10) && g.fields > 0) { g.fields -= 1; pay(s, h, MQ(FIELD_PRICE), 'Property', 'A field given up to pay debts'); notes.push('We gave up a field to pay our debts.'); }
  }
  for (const t of notes) log(s, t, 'neutral');
  return [`${yearLabel(s.year)}: ${money(s, income)} came in; the household cost ${money(s, living)}.`, ...notes].join(' ');
}

function people(s: GameState, p: Person): void {
  const g = MS(s);
  const rng = R(s);
  const hungry = dry(s) ? 1.6 : 1;
  for (const o of Object.values(s.people)) {
    if (!o.alive || o.id === p.id || o.country !== MALI_C) continue;
    const a = ageOf(s, o);
    const q = (a < 1 ? 0.17 : a < 5 ? 0.04 : a < 15 ? 0.008 : 0.01 * Math.exp(0.055 * (a - 20))) * hungry;
    const fam = p.rels[o.id] && ['parent', 'child', 'spouse', 'sibling'].includes(p.rels[o.id]!.kind);
    if (rng.chance(Math.min(0.6, q)) && !(fam && cheatOn(s, 'protectFamily'))) {
      o.alive = false; o.deathYear = s.year;
      o.deathCause = a < 5 ? 'A childhood fever' : a > 60 ? 'Old age' : rng.pick(['A fever in the rains', 'Drowned in the Niger', 'A snakebite', 'Childbirth', 'A hungry season']);
      if (o.deathCause === 'Childbirth' && o.gender !== 'female') o.deathCause = 'A fever in the rains';
      if (p.rels[o.id]) news(s, `${fullName(o)} died (${o.deathCause.toLowerCase()}).`, fam ? 'bad' : 'neutral');
      if (fam) stat(p, 'happiness', -12);
      if (fam && p.parents.includes(o.id) && o.cash > 0) { pay(s, p, o.cash, 'Inheritance', `From ${fullName(o)}`); o.cash = 0; }
    }
  }
  const sp = person(s, p.spouseId);
  const mother = p.gender === 'female' ? p : sp?.gender === 'female' ? sp : undefined;
  const father = mother === p ? sp : p;
  if (sp?.alive && mother && father && ageOf(s, mother) >= 16 && ageOf(s, mother) <= 42 && rng.chance(0.32)) {
    const kid = birth(s, { birthYear: s.year, parents: [father, mother], city: g.city, last: father.last });
    kid.sig = true; kid.trade = 'Child'; kid.flags.keep = 1;
    relate(s, p, kid, 'child', 'parent', 90, 90);
    relate(s, sp, kid, 'child', 'parent', 90, 90);
    news(s, `${kid.first} was born. On the seventh day the baby was named${muslim(s) ? ', and a ram was sacrificed' : ' before the ancestors'}.`, 'big');
    if (mother === p && !survivesAll(s, p) && rng.chance(0.015)) { playerDies(s, 'Childbirth'); return; }
  }
  const age = ageOf(s, p);
  applyYearCheats(s, p);
  stat(p, 'health', ((86 - Math.max(0, age - 25) * 0.9) - p.stats.health) * 0.25);
  if (age > 30) stat(p, 'looks', -rng.float(0, 1.2));
  const q = (age < 1 ? 0.09 : age < 5 ? 0.025 : age < 15 ? 0.006 : 0.01 * Math.exp(0.055 * (age - 20))) * clamp(Math.exp((60 - p.stats.health) / 25), 0.4, 6) * hungry;
  if (!survivesAll(s, p) && (p.stats.health <= 0 || rng.chance(Math.min(0.6, q)))) { playerDies(s, age > 60 ? 'Old age' : rng.pick(['A fever in the rains', 'A snakebite', 'An infected wound', 'A hungry season'])); return; }
  if (survivesAll(s, p) && p.stats.health <= 0) p.stats.health = 1;
}

function chronicle(s: GameState, p: Person): void {
  const g = MS(s);
  if (g.history !== 'historical') return;
  const rng = R(s);
  for (const c of MALI_CHRONICLE) {
    if (c.y !== s.year || g.seen.includes(c.id)) continue;
    g.seen.push(c.id);
    news(s, c.text, c.tone);
    switch (c.fx) {
      case 'hajj': if (!g.hajj && muslim(s) && ageOf(s, p) >= 18) news(s, 'There is still time to join the Mansa’s caravan this year.', 'neutral'); break;
      case 'gao': if (g.city === 'Gao') news(s, 'The Mansa’s men hold Gao now. We pay our tribute to Niani.', 'neutral'); break;
      case 'building': if (g.trade?.id === 'mason') news(s, 'Every mud mason in the land is wanted in Timbuktu.', 'good'); break;
      case 'raid': case 'tuareg': case 'songhai':
        if (g.city === 'Timbuktu' || (c.fx === 'songhai' && g.city === 'Gao')) {
          const lost = Math.round(Math.max(0, purse(s, p)) * 0.25);
          if (lost) spend(s, p, lost, 'Lost when the city was taken');
          if (man(p) && ageOf(s, p) >= 16 && rng.chance(0.06) && !survivesAll(s, p)) { playerDies(s, `Killed when ${c.fx === 'songhai' ? 'Sunni Ali' : c.fx === 'tuareg' ? 'the Tuareg' : 'the Mossi'} took the city`); return; }
          stat(p, 'happiness', -10);
          news(s, `We lost ${money(s, lost)} and nearly everything else.`, 'bad');
        }
        break;
      case 'traveller': if (g.city === 'Niani') { p.flags.battuta = 1; news(s, 'I saw the traveller from Tangier at the audience — he made a face at the food.', 'neutral'); } break;
      case 'civilwar': if (g.career?.track === 'court' && g.career.rank >= 2 && rng.chance(0.3)) { g.career.rank -= 1; p.trade = occupation(s, p); news(s, 'I backed the wrong side in the quarrel at court. I have lost my post.', 'bad'); } break;
      case 'famine': g.famine = 2; break;
      default: break;
    }
  }
}

function rollAlt(s: GameState): void {
  const g = MS(s);
  const rng = R(s);
  g.altWar ??= {};
  if (rng.chance(0.25)) g.altWar[s.year] = rng.pick(['the Mossi', 'the Tuareg', 'rebels in Gao', 'the Fula', 'Songhai']);
  for (const k of Object.keys(g.altWar)) if (Number(k) < s.year - 3) delete g.altWar[Number(k)];
}

/** Plain numbers for the screen. */
export function maliView(s: GameState) {
  const g = MS(s);
  const p = player(s);
  const w = warFor(s);
  const r = careerRank(g);
  return {
    year: yearLabel(s.year), mansa: mansaOf(s.year), cls: MALI_CLASS_NAME[g.cls], faith: MALI_FAITH_NAME[g.faith], city: g.city,
    fields: g.fields, standing: Math.round(g.standing), trade: g.trade ? { ...g.trade, name: MALI_TRADE_BY_ID[g.trade.id]!.name } : undefined,
    career: r ? r.title.split(' — ')[0] : undefined, war: w ? { name: w.name, where: w.where } : undefined, famine: dry(s), away: g.away && g.away.until >= s.year ? g.away : undefined,
    salt: !!g.salt, campaigns: g.campaigns, audiences: g.audiences, news: g.news, purse: purse(s, p),
  };
}

export function maliHeir(s: GameState, h: Person): void {
  const g = MS(s);
  delete g.away; delete g.salt; delete g.career; g.hajj = false;
  if (g.trade && !MALI_TRADE_BY_ID[g.trade.id]!.caste) delete g.trade;
  if (g.trade && MALI_TRADE_BY_ID[g.trade.id]!.who === 'men' && !man(h)) g.trade = { id: 'potter', skill: 20, since: s.year };
  if (g.trade && MALI_TRADE_BY_ID[g.trade.id]!.who === 'women' && man(h)) g.trade = { id: 'smith', skill: 20, since: s.year };
  g.campaigns = 0; g.audiences = 0; g.study = Math.min(g.study, 2);
  g.standing = Math.round(g.standing * 0.6);
  h.trade = occupation(s, h);
}
ERA_HOOKS.maliHeir = maliHeir;
