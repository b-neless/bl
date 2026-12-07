import { cheatOn } from './cheatflags.js';
// Personal finance, taxes, loans, property, vehicles, investments and the economy.
import { clamp } from './rng.js';
import type { GameState, Person, Economy, Asset, Loan } from './types.js';
import { R, ageOf, log, stat, price, wage, pay, newId, money, toUsd, localFxFactor, player, diffMul } from './core.js';
import { uninhabitable } from './build.js';
import { country } from '../content/world.js';
import { SECURITIES, HOME_BY_ID, VEHICLE_BY_ID, ITEM_BY_ID, RENTALS, PETS } from '../content/catalog.js';
import { track } from '../content/careers.js';

// ------------------------------------------------------------ economy
export function newEconomy(startYear: number): Economy {
  const pl = Math.pow(1.03, startYear - 2026);
  return {
    phase: 'growth', phaseYears: 0, inflation: 0.025, rate: 0.03, priceLevel: pl, housing: 1, index: [1000],
    companies: SECURITIES.map((x) => ({ id: x.id, name: x.name, sector: x.sector, price: Math.max(100, Math.round(x.price * pl)), hist: [], dividend: x.dividend, vol: x.vol, alive: true })),
    headlines: [],
  };
}

const NEXT_PHASE: Record<Economy['phase'], [Economy['phase'], number][]> = {
  boom: [['boom', 0.45], ['slowdown', 0.55]],
  growth: [['growth', 0.62], ['boom', 0.2], ['slowdown', 0.18]],
  slowdown: [['growth', 0.4], ['recession', 0.35], ['slowdown', 0.25]],
  recession: [['recession', 0.35], ['growth', 0.65]],
};
const PHASE_RET: Record<Economy['phase'], number> = { boom: 0.16, growth: 0.08, slowdown: -0.02, recession: -0.17 };

export function economyTick(s: GameState): void {
  const e = s.econ;
  const rng = R(s);
  const before = e.phase;
  const opts = NEXT_PHASE[e.phase];
  e.phase = rng.weighted(opts, (o) => o[1])?.[0] ?? 'growth';
  e.phaseYears = e.phase === before ? e.phaseYears + 1 : 0;
  if (e.phase === 'recession' && cheatOn(s, 'noRecession')) e.phase = 'growth';
  e.inflation = clamp({ boom: 0.04, growth: 0.025, slowdown: 0.02, recession: 0.005 }[e.phase] + rng.normal(0, 0.008), -0.02, 0.12);
  // stable-price mode: general inflation is switched off; everything else still moves
  if (s.opts.economy === 'stable' || cheatOn(s, 'stablePrices')) e.inflation = 0;
  e.rate = clamp(e.rate + (e.inflation - 0.02) * 0.4 + (e.phase === 'recession' ? -0.01 : 0) + rng.normal(0, 0.003), 0.001, 0.12);
  e.priceLevel *= 1 + e.inflation;
  e.housing = clamp(e.housing * (1 + { boom: 0.08, growth: 0.04, slowdown: 0.0, recession: -0.07 }[e.phase] + rng.normal(0, 0.02)), 0.4, 5);
  const market = PHASE_RET[e.phase] + rng.normal(0, 0.05);
  const sectorShock: Record<string, number> = {};
  for (const co of e.companies) {
    if (!co.alive) continue;
    const shock = (sectorShock[co.sector] ??= rng.normal(0, 0.06));
    let r: number;
    if (co.sector === 'Bonds') r = 0.02 - (e.rate - 0.03) * 2 + rng.normal(0, 0.02);
    else if (co.sector === 'Commodities') r = (e.phase === 'recession' ? 0.1 : 0.02) + rng.normal(0, co.vol);
    else if (co.sector === 'Index') r = market + 0.01;
    else r = market * (co.sector === 'Crypto' ? 2 : 1) + shock + rng.normal(0.01, co.vol);
    co.hist.push(co.price);
    if (co.hist.length > 80) co.hist.shift();
    co.price = Math.max(1, Math.round(co.price * Math.max(0.05, 1 + r)));
    if (co.sector !== 'Index' && co.sector !== 'Bonds' && co.price < co.hist[0]! * 0.06 && rng.chance(0.5)) {
      co.alive = false;
      e.headlines.push({ y: s.year, t: `${co.name} has collapsed into bankruptcy. Shareholders were wiped out.` });
    }
  }
  e.index.push(Math.round((e.index[e.index.length - 1] ?? 1000) * (1 + market)));
  if (e.index.length > 120) e.index.shift();
  if (before !== e.phase) {
    const msg: Record<Economy['phase'], string> = {
      boom: 'Markets are booming — unemployment is at a record low.',
      growth: 'The economy has returned to steady growth.',
      slowdown: 'Economists warn that growth is slowing.',
      recession: 'The country has officially entered a recession.',
    };
    e.headlines.push({ y: s.year, t: msg[e.phase] });
  }
  // replace dead companies with IPOs
  for (const co of e.companies) {
    if (co.alive) continue;
    const idx = e.companies.indexOf(co);
    const names = ['Vertex Robotics', 'Halcyon Foods', 'Brightpath Health', 'Quanta Grid', 'Silverline Air', 'Ironwood Mining', 'Pulse Biotech', 'Northstar Retail'];
    const nm = names[rng.int(0, names.length - 1)]!;
    const id = nm.replace(/[^A-Z]/g, '').slice(0, 4).padEnd(4, 'X') + (s.year % 100);
    e.companies[idx] = { id, name: nm, sector: co.sector, price: Math.round(rng.int(1500, 6000) * e.priceLevel), hist: [], dividend: rng.float(0, 0.03), vol: rng.float(0.15, 0.4), alive: true };
    e.headlines.push({ y: s.year, t: `${nm} (${id}) floated on the stock market in a much-hyped IPO.` });
    // holders of the dead company lose their shares
    for (const p of Object.values(s.people)) if (p.shares[co.id]) delete p.shares[co.id];
  }
  if (e.headlines.length > 60) e.headlines.splice(0, e.headlines.length - 60);
}

// ------------------------------------------------------------ tax
export function taxOn(s: GameState, countryId: string, grossCents: number): number {
  if (grossCents <= 0) return 0;
  const usd = toUsd(s, countryId, grossCents);
  const bands = country(countryId).tax;
  let tax = 0;
  for (let i = 0; i < bands.length; i++) {
    const [lo, rate] = bands[i]!;
    const hi = bands[i + 1]?.[0] ?? Infinity;
    if (usd > lo) tax += (Math.min(usd, hi) - lo) * rate;
  }
  return Math.round(tax / usd * grossCents);
}

// ------------------------------------------------------------ loans
export function annuity(principal: number, rate: number, years: number): number {
  if (rate <= 0) return Math.round(principal / years);
  return Math.round(principal * rate / (1 - Math.pow(1 + rate, -years)));
}

export function creditScore(p: Person): number {
  return Math.round(clamp(p.flags.credit ?? 650, 300, 850));
}
function bumpCredit(p: Person, d: number): void {
  p.flags.credit = Math.round(clamp((p.flags.credit ?? 650) + d, 300, 850));
}

// ------------------------------------------------------------ yearly finances
export interface FinanceSummary { gross: number; tax: number; net: number; living: number; loans: number; other: number }

export function livingCost(s: GameState, p: Person): number {
  const age = ageOf(s, p);
  if (age < 18 || p.home.kind === 'parents' || p.home.kind === 'prison') return age >= 18 && p.home.kind === 'parents' ? Math.round(price(s, p.country, 2500) * diffMul(s, p, 0.8, 1.2)) : 0;
  return Math.round(price(s, p.country, 9000) * diffMul(s, p, 0.8, 1.25));
}

export function financeTick(s: GameState, p: Person, salary: number): FinanceSummary {
  const isPlayer = p.id === s.playerId;
  const age = ageOf(s, p);
  const c = country(p.country);
  const sum: FinanceSummary = { gross: 0, tax: 0, net: 0, living: 0, loans: 0, other: 0 };
  // ---- income
  let taxable = salary + (p.flags.bonus ?? 0);
  if (p.flags.bonus) p.flags.bonus = 0;
  const pension = p.flags.pension ?? 0;
  const statePension = age >= c.retireAge && (p.flags.workYears ?? 0) + p.jobs.length > 0 ? wage(s, p.country, 11000) : 0;
  taxable += pension + statePension;
  let rent = 0;
  for (const a of p.assets) if (a.tenant) rent += a.tenant.rent;
  taxable += rent;
  const tax = isPlayer && cheatOn(s, 'noTax') ? 0 : taxOn(s, p.country, taxable);
  const noBills = isPlayer && cheatOn(s, 'noBills');
  sum.gross = taxable;
  sum.tax = tax;
  if (!isPlayer) {
    const living = livingCost(s, p) + p.children.filter((id) => { const ch = s.people[id]; return ch?.alive && ageOf(s, ch) < 18; }).length * price(s, p.country, 4000);
    p.cash = Math.max(0, Math.round(p.cash + (taxable - tax) * 0.85 - living * 0.8 + p.savings * 0.0));
    return sum;
  }
  if (salary > 0) pay(s, p, salary, 'Salary', p.job ? `Salary — ${track(p.job.trackId).levels[p.job.level]?.title}` : 'Salary');
  if (taxable - salary - pension - statePension - rent > 0) pay(s, p, taxable - salary - pension - statePension - rent, 'Salary', 'Performance bonus');
  if (pension) pay(s, p, pension, 'Pension', 'Workplace pension');
  if (statePension) pay(s, p, statePension, 'Pension', 'State pension');
  if (rent) pay(s, p, rent, 'Rental income', 'Rent from tenants');
  if (tax) pay(s, p, -tax, 'Tax', `Income tax (${c.name})`);
  // ---- savings interest & dividends
  if (p.savings > 0) {
    // tiered like real accounts: a deposit beyond a couple of million (in today's money) earns little,
    // so a fortune left in the bank for centuries can't compound past every number the game can hold
    const tier = price(s, p.country, 2_000_000);
    const interest = Math.round(Math.min(p.savings, tier) * s.econ.rate * 0.8 + Math.max(0, p.savings - tier) * s.econ.rate * 0.25);
    p.savings += interest;
    if (interest) s.ledger.push({ y: s.year, amt: interest, cat: 'Interest', d: 'Savings interest (added to savings)' });
  }
  let divs = 0;
  for (const [id, n] of Object.entries(p.shares)) {
    const co = s.econ.companies.find((x) => x.id === id);
    if (co?.alive && co.dividend > 0) divs += Math.round(co.price * n * co.dividend * localFxFactor(s, p));
  }
  if (divs) pay(s, p, divs, 'Dividends', 'Investment dividends');
  // ---- living costs
  // parents waive the household contribution while an adult child living at home has no income
  const living = noBills ? 0 : p.home.kind === 'parents' && salary <= 0 && pension <= 0 && statePension <= 0 && rent <= 0 ? 0 : livingCost(s, p);
  if (living) { pay(s, p, -living, 'Living costs', p.home.kind === 'parents' ? 'Contribution to household' : 'Food, utilities & transport'); sum.living += living; }
  if (p.home.kind === 'rent' && p.home.rent > 0 && !noBills) {
    p.home.rent = Math.round(p.home.rent * (1 + s.econ.inflation));
    pay(s, p, -p.home.rent, 'Housing', `Rent — ${p.home.label}`);
    sum.living += p.home.rent;
  }
  const kids = p.children.map((id) => s.people[id]).filter((ch): ch is Person => !!ch && ch.alive && ageOf(s, ch) < 18 && ch.parents.includes(p.id));
  if (kids.length && !noBills) {
    const cost = Math.round(kids.length * price(s, p.country, 6500) * diffMul(s, p, 0.85, 1.2));
    pay(s, p, -cost, 'Children', `Raising ${kids.length} child${kids.length > 1 ? 'ren' : ''}`);
    sum.living += cost;
  }
  for (const pet of Object.values(s.pets)) {
    if (pet.alive && pet.ownerId === p.id) {
      const def = PETS.find((d) => d.species === pet.species);
      // children living at home don't pay for the family pet — their parents do
      if (def && !noBills && (ageOf(s, p) >= 18 || p.home.kind !== 'parents')) { const cst = price(s, p.country, def.upkeep); pay(s, p, -cst, 'Pets', `Care for ${pet.name}`); sum.other += cst; }
    }
  }
  // ---- assets
  for (const a of p.assets) {
    if (a.upkeep > 0 && !noBills) { pay(s, p, -a.upkeep, 'Upkeep', `Upkeep — ${a.name}`); sum.other += a.upkeep; a.upkeep = Math.round(a.upkeep * (1 + s.econ.inflation)); }
    assetTick(s, a);
  }
  // ---- loans
  for (const l of [...p.loans]) {
    if (!(isPlayer && cheatOn(s, 'noInterest'))) l.balance = Math.round(l.balance * (1 + l.rate));
    let due = Math.min(l.balance, l.payment);
    if (l.kind === 'student') {
      const threshold = wage(s, p.country, 27000);
      due = salary > threshold ? Math.min(l.balance, Math.round((salary - threshold) * 0.09) + l.payment * 0.2) : 0;
      due = Math.round(due);
    }
    if (due > 0) {
      if (p.cash >= due || l.kind === 'debt') {
        pay(s, p, -due, 'Loan repayment', l.desc);
        l.balance -= due;
        sum.loans += due;
        bumpCredit(p, 6);
      } else {
        bumpCredit(p, -45);
        log(s, `I missed a repayment on my ${l.desc.toLowerCase()}.`, 'bad');
        if (l.kind === 'mortgage' && (p.flags['missed:' + l.id] = (p.flags['missed:' + l.id] ?? 0) + 1) >= 2) foreclose(s, p, l);
      }
    }
    if (l.balance <= 0) {
      p.loans.splice(p.loans.indexOf(l), 1);
      if (isPlayer) log(s, `I paid off my ${l.desc.toLowerCase()}!`, 'good');
    } else if (l.kind === 'student' && (age >= 65 || (p.flags['sl:' + l.id] = (p.flags['sl:' + l.id] ?? 0) + 1) >= 30)) {
      p.loans.splice(p.loans.indexOf(l), 1);
      delete p.flags['sl:' + l.id];
      if (isPlayer) log(s, `The remaining ${money(s, l.balance)} of my student loan was written off.`, 'good');
    }
  }
  // unmanageable unsecured debt ends in a formal insolvency arrangement
  const unsecured = p.loans.filter((l) => l.kind === 'debt' || l.kind === 'personal' || l.kind === 'car');
  const owed = unsecured.reduce((a, l) => a + l.balance, 0);
  const capacity = Math.max(salary, wage(s, p.country, 15000)) * 2.5;
  if (owed > capacity && owed > p.cash + p.savings) {
    for (const l of unsecured) {
      p.loans.splice(p.loans.indexOf(l), 1);
      if (l.assetId) { const a = p.assets.find((x) => x.id === l.assetId); if (a) p.assets.splice(p.assets.indexOf(a), 1); }
    }
    p.flags.credit = 330;
    p.flags.insolvency = (p.flags.insolvency ?? 0) + 1;
    p.flags.bankrupt = (p.flags.bankrupt ?? 0) + 1;
    stat(p, 'happiness', -12);
    if (isPlayer) log(s, `My debts of ${money(s, owed)} became unmanageable. Creditors agreed an insolvency arrangement: the debts were written off, financed items repossessed, and my credit score collapsed.`, 'bad');
  }
  settleOverdraft(s, p);
  sum.net = taxable - tax;
  p.flags.lastNet = sum.net;
  p.flags.lastSpend = sum.living + sum.loans + sum.other;
  if (age === 18 && p.flags.credit === undefined) p.flags.credit = 650;
  return sum;
}

/** Any negative cash balance at year end becomes high-interest debt. */
export function settleOverdraft(s: GameState, p: Person): void {
  if (p.cash >= 0) return;
  let owed = -p.cash;
  p.cash = 0;
  if (p.id !== s.playerId) return;
  // savings go first — nobody sensible puts bills on a 19% card while money sits in the bank
  const fromSavings = Math.min(Math.max(0, p.savings), owed);
  if (fromSavings > 0) {
    p.savings -= fromSavings;
    owed -= fromSavings;
    s.ledger.push({ y: s.year, amt: 0, cat: 'Savings', d: `Covered a ${money(s, fromSavings)} shortfall from savings` });
    if (owed <= 0) { log(s, `I had to dip into my savings to cover ${money(s, fromSavings)} of bills.`, 'neutral'); return; }
  }
  const debt = p.loans.find((l) => l.kind === 'debt');
  if (debt) { debt.balance += owed; debt.payment = Math.max(debt.payment, Math.round(debt.balance * 0.25)); }
  else p.loans.push({ id: newId(s, 'l'), kind: 'debt', desc: 'Credit card & overdraft debt', balance: owed, rate: 0.19, payment: Math.round(owed * 0.25) });
  s.ledger.push({ y: s.year, amt: 0, cat: 'Debt', d: `Shortfall of ${money(s, owed)} moved to high-interest debt` });
  bumpCredit(p, -30);
  stat(p, 'happiness', -4);
  log(s, `I couldn't cover my bills this year. ${money(s, owed)} went onto high-interest debt.`, 'bad');
}

function foreclose(s: GameState, p: Person, l: Loan): void {
  const a = p.assets.find((x) => x.id === l.assetId);
  if (!a) return;
  p.assets.splice(p.assets.indexOf(a), 1);
  p.loans.splice(p.loans.indexOf(l), 1);
  const leftover = Math.max(0, Math.round(a.value * 0.85) - l.balance);
  pay(s, p, leftover, 'Property', `Foreclosure — ${a.name}`);
  if (p.home.assetId === a.id) p.home = { kind: 'rent', rent: price(s, p.country, 13200), label: 'Emergency rental flat' };
  log(s, `The bank repossessed my ${a.name}.`, 'bad');
  bumpCredit(p, -150);
}

function assetTick(s: GameState, a: Asset): void {
  const rng = R(s);
  if (a.kind === 'home') {
    a.value = Math.round(a.value * (1 + (s.econ.housing > 0 ? 0 : 0)) * (1 + growthOfHousing(s) + rng.normal(0, 0.02)) * (0.97 + a.condition * 0.0003));
    a.condition = Math.round(clamp(a.condition - rng.int(1, 4)));
    if (a.tenant) a.tenant.rent = Math.round(a.tenant.rent * (1 + s.econ.inflation));
  } else if (a.kind === 'vehicle') {
    const def = VEHICLE_BY_ID[a.defId];
    a.value = Math.round(a.value * (1 - (def?.dep ?? 0.12)) * (0.9 + a.condition * 0.001));
    a.condition = Math.round(clamp(a.condition - rng.int(3, 9)));
  } else {
    const def = ITEM_BY_ID[a.defId];
    const g = def?.appreciate ? def.appreciate + rng.normal(0, 0.06) : -(def?.dep ?? 0.1);
    a.value = Math.max(0, Math.round(a.value * (1 + g)));
  }
}
function growthOfHousing(s: GameState): number {
  return { boom: 0.08, growth: 0.04, slowdown: 0.0, recession: -0.07 }[s.econ.phase];
}

// ------------------------------------------------------------ property
export interface HomeListing { id: string; defId: string; name: string; city: string; price: number; condition: number; upkeep: number }

export function homeListings(s: GameState, p: Person): HomeListing[] {
  const out: HomeListing[] = [];
  const rng = R(s);
  const seedKey = `homes:${s.year}`;
  const n = (s.yearUse[seedKey] ??= rng.int(1, 1e6));
  let x = n;
  const r = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
  for (const def of Object.values(HOME_BY_ID)) {
    const cond = Math.round(40 + r() * 60);
    const pr = Math.round(price(s, p.country, def.price) * s.econ.housing * (0.8 + r() * 0.4) * (0.75 + cond * 0.004));
    out.push({ id: def.id + ':' + n, defId: def.id, name: def.name, city: p.city, price: pr, condition: cond, upkeep: Math.round(pr * def.upkeep) });
  }
  return out;
}

export function mortgageTerms(s: GameState, p: Person, homePrice: number): { down: number; rate: number; payment: number; locked?: string } {
  const cs = creditScore(p);
  const age = ageOf(s, p);
  const downPct = cs >= 740 ? 0.1 : cs >= 670 ? 0.15 : 0.25;
  const down = Math.round(homePrice * downPct);
  const rate = s.econ.rate + (cs >= 740 ? 0.012 : cs >= 670 ? 0.02 : 0.035);
  const loan = homePrice - down;
  const payment = annuity(loan, rate, 25);
  const income = p.job?.salary ?? 0;
  let locked: string | undefined;
  if (age < 18) locked = 'You must be 18 to get a mortgage.';
  else if (cs < 560) locked = 'Your credit score is too low for a mortgage.';
  else if (payment > income * 0.45) locked = `Your income is too low for this mortgage (repayments ${money(s, payment)} a year).`;
  else if (p.cash < down) locked = `You need a deposit of ${money(s, down)}.`;
  return { down, rate, payment, ...(locked ? { locked } : {}) };
}

export function buyHome(s: GameState, p: Person, listing: HomeListing, mortgage: boolean): string {
  if (ageOf(s, p) < 18) return 'You must be an adult to buy property.';
  const def = HOME_BY_ID[listing.defId]!;
  const assetId = newId(s, 'a');
  if (mortgage) {
    const t = mortgageTerms(s, p, listing.price);
    if (t.locked) return t.locked;
    pay(s, p, -t.down, 'Property', `Deposit — ${def.name}`);
    p.loans.push({ id: newId(s, 'l'), kind: 'mortgage', desc: `Mortgage — ${def.name}`, balance: listing.price - t.down, rate: t.rate, payment: t.payment, assetId });
  } else {
    if (p.cash < listing.price) return 'You cannot afford to buy this outright.';
    pay(s, p, -listing.price, 'Property', `Purchase — ${def.name}`);
  }
  p.assets.push({ id: assetId, kind: 'home', defId: def.id, name: `${def.name}, ${listing.city}`, value: listing.price, paid: listing.price, year: s.year, condition: listing.condition, upkeep: listing.upkeep });
  s.yearUse[`homes:${s.year}`] = (s.yearUse[`homes:${s.year}`] ?? 0) + 7;
  if (p.home.kind !== 'owned') {
    p.home = { kind: 'owned', rent: 0, label: `${def.name}, ${listing.city}`, assetId };
  }
  p.flags.homesBought = (p.flags.homesBought ?? 0) + 1;
  stat(p, 'happiness', 8);
  return `I bought a ${def.name.toLowerCase()} in ${listing.city} for ${money(s, listing.price)}${mortgage ? ' with a mortgage' : ''}.`;
}

export function sellAsset(s: GameState, p: Person, assetId: string): string {
  const a = p.assets.find((x) => x.id === assetId);
  if (!a) return 'You do not own that.';
  const rng = R(s);
  const fee = a.kind === 'home' ? 0.04 : a.kind === 'vehicle' ? 0.05 : 0.15;
  const proceeds = Math.round(a.value * (1 - fee) * rng.float(0.92, 1.06));
  const loan = p.loans.find((l) => l.assetId === a.id);
  let net = proceeds;
  if (loan) { net -= loan.balance; p.loans.splice(p.loans.indexOf(loan), 1); }
  p.assets.splice(p.assets.indexOf(a), 1);
  pay(s, p, net, a.kind === 'home' ? 'Property' : 'Sale', `Sold ${a.name}${loan ? ' (loan repaid)' : ''}`);
  if (p.home.assetId === a.id) p.home = ageOf(s, p) >= 18 ? { kind: 'rent', rent: price(s, p.country, 13200), label: 'Studio Apartment' } : { kind: 'parents', rent: 0, label: 'Family home' };
  return `I sold my ${a.name} for ${money(s, proceeds)}${loan ? ` and paid off the ${money(s, loan.balance)} loan` : ''}.`;
}

export function renovate(s: GameState, p: Person, assetId: string): string {
  const a = p.assets.find((x) => x.id === assetId && x.kind === 'home');
  if (!a) return 'You do not own that property.';
  const cost = Math.round(a.value * 0.06);
  if (p.cash < cost) return `Renovation would cost ${money(s, cost)}, which you cannot afford.`;
  pay(s, p, -cost, 'Property', `Renovation — ${a.name}`);
  const gain = 100 - a.condition;
  a.condition = 100;
  a.value = Math.round(a.value * (1 + gain * 0.0018));
  return `I renovated my ${a.name} for ${money(s, cost)}. It looks brand new.`;
}

export function rentOut(s: GameState, p: Person, assetId: string): string {
  const a = p.assets.find((x) => x.id === assetId && x.kind === 'home');
  if (!a) return 'You do not own that property.';
  if (p.home.assetId === a.id) return 'You live there. Move out first.';
  if (!a.tenant && uninhabitable(s, a)) return 'Nobody can rent a plot with no house on it.';
  if (a.tenant) {
    const name = a.tenant.name;
    delete a.tenant;
    return `I gave ${name} lawful notice and ended their tenancy.`;
  }
  const rng = R(s);
  const rent = Math.round(a.value * rng.float(0.035, 0.055) * (0.7 + a.condition * 0.004));
  a.tenant = { name: `${rng.pick(['Alex', 'Sam', 'Jordan', 'Morgan', 'Casey', 'Riley', 'Jamie', 'Taylor', 'Robin', 'Quinn'])} ${rng.pick(['Hart', 'Lowe', 'Price', 'Banks', 'Shaw', 'Reid', 'Mills', 'Doyle', 'Webb', 'Ford'])}`, rent, happiness: 70 };
  return `I found a tenant, ${a.tenant.name}, for my ${a.name}. Rent: ${money(s, rent)} a year.`;
}

export function moveInto(s: GameState, p: Person, assetId: string): string {
  const a = p.assets.find((x) => x.id === assetId && x.kind === 'home');
  if (!a) return 'You do not own that property.';
  if (a.tenant) return 'Your tenant lives there. End the tenancy first.';
  const empty = uninhabitable(s, a);
  if (empty) return empty;
  p.home = { kind: 'owned', rent: 0, label: a.name, assetId: a.id };
  if (a.defId.startsWith('plot_')) { p.flags.selfBuilt = (p.flags.selfBuilt ?? 0) + 1; return `I moved into the house I built myself. ${a.name} is home.`; }
  return `I moved into my ${a.name}.`;
}

export function rentHome(s: GameState, p: Person, rentalId: string): string {
  const r = RENTALS.find((x) => x.id === rentalId);
  if (!r) return 'Unknown rental.';
  if (ageOf(s, p) < 18) return 'You must be 18 to sign a tenancy.';
  if (p.home.kind === 'prison') return 'You are in prison.';
  const rent = price(s, p.country, r.rent);
  const deposit = Math.round(rent / 6);
  if (p.cash < deposit) return `You need ${money(s, deposit)} for the deposit.`;
  pay(s, p, -deposit, 'Housing', `Deposit — ${r.name}`);
  p.home = { kind: 'rent', rent, label: r.name };
  stat(p, 'happiness', r.happy + 3);
  return `I moved into a ${r.name.toLowerCase()} in ${p.city}. Rent is ${money(s, rent)} a year.`;
}

export function moveBackHome(s: GameState, p: Person): string {
  const parents = p.parents.map((id) => s.people[id]).filter((x): x is Person => !!x && x.alive);
  const willing = parents.find((x) => (x.rels[p.id]?.aff ?? 0) >= 40);
  if (!willing) return 'None of your parents are able or willing to take you in.';
  p.home = { kind: 'parents', rent: 0, label: "Parents' home" };
  stat(p, 'happiness', -4);
  return 'I moved back in with my parents.';
}

// ------------------------------------------------------------ vehicles & items
export function vehiclePrice(s: GameState, p: Person, defId: string): number {
  const d = VEHICLE_BY_ID[defId];
  return d ? price(s, p.country, d.price) : 0;
}

export function buyVehicle(s: GameState, p: Person, defId: string, finance: boolean): string {
  const d = VEHICLE_BY_ID[defId];
  if (!d) return 'Unknown vehicle.';
  const age = ageOf(s, p);
  if (age < 16) return 'You are too young to buy a vehicle.';
  const pr = vehiclePrice(s, p, defId);
  const id = newId(s, 'a');
  if (finance) {
    if (age < 18) return 'You must be 18 to take out finance.';
    if (creditScore(p) < 580) return 'Your credit score is too low for vehicle finance.';
    const down = Math.round(pr * 0.1);
    if (p.cash < down) return `You need a ${money(s, down)} deposit.`;
    const yearly = annuity(pr - down, s.econ.rate + 0.04, 5);
    const income = p.job?.salary ?? (p.fameCareer ? Number(p.fameCareer.extra.salary ?? 0) : 0);
    const existing = p.loans.filter((l) => l.kind !== 'student').reduce((a, l) => a + l.payment, 0);
    if (yearly + existing > income * 0.4) return `The lender declined: repayments of ${money(s, yearly)} a year are too high for your income.`;
    pay(s, p, -down, 'Vehicles', `Deposit — ${d.name}`);
    const rate = s.econ.rate + 0.04;
    p.loans.push({ id: newId(s, 'l'), kind: 'car', desc: `Finance — ${d.name}`, balance: pr - down, rate, payment: annuity(pr - down, rate, 5), assetId: id });
  } else {
    if (p.cash < pr) return 'You cannot afford this vehicle.';
    pay(s, p, -pr, 'Vehicles', `Purchase — ${d.name} ${d.type}`);
  }
  p.assets.push({ id, kind: 'vehicle', defId, name: `${d.name} ${d.type}`, value: pr, paid: pr, year: s.year, condition: 100, upkeep: price(s, p.country, d.upkeep) });
  stat(p, 'happiness', Math.min(10, 2 + d.prestige));
  p.flags.vehiclesBought = (p.flags.vehiclesBought ?? 0) + 1;
  return `I bought a brand-new ${d.name} ${d.type} for ${money(s, pr)}${finance ? ' on finance' : ''}.${d.license && !p.licenses.includes(d.license) ? ' I still need the right licence to use it legally!' : ''}`;
}

export function buyItem(s: GameState, p: Person, defId: string): string {
  const d = ITEM_BY_ID[defId];
  if (!d) return 'Unknown item.';
  if (ageOf(s, p) < 12) return 'You are too young to shop on your own.';
  const pr = price(s, p.country, d.price);
  if (p.cash < pr) return `You cannot afford the ${d.name.toLowerCase()} (${money(s, pr)}).`;
  pay(s, p, -pr, 'Shopping', `Bought ${d.name}`);
  p.assets.push({ id: newId(s, 'a'), kind: 'item', defId, name: d.name, value: pr, paid: pr, year: s.year, condition: 100, upkeep: 0 });
  stat(p, 'happiness', d.happy);
  if (d.looks) stat(p, 'looks', d.looks);
  if (d.skill) p.skills[d.skill] = Math.min(100, (p.skills[d.skill] ?? 0) + 3);
  return `I bought a ${d.name.toLowerCase()} for ${money(s, pr)}.`;
}

// ------------------------------------------------------------ investing
export function sharePriceLocal(s: GameState, p: Person, id: string): number {
  const co = s.econ.companies.find((x) => x.id === id);
  return co ? Math.round(co.price * localFxFactor(s, p)) : 0;
}

export function tradeShares(s: GameState, p: Person, id: string, qty: number): string {
  const co = s.econ.companies.find((x) => x.id === id && x.alive);
  if (!co) return 'That security is not trading.';
  if (ageOf(s, p) < 18) return 'You must be 18 to open a brokerage account.';
  if (!Number.isInteger(qty) || qty === 0) return 'Enter a whole number of shares.';
  const unit = sharePriceLocal(s, p, id);
  const gross = unit * Math.abs(qty);
  const fee = Math.max(price(s, p.country, 5), Math.round(gross * 0.005));
  if (qty > 0) {
    if (p.cash < gross + fee) return 'You do not have enough cash for this order.';
    pay(s, p, -(gross + fee), 'Investments', `Bought ${qty} × ${co.id} @ ${money(s, unit)}`);
    p.shares[id] = (p.shares[id] ?? 0) + qty;
    p.flags.trades = (p.flags.trades ?? 0) + 1;
    return `Order filled: bought ${qty} shares of ${co.name} for ${money(s, gross)} (+ ${money(s, fee)} fee).`;
  }
  const have = p.shares[id] ?? 0;
  if (have < -qty) return 'You do not own that many shares.';
  pay(s, p, gross - fee, 'Investments', `Sold ${-qty} × ${co.id} @ ${money(s, unit)}`);
  p.shares[id] = have + qty;
  if (p.shares[id] === 0) delete p.shares[id];
  p.flags.trades = (p.flags.trades ?? 0) + 1;
  return `Order filled: sold ${-qty} shares of ${co.name} for ${money(s, gross)} (− ${money(s, fee)} fee).`;
}

export function moveSavings(s: GameState, p: Person, amount: number): string {
  amount = Math.round(amount);
  if (!amount) return 'Nothing to move.';
  if (amount > 0) {
    if (p.cash < amount) return 'Not enough cash.';
    p.cash -= amount; p.savings += amount;
    s.ledger.push({ y: s.year, amt: -amount, cat: 'Transfer', d: 'Moved to savings' });
    return `Moved ${money(s, amount)} into savings.`;
  }
  if (p.savings < -amount) return 'Not enough in savings.';
  p.savings += amount; p.cash -= amount;
  s.ledger.push({ y: s.year, amt: -amount, cat: 'Transfer', d: 'Withdrew from savings' });
  return `Withdrew ${money(s, -amount)} from savings.`;
}

export function personalLoan(s: GameState, p: Person, amount: number): string {
  if (ageOf(s, p) < 18) return 'You must be 18 to borrow.';
  const cs = creditScore(p);
  const income = p.job?.salary ?? 0;
  if (cs < 580) return 'The bank declined: credit score too low.';
  if (amount > income * 0.6 + p.savings) return 'The bank declined: the loan is too large for your income.';
  const rate = s.econ.rate + (cs > 720 ? 0.04 : 0.08);
  p.loans.push({ id: newId(s, 'l'), kind: 'personal', desc: 'Personal loan', balance: amount, rate, payment: annuity(amount, rate, 5) });
  pay(s, p, amount, 'Loan', 'Personal loan received');
  return `The bank approved a personal loan of ${money(s, amount)} at ${(rate * 100).toFixed(1)}% APR.`;
}

export function repayLoan(s: GameState, p: Person, loanId: string, amount: number): string {
  const l = p.loans.find((x) => x.id === loanId);
  if (!l) return 'Loan not found.';
  const amt = Math.min(amount, l.balance);
  if (p.cash < amt) return 'Not enough cash.';
  pay(s, p, -amt, 'Loan repayment', `Extra repayment — ${l.desc}`);
  l.balance -= amt;
  if (l.balance <= 0) { p.loans.splice(p.loans.indexOf(l), 1); return `I paid off my ${l.desc.toLowerCase()} in full!`; }
  return `I paid ${money(s, amt)} off my ${l.desc.toLowerCase()}.`;
}

export function declareBankruptcy(s: GameState, p: Person): string {
  const unsecured = p.loans.filter((l) => l.kind === 'debt' || l.kind === 'personal');
  const total = unsecured.reduce((a, l) => a + l.balance, 0);
  if (total < price(s, p.country, 5000)) return 'Your debts are not large enough to justify bankruptcy.';
  p.loans = p.loans.filter((l) => !unsecured.includes(l));
  // non-essential assets are sold
  const sold = p.assets.filter((a) => a.kind !== 'home' || a.id !== p.home.assetId);
  p.assets = p.assets.filter((a) => !sold.includes(a));
  p.shares = {};
  p.savings = 0;
  p.flags.credit = 350;
  p.flags.bankrupt = (p.flags.bankrupt ?? 0) + 1;
  stat(p, 'happiness', -15);
  return `I declared bankruptcy. ${money(s, total)} of debt was written off, but I lost my investments and ${sold.length} assets, and my credit is ruined.`;
}

export function playerNetIncome(s: GameState): number {
  return player(s).flags.lastNet ?? 0;
}
