// Finances dashboard, investments, property, vehicles and possessions.
import { ageOf, money, netWorth, price } from '../../engine/core.js';
import { creditScore, homeListings, mortgageTerms, buyHome, sellAsset, renovate, rentOut, moveInto, rentHome, moveBackHome, buyVehicle, vehiclePrice, buyItem, tradeShares, sharePriceLocal, moveSavings, personalLoan, repayLoan, declareBankruptcy, taxOn } from '../../engine/finance.js';
import { RENTALS, VEHICLES, ITEMS, HOME_BY_ID } from '../../content/catalog.js';
import { country } from '../../content/world.js';
import { h, btn, svg } from '../dom.js';
import { I } from '../icons.js';
import { app, S, P, act, modal, go, confirmRisky } from '../app.js';

function tabs(screen: string, items: [string, string][], def: string): [HTMLElement, string] {
  const cur = app.tab[screen] ?? def;
  return [h('div', { class: 'tabs', role: 'tablist' }, items.map(([id, label]) => h('button', { class: `tab ${cur === id ? 'active' : ''}`, role: 'tab', 'aria-selected': String(cur === id), onclick: () => go(screen, id) }, label))), cur];
}

function sparkline(values: number[], w = 120, hgt = 32): HTMLElement {
  if (values.length < 2) return h('span', { class: 'muted' }, '—');
  const min = Math.min(...values), max = Math.max(...values);
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * w},${hgt - ((v - min) / Math.max(1e-9, max - min)) * (hgt - 4) - 2}`).join(' ');
  const up = values[values.length - 1]! >= values[0]!;
  const span = document.createElement('span');
  span.className = 'spark';
  span.innerHTML = `<svg viewBox="0 0 ${w} ${hgt}" width="${w}" height="${hgt}" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="${up ? 'var(--good)' : 'var(--bad)'}" stroke-width="2"/></svg>`;
  return span;
}

export function financeScreen(): HTMLElement {
  const [t, cur] = tabs('money', [['overview', 'Overview'], ['ledger', 'Transactions'], ['invest', 'Investments'], ['loans', 'Loans & credit']], 'overview');
  return h('div', { class: 'screen' }, h('h1', null, 'Finances'), t, cur === 'overview' ? overview() : cur === 'ledger' ? ledger() : cur === 'invest' ? invest() : loans());
}

function overview(): HTMLElement {
  const s = S(); const p = P();
  const worth = netWorth(s, p);
  const assets = p.assets.reduce((a, x) => a + x.value, 0);
  const debt = p.loans.reduce((a, l) => a + l.balance, 0);
  const shares = Object.entries(p.shares).reduce((a, [id, n]) => a + sharePriceLocal(s, p, id) * n, 0);
  const c = country(p.country);
  const thisYear = s.ledger.filter((x) => x.y === s.year - 1 || x.y === s.year);
  const byCat = new Map<string, number>();
  for (const x of s.ledger.filter((x) => x.y === s.year)) byCat.set(x.cat, (byCat.get(x.cat) ?? 0) + x.amt);
  const tiles: [string, number, string][] = [['Cash', p.cash, 'Money in your current account'], ['Savings', p.savings, `Earns ${(s.econ.rate * 80).toFixed(1)}% interest`], ['Investments', shares, 'Market value of your shares'], ['Assets', assets, 'Property, vehicles and possessions'], ['Debts', -debt, 'Loans, mortgages and credit'], ['Net worth', worth, 'Everything you own minus everything you owe']];
  const gross = p.job?.salary ?? 0;
  const tax = taxOn(s, p.country, gross);
  void thisYear;
  return h('div', { class: 'stack' },
    h('div', { class: 'money-tiles' }, tiles.map(([k, v, d]) => h('div', { class: `money-tile ${k === 'Net worth' ? 'hero' : ''} ${v < 0 ? 'neg' : ''}`, title: d }, h('small', null, k), h('strong', null, money(s, v))))),
    h('div', { class: 'grid2' },
      h('div', { class: 'card' }, h('h3', null, 'This year so far'), byCat.size ? h('table', { class: 'table' }, h('tbody', null, [...byCat.entries()].sort((a, b) => a[1] - b[1]).map(([k, v]) => h('tr', { class: 'clickable', onclick: () => { app.query.ledgerCat = k; go('money', 'ledger'); } }, h('td', null, k), h('td', { class: v >= 0 ? 'pos' : 'neg' }, money(s, v)))))) : h('p', { class: 'muted' }, 'No transactions yet this year. Income and bills are settled when you age up.'),
        h('p', { class: 'muted' }, `Last year: ${money(s, p.flags.lastNet ?? 0)} net income, ${money(s, p.flags.lastSpend ?? 0)} spent on living costs, housing, loans and upkeep.`)),
      h('div', { class: 'card' }, h('h3', null, 'Tax & economy'), h('dl', { class: 'facts' },
        h('dt', null, 'Currency'), h('dd', null, `${c.currency} (${c.name})`),
        h('dt', null, 'Salary tax'), h('dd', null, gross ? `${money(s, tax)} on ${money(s, gross)} (${((tax / gross) * 100).toFixed(1)}% effective)` : 'No salary'),
        h('dt', null, 'Economy'), h('dd', null, `${s.econ.phase.charAt(0).toUpperCase() + s.econ.phase.slice(1)} · inflation ${(s.econ.inflation * 100).toFixed(1)}% · base rate ${(s.econ.rate * 100).toFixed(1)}%`),
        h('dt', null, 'Credit score'), h('dd', null, ageOf(s, p) >= 18 ? String(creditScore(p)) : 'Not yet (under 18)')),
        h('p', { class: 'disclaimer' }, 'Tax and financial rules are simplified game models, not financial advice.'))),
    h('div', { class: 'card' }, h('h3', null, 'Savings account'), h('div', { class: 'actions' },
      ...[100, 1000, 10000].map((u) => btn(`Deposit ${money(s, price(s, p.country, u))}`, () => act(() => moveSavings(s, p, price(s, p.country, u)), { quiet: true }), { disabled: p.cash < price(s, p.country, u) ? 'Not enough cash.' : false })),
      btn('Deposit all cash', () => act(() => moveSavings(s, p, p.cash), { quiet: true }), { disabled: p.cash <= 0 ? 'No cash.' : false }),
      btn('Withdraw all', () => act(() => moveSavings(s, p, -p.savings), { quiet: true }), { disabled: p.savings <= 0 ? 'No savings.' : false }))));
}

function ledger(): HTMLElement {
  const s = S();
  const cat = app.query.ledgerCat ?? '';
  const cats = [...new Set(s.ledger.map((x) => x.cat))].sort();
  const rows = s.ledger.filter((x) => !cat || x.cat === cat).slice(-400).reverse();
  return h('div', { class: 'stack' },
    h('div', { class: 'toolbar' }, h('select', { 'aria-label': 'Category', onchange: (e: Event) => { app.query.ledgerCat = (e.target as HTMLSelectElement).value; app.render(); } }, h('option', { value: '' }, 'All categories'), cats.map((c) => h('option', { value: c, selected: c === cat }, c)))),
    rows.length ? h('table', { class: 'table ledger' }, h('thead', null, h('tr', null, h('th', null, 'Year'), h('th', null, 'Category'), h('th', null, 'Description'), h('th', null, 'Amount'))),
      h('tbody', null, rows.map((x) => h('tr', null, h('td', null, String(x.y)), h('td', null, x.cat), h('td', null, x.d), h('td', { class: x.amt >= 0 ? 'pos' : 'neg' }, money(s, x.amt)))))) : h('div', { class: 'card empty' }, h('p', null, 'No transactions recorded in this life yet.')));
}

function invest(): HTMLElement {
  const s = S(); const p = P();
  const age = ageOf(s, p);
  const held = Object.entries(p.shares);
  return h('div', { class: 'stack' },
    age < 18 ? h('div', { class: 'card empty' }, svg(I.chart), h('p', null, 'You can open a brokerage account at 18.')) : null,
    h('div', { class: 'card' }, h('h3', null, 'Market'), h('p', { class: 'muted' }, `All companies and funds are fictional. The market reacts to the simulated economy (${s.econ.phase}).`),
      h('table', { class: 'table market' }, h('thead', null, h('tr', null, h('th', null, 'Ticker'), h('th', null, 'Name'), h('th', null, 'Sector'), h('th', null, 'Price'), h('th', null, 'Trend'), h('th', null, 'Owned'), h('th', null, ''))),
        h('tbody', null, s.econ.companies.filter((c) => c.alive).map((c) => {
          const px = sharePriceLocal(s, p, c.id);
          const own = p.shares[c.id] ?? 0;
          return h('tr', null, h('td', null, h('strong', null, c.id)), h('td', null, c.name), h('td', null, c.sector), h('td', null, money(s, px)), h('td', null, sparkline([...c.hist.slice(-12), c.price])), h('td', null, own ? `${own} (${money(s, own * px)})` : '—'),
            h('td', null, btn('Trade', () => tradeModal(c.id), { cls: 'small', disabled: age < 18 ? 'Age 18+' : false })));
        })))),
    held.length ? h('p', { class: 'muted' }, `Portfolio value: ${money(s, held.reduce((a, [id, n]) => a + sharePriceLocal(s, p, id) * n, 0))}`) : null);
}

function tradeModal(id: string): void {
  const s = S(); const p = P();
  const co = s.econ.companies.find((c) => c.id === id)!;
  const px = sharePriceLocal(s, p, id);
  const own = p.shares[id] ?? 0;
  const qty = h('input', { type: 'number', min: '1', step: '1', value: '10', 'aria-label': 'Quantity' }) as HTMLInputElement;
  modal({ title: `${co.name} (${co.id})`, body: h('div', null, h('p', null, `Price ${money(s, px)} per unit. You own ${own}. Cash available: ${money(s, p.cash)}.`), h('p', { class: 'muted' }, `Dividend yield ${(co.dividend * 100).toFixed(1)}% · volatility ${co.vol < 0.1 ? 'low' : co.vol < 0.25 ? 'medium' : 'high'}. Trading fee 0.5% (minimum applies).`), h('label', { class: 'field' }, 'Quantity', qty)),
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
    h('div', { class: 'card' }, h('h3', null, 'Outstanding loans'), p.loans.length ? h('table', { class: 'table' }, h('thead', null, h('tr', null, h('th', null, 'Loan'), h('th', null, 'Balance'), h('th', null, 'Rate'), h('th', null, 'Yearly payment'), h('th', null, ''))),
      h('tbody', null, p.loans.map((l) => h('tr', null, h('td', null, l.desc), h('td', { class: 'neg' }, money(s, l.balance)), h('td', null, `${(l.rate * 100).toFixed(1)}%`), h('td', null, l.kind === 'student' ? 'Income-based' : money(s, l.payment)),
        h('td', null, btn('Repay', () => modal({ title: `Repay ${l.desc}`, body: `Balance ${money(s, l.balance)}. Cash ${money(s, p.cash)}.`, actions: [
          ...[0.1, 0.5, 1].map((f) => { const amt = Math.max(1, Math.round(l.balance * f)); return { label: f === 1 ? `Pay off ${money(s, amt)}` : `Pay ${money(s, amt)}`, ...(p.cash < amt ? { locked: 'Not enough cash.' } : {}), onClick: () => act(() => repayLoan(s, p, l.id, amt)) }; }), { label: 'Cancel' }] }), { cls: 'small' })))))) : h('p', { class: 'muted' }, 'You are debt-free.')),
    h('div', { class: 'card' }, h('h3', null, 'Borrowing'), h('p', null, `Credit score: ${ageOf(s, p) >= 18 ? creditScore(p) : '—'}`),
      h('div', { class: 'actions' }, ...[2000, 10000, 40000].map((u) => btn(`Personal loan ${money(s, price(s, p.country, u))}`, () => act(() => personalLoan(s, p, price(s, p.country, u))), { disabled: ageOf(s, p) < 18 ? 'Age 18+' : false })),
        btn('Declare bankruptcy', () => confirmRisky('Bankruptcy wipes unsecured debt but you lose investments and most assets, and your credit is ruined for years.', () => act(() => declareBankruptcy(s, p))), { cls: 'danger', disabled: ageOf(s, p) < 18 ? 'Age 18+' : false }))));
}

// ------------------------------------------------------------ assets
export function assetsScreen(): HTMLElement {
  const [t, cur] = tabs('assets', [['owned', 'My stuff'], ['homes', 'Real estate'], ['rent', 'Rentals'], ['cars', 'Vehicles'], ['shop', 'Shopping']], 'owned');
  return h('div', { class: 'screen' }, h('h1', null, 'Assets'), t, cur === 'owned' ? owned() : cur === 'homes' ? homes() : cur === 'rent' ? rentals() : cur === 'cars' ? cars() : shop());
}

function owned(): HTMLElement {
  const s = S(); const p = P();
  const groups: [string, string][] = [['home', 'Property'], ['vehicle', 'Vehicles'], ['item', 'Possessions']];
  return h('div', { class: 'stack' },
    h('div', { class: 'card' }, h('h3', null, 'Where you live'), h('p', null, p.home.label + (p.home.kind === 'rent' && p.home.rent ? ` — rent ${money(s, p.home.rent)} / year` : '')),
      p.home.kind === 'rent' || p.home.kind === 'owned' ? btn('Move back in with parents', () => act(() => moveBackHome(s, p)), { disabled: !p.parents.some((id) => s.people[id]?.alive) ? 'No parents to move in with.' : false }) : null),
    groups.map(([k, title]) => {
      const items = p.assets.filter((a) => a.kind === k);
      return h('div', { class: 'card' }, h('h3', null, title), items.length ? h('div', { class: 'list' }, items.map((a) => {
        const loan = p.loans.find((l) => l.assetId === a.id);
        return h('div', { class: 'asset' }, h('div', { class: 'li-main' }, h('strong', null, a.name), h('small', null, `Value ${money(s, a.value)} · bought ${a.year} for ${money(s, a.paid)} · condition ${a.condition}%${loan ? ` · owes ${money(s, loan.balance)}` : ''}${a.tenant ? ` · tenant ${a.tenant.name} pays ${money(s, a.tenant.rent)}/yr` : ''}${p.home.assetId === a.id ? ' · your home' : ''}`)),
          h('div', { class: 'actions' },
            k === 'home' ? [btn('Renovate', () => act(() => renovate(s, p, a.id)), { cls: 'small' }), btn(a.tenant ? 'End tenancy' : 'Rent out', () => act(() => rentOut(s, p, a.id)), { cls: 'small', disabled: p.home.assetId === a.id ? 'You live here.' : false }), p.home.assetId !== a.id ? btn('Move in', () => act(() => moveInto(s, p, a.id)), { cls: 'small' }) : null] : null,
            btn('Sell', () => confirmRisky(`Sell ${a.name} for around ${money(s, a.value)}?`, () => act(() => sellAsset(s, p, a.id))), { cls: 'small danger' })));
      })) : h('p', { class: 'muted' }, 'Nothing here yet.'));
    }));
}

function homes(): HTMLElement {
  const s = S(); const p = P();
  if (ageOf(s, p) < 18) return h('div', { class: 'card empty' }, svg(I.home), h('p', null, 'You can buy property from age 18.'));
  return h('div', { class: 'stack' }, h('p', { class: 'muted' }, `Homes for sale in ${p.city}. Housing market: ${s.econ.housing > 1.1 ? 'hot' : s.econ.housing < 0.9 ? 'cold' : 'steady'}.`),
    h('div', { class: 'list' }, homeListings(s, p).map((l) => {
      const t = mortgageTerms(s, p, l.price);
      const def = HOME_BY_ID[l.defId]!;
      return h('div', { class: 'asset' }, h('div', { class: 'li-main' }, h('strong', null, l.name), h('small', null, `${money(s, l.price)} · ${def.beds} bed · condition ${l.condition}% · upkeep ${money(s, l.upkeep)}/yr`)),
        h('div', { class: 'actions' }, btn('Buy outright', () => confirmRisky(`Buy ${l.name} for ${money(s, l.price)}?`, () => act(() => buyHome(s, p, l, false))), { cls: 'small', disabled: p.cash < l.price ? 'Not enough cash.' : false }),
          btn(`Mortgage (${money(s, t.down)} down)`, () => confirmRisky(`Take a 25-year mortgage at ${(t.rate * 100).toFixed(1)}% — ${money(s, t.payment)} per year?`, () => act(() => buyHome(s, p, l, true))), { cls: 'small', disabled: t.locked ?? false })));
    })));
}

function rentals(): HTMLElement {
  const s = S(); const p = P();
  return h('div', { class: 'stack' }, h('p', { class: 'muted' }, `Rental homes in ${p.city}. Rent is paid yearly when you age up.`),
    h('div', { class: 'list' }, RENTALS.map((r) => { const rent = price(s, p.country, r.rent); return h('div', { class: 'asset' }, h('div', { class: 'li-main' }, h('strong', null, r.name), h('small', null, `${money(s, rent)} / year`)), btn('Move in', () => act(() => rentHome(s, p, r.id)), { cls: 'small', disabled: ageOf(s, p) < 18 ? 'Age 18+' : p.home.kind === 'prison' ? 'In prison.' : false })); })));
}

function cars(): HTMLElement {
  const s = S(); const p = P();
  const type = app.query.vtype ?? '';
  const types = [...new Set(VEHICLES.map((v) => v.type))];
  const list = VEHICLES.filter((v) => !type || v.type === type).slice(0, 120);
  return h('div', { class: 'stack' },
    h('div', { class: 'toolbar' }, h('select', { 'aria-label': 'Vehicle type', onchange: (e: Event) => { app.query.vtype = (e.target as HTMLSelectElement).value; app.render(); } }, h('option', { value: '' }, 'All vehicles'), types.map((t) => h('option', { value: t, selected: t === type }, t)))),
    h('div', { class: 'list' }, list.map((v) => { const pr = vehiclePrice(s, p, v.id); return h('div', { class: 'asset' }, h('div', { class: 'li-main' }, h('strong', null, `${v.name} ${v.type}`), h('small', null, `${money(s, pr)} · upkeep ${money(s, price(s, p.country, v.upkeep))}/yr · ${'★'.repeat(v.prestige)}${v.license ? ` · needs ${v.license === 'driver' ? 'driving' : v.license} licence` : ''}`)),
      h('div', { class: 'actions' }, btn('Buy', () => act(() => buyVehicle(s, p, v.id, false)), { cls: 'small', disabled: p.cash < pr ? 'Not enough cash.' : ageOf(s, p) < 16 ? 'Age 16+' : false }), btn('Finance', () => act(() => buyVehicle(s, p, v.id, true)), { cls: 'small', disabled: ageOf(s, p) < 18 ? 'Age 18+' : false }))); })));
}

function shop(): HTMLElement {
  const s = S(); const p = P();
  const cats = [...new Set(ITEMS.map((i) => i.cat))];
  return h('div', { class: 'stack' }, cats.map((c) => h('div', { class: 'card' }, h('h3', null, c), h('div', { class: 'list' }, ITEMS.filter((i) => i.cat === c).map((i) => { const pr = price(s, p.country, i.price); return h('div', { class: 'asset' }, h('div', { class: 'li-main' }, h('strong', null, i.name), h('small', null, `${money(s, pr)}${i.appreciate ? ' · may gain value' : ''}${i.skill ? ` · helps ${i.skill}` : ''}`)), btn('Buy', () => act(() => buyItem(s, p, i.id)), { cls: 'small', disabled: p.cash < pr ? 'Not enough cash.' : false })); })))));
}
