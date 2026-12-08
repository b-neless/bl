// Viking Life: Scandinavia from AD 860, a year at a time. A farm to feed the
// household through the winter, raids and trading voyages in the summer (played
// as situations), feuds settled with silver, at the Thing or with an axe, the
// old gods and the new one, the Varangian Guard in Miklagard, and the new lands
// in the west: Iceland, Greenland and Vinland. Money is grams of silver.
// Deterministic: R(s) only.
import type { GameState, Person, Gender, ActiveShift } from '../types.js';
import type { NorseState, NorseClass, NorseFeud } from './ntypes.js';
import { clamp } from '../rng.js';
import { R, player, person, ageOf, log, fullName, relate, pay, stat, ext, money, use, useCount } from '../core.js';
import { makePerson } from '../people.js';
import { emptyState, playerDies, checkAchievements, ERA_HOOKS } from '../sim.js';
import { rollEraEvents } from '../events.js';
import { snapshot } from '../chrono.js';
import { addFact } from '../worldtick.js';
import { survivesAll, applyYearCheats } from '../cheats.js';
import { cheatOn } from '../cheatflags.js';
import { shiftNames, shiftView, shiftChoose, finishShift, SHIFT_HOOKS } from '../shifts.js';
import { deckCards } from '../content.js';
import {
  NORSE_START, MARK, norseKingIn, NORSE_CHRONICLE, NORSE_RAIDS, ALT_RAID_CARDS, MARKETS, CRAFTS, CRAFT_BY_ID, PRICES, REGIONS, SHIP_NAMES, type NorseRaid,
} from '../../content/norse.js';

export const NORSE_C = 'norse860';
export function NS(s: GameState): NorseState { if (!s.norse) throw new Error('Not a Viking game'); return s.norse; }
export function isNorse(s: GameState): boolean { return s.era === 'viking' && !!s.norse; }

// ------------------------------------------------------------ names: Ragnar’s son is Ragnarsson
export function patronymic(father: Person | undefined, gender: Gender): string {
  const f = father?.first ?? 'Ulf';
  const stem = f.endsWith('s') ? f.slice(0, -1) : f;
  return gender === 'female' ? `${stem}sdóttir` : `${stem}sson`;
}
function birth(s: GameState, o: { birthYear: number; gender?: Gender; parents?: Person[]; city: string; first?: string; last?: string }): Person {
  const father = o.parents?.find((x) => x.gender === 'male');
  const x = makePerson(s, { birthYear: o.birthYear, country: NORSE_C, city: o.city, wealthClass: 1, ...(o.parents ? { parents: o.parents } : {}), ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  x.last = o.last ?? patronymic(father, x.gender);
  if (o.first) x.first = o.first;
  return x;
}

// ------------------------------------------------------------ a new life
export interface NorseStart { seed?: number; first?: string; gender?: Gender; cls?: NorseClass; start?: 'born' | 'youth' | 'adult'; history?: 'historical' | 'alternate' }
export const NORSE_CLASS_NAME: Record<NorseClass, string> = { bondi: 'A free farmer’s family', landless: 'Landless folk', smith: 'A smith’s family', jarl: 'A chieftain’s family' };
const START: Record<NorseClass, { farm: number; cattle: number; sheep: number; stores: number; silver: number; honour: number; followers: number }> = {
  bondi: { farm: 20, cattle: 8, sheep: 20, stores: 12, silver: 150, honour: 40, followers: 0 },
  landless: { farm: 0, cattle: 1, sheep: 4, stores: 4, silver: 30, honour: 25, followers: 0 },
  smith: { farm: 8, cattle: 3, sheep: 10, stores: 10, silver: 350, honour: 35, followers: 0 },
  jarl: { farm: 80, cattle: 40, sheep: 120, stores: 30, silver: 3000, honour: 65, followers: 20 },
};

export function newNorseGame(o: NorseStart = {}): GameState {
  const seed = (o.seed ?? Math.floor(Math.random() * 2 ** 31)) >>> 0;
  const s = emptyState(seed, NORSE_START);
  s.era = 'viking';
  const rng = R(s);
  const cls = o.cls ?? 'bondi';
  const st = START[cls];
  const region = rng.pick(REGIONS);
  const myAge = o.start === 'born' ? 0 : o.start === 'adult' ? 20 : 16;
  const grand = birth(s, { birthYear: NORSE_START - myAge - rng.int(50, 60), gender: 'male', city: region });
  grand.alive = false; grand.deathYear = NORSE_START - rng.int(1, 15);
  const father = birth(s, { birthYear: NORSE_START - myAge - rng.int(24, 34), gender: 'male', city: region, parents: [grand] });
  const mother = birth(s, { birthYear: NORSE_START - myAge - rng.int(18, 26), gender: 'female', city: region });
  relate(s, father, mother, 'spouse', 'spouse', rng.int(45, 80)); father.spouseId = mother.id; mother.spouseId = father.id;
  const me = birth(s, { birthYear: NORSE_START - myAge, parents: [father, mother], city: region, ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  s.playerId = me.id; me.wasPlayer = true; me.sig = true;
  relate(s, me, father, 'parent', 'child', 70, 80);
  relate(s, me, mother, 'parent', 'child', 80, 85);
  for (let i = 0; i < rng.int(1, 4); i++) {
    const sb = birth(s, { birthYear: Math.max(mother.birthYear + 15, NORSE_START - rng.int(Math.max(0, myAge - 8), myAge + 8)), parents: [father, mother], city: region });
    if (ageOf(s, sb) < 0) continue;
    relate(s, me, sb, 'sibling', 'sibling', rng.int(45, 80)); sb.sig = true; sb.flags.keep = 1;
  }
  for (const x of [father, mother]) { x.sig = true; x.flags.keep = 1; }
  father.trade = cls === 'jarl' ? 'Jarl' : cls === 'smith' ? 'Smith' : cls === 'landless' ? 'Farmhand' : 'Farmer';
  mother.trade = 'Mistress of the farm, keeper of the keys';
  // the chieftain (or, for a jarl’s family, the king’s man) who leads the ships
  const chief = birth(s, { birthYear: NORSE_START - rng.int(35, 50), gender: 'male', city: region, first: rng.pick(['Thorolf', 'Ketil', 'Hrafn', 'Bard', 'Skallagrim', 'Hallvard']), last: rng.pick(['Kveldulfsson', 'Flatnose', 'Ormsson', 'Hrafnsson']) });
  chief.trade = cls === 'jarl' ? 'King’s jarl' : 'Chieftain (hersir)'; chief.sig = true; chief.flags.keep = 1; chief.cash = 20000;
  relate(s, me, chief, 'boss', 'coworker', 45, 40);
  // neighbours
  for (let i = 0; i < 5; i++) {
    const n = birth(s, { birthYear: NORSE_START - myAge - rng.int(-4, 10), city: region });
    n.trade = ageOf(s, n) < 12 ? 'Child' : rng.pick(['Farmer', 'Farmer', 'Fisherman', 'Boatwright', 'Weaver', 'Smith']);
    n.sig = true; n.flags.keep = 1;
    if (myAge >= 6) relate(s, me, n, 'friend', 'friend', rng.int(35, 65));
  }
  s.norse = {
    cls, history: o.history ?? 'historical', region, farm: st.farm, cattle: st.cattle, sheep: st.sheep, stores: st.stores * 5, honour: st.honour, faith: 'old',
    followers: st.followers, feuds: [], raids: 0, voyages: 0, poems: 0, seen: [], news: [],
    ...(cls === 'jarl' ? { ship: { name: `the ${rng.pick(SHIP_NAMES)}`, oars: 30, built: NORSE_START - 5 } } : {}),
    ...(cls === 'smith' && myAge >= 16 ? { craft: { id: 'smith', skill: 30 } } : {}),
  };
  if (myAge >= 16) me.cash = st.silver; else father.cash = st.silver;
  s.norse.stores = st.stores * (household(s, head(s, me)).length + (cls === 'jarl' ? 4 : 0));
  me.trade = myAge < 7 ? 'Child' : myAge < 16 ? 'Working on the farm' : cls === 'smith' ? 'Smith' : cls === 'landless' ? 'Farmhand' : cls === 'jarl' ? 'Jarl’s son or daughter' : 'Farmer';
  if (cls === 'jarl' && myAge >= 16) me.trade = me.gender === 'male' ? 'Jarl’s son' : 'Jarl’s daughter';
  log(s, `I was ${myAge ? `born ${myAge} winters ago` : 'born'} in ${region}, in the time of ${norseKingIn(s.year).name}. ${NORSE_CLASS_NAME[cls]}.`, 'big');
  if (myAge > 0) log(s, `It is the year ${s.year}. I am ${fullName(me)}, ${myAge} winters old.`, 'neutral');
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
function spend(s: GameState, p: Person, g: number, what: string): void { const h = head(s, p); if (h === p) pay(s, p, -g, 'Living', what); else h.cash -= g; }
function purse(s: GameState, p: Person): number { return head(s, p).cash; }

export function raidFor(s: GameState, year = s.year): NorseRaid | undefined {
  const n = NS(s);
  if (n.history === 'historical') return NORSE_RAIDS.find((r) => year >= r.from && year <= r.to && (r.id !== 'greatarmy' || year >= 865));
  const c = n.altRaid?.[year];
  return c ? { id: `alt${year}`, from: year, to: year, target: c === 'monastery' ? 'Ireland' : c === 'isles' ? 'the Western Isles' : 'the Baltic', name: 'A summer’s raiding', card: c, kind: 'raid' } : undefined;
}
export function marketsOpen(s: GameState) { return MARKETS.filter((m) => s.year >= m.from && s.year <= m.to); }

// ------------------------------------------------------------ actions
export interface NorseAction { id: string; label: string; group: string; locked?: string; hint?: string }

export function norseActions(s: GameState, p: Person): NorseAction[] {
  const out: NorseAction[] = [];
  const add = (id: string, label: string, group: string, locked?: string, hint?: string) => out.push({ id, label, group, ...(locked ? { locked } : {}), ...(hint ? { hint } : {}) });
  if (!p.alive) return out;
  const n = NS(s);
  const age = ageOf(s, p);
  if (s.shift?.kind === 'raid') { add('n_continue', 'Back to the voyage', 'Now'); return out; }
  const once = (k: string) => (useCount(s, k) ? 'Done this year.' : undefined);
  const cash = purse(s, p);
  // the Varangian Guard: a different life while it lasts
  if (n.varangian) {
    add('n_guard', 'Serve a year in the emperor’s Guard', 'Miklagard', once('n_guard'), `Gold saved so far: ${money(s, n.varangian.gold)}.`);
    add('n_home', `Sail home with your gold (${money(s, n.varangian.gold)})`, 'Miklagard', n.varangian.years < 2 ? 'Serve at least two years first.' : undefined);
    return out;
  }
  // --- the farm
  const F = 'The farm';
  if (age < 7) add('n_play', 'Play with the other children', F, once('n_play'));
  else {
    if (n.farm > 0) add('n_farm', 'Work the farm hard this year', F, once('n_farm'), `Land for ${n.farm} cows · ${n.cattle} cattle · ${n.sheep} sheep · food for ${Math.max(0, Math.round(n.stores / Math.max(1, household(s, head(s, p)).length + (n.cls === 'jarl' ? 4 : 0))))} months.`);
    else add('n_hire', 'Work as a farmhand for the chieftain', F, once('n_hire') ?? (age < 12 ? 'Too young.' : undefined), 'Your keep, and a little silver.');
    if (n.farm === 0 && age >= 16) add('n_lease', 'Take a farm on lease from the chieftain', F, undefined, 'Land for twelve cows, for a yearly rent.');
    if (age >= 16) {
      add('n_buyland', `Clear new land (${money(s, PRICES.cow * 8)})`, F, cash < PRICES.cow * 8 ? `You need ${money(s, PRICES.cow * 8)}.` : once('n_buyland'), 'Room for five more cows.');
      add('n_cattle', `Buy two cows (${money(s, PRICES.cow * 2)})`, F, cash < PRICES.cow * 2 ? 'You can’t afford them.' : n.cattle >= Math.max(4, n.farm) ? 'Not enough grazing for more.' : undefined);
      if (n.cattle >= 2) add('n_sellcattle', `Sell two cows (+${money(s, PRICES.cow * 2 * 0.8)})`, F);
      add('n_sheep', `Buy ten sheep (${money(s, PRICES.sheep * 10)})`, F, cash < PRICES.sheep * 10 ? 'You can’t afford them.' : undefined);
    }
  }
  // --- craft
  const C = 'Craft';
  if (age >= 12) {
    if (n.craft) add('n_work', `Work at your craft: ${CRAFT_BY_ID[n.craft.id]!.name.toLowerCase()} (skill ${Math.round(n.craft.skill)})`, C, once('n_work'));
    else for (const c of CRAFTS) add(`n_craft:${c.id}`, `Learn a craft: ${c.name.toLowerCase()}`, C, c.id === 'skald' && p.stats.smarts < 50 ? 'You need a quick wit (smarts 50).' : undefined, c.desc);
  }
  // --- the sea
  const S = 'The sea';
  if (age >= 15 && age <= 60) {
    const raid = raidFor(s);
    add('n_raid', raid ? `Go a-viking: ${raid.name}${n.ship ? ` (as captain of ${n.ship.name})` : ''}` : 'No raiding fleet sails this summer', S, !raid ? 'The chieftains are staying home this year.' : once('n_raid') ?? (p.stats.health < 35 ? 'You are too weak to row.' : undefined), raid ? `${raid.target}. Silver, glory — and the chance of a grave far from home.` : undefined);
    for (const m of marketsOpen(s)) add(`n_trade:${m.id}`, `Trading voyage to ${m.name} (${m.where})`, 'Trade', once('n_trade') ?? (cash < 100 ? 'You need at least 100 g of silver to buy goods.' : undefined), `They buy ${m.buys}.`);
    if (!n.ship) add('n_build', `Build your own ship: a 16-oar karve (${money(s, PRICES.karve)})`, S, cash < PRICES.karve ? `You need ${money(s, PRICES.karve)}.` : undefined, 'Lead your own raids and keep the captain’s share.');
    else {
      if (n.ship.oars < 30) add('n_build', `Build a 30-oar longship (${money(s, PRICES.longship)})`, S, cash < PRICES.longship ? `You need ${money(s, PRICES.longship)}.` : undefined);
      add('n_crew', `Take on followers for ${n.ship.name} (${n.followers}/${n.ship.oars})`, S, n.followers >= n.ship.oars ? 'Every oar has a man.' : cash < 100 ? 'You need silver for gifts.' : once('n_crew'), 'Followers want feeding, gifts and glory.');
    }
    if (s.year >= 988 && p.gender === 'male' && age >= 18 && age <= 40) add('n_varangian', 'Go east to join the Varangian Guard in Miklagard', S, n.history === 'historical' || s.year >= 988 ? undefined : 'No one knows the way yet.', 'Years away, paid in gold, guarding the Greek emperor.');
  }
  // --- the Thing & feuds
  const T = 'The Thing & feuds';
  for (const f of n.feuds) {
    const fee = PRICES.wergild * Math.max(1, f.theirDead) * (1 + f.heat / 5);
    add(`n_wergild:${f.with}`, `Pay wergild to end the feud with the ${f.family} (${money(s, Math.round(fee))})`, T, cash < fee ? 'You don’t have enough silver.' : undefined);
    add(`n_thing:${f.with}`, `Take the ${f.family} to the Thing`, T, once(`n_thing:${f.with}`), 'The law, the lawspeaker, and whoever brings more friends.');
    add(`n_revenge:${f.with}`, `Take revenge on the ${f.family}`, T, age < 16 ? 'Too young.' : once(`n_revenge:${f.with}`), 'Honour demands it. So does their next move.');
  }
  // --- family
  const Fa = 'Family';
  if (!p.spouseId && age >= (p.gender === 'female' ? 15 : 18)) add('n_marry', 'Arrange a marriage', Fa, once('n_marry'), p.gender === 'male' ? 'You pay the bride-price; her family sends a dowry.' : 'Your family sends a dowry with you.');
  if (p.spouseId) add('n_divorce', 'Declare a divorce before witnesses', Fa, once('n_divorce'), 'At the bed, and at the door of the house.');
  // --- gods & poetry
  const G = 'Gods & poetry';
  if (n.faith !== 'christian') add('n_blot', 'Hold a blót for the gods', G, once('n_blot') ?? (n.sheep < 1 && n.cattle < 1 ? 'You have nothing to sacrifice.' : undefined), 'Blood on the altar, ale in the hall, and a good year (perhaps).');
  if (n.faith === 'old') add('n_primsign', 'Take the prime-signing (to trade with Christians)', G, undefined, 'The sign of the cross, without the baptism.');
  if (n.faith !== 'christian' && s.year >= 950) add('n_baptise', 'Be baptised a Christian', G, undefined, s.year >= 995 ? 'The king wants it.' : 'A new god, and Christian friends.');
  if (age >= 16) add('n_poem', 'Compose a poem in praise of a king', G, once('n_poem') ?? (p.stats.smarts < 45 && n.craft?.id !== 'skald' ? 'Your verses don’t scan (smarts 45).' : undefined), `In praise of ${norseKingIn(s.year).name}: a good poem earns a gold ring; a bad one, a grudge.`);
  // --- go west
  const W = 'Go west';
  if (age >= 16 && n.region !== 'Iceland' && n.region !== 'Greenland' && (n.history === 'alternate' || s.year >= 874)) add('n_iceland', `Settle in Iceland (${money(s, PRICES.landIceland)} for the passage)`, W, cash < PRICES.landIceland ? 'You can’t afford the passage.' : once('n_iceland'), 'Free land for the taking — and no king.');
  if (age >= 16 && n.region === 'Iceland' && (n.history === 'alternate' || s.year >= 986)) add('n_greenland', 'Sail with the settlers to Greenland', W, once('n_greenland'), 'Even more land. Even more ice.');
  if (age >= 16 && (n.region === 'Greenland' || n.region === 'Iceland') && s.year >= 1000 && s.year <= 1025) add('n_vinland', 'Join an expedition to Vinland', W, once('n_raid') ? 'You have already been at sea this summer.' : once('n_vinland'), 'Timber, grapes and Skrælings.');
  return out;
}

export function norseAct(s: GameState, p: Person, id: string): string {
  const a = norseActions(s, p).find((x) => x.id === id);
  if (!a) return 'You can’t do that now.';
  if (a.locked) return a.locked;
  const n = NS(s);
  const rng = R(s);
  const [verb, arg] = id.split(':');
  switch (verb) {
    case 'n_continue': return 'RAID';
    case 'n_play': use(s, 'n_play'); stat(p, 'happiness', 4); ext(p, 'fitness', 1); return rng.pick(['You played at Vikings with wooden swords and a boat made of a trough.', 'Knattleikr on the frozen lake. You lost a tooth and won the game.', 'You followed the shepherds up to the summer pastures.']);
    case 'n_farm': use(s, 'n_farm'); stat(p, 'health', -2); ext(p, 'fitness', 2); return rng.pick(['Haymaking from dawn to dusk under the midnight sun. The barns will be full.', 'You dug new drains in the home-field and mended every fence.', 'You took the cattle up to the shieling and made cheese all summer.']);
    case 'n_lease': n.farm = 12; n.leased = true; n.cattle = Math.max(n.cattle, 2); n.sheep = Math.max(n.sheep, 6); p.trade = 'Tenant farmer'; log(s, 'I took a farm on lease from the chieftain.', 'good'); return 'A turf house, a home-field and summer grazing in the hills. The rent is due every autumn — the chieftain lent you two cows and some sheep to start.';
    case 'n_hire': use(s, 'n_hire'); stat(p, 'health', -2); p.flags.hired = s.year; return 'A year of hay, peat and herding for the chieftain. You eat at his table.';
    case 'n_buyland': use(s, 'n_buyland'); spend(s, p, PRICES.cow * 8, 'Clearing new land'); n.farm += 5; return 'You cleared birch scrub and burned it, and fenced the new field.';
    case 'n_cattle': spend(s, p, PRICES.cow * 2, 'Two cows'); n.cattle += 2; return 'Two good milk cows.';
    case 'n_sellcattle': n.cattle -= 2; pay(s, head(s, p), Math.round(PRICES.cow * 2 * 0.8), 'Farm', 'Sold two cows'); return 'You sold two cows at the market.';
    case 'n_sheep': spend(s, p, PRICES.sheep * 10, 'Ten sheep'); n.sheep += 10; return 'Ten short-tailed sheep with fleeces for weaving.';
    case 'n_craft': { const c = CRAFT_BY_ID[arg!]!; n.craft = { id: c.id, skill: 10 }; p.trade = c.name; log(s, `I began to learn the craft of a ${c.name.toLowerCase()}.`, 'neutral'); return c.desc; }
    case 'n_work': use(s, 'n_work'); n.craft!.skill = clamp(n.craft!.skill + 4); p.flags.crafted = s.year; return 'A year at the forge, the bench or the loom. Your hands are surer.';
    case 'n_raid': return startVoyage(s, p, 'viking');
    case 'n_trade': return startVoyage(s, p, 'trader', arg);
    case 'n_vinland': use(s, 'n_vinland'); return startVoyage(s, p, 'viking', undefined, 'vinland');
    case 'n_build': {
      const big = !!n.ship;
      spend(s, p, big ? PRICES.longship : PRICES.karve, big ? 'A longship' : 'A karve');
      n.ship = { name: big ? n.ship!.name : `the ${rng.pick(SHIP_NAMES)}`, oars: big ? 30 : 16, built: s.year };
      n.honour = clamp(n.honour + (big ? 8 : 4));
      log(s, big ? `I had a thirty-oar longship built: ${n.ship.name}.` : `I had my own ship built: ${n.ship.name}, sixteen oars.`, 'big');
      addFact(s, p.id, 'ship', `owned the ship ${n.ship.name}`, true, [], 5);
      return big ? 'Oak planks, iron rivets, a dragon on the prow. Men will want to row for you now.' : 'A sixteen-oar karve, clinker-built, with a striped sail your household wove.';
    }
    case 'n_crew': {
      use(s, 'n_crew');
      const k = Math.min(n.ship!.oars - n.followers, rng.int(3, 8) + Math.round(n.honour / 15));
      spend(s, p, k * 15, 'Gifts to new followers');
      n.followers += k;
      return `${k} men swore to follow you. You gave each an arm-ring.`;
    }
    case 'n_varangian': {
      n.varangian = { since: s.year, years: 0, gold: 0 };
      p.trade = 'Varangian guardsman';
      log(s, 'I went east down the rivers of the Rus to Miklagard, and swore an oath to the Greek emperor.', 'big');
      addFact(s, p.id, 'east', 'served in the Varangian Guard', true, [], 6);
      return 'Down the Dnieper past the rapids, across the Black Sea, and into the greatest city in the world. You are a guardsman of the emperor.';
    }
    case 'n_guard': use(s, 'n_guard'); return startVoyage(s, p, 'varangian');
    case 'n_home': {
      const g = n.varangian!.gold;
      pay(s, p, g, 'War', 'Gold from Miklagard');
      n.honour = clamp(n.honour + 10);
      delete n.varangian;
      p.flags.miklagard = 1;
      p.trade = 'Home from Miklagard';
      log(s, `I came home from Miklagard with ${money(s, g)} and stories nobody believes.`, 'big');
      return `You came home in silks with ${money(s, g)} in gold and silver.`;
    }
    case 'n_wergild': {
      const f = n.feuds.find((x) => x.with === arg)!;
      const fee = Math.round(PRICES.wergild * Math.max(1, f.theirDead) * (1 + f.heat / 5));
      spend(s, p, fee, `Wergild to the ${f.family}`);
      n.feuds = n.feuds.filter((x) => x !== f);
      n.honour = clamp(n.honour + 3);
      log(s, `I paid wergild and the feud with the ${f.family} is settled.`, 'good');
      return `You paid ${money(s, fee)} before witnesses. Hands were shaken. Nobody has forgotten.`;
    }
    case 'n_thing': {
      use(s, `n_thing:${arg}`);
      const f = n.feuds.find((x) => x.with === arg)!;
      const win = rng.chance(clamp(0.35 + (n.honour - 40) / 120 + (p.stats.smarts - 50) / 200 + (f.ourDead - f.theirDead) * 0.1, 0.1, 0.85));
      if (win) {
        const fee = Math.round(PRICES.wergild * Math.max(1, f.ourDead) * 0.8);
        pay(s, head(s, p), fee, 'Law', `Compensation from the ${f.family}`);
        n.feuds = n.feuds.filter((x) => x !== f);
        n.honour = clamp(n.honour + 6);
        log(s, `At the Thing the law went my way. The ${f.family} paid compensation.`, 'good');
        return `The lawspeaker recited the law and the judges found for you. The ${f.family} paid ${money(s, fee)} and the feud is over.`;
      }
      n.honour = clamp(n.honour - 4);
      f.heat = Math.min(5, f.heat + 1);
      if (f.theirDead > f.ourDead && rng.chance(0.4)) { n.outlaw = s.year + 3; log(s, 'The Thing outlawed me for three years for the killing.', 'bad'); return 'The judges found against you. You are outlawed for three years: anyone may kill you without paying for it. You had better go abroad.'; }
      return 'The other side brought more friends to the Thing. The case went against you, and the feud goes on.';
    }
    case 'n_revenge': {
      use(s, `n_revenge:${arg}`);
      const f = n.feuds.find((x) => x.with === arg)!;
      const win = rng.chance(clamp(0.45 + (p.ext.fitness - 50) / 150 + n.followers / 100 + (p.skills.arms ?? 0) / 200, 0.15, 0.85));
      f.heat = Math.min(5, f.heat + 1);
      if (win) {
        f.theirDead += 1;
        n.honour = clamp(n.honour + 5);
        const foe = person(s, f.with);
        if (foe?.alive && rng.chance(0.5)) { foe.alive = false; foe.deathYear = s.year; foe.deathCause = `Killed by ${fullName(p)} in a feud`; }
        log(s, `I took revenge on the ${f.family}.`, 'big');
        return 'You caught them at the hay-meadow with your kinsmen. Blood for blood. You declared the killing at the next farm, as the law requires.';
      }
      stat(p, 'health', -rng.int(10, 30));
      f.ourDead += rng.chance(0.3) ? 1 : 0;
      if (p.stats.health <= 0 && !survivesAll(s, p)) { playerDies(s, `Killed in a feud with the ${f.family}`); return 'They were waiting for you.'; }
      return 'They were ready for you. You got away, wounded, and the feud is hotter than ever.';
    }
    case 'n_marry': return arrangeMarriage(s, p);
    case 'n_divorce': {
      use(s, 'n_divorce');
      const sp = person(s, p.spouseId)!;
      sp.spouseId = undefined; p.spouseId = undefined;
      if (p.rels[sp.id]) p.rels[sp.id]!.kind = 'ex';
      if (sp.rels[p.id]) sp.rels[p.id]!.kind = 'ex';
      log(s, `I declared myself divorced from ${fullName(sp)} before witnesses.`, 'bad');
      return 'Before witnesses at the bed and at the door. It is done; the dowry goes back with her.';
    }
    case 'n_blot': {
      use(s, 'n_blot');
      if (n.cattle > 2) n.cattle -= 1; else n.sheep = Math.max(0, n.sheep - 1);
      n.honour = clamp(n.honour + 2); stat(p, 'happiness', 4);
      p.flags.blot = s.year;
      return rng.pick(['Blood sprinkled on the altar and the walls, horse-meat in the cauldron, toasts to Odin and Frey.', 'A winter-nights sacrifice for a good season. Everyone came.', 'The goði read the omens: a good year, he said, if the weather allows.']);
    }
    case 'n_primsign': n.faith = 'primsigned'; return 'A priest made the sign of the cross over you. Christian merchants will deal with you now; your old friends pretend not to have noticed.';
    case 'n_baptise': { n.faith = 'christian'; n.honour = clamp(n.honour + (s.year >= 995 ? 4 : -2)); log(s, 'I was baptised in the river.', 'big'); return 'Down into the cold water and up again a Christian, in a white robe you must wear for a week.'; }
    case 'n_poem': {
      use(s, 'n_poem');
      const skill = p.stats.smarts + (n.craft?.id === 'skald' ? n.craft.skill / 2 : 0);
      if (rng.chance(clamp(0.25 + (skill - 50) / 80, 0.1, 0.9))) {
        const ring = rng.int(100, 400) + (n.craft?.id === 'skald' ? Math.round(n.craft.skill * 4) : 0);
        pay(s, head(s, p), ring, 'Gifts', 'A gold ring for a poem');
        n.poems += 1; p.flags.poems = (p.flags.poems ?? 0) + 1; n.honour = clamp(n.honour + 4); ext(p, 'fame', 3);
        log(s, `I recited a drápa for ${norseKingIn(s.year).name} and he gave me a gold ring.`, 'good');
        return `Twenty strophes, every one in perfect dróttkvætt. ${norseKingIn(s.year).name} took a ring worth ${money(s, ring)} from his own arm and gave it to you.`;
      }
      n.honour = clamp(n.honour - 2);
      return 'The kennings were muddled and the alliteration limped. The king yawned.';
    }
    case 'n_iceland': return emigrate(s, p, 'Iceland');
    case 'n_greenland': return emigrate(s, p, 'Greenland');
  }
  return 'Nothing happened.';
}

function arrangeMarriage(s: GameState, p: Person): string {
  use(s, 'n_marry');
  const n = NS(s);
  const rng = R(s);
  const g: Gender = p.gender === 'male' ? 'female' : 'male';
  const age = ageOf(s, p);
  const sp = birth(s, { birthYear: s.year - (g === 'female' ? rng.int(Math.max(15, age - 12), Math.max(16, age - 2)) : rng.int(age + 1, age + 12)), gender: g, city: n.region });
  sp.trade = g === 'female' ? 'Mistress of the farm' : 'Farmer'; sp.sig = true; sp.flags.keep = 1;
  relate(s, p, sp, 'spouse', 'spouse', rng.int(40, 75), rng.int(40, 75));
  p.spouseId = sp.id; sp.spouseId = p.id;
  const scale = n.cls === 'jarl' ? 10 : n.cls === 'landless' ? 0.3 : 1;
  if (p.gender === 'male') { const mundr = Math.round(rng.int(100, 300) * scale); const dowry = Math.round(rng.int(80, 250) * scale); spend(s, p, Math.min(mundr, Math.max(0, purse(s, p))), 'Bride-price'); pay(s, head(s, p), dowry, 'Family', 'Dowry'); }
  log(s, `I married ${fullName(sp)}. The wedding feast lasted a week.`, 'big');
  return `The families met, the price was agreed, and the wedding ale was drunk for a week. ${fullName(sp)} holds the keys of the house now.`;
}

function emigrate(s: GameState, p: Person, where: 'Iceland' | 'Greenland'): string {
  const n = NS(s);
  const rng = R(s);
  use(s, where === 'Iceland' ? 'n_iceland' : 'n_greenland');
  if (where === 'Iceland') spend(s, p, PRICES.landIceland, 'Passage to Iceland');
  if (rng.chance(0.06) && !survivesAll(s, p)) { playerDies(s, `Lost at sea on the way to ${where}`); return 'The ship never arrived.'; }
  n.region = where;
  n.farm = Math.max(n.farm, where === 'Iceland' ? 40 : 30) + (s.year < 900 ? 20 : 0);
  n.cattle = Math.max(2, Math.round(n.cattle / 2)); n.sheep = Math.max(4, Math.round(n.sheep / 2));
  const left = n.feuds.length; n.feuds = []; delete n.outlaw; delete n.leased;
  for (const id of household(s, p).map((x) => x.id)) { const x = person(s, id); if (x) x.city = where; }
  p.city = where;
  n.honour = clamp(n.honour + 3);
  p.flags.settled = 1;
  log(s, `I took ship with my household for ${where} and claimed land there.`, 'big');
  addFact(s, p.id, 'settler', `settled in ${where}`, true, [], 6);
  return where === 'Iceland' ? `Seven days across the open sea. You threw your high-seat pillars overboard and claimed the land where they washed up — a whole valley, with a river full of salmon.${left ? ' Your feuds stayed behind in Norway.' : ''}` : 'Ice in the fjords, then green slopes beyond. You built a turf house below the glacier.';
}

// ------------------------------------------------------------ voyages: raids, trade, the Guard
function startVoyage(s: GameState, p: Person, role: 'viking' | 'trader' | 'varangian', market?: string, special?: string): string {
  const n = NS(s);
  const rng = R(s);
  const raid = raidFor(s);
  if (role === 'viking' && !special) use(s, 'n_raid');
  if (role === 'trader') use(s, 'n_trade');
  const pick = (deck: string, taken: string[]) => { const pool = deckCards(s, deck).filter((c) => !taken.includes(c.id)); return pool.length ? rng.pick(pool).id : undefined; };
  let decks: string[];
  let name: string;
  let where: string;
  let stake = 0;
  const cards: string[] = [];
  if (role === 'trader') {
    const m = MARKETS.find((x) => x.id === market)!;
    stake = Math.min(purse(s, p), Math.max(100, Math.round(purse(s, p) * 0.5)));
    spend(s, p, stake, `Goods for ${m.name}`);
    decks = ['vik_sea', 'vik_trade', 'vik_trade', 'vik_sea'];
    name = `A trading voyage to ${m.name}`; where = m.name;
  } else if (role === 'varangian') {
    decks = ['vik_guard', 'vik_guard', 'vik_named'];
    name = 'A year in the Varangian Guard'; where = 'Miklagard';
  } else {
    decks = ['vik_sea', 'vik_raid', 'vik_raid', 'vik_named', 'vik_after'];
    name = special === 'vinland' ? 'The voyage to Vinland' : raid!.name; where = special === 'vinland' ? 'Vinland' : raid!.target;
  }
  for (const d of decks) {
    let id: string | undefined;
    if (d === 'vik_named') id = special ? `vik_named.${special}` : role === 'varangian' ? `vik_named.${s.year >= 1030 ? 'sicily' : 'kleidion'}` : `vik_named.${raid!.card}`;
    else id = pick(d, cards);
    if (id) cards.push(id);
  }
  const names = shiftNames(s, p);
  const chief = p.rels ? Object.keys(p.rels).map((id) => person(s, id)).find((x) => x && p.rels[x.id]?.kind === 'boss') : undefined;
  names.boss = n.ship && role === 'viking' ? 'you, the captain' : chief ? chief.first : 'the captain';
  const captain = !!n.ship && role === 'viking';
  s.shift = {
    kind: 'raid', track: role, decks, cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + n.raids * 3 + (p.skills.arms ?? 0) / 2 + (captain ? 10 : 0) + n.followers / 4)),
    camp: { id: `${role}${s.year}`, name, where, days: 0, kind: role, won: true, role, how: 'volunteer', valour: 0, plunder: 0, ransom: 0, ...(stake ? { stake } : {}), ...(captain ? { captain } : {}) },
  };
  return 'RAID';
}

function finishVoyage(s: GameState, p: Person, sh: ActiveShift): string {
  const camp = sh.camp!;
  const n = NS(s);
  const rng = R(s);
  if (camp.fell || p.stats.health <= 0) {
    if (survivesAll(s, p)) p.stats.health = Math.max(15, p.stats.health);
    else {
      playerDies(s, camp.role === 'trader' ? `Lost at sea on the way to ${camp.where}` : `Fell in battle in ${camp.where}`);
      return camp.role === 'trader' ? 'The ship went down with all hands.' : 'You fell with your axe in your hand. The Valkyries chose you; your shipmates say you are drinking in Valhalla tonight.';
    }
  }
  const lines: string[] = [];
  if (camp.role === 'trader') {
    const m = MARKETS.find((x) => camp.name.endsWith(x.name));
    const margin = (m?.margin ?? 0.3) * (n.faith === 'old' ? 0.85 : 1);
    const back = Math.round((camp.stake ?? 0) * (1 + margin * (0.3 + sh.ok / Math.max(1, sh.cards.length))));
    pay(s, head(s, p), back, 'Trade', `Proceeds of ${camp.name}`);
    n.voyages += 1;
    lines.push(`You sold your cargo and came home with ${money(s, back)} (you put in ${money(s, camp.stake ?? 0)}).${n.faith === 'old' ? ' Christian merchants gave you worse prices — the prime-signing would help.' : ''}`);
    p.flags.voyages = (p.flags.voyages ?? 0) + 1;
    return [`Home from ${camp.where}.`, ...lines].join(' ');
  }
  if (camp.role === 'varangian') {
    const v = n.varangian!;
    v.years += 1;
    v.gold += rng.int(500, 900) + camp.plunder * rng.int(200, 500);
    n.honour = clamp(n.honour + Math.min(4, camp.valour));
    return `Another year in the emperor’s service. Your savings in Miklagard: ${money(s, v.gold)}.`;
  }
  // a raid
  n.raids += 1;
  p.flags.raids = (p.flags.raids ?? 0) + 1;
  const share = camp.captain ? 2.5 + n.followers / 20 : 1;
  const loot = Math.round((camp.plunder * rng.int(60, 180) + rng.int(10, 60)) * share);
  if (loot > 0) pay(s, head(s, p), loot, 'War', `Plunder from ${camp.where}`);
  lines.push(`Your share came to ${money(s, loot)}.`);
  const raid = raidFor(s);
  if (n.history === 'historical' && raid?.target === 'England' && [991, 994, 1002, 1007, 1012, 1013, 1016].includes(s.year)) { const geld = rng.int(150, 500); pay(s, head(s, p), geld, 'War', 'Your part of the Danegeld'); lines.push(`And your part of the English Danegeld: ${money(s, geld)}.`); }
  n.honour = clamp(n.honour + Math.min(8, camp.valour * 2));
  if (camp.valour >= 3) { ext(p, 'fame', 2); lines.push('The skalds are making verses about what you did.'); }
  p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 3);
  if (camp.captain && n.followers > 0) { const lost = rng.int(0, Math.max(1, Math.round(n.followers / 8))); n.followers -= lost; if (lost) lines.push(`${lost} of your men did not come home.`); }
  log(s, `I came home from ${camp.where} with ${money(s, loot)} of plunder.`, 'good');
  return [`The ships came home to the fjord.`, ...lines].join(' ');
}
SHIFT_HOOKS.raid = finishVoyage;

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
export function norseYear(s: GameState): string[] {
  const p = player(s);
  if (!p.alive) return [];
  const n = NS(s);
  if (s.shift) autoShift(s);
  if (!p.alive) return n.news;
  if (n.varangian && !useCount(s, 'n_guard')) { startVoyage(s, p, 'varangian'); autoShift(s); if (!p.alive) return n.news; }
  const accounts = yearFarm(s, p);
  snapshot(s, s.year % 10 === 9 ? 'decade' : 'year', `New year ${s.year + 1}`);
  s.prevUse = s.yearUse; s.yearUse = {};
  s.year += 1;
  s.journal.push({ year: s.year, age: ageOf(s, p), lines: [] });
  n.news = accounts ? [accounts] : [];
  if (n.history === 'alternate') rollAlt(s);
  people(s, p);
  if (!p.alive) return n.news;
  chronicle(s, p);
  feuds(s, p);
  if (!p.alive) return n.news;
  if (n.outlaw && n.outlaw < s.year) { delete n.outlaw; news(s, 'My outlawry is over. I may come home.', 'good'); }
  milestones(s, p);
  rollEraEvents(s);
  checkAchievements(s);
  return n.news;
}
function news(s: GameState, t: string, tone: 'good' | 'bad' | 'neutral' | 'big' = 'neutral'): void { log(s, t, tone); NS(s).news.push(t); }

function yearFarm(s: GameState, p: Person): string {
  const n = NS(s);
  const rng = R(s);
  const h = head(s, p);
  const hh = household(s, h).length + (n.cls === 'jarl' ? 4 : 0); // a jarl feeds his household men too
  const weather = n.famine ? 0.45 : clamp(rng.normal(1, 0.18), 0.55, 1.35) * (n.region === 'Greenland' ? 0.8 : n.region === 'Iceland' ? 0.9 : 1);
  const worked = useCount(s, 'n_farm') > 0;
  const crop = Math.round((n.farm * 2 + n.cattle * 2 + n.sheep * 0.4) * weather * (worked ? 1.3 : 1));
  const need = hh * 12 + (n.varangian ? -12 : 0);
  n.stores += crop - need;
  const notes: string[] = [];
  if (p.flags.hired === s.year) { n.stores += 12; pay(s, h, 60, 'Work', 'A farmhand’s wage'); }
  if (n.craft && ageOf(s, p) >= 12) { const c = CRAFT_BY_ID[n.craft.id]!; const g = Math.round(c.pay * (0.4 + n.craft.skill / 80) * (p.flags.crafted === s.year ? 1.25 : 1) * (ageOf(s, p) < 16 ? 0.4 : 1)); pay(s, h, g, 'Work', `${c.name}’s earnings`); n.craft.skill = clamp(n.craft.skill + 2); }
  // followers want feeding and gifts
  if (n.followers > 0) { const cost = n.followers * 40; if (h.cash >= cost) pay(s, h, -cost, 'Living', 'Feeding and gifting your followers'); else { const left = Math.ceil(n.followers / 3); n.followers -= left; notes.push(`${left} of your followers left you — you could not feed them.`); } }
  if (n.leased) { const rent = Math.min(Math.max(0, h.cash), 40); if (rent > 0) pay(s, h, -rent, 'Rent', 'Rent for the leased farm'); else n.stores -= 12; }
  // the king’s tax (after Hafrsfjord)
  if (n.history === 'historical' && s.year >= 872 && n.region !== 'Iceland' && n.region !== 'Greenland' && n.farm > 0) { const tax = Math.round(Math.max(0, h.cash) * 0.04); if (tax > 0) pay(s, h, -tax, 'Tax', `${norseKingIn(s.year).name}’s tax`); }
  // short of food: buy it, or go hungry
  if (n.stores < 0) {
    const buy = Math.min(-n.stores, Math.floor(Math.max(0, h.cash) / PRICES.food));
    if (buy > 0) { pay(s, h, -buy * PRICES.food, 'Living', 'Grain and dried fish bought for the winter'); n.stores += buy; }
    if (n.stores < 0) {
      notes.push('The stores ran out before spring. We ate seaweed and bark bread, and slaughtered the breeding stock.');
      for (const x of household(s, h)) stat(x, 'health', -15);
      n.cattle = Math.max(0, n.cattle - Math.ceil(-n.stores / 10)); n.stores = 0;
    }
  } else if (n.stores > hh * 18) { const sell = n.stores - hh * 18; pay(s, h, Math.round(sell * PRICES.food * 0.5), 'Farm', 'Surplus butter, cheese and wool sold'); n.stores -= sell; }
  // the herds grow (as far as the grazing allows)
  if (!n.famine) { n.cattle = Math.min(Math.max(n.cattle, n.farm), n.cattle + Math.round(n.cattle * rng.float(0.05, 0.2))); n.sheep = Math.min(n.farm * 6 + 10, n.sheep + Math.round(n.sheep * rng.float(0.1, 0.3))); }
  if (n.famine) n.famine -= 1;
  for (const t of notes) log(s, t, 'bad');
  return [`${s.year}: the harvest was ${weather < 0.75 ? 'poor' : weather > 1.15 ? 'good' : 'fair'}; food for ${Math.max(0, Math.round(n.stores / Math.max(1, hh)))} months is in store.`, ...notes].join(' ');
}

function people(s: GameState, p: Person): void {
  const n = NS(s);
  const rng = R(s);
  const hunger = n.famine ? 1.6 : 1;
  for (const o of Object.values(s.people)) {
    if (!o.alive || o.id === p.id || o.country !== NORSE_C) continue;
    const a = ageOf(s, o);
    const q = (a < 1 ? 0.15 : a < 5 ? 0.035 : a < 15 ? 0.008 : 0.011 * Math.exp(0.055 * (a - 20))) * hunger;
    const fam = p.rels[o.id] && ['parent', 'child', 'spouse', 'sibling'].includes(p.rels[o.id]!.kind);
    if (rng.chance(Math.min(0.6, q)) && !(fam && cheatOn(s, 'protectFamily'))) {
      o.alive = false; o.deathYear = s.year;
      o.deathCause = a < 5 ? 'A childhood sickness' : a > 60 ? 'Old age' : rng.pick(['A fever', 'Drowned while fishing', 'An accident with a horse', 'Childbirth', 'A winter sickness']);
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
    const kid = birth(s, { birthYear: s.year, parents: [father, mother], city: n.region });
    kid.sig = true; kid.trade = 'Child'; kid.flags.keep = 1;
    relate(s, p, kid, 'child', 'parent', 90, 90);
    relate(s, sp, kid, 'child', 'parent', 90, 90);
    news(s, `${kid.first} ${kid.last} was born. ${father.first} lifted the baby from the floor and sprinkled it with water: a name, and a place in the family.`, 'big');
    if (mother === p && !survivesAll(s, p) && rng.chance(0.015)) { playerDies(s, 'Childbirth'); return; }
  }
  const age = ageOf(s, p);
  applyYearCheats(s, p);
  stat(p, 'health', ((86 - Math.max(0, age - 25) * 0.9) - p.stats.health) * 0.25);
  if (age > 30) stat(p, 'looks', -rng.float(0, 1.2));
  const q = (age < 1 ? 0.08 : age < 5 ? 0.02 : age < 15 ? 0.006 : 0.01 * Math.exp(0.055 * (age - 20))) * clamp(Math.exp((60 - p.stats.health) / 25), 0.4, 6) * hunger;
  if (!survivesAll(s, p) && (p.stats.health <= 0 || rng.chance(Math.min(0.6, q)))) { playerDies(s, age > 60 ? 'Old age — in bed, not in battle' : rng.pick(['A fever', 'A winter sickness', 'Drowned while fishing', 'A wound that went bad'])); return; }
  if (survivesAll(s, p) && p.stats.health <= 0) p.stats.health = 1;
}

function chronicle(s: GameState, p: Person): void {
  const n = NS(s);
  if (n.history !== 'historical') return;
  const rng = R(s);
  for (const c of NORSE_CHRONICLE) {
    if (c.y !== s.year || n.seen.includes(c.id)) continue;
    n.seen.push(c.id);
    news(s, c.text, c.tone);
    if (c.fx === 'famine') n.famine = 1;
    if (c.fx === 'convert' && n.faith === 'old' && n.region !== 'Iceland' && n.region !== 'Greenland' && ageOf(s, p) >= 16) {
      if (rng.chance(0.5)) { n.faith = 'christian'; news(s, 'The king’s men came to our district. Everyone was baptised in the river, like it or not.', 'bad'); }
      else { const fine = Math.round(Math.max(0, p.cash) * 0.2); pay(s, p, -fine, 'Tax', 'The king’s fine for keeping the old gods'); n.honour = clamp(n.honour - 3); news(s, `I would not be baptised. The king took ${money(s, fine)} and burned our temple.`, 'bad'); }
    }
  }
}

function rollAlt(s: GameState): void {
  const n = NS(s);
  const rng = R(s);
  n.altRaid ??= {};
  if (rng.chance(0.6)) n.altRaid[s.year] = rng.pick(ALT_RAID_CARDS);
  if (rng.chance(0.05)) { n.famine = 1; news(s, 'A terrible winter: the fjords froze and the spring never came.', 'bad'); }
  for (const k of Object.keys(n.altRaid)) if (Number(k) < s.year - 3) delete n.altRaid[Number(k)];
}

function feuds(s: GameState, p: Person): void {
  const n = NS(s);
  const rng = R(s);
  if (ageOf(s, p) < 16) return;
  // old grudges, new insults
  if (n.feuds.length < 2 && rng.chance(0.05 + (n.honour > 70 ? 0.03 : 0))) {
    const foe = birth(s, { birthYear: s.year - rng.int(25, 50), gender: 'male', city: n.region });
    foe.trade = 'Farmer'; foe.sig = true; foe.flags.keep = 1;
    const family = `${foe.first}’s kin`;
    relate(s, p, foe, 'rival', 'rival', 5, 5);
    n.feuds.push({ with: foe.id, family, since: s.year, heat: 1, theirDead: 0, ourDead: 0 });
    news(s, rng.pick([`${fullName(foe)}’s sheep were grazing on our land again. Words were said at the Thing, then blows. We have a feud with ${family}.`, `${fullName(foe)} called my father a coward at a wedding feast. It cannot be let stand: a feud with ${family}.`, `A horse-fight between our stallion and ${foe.first}’s ended in a brawl. Now there is a feud with ${family}.`]), 'bad');
  }
  // an outlaw at home may be killed by anyone, and someone usually tries
  if (n.outlaw && n.outlaw >= s.year && REGIONS.includes(n.region) && !n.varangian && rng.chance(0.15)) {
    stat(p, 'health', -rng.int(10, 30));
    news(s, 'Men came for me in the night — an outlaw’s head is worth something. I got away into the hills.', 'bad');
    if (p.stats.health <= 0 && !survivesAll(s, p)) { playerDies(s, 'Killed as an outlaw'); return; }
  }
  for (const f of n.feuds) {
    if (!rng.chance(0.12 * f.heat)) continue;
    const hurt = rng.int(8, 25);
    stat(p, 'health', -hurt);
    f.ourDead += rng.chance(0.25) ? 1 : 0;
    f.heat = Math.min(5, f.heat + 1);
    news(s, `${f.family} ambushed me on the road home from the Thing.`, 'bad');
    if (p.stats.health <= 0 && !survivesAll(s, p)) { playerDies(s, `Killed in a feud with ${f.family}`); return; }
  }
}

function milestones(s: GameState, p: Person): void {
  const n = NS(s);
  const age = ageOf(s, p);
  if (age === 12 && !n.craft && n.cls !== 'jarl') p.trade = 'Working on the farm';
  if (age === 16 && p.trade === 'Working on the farm') p.trade = n.farm ? 'Farmer' : 'Farmhand';
}

/** Plain numbers for the Hall screen. */
export function norseView(s: GameState) {
  const n = NS(s);
  const p = player(s);
  const hh = household(s, head(s, p)).length + (n.cls === 'jarl' ? 4 : 0);
  return {
    year: String(s.year), king: norseKingIn(s.year).name, cls: NORSE_CLASS_NAME[n.cls], region: n.region,
    farm: n.farm, cattle: n.cattle, sheep: n.sheep, months: Math.max(0, Math.round(n.stores / Math.max(1, hh))),
    honour: Math.round(n.honour), faith: n.faith === 'old' ? 'The old gods' : n.faith === 'primsigned' ? 'Prime-signed' : 'Christian',
    ship: n.ship, followers: n.followers, craft: n.craft ? { ...n.craft, name: CRAFT_BY_ID[n.craft.id]!.name } : undefined,
    feuds: n.feuds, outlaw: n.outlaw && n.outlaw >= s.year ? n.outlaw : undefined, varangian: n.varangian,
    raids: n.raids, voyages: n.voyages, poems: n.poems, news: n.news, raid: raidFor(s), purse: purse(s, p),
  };
}

export function norseHeir(s: GameState, h: Person): void {
  const n = NS(s);
  delete n.varangian;
  n.feuds = n.feuds.map((f): NorseFeud => ({ ...f, heat: Math.max(1, f.heat - 1) }));
  h.trade = ageOf(s, h) < 16 ? 'Child' : n.farm ? 'Farmer' : 'Farmhand';
}
ERA_HOOKS.norseHeir = norseHeir;
export const MARK_G = MARK;
