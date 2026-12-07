// Crime that doesn't go away. When you get away with something, the police may
// keep digging — evidence builds year by year until they charge you or the case
// goes cold. And crime can happen to you: burglaries and muggings take real
// things you own, and reporting them gives the police a chance to get them back.
import { clamp } from './rng.js';
import type { GameState, Person } from './types.js';
import type { Incident } from './itypes.js';
import { R, ageOf, log, stat, ext, pay, price, money, newId, use, useCount } from './core.js';
import { CRIMES } from './justice.js';
import { makeNPC } from './people.js';
import { ownedBy, move, consume, itemName, resaleValue, def as defOf } from './items.js';
import { homePlace } from './places.js';
import { myPhone } from './phone.js';

const GROWTH: Record<string, number> = { shoplift: 4, vandalism: 4, pickpocket: 6, burglary: 10, cartheft: 12, fraud: 9, embezzle: 14, heist: 16 };
const COLD_AFTER: Record<string, number> = { shoplift: 2, vandalism: 2, pickpocket: 2, burglary: 5, cartheft: 5, fraud: 7, embezzle: 7, heist: 12 };
const CHARGE_AT = 65;

/** You got away with it — for now. */
export function openInvestigation(s: GameState, p: Person, crimeIdx: number): Incident | undefined {
  const c = CRIMES[crimeIdx];
  if (!c || s.era === 'medieval') return undefined;
  const rng = R(s);
  if (rng.chance(c.id === 'shoplift' || c.id === 'vandalism' ? 0.5 : 0.15)) return undefined; // nobody even noticed
  const inc: Incident = { id: newId(s, 'inc'), kind: c.id, y: s.year, perp: p.id, items: [], witnesses: [], evidence: rng.int(5, 25) + (c.id === 'heist' ? 15 : 0), suspicion: rng.int(10, 40), state: 'open', pub: false };
  for (let i = 0; i < rng.int(0, 2); i++) inc.witnesses.push(makeNPC(s, { minAge: 20, maxAge: 70, country: p.country, city: p.city }).id);
  s.world.incidents.push(inc);
  return inc;
}

export function casesAgainst(s: GameState, p: Person): Incident[] {
  return s.world.incidents.filter((x) => x.perp === p.id && x.state === 'open');
}
export function crimesAgainst(s: GameState, p: Person): Incident[] {
  return s.world.incidents.filter((x) => x.victim === p.id && s.year - x.y <= 6);
}
/** What you can tell about an investigation from the outside. */
export function heatLabel(inc: Incident): string {
  return inc.evidence >= 50 ? 'Detectives are closing in' : inc.evidence >= 30 ? 'The police are asking questions' : 'Quiet — for now';
}
export const crimeName = (kind: string) => CRIMES.find((c) => c.id === kind)?.name ?? kind.charAt(0).toUpperCase() + kind.slice(1);

// ------------------------------------------------------------ covering your tracks
export function coverLock(s: GameState, p: Person, incId: string, what: 'laylow' | 'destroy' | 'witness'): string | undefined {
  const inc = s.world.incidents.find((x) => x.id === incId);
  if (!inc || inc.perp !== p.id || inc.state !== 'open') return 'There is no open case against you.';
  if (!s.opts.crime) return 'Crime content is turned off in settings.';
  if (p.home.kind === 'prison') return 'You are in prison.';
  if (useCount(s, `cover:${what}:${incId}`) >= 1) return 'You already tried that this year.';
  if (what === 'witness' && !inc.witnesses.some((id) => s.people[id]?.alive)) return 'There are no witnesses to lean on.';
  if (what === 'witness' && p.cash < price(s, p.country, 2000)) return `You’d need ${money(s, price(s, p.country, 2000))}.`;
  return undefined;
}
export function coverTracks(s: GameState, p: Person, incId: string, what: 'laylow' | 'destroy' | 'witness'): string {
  const lock = coverLock(s, p, incId, what);
  if (lock) return lock;
  use(s, `cover:${what}:${incId}`);
  const inc = s.world.incidents.find((x) => x.id === incId)!;
  const rng = R(s);
  if (what === 'laylow') { use(s, 'laylow'); stat(p, 'happiness', -2); ext(p, 'stress', 3); p.justice.heat = Math.max(0, p.justice.heat - 10); return 'I kept my head down: no flashy spending, no old haunts.'; }
  if (what === 'destroy') {
    if (rng.chance(clamp(0.5 + p.stats.smarts / 300, 0.3, 0.85))) { inc.evidence = Math.max(0, inc.evidence - rng.int(12, 25)); return 'I got rid of anything that could connect me to it.'; }
    if (rng.chance(0.4)) { inc.evidence = Math.min(100, inc.evidence + 25); p.justice.heat = Math.min(100, p.justice.heat + 20); return 'Someone saw me getting rid of things. That made it worse.'; }
    return 'I couldn’t get to everything. Some of it is still out there.';
  }
  pay(s, p, -price(s, p.country, 2000), 'Other', 'A “gift” to a witness');
  if (rng.chance(0.6)) { inc.evidence = Math.max(0, inc.evidence - rng.int(15, 30)); return 'The witness suddenly couldn’t remember anything.'; }
  inc.evidence = Math.min(100, inc.evidence + 30);
  p.justice.heat = Math.min(100, p.justice.heat + 25);
  return 'The witness went straight to the police with my money. Witness tampering is a crime too.';
}

// ------------------------------------------------------------ being a victim
export function reportLock(s: GameState, p: Person, inc: Incident | undefined): string | undefined {
  if (!inc || inc.victim !== p.id) return 'Not possible.';
  if (inc.pub) return 'Already reported.';
  if (inc.state !== 'open') return 'That case is closed.';
  if (s.year - inc.y > 1) return 'Too long ago to report now.';
  return undefined;
}
export function reportCrime(s: GameState, p: Person, incId: string): string {
  const inc = s.world.incidents.find((x) => x.id === incId);
  const lock = reportLock(s, p, inc);
  if (lock || !inc) return lock ?? 'Not possible.';
  inc.pub = true;
  inc.evidence = Math.min(100, inc.evidence + 10);
  return 'I reported it to the police. They gave me a crime number and said they’d be in touch.';
}

function burgle(s: GameState, p: Person): void {
  const rng = R(s);
  const home = homePlace(s, p);
  const atHome = ownedBy(s, p.id).filter((it) => home.rooms.some((r) => it.loc === `r:${r}` || it.loc.startsWith('c:')) && !it.eq && defOf(it).cat !== 'keepsake');
  const loot = atHome.filter((it) => resaleValue(s, it, p.country) > 0).sort((a, b) => resaleValue(s, b, p.country) - resaleValue(s, a, p.country)).slice(0, 6);
  const take = rng.shuffle(loot).slice(0, rng.int(1, 3));
  const perp = makeNPC(s, { minAge: 18, maxAge: 40, country: p.country, city: p.city });
  const inc: Incident = { id: newId(s, 'inc'), kind: 'burglary', y: s.year, perp: perp.id, victim: p.id, place: home.id, items: [], witnesses: [], evidence: rng.int(5, 30), suspicion: 0, state: 'open', pub: false };
  for (const it of take) { const moved = move(s, it.id, it.qty, `x:${inc.id}`, 'world', 'Stolen in a burglary'); moved.stolen = inc.id; inc.items.push(moved.id); }
  s.world.incidents.push(inc);
  stat(p, 'happiness', -8); ext(p, 'stress', 10);
  log(s, take.length ? `I came home to find I’d been burgled. They took ${take.map((x) => itemName(x)).join(', ')}.` : 'Someone broke into my home. They found nothing worth taking, but I don’t feel safe there any more.', 'bad');
}

function mug(s: GameState, p: Person): void {
  const rng = R(s);
  const perp = makeNPC(s, { minAge: 16, maxAge: 35, country: p.country, city: p.city });
  const inc: Incident = { id: newId(s, 'inc'), kind: 'mugging', y: s.year, perp: perp.id, victim: p.id, items: [], witnesses: [], evidence: rng.int(0, 20), suspicion: 0, state: 'open', pub: false };
  const cash = Math.min(Math.max(0, p.cash), price(s, p.country, rng.int(20, 300)));
  if (cash > 0) pay(s, p, -cash, 'Crime', 'Mugged');
  const ph = myPhone(s, p);
  const phone = ph ? ownedBy(s, p.id).find((it) => it.def === ph.def && it.loc === 'p:' + p.id) : undefined;
  if (phone && rng.chance(0.6)) { const moved = move(s, phone.id, 1, `x:${inc.id}`, 'world', 'Stolen in a mugging'); moved.stolen = inc.id; inc.items.push(moved.id); }
  s.world.incidents.push(inc);
  stat(p, 'happiness', -6); ext(p, 'stress', 12);
  if (rng.chance(0.25)) stat(p, 'health', -rng.int(3, 10));
  log(s, `I was mugged on my way home${cash ? ` and lost ${money(s, cash)}` : ''}${inc.items.length ? ' and my phone' : ''}.`, 'bad');
}

// ------------------------------------------------------------ the year
export function investigationsYearTick(s: GameState, p: Person): void {
  if (s.era === 'medieval' || !p.alive) return;
  const rng = R(s);
  const age = ageOf(s, p);
  // cases against you
  for (const inc of s.world.incidents) {
    if (inc.perp !== p.id || inc.state !== 'open') continue;
    if (s.year - inc.y > (COLD_AFTER[inc.kind] ?? 5)) { inc.state = 'cold'; log(s, `I heard the police had quietly closed the ${crimeName(inc.kind).toLowerCase()} case. It’s over.`, 'good'); continue; }
    if (p.justice.prison) continue;
    const lay = (s.prevUse?.laylow ?? 0) > 0 ? 8 : 0;
    inc.evidence = Math.round(clamp(inc.evidence + (GROWTH[inc.kind] ?? 8) * rng.float(0.2, 1.6) + inc.witnesses.filter((id) => s.people[id]?.alive).length * 2 + p.justice.heat / 12 - lay));
    if (inc.evidence >= CHARGE_AT && !p.flags.pendingTrial) {
      inc.state = 'solved';
      const idx = CRIMES.findIndex((c) => c.id === inc.kind);
      p.flags.pendingTrial = idx + 1;
      p.flags.arrests = (p.flags.arrests ?? 0) + 1;
      p.justice.case = { crime: idx, evidence: inc.evidence, incident: inc.id };
      stat(p, 'happiness', -10);
      log(s, `Detectives knocked on my door: they had evidence linking me to the ${crimeName(inc.kind).toLowerCase()} from ${inc.y}. I was charged.`, 'bad');
    }
  }
  // crimes against you that you reported
  for (const inc of s.world.incidents) {
    if (inc.victim !== p.id || inc.state !== 'open') continue;
    if (!inc.pub || s.year - inc.y > 3) {
      inc.state = 'cold';
      for (const id of inc.items) { const it = s.world.items[id]; if (it) consume(s, id, it.qty); } // fenced and gone
      continue;
    }
    inc.evidence = Math.round(clamp(inc.evidence + rng.int(4, 26)));
    if (inc.evidence >= 60) {
      inc.state = 'convicted';
      const perp = s.people[inc.perp];
      if (perp) perp.justice.record.push({ crime: inc.kind === 'mugging' ? 'Robbery' : 'Burglary', year: s.year, outcome: 'Prison' });
      const back: string[] = [];
      const room = homePlace(s, p).rooms[0]!;
      for (const id of inc.items) { const it = s.world.items[id]; if (it) { back.push(itemName(it)); delete it.stolen; move(s, id, it.qty, `r:${room}`, p.id, 'Recovered by the police'); } }
      inc.items = [];
      log(s, `The police caught ${perp ? perp.first + ' ' + perp.last : 'the person'} who ${inc.kind === 'mugging' ? 'mugged' : 'burgled'} me.${back.length ? ` I got back ${back.join(', ')}.` : ''}`, 'good');
    }
  }
  // crime finds you
  if (age >= 14 && p.home.kind !== 'prison') {
    if (rng.chance(0.03)) burgle(s, p);
    else if (rng.chance(0.02)) mug(s, p);
  }
  // old closed cases are forgotten
  s.world.incidents = s.world.incidents.filter((x) => x.state === 'open' || s.year - x.y <= 10 || x.perp === p.id);
}
