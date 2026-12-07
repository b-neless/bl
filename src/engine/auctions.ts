// Auctions, storage units and appraisals. Each year your city's auction rooms
// hold real lots (with hidden true values — and the odd fake) and storage
// units sold unseen. You can pay for a pre-sale appraisal, set a maximum bid
// (proxy bidding against named rival bidders), get your own things appraised,
// and consign them for sale. Items only ever move — nothing appears from thin air.
import type { GameState, Person } from './types.js';
import type { Auction, Item } from './itypes.js';
import { R, log, pay, price, money, use, useCount, counter, newId } from './core.js';
import { spawn, move, consume, itemsAt, itemName, resaleValue, unitPrice, def as defOf, ownedBy } from './items.js';
import { itemDef } from '../content/items.js';
import { homePlace } from './places.js';
import { pickName, pickSurname } from './people.js';
import { itemAllowed } from './tech.js';

export const PREMIUM = 0.2; // buyer's premium
export const COMMISSION = 0.15; // seller's commission
const LOT_DEFS = ['graded_card', 'rare_vinyl', 'stamp_album', 'old_coins', 'antique_clock', 'antique_vase', 'oil_painting', 'signed_print', 'sculpture', 'sports_memorabilia', 'action_figure', 'model_train', 'fossil', 'meteorite', 'roman_coin', 'pocket_watch', 'typewriter', 'film_camera', 'globe', 'manuscript', 'wine_vintage', 'first_edition', 'watch_vintage'];
const JUNK_DEFS = ['old_clothes', 'broken_tv', 'magazines', 'photo_album', 'letters', 'christmas_decor', 'kitchenware_box', 'tools_rusty', 'mattress_old', 'bike_old', 'cd_box', 'lamp_old', 'trophy', 'vinyl', 'comic', 'trading_card'];
const APPRAISABLE = new Set(['collectible', 'art', 'jewellery', 'coin']);

export function auctionLock(s: GameState, p: Person): string | undefined {
  if (s.era === 'medieval') return 'There are no auction rooms here.';
  if (!p.alive) return 'Not possible.';
  if (p.home.kind === 'prison') return 'You are in prison.';
  return undefined;
}

export function houseName(p: Person): string { return `${p.city} Auction Rooms`; }

/** This year's sale in your city (created once a year, the same every time you look). */
export function cityAuctions(s: GameState, p: Person): Auction[] {
  const house = houseName(p);
  const mine = Object.values(s.world.auctions).filter((a) => a.house === house && a.y === s.year);
  if (mine.length || auctionLock(s, p)) return mine;
  const rng = R(s);
  const out: Auction[] = [];
  const allowed = (d: string) => { try { return !itemAllowed(s, itemDef(d)); } catch { return false; } };
  const lots = LOT_DEFS.filter(allowed);
  const junk = JUNK_DEFS.filter(allowed);
  const bidders = (n: number, value: number, kind: 'lot' | 'unit') => Array.from({ length: n }, () => {
    const style = rng.pick(['dealer', 'collector', 'collector', 'bargain hunter']);
    const f = style === 'dealer' ? rng.float(0.55, 0.85) : style === 'collector' ? rng.float(0.75, kind === 'lot' ? 1.35 : 1.6) : rng.float(0.35, 0.75);
    return { name: `${pickName(s, p.country, rng.chance(0.5) ? 'male' : 'female')} ${pickSurname(s, p.country)}`, max: Math.max(1, Math.round(value * f)), style };
  });
  // single lots
  for (let i = 0; i < 4 && lots.length; i++) {
    const id = newId(s, 'au');
    const d = rng.pick(lots);
    const fake = rng.chance(0.09);
    const worth = Math.round(Math.exp(rng.normal(0, 0.55)) * 100) / 100;
    const it = spawn(s, d, 1, `unit:${id}`, `u:${id}`, { q: rng.int(30, 95), cond: rng.int(40, 100), made: s.year - rng.int(20, 150), prov: `Consigned to ${house}`, worth, fake, force: true });
    const shown = unitPrice(s, itemDef(d), p.country);
    const truth = resaleValue(s, it, p.country);
    const est: [number, number] = [nice(shown * 0.6), nice(shown * 1.1)];
    out.push({ id, house, kind: 'lot', title: itemName(it), y: s.year, items: [it.id], estimate: est, reserve: nice(est[0] * 0.6), start: nice(est[0] * 0.5), bidders: bidders(rng.int(2, 5), fake ? shown * 0.9 : Math.max(truth, shown * 0.7), 'lot'), state: 'open' });
  }
  // storage units, sold unseen
  for (let i = 0; i < 2 && junk.length; i++) {
    const id = newId(s, 'au');
    const n = rng.int(6, 13);
    const items: Item[] = [];
    for (let k = 0; k < n; k++) items.push(spawn(s, rng.pick(junk), 1, `unit:${id}`, `u:${id}`, { q: rng.int(10, 70), cond: rng.int(10, 90), made: s.year - rng.int(5, 60), prov: 'Abandoned in a storage unit', force: true }));
    const treasures = rng.chance(0.12) ? rng.int(2, 3) : rng.chance(0.45) ? 1 : 0;
    for (let k = 0; k < treasures && lots.length; k++) items.push(spawn(s, rng.pick(lots), 1, `unit:${id}`, `u:${id}`, { q: rng.int(30, 90), cond: rng.int(30, 95), made: s.year - rng.int(20, 120), prov: 'Abandoned in a storage unit', worth: Math.round(Math.exp(rng.normal(0, 0.6)) * 100) / 100, fake: rng.chance(0.1), force: true }));
    // you only see what's near the door
    const visible = items.slice(0, 3);
    const seen = visible.reduce((a, x) => a + resaleValue(s, x, p.country), 0);
    const est: [number, number] = [nice(seen * 0.8 + price(s, p.country, 40)), nice(seen * 1.8 + price(s, p.country, 200))];
    out.push({ id, house, kind: 'unit', title: `Storage unit ${rng.int(1, 40)}${rng.pick(['A', 'B', 'C', 'D'])} — ${rng.pick(['5×5', '5×10', '10×10', '10×15'])}`, y: s.year, items: items.map((x) => x.id), estimate: est, reserve: price(s, p.country, 25), start: price(s, p.country, 25), bidders: bidders(rng.int(3, 6), (est[0] + est[1]) / 2, 'unit'), state: 'open', hint: visible.map((x) => itemName(x)) });
  }
  for (const a of out) s.world.auctions[a.id] = a;
  return out;
}

export function auctionById(s: GameState, id: string): Auction | undefined { return s.world.auctions[id]; }

/** The current price: the second-highest rival maximum (at least the start). */
export function currentPrice(a: Auction): number {
  const maxes = a.bidders.map((b) => b.max).sort((x, y) => y - x);
  return Math.max(a.start, maxes[1] ?? a.start);
}
/** Round to a sensible auction figure (whole units, by the bidding step). */
export function nice(amount: number): number { const st = increment(amount); return Math.max(st, Math.round(amount / st) * st); }
export function increment(amount: number): number {
  const mag = Math.pow(10, Math.max(0, Math.floor(Math.log10(Math.max(1, amount))) - 1));
  return Math.max(1, mag * (amount / mag >= 50 ? 5 : 2));
}

export function bidLock(s: GameState, p: Person, a: Auction | undefined, max: number): string | undefined {
  const l = auctionLock(s, p);
  if (l) return l;
  if (!a || a.state !== 'open' || a.y !== s.year) return 'This sale is over.';
  if (a.seller === p.id) return 'You can’t bid on your own lot.';
  if (!Number.isFinite(max) || max < a.start) return `Bidding starts at ${money(s, a.start)}.`;
  if (p.cash < Math.round(max * (1 + PREMIUM)) && p.cash < Math.round(a.start * (1 + PREMIUM))) return 'You can’t cover that bid plus the buyer’s premium.';
  return undefined;
}

/**
 * Proxy bidding: you set the most you'll pay. If that beats every rival, you win
 * at one increment above the best rival; otherwise the best rival wins.
 */
export function placeBid(s: GameState, p: Person, auctionId: string, max: number): { won: boolean; text: string; log: string[] } {
  const a = auctionById(s, auctionId);
  const lock = bidLock(s, p, a, max);
  if (lock || !a) return { won: false, text: lock ?? 'Not possible.', log: [] };
  const rng = R(s);
  const rivals = [...a.bidders].sort((x, y) => y.max - x.max);
  const best = rivals[0];
  const lines: string[] = [];
  let priceNow = a.start;
  // narrate the room
  const steps = rivals.filter((r) => r.max > a.start).slice(0, 4).reverse();
  for (const r of steps) { priceNow = nice(Math.min(r.max, Math.max(priceNow + increment(priceNow), r.max * rng.float(0.6, 0.95)))); lines.push(`${r.name} (${r.style}) bids ${money(s, priceNow)}`); }
  if (!best || max > best.max) {
    const hammer = Math.min(max, nice(Math.max(a.start, (best?.max ?? a.start) + increment(best?.max ?? a.start))));
    const premium = Math.round(hammer * PREMIUM);
    const total = hammer + premium;
    if (p.cash < total) return { won: false, text: `You would need ${money(s, total)} including the buyer’s premium.`, log: lines };
    lines.push(`You bid ${money(s, hammer)} — going once, going twice… sold!`);
    pay(s, p, -total, 'Auctions', `${a.title} (hammer ${money(s, hammer)} + ${Math.round(PREMIUM * 100)}% premium)`);
    const home = homePlace(s, p);
    const room = home.rooms[0]!;
    for (const id of a.items) { const it = s.world.items[id]; if (it) move(s, id, it.qty, `r:${room}`, p.id, `Bought at ${a.house}`); }
    a.state = 'sold'; a.price = hammer; a.buyer = p.id; a.fee = premium;
    counter(s, 'auctionWins');
    if (a.kind === 'unit') a.opened = true;
    const reveal = a.kind === 'unit' ? unitReveal(s, p, a) : '';
    log(s, `I won ${a.title} at ${a.house} for ${money(s, hammer)}.${reveal ? ' ' + reveal : ''}`, 'good');
    return { won: true, text: `Sold to you for ${money(s, hammer)} (+${money(s, premium)} premium).${reveal ? ' ' + reveal : ''}`, log: lines };
  }
  lines.push(`You go to ${money(s, max)}… ${best.name} goes higher. Sold to ${best.name} for ${money(s, Math.min(best.max, max + increment(max)))}.`);
  closeLot(s, a, best.name, Math.min(best.max, max + increment(max)));
  return { won: false, text: `Outbid — ${best.name} wanted it more.`, log: lines };
}

function unitReveal(s: GameState, p: Person, a: Auction): string {
  const items = a.items.map((id) => s.world.items[id]).filter((x): x is Item => !!x);
  const worth = items.reduce((t, x) => t + resaleValue(s, x, p.country), 0);
  const gems = items.filter((x) => APPRAISABLE.has(defOf(x).cat) && !x.fake && resaleValue(s, x, p.country) > price(s, p.country, 300));
  if (gems.length) counter(s, 'storageFinds');
  return gems.length ? `Inside, under the junk: ${gems.map((x) => itemName(x)).join(', ')}!` : worth > (a.price ?? 0) * 1.5 ? 'Mostly junk — but sellable junk.' : 'Mostly junk.';
}

function closeLot(s: GameState, a: Auction, buyer: string, hammer: number): void {
  a.state = hammer >= a.reserve ? 'sold' : 'unsold';
  a.price = hammer;
  a.buyer = buyer;
  // the lot leaves with its new owner (outside the simulation)
  for (const id of a.items) { const it = s.world.items[id]; if (it) consume(s, id, it.qty); }
}

/** Lots nobody (you) bid on are sold to rivals when the year turns. */
export function auctionsYearTick(s: GameState): void {
  for (const a of Object.values(s.world.auctions)) {
    if (a.state === 'open' && a.y < s.year && !a.seller) {
      const best = [...a.bidders].sort((x, y) => y.max - x.max);
      closeLot(s, a, best[0]?.name ?? 'nobody', Math.max(a.start, best[1]?.max ?? a.start));
    }
  }
  // keep a few years of history
  for (const [id, a] of Object.entries(s.world.auctions)) if (a.y < s.year - 3 && a.state !== 'open') delete s.world.auctions[id];
}

// ------------------------------------------------------------ appraisals
export function appraisalFee(s: GameState, p: Person, it: Item): number {
  return Math.max(price(s, p.country, 40), Math.round(unitPrice(s, defOf(it), p.country) * 0.03));
}
export function appraiseLock(s: GameState, p: Person, it: Item | undefined): string | undefined {
  const l = auctionLock(s, p);
  if (l) return l;
  if (!it || !(it.owner === p.id || it.loc.startsWith('u:'))) return 'Not possible.';
  if (!APPRAISABLE.has(defOf(it).cat)) return 'Appraisers only value collectibles, art, jewellery and coins.';
  if (it.appraised !== undefined) return 'Already appraised.';
  if (p.cash < appraisalFee(s, p, it)) return `An appraisal costs ${money(s, appraisalFee(s, p, it))}.`;
  return undefined;
}
/** Value an item you own — or a lot before you bid on it. */
export function appraise(s: GameState, p: Person, itemId: string): string {
  const it = s.world.items[itemId];
  const lock = appraiseLock(s, p, it);
  if (lock || !it) return lock ?? 'Not possible.';
  const fee = appraisalFee(s, p, it);
  pay(s, p, -fee, 'Auctions', `Appraisal of ${itemName(it)}`);
  it.appraised = resaleValue(s, it, p.country);
  use(s, 'appraisals');
  if (it.fake) { log(s, `The appraiser turned the ${itemName(it)} over and frowned: it’s a reproduction. Worth ${money(s, it.appraised)}.`, 'bad'); return `It’s a fake. Worth about ${money(s, it.appraised)}.`; }
  const shown = unitPrice(s, defOf(it), p.country);
  const verdict = it.appraised > shown * 1.3 ? 'More than I hoped!' : it.appraised < shown * 0.5 ? 'Less than I hoped.' : 'About what I expected.';
  return `Appraised at ${money(s, it.appraised)}. ${verdict}`;
}

// ------------------------------------------------------------ selling your own things
export function consignLock(s: GameState, p: Person, it: Item | undefined): string | undefined {
  const l = auctionLock(s, p);
  if (l) return l;
  if (!it || it.owner !== p.id) return 'You don’t own that.';
  const d = defOf(it);
  if (d.cat === 'keepsake' || d.cat === 'document') return 'Nobody bids on keepsakes.';
  if (it.eq) return 'Take it off first.';
  if (useCount(s, 'consign') >= 6) return 'The auction rooms won’t take more from you this year.';
  return undefined;
}
export function consign(s: GameState, p: Person, itemId: string): string {
  const it = s.world.items[itemId];
  const lock = consignLock(s, p, it);
  if (lock || !it) return lock ?? 'Not possible.';
  use(s, 'consign');
  const rng = R(s);
  const truth = resaleValue(s, it, p.country);
  const known = it.appraised !== undefined;
  // bidders guess; an appraisal certificate makes them confident
  const maxes = Array.from({ length: rng.int(1, 5) }, () => Math.round(truth * rng.float(known ? 0.75 : 0.45, known ? 1.3 : 1.25)));
  maxes.sort((a, b) => b - a);
  const hammer = Math.max(0, Math.round(Math.min(maxes[0] ?? 0, (maxes[1] ?? maxes[0]! * 0.7) + increment(maxes[1] ?? 1))));
  const name = itemName(it);
  if (hammer <= 0) { return `Nobody bid on the ${name}. It came back to me.`; }
  const fee = Math.round(hammer * COMMISSION);
  consume(s, itemId, it.qty);
  pay(s, p, hammer - fee, 'Auctions', `Sold ${name} at auction (hammer ${money(s, hammer)} − ${Math.round(COMMISSION * 100)}% commission)`);
  if (hammer > price(s, p.country, 5000)) log(s, `My ${name} sold at auction for ${money(s, hammer)}.`, 'good');
  return `The hammer fell at ${money(s, hammer)}. After commission I got ${money(s, hammer - fee)}.`;
}

/** Your things worth taking to an appraiser or an auction. */
export function sellables(s: GameState, p: Person): Item[] {
  return ownedBy(s, p.id).filter((it) => !it.eq && !['keepsake', 'document', 'food', 'drink', 'ingredient', 'produce', 'seed'].includes(defOf(it).cat)).sort((a, b) => (APPRAISABLE.has(defOf(b).cat) ? 1 : 0) - (APPRAISABLE.has(defOf(a).cat) ? 1 : 0) || resaleValue(s, b, p.country) - resaleValue(s, a, p.country)).slice(0, 40);
}

export function lotItems(s: GameState, a: Auction): Item[] { return itemsAt(s, `u:${a.id}`); }
