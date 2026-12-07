// Business ownership: found, run, grow, sell, float and inherit companies.
import { clamp } from './rng.js';
import type { GameState, Person, Business } from './types.js';
import { R, ageOf, log, stat, ext, price, pay, money, newId, counter, toUsd } from './core.js';
import { meetsReq, reqText } from './education.js';
import { creditScore } from './finance.js';
import { INDUSTRIES, INDUSTRY_BY_ID, BIZ_NAME_A, ZOO_ANIMALS, MUSEUM_EXHIBITS, type Industry } from '../content/business.js';
import { track } from '../content/careers.js';
import { venueYear, returnDisplays } from './venues.js';

export function ownedBusinesses(s: GameState, p: Person, includeClosed = false): Business[] {
  return Object.values(s.businesses).filter((b) => b.ownerId === p.id && (includeClosed || !b.closed));
}

export function industryOf(b: Business): Industry {
  const i = INDUSTRY_BY_ID[b.industry];
  if (!i) throw new Error('Unknown industry ' + b.industry);
  return i;
}

export function foundLock(s: GameState, p: Person, ind: Industry, financing: 'cash' | 'loan'): string | undefined {
  const age = ageOf(s, p);
  if (age < ind.minAge) return `You must be ${ind.minAge} to start this business.`;
  if (p.home.kind === 'prison') return 'Not possible from prison.';
  if (ind.special === 'casino' && !s.opts.gambling) return 'Gambling content is turned off in settings.';
  if (ind.req && !meetsReq(p, ind.req)) return `Requires: ${reqText(ind.req)}.`;
  if (ownedBusinesses(s, p).length >= 8) return 'You already run eight businesses.';
  const cost = price(s, p.country, ind.startCost);
  if (financing === 'cash' && p.cash < cost) return `Needs ${money(s, cost)} in cash.`;
  if (financing === 'loan') {
    if (creditScore(p) < 600) return 'Banks need a credit score of at least 600 for a business loan.';
    if (p.cash < Math.round(cost * 0.3)) return `You need ${money(s, Math.round(cost * 0.3))} (30%) of your own money.`;
  }
  return undefined;
}

export function foundBusiness(s: GameState, p: Person, industryId: string, financing: 'cash' | 'loan', name?: string): string {
  const ind = INDUSTRY_BY_ID[industryId];
  if (!ind) return 'Unknown industry.';
  const lock = foundLock(s, p, ind, financing);
  if (lock) return lock;
  const rng = R(s);
  const cost = price(s, p.country, ind.startCost);
  const own = financing === 'cash' ? cost : Math.round(cost * 0.3);
  pay(s, p, -own, 'Business', `Founded ${ind.name}`);
  const id = newId(s, 'b');
  const nm = (name?.trim() || `${rng.pick(BIZ_NAME_A)} ${ind.name.split(' ').slice(-1)[0]}`).slice(0, 40);
  const b: Business = {
    id, name: nm, industry: ind.id, founded: s.year, ownerId: p.id, stake: 100,
    cash: Math.round(cost * 0.25), debt: cost - own, debtRate: s.econ.rate + 0.05,
    staff: ind.special ? 12 : 2, wageLevel: 1, priceLevel: 1, marketing: 1, quality: 45 + rng.int(0, 10), reputation: 40, morale: 60, branches: 1,
    upgrades: [], collection: [], invested: Math.round(cost * 0.6), manager: false, public: false, valuation: Math.round(cost * 0.6), history: [],
  };
  if (ind.special === 'zoo') b.collection.push(rng.pick(ZOO_ANIMALS), rng.pick(ZOO_ANIMALS));
  if (ind.special === 'museum') b.collection.push(...rng.shuffle([...MUSEUM_EXHIBITS]).slice(0, 3));
  s.businesses[id] = b;
  counter(s, 'businessesFounded');
  stat(p, 'happiness', 6);
  ext(p, 'stress', 6);
  return `I founded ${b.name}, a ${ind.name.toLowerCase()}${financing === 'loan' ? ` with a ${money(s, b.debt)} business loan` : ''}.`;
}

// ------------------------------------------------------------ decisions
export interface BizAction { id: string; label: string; detail?: string; locked?: string; group: string; danger?: boolean }

export function upgradeCost(s: GameState, p: Person, b: Business): number {
  return price(s, p.country, industryOf(b).startCost * 0.22 * (1 + b.upgrades.length * 0.35));
}
export function branchCost(s: GameState, p: Person, b: Business): number {
  return price(s, p.country, industryOf(b).startCost * 0.75 * (1 + (b.branches - 1) * 0.15));
}

export function bizActions(s: GameState, p: Person, b: Business): BizAction[] {
  const ind = industryOf(b);
  const once = (k: string) => ((s.yearUse[`biz:${b.id}:${k}`] ?? 0) >= 1 ? 'Already done this year.' : undefined);
  const up = upgradeCost(s, p, b);
  const nextUp = ind.upgrades[b.upgrades.length];
  const br = branchCost(s, p, b);
  const fund = (c: number) => (b.cash + p.cash < c ? `Costs ${money(s, c)} — not enough in the business or your own account.` : undefined);
  const a: BizAction[] = [
    { id: 'hire', group: 'Team', label: 'Hire 1 employee' },
    { id: 'hire5', group: 'Team', label: 'Hire 5 employees' },
    { id: 'fire', group: 'Team', label: 'Let 1 employee go', ...(b.staff <= 1 ? { locked: 'You need at least one employee.' } : {}) },
    { id: 'manager', group: 'Team', label: b.manager ? 'Dismiss the general manager' : 'Hire a general manager', detail: b.manager ? '' : 'runs day-to-day operations' },
    { id: 'teamday', group: 'Team', label: 'Team-building day', ...(once('teamday') ? { locked: once('teamday')! } : {}) },
    { id: 'wage:0.85', group: 'Pay & prices', label: 'Pay below market', ...(b.wageLevel === 0.85 ? { locked: 'Current setting.' } : {}) },
    { id: 'wage:1', group: 'Pay & prices', label: 'Pay market rate', ...(b.wageLevel === 1 ? { locked: 'Current setting.' } : {}) },
    { id: 'wage:1.2', group: 'Pay & prices', label: 'Pay above market', ...(b.wageLevel === 1.2 ? { locked: 'Current setting.' } : {}) },
    { id: 'price:0.85', group: 'Pay & prices', label: 'Budget prices', ...(b.priceLevel === 0.85 ? { locked: 'Current setting.' } : {}) },
    { id: 'price:1', group: 'Pay & prices', label: 'Standard prices', ...(b.priceLevel === 1 ? { locked: 'Current setting.' } : {}) },
    { id: 'price:1.2', group: 'Pay & prices', label: 'Premium prices', ...(b.priceLevel === 1.2 ? { locked: 'Current setting.' } : {}) },
    ...[0, 1, 2, 3].map((m) => ({ id: 'mkt:' + m, group: 'Marketing', label: ['No marketing', 'Light marketing (2%)', 'Strong marketing (6%)', 'Blitz campaign (12%)'][m]!, ...(b.marketing === m ? { locked: 'Current setting.' } : {}) })),
    { id: 'upgrade', group: 'Growth', label: nextUp ? `Invest: ${nextUp}` : 'Refresh & modernise', detail: money(s, up), ...(fund(up) ? { locked: fund(up)! } : once('upgrade') ? { locked: once('upgrade')! } : {}) },
    { id: 'branch', group: 'Growth', label: ind.special ? 'Expand the site' : 'Open a new branch', detail: money(s, br), ...(fund(br) ? { locked: fund(br)! } : b.branches >= 25 ? { locked: 'Maximum size reached.' } : once('branch') ? { locked: once('branch')! } : {}) },
  ];
  if (ind.special === 'airline') { const i = a.findIndex((x) => x.id === 'branch'); if (i >= 0) a.splice(i, 1); }
  if (ind.special === 'hotel') { const br2 = a.find((x) => x.id === 'branch'); if (br2) br2.label = 'Open another hotel in a new city'; }
  if (ind.special === 'casino') a.push({ id: 'tables', group: 'Collection', label: 'Add gaming tables & a headline show', detail: money(s, Math.round(up * 0.6)), ...(fund(Math.round(up * 0.6)) ? { locked: fund(Math.round(up * 0.6))! } : once('tables') ? { locked: once('tables')! } : {}) });
  a.push(
    { id: 'dividend', group: 'Money', label: 'Take a dividend (25% of business cash)', ...(b.cash <= 0 ? { locked: 'The business has no spare cash.' } : {}) },
    { id: 'inject', group: 'Money', label: 'Invest your own money', detail: money(s, price(s, p.country, 10000)), ...(p.cash < price(s, p.country, 10000) ? { locked: 'Not enough personal cash.' } : {}) },
    { id: 'repay', group: 'Money', label: 'Repay business debt', ...(b.debt <= 0 ? { locked: 'No debt.' } : b.cash <= 0 ? { locked: 'No cash to repay with.' } : {}) },
    { id: 'borrow', group: 'Money', label: 'Borrow for expansion', detail: money(s, price(s, p.country, ind.startCost * 0.3)), ...(b.debt > price(s, p.country, ind.startCost * 2) ? { locked: 'The bank will not lend more.' } : {}) },
    { id: 'ipo', group: 'Ownership', label: 'Float on the stock market (sell 30%)', ...(b.public ? { locked: 'Already public.' } : toUsd(s, p.country, b.valuation) < 40e6 ? { locked: 'Needs a valuation of about $40m (USD-equivalent).' } : {}) },
    { id: 'sell', group: 'Ownership', label: 'Sell the business', detail: `≈ ${money(s, Math.round(b.valuation * b.stake / 100))}`, danger: true },
  );
  return a;
}

export function bizAction(s: GameState, p: Person, b: Business, id: string, arg?: number): string {
  const act = bizActions(s, p, b).find((x) => x.id === id);
  if (!act) return 'Not available.';
  if (act.locked) return act.locked;
  const ind = industryOf(b);
  const rng = R(s);
  s.yearUse[`biz:${b.id}:${id}`] = (s.yearUse[`biz:${b.id}:${id}`] ?? 0) + 1;
  const spend = (c: number, what: string) => {
    const fromBiz = Math.min(Math.max(0, b.cash), c);
    b.cash -= fromBiz;
    if (c - fromBiz > 0) pay(s, p, -(c - fromBiz), 'Business', `${what} — ${b.name}`);
  };
  if (id.startsWith('wage:')) { b.wageLevel = Number(id.slice(5)); b.morale = Math.round(clamp(b.morale + (b.wageLevel - 1) * 60)); return `I set pay at ${b.name} to ${act.label.toLowerCase()}.`; }
  if (id.startsWith('price:')) { b.priceLevel = Number(id.slice(6)); return `${b.name} now charges ${act.label.toLowerCase()}.`; }
  if (id.startsWith('mkt:')) { b.marketing = Number(id.slice(4)); return `Marketing set to: ${act.label.toLowerCase()}.`; }
  switch (id) {
    case 'hire': case 'hire5': { const n = id === 'hire5' ? 5 : 1; b.staff += n; b.morale = Math.round(clamp(b.morale + 1)); return `${b.name} hired ${n} new ${n > 1 ? 'people' : 'person'}. Team size: ${b.staff}.`; }
    case 'fire': { b.staff -= 1; const sev = Math.round(price(s, p.country, ind.wage) * b.wageLevel * 0.15); b.cash -= sev; b.morale = Math.round(clamp(b.morale - 6)); return `I let one employee go (${money(s, sev)} severance). The team is nervous.`; }
    case 'manager': b.manager = !b.manager; return b.manager ? `I hired a general manager to run ${b.name} day-to-day.` : `I took back day-to-day control of ${b.name}.`;
    case 'teamday': { const c = price(s, p.country, 120) * b.staff; spend(c, 'Team day'); b.morale = Math.round(clamp(b.morale + 10)); return `I took the team out for a day of ${rng.pick(['go-karting', 'escape rooms', 'a long lunch', 'hiking', 'bowling'])}. Morale is up.`; }
    case 'upgrade': {
      const c = upgradeCost(s, p, b);
      spend(c, 'Upgrade');
      const nm = ind.upgrades[b.upgrades.length] ?? 'Modernisation';
      b.upgrades.push(nm); b.quality = Math.round(clamp(b.quality + 12)); b.invested += c;
      return `${b.name} invested ${money(s, c)} in ${nm.toLowerCase()}. Quality improved.`;
    }
    case 'branch': {
      const c = branchCost(s, p, b);
      spend(c, 'Expansion');
      b.branches += 1; b.staff += ind.special === 'hotel' && b.hotel ? Math.round(b.staff / Math.max(1, b.branches - 1)) : ind.special ? 6 : 2; b.invested += c;
      counter(s, 'branchesOpened');
      return ind.special ? `${b.name} expanded its site.` : `${b.name} opened branch number ${b.branches} in ${rng.pick([p.city, 'a nearby town', 'the city centre', 'a retail park', 'the next city over'])}.`;
    }
    case 'animal': case 'exhibit': case 'tables': {
      const c = Math.round(upgradeCost(s, p, b) * 0.6);
      spend(c, 'Collection');
      const item = id === 'animal' ? rng.pick(ZOO_ANIMALS.filter((x) => !b.collection.includes(x)).concat(ZOO_ANIMALS).slice(0, 12)) : id === 'exhibit' ? rng.pick(MUSEUM_EXHIBITS.filter((x) => !b.collection.includes(x)).concat(MUSEUM_EXHIBITS).slice(0, 10)) : `${rng.pick(['Blackjack', 'Roulette', 'Poker', 'Baccarat'])} tables & "${rng.pick(['Starlight', 'Velvet Nights', 'Magic Hour', 'Neon Dreams'])}" show`;
      b.collection.push(item); b.quality = Math.round(clamp(b.quality + 8)); b.reputation = Math.round(clamp(b.reputation + 6)); b.invested += c;
      return id === 'animal' ? `${b.name} welcomed ${item.toLowerCase()} to a new habitat. Visitors are delighted.` : id === 'exhibit' ? `${b.name} acquired: ${item}. Critics are taking notice.` : `${b.name} added ${item}.`;
    }
    case 'dividend': {
      const amt = Math.round(b.cash * 0.25 * b.stake / 100);
      b.cash -= Math.round(b.cash * 0.25);
      const tax = Math.round(amt * 0.15);
      pay(s, p, amt - tax, 'Business', `Dividend from ${b.name} (after 15% tax)`);
      return `I paid myself a dividend of ${money(s, amt - tax)} from ${b.name}.`;
    }
    case 'inject': { const c = arg !== undefined && arg >= 100 ? Math.round(arg) : price(s, p.country, 10000); if (p.cash < c) return 'Not enough personal cash.'; pay(s, p, -c, 'Business', `Capital injection — ${b.name}`); b.cash += c; return `I put ${money(s, c)} of my own money into ${b.name}.`; }
    case 'repay': { const c = Math.min(b.debt, Math.max(0, b.cash)); b.cash -= c; b.debt -= c; return `${b.name} repaid ${money(s, c)} of debt.${b.debt === 0 ? ' It is now debt-free!' : ''}`; }
    case 'borrow': { const c = price(s, p.country, ind.startCost * 0.3); if (creditScore(p) < 560) return 'The bank declined: your credit score is too low.'; b.debt += c; b.cash += c; b.debtRate = s.econ.rate + 0.05; return `${b.name} borrowed ${money(s, c)}.`; }
    case 'ipo': {
      const raised = Math.round(b.valuation * 0.3 * rng.float(0.9, 1.15));
      b.stake = 70; b.public = true;
      pay(s, p, Math.round(raised * 0.8), 'Business', `IPO of ${b.name} (after fees and tax)`);
      counter(s, 'ipos');
      ext(p, 'fame', 10);
      s.econ.headlines.push({ y: s.year, t: `${b.name} floated on the stock market, valuing the company at ${money(s, b.valuation)}.` });
      return `${b.name} floated on the stock market! I sold 30% and received ${money(s, Math.round(raised * 0.8))}.`;
    }
    case 'sell': return sellBusiness(s, p, b, arg);
  }
  return 'Nothing happened.';
}

/** score: optional negotiation mini-game result 0..1 */
export function sellBusiness(s: GameState, p: Person, b: Business, score?: number): string {
  const rng = R(s);
  const mult = score !== undefined ? 0.8 + score * 0.4 : rng.float(0.85, 1.1);
  const gross = Math.max(0, Math.round(b.valuation * b.stake / 100 * mult));
  const tax = Math.round(gross * 0.1);
  pay(s, p, gross - tax, 'Business', `Sale of ${b.name} (after 10% tax)`);
  b.closed = s.year;
  returnDisplays(s, b);
  b.closedReason = 'Sold';
  counter(s, 'businessesSold');
  return `I sold ${b.name} for ${money(s, gross)} (${money(s, gross - tax)} after tax).`;
}

export function renameBusiness(b: Business, name: string): string {
  const n = name.trim().slice(0, 40);
  if (!n) return 'Enter a name.';
  b.name = n;
  return `The business is now called ${n}.`;
}

// ------------------------------------------------------------ yearly simulation
export interface BizYear { revenue: number; profit: number; demand: number; capacity: number }

export function bizTick(s: GameState, b: Business): BizYear | undefined {
  if (b.closed) return undefined;
  const owner = s.people[b.ownerId];
  if (!owner) { b.closed = s.year; b.closedReason = 'Owner lost'; return undefined; }
  const rng = R(s);
  const ind = industryOf(b);
  const isPlayerOwned = owner.id === s.playerId;
  const c = owner.country;
  const econ = { boom: 1.15, growth: 1, slowdown: 0.9, recession: 0.74 }[s.econ.phase];
  const econF = 1 + (econ - 1) * ind.cyclical;
  const elasticity = b.priceLevel === 0.85 ? 1.3 : b.priceLevel === 1.2 ? 0.72 : 1;
  const mkt = [0, 0.08, 0.18, 0.3][b.marketing] ?? 0;
  const venue = venueYear(s, b, isPlayerOwned);
  const collectionBoost = venue ? venue.boost : ind.special ? 1 + Math.min(1.2, b.collection.length * 0.08) : 1;
  const absent = !b.manager && owner.job && !track(owner.job.trackId).partTime ? 0.9 : 1;
  const demand = price(s, c, ind.marketSize) * b.branches * econF * (0.35 + b.reputation / 100 * 0.85) * (0.65 + b.quality / 100 * 0.7) * elasticity * b.priceLevel * (1 + mkt) * collectionBoost * rng.float(0.85, 1.15);
  const capacity = b.staff * price(s, c, ind.revenuePerStaff) * (0.7 + b.morale / 300) * b.priceLevel * absent;
  const revenue = venue?.revenue !== undefined ? venue.revenue : Math.round(Math.max(0, Math.min(demand, capacity)));
  const wages = Math.round(b.staff * price(s, c, ind.wage) * b.wageLevel);
  const rent = Math.round(b.branches * price(s, c, ind.rent));
  const cogs = Math.round(revenue * ind.cogs / Math.sqrt(b.priceLevel));
  const marketing = Math.round(revenue * ([0, 0.02, 0.06, 0.12][b.marketing] ?? 0));
  const interest = Math.round(b.debt * b.debtRate);
  const managerPay = b.manager ? Math.round(price(s, c, ind.wage) * 2) : 0;
  const upkeep = Math.round(b.invested * 0.02);
  const profit = revenue - wages - rent - cogs - marketing - interest - managerPay - upkeep - (venue?.cost ?? 0);
  const tax = Math.max(0, Math.round(profit * 0.2));
  b.cash += profit - tax;
  // drifts
  const util = venue?.staffNeed ? venue.staffNeed / Math.max(1, b.staff) : capacity > 0 ? demand / capacity : 0;
  b.morale = Math.round(clamp(b.morale + (50 + (b.wageLevel - 1) * 90 - b.morale) * 0.25 - (util > 1.15 ? 8 : 0) + rng.normal(0, 3)));
  b.quality = Math.round(clamp(b.quality - 3 + (b.morale > 70 ? 2 : 0) + rng.normal(0, 1.5)));
  b.reputation = Math.round(clamp(b.reputation + (b.quality - 55) / 8 + b.marketing * 1.5 - (util > 1.25 ? 4 : 0) + rng.normal(0, 3)));
  // the general manager right-sizes the team
  if (b.manager) {
    const need = venue?.staffNeed ?? Math.max(1, Math.round(demand / Math.max(1, price(s, c, ind.revenuePerStaff) * b.priceLevel * (0.7 + b.morale / 300)) * 1.05));
    b.staff = Math.max(1, Math.round(b.staff + (need - b.staff) * 0.6));
  }
  // random business news
  const news: string[] = [];
  const roll = rng.next();
  if (roll < 0.06) { b.reputation = Math.round(clamp(b.reputation + 12)); news.push(`A glowing review of ${b.name} went viral.`); }
  else if (roll < 0.1) { const fine = Math.round(revenue * 0.02); b.cash -= fine; b.reputation = Math.round(clamp(b.reputation - 5)); news.push(`${b.name} was fined ${money(s, fine)} after a ${rng.pick(['health and safety', 'licensing', 'environmental', 'employment'])} inspection.`); }
  else if (roll < 0.14) { b.morale = Math.round(clamp(b.morale - 10)); news.push(`A key employee left ${b.name} for a rival.`); }
  else if (roll < 0.18) { b.reputation = Math.round(clamp(b.reputation - 6)); news.push(`A new competitor opened near ${b.name}.`); }
  else if (roll < 0.2 && b.quality > 70) { b.reputation = Math.round(clamp(b.reputation + 8)); news.push(`${b.name} won an industry award!`); counter(s, 'bizAwards'); }
  // financing & insolvency
  if (b.cash < 0) {
    const limit = Math.max(price(s, c, ind.startCost), revenue * 1.5);
    if (b.debt - b.cash <= limit) { b.debt += -b.cash; b.cash = 0; news.push(`${b.name} drew on its overdraft to cover a loss.`); }
    else {
      b.closed = s.year; b.closedReason = 'Insolvent';
      returnDisplays(s, b);
      if (isPlayerOwned) { log(s, `${b.name} ran out of money and went into administration. The business has closed.`, 'bad'); stat(owner, 'happiness', -12); }
      return { revenue, profit, demand, capacity };
    }
  }
  // valuation: earnings multiple + net assets
  b.history.push({ y: s.year, revenue, profit, staff: b.staff, demand: Math.round(demand) });
  if (b.history.length > 60) b.history.shift();
  const recent = b.history.slice(-3);
  const avgProfit = recent.reduce((a, h) => a + h.profit, 0) / recent.length;
  const multiple = { Technology: 9, Media: 7, Health: 8 }[ind.sector] ?? 5;
  b.invested = Math.round(b.invested * 0.96);
  b.valuation = Math.max(0, Math.round(Math.max(0, avgProfit) * multiple + b.cash - b.debt + b.invested * 0.6 + revenue * 0.15));
  if (isPlayerOwned) {
    for (const n of news) log(s, n, n.includes('fined') || n.includes('left') || n.includes('competitor') ? 'bad' : n.includes('overdraft') ? 'neutral' : 'good');
    if (toUsd(s, c, revenue) > 5e6) ext(owner, 'fame', 1);
    if (!b.manager) ext(owner, 'stress', 3);
  }
  return { revenue, profit, demand, capacity };
}

export function businessesTick(s: GameState): void {
  for (const b of Object.values(s.businesses)) bizTick(s, b);
}

/** On death the family's businesses pass to the first heir. */
export function inheritBusinesses(s: GameState, from: Person, heirs: Person[]): void {
  for (const b of ownedBusinesses(s, from)) {
    if (heirs[0]) b.ownerId = heirs[0].id;
    else { b.closed = s.year; b.closedReason = 'Owner died without heirs'; }
  }
}

export function industryLock(s: GameState, p: Person, ind: Industry): string | undefined {
  return foundLock(s, p, ind, 'loan') && foundLock(s, p, ind, 'cash') ? foundLock(s, p, ind, 'cash') : undefined;
}

export { INDUSTRIES };
