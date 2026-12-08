// The Abbasid caliphate: a life in Baghdad from AD 786, lived a year at a time.
// Earn a living in the souk, from farms on the Sawad or from trade to India and
// China; study in the mosque circles, translate Greek books at the House of
// Wisdom, recite at the majlis of the great; rise in the diwans, the army or the
// law — and answer the Mihna if it comes to you. History arrives in its year.
// Muslims, Christians and Jews lived side by side under the caliphate’s rules:
// non-Muslims paid the jizya and could not serve in the army or as judges, but
// were physicians, secretaries, bankers and translators. Women could own and
// inherit property, trade and teach hadith, but not hold office. The game says
// so where it matters. Deterministic: R(s) only.
import type { GameState, Person, Gender, ActiveShift } from '../types.js';
import type { AbbState } from './atypes.js';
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
import { deckCards, substancesOn } from '../content.js';
import {
  DIRH, ABB_START, ABB_C, ABB_CLASS_NAME, FAITH_NAME, caliphOf, courtIn, mihnaYear, ABB_CHRONICLE, abbWarIn, ABB_TRADES, ABB_TRADE_BY_ID,
  DIWAN, ARMY, LAW, FARM_YIELD, FARM_PRICE, QUARTERS, JIZYA, type AbbClass, type AbbWar, type Faith, type AbbRank,
} from '../../content/abbasid.js';

export function AS(s: GameState): AbbState { if (!s.abb) throw new Error('Not a Baghdad game'); return s.abb; }
export const isAbbasid = (s: GameState) => s.era === 'abbasid' && !!s.abb;
export const yearLabel = (y: number): string => `AD ${y}`;
const man = (p: Person) => p.gender === 'male';
const muslim = (s: GameState) => AS(s).faith === 'muslim';
const TRACKS: Record<'diwan' | 'army' | 'law', AbbRank[]> = { diwan: DIWAN, army: ARMY, law: LAW };
export function careerRank(g: AbbState): AbbRank | undefined { return g.career ? TRACKS[g.career.track][g.career.rank] : undefined; }
/** 850–861: non-Muslims dismissed from the diwans (al-Mutawakkil’s decree). */
const dhimmiBan = (s: GameState) => AS(s).history === 'historical' && s.year >= 850 && s.year <= 861;

function birth(s: GameState, o: { birthYear: number; gender?: Gender; parents?: Person[]; quarter: string; first?: string; last?: string }): Person {
  const x = makePerson(s, { birthYear: o.birthYear, country: ABB_C, city: o.quarter, wealthClass: 1, ...(o.parents ? { parents: o.parents } : {}), ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  if (o.last) x.last = o.last;
  if (o.first) x.first = o.first;
  return x;
}

// ------------------------------------------------------------ a new life
export interface AbbStart { seed?: number; first?: string; gender?: Gender; cls?: AbbClass; faith?: Faith; start?: 'born' | 'youth' | 'adult'; history?: 'historical' | 'alternate' }
const START: Record<AbbClass, { farms: number; cash: number; standing: number; trade?: string; study: number }> = {
  poor: { farms: 0, cash: 30, standing: 10, study: 0 },
  artisan: { farms: 0, cash: 200, standing: 20, trade: 'baker', study: 1 },
  merchant: { farms: 1, cash: 3000, standing: 30, trade: 'merchant', study: 2 },
  katib: { farms: 2, cash: 1500, standing: 40, study: 4 },
  notable: { farms: 20, cash: 30000, standing: 60, study: 4 },
};

export function newAbbGame(o: AbbStart = {}): GameState {
  const seed = (o.seed ?? Math.floor(Math.random() * 2 ** 31)) >>> 0;
  const s = emptyState(seed, ABB_START);
  s.era = 'abbasid';
  const rng = R(s);
  const cls = o.cls ?? 'artisan';
  const faith = o.faith ?? 'muslim';
  const st = START[cls];
  const quarter = faith === 'christian' ? 'the Christian quarter of Dar al-Rum' : rng.pick(QUARTERS.filter((q) => !q.includes('Christian')));
  const myAge = o.start === 'born' ? 0 : o.start === 'adult' ? 20 : 16;
  const father = birth(s, { birthYear: ABB_START - myAge - rng.int(26, 38), gender: 'male', quarter });
  const sur = father.last;
  const mother = birth(s, { birthYear: ABB_START - myAge - rng.int(18, 28), gender: 'female', quarter, last: sur });
  relate(s, father, mother, 'spouse', 'spouse', rng.int(45, 80)); father.spouseId = mother.id; mother.spouseId = father.id;
  const me = birth(s, { birthYear: ABB_START - myAge, parents: [father, mother], quarter, last: sur, ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  s.playerId = me.id; me.wasPlayer = true; me.sig = true;
  relate(s, me, father, 'parent', 'child', 70, 80);
  relate(s, me, mother, 'parent', 'child', 80, 85);
  for (let i = 0; i < rng.int(1, 3); i++) {
    const sb = birth(s, { birthYear: Math.max(mother.birthYear + 15, ABB_START - rng.int(Math.max(0, myAge - 8), myAge + 8)), parents: [father, mother], quarter, last: sur });
    if (ageOf(s, sb) < 0) continue;
    relate(s, me, sb, 'sibling', 'sibling', rng.int(45, 80)); sb.sig = true; sb.flags.keep = 1;
  }
  for (const x of [father, mother]) { x.sig = true; x.flags.keep = 1; }
  father.trade = cls === 'poor' ? rng.pick(['Porter on the river', 'Water-carrier', 'Labourer']) : cls === 'artisan' ? 'Baker' : cls === 'merchant' ? 'Merchant' : cls === 'katib' ? 'Secretary in the diwan' : 'Landowner';
  mother.trade = cls === 'artisan' ? 'Weaver' : 'Mistress of the household';
  const patron = birth(s, { birthYear: ABB_START - rng.int(40, 58), gender: 'male', quarter: rng.pick(QUARTERS), first: rng.pick(['Yahya', 'Ja’far', 'al-Fadl', 'Ishaq', 'Ibrahim', 'Tahir', 'Abdallah']) });
  patron.trade = 'A man with friends at court'; patron.sig = true; patron.flags.keep = 1; patron.cash = DIRH(400000);
  relate(s, me, patron, 'boss', 'coworker', 40, 35);
  for (let i = 0; i < 5; i++) {
    const n = birth(s, { birthYear: ABB_START - myAge - rng.int(-4, 10), quarter });
    n.trade = ageOf(s, n) < 12 ? 'Child' : rng.pick(['Baker', 'Weaver', 'Porter', 'Bookseller', 'Perfumer', 'Boatman', 'Shopkeeper in al-Karkh', 'Soldier']);
    n.sig = true; n.flags.keep = 1;
    if (myAge >= 6) relate(s, me, n, 'friend', 'friend', rng.int(35, 65));
  }
  const tradeId = st.trade === 'baker' && !man(me) ? 'weaver' : st.trade === 'merchant' && !man(me) ? 'perfumer' : st.trade;
  s.abb = { cls, faith, history: o.history ?? 'historical', quarter, farms: st.farms, standing: st.standing, poetry: 0, majlis: 0, study: st.study, translations: 0, campaigns: 0, seen: [], news: [],
    ...(tradeId && myAge >= 16 ? { trade: { id: tradeId, skill: 30, since: ABB_START } } : {}),
    ...(cls === 'katib' && myAge >= 18 && man(me) ? { career: { track: 'diwan' as const, rank: 0, since: ABB_START } } : {}) };
  if (myAge >= 16) me.cash = DIRH(st.cash); else father.cash = DIRH(st.cash);
  me.trade = occupation(s, me);
  log(s, `I was ${myAge ? `born ${myAge} years ago` : 'born'} in Baghdad, in ${quarter}, to a ${FAITH_NAME[faith].split(' (')[0]!.toLowerCase()} family. ${ABB_CLASS_NAME[cls]}.`, 'big');
  if (myAge > 0) log(s, `It is ${yearLabel(s.year)}, in the caliphate of ${caliphOf(s.year)}. I am ${fullName(me)}, ${myAge} years old.`, 'neutral');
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
function spend(s: GameState, p: Person, d: number, what: string): void { const h = head(s, p); if (h === p) pay(s, p, -d, 'Living', what); else h.cash -= d; }
function purse(s: GameState, p: Person): number { return head(s, p).cash; }
function news(s: GameState, t: string, tone: 'good' | 'bad' | 'neutral' | 'big' = 'neutral'): void { log(s, t, tone); AS(s).news.push(t); }
export function occupation(s: GameState, p: Person): string {
  const g = AS(s);
  const age = ageOf(s, p);
  if (age < 7) return 'Child';
  if (age < 14) return man(p) ? 'At the Qur’an school' : 'At home';
  if (g.prison && g.prison.until >= s.year) return 'In prison';
  const r = careerRank(g);
  if (r) return r.title.split(' — ')[0]!;
  if (g.trade) return ABB_TRADE_BY_ID[g.trade.id]!.name;
  if (g.farms >= 10) return man(p) ? 'Landowner' : 'Lady of the household';
  return man(p) ? 'Labourer' : 'At home';
}
export function warFor(s: GameState, y = s.year): AbbWar | undefined {
  const g = AS(s);
  if (g.history === 'historical') return abbWarIn(y);
  const c = g.altWar?.[y];
  return c ? { id: `alt${y}`, from: y, to: y, name: `War with ${c}`, where: c, card: 'alt', won: true } : undefined;
}
const jailed = (s: GameState) => { const g = AS(s); return g.prison && g.prison.until >= s.year ? `You are in prison until ${yearLabel(g.prison.until)}.` : undefined; };

// ------------------------------------------------------------ actions
export interface AbbAction { id: string; label: string; group: string; locked?: string; hint?: string }
export function abbActions(s: GameState, p: Person): AbbAction[] {
  const out: AbbAction[] = [];
  const add = (id: string, label: string, group: string, locked?: string, hint?: string) => out.push({ id, label, group, ...(locked ? { locked } : {}), ...(hint ? { hint } : {}) });
  if (!p.alive) return out;
  const g = AS(s);
  const age = ageOf(s, p);
  if (s.shift?.kind === 'ghazwa' || s.shift?.kind === 'majlis') { add('a_continue', s.shift.kind === 'ghazwa' ? 'Back to the campaign' : 'Back to the majlis', 'Now'); return out; }
  const once = (k: string, n = 1) => (useCount(s, k) >= n ? 'Done this year.' : undefined);
  const cash = purse(s, p);
  const inside = jailed(s);
  const W = 'Work';
  if (age < 7) add('a_play', 'Play by the river and in the alleys', W, once('a_play', 2));
  else if (age < 14) {
    add('a_kuttab', g.faith === 'christian' ? 'Learn Syriac and the Psalms at the church school' : g.faith === 'jewish' ? 'Learn Hebrew and the Torah at the synagogue school' : man(p) ? 'Go to the kuttab: reading, writing and the Qur’an' : 'Learn to read the Qur’an at home', W, once('a_kuttab'));
    add('a_errands', 'Run errands in the souk for a few coins', W, once('a_errands'));
  } else {
    if (g.trade) {
      const t = ABB_TRADE_BY_ID[g.trade.id]!;
      add('a_work', `Work hard as a ${t.name.toLowerCase()} this year (skill ${Math.round(g.trade.skill)})`, W, inside ?? once('a_work'), 'More money and skill, at a cost to your health.');
      if (!g.trade.shop && g.trade.skill >= 40) add('a_shop', `Rent your own shop in the souk (${money(s, DIRH(800))})`, W, cash < DIRH(800) ? `You need ${money(s, DIRH(800))}.` : undefined);
      add('a_quit', 'Give up your trade', W);
    } else if (!g.career) {
      for (const t of ABB_TRADES) {
        const lock = t.who === 'men' && !man(p) ? 'Men’s work in the souk.' : t.who === 'women' && man(p) ? 'Women’s work.' : t.min && p.stats.smarts < t.min ? `Needs smarts ${t.min}.` : t.id === 'papermaker' && s.year < 794 ? 'Paper is not made in Baghdad yet.' : t.id === 'physician' && g.study < 4 ? 'Physicians study Galen for years first.' : g.cls === 'notable' && !['merchant', 'physician', 'astronomer', 'calligrapher', 'jahbadh'].includes(t.id) ? 'Beneath a notable family — you live from your estates.' : undefined;
        add(`a_trade:${t.id}`, `Learn a trade: ${t.name.toLowerCase()}`, 'Choose a trade', lock, t.desc);
      }
    }
    if (age >= 18) {
      add('a_buyfarm', `Buy a farm on the Sawad (${money(s, DIRH(FARM_PRICE))})`, W, cash < DIRH(FARM_PRICE) ? `You need ${money(s, DIRH(FARM_PRICE))}.` : undefined, `About ${FARM_YIELD} dirhams a year after the land tax.`);
      if (g.farms > 0) add('a_sellfarm', `Sell a farm (${money(s, DIRH(FARM_PRICE))})`, W);
      if (cash >= DIRH(1200)) add('a_venture', `Put ${money(s, DIRH(1000))} into a ship from Basra to India`, W, once('a_venture'), 'Half back on top if she returns in two monsoons — nothing if the sea takes her.');
    }
  }
  // --- learning
  const L = 'Learning';
  if (age >= 12) {
    add('a_study', muslim(s) ? 'Sit in the study circles at the mosque: grammar, hadith and law' : 'Study with the scholars of your community', L, inside ?? once('a_study'));
    if (age >= 18 && s.year >= 813 && s.year <= 900) add('a_translate', 'Translate Greek books at the House of Wisdom', L, inside ?? once('a_translate') ?? (p.stats.smarts < 60 ? 'Needs smarts 60.' : g.study < 4 ? 'You need years of study and languages first.' : undefined), 'Galen, Aristotle, Euclid and Ptolemy into Arabic — Syriac-speaking Christians led the work.');
    if (age >= 14) add('a_poem', 'Compose poems', L, once('a_poem'), `Your skill: ${Math.round(g.poetry)}.`);
    if (age >= 18) add('a_majlis', 'Recite at the majlis of a great man', L, inside ?? once('a_majlis') ?? (g.poetry < 25 && p.stats.smarts < 60 ? 'You need to be a poet (skill 25) or a sharp mind (smarts 60).' : undefined), 'Poets, scholars and wits compete for gifts. A good poem can earn a fortune.');
  }
  // --- careers
  const C = 'Careers';
  if (age >= 16) {
    const r = careerRank(g);
    if (g.career && r) {
      const next = TRACKS[g.career.track][g.career.rank + 1];
      if (next && g.career.track !== 'army') {
        const lock = inside ?? once('a_promote') ?? (g.standing < next.standing ? `You need standing ${next.standing}.` : next.smarts && p.stats.smarts < next.smarts ? `Needs smarts ${next.smarts}.` : g.career.track === 'diwan' && !muslim(s) && dhimmiBan(s) ? 'Al-Mutawakkil has dismissed Christians and Jews from the diwans.' : undefined);
        add('a_promote', `Seek advancement: ${next.title.split(' — ')[0]}`, C, lock, g.career.track === 'diwan' ? 'Patrons, gifts and a good hand.' : 'Your teachers and the qadis decide.');
      }
      if (g.career.track === 'law' && mihnaYear(s.year) && g.career.rank >= 1 && !g.mihna && g.history === 'historical') {
        add('a_mihna:created', 'Answer the Mihna: “The Qur’an was created”', C, undefined, 'You keep your post. Some will never forgive you.');
        add('a_mihna:refused', 'Answer the Mihna: refuse', C, undefined, 'Prison and the whip — and the honour of the people of Baghdad.');
      }
      add('a_leavecareer', g.career.track === 'army' ? 'Leave the army' : g.career.track === 'diwan' ? 'Leave the diwan' : 'Give up the law', C);
    } else if (!g.career) {
      add('a_diwan', 'Seek a clerkship in the diwan of the land tax', C, !man(p) ? 'Women did not serve in the diwans.' : age < 18 ? 'From eighteen.' : p.stats.smarts < 50 ? 'Needs smarts 50 — and a fine hand.' : g.study < 2 ? 'You need schooling first.' : !muslim(s) && dhimmiBan(s) ? 'Al-Mutawakkil has dismissed Christians and Jews from the diwans.' : undefined, muslim(s) ? 'Copying tax registers, at first.' : 'Christians and Jews served as secretaries in many diwans.');
      add('a_enlist', 'Enlist in the caliph’s army', C, !man(p) ? 'Women did not serve in the army.' : !muslim(s) ? 'Christians and Jews did not serve in the army; they paid the jizya instead.' : age < 18 || age > 40 ? 'Recruits were taken between eighteen and forty.' : p.ext.fitness < 30 ? 'You need to be fit (fitness 30).' : undefined, 'Monthly pay, the frontier with Byzantium, and wars at home.');
      add('a_law', 'Study the law to become a jurist', C, !muslim(s) ? 'The Islamic law was for Muslim scholars; your community has its own courts.' : !man(p) ? 'Women could teach hadith but not sit as judges.' : p.stats.smarts < 45 ? 'Needs smarts 45.' : g.study < 2 ? 'You need schooling first.' : undefined, 'The schools of Abu Hanifa and Malik; one day perhaps a qadi.');
    }
  }
  // --- war
  const Wr = 'War';
  const w = warFor(s);
  if (g.career?.track === 'army') {
    if (w) add('a_campaign', `March with the army: ${w.name}`, Wr, inside ?? (useCount(s, 'a_campaign') ? 'You have been on campaign this year.' : undefined));
    else add('a_frontier', 'Serve a season on the Byzantine frontier at Tarsus', Wr, inside ?? once('a_frontier'), 'The summer raid across the mountains.');
  }
  // --- faith
  const F = 'Faith';
  add('a_pray', muslim(s) ? 'Pray the Friday prayer at the great mosque' : g.faith === 'christian' ? 'Go to the Liturgy at your church' : 'Go to the synagogue on the Sabbath', F, once('a_pray'));
  if (age >= 14) add('a_charity', `Give charity (${money(s, DIRH(10))})`, F, once('a_charity') ?? (cash < DIRH(10) ? `You need ${money(s, DIRH(10))}.` : undefined), muslim(s) ? 'Zakat and sadaqa.' : 'Alms for the poor of your community.');
  if (age >= 18 && !g.hajj) add('a_pilgrim', muslim(s) ? `Make the Hajj to Mecca (${money(s, DIRH(600))})` : g.faith === 'christian' ? `Go on pilgrimage to Jerusalem (${money(s, DIRH(500))})` : `Go on pilgrimage to the tomb of Ezekiel and to Jerusalem (${money(s, DIRH(400))})`, F, inside ?? (cash < DIRH(muslim(s) ? 600 : 500) ? 'You cannot afford the journey yet.' : undefined), muslim(s) ? 'A month across the desert by the Darb Zubayda, with its wells and way-stations.' : 'Months on the road.');
  // --- home
  const H = 'Home & family';
  if (age >= 14) add('a_hammam', 'Spend an afternoon at the hammam', H, once('a_hammam'));
  if (age >= 14) add('a_river', 'Take a boat on the Tigris in the evening', H, once('a_river'));
  if (age >= 18 && substancesOn(s)) add('a_tavern', 'Spend an evening at a monastery tavern by the river', H, once('a_tavern'), 'The monasteries sold wine; Abu Nuwas wrote poems about them.');
  if (age >= 18) add('a_feast', `Give a feast (${money(s, DIRH(60))})`, H, once('a_feast') ?? (cash < DIRH(60) ? `It costs ${money(s, DIRH(60))}.` : undefined));
  if (age >= 16 && !p.spouseId) add('a_marry', 'Arrange a marriage', H, once('a_marry'), man(p) ? 'You pay a dower (mahr) to your bride — it is hers.' : 'Your husband pays you a dower (mahr). It is yours.');
  return out;
}

export function abbAct(s: GameState, p: Person, id: string): string {
  const a = abbActions(s, p).find((x) => x.id === id);
  if (!a) return 'Not now.';
  if (a.locked) return a.locked;
  const g = AS(s);
  const rng = R(s);
  const [verb, arg] = id.split(':');
  switch (verb) {
    case 'a_continue': return 'CONTINUE';
    case 'a_play': use(s, 'a_play'); stat(p, 'happiness', 3); return rng.pick(['You watched the boats come in at the Basra Gate harbour.', 'You chased a cat across three roofs.', 'You followed the elephant in a procession until a guard shooed you off.']);
    case 'a_kuttab': use(s, 'a_kuttab'); stat(p, 'smarts', 3); g.study += 1; return 'Letters on a wooden board, washed clean each day, and verses learned by heart.';
    case 'a_errands': use(s, 'a_errands'); pay(s, head(s, p), DIRH(5), 'Work', 'Errands in the souk'); return 'Messages and parcels all over al-Karkh.';
    case 'a_trade': { const t = ABB_TRADE_BY_ID[arg!]!; g.trade = { id: t.id, skill: 15, since: s.year }; p.trade = t.name; return `You are apprenticed: ${t.name.toLowerCase()}. ${t.desc}`; }
    case 'a_work': use(s, 'a_work'); stat(p, 'health', -2); g.trade!.skill = Math.min(100, g.trade!.skill + 4); return 'Dawn prayer to sunset, six days a week. The market inspector has nothing to complain about.';
    case 'a_shop': spend(s, p, DIRH(800), 'A shop in the souk'); g.trade!.shop = true; g.standing = clamp(g.standing + 4); return 'Your own shop, with an apprentice and a sign over the door.';
    case 'a_quit': delete g.trade; p.trade = occupation(s, p); return 'You have given up your trade.';
    case 'a_buyfarm': spend(s, p, DIRH(FARM_PRICE), 'A farm on the Sawad'); g.farms += 1; g.standing = clamp(g.standing + 1); return 'Date palms and wheat between the canals, worked by tenants.';
    case 'a_sellfarm': g.farms -= 1; pay(s, head(s, p), DIRH(FARM_PRICE), 'Property', 'A farm sold'); return 'Sold.';
    case 'a_venture': use(s, 'a_venture'); spend(s, p, DIRH(1000), 'A share in a ship for India'); g.venture = DIRH(1000); return 'Your silver has gone down the Tigris to Basra and out to sea.';
    case 'a_study': use(s, 'a_study'); g.study += 1; stat(p, 'smarts', 2); g.standing = clamp(g.standing + 1); return muslim(s) ? 'You sat in the circle round a famous teacher and wrote down every word.' : 'You read with the scholars of your community late into the night.';
    case 'a_translate': {
      use(s, 'a_translate'); g.translations += 1; stat(p, 'smarts', 2);
      const fee = DIRH(rng.int(1500, 4000));
      pay(s, p, fee, 'Work', 'Paid for a translation at the House of Wisdom');
      p.flags.translator = 1; g.standing = clamp(g.standing + 3);
      return `${rng.pick(['A book of Galen on the pulse', 'Euclid’s Elements, book five', 'Aristotle on the soul', 'Ptolemy on the stars', 'Hippocrates on airs, waters and places'])}, in Arabic at last. You were paid ${money(s, fee)}.`;
    }
    case 'a_poem': use(s, 'a_poem'); g.poetry = Math.min(100, g.poetry + rng.int(3, 8) + p.stats.smarts / 40); return `You wrote ${rng.pick(['a love poem in the manner of Abbas ibn al-Ahnaf', 'a wine song in the manner of Abu Nuwas', 'a lament for a friend', 'a satire on a stingy merchant'])}. Your skill: ${Math.round(g.poetry)}.`;
    case 'a_majlis': return startMajlis(s, p);
    case 'a_diwan': g.career = { track: 'diwan', rank: 0, since: s.year }; delete g.trade; p.trade = DIWAN[0]!.title; return 'You are a clerk in the diwan of the land tax, copying registers onto the new paper. The pay is modest; the connections are not.';
    case 'a_enlist': g.career = { track: 'army', rank: 0, since: s.year }; delete g.trade; p.trade = ARMY[0]!.title; ext(p, 'fitness', 2); return 'Your name is entered on the army register. Pay comes monthly — when it comes.';
    case 'a_law': g.career = { track: 'law', rank: 0, since: s.year }; delete g.trade; p.trade = LAW[0]!.title; g.study += 1; return 'You have joined the circle of a great jurist, learning the law and the traditions of the Prophet.';
    case 'a_promote': return promote(s, p);
    case 'a_mihna': return mihna(s, p, arg === 'created');
    case 'a_leavecareer': { delete g.career; p.trade = occupation(s, p); return 'You have left.'; }
    case 'a_campaign': return startCampaign(s, p);
    case 'a_frontier': use(s, 'a_frontier'); ext(p, 'fitness', 3); p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 2); pay(s, p, DIRH(rng.int(30, 120)), 'War', 'Spoils from the summer raid'); g.standing = clamp(g.standing + 1); return 'A summer across the Taurus mountains: a raid, a skirmish, and back before the snows.';
    case 'a_pray': use(s, 'a_pray'); stat(p, 'happiness', 2); ext(p, 'stress', -3); return muslim(s) ? 'The great mosque was full; the sermon was in the caliph’s name.' : 'You prayed with your community.';
    case 'a_charity': use(s, 'a_charity'); spend(s, p, DIRH(10), 'Charity'); ext(p, 'karma', 4); return 'You gave to the poor.';
    case 'a_pilgrim': {
      const cost = DIRH(muslim(s) ? 600 : g.faith === 'christian' ? 500 : 400);
      spend(s, p, cost, muslim(s) ? 'The Hajj' : 'A pilgrimage'); g.hajj = true; ext(p, 'karma', 6); stat(p, 'happiness', 6); g.standing = clamp(g.standing + 4); p.flags.hajj = 1;
      return muslim(s) ? 'You walked round the Ka’ba in your white ihram with pilgrims from Spain to Sind. People call you Hajji now.' : 'You prayed at the holy places of your faith and came home changed.';
    }
    case 'a_hammam': use(s, 'a_hammam'); ext(p, 'stress', -4); stat(p, 'happiness', 2); return 'Steam, a scrub with a rough mitten, and the gossip of the quarter.';
    case 'a_river': use(s, 'a_river'); stat(p, 'happiness', 3); return 'The lamps of the palaces on the water, and singing from another boat.';
    case 'a_tavern': use(s, 'a_tavern'); stat(p, 'happiness', 4); stat(p, 'health', -1); return 'Wine under the monastery’s palms, a poet reciting, and a long walk home.';
    case 'a_feast': use(s, 'a_feast'); spend(s, p, DIRH(60), 'A feast'); stat(p, 'happiness', 4); g.standing = clamp(g.standing + 1); for (const r of Object.values(p.rels)) if (r.kind === 'friend') r.aff = Math.min(100, r.aff + 3); return 'Roast lamb, sikbaj, sweets of almond and honey, and a singer with an oud.';
    case 'a_marry': return marry(s, p);
    default: return 'Not now.';
  }
}

function promote(s: GameState, p: Person): string {
  const g = AS(s);
  const rng = R(s);
  use(s, 'a_promote');
  const track = g.career!.track;
  const next = TRACKS[track][g.career!.rank + 1]!;
  const patron = Object.entries(p.rels).find(([id, r]) => r.kind === 'boss' && person(s, id)?.alive)?.[1];
  const chance = clamp(0.3 + (g.standing - next.standing) / 60 + (p.stats.smarts - (next.smarts ?? 40)) / 150 + g.study * 0.01 + (patron ? patron.aff / 400 : 0), 0.06, 0.8);
  if (!rng.chance(chance)) { g.standing = clamp(g.standing - 1); return 'Another man was preferred. Perhaps next year.'; }
  g.career!.rank += 1; g.career!.since = s.year;
  g.standing = clamp(g.standing + 5);
  p.trade = occupation(s, p);
  if (next.id === 'vizier') { p.flags.vizier = 1; ext(p, 'fame', 12); }
  if (next.id === 'qadi' || next.id === 'chiefqadi') p.flags.qadi = 1;
  log(s, `I became ${next.title.split(' — ')[0]}.`, 'big');
  return `You are ${next.title.split(' — ')[0]} now.${next.id === 'vizier' ? ' The second man in the empire — and every vizier before you has ended in prison or worse.' : ''}`;
}

function mihna(s: GameState, p: Person, created: boolean): string {
  const g = AS(s);
  g.mihna = created ? 'created' : 'refused';
  if (created) { g.standing = clamp(g.standing - 6); ext(p, 'karma', -2); return 'You said the words the caliph wanted. You keep your post. In the mosque, some men no longer greet you.'; }
  g.prison = { until: s.year + 2, why: 'the Mihna' };
  g.standing = clamp(g.standing + 15); ext(p, 'karma', 5); stat(p, 'health', -15);
  p.flags.mihnaRefused = 1;
  if (g.career) { g.career.rank = Math.max(0, g.career.rank - 1); }
  p.trade = occupation(s, p);
  return 'You would not say it. You were flogged and put in chains in the prison of the Round City. Outside, people speak your name with respect.';
}

function marry(s: GameState, p: Person): string {
  const g = AS(s);
  const rng = R(s);
  use(s, 'a_marry');
  const sp = birth(s, { birthYear: s.year - (man(p) ? rng.int(15, 22) : rng.int(22, 32)), gender: man(p) ? 'female' : 'male', quarter: g.quarter });
  sp.sig = true; sp.flags.keep = 1;
  sp.trade = man(p) ? 'Mistress of the household' : rng.pick(['Merchant', 'Bookseller', 'Perfumer', 'Secretary in the diwan', 'Physician']);
  relate(s, p, sp, 'spouse', 'spouse', rng.int(45, 75), rng.int(45, 75)); p.spouseId = sp.id; sp.spouseId = p.id;
  const mahr = DIRH(g.cls === 'notable' ? rng.int(4000, 20000) : g.cls === 'katib' || g.cls === 'merchant' ? rng.int(400, 2000) : rng.int(40, 300));
  if (man(p)) spend(s, p, Math.min(mahr, Math.max(0, purse(s, p))), 'Dower (mahr)'); else pay(s, p, mahr, 'Family', 'Dower (mahr)');
  stat(p, 'happiness', 6);
  return man(p) ? `You married ${fullName(sp)}. The contract was witnessed and the dower of ${money(s, mahr)} is hers to keep.` : `You married ${fullName(sp)}. Your dower of ${money(s, mahr)} is yours by law.`;
}

// ------------------------------------------------------------ war (played as situations)
function startCampaign(s: GameState, p: Person): string {
  const g = AS(s);
  const rng = R(s);
  const w = warFor(s)!;
  use(s, 'a_campaign');
  const pick = (deck: string, taken: string[]) => { const pool = deckCards(s, deck).filter((c) => !taken.includes(c.id)); return pool.length ? rng.pick(pool).id : undefined; };
  const decks = ['ab_march', 'ab_battle', 'ab_named', 'ab_after'];
  const cards: string[] = [];
  for (const d of decks) { const id = d === 'ab_named' ? `ab_named.${w.card}` : pick(d, cards); if (id) cards.push(id); }
  const names = shiftNames(s, p);
  names.boss = w.from < 812 ? rng.pick(['Harthama ibn A’yan', 'Ali ibn Isa ibn Mahan', 'the caliph himself']) : w.from < 840 ? rng.pick(['Tahir ibn al-Husayn', 'al-Afshin', 'Ashinas']) : rng.pick(['al-Muwaffaq', 'Musa ibn Bugha', 'Mu’nis the eunuch']);
  s.shift = {
    kind: 'ghazwa', track: careerRank(g)?.id ?? 'jundi', decks, cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + g.campaigns * 4 + (p.skills.arms ?? 0) / 2 + (g.career?.rank ?? 0) * 6)),
    camp: { id: `${w.id}${s.year}`, name: w.name, where: w.where, days: 0, kind: 'soldier', won: w.won, role: 'soldier', how: 'volunteer', valour: 0, plunder: 0, ransom: 0 },
  };
  return 'GHAZWA';
}

function finishCampaign(s: GameState, p: Person, sh: ActiveShift): string {
  const camp = sh.camp!;
  const g = AS(s);
  const rng = R(s);
  const w = warFor(s);
  const deadly = w?.deadly ?? 1;
  if (camp.fell || p.stats.health <= 0 || (!camp.won && rng.chance(0.05 * deadly) && !survivesAll(s, p))) {
    if (survivesAll(s, p)) p.stats.health = Math.max(15, p.stats.health);
    else { playerDies(s, `Killed in battle at ${camp.where}`); return 'You fell. Your comrades buried you where you fell.'; }
  }
  g.campaigns += 1;
  p.flags.abCampaigns = (p.flags.abCampaigns ?? 0) + 1;
  if (w?.id === 'amorium') p.flags.amorium = 1;
  const bonus = DIRH(rng.int(60, 200) * ((g.career?.rank ?? 0) + 1));
  pay(s, p, bonus, 'War', 'A bonus for the campaign');
  const loot = camp.won ? DIRH(camp.plunder * rng.int(40, 160)) : 0;
  if (loot) pay(s, p, loot, 'War', `Your share of the spoils at ${camp.where}`);
  p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 3);
  g.standing = clamp(g.standing + Math.min(6, camp.valour * 2));
  const lines = [`You were paid ${money(s, bonus)}${loot ? ` and took ${money(s, loot)} in spoils` : ''}.`];
  const next = ARMY[(g.career?.rank ?? 0) + 1];
  if (g.career?.track === 'army' && next && g.standing >= next.standing && rng.chance(0.25 + camp.valour * 0.1)) {
    g.career.rank += 1; g.career.since = s.year; p.trade = occupation(s, p);
    lines.push(`You have been made ${next.title.split(' — ')[0]}.`);
    if (next.id === 'amir') { p.flags.amir = 1; ext(p, 'fame', 10); }
  }
  log(s, `I came back from ${camp.where}${camp.won ? ', victorious' : ''}.`, camp.won ? 'good' : 'neutral');
  return [camp.won ? 'Back from the war, victorious.' : 'Back from the war — not everyone is.', ...lines].join(' ');
}
SHIFT_HOOKS.ghazwa = finishCampaign;

// ------------------------------------------------------------ the majlis (played as situations)
function startMajlis(s: GameState, p: Person): string {
  const g = AS(s);
  const rng = R(s);
  use(s, 'a_majlis');
  const cards = rng.shuffle([...deckCards(s, 'ab_majlis')]).slice(0, 3).map((c) => c.id);
  const names = shiftNames(s, p);
  names.opp = rng.pick(['Abu Nuwas', 'Abu’l-Atahiya', 'Muslim ibn al-Walid', 'al-Jahiz', 'Abu Tammam', 'al-Buhturi', 'Ibn al-Rumi']);
  names.boss = s.year < 803 ? 'Ja’far the Barmakid' : courtIn(s.year) === 'Baghdad' ? `the caliph ${caliphOf(s.year)}` : rng.pick(['the governor of Baghdad', 'a great merchant', 'the vizier']);
  s.shift = {
    kind: 'majlis', track: 'majlis', decks: ['ab_majlis'], cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + g.poetry / 2 + p.stats.smarts / 4)),
    camp: { id: `majlis${s.year}`, name: `The majlis of ${names.boss}`, where: 'the majlis', days: 1, kind: 'majlis', won: true, role: 'soldier', how: 'volunteer', valour: 0, plunder: 0, ransom: 0 },
  };
  return 'MAJLIS';
}
function finishMajlis(s: GameState, p: Person, sh: ActiveShift): string {
  const g = AS(s);
  const rng = R(s);
  const strength = (g.poetry - 30) / 120 + (p.stats.smarts - 50) / 200 + sh.ok * 0.14;
  if (rng.chance(clamp(strength, 0.05, 0.75))) {
    g.majlis += 1; p.flags.majlis = (p.flags.majlis ?? 0) + 1;
    const gift = DIRH(rng.int(500, 5000) * (courtIn(s.year) === 'Baghdad' ? 2 : 1));
    pay(s, p, gift, 'Gifts', `A gift at the majlis of ${sh.names.boss}`);
    ext(p, 'fame', 6); g.standing = clamp(g.standing + 5); stat(p, 'happiness', 8);
    if (gift >= DIRH(8000)) addFact(s, p.id, 'fame', 'was rewarded richly for a poem', true, [], 7);
    log(s, `I recited at the majlis of ${sh.names.boss} and was rewarded.`, 'big');
    return `They asked for it again. ${sh.names.boss} sent a purse after you: ${money(s, gift)}, and a robe of honour.`;
  }
  return rng.pick([`${sh.names.opp} answered your verse with a better one. The room laughed — not with you.`, 'Polite applause. No purse.', 'You were not called upon until the guests were leaving.']);
}
SHIFT_HOOKS.majlis = finishMajlis;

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
export function abbYear(s: GameState): string[] {
  const p = player(s);
  if (!p.alive) return [];
  const g = AS(s);
  if (s.shift) autoShift(s);
  if (!p.alive) return g.news;
  const accounts = yearMoney(s, p);
  snapshot(s, s.year % 10 === 0 ? 'decade' : 'year', `New year ${yearLabel(s.year + 1)}`);
  s.prevUse = s.yearUse; s.yearUse = {};
  s.year += 1;
  s.journal.push({ year: s.year, age: ageOf(s, p), lines: [] });
  g.news = accounts ? [accounts] : [];
  if (g.history === 'alternate') rollAlt(s);
  people(s, p);
  if (!p.alive) return g.news;
  chronicle(s, p);
  if (!p.alive) return g.news;
  politics(s, p);
  if (!p.alive) return g.news;
  if (g.prison && g.prison.until < s.year) { news(s, 'I have been released from prison.', 'good'); delete g.prison; p.trade = occupation(s, p); }
  if (ageOf(s, p) === 7 || ageOf(s, p) === 14) p.trade = occupation(s, p);
  rollEraEvents(s);
  checkAchievements(s);
  return g.news;
}

function yearMoney(s: GameState, p: Person): string {
  const g = AS(s);
  const rng = R(s);
  const h = head(s, p);
  const hh = household(s, h).length;
  const notes: string[] = [];
  let income = 0;
  const hist = g.history === 'historical';
  const siege = hist && (s.year === 812 || s.year === 865);
  const courtAway = hist && courtIn(s.year) !== 'Baghdad';
  const southCut = hist && s.year >= 869 && s.year <= 883;
  if (g.farms > 0) {
    const crop = Math.round(DIRH(g.farms * FARM_YIELD) * rng.float(0.75, 1.15) * (siege ? 0.3 : 1));
    if (crop > 0) { pay(s, h, crop, 'Farm', 'Dates and wheat from the Sawad'); income += crop; }
  }
  if (g.trade && ageOf(s, p) >= 14 && !(g.prison && g.prison.until >= s.year)) {
    const t = ABB_TRADE_BY_ID[g.trade.id]!;
    const luxury = ['perfumer', 'musician', 'calligrapher', 'cook', 'jahbadh'].includes(t.id);
    const mult = (siege ? 0.4 : 1) * (courtAway && luxury ? 0.7 : 1) * (southCut && (t.id === 'merchant' || t.id === 'perfumer') ? 0.7 : 1) * (t.id === 'papermaker' || t.id === 'warraq' ? 1 + Math.min(0.4, (s.year - 794) / 300) : 1);
    const earn = Math.round(DIRH(t.pay * (0.4 + g.trade.skill / 80) * (useCount(s, 'a_work') ? 1.25 : 1) * (g.trade.shop ? 1.6 : 1) * mult));
    pay(s, h, earn, 'Work', `A year as a ${t.name.toLowerCase()}`); income += earn;
    g.trade.skill = Math.min(100, g.trade.skill + 1);
  }
  const r = careerRank(g);
  if (r && g.career && !(g.prison && g.prison.until >= s.year) && r.pay > 0) {
    const late = g.career.track === 'army' && hist && s.year >= 861 && s.year <= 870 ? 0.5 : 1;
    const earn = Math.round(DIRH(r.pay * late));
    pay(s, h, earn, 'Work', g.career.track === 'diwan' ? `Salary as ${r.title.split(' — ')[0]}` : g.career.track === 'army' ? 'Army pay' : 'Stipend and fees');
    income += earn;
    if (late < 1) notes.push('The army’s pay is months late again.');
  } else if (!g.trade && !g.career && ageOf(s, p) >= 16 && g.farms < 3) {
    const earn = DIRH(man(p) ? rng.int(120, 180) : rng.int(80, 130));
    pay(s, h, earn, 'Work', man(p) ? 'Carrying loads and day labour' : 'Spinning and selling in the market'); income += earn;
  }
  if (g.venture) {
    if (rng.chance(southCut ? 0.6 : 0.78)) { const back = Math.round(g.venture * 1.5); pay(s, h, back, 'Interest', 'Your share of a voyage to India'); notes.push('The ship came back from India with pepper and teak; your share came home with half again on top.'); }
    else notes.push('The ship was lost in the Sea of Oman. So was your silver.');
    delete g.venture;
  }
  const living = Math.round(DIRH(hh * 45 * (siege ? 1.6 : southCut ? 1.15 : 1) + (g.cls === 'notable' ? 3000 : g.cls === 'katib' ? 500 : g.cls === 'merchant' ? 400 : 0)));
  pay(s, h, -living, 'Living', `Bread, oil, dates, rent and clothes for ${yearLabel(s.year)}`);
  if (g.farms > 0) pay(s, h, -Math.round(DIRH(g.farms * 40)), 'Tax', 'The kharaj on your land');
  if (g.faith !== 'muslim' && man(p) && ageOf(s, p) >= 18) pay(s, h, -DIRH(JIZYA * (g.cls === 'notable' || g.cls === 'merchant' ? 2 : 1)), 'Tax', 'The jizya');
  if (siege) notes.push('Bread has been scarce and dear all through the siege.');
  if (h.cash < 0) {
    notes.push('We had to borrow to eat this year.');
    if (h.cash < -DIRH(1500) && g.farms > 0) { g.farms -= 1; pay(s, h, DIRH(FARM_PRICE), 'Property', 'A farm sold to pay debts'); notes.push('We sold a farm to pay our debts.'); }
  }
  for (const t of notes) log(s, t, 'neutral');
  return [`${yearLabel(s.year)} in money: ${money(s, income)} came in; living cost ${money(s, living)}.`, ...notes].join(' ');
}

function people(s: GameState, p: Person): void {
  const g = AS(s);
  const rng = R(s);
  for (const o of Object.values(s.people)) {
    if (!o.alive || o.id === p.id || o.country !== ABB_C) continue;
    const a = ageOf(s, o);
    const q = a < 1 ? 0.15 : a < 5 ? 0.035 : a < 15 ? 0.008 : 0.01 * Math.exp(0.055 * (a - 20));
    const fam = p.rels[o.id] && ['parent', 'child', 'spouse', 'sibling'].includes(p.rels[o.id]!.kind);
    if (rng.chance(Math.min(0.6, q)) && !(fam && cheatOn(s, 'protectFamily'))) {
      o.alive = false; o.deathYear = s.year;
      o.deathCause = a < 5 ? 'A childhood fever' : a > 60 ? 'Old age' : rng.pick(['A fever', 'Drowned in the Tigris', 'A fall', 'Childbirth', 'A summer sickness']);
      if (o.deathCause === 'Childbirth' && o.gender !== 'female') o.deathCause = 'A fever';
      if (p.rels[o.id]) news(s, `${fullName(o)} died (${o.deathCause.toLowerCase()}).`, fam ? 'bad' : 'neutral');
      if (fam) stat(p, 'happiness', -12);
      if (fam && p.parents.includes(o.id) && o.cash > 0) { pay(s, p, o.cash, 'Inheritance', `From ${fullName(o)}`); o.cash = 0; }
    }
  }
  const sp = person(s, p.spouseId);
  const mother = p.gender === 'female' ? p : sp?.gender === 'female' ? sp : undefined;
  const father = mother === p ? sp : p;
  if (sp?.alive && mother && father && ageOf(s, mother) >= 16 && ageOf(s, mother) <= 42 && rng.chance(0.3)) {
    const kid = birth(s, { birthYear: s.year, parents: [father, mother], quarter: g.quarter, last: p.last });
    kid.sig = true; kid.trade = 'Child'; kid.flags.keep = 1;
    relate(s, p, kid, 'child', 'parent', 90, 90);
    relate(s, sp, kid, 'child', 'parent', 90, 90);
    news(s, `${kid.first} was born${g.faith === 'muslim' ? '. The call to prayer was whispered in the baby’s ear' : g.faith === 'christian' ? ', and baptised at the church' : ', and named at the synagogue'}.`, 'big');
    if (mother === p && !survivesAll(s, p) && rng.chance(0.015)) { playerDies(s, 'Childbirth'); return; }
  }
  const age = ageOf(s, p);
  applyYearCheats(s, p);
  stat(p, 'health', ((86 - Math.max(0, age - 25) * 0.9) - p.stats.health) * 0.25 - (g.prison && g.prison.until >= s.year ? 4 : 0));
  if (age > 30) stat(p, 'looks', -rng.float(0, 1.2));
  const q = (age < 1 ? 0.08 : age < 5 ? 0.02 : age < 15 ? 0.006 : 0.01 * Math.exp(0.055 * (age - 20))) * clamp(Math.exp((60 - p.stats.health) / 25), 0.4, 6);
  if (!survivesAll(s, p) && (p.stats.health <= 0 || rng.chance(Math.min(0.6, q)))) { playerDies(s, age > 60 ? 'Old age' : rng.pick(['A fever', 'A summer sickness', 'An infected wound', 'A fall'])); return; }
  if (survivesAll(s, p) && p.stats.health <= 0) p.stats.health = 1;
}

function chronicle(s: GameState, p: Person): void {
  const g = AS(s);
  if (g.history !== 'historical') return;
  const rng = R(s);
  for (const c of ABB_CHRONICLE) {
    if (c.y !== s.year || g.seen.includes(c.id)) continue;
    g.seen.push(c.id);
    news(s, c.text, c.tone);
    switch (c.fx) {
      case 'purge':
        if (g.career?.track === 'diwan' && g.career.rank >= 1 && rng.chance(0.4)) {
          const take = Math.round(Math.max(0, purse(s, p)) * 0.3);
          if (take) spend(s, p, take, 'Confiscated with the Barmakids’ men');
          g.career.rank = Math.max(0, g.career.rank - 1); p.trade = occupation(s, p);
          news(s, `I was one of the Barmakids’ appointments. I have been demoted, and ${money(s, take)} was taken from me.`, 'bad');
        }
        break;
      case 'siege': {
        const lost = Math.round(Math.max(0, purse(s, p)) * 0.15);
        if (lost) spend(s, p, lost, 'Lost when the city burned in the siege');
        if (man(p) && ageOf(s, p) >= 14 && ageOf(s, p) <= 50 && rng.chance(0.06) && !survivesAll(s, p)) { playerDies(s, 'Killed in the fighting in the streets during the siege'); return; }
        stat(p, 'happiness', -10);
        if (c.id === 'siege') p.flags.siege812 = 1;
        news(s, 'We hid in the cellar while the stones came over. Half our street is gone.', 'bad');
        break;
      }
      case 'mihna': if (g.career?.track === 'law' && g.career.rank >= 1) news(s, 'Men like me will be called before the governor and asked what we believe.', 'bad'); break;
      case 'dhimmi':
        if (g.faith !== 'muslim') {
          stat(p, 'happiness', -8);
          if (g.career?.track === 'diwan') { delete g.career; p.trade = occupation(s, p); news(s, 'I have been dismissed from the diwan for my faith.', 'bad'); }
        }
        break;
      case 'wisdom': if (p.stats.smarts >= 60 && ageOf(s, p) >= 18) news(s, 'There is work at the House of Wisdom for anyone who can read Greek or Syriac.', 'good'); break;
      case 'paper': if (g.trade && ['warraq', 'calligrapher'].includes(g.trade.id)) news(s, 'Books will be cheaper to make now — and there will be more of them.', 'good'); break;
      case 'court': if (c.id === 'samarra' && g.career?.track === 'army') news(s, 'The army has gone to Samarra with the caliph.', 'neutral'); break;
      case 'zanj': if (g.trade?.id === 'merchant' || g.venture) news(s, 'The road to Basra is cut; trade with the south will suffer.', 'bad'); break;
      default: break;
    }
  }
}

function politics(s: GameState, p: Person): void {
  const g = AS(s);
  const rng = R(s);
  // the fall of great officials: arrest and confiscation (musadara)
  if (g.career?.track === 'diwan' && g.career.rank >= 2 && rng.chance(g.career.rank >= 3 ? 0.12 : 0.04)) {
    const take = Math.round(Math.max(0, p.cash) * (g.career.rank >= 3 ? 0.7 : 0.4));
    if (take) pay(s, p, -take, 'Disaster', 'Confiscated on your fall (musadara)');
    g.career.rank = Math.max(0, g.career.rank - 2); p.trade = occupation(s, p);
    g.prison = { until: s.year + rng.int(0, 2), why: 'disgrace' };
    p.flags.musadara = 1;
    news(s, `I have fallen. My enemies at court had me arrested, and ${money(s, take)} was squeezed out of me before I was let go.`, 'big');
    return;
  }
  if (g.career?.track === 'law' && g.career.rank === 0 && g.study >= 6 && rng.chance(0.15)) {
    g.career.rank = 1; p.trade = occupation(s, p);
    news(s, 'My teacher has given me licence to teach and give opinions: I am a jurist now.', 'good');
  }
}

function rollAlt(s: GameState): void {
  const g = AS(s);
  const rng = R(s);
  g.altWar ??= {};
  if (rng.chance(0.25)) g.altWar[s.year] = rng.pick(['Byzantium', 'the Khazars', 'rebels in Khurasan', 'the Kharijites', 'rebels in Egypt']);
  for (const k of Object.keys(g.altWar)) if (Number(k) < s.year - 3) delete g.altWar[Number(k)];
}

/** Plain numbers for the Baghdad screen. */
export function abbView(s: GameState) {
  const g = AS(s);
  const p = player(s);
  const w = warFor(s);
  const r = careerRank(g);
  return {
    year: yearLabel(s.year), caliph: caliphOf(s.year), court: courtIn(s.year), cls: ABB_CLASS_NAME[g.cls], faith: FAITH_NAME[g.faith], quarter: g.quarter,
    farms: g.farms, standing: Math.round(g.standing), trade: g.trade ? { ...g.trade, name: ABB_TRADE_BY_ID[g.trade.id]!.name } : undefined,
    career: r ? r.title.split(' — ')[0] : undefined, war: w ? { name: w.name, where: w.where } : undefined, mihna: g.history === 'historical' && mihnaYear(s.year),
    prison: g.prison && g.prison.until >= s.year ? g.prison : undefined, poetry: Math.round(g.poetry), majlis: g.majlis, translations: g.translations, campaigns: g.campaigns,
    news: g.news, purse: purse(s, p),
  };
}

export function abbHeir(s: GameState, h: Person): void {
  const g = AS(s);
  delete g.prison; delete g.trade; delete g.venture; delete g.career; delete g.mihna;
  g.poetry = 0; g.majlis = 0; g.translations = 0; g.campaigns = 0; g.hajj = false;
  g.study = Math.min(g.study, 2);
  g.standing = Math.round(g.standing * 0.6);
  h.trade = occupation(s, h);
}
ERA_HOOKS.abbHeir = abbHeir;
