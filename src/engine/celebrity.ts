// Fame in more than one dimension: how far you are known (at home and abroad),
// what people think of you (image), what critics think of your work (acclaim)
// and how much scandal hangs around you (notoriety) — and the fans themselves:
// casual fans, loyal fans, superfans and haters, a fan club, countries where you
// have broken through, paparazzi, stalkers, brand deals and scandals.
import { clamp } from './rng.js';
import type { GameState, Person } from './types.js';
import { R, log, stat, ext, price, pay, money, use, useCount, ageOf, counter } from './core.js';
import { COUNTRIES, COUNTRY_BY_ID } from '../content/world.js';
import { pickName, pickSurname } from './people.js';
import { substancesOn } from './content.js';

export interface Celeb {
  /** how widely known at home (mirrors fame) and abroad, 0-100 */
  reach: { home: number; world: number };
  /** public image, −100 (despised) to +100 (adored) */
  image: number;
  /** critics’ regard for your work, 0-100 */
  acclaim: number;
  /** scandal that hangs around you, 0-100 (fades) */
  notoriety: number;
  fans: { casual: number; loyal: number; superfans: number; haters: number };
  /** popularity in countries other than your own, 0-100 */
  abroad: Record<string, number>;
  fanclub?: { name: string; since: number };
  security?: boolean;
  stalker?: { name: string; since: number; level: number };
  offers: { brand: string; product: string; fee: number; y: number }[];
  deals: number;
  scandals: number;
  /** the year a scandal last broke (for apologies) */
  scandalY?: number;
}

const BRANDS: [string, string][] = [['Aurelia', 'perfume'], ['Northpeak', 'outdoor wear'], ['Velo', 'electric scooters'], ['Kibo', 'energy drinks'], ['Lumen', 'phones'], ['Saffra', 'make-up'], ['Granite', 'watches'], ['Mira', 'fashion'], ['Bolt', 'trainers'], ['Hearth', 'ready meals'], ['Crest Bank', 'credit cards'], ['Nimbus', 'airline']];

export function isFamous(p: Person): boolean { return p.ext.fame >= 20 || !!p.fameCareer; }

/** The player's celebrity profile, created the first time it matters. */
export function celebOf(s: GameState, p: Person): Celeb | undefined {
  if (s.era !== 'modern' || !isFamous(p)) return p.celeb;
  if (!p.celeb) { p.celeb = { reach: { home: Math.round(p.ext.fame), world: 0 }, image: Math.round((p.ext.karma - 50) * 0.6), acclaim: 40, notoriety: 0, fans: { casual: 0, loyal: 0, superfans: 0, haters: 0 }, abroad: {}, offers: [], deals: 0, scandals: 0 }; segmentFans(p, p.celeb); }
  return p.celeb;
}
export function totalFans(p: Person): number {
  return p.fameCareer?.fans ?? Math.round(Math.pow(p.ext.fame, 2) * 60);
}
export function imageLabel(v: number): string { return v >= 60 ? 'Adored' : v >= 25 ? 'Well liked' : v > -10 ? 'Mixed' : v > -40 ? 'Unpopular' : 'Despised'; }

// ------------------------------------------------------------ actions
export interface CelebAction { id: string; label: string; group: string; locked?: string; hint?: string }

export function celebActions(s: GameState, p: Person): CelebAction[] {
  const c = celebOf(s, p);
  const out: CelebAction[] = [];
  if (!c || !p.alive) return out;
  const add = (id: string, label: string, group: string, locked?: string, hint?: string) => out.push({ id, label, group, ...(locked ? { locked } : {}), ...(hint ? { hint } : {}) });
  const once = (k: string) => (useCount(s, `celeb:${k}`) ? 'Done this year.' : undefined);
  const jail = p.home.kind === 'prison' ? 'Not from prison.' : undefined;
  const F = 'Fans';
  add('c_meet', 'Hold a fan meet-and-greet', F, jail ?? once('meet'), 'Turns casual fans into loyal ones — and draws superfans.');
  add('c_post', 'Share something personal with your followers', F, once('post'), c.notoriety > 50 ? 'Careful: people are looking for a reason to pile on.' : 'Closer to your fans.');
  if (!c.fanclub) add('c_fanclub', 'Start an official fan club', F, totalFans(p) < 50000 ? 'You need 50,000 fans first.' : undefined);
  add('c_tour', `A press tour abroad (${money(s, price(s, p.country, 25000))})`, F, jail ?? once('tour') ?? (p.cash < price(s, p.country, 25000) ? 'You can’t afford it.' : undefined), 'Break into new countries.');
  const I = 'Image';
  add('c_interview', 'Sit down for a big television interview', I, jail ?? once('interview'), 'Reach and image — if it goes well.');
  add('c_charity', `Front a charity campaign (${money(s, price(s, p.country, 5000))} of your own)`, I, once('charity') ?? (p.cash < price(s, p.country, 5000) ? 'You can’t afford it.' : undefined));
  if (c.scandalY !== undefined && s.year - c.scandalY <= 1) add('c_apologise', 'Make a public apology', I, once('apologise'));
  if (c.scandalY !== undefined && s.year - c.scandalY <= 1) add('c_deny', 'Deny everything and threaten to sue', I, once('deny'));
  const P = 'Privacy & safety';
  add('c_security', c.security ? 'Let your security team go' : `Hire personal security (${money(s, price(s, p.country, 60000))} a year)`, P);
  if (c.stalker) add('c_order', `Get a restraining order against ${c.stalker.name} (${money(s, price(s, p.country, 8000))})`, P, p.cash < price(s, p.country, 8000) ? 'You can’t afford the lawyers.' : once('order'));
  add('c_disguise', 'Go out in disguise for a normal day', P, jail ?? once('disguise'), 'Sunglasses, a cap and a fake moustache.');
  const B = 'Brand deals';
  for (const o of c.offers.filter((x) => x.y === s.year)) {
    add(`c_deal:${o.brand}`, `Front ${o.brand} ${o.product} for ${money(s, o.fee)}`, B);
    add(`c_nodeal:${o.brand}`, `Turn down ${o.brand}`, B);
  }
  return out;
}

export function celebAct(s: GameState, p: Person, id: string): string {
  const a = celebActions(s, p).find((x) => x.id === id);
  if (!a) return 'Not possible.';
  if (a.locked) return a.locked;
  const c = celebOf(s, p)!;
  const rng = R(s);
  const [verb, arg] = id.split(':');
  const done = (k: string) => use(s, `celeb:${k}`);
  switch (verb) {
    case 'c_meet': {
      done('meet');
      ext(p, 'stress', 4); stat(p, 'happiness', 4);
      p.flags.meets = (p.flags.meets ?? 0) + 1;
      c.image = clamp(c.image + 3, -100, 100);
      if (rng.chance(0.08) && !c.security) { stat(p, 'health', -4); return 'Hundreds came. It was lovely until the crowd surged and someone grabbed your hair. You need security.'; }
      return rng.pick(['Four hours of selfies, signatures and tears (theirs, mostly). Your hand hurts; your heart is full.', 'A girl showed you a tattoo of your face. You smiled. You think you smiled.', 'One fan had flown across the world to see you for thirty seconds.']);
    }
    case 'c_post': {
      done('post');
      if (c.notoriety > 50 && rng.chance(0.5)) { c.image = clamp(c.image - 6, -100, 100); ext(p, 'stress', 8); return 'The comments were a bonfire. You deleted it an hour later — which made it worse.'; }
      c.image = clamp(c.image + 2, -100, 100);
      if (p.fameCareer) p.fameCareer.fans = Math.round(p.fameCareer.fans * rng.float(1.01, 1.05));
      return rng.pick(['A photo of your breakfast and your dog. A million likes.', 'You posted about a bad week. The messages of support kept coming for days.', 'A throwback picture from school. Your old classmates are thrilled.']);
    }
    case 'c_fanclub': {
      const nm = `${p.first}’s ${rng.pick(['Angels', 'Army', 'Crew', 'Collective', 'Nation', 'Family'])}`;
      c.fanclub = { name: nm, since: s.year };
      log(s, `My official fan club, “${nm}”, was launched.`, 'good');
      return `“${nm}” has its own newsletter, a members’ forum and a merchandise shop.`;
    }
    case 'c_tour': {
      done('tour');
      pay(s, p, -price(s, p.country, 25000), 'Fame', 'A press tour abroad');
      const picks = rng.shuffle(COUNTRIES.filter((x) => x.id !== p.country)).slice(0, 3);
      for (const k of picks) c.abroad[k.id] = Math.round(clamp((c.abroad[k.id] ?? 0) + rng.int(8, 20) + p.ext.fame / 10));
      ext(p, 'stress', 6);
      return `Interviews, premieres and jet lag in ${picks.map((x) => x.name).join(', ')}.`;
    }
    case 'c_interview': {
      done('interview');
      const good = rng.chance(clamp(0.45 + (p.ext.confidence - 50) / 150 + (p.stats.looks - 50) / 300, 0.15, 0.9));
      ext(p, 'fame', good ? 3 : 1);
      c.image = clamp(c.image + (good ? 8 : -8), -100, 100);
      return good ? 'You were funny, warm and honest. The clip went round the world.' : 'You got defensive about a question on your private life. The clip went round the world.';
    }
    case 'c_charity': {
      done('charity');
      pay(s, p, -price(s, p.country, 5000), 'Charity', 'A charity campaign');
      c.image = clamp(c.image + 10, -100, 100);
      ext(p, 'karma', 4);
      counter(s, 'charityCampaigns');
      return rng.pick(['You fronted a campaign for a children’s hospital. It raised ten times its target.', 'A sponsored marathon for clean water. You finished, just.', 'You visited a refugee camp and said very little. People noticed that too.']);
    }
    case 'c_apologise': {
      done('apologise');
      const sincere = rng.chance(clamp(0.5 + (p.ext.karma - 50) / 100, 0.2, 0.85));
      c.image = clamp(c.image + (sincere ? 12 : -4), -100, 100);
      c.notoriety = clamp(c.notoriety - (sincere ? 20 : 5));
      return sincere ? 'You said sorry without a “but”. Most people accepted it.' : 'It read like a lawyer wrote it. Because a lawyer wrote it.';
    }
    case 'c_deny': {
      done('deny');
      if (rng.chance(0.4)) { c.notoriety = clamp(c.notoriety - 15); return 'The story fell apart. Your lawyers sent a lot of letters.'; }
      c.image = clamp(c.image - 12, -100, 100); c.notoriety = clamp(c.notoriety + 10);
      return 'Then the photos came out. Denying it made it so much worse.';
    }
    case 'c_security': c.security = !c.security; return c.security ? 'Two ex-soldiers now follow you everywhere. You feel safe, and slightly ridiculous.' : 'You let the security team go.';
    case 'c_order': {
      done('order');
      pay(s, p, -price(s, p.country, 8000), 'Legal', 'A restraining order');
      if (rng.chance(0.65)) { const n = c.stalker!.name; delete c.stalker; return `The court ordered ${n} to stay away from you. So far, they have.`; }
      return 'The order was granted. It did not seem to make any difference.';
    }
    case 'c_disguise': {
      done('disguise');
      stat(p, 'happiness', 6); ext(p, 'stress', -6);
      if (rng.chance(0.25)) return 'A whole afternoon in the park, unrecognised — until a child said your name very loudly.';
      return 'A normal day: a coffee, a bookshop, a bus ride. Nobody looked twice. It was wonderful.';
    }
    case 'c_deal': {
      const o = c.offers.find((x) => x.brand === arg && x.y === s.year)!;
      pay(s, p, o.fee, 'Fame', `${o.brand} endorsement`);
      c.deals += 1;
      c.image = clamp(c.image - (c.deals > 3 ? 4 : 1), -100, 100);
      c.offers = c.offers.filter((x) => x !== o);
      counter(s, 'endorsements');
      log(s, `I signed an endorsement deal with ${o.brand} for ${money(s, o.fee)}.`, 'good');
      return `Your face is on ${o.product} adverts on every bus stop.${c.deals > 3 ? ' Some fans think you’ll advertise anything.' : ''}`;
    }
    case 'c_nodeal': c.offers = c.offers.filter((x) => !(x.brand === arg && x.y === s.year)); return `You turned down ${arg}.`;
  }
  return 'Nothing happened.';
}

// ------------------------------------------------------------ the year in the public eye
export function celebYear(s: GameState, p: Person): void {
  const c = celebOf(s, p);
  if (!c || !p.alive || s.era !== 'modern') return;
  const rng = R(s);
  const fc = p.fameCareer;
  // the work: critics follow the quality of what you made this year
  const recent = fc?.works.filter((w) => w.y >= s.year - 1) ?? [];
  if (recent.length) c.acclaim = Math.round(clamp(c.acclaim + (recent.reduce((t, w) => t + w.score, 0) / recent.length - c.acclaim) * 0.35));
  c.notoriety = Math.round(c.notoriety * 0.7);
  c.image = Math.round(clamp(c.image + ((p.ext.karma - 50) * 0.6 - c.image) * 0.08 - c.notoriety * 0.04, -100, 100));
  c.reach.home = Math.round(p.ext.fame);
  // scandals: the tabloids find out
  const vices = substancesOn(s) ? Object.entries(p.habits ?? {}).filter(([k, h]) => k !== 'screens' && (h?.dep ?? 0) >= 40).length : 0;
  const newRecord = p.justice.record.some((r) => r.year >= s.year - 1);
  if (p.ext.fame >= 30 && (newRecord || rng.chance(0.02 + vices * 0.06 + (p.ext.karma < 30 ? 0.04 : 0)))) {
    const what = newRecord ? 'my arrest' : vices ? rng.pick(['my drinking', 'my drug use', 'my gambling']) : rng.pick(['a leaked voice note', 'old tweets', 'a row with a waiter caught on camera', 'my tax affairs', 'an affair (which I denied)']);
    c.notoriety = Math.round(clamp(c.notoriety + rng.int(25, 50)));
    c.image = Math.round(clamp(c.image - rng.int(10, 25), -100, 100));
    c.scandals += 1; c.scandalY = s.year;
    ext(p, 'stress', 12); stat(p, 'happiness', -8);
    log(s, `SCANDAL: the papers are full of stories about ${what}.`, 'bad');
  }
  segmentFans(p, c);
  // breaking through abroad
  for (const w of recent.filter((x) => x.score >= 72)) {
    if (!rng.chance(0.35)) continue;
    const k = rng.pick(COUNTRIES.filter((x) => x.id !== p.country));
    c.abroad[k.id] = Math.round(clamp((c.abroad[k.id] ?? 0) + rng.int(12, 30)));
    log(s, `“${w.name}” took off in ${k.name}.`, 'good');
  }
  for (const k of Object.keys(c.abroad)) { c.abroad[k] = Math.round(c.abroad[k]! * 0.88); if (c.abroad[k]! < 3) delete c.abroad[k]; }
  const top = Object.values(c.abroad).sort((a, b) => b - a).slice(0, 8);
  c.reach.world = Math.round(top.reduce((t, v) => t + v, 0) / 8);
  if (c.reach.world >= 25 && fc) fc.fans = Math.round(fc.fans * (1 + c.reach.world / 400));
  // the cost of being known: paparazzi, haters, stalkers
  const pap = Math.max(0, p.ext.fame - 55);
  if (pap && rng.chance(pap / 90 * (c.security ? 0.5 : 1))) {
    ext(p, 'stress', 6); stat(p, 'happiness', -4);
    const sp = p.spouseId ? s.people[p.spouseId] : undefined;
    log(s, sp?.alive ? `Paparazzi photographed me and ${sp.first} on a private beach. It was on every front page.` : 'Paparazzi camped outside my home for a week.', 'bad');
  }
  if (c.fans.haters > 20000 && rng.chance(0.4)) { ext(p, 'stress', 5); log(s, 'The online abuse never stops. I’ve stopped reading the comments.', 'bad'); }
  if (c.stalker) {
    c.stalker.level += 1;
    if (c.stalker.level >= 3 && !c.security && rng.chance(0.4)) { stat(p, 'happiness', -15); ext(p, 'stress', 15); log(s, `${c.stalker.name} broke into my home. I was not there, thank God. The police arrested them.`, 'bad'); delete c.stalker; }
    else log(s, c.stalker.level === 2 ? `${c.stalker.name} has started turning up outside my home.` : `${c.stalker.name} keeps writing to me.`, 'bad');
  } else if (c.fans.superfans > 2000 && p.ext.fame >= 50 && rng.chance(0.06 * (c.security ? 0.3 : 1))) {
    c.stalker = { name: `${pickName(s, p.country, rng.chance(0.5) ? 'male' : 'female')} ${pickSurname(s, p.country)}`, since: s.year, level: 1 };
    log(s, `A fan called ${c.stalker.name} has become obsessed with me. The letters are getting stranger.`, 'bad');
  }
  if (c.security) pay(s, p, -price(s, p.country, 60000), 'Fame', 'Personal security');
  // brands come calling (or stop calling)
  c.offers = c.offers.filter((o) => o.y >= s.year - 1);
  if (p.ext.fame >= 35 && c.image > -10 && ageOf(s, p) >= 16) {
    const n = rng.chance(0.6) ? 1 : 0 + (p.ext.fame >= 70 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const [brand, product] = rng.pick(BRANDS);
      if (c.offers.some((o) => o.brand === brand)) continue;
      const fee = Math.round(price(s, p.country, Math.pow(p.ext.fame, 2) * 60 * (1 + c.reach.world / 50) * (0.7 + Math.max(0, c.image) / 100)) / 100) * 100;
      c.offers.push({ brand, product, fee, y: s.year });
    }
  } else if (c.image < -30 && c.deals > 0 && rng.chance(0.5)) {
    log(s, 'Brands are quietly dropping me. Nobody wants their logo next to my face right now.', 'bad');
  }
  // the fan club pays for itself, more or less
  if (c.fanclub) { const merch = price(s, p.country, Math.round(c.fans.loyal * 0.02)); if (merch > 0) pay(s, p, merch, 'Fame', 'Fan club & merchandise'); }
}

/** Split the fan count into superfans, loyal and casual fans, and count the haters. Deterministic. */
export function segmentFans(p: Person, c: Celeb): void {
  const total = totalFans(p);
  const sh = (n: number) => Math.round(total * clamp(n, 0, 1));
  const superShare = 0.008 + (p.flags.meets ?? 0) * 0.002 + (c.fanclub ? 0.01 : 0) + Math.max(0, c.image) / 4000;
  const loyalShare = 0.12 + c.acclaim / 500 + Math.max(0, c.image) / 600 + (c.fanclub ? 0.05 : 0);
  const haterShare = 0.02 + c.notoriety / 160 + Math.max(0, -c.image) / 220 + (p.fameCareer?.kind === 'politician' ? 0.15 : 0);
  c.fans.superfans = sh(Math.min(0.06, superShare));
  c.fans.loyal = sh(Math.min(0.45, loyalShare));
  c.fans.casual = Math.max(0, total - c.fans.superfans - c.fans.loyal);
  c.fans.haters = sh(Math.min(0.6, haterShare));
}

/** Plain numbers for the Fame screen. */
export function celebView(s: GameState, p: Person) {
  const c = celebOf(s, p);
  if (!c) return undefined;
  const abroad = Object.entries(c.abroad).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([id, v]) => ({ id, name: COUNTRY_BY_ID[id]?.name ?? id, v }));
  return { c, total: totalFans(p), abroad, image: imageLabel(c.image) };
}
