// Zoos and museums as places you run: animals with welfare, enclosures,
// breeding programmes, escapes and inspections; museums with real pieces —
// including your own collectibles, moved onto display — temporary shows,
// fakes, thefts and loans; and days on the job played as situations.
import { clamp } from './rng.js';
import type { GameState, Person, Business, ActiveShift, ZooState, MuseumState, ZooGroup } from './types.js';
import { R, log, stat, ext, price, pay, money, newId, use, useCount, ageOf } from './core.js';
import { move, ownedBy, def, resaleValue, itemName } from './items.js';
import { homePlace } from './places.js';
import { SHIFT_CARDS } from '../content/shifts.js';
import { shiftNames, SHIFT_HOOKS, SHIFT_FX } from './shifts.js';
import { SPECIES, SPECIES_BY_ID, LEGACY_ANIMALS, EXHIBITIONS, EXHIBITION_BY_ID, MARKET_PIECES } from '../content/venues.js';
import { INDUSTRY_BY_ID } from '../content/business.js';
import { opsActions, opsAct, opsYear, hotelOf, airlineOf } from './operations.js';

const COLD = new Set(['gb', 'ie', 'ca', 'ru', 'se', 'no', 'fi', 'dk', 'de', 'nl', 'be', 'pl', 'ch', 'at', 'is', 'cz', 'us', 'kr', 'jp', 'cn']);
const DISPLAYABLE = new Set(['collectible', 'art', 'jewellery', 'coin', 'book']);
export const VENUE_DAYS_PER_YEAR = 3;

const special = (b: Business) => INDUSTRY_BY_ID[b.industry]?.special;
const ownerOf = (s: GameState, b: Business) => s.people[b.ownerId];
const usd = (s: GameState, b: Business, n: number) => price(s, ownerOf(s, b)?.country ?? 'us', n);

/** The zoo’s animals (older saves kept only a list of names). */
export function zooOf(s: GameState, b: Business): ZooState | undefined {
  if (special(b) !== 'zoo') return undefined;
  if (!b.zoo) {
    const animals: ZooGroup[] = [];
    for (const name of b.collection) {
      const sp = SPECIES_BY_ID[LEGACY_ANIMALS[name] ?? ''] ?? SPECIES.find((x) => x.name === name);
      if (sp && !animals.some((a) => a.sp === sp.id)) animals.push({ sp: sp.id, n: sp.group, welfare: 60, enclosure: 50, breeding: false, since: b.founded, born: 0 });
    }
    b.zoo = { animals, security: 40, vets: false, visitors: 0, escapes: 0, births: 0, deaths: 0, conservation: 0 };
  }
  return b.zoo;
}
/** The museum’s pieces (older saves kept only a list of names). */
export function museumOf(s: GameState, b: Business): MuseumState | undefined {
  if (special(b) !== 'museum') return undefined;
  if (!b.museum) b.museum = { pieces: b.collection.map((name, i) => ({ id: `mp${i}`, name, value: usd(s, b, 100000), since: b.founded })), security: 40, conservation: 40, visitors: 0, thefts: 0 };
  return b.museum;
}
function syncCollection(b: Business): void {
  if (b.zoo) b.collection = b.zoo.animals.map((a) => SPECIES_BY_ID[a.sp]?.name ?? a.sp);
  if (b.museum) b.collection = b.museum.pieces.filter((x) => !x.exposed).map((x) => x.name);
}

// ------------------------------------------------------------ decisions
export interface VenueAction { id: string; label: string; group: string; detail?: string; locked?: string; hint?: string }

export function venueActions(s: GameState, p: Person, b: Business): VenueAction[] {
  const out: VenueAction[] = [];
  if (b.closed || b.ownerId !== p.id) return out;
  const fund = (c: number) => (b.cash + p.cash < c ? `Costs ${money(s, c)} — not enough in the business or your own account.` : undefined);
  const once = (k: string) => (useCount(s, `venue:${b.id}:${k}`) ? 'Already done this year.' : undefined);
  const dayLock = venueDayLock(s, p, b);
  const z = zooOf(s, b);
  if (z) {
    const cap = 6 + b.branches * 3;
    out.push({ id: 'v_day', label: s.shift?.kind === 'venue' ? 'Continue your day at the zoo' : 'Work a day at the zoo', group: 'Run the zoo', ...(dayLock && s.shift?.kind !== 'venue' ? { locked: dayLock } : {}), hint: `${VENUE_DAYS_PER_YEAR - useCount(s, `venueday:${b.id}`)} left this year` });
    out.push({ id: 'z_security', label: `Improve security (now ${z.security}/100)`, group: 'Run the zoo', detail: money(s, usd(s, b, 150000)), ...(z.security >= 100 ? { locked: 'Security is as good as it gets.' } : fund(usd(s, b, 150000)) ? { locked: fund(usd(s, b, 150000))! } : once('security') ? { locked: once('security')! } : {}) });
    out.push({ id: 'z_vets', label: z.vets ? 'Stop the full-time veterinary team' : 'Employ a full-time veterinary team', group: 'Run the zoo', detail: `${money(s, usd(s, b, 150000))} a year` });
    for (const a of z.animals) {
      const sp = SPECIES_BY_ID[a.sp]!;
      out.push({ id: `z_enclosure:${a.sp}`, label: `Improve the ${sp.name.toLowerCase()} enclosure (${a.enclosure}/100)`, group: 'Your animals', detail: money(s, usd(s, b, sp.cost * 0.3)), ...(a.enclosure >= 100 ? { locked: 'Already superb.' } : fund(usd(s, b, sp.cost * 0.3)) ? { locked: fund(usd(s, b, sp.cost * 0.3))! } : once(`enc:${a.sp}`) ? { locked: once(`enc:${a.sp}`)! } : {}) });
      out.push({ id: `z_breed:${a.sp}`, label: a.breeding ? `Leave the ${sp.name.toLowerCase()} breeding programme` : `Join the ${sp.name.toLowerCase()} breeding programme`, group: 'Your animals', ...(!a.breeding && a.welfare < 50 ? { locked: 'The programme only takes animals in good welfare (50+).' } : {}) });
      out.push({ id: `z_rehome:${a.sp}`, label: `Send the ${sp.name.toLowerCase()} to another zoo`, group: 'Your animals', ...(sp.loan ? { detail: 'returned to the lender' } : { detail: `+${money(s, usd(s, b, sp.cost * 0.25))}` }) });
    }
    for (const sp of SPECIES) {
      if (z.animals.some((a) => a.sp === sp.id)) continue;
      const c = usd(s, b, sp.cost);
      out.push({ id: `z_buy:${sp.id}`, label: `${sp.emoji} ${sp.name}`, group: 'Acquire animals', detail: `${money(s, c)} · ${money(s, usd(s, b, sp.upkeep))}/yr · draw ${sp.draw}/10 · ${sp.status.toLowerCase()}`, ...(z.animals.length >= cap ? { locked: `Your site holds ${cap} animal groups — expand it first.` } : sp.danger >= 3 && z.security < 50 ? { locked: 'Your security isn’t good enough for dangerous animals (50 needed).' } : sp.danger === 2 && z.security < 35 ? { locked: 'You need better security first (35).' } : fund(c) ? { locked: fund(c)! } : once('buy') ? { locked: 'One new arrival a year.' } : {}) });
    }
  }
  const m = museumOf(s, b);
  if (m) {
    out.push({ id: 'v_day', label: s.shift?.kind === 'venue' ? 'Continue your day at the museum' : 'Work a day at the museum', group: 'Run the museum', ...(dayLock && s.shift?.kind !== 'venue' ? { locked: dayLock } : {}), hint: `${VENUE_DAYS_PER_YEAR - useCount(s, `venueday:${b.id}`)} left this year` });
    out.push({ id: 'm_security', label: `Improve security (now ${m.security}/100)`, group: 'Run the museum', detail: money(s, usd(s, b, 120000)), ...(m.security >= 100 ? { locked: 'Fort Knox.' } : fund(usd(s, b, 120000)) ? { locked: fund(usd(s, b, 120000))! } : once('security') ? { locked: once('security')! } : {}) });
    out.push({ id: 'm_conservation', label: `Improve the conservation studio (now ${m.conservation}/100)`, group: 'Run the museum', detail: money(s, usd(s, b, 100000)), ...(m.conservation >= 100 ? { locked: 'World-class already.' } : fund(usd(s, b, 100000)) ? { locked: fund(usd(s, b, 100000))! } : once('conservation') ? { locked: once('conservation')! } : {}) });
    for (const ex of EXHIBITIONS) out.push({ id: `m_show:${ex.id}`, label: `Stage “${ex.name}”`, group: 'Exhibitions', detail: `${money(s, usd(s, b, ex.cost))} · draw ${ex.draw}/10`, hint: ex.desc, ...(m.show && m.show.y === s.year ? { locked: `“${EXHIBITION_BY_ID[m.show.id]?.name}” is on this year.` } : fund(usd(s, b, ex.cost)) ? { locked: fund(usd(s, b, ex.cost))! } : {}) });
    for (const pc of m.pieces) {
      if (pc.exposed) continue;
      if (pc.itemId) out.push({ id: `m_remove:${pc.id}`, label: `Take ${pc.name} home`, group: 'On display' });
      else out.push({ id: `m_sell:${pc.id}`, label: `Sell ${pc.name}`, group: 'On display', detail: `≈ ${money(s, Math.round(pc.value * 0.8))}` });
    }
    for (const it of displayable(s, p)) out.push({ id: `m_display:${it.id}`, label: `Put your ${itemName(it).toLowerCase()} on display`, group: 'Lend from your own collection', detail: `worth ≈ ${money(s, it.appraised ?? resaleValue(s, it, p.country))}` });
    MARKET_PIECES.forEach((mp, i) => { if (m.pieces.some((x) => x.name === mp.name)) return; const c = usd(s, b, mp.value); out.push({ id: `m_buy:${i}`, label: `Buy ${mp.name.charAt(0).toLowerCase() + mp.name.slice(1)}`, group: 'Acquire on the art market', detail: money(s, c), ...(fund(c) ? { locked: fund(c)! } : once('buy') ? { locked: 'One acquisition a year.' } : {}) }); });
  }
  for (const a of opsActions(s, p, b)) out.push(a.id === 'v_day' && dayLock && s.shift?.kind !== 'venue' ? { ...a, locked: dayLock, hint: `${VENUE_DAYS_PER_YEAR - useCount(s, `venueday:${b.id}`)} left this year` } : a.id === 'v_day' ? { ...a, hint: `${VENUE_DAYS_PER_YEAR - useCount(s, `venueday:${b.id}`)} left this year` } : a);
  return out;
}

function displayable(s: GameState, p: Person) {
  const home = homePlace(s, p);
  const locs = new Set(home.rooms.flatMap((r) => [`r:${r}`, `h:${r}`]));
  return ownedBy(s, p.id).filter((it) => DISPLAYABLE.has(def(it).cat) && !it.stolen && (locs.has(it.loc) || it.loc.startsWith('c:')) && resaleValue(s, it, p.country) >= price(s, p.country, 300)).slice(0, 12);
}

export function venueAct(s: GameState, p: Person, b: Business, id: string): string {
  const a = venueActions(s, p, b).find((x) => x.id === id);
  if (!a) return 'Not available.';
  if (a.locked) return a.locked;
  const rng = R(s);
  const [verb, arg] = id.split(':');
  const spend = (c: number, what: string) => { const fromBiz = Math.min(Math.max(0, b.cash), c); b.cash -= fromBiz; if (c - fromBiz > 0) pay(s, p, -(c - fromBiz), 'Business', `${what} — ${b.name}`); };
  const z = b.zoo; const m = b.museum;
  const done = (k: string) => use(s, `venue:${b.id}:${k}`);
  let out = 'Done.';
  if (/^[ha]_/.test(verb!)) return opsAct(s, p, b, id);
  switch (verb) {
    case 'v_day': out = startVenueDay(s, p, b); break;
    case 'z_security': spend(usd(s, b, 150000), 'Security'); done('security'); z!.security = Math.min(100, z!.security + 20); out = 'New fences, double-gated enclosures, keeper radios and CCTV.'; break;
    case 'z_vets': z!.vets = !z!.vets; out = z!.vets ? 'A full-time vet, a nurse and a proper animal hospital.' : 'The vets are on call again, not on site.'; break;
    case 'z_enclosure': { const g = z!.animals.find((x) => x.sp === arg)!; const sp = SPECIES_BY_ID[arg!]!; spend(usd(s, b, sp.cost * 0.3), `${sp.name} enclosure`); done(`enc:${arg}`); g.enclosure = Math.min(100, g.enclosure + 25); g.welfare = clamp(g.welfare + 6); b.invested += usd(s, b, sp.cost * 0.3); out = `The ${sp.name.toLowerCase()} have more space, shade, pools and things to do.`; break; }
    case 'z_breed': { const g = z!.animals.find((x) => x.sp === arg)!; g.breeding = !g.breeding; out = g.breeding ? 'Your animals are now part of the international studbook.' : 'You left the breeding programme.'; break; }
    case 'z_rehome': {
      const sp = SPECIES_BY_ID[arg!]!;
      z!.animals = z!.animals.filter((x) => x.sp !== arg);
      if (!sp.loan) b.cash += usd(s, b, sp.cost * 0.25);
      b.reputation = Math.round(clamp(b.reputation - 2));
      out = sp.loan ? `The ${sp.name.toLowerCase()} went home to their lenders.` : `The ${sp.name.toLowerCase()} went to a zoo that has room for them.`;
      break;
    }
    case 'z_buy': {
      const sp = SPECIES_BY_ID[arg!]!;
      spend(usd(s, b, sp.cost), sp.name);
      done('buy');
      z!.animals.push({ sp: sp.id, n: sp.group, welfare: 60, enclosure: 50, breeding: false, since: s.year, born: 0 });
      b.reputation = Math.round(clamp(b.reputation + Math.round(sp.draw / 2)));
      b.invested += usd(s, b, sp.cost * 0.5);
      log(s, `${sp.name} arrived at ${b.name}.`, 'good');
      out = `${sp.emoji} The ${sp.name.toLowerCase()} have arrived. The keepers are settling them in.`;
      break;
    }
    case 'm_security': spend(usd(s, b, 120000), 'Security'); done('security'); m!.security = Math.min(100, m!.security + 20); out = 'Motion sensors, laminated glass and a night guard who stays awake.'; break;
    case 'm_conservation': spend(usd(s, b, 100000), 'Conservation studio'); done('conservation'); m!.conservation = Math.min(100, m!.conservation + 20); out = 'A climate-controlled studio and two new conservators.'; break;
    case 'm_show': { const ex = EXHIBITION_BY_ID[arg!]!; spend(usd(s, b, ex.cost), ex.name); m!.show = { id: ex.id, y: s.year }; log(s, `${b.name} opened “${ex.name}”.`, 'good'); out = `“${ex.name}” opens this year. ${ex.desc}`; break; }
    case 'm_display': {
      const it = s.world.items[arg!]!;
      const value = it.appraised ?? resaleValue(s, it, p.country);
      const nm = itemName(it);
      move(s, it.id, it.qty, `b:${b.id}`, undefined, `Lent to ${b.name}`);
      m!.pieces.push({ id: newId(s, 'mp'), name: `${p.first}’s ${nm.toLowerCase()}`, value, itemId: it.id, since: s.year, ...(it.fake ? { fake: true } : {}) });
      b.reputation = Math.round(clamp(b.reputation + 1));
      p.flags.museumLoan = 1;
      out = `Your ${nm.toLowerCase()} is in a case of its own with a label: “Lent by ${p.first} ${p.last}”.`;
      break;
    }
    case 'm_remove': {
      const pc = m!.pieces.find((x) => x.id === arg)!;
      const it = pc.itemId ? s.world.items[pc.itemId] : undefined;
      if (it && it.loc === `b:${b.id}`) { const home = homePlace(s, p); move(s, it.id, it.qty, `r:${home.rooms[0]}`, undefined, `Back from ${b.name}`); }
      m!.pieces = m!.pieces.filter((x) => x.id !== arg);
      out = `You took ${pc.name} home.`;
      break;
    }
    case 'm_sell': { const pc = m!.pieces.find((x) => x.id === arg)!; b.cash += Math.round(pc.value * 0.8); m!.pieces = m!.pieces.filter((x) => x.id !== arg); b.reputation = Math.round(clamp(b.reputation - 3)); out = `You sold ${pc.name}. Some of your curators resigned in protest.`; break; }
    case 'm_buy': {
      const mp = MARKET_PIECES[Number(arg)]!;
      spend(usd(s, b, mp.value), mp.name);
      done('buy');
      const fake = rng.chance(0.08);
      m!.pieces.push({ id: newId(s, 'mp'), name: mp.name, value: usd(s, b, mp.value), since: s.year, ...(fake ? { fake: true } : {}) });
      b.reputation = Math.round(clamp(b.reputation + 3));
      out = `${mp.name} is yours — crated, insured and on its way to the galleries.`;
      break;
    }
  }
  syncCollection(b);
  return out;
}

/** Bring anything lent to a museum back home (when it closes or is sold). */
export function returnDisplays(s: GameState, b: Business): void {
  const m = b.museum;
  if (!m) return;
  for (const pc of m.pieces) {
    const it = pc.itemId ? s.world.items[pc.itemId] : undefined;
    const owner = it ? s.people[it.owner] : undefined;
    if (it && owner && it.loc === `b:${b.id}`) { const home = homePlace(s, owner); move(s, it.id, it.qty, `r:${home.rooms[0]}`, undefined, `Returned from ${b.name}`); }
  }
  m.pieces = m.pieces.filter((x) => !x.itemId);
}

// ------------------------------------------------------------ the year at the zoo or museum
export function venueYear(s: GameState, b: Business, isPlayer: boolean): { boost: number; cost: number; news: string[]; revenue?: number; staffNeed?: number } | undefined {
  const ops = opsYear(s, b, isPlayer);
  if (ops) return ops;
  const z = zooOf(s, b);
  const m = museumOf(s, b);
  if (!z && !m) return undefined;
  const rng = R(s);
  const news: string[] = [];
  const country = ownerOf(s, b)?.country ?? 'us';
  if (z) {
    let draw = 0, cost = (z.vets ? usd(s, b, 150000) : 0) + usd(s, b, z.security * 1500);
    const keepers = b.staff / Math.max(1, z.animals.length * 3);
    for (const g of [...z.animals]) {
      const sp = SPECIES_BY_ID[g.sp];
      if (!sp) continue;
      const target = 35 + g.enclosure * 0.35 + (z.vets ? 10 : 0) + Math.min(15, keepers * 15) - (sp.tropical && COLD.has(country) && g.enclosure < 70 ? 8 : 0);
      g.welfare = Math.round(clamp(g.welfare + (target - g.welfare) * 0.4 + rng.normal(0, 3)));
      cost += usd(s, b, sp.upkeep * Math.max(1, g.n / sp.group) * (sp.tropical && COLD.has(country) ? 1.25 : 1));
      if (g.breeding && g.welfare >= 55 && rng.chance(sp.breed)) {
        const k = rng.int(1, sp.group >= 6 ? 3 : 1);
        g.n += k; g.born += k; z.births += k;
        z.conservation += sp.status === 'Critically endangered' ? 6 : sp.status === 'Endangered' ? 4 : sp.status === 'Vulnerable' ? 2 : 1;
        b.reputation = Math.round(clamp(b.reputation + (sp.status === 'Least concern' ? 1 : 4)));
        const own = ownerOf(s, b); if (own && sp.status !== 'Least concern') own.flags.rareBirths = (own.flags.rareBirths ?? 0) + k;
        news.push(`${sp.emoji} ${k > 1 ? `${k} baby ${sp.name.toLowerCase()} were` : `A baby ${sp.name.toLowerCase().replace(/s$/, '')} was`} born at ${b.name}.`);
      }
      if (rng.chance(0.03 + (g.welfare < 40 ? 0.12 : 0) + (g.welfare < 25 ? 0.15 : 0))) {
        g.n -= 1; z.deaths += 1;
        if (g.welfare < 40) { b.reputation = Math.round(clamp(b.reputation - 6)); news.push(`One of the ${sp.name.toLowerCase()} at ${b.name} died. Campaigners blamed poor conditions.`); }
        if (g.n <= 0) { z.animals = z.animals.filter((x) => x !== g); news.push(`${b.name} has no ${sp.name.toLowerCase()} left.`); continue; }
      }
      if (sp.danger >= 2 && rng.chance(0.025 * (100 - z.security) / 50 * (g.welfare < 40 ? 1.6 : 1))) {
        z.escapes += 1;
        const hurt = sp.danger >= 3 && rng.chance(0.3);
        const fine = usd(s, b, hurt ? 250000 : 40000);
        b.cash -= fine;
        b.reputation = Math.round(clamp(b.reputation - (hurt ? 22 : 10)));
        news.push(hurt ? `${sp.emoji} An escaped ${sp.name.toLowerCase().replace(/s$/, '')} injured a visitor at ${b.name}. The zoo was fined ${money(s, fine)} and sued.` : `${sp.emoji} One of the ${sp.name.toLowerCase()} escaped at ${b.name} before keepers caught it.`);
      }
      draw += sp.draw * Math.sqrt(Math.min(3, g.n / sp.group)) * (0.6 + g.welfare / 250);
    }
    // the licensing inspection
    const avg = z.animals.length ? z.animals.reduce((t, g) => t + g.welfare, 0) / z.animals.length : 60;
    let licence = 1;
    if (rng.chance(0.35)) {
      if (avg < 30) { licence = 0.5; b.reputation = Math.round(clamp(b.reputation - 15)); news.push(`Inspectors suspended part of ${b.name}’s licence over animal welfare.`); }
      else if (avg < 45) { const fine = usd(s, b, 30000); b.cash -= fine; b.reputation = Math.round(clamp(b.reputation - 6)); news.push(`${b.name} was fined ${money(s, fine)} after a welfare inspection.`); }
      else if (avg > 75) { b.reputation = Math.round(clamp(b.reputation + 4)); news.push(`Inspectors praised the animal care at ${b.name}.`); }
    }
    if (z.conservation >= 20 && rng.chance(0.15)) { b.reputation = Math.round(clamp(b.reputation + 6)); news.push(`${b.name} won a conservation award for its breeding work.`); }
    z.visitors = Math.round(draw * 9000 * (0.5 + b.reputation / 100) * licence);
    if (isPlayer) for (const n of news) log(s, n, /died|fined|suspended|injured|escaped|left/.test(n) ? 'bad' : 'good');
    syncCollection(b);
    return { boost: (0.7 + Math.min(2.2, draw / 18)) * licence, cost: Math.round(cost), news };
  }
  // the museum
  const mm = m!;
  let cost = usd(s, b, mm.security * 1200 + mm.conservation * 1000);
  const total = mm.pieces.filter((x) => !x.exposed).reduce((t, x) => t + x.value, 0);
  cost += Math.round(total * 0.005); // insurance
  // fakes come to light
  for (const pc of mm.pieces) {
    if (!pc.fake || pc.exposed || !rng.chance(0.15)) continue;
    pc.exposed = true;
    b.reputation = Math.round(clamp(b.reputation - 10));
    news.push(`Experts exposed ${pc.name} at ${b.name} as a fake. It has been taken off display.`);
    if (pc.itemId) { const it = s.world.items[pc.itemId]; const owner = it ? s.people[it.owner] : undefined; if (it && owner) { const home = homePlace(s, owner); move(s, it.id, it.qty, `r:${home.rooms[0]}`, undefined, `Returned from ${b.name} — exposed as a fake`); } }
  }
  mm.pieces = mm.pieces.filter((x) => !x.exposed || !x.itemId);
  // thieves
  const shown = mm.pieces.filter((x) => !x.exposed).sort((a, c) => c.value - a.value);
  if (shown.length && rng.chance(0.03 * (100 - mm.security) / 50)) {
    const pc = shown[0]!;
    mm.thefts += 1;
    const back = rng.chance(0.3);
    b.reputation = Math.round(clamp(b.reputation - 8));
    if (!back) {
      mm.pieces = mm.pieces.filter((x) => x !== pc);
      if (pc.itemId) { const it = s.world.items[pc.itemId]; if (it) { move(s, it.id, it.qty, 'x:museumtheft', 'world', `Stolen from ${b.name}`); it.stolen = `museum:${b.id}`; } }
      else b.cash += Math.round(pc.value * 0.7); // the insurers pay out
    }
    news.push(back ? `Thieves broke into ${b.name} and took ${pc.name} — the police recovered it a month later.` : `Thieves broke into ${b.name} and got away with ${pc.name}.`);
  }
  // damage, if the conservators can’t keep up
  if (rng.chance(0.08 * (100 - mm.conservation) / 60)) { const fix = usd(s, b, 30000); b.cash -= fix; news.push(`Damp got into the stores at ${b.name}; repairs cost ${money(s, fix)}.`); }
  let draw = mm.pieces.filter((x) => !x.exposed).reduce((t, x) => t + Math.max(0.5, Math.log10(Math.max(10, x.value / usd(s, b, 1))) - 1.5), 0);
  if (mm.show && mm.show.y === s.year - 1) { const ex = EXHIBITION_BY_ID[mm.show.id]; if (ex) { draw += ex.draw * 3; news.push(`“${ex.name}” brought the crowds to ${b.name}.`); } }
  mm.visitors = Math.round(draw * 6000 * (0.5 + b.reputation / 100));
  if (isPlayer) for (const n of news) log(s, n, /fake|Thieves|Damp/.test(n) && !/recovered/.test(n) ? 'bad' : 'good');
  syncCollection(b);
  return { boost: 0.9 + Math.min(2.1, draw / 20), cost: Math.round(cost), news };
}

// ------------------------------------------------------------ a day on the job
export function venueDayLock(s: GameState, p: Person, b: Business): string | undefined {
  if (s.era !== 'modern') return 'Not in this era.';
  if (b.ownerId !== p.id || b.closed) return 'Not your business.';
  if (p.home.kind === 'prison') return 'You are in prison.';
  if (ageOf(s, p) < 16) return 'Too young.';
  if (s.shift && s.shift.kind !== 'venue') return 'Finish what you are doing first.';
  if (s.shift?.kind === 'venue') return s.shift.track === b.id ? undefined : 'You are busy at your other place.';
  if (useCount(s, `venueday:${b.id}`) >= VENUE_DAYS_PER_YEAR) return 'You have done your days there this year.';
  return undefined;
}

export function startVenueDay(s: GameState, p: Person, b: Business): string {
  if (s.shift?.kind === 'venue') return 'VENUE';
  const lock = venueDayLock(s, p, b);
  if (lock) return lock;
  const rng = R(s);
  use(s, `venueday:${b.id}`);
  hotelOf(s, b); airlineOf(s, b);
  const deck = b.zoo ? 'zoo_day' : b.museum ? 'museum_day' : b.hotel ? 'hotel_day' : 'airline_day';
  const pool = SHIFT_CARDS.filter((c) => c.deck === deck);
  const cards = rng.shuffle(pool.map((c) => c.id)).slice(0, 3);
  const names = shiftNames(s, p);
  names.opp = b.zoo ? (SPECIES_BY_ID[rng.pick(b.zoo.animals)?.sp ?? 'meerkat']?.name.toLowerCase() ?? 'animals') : b.museum ? (rng.pick(b.museum.pieces.filter((x) => !x.exposed))?.name ?? 'your finest piece') : b.airline ? (rng.pick(b.airline.routes)?.city ?? 'the hub') : 'Room 214';
  s.shift = {
    kind: 'venue', track: b.id, decks: [deck], cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(40 + (s.year - b.founded) * 2 + (p.stats.smarts - 50) / 4)),
  };
  return 'VENUE';
}

/** Effects of a day’s choices on the venue itself (called from the shift engine). */
export function venueFx(s: GameState, sh: ActiveShift, fx: { rep?: number; welfare?: number; bizCash?: number }): string[] {
  const b = s.businesses[sh.track];
  const out: string[] = [];
  if (!b) return out;
  if (fx.rep) { b.reputation = Math.round(clamp(b.reputation + fx.rep)); out.push(`Reputation ${fx.rep > 0 ? '+' : ''}${fx.rep}`); }
  if (fx.welfare && b.zoo) { for (const g of b.zoo.animals) g.welfare = Math.round(clamp(g.welfare + fx.welfare)); out.push(`Animal welfare ${fx.welfare > 0 ? '+' : ''}${fx.welfare}`); }
  if (fx.bizCash) { const c = usd(s, b, Math.abs(fx.bizCash)); b.cash += fx.bizCash > 0 ? c : -c; out.push(`${fx.bizCash > 0 ? '+' : '−'}${money(s, c)} to ${b.name}`); }
  return out;
}

function finishVenueDay(s: GameState, p: Person, sh: ActiveShift): string {
  const b = s.businesses[sh.track];
  ext(p, 'stress', 3);
  stat(p, 'happiness', sh.ok >= 2 ? 4 : -1);
  if (!b) return 'The day is over.';
  if (sh.ok >= 2) b.morale = Math.round(clamp(b.morale + 3));
  log(s, `I spent a day running ${b.name} myself: ${sh.ok}/${sh.cards.length} went well.`, sh.ok >= 2 ? 'good' : 'neutral');
  return `${sh.ok >= 2 ? 'A good day.' : 'A long day.'} ${sh.ok} of ${sh.cards.length} went your way. Staff morale ${b.morale}/100, reputation ${b.reputation}/100.`;
}
SHIFT_HOOKS.venue = finishVenueDay;
SHIFT_FX.venue = (s, sh, fx) => venueFx(s, sh, fx);
