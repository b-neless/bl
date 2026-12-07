// Finances, investments, loans, property, vehicles and possessions.
import { ageOf, money, netWorth, price } from '../../engine/core.js';
import { creditScore, homeListings, mortgageTerms, buyHome, sellAsset, renovate, rentOut, moveInto, rentHome, moveBackHome, buyVehicle, vehiclePrice, buyItem, tradeShares, sharePriceLocal, moveSavings, personalLoan, repayLoan, declareBankruptcy, taxOn } from '../../engine/finance.js';
import { RENTALS, VEHICLES, ITEMS, HOME_BY_ID } from '../../content/catalog.js';
import { country } from '../../content/world.js';
import { h, btn, svg, ti, art, bar } from '../dom.js';
import { I } from '../icons.js';
import { app, S, P, act, modal, go, confirmRisky } from '../app.js';
import { eventArt, homeArt, vehicleArt, itemArt } from '../art.js';
import { homeKey } from './life.js';

function tabs(screen: string, items: [string, string, string][], def: string): [HTMLElement, string] {
  const cur = app.tab[screen] ?? def;
  return [h('div', { class: 'tabs', role: 'tablist' }, items.map(([id, label, icon]) => h('button', { class: `tab ${cur === id ? 'active' : ''}`, role: 'tab', 'aria-selected': String(cur === id), onclick: () => go(screen, id) }, svg(icon), label))), cur];
}

function sparkline(values: number[], w = 200, hgt = 40): HTMLElement {
  if (values.length < 2) return h('span', { class: 'muted' }, '—');
  const min = Math.min(...values), max = Math.max(...values);
  const pts = values.map((v, i) => `${((i / (values.length - 1)) * w).toFixed(1)},${(hgt - ((v - min) / Math.max(1e-9, max - min)) * (hgt - 6) - 3).toFixed(1)}`).join(' ');
  const up = values[values.length - 1]! >= values[0]!;
  const c = up ? 'var(--mint)' : 'var(--tomato)';
  const span = document.createElement('span');
  span.className = 'spark';
  span.innerHTML = `<svg viewBox="0 0 ${w} ${hgt}" preserveAspectRatio="none" aria-hidden="true"><polyline points="0,${hgt} ${pts} ${w},${hgt}" fill="${c}" opacity=".14"/><polyline points="${pts}" fill="none" stroke="${c}" stroke-width="2.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`;
  return span;
}

const LEDGER_ICON: Record<string, [string, string]> = {
  Salary: [I.work, 'var(--amber-d)'], Wages: [I.work, 'var(--amber-d)'], Income: [I.coin, 'var(--mint-d)'], Housing: [I.home, 'var(--teal-d)'], Rent: [I.home, 'var(--teal-d)'], 'Living costs': [I.bag, 'var(--slate-d)'],
  Education: [I.cap, 'var(--sky-d)'], Health: [I.health, 'var(--tomato-d)'], Healthcare: [I.health, 'var(--tomato-d)'], Tax: [I.building, 'var(--slate-d)'], Loans: [I.link, 'var(--tomato-d)'], Loan: [I.link, 'var(--tomato-d)'],
  Investments: [I.chart, 'var(--sky-d)'], Savings: [I.piggy, 'var(--mint-d)'], Vehicles: [I.car, 'var(--sky-d)'], Shopping: [I.bag, 'var(--rose-d)'], Gifts: [I.gift, 'var(--rose-d)'], Wedding: [I.rings, 'var(--rose-d)'],
  Gambling: [I.dice, 'var(--violet-d)'], Lottery: [I.dice, 'var(--violet-d)'], Business: [I.store, '#2E9E62'], Inheritance: [I.tomb, 'var(--slate-d)'], Pets: [I.paw, 'var(--amber)'], Travel: [I.plane, 'var(--sky-d)'], Leisure: [I.spark, 'var(--violet-d)'], 'Personal care': [I.mirror, 'var(--rose-d)'],
};
const lic = (cat: string): [string, string] => LEDGER_ICON[cat] ?? [I.coin, 'var(--slate-d)'];

export function financeScreen(): HTMLElement {
  const [t, cur] = tabs('money', [['overview', 'Overview', I.chart], ['ledger', 'Transactions', I.book], ['invest', 'Investments', I.trendUp], ['loans', 'Loans & credit', I.link]], 'overview');
  return h('div', { class: 'screen' }, t, cur === 'overview' ? overview() : cur === 'ledger' ? ledger() : cur === 'invest' ? invest() : loans());
}

function econ(phase: string): [string, string, string] {
  return phase === 'boom' ? [I.sun, 'var(--sun-d)', 'Booming'] : phase === 'growth' ? [I.leaf, 'var(--mint-d)', 'Steady growth'] : phase === 'slowdown' ? [I.umbrella, 'var(--amber-d)', 'Slowing down'] : [I.storm, 'var(--tomato-d)', 'Recession'];
}

function overview(): HTMLElement {
  const s = S(); const p = P();
  const worth = netWorth(s, p);
  const assets = p.assets.reduce((a, x) => a + x.value, 0);
  const debt = p.loans.reduce((a, l) => a + l.balance, 0);
  const shares = Object.entries(p.shares).reduce((a, [id, n]) => a + sharePriceLocal(s, p, id) * n, 0);
  const c = country(p.country);
  const byCat = new Map<string, number>();
  for (const x of s.ledger.filter((x) => x.y === s.year)) byCat.set(x.cat, (byCat.get(x.cat) ?? 0) + x.amt);
  const gross = p.job?.salary ?? 0;
  const tax = taxOn(s, p.country, gross);
  const pos = Math.max(0, p.cash) + p.savings + shares + assets;
  const total = Math.max(1, pos + debt);
  const [ei, ec, et] = econ(s.econ.phase);
  const pockets: [string, number, string, string, string][] = [['Cash', p.cash, I.coin, 'var(--sun-d)', 'In your current account'], ['Savings', p.savings, I.piggy, 'var(--mint-d)', `Earns ${(s.econ.rate * 80).toFixed(1)}% interest`], ['Investments', shares, I.chart, 'var(--sky-d)', 'Market value of shares'], ['Assets', assets, I.home, 'var(--teal-d)', 'Property, vehicles, possessions'], ['Debts', debt ? -debt : 0, I.link, 'var(--tomato-d)', 'Loans, mortgages and credit']];
  const lastNet = p.flags.lastNet ?? 0, lastSpend = p.flags.lastSpend ?? 0;
  return h('div', { class: 'stack' },
    h('div', { class: `networth ${worth < 0 ? 'neg' : ''}` },
      h('div', null, h('small', null, 'Net worth'), h('div', { class: 'nw' }, money(s, worth)),
        h('div', { class: 'balance', title: 'What you own vs what you owe' }, h('i', { style: `width:${(Math.max(0, p.cash) / total) * 100}%;background:var(--sun)` }), h('i', { style: `width:${(p.savings / total) * 100}%;background:var(--mint)` }), h('i', { style: `width:${(shares / total) * 100}%;background:var(--sky)` }), h('i', { style: `width:${(assets / total) * 100}%;background:var(--teal)` }), h('i', { style: `width:${(debt / total) * 100}%;background:var(--tomato)` })),
        h('div', { class: 'legend' }, [['Cash', 'var(--sun)'], ['Savings', 'var(--mint)'], ['Investments', 'var(--sky)'], ['Assets', 'var(--teal)'], ['Debt', 'var(--tomato)']].map(([l, cc]) => h('span', null, h('i', { style: `background:${cc}` }), l!)))),
      art(eventArt(worth < 0 ? 'broke' : 'money'), 'round')),
    h('div', { class: 'pockets' }, pockets.map(([k, v, ic, col, d]) => h('div', { class: `pocket ${v < 0 ? 'neg' : ''}`, title: d, style: `--c:${col}` }, ti(ic, col), h('small', null, k), h('strong', null, money(s, v))))),
    h('div', { class: 'grid2' },
      h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.calendar, 'var(--sky-d)'), h('h3', null, `This year (${s.year})`)),
        h('div', { class: 'flow' }, h('div', { class: 'in' }, h('small', { class: 'muted' }, 'Last year’s net income'), h('strong', null, money(s, lastNet))), h('div', { class: 'out' }, h('small', { class: 'muted' }, 'Last year’s living costs'), h('strong', null, money(s, lastSpend)))),
        byCat.size ? h('div', { class: 'feed', style: 'margin-top:10px' }, [...byCat.entries()].sort((a, b) => a[1] - b[1]).map(([k, v]) => { const [ic, col] = lic(k); return h('button', { class: 'feed-row', style: 'border:0;color:inherit;text-align:left;width:100%', onclick: () => { app.query.ledgerCat = k; go('money', 'ledger'); } }, ti(ic, col), h('div', null, h('b', null, k)), h('span', { class: `amt ${v >= 0 ? 'pos' : 'neg'}` }, money(s, v))); })) : h('p', { class: 'muted small', style: 'margin-top:10px' }, 'No transactions yet this year. Income and bills are settled when you age up.')),
      h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.globe, 'var(--sky-d)'), h('h3', null, 'Tax & economy')),
        h('div', { class: 'weather' }, ti(ei, ec), h('div', null, h('b', null, et), h('span', { class: 'muted small' }, `Inflation ${(s.econ.inflation * 100).toFixed(1)}% · base rate ${(s.econ.rate * 100).toFixed(1)}%`))),
        h('div', { class: 'kv', style: 'margin-top:10px' },
          h('div', null, ti(I.coin, 'var(--sun-d)', 's'), h('div', null, h('small', null, 'Currency'), h('strong', null, c.currency))),
          h('div', null, ti(I.building, 'var(--slate-d)', 's'), h('div', null, h('small', null, 'Salary tax'), h('strong', null, gross ? `${((tax / gross) * 100).toFixed(1)}%` : '—'))),
          h('div', null, ti(I.shield, 'var(--teal-d)', 's'), h('div', null, h('small', null, 'Credit score'), h('strong', null, ageOf(s, p) >= 18 ? String(creditScore(p)) : 'Under 18')))),
        gross ? h('p', { class: 'muted small' }, `${money(s, tax)} tax on a ${money(s, gross)} salary.`) : null,
        h('p', { class: 'disclaimer' }, 'Tax and financial rules are simplified game models, not financial advice.'))),
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.piggy, 'var(--mint-d)'), h('h3', null, 'Savings account'), h('span', { class: 'muted' }, money(s, p.savings))), h('div', { class: 'actions' },
      ...[100, 1000, 10000].map((u) => btn(`Deposit ${money(s, price(s, p.country, u))}`, () => act(() => moveSavings(s, p, price(s, p.country, u)), { quiet: true }), { cls: 'small', disabled: p.cash < price(s, p.country, u) ? 'Not enough cash.' : false })),
      btn('Deposit all cash', () => act(() => moveSavings(s, p, p.cash), { quiet: true }), { cls: 'small good', disabled: p.cash <= 0 ? 'No cash.' : false }),
      btn('Withdraw all', () => act(() => moveSavings(s, p, -p.savings), { quiet: true }), { cls: 'small', disabled: p.savings <= 0 ? 'No savings.' : false }))));
}

function ledger(): HTMLElement {
  const s = S();
  const cat = app.query.ledgerCat ?? '';
  const cats = [...new Set(s.ledger.map((x) => x.cat))].sort();
  const rows = s.ledger.filter((x) => !cat || x.cat === cat).slice(-400).reverse();
  const out: HTMLElement[] = [];
  let y = -1;
  for (const x of rows) {
    if (x.y !== y) { y = x.y; out.push(h('div', { class: 'feed-year' }, String(y))); }
    const [ic, col] = lic(x.cat);
    out.push(h('div', { class: 'feed-row' }, ti(ic, col), h('div', null, h('b', null, x.d), h('small', null, x.cat)), h('span', { class: `amt ${x.amt >= 0 ? 'pos' : 'neg'}` }, `${x.amt >= 0 ? '+' : ''}${money(s, x.amt)}`)));
  }
  return h('div', { class: 'stack' },
    h('div', { class: 'toolbar' }, h('select', { 'aria-label': 'Category', onchange: (e: Event) => { app.query.ledgerCat = (e.target as HTMLSelectElement).value; app.render(); } }, h('option', { value: '' }, 'All categories'), cats.map((c) => h('option', { value: c, selected: c === cat }, c)))),
    out.length ? h('div', { class: 'feed' }, out) : h('div', { class: 'panel empty' }, art(eventArt('money'), 'round'), h('p', null, 'No transactions recorded in this life yet.')));
}

function invest(): HTMLElement {
  const s = S(); const p = P();
  const age = ageOf(s, p);
  const held = Object.entries(p.shares).filter(([, n]) => n > 0);
  const value = held.reduce((a, [id, n]) => a + sharePriceLocal(s, p, id) * n, 0);
  const [ei, ec, et] = econ(s.econ.phase);
  return h('div', { class: 'stack' },
    age < 18 ? h('div', { class: 'life-tip' }, ti(I.lock, 'var(--slate-d)'), h('span', null, 'You can open a brokerage account at 18.')) : null,
    h('div', { class: 'grid2' },
      h('div', { class: 'pocket', style: '--c:var(--sky-d)' }, ti(I.chart, 'var(--sky-d)'), h('small', null, 'Portfolio value'), h('strong', null, money(s, value)), h('span', { class: 'muted small' }, `${held.length} holding${held.length === 1 ? '' : 's'}`)),
      h('div', { class: 'weather' }, ti(ei, ec), h('div', null, h('b', null, `Market mood: ${et}`), h('span', { class: 'muted small' }, 'All companies and funds are fictional and react to the simulated economy.')))),
    h('div', { class: 'stock-grid market' }, s.econ.companies.filter((c) => c.alive).map((c) => {
      const px = sharePriceLocal(s, p, c.id);
      const own = p.shares[c.id] ?? 0;
      const hist = [...c.hist.slice(-12), c.price];
      const ch = hist.length > 1 ? (hist[hist.length - 1]! / hist[hist.length - 2]! - 1) * 100 : 0;
      return h('div', { class: 'stock' }, h('div', { class: 'st-head' }, h('span', { class: 'tick' }, c.id), h('span', { class: 'st-name' }, `${c.name} · ${c.sector}`)),
        h('div', { class: 'row' }, h('span', { class: 'st-px' }, money(s, px)), h('span', { class: `chip ${ch >= 0 ? 'good' : 'bad'}` }, svg(ch >= 0 ? I.up : I.down), `${Math.abs(ch).toFixed(1)}%`)),
        sparkline(hist), h('div', { class: 'row' }, h('span', { class: 'muted small', style: 'flex:1' }, own ? `You own ${own} · ${money(s, own * px)}` : 'Not owned'), btn('Trade', () => tradeModal(c.id), { cls: 'small sky', disabled: age < 18 ? 'Age 18+' : false })));
    })));
}

function tradeModal(id: string): void {
  const s = S(); const p = P();
  const co = s.econ.companies.find((c) => c.id === id)!;
  const px = sharePriceLocal(s, p, id);
  const own = p.shares[id] ?? 0;
  const qty = h('input', { type: 'number', min: '1', step: '1', value: '10', 'aria-label': 'Quantity' }) as HTMLInputElement;
  modal({ title: `${co.name} (${co.id})`, icon: I.chart, iconColour: 'var(--sky-d)', body: h('div', null, sparkline([...co.hist.slice(-20), co.price], 300, 60), h('p', null, `Price ${money(s, px)} per unit. You own ${own}. Cash available: ${money(s, p.cash)}.`), h('p', { class: 'muted small' }, `Dividend yield ${(co.dividend * 100).toFixed(1)}% · volatility ${co.vol < 0.1 ? 'low' : co.vol < 0.25 ? 'medium' : 'high'}. Trading fee 0.5% (minimum applies).`), h('label', { class: 'field' }, 'Quantity', qty)),
    actions: [
      { label: 'Buy', cls: 'primary', onClick: () => act(() => tradeShares(s, p, id, Math.floor(Number(qty.value)))) },
      { label: 'Sell', ...(own <= 0 ? { locked: 'You do not own any.' } : {}), onClick: () => act(() => tradeShares(s, p, id, -Math.floor(Number(qty.value)))) },
      { label: 'Max buy', onClick: () => act(() => tradeShares(s, p, id, Math.max(1, Math.floor((p.cash * 0.99) / px) - 1))) },
      { label: 'Cancel' },
    ] });
}

function loans(): HTMLElement {
  const s = S(); const p = P();
  return h('div', { class: 'stack' },
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.link, 'var(--tomato-d)'), h('h3', null, 'Outstanding loans'), h('span', { class: 'muted' }, p.loans.length ? money(s, p.loans.reduce((a, l) => a + l.balance, 0)) : '')),
      p.loans.length ? p.loans.map((l) => h('div', { class: 'loan' }, h('div', { class: 'loan-head' }, ti(l.kind === 'mortgage' ? I.home : l.kind === 'student' ? I.cap : l.kind === 'car' ? I.car : I.link, 'var(--tomato-d)', 's'), h('b', null, l.desc), h('span', { class: 'amt' }, money(s, l.balance))),
        h('div', { class: 'row', style: 'margin-top:6px' }, h('span', { class: 'muted small', style: 'flex:1' }, `${(l.rate * 100).toFixed(1)}% · ${l.kind === 'student' ? 'income-based repayments' : `${money(s, l.payment)} a year`}`),
          btn('Repay', () => modal({ title: `Repay ${l.desc}`, icon: I.coin, iconColour: 'var(--sun-d)', body: `Balance ${money(s, l.balance)}. Cash ${money(s, p.cash)}.`, actions: [
            ...[0.1, 0.5, 1].map((f) => { const amt = Math.max(1, Math.round(l.balance * f)); return { label: f === 1 ? `Pay off ${money(s, amt)}` : `Pay ${money(s, amt)}`, ...(p.cash < amt ? { locked: 'Not enough cash.' } : {}), onClick: () => act(() => repayLoan(s, p, l.id, amt)) }; }), { label: 'Cancel' }] }), { cls: 'small' })))) : h('div', { class: 'empty' }, art(eventArt('achievement'), 'round'), h('p', null, 'You are debt-free.'))),
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.building, 'var(--slate-d)'), h('h3', null, 'Borrowing'), h('span', { class: 'chip' }, `Credit score ${ageOf(s, p) >= 18 ? creditScore(p) : '—'}`)),
      h('div', { class: 'actions' }, ...[2000, 10000, 40000].map((u) => btn(`Personal loan ${money(s, price(s, p.country, u))}`, () => act(() => personalLoan(s, p, price(s, p.country, u))), { cls: 'small', disabled: ageOf(s, p) < 18 ? 'Age 18+' : false })),
        btn('Declare bankruptcy', () => confirmRisky('Bankruptcy wipes unsecured debt but you lose investments and most assets, and your credit is ruined for years.', () => act(() => declareBankruptcy(s, p))), { cls: 'small danger', disabled: ageOf(s, p) < 18 ? 'Age 18+' : false }))));
}

// ------------------------------------------------------------ assets
export function assetsScreen(): HTMLElement {
  const [t, cur] = tabs('assets', [['owned', 'My stuff', I.bag], ['homes', 'Real estate', I.home], ['rent', 'Rentals', I.key], ['cars', 'Vehicles', I.car], ['shop', 'Shopping', I.gem]], 'owned');
  return h('div', { class: 'screen' }, t, cur === 'owned' ? owned() : cur === 'homes' ? homes() : cur === 'rent' ? rentals() : cur === 'cars' ? cars() : shop());
}

function assetArt(kind: string, defId: string, seed: string): string {
  if (kind === 'home') return homeArt(defId);
  if (kind === 'vehicle') return vehicleArt(VEHICLES.find((v) => v.id === defId)?.type ?? 'Saloon', seed);
  const it = ITEMS.find((i) => i.id === defId);
  return itemArt(defId, it?.cat ?? '');
}

function owned(): HTMLElement {
  const s = S(); const p = P();
  const groups: [string, string, string, string][] = [['home', 'Property', I.home, 'var(--teal-d)'], ['vehicle', 'Vehicles', I.car, 'var(--sky-d)'], ['item', 'Possessions', I.gem, 'var(--rose-d)']];
  return h('div', { class: 'stack' },
    h('div', { class: 'feature' }, art(homeArt(homeKey(s, p))),
      h('div', { class: 'f-body' }, h('span', { class: 'row' }, ti(I.home, 'var(--teal-d)', 's'), h('span', { class: 'muted small' }, 'Where you live')), h('h2', null, p.home.label || 'No fixed home'),
        h('p', { class: 'muted' }, `${p.city}${p.home.kind === 'rent' && p.home.rent ? ` · rent ${money(s, p.home.rent)} a year` : p.home.kind === 'parents' ? ' · living with family' : ''}`),
        p.home.kind === 'rent' || p.home.kind === 'owned' ? btn('Move back in with parents', () => act(() => moveBackHome(s, p)), { cls: 'small', disabled: !p.parents.some((id) => s.people[id]?.alive) ? 'No parents to move in with.' : false }) : null)),
    groups.map(([k, title, ic, col]) => {
      const items = p.assets.filter((a) => a.kind === k);
      return h('div', null, h('div', { class: 'section-title' }, ti(ic, col, 's'), h('h3', null, title), h('span', { class: 'muted' }, items.length ? `${items.length} · ${money(s, items.reduce((a, x) => a + x.value, 0))}` : '')),
        items.length ? h('div', { class: 'asset-grid' }, items.map((a) => {
          const loan = p.loans.find((l) => l.assetId === a.id);
          return h('div', { class: 'gcard asset-card' }, art(assetArt(a.kind, a.defId, a.id)), p.home.assetId === a.id ? h('span', { class: 'ribbon gold' }, 'Your home') : a.tenant ? h('span', { class: 'ribbon' }, 'Rented out') : null,
            h('div', { class: 'gc-body' }, h('span', { class: 'gc-title' }, a.name), h('span', { class: 'price' }, money(s, a.value)),
              h('span', { class: 'gc-sub' }, `Bought ${a.year} for ${money(s, a.paid)}${loan ? ` · owes ${money(s, loan.balance)}` : ''}${a.tenant ? ` · ${a.tenant.name} pays ${money(s, a.tenant.rent)}/yr` : ''}`),
              h('span', { class: 'cond-meter' }, 'Condition', bar(a.condition, { label: 'Condition' }), `${a.condition}%`),
              h('div', { class: 'gc-foot' },
                k === 'home' ? [btn('Renovate', () => act(() => renovate(s, p, a.id)), { cls: 'small' }), btn(a.tenant ? 'End tenancy' : 'Rent out', () => act(() => rentOut(s, p, a.id)), { cls: 'small', disabled: p.home.assetId === a.id ? 'You live here.' : false }), p.home.assetId !== a.id ? btn('Move in', () => act(() => moveInto(s, p, a.id)), { cls: 'small' }) : null] : null,
                btn('Sell', () => confirmRisky(`Sell ${a.name} for around ${money(s, a.value)}?`, () => act(() => sellAsset(s, p, a.id))), { cls: 'small danger' }))));
        })) : h('p', { class: 'muted small' }, 'Nothing here yet.'));
    }));
}

function homes(): HTMLElement {
  const s = S(); const p = P();
  if (ageOf(s, p) < 18) return h('div', { class: 'panel empty' }, art(eventArt('home'), 'round'), h('p', null, 'You can buy property from age 18.'));
  const mood = s.econ.housing > 1.1 ? ['Hot market', 'chip bad'] : s.econ.housing < 0.9 ? ['Buyer’s market', 'chip good'] : ['Steady market', 'chip'];
  return h('div', { class: 'stack' }, h('div', { class: 'row' }, h('span', { class: 'muted small' }, `Homes for sale in ${p.city}`), h('span', { class: mood[1]! }, mood[0]!), h('span', { style: 'flex:1' }), btn('🏗️ Buy land and build your own', () => go('build'), { cls: 'small' })),
    h('div', { class: 'asset-grid' }, homeListings(s, p).map((l) => {
      const t = mortgageTerms(s, p, l.price);
      const def = HOME_BY_ID[l.defId]!;
      return h('div', { class: 'gcard asset-card' }, art(homeArt(l.defId)), h('span', { class: 'ribbon' }, `${def.beds || 'Studio'}${def.beds ? ' bed' : ''}`),
        h('div', { class: 'gc-body' }, h('span', { class: 'gc-title' }, l.name), h('span', { class: 'price' }, money(s, l.price)),
          h('span', { class: 'gc-sub' }, `Upkeep ${money(s, l.upkeep)}/yr · ${'★'.repeat(def.prestige)}`),
          h('span', { class: 'cond-meter' }, 'Condition', bar(l.condition, { label: 'Condition' }), `${l.condition}%`),
          h('div', { class: 'gc-foot' }, btn('Buy outright', () => confirmRisky(`Buy ${l.name} for ${money(s, l.price)}?`, () => act(() => buyHome(s, p, l, false))), { cls: 'small primary', disabled: p.cash < l.price ? 'Not enough cash.' : false }),
            btn(`Mortgage · ${money(s, t.down)} down`, () => confirmRisky(`Take a 25-year mortgage at ${(t.rate * 100).toFixed(1)}% — ${money(s, t.payment)} per year?`, () => act(() => buyHome(s, p, l, true))), { cls: 'small', disabled: t.locked ?? false }))));
    })));
}

function rentals(): HTMLElement {
  const s = S(); const p = P();
  return h('div', { class: 'stack' }, h('p', { class: 'muted small' }, `Rental homes in ${p.city}. Rent is paid yearly when you age up.`),
    h('div', { class: 'asset-grid' }, RENTALS.map((r) => { const rent = price(s, p.country, r.rent); return h('div', { class: 'gcard asset-card' }, art(homeArt(r.id)), h('div', { class: 'gc-body' }, h('span', { class: 'gc-title' }, r.name), h('span', { class: 'price' }, `${money(s, rent)}/yr`), h('span', { class: 'gc-sub' }, r.happy > 0 ? `+${r.happy} happiness` : r.happy < 0 ? `${r.happy} happiness` : 'Basic comfort'), h('div', { class: 'gc-foot' }, btn('Move in', () => act(() => rentHome(s, p, r.id)), { cls: 'small primary', disabled: ageOf(s, p) < 18 ? 'Age 18+' : p.home.kind === 'prison' ? 'In prison.' : false })))); })));
}

function cars(): HTMLElement {
  const s = S(); const p = P();
  const type = app.query.vtype ?? '';
  const types = [...new Set(VEHICLES.map((v) => v.type))];
  const list = VEHICLES.filter((v) => !type || v.type === type).slice(0, 90);
  return h('div', { class: 'stack' },
    h('div', { class: 'toolbar' }, h('select', { 'aria-label': 'Vehicle type', onchange: (e: Event) => { app.query.vtype = (e.target as HTMLSelectElement).value; app.render(); } }, h('option', { value: '' }, 'All vehicles'), types.map((t) => h('option', { value: t, selected: t === type }, t))), h('span', { class: 'muted small' }, `${list.length} shown`)),
    h('div', { class: 'asset-grid' }, list.map((v) => { const pr = vehiclePrice(s, p, v.id); return h('div', { class: 'gcard asset-card' }, art(vehicleArt(v.type, v.id)), h('span', { class: 'ribbon' }, v.type),
      h('div', { class: 'gc-body' }, h('span', { class: 'gc-title' }, v.name), h('span', { class: 'price' }, money(s, pr)), h('span', { class: 'gc-sub' }, h('span', { class: 'stars' }, '★'.repeat(v.prestige)), ` · upkeep ${money(s, price(s, p.country, v.upkeep))}/yr${v.license ? ` · ${v.license === 'driver' ? 'driving' : v.license} licence` : ''}`),
        h('div', { class: 'gc-foot' }, btn('Buy', () => act(() => buyVehicle(s, p, v.id, false)), { cls: 'small primary', disabled: p.cash < pr ? 'Not enough cash.' : ageOf(s, p) < 16 ? 'Age 16+' : false }), btn('Finance', () => act(() => buyVehicle(s, p, v.id, true)), { cls: 'small', disabled: ageOf(s, p) < 18 ? 'Age 18+' : false })))); })));
}

function shop(): HTMLElement {
  const s = S(); const p = P();
  const cats = [...new Set(ITEMS.map((i) => i.cat))];
  return h('div', { class: 'stack' }, cats.map((c) => h('div', null, h('div', { class: 'section-title' }, ti(I.gem, 'var(--rose-d)', 's'), h('h3', null, c)),
    h('div', { class: 'asset-grid' }, ITEMS.filter((i) => i.cat === c).map((i) => { const pr = price(s, p.country, i.price); return h('div', { class: 'gcard asset-card' }, art(itemArt(i.id, i.cat)), h('div', { class: 'gc-body' }, h('span', { class: 'gc-title' }, i.name), h('span', { class: 'price' }, money(s, pr)), h('span', { class: 'gc-sub' }, `${i.appreciate ? 'May gain value' : 'Loses value over time'}${i.skill ? ` · helps ${i.skill}` : ''}`), h('div', { class: 'gc-foot' }, btn('Buy', () => act(() => buyItem(s, p, i.id)), { cls: 'small primary', disabled: p.cash < pr ? 'Not enough cash.' : false })))); })))));
}
