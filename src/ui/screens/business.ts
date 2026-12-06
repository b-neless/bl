// Business ownership screens.
import type { Business } from '../../engine/types.js';
import { ageOf, money, price } from '../../engine/core.js';
import { ownedBusinesses, industryOf, bizActions, bizAction, foundBusiness, foundLock, renameBusiness, sellBusiness, INDUSTRIES } from '../../engine/business.js';
import { reqText } from '../../engine/education.js';
import { h, bar, btn, svg } from '../dom.js';
import { I } from '../icons.js';
import { app, S, P, act, modal, confirmRisky } from '../app.js';
import { playMinigame } from '../minigames.js';

export function businessScreen(): HTMLElement {
  const s = S(); const p = P();
  const id = app.query.biz;
  const b = id ? s.businesses[id] : undefined;
  if (b && b.ownerId === p.id && !b.closed) return detail(b);
  app.query.biz = '';
  const mine = ownedBusinesses(s, p);
  const closed = ownedBusinesses(s, p, true).filter((x) => x.closed);
  return h('div', { class: 'screen' },
    h('h1', null, 'Businesses'),
    mine.length ? h('div', { class: 'grid2' }, mine.map((x) => card(x))) : h('div', { class: 'card empty' }, svg(I.store), h('p', null, ageOf(s, p) < 18 ? 'You can start a business from age 18.' : 'You do not own a business yet. Pick an industry below to found one.')),
    catalogue(),
    closed.length ? h('div', { class: 'card' }, h('h3', null, 'Past businesses'), h('ul', { class: 'plain' }, closed.map((x) => h('li', null, `${x.name} (${industryOf(x).name}) — ${x.founded}–${x.closed}: ${x.closedReason}`)))) : null);
}

function card(b: Business): HTMLElement {
  const s = S();
  const last = b.history[b.history.length - 1];
  return h('button', { class: 'card biz-card', onclick: () => { app.query.biz = b.id; app.render(); } },
    h('div', { class: 'card-title' }, svg(I.store), h('div', null, h('h3', null, b.name), h('p', { class: 'muted' }, `${industryOf(b).name} · founded ${b.founded} · ${b.branches} ${b.branches > 1 ? 'branches' : 'branch'} · ${b.staff} staff${b.public ? ' · listed' : ''}`))),
    h('dl', { class: 'facts' }, h('dt', null, 'Valuation'), h('dd', null, `${money(s, b.valuation)} (you own ${b.stake}%)`), h('dt', null, 'Last year'), h('dd', null, last ? `${money(s, last.revenue)} revenue · ${money(s, last.profit)} profit` : 'First year of trading'), h('dt', null, 'Cash / debt'), h('dd', null, `${money(s, b.cash)} / ${money(s, b.debt)}`)));
}

function catalogue(): HTMLElement {
  const s = S(); const p = P();
  const sector = app.query.sector ?? '';
  const sectors = [...new Set(INDUSTRIES.map((i) => i.sector))];
  const list = INDUSTRIES.filter((i) => !sector || i.sector === sector);
  return h('details', { class: 'card collapsible', open: !ownedBusinesses(s, p).length },
    h('summary', null, h('h3', null, 'Start a business'), h('span', { class: 'muted' }, `${INDUSTRIES.length} industries`)),
    h('div', { class: 'toolbar' }, h('select', { 'aria-label': 'Sector', onchange: (e: Event) => { app.query.sector = (e.target as HTMLSelectElement).value; app.render(); } }, h('option', { value: '' }, 'All sectors'), sectors.map((x) => h('option', { value: x, selected: x === sector }, x)))),
    h('div', { class: 'list' }, list.map((ind) => {
      const cost = price(s, p.country, ind.startCost);
      const lockCash = foundLock(s, p, ind, 'cash');
      const lockLoan = foundLock(s, p, ind, 'loan');
      const locked = lockCash && lockLoan ? lockCash : undefined;
      return h('button', { class: `list-item ${locked ? 'locked' : ''}`, onclick: () => {
        if (locked && (ind.req || ageOf(s, p) < ind.minAge)) { modal({ title: ind.name, body: locked, icon: I.lock }); return; }
        const name = h('input', { type: 'text', placeholder: 'Business name (optional)', maxlength: '40', 'aria-label': 'Business name' }) as HTMLInputElement;
        modal({ title: `Start a ${ind.name.toLowerCase()}`, icon: I.store, wide: true,
          body: h('div', null, h('p', null, `Start-up cost: ${money(s, cost)}. Typical wage ${money(s, price(s, p.country, ind.wage))}, premises ${money(s, price(s, p.country, ind.rent))} a year per site. Sensitivity to recessions: ${ind.cyclical >= 0.7 ? 'high' : ind.cyclical >= 0.4 ? 'medium' : 'low'}.`), ind.req ? h('p', { class: 'muted' }, `Requires: ${reqText(ind.req)}`) : null, h('label', { class: 'field' }, 'Name', name)),
          actions: [
            { label: `Pay ${money(s, cost)} in cash`, ...(lockCash ? { locked: lockCash } : {}), cls: 'primary', onClick: () => act(() => foundBusiness(s, p, ind.id, 'cash', name.value), { icon: I.store }) },
            { label: `Business loan (you put in ${money(s, Math.round(cost * 0.3))})`, ...(lockLoan ? { locked: lockLoan } : {}), onClick: () => act(() => foundBusiness(s, p, ind.id, 'loan', name.value), { icon: I.store }) },
            { label: 'Cancel' },
          ] });
      } }, h('span', { class: 'li-main' }, h('strong', null, ind.name), h('small', null, locked ?? `${ind.sector} · from ${money(s, cost)}${ind.req ? ' · qualification needed' : ''}`)), locked ? svg(I.lock) : svg(I.forward));
    })));
}

function chart(b: Business): HTMLElement {
  const hist = b.history.slice(-15);
  const el = document.createElement('div');
  el.className = 'chart';
  if (hist.length < 2) { el.textContent = 'Trading history appears after the first year.'; el.classList.add('muted'); return el; }
  const max = Math.max(1, ...hist.map((x) => Math.max(x.revenue, Math.abs(x.profit))));
  const w = 400, hh = 130, bw = w / hist.length;
  const bars = hist.map((x, i) => {
    const rh = (x.revenue / max) * 100, ph = (Math.abs(x.profit) / max) * 100;
    return `<rect x="${i * bw + 3}" y="${110 - rh}" width="${bw / 2 - 3}" height="${rh}" fill="var(--accent)" opacity=".8"><title>${x.y}: revenue</title></rect><rect x="${i * bw + bw / 2}" y="${x.profit >= 0 ? 110 - ph : 110}" width="${bw / 2 - 3}" height="${ph}" fill="${x.profit >= 0 ? 'var(--good)' : 'var(--bad)'}"><title>${x.y}: profit</title></rect><text x="${i * bw + bw / 2}" y="${hh - 4}" font-size="9" text-anchor="middle" fill="currentColor" opacity=".6">${String(x.y).slice(2)}</text>`;
  }).join('');
  el.innerHTML = `<svg viewBox="0 0 ${w} ${hh}" width="100%" height="160" role="img" aria-label="Revenue and profit by year"><line x1="0" x2="${w}" y1="110" y2="110" stroke="currentColor" opacity=".2"/>${bars}</svg><p class="muted small">■ revenue &nbsp; ■ profit (red = loss)</p>`;
  return el;
}

function detail(b: Business): HTMLElement {
  const s = S(); const p = P();
  const ind = industryOf(b);
  const acts = bizActions(s, p, b);
  const groups = [...new Set(acts.map((a) => a.group))];
  const last = b.history[b.history.length - 1];
  const util = last && last.demand ? Math.round((last.revenue / last.demand) * 100) : 0;
  return h('div', { class: 'screen' },
    h('button', { class: 'back', onclick: () => { app.query.biz = ''; app.render(); } }, svg(I.back), 'All businesses'),
    h('div', { class: 'screen-head' }, h('div', null, h('h1', null, b.name), h('p', { class: 'muted' }, `${ind.name} · founded ${b.founded} · ${b.public ? `publicly listed, family stake ${b.stake}%` : 'privately owned'}${b.manager ? ' · run by a general manager' : ' · you run it day-to-day'}`)),
      btn('Rename', () => { const inp = h('input', { type: 'text', value: b.name, maxlength: '40', 'aria-label': 'New name' }) as HTMLInputElement; modal({ title: 'Rename business', body: inp, actions: [{ label: 'Rename', cls: 'primary', onClick: () => act(() => renameBusiness(b, inp.value), { quiet: true }) }, { label: 'Cancel' }] }); }, { cls: 'small' })),
    h('div', { class: 'money-tiles' }, ([['Valuation', b.valuation], ['Business cash', b.cash], ['Debt', -b.debt], ['Revenue last year', last?.revenue ?? 0], ['Profit last year', last?.profit ?? 0]] as [string, number][]).map(([k, v]) => h('div', { class: `money-tile ${k === 'Valuation' ? 'hero' : ''} ${v < 0 ? 'neg' : ''}` }, h('small', null, k), h('strong', null, money(s, v))))),
    h('div', { class: 'grid2' },
      h('div', { class: 'card' }, h('h3', null, 'Health of the business'),
        ...([['Quality', b.quality], ['Reputation', b.reputation], ['Staff morale', b.morale]] as [string, number][]).map(([k, v]) => h('div', { class: 'stat-row' }, h('span', { class: 'stat-name' }, k), bar(v), h('span', { class: 'stat-val' }, String(v)))),
        h('dl', { class: 'facts' }, h('dt', null, 'Team'), h('dd', null, `${b.staff} employees · pay ${b.wageLevel < 1 ? 'below' : b.wageLevel > 1 ? 'above' : 'at'} market`), h('dt', null, 'Prices'), h('dd', null, b.priceLevel < 1 ? 'Budget' : b.priceLevel > 1 ? 'Premium' : 'Standard'), h('dt', null, 'Sites'), h('dd', null, String(b.branches)), h('dt', null, 'Demand met'), h('dd', null, last ? `${Math.min(100, util)}%${util < 95 ? ' — hire more staff to serve everyone' : ''}` : '—'),
          b.upgrades.length ? [h('dt', null, 'Upgrades'), h('dd', null, b.upgrades.join(', '))] : null,
          b.collection.length ? [h('dt', null, ind.special === 'zoo' ? 'Animals' : ind.special === 'museum' ? 'Exhibits' : 'Attractions'), h('dd', null, b.collection.join(', '))] : null)),
      h('div', { class: 'card' }, h('h3', null, 'Trading history'), chart(b))),
    h('div', { class: 'card' }, h('h3', null, 'Decisions'), h('p', { class: 'muted small' }, 'Changes take effect when you age up. Pay affects morale; prices trade customers for margin; marketing grows reputation.'),
      groups.map((g) => h('div', { class: 'int-group' }, h('h4', null, g), h('div', { class: 'actions' }, acts.filter((a) => a.group === g).map((a) => btn(a.label + (a.detail ? ` · ${a.detail}` : ''), () => {
        if (a.id === 'sell') return confirmRisky(`Sell ${b.name}? Negotiate for a better price, or accept a quick sale.`, () => modal({ title: 'Sell the business', body: `Estimated value of your stake: ${money(s, Math.round(b.valuation * b.stake / 100))}.`, actions: [
          { label: 'Negotiate with buyers', cls: 'primary', onClick: () => playMinigame('negotiation', (score) => act(() => sellBusiness(s, p, b, score), { icon: I.store })) },
          { label: 'Accept the first offer', onClick: () => act(() => sellBusiness(s, p, b), { icon: I.store }) }, { label: 'Keep it' }] }));
        act(() => bizAction(s, p, b, a.id), { icon: I.store, quiet: a.id.startsWith('wage:') || a.id.startsWith('price:') || a.id.startsWith('mkt:') });
      }, { disabled: a.locked ?? false, cls: `small ${a.danger ? 'danger' : ''}` })))))),
    b.history.length ? h('div', { class: 'card' }, h('h3', null, 'Accounts'), h('table', { class: 'table' }, h('thead', null, h('tr', null, h('th', null, 'Year'), h('th', null, 'Revenue'), h('th', null, 'Profit'), h('th', null, 'Staff'))),
      h('tbody', null, [...b.history].reverse().slice(0, 20).map((x) => h('tr', null, h('td', null, String(x.y)), h('td', null, money(s, x.revenue)), h('td', { class: x.profit >= 0 ? 'pos' : 'neg' }, money(s, x.profit)), h('td', null, String(x.staff))))))) : null);
}
