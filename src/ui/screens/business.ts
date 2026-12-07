// Business ownership — a small management game.
import type { Business } from '../../engine/types.js';
import { ageOf, money, price } from '../../engine/core.js';
import { ownedBusinesses, industryOf, bizActions, bizAction, foundBusiness, foundLock, renameBusiness, sellBusiness, INDUSTRIES } from '../../engine/business.js';
import { reqText } from '../../engine/education.js';
import { h, btn, svg, ti, art, meter } from '../dom.js';
import { I } from '../icons.js';
import { app, S, P, act, modal, confirmRisky } from '../app.js';
import { playMinigame } from '../minigames.js';
import { industryArt, eventArt } from '../art.js';
import { zooOf, museumOf, venueActions, venueAct } from '../../engine/venues.js';
import { SPECIES_BY_ID, EXHIBITION_BY_ID } from '../../content/venues.js';
import { hotelOf, airlineOf, opsSummary } from '../../engine/operations.js';
import { AMENITY_BY_ID, AIRCRAFT_BY_ID, ROOM_KINDS } from '../../content/operations.js';
import { COUNTRY_BY_ID as CBI } from '../../content/world.js';
import { playShift } from './shift.js';

const SECTOR: Record<string, [string, string]> = {
  Hospitality: [I.coffee, 'var(--coral)'], 'Food & Drink': [I.chef, 'var(--amber-d)'], Retail: [I.bag, 'var(--rose-d)'], Leisure: [I.dumbbell, 'var(--violet-d)'], Technology: [I.laptop, 'var(--sky-d)'],
  Services: [I.work, 'var(--slate-d)'], Health: [I.health, 'var(--tomato-d)'], Trades: [I.hammer, 'var(--amber-d)'], Transport: [I.truck, 'var(--slate-d)'], Property: [I.home, 'var(--teal-d)'],
  Agriculture: [I.tractor, '#2E9E62'], Media: [I.video, 'var(--violet-d)'], Education: [I.cap, 'var(--sky-d)'], Culture: [I.gem, '#B8862F'],
};
const sec = (x: string): [string, string] => SECTOR[x] ?? [I.store, '#2E9E62'];

export function businessScreen(): HTMLElement {
  const s = S(); const p = P();
  const id = app.query.biz;
  const b = id ? s.businesses[id] : undefined;
  if (b && b.ownerId === p.id && !b.closed) return detail(b);
  app.query.biz = '';
  const mine = ownedBusinesses(s, p);
  const closed = ownedBusinesses(s, p, true).filter((x) => x.closed);
  return h('div', { class: 'screen' },
    mine.length ? [h('div', { class: 'section-title' }, ti(I.store, '#2E9E62', 's'), h('h3', null, 'Your companies'), h('span', { class: 'muted' }, String(mine.length))), h('div', { class: 'grid3' }, mine.map((x) => card(x)))]
      : h('div', { class: 'feature', style: 'margin-bottom:14px' }, art(eventArt('business')), h('div', { class: 'f-body' }, h('h2', null, 'Become your own boss'), h('p', { class: 'muted' }, ageOf(s, p) < 18 ? 'You can start a business from age 18. Until then, dream big.' : 'Pick an industry below, choose a name and decide how to fund it. Hire staff, set prices, market, expand — and pass the company down your family.'))),
    catalogue(),
    closed.length ? h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.book, 'var(--slate-d)'), h('h3', null, 'Past businesses')), h('div', { class: 'list' }, closed.map((x) => h('div', { class: 'list-item' }, ti(sec(industryOf(x).sector)[0], 'var(--slate-d)', 's'), h('span', { class: 'li-main' }, h('strong', null, x.name), h('small', null, `${industryOf(x).name} · ${x.founded}–${x.closed}: ${x.closedReason}`)))))) : null);
}

function card(b: Business): HTMLElement {
  const s = S();
  const last = b.history[b.history.length - 1];
  const ind = industryOf(b);
  return h('button', { class: 'gcard biz-card', onclick: () => { app.query.biz = b.id; app.render(); } }, art(industryArt(ind.id)), b.public ? h('span', { class: 'ribbon gold' }, 'Listed') : null,
    h('div', { class: 'gc-body' }, h('span', { class: 'gc-title' }, b.name), h('span', { class: 'gc-sub' }, `${ind.name} · since ${b.founded} · ${b.branches} site${b.branches > 1 ? 's' : ''} · ${b.staff} staff`),
      h('span', { class: 'price' }, money(s, b.valuation)),
      h('span', { class: `chip ${last && last.profit < 0 ? 'bad' : 'good'}`, style: 'align-self:flex-start' }, svg(last && last.profit < 0 ? I.trendDown : I.trendUp), last ? `${money(s, last.profit)} profit last year` : 'First year of trading')));
}

function catalogue(): HTMLElement {
  const s = S(); const p = P();
  const sector = app.query.sector ?? '';
  const sectors = [...new Set(INDUSTRIES.map((i) => i.sector))];
  const list = INDUSTRIES.filter((i) => !sector || i.sector === sector);
  return h('details', { class: 'panel collapsible', open: !ownedBusinesses(s, p).length },
    h('summary', { class: 'panel-head', style: 'cursor:pointer;list-style:none' }, ti(I.plus, '#2E9E62'), h('h3', null, 'Start a business'), h('span', { class: 'chip' }, `${INDUSTRIES.length} industries`), svg(I.down)),
    h('div', { class: 'tabs wrap' }, [['', 'All'], ...sectors.map((x) => [x, x])].map(([v, l]) => h('button', { class: `tab ${sector === v ? 'active' : ''}`, onclick: () => { app.query.sector = v!; app.render(); } }, v ? svg(sec(v)[0]) : null, l!))),
    h('div', { class: 'grid3' }, list.map((ind) => {
      const cost = price(s, p.country, ind.startCost);
      const lockCash = foundLock(s, p, ind, 'cash');
      const lockLoan = foundLock(s, p, ind, 'loan');
      const locked = lockCash && lockLoan ? lockCash : undefined;
      const [si, sc] = sec(ind.sector);
      return h('button', { class: `gcard ${locked ? 'locked' : ''}`, onclick: () => {
        if (locked && (ind.req || ageOf(s, p) < ind.minAge)) { modal({ title: ind.name, body: locked, icon: I.lock, iconColour: 'var(--slate-d)' }); return; }
        const name = h('input', { type: 'text', placeholder: 'Business name (optional)', maxlength: '40', 'aria-label': 'Business name' }) as HTMLInputElement;
        modal({ title: `Start a ${ind.name.toLowerCase()}`, icon: si, iconColour: sc, wide: true, hero: { art: industryArt(ind.id).replace('viewBox="0 0 160 100"', 'viewBox="20 0 120 100"'), c: sc, small: true, tag: ind.sector, tagIcon: si },
          body: h('div', null,
            h('div', { class: 'kv' }, h('div', null, ti(I.coin, 'var(--sun-d)', 's'), h('div', null, h('small', null, 'Start-up cost'), h('strong', null, money(s, cost)))), h('div', null, ti(I.people, 'var(--sky-d)', 's'), h('div', null, h('small', null, 'Wage per employee'), h('strong', null, money(s, price(s, p.country, ind.wage))))), h('div', null, ti(I.building, 'var(--slate-d)', 's'), h('div', null, h('small', null, 'Premises per site'), h('strong', null, `${money(s, price(s, p.country, ind.rent))}/yr`))), h('div', null, ti(I.storm, 'var(--violet-d)', 's'), h('div', null, h('small', null, 'Recession risk'), h('strong', null, ind.cyclical >= 0.7 ? 'High' : ind.cyclical >= 0.4 ? 'Medium' : 'Low')))),
            ind.req ? h('p', { class: 'muted' }, `Requires: ${reqText(ind.req)}`) : null, h('label', { class: 'field', style: 'margin-top:10px' }, 'Name', name)),
          actions: [
            { label: `Pay ${money(s, cost)} in cash`, ...(lockCash ? { locked: lockCash } : {}), cls: 'primary', onClick: () => act(() => foundBusiness(s, p, ind.id, 'cash', name.value), { icon: I.store }) },
            { label: `Business loan (you put in ${money(s, Math.round(cost * 0.3))})`, ...(lockLoan ? { locked: lockLoan } : {}), onClick: () => act(() => foundBusiness(s, p, ind.id, 'loan', name.value), { icon: I.store }) },
            { label: 'Cancel' },
          ] });
      } }, art(industryArt(ind.id)), h('span', { class: 'ribbon' }, ind.sector), h('div', { class: 'gc-body' }, h('span', { class: 'gc-title' }, ind.name), h('span', { class: 'price' }, money(s, cost)), h('span', { class: 'gc-sub' }, locked ?? (ind.req ? 'Qualification needed' : 'Open to anyone 18+')), h('div', { class: 'gc-foot' }, ti(si, sc, 's'))));
    })));
}

function chart(b: Business): HTMLElement {
  const hist = b.history.slice(-15);
  const el = document.createElement('div');
  el.className = 'chart';
  if (hist.length < 2) { el.append(h('div', { class: 'empty' }, h('p', { class: 'muted' }, 'Trading history appears after the first year.'))); return el; }
  const max = Math.max(1, ...hist.map((x) => Math.max(x.revenue, Math.abs(x.profit))));
  const w = 400, hh = 150, bw = w / hist.length, base = 122;
  const bars = hist.map((x, i) => {
    const rh = (x.revenue / max) * 108, ph = (Math.abs(x.profit) / max) * 108;
    return `<rect x="${(i * bw + 3).toFixed(1)}" y="${(base - rh).toFixed(1)}" width="${(bw / 2 - 3).toFixed(1)}" height="${rh.toFixed(1)}" rx="3" fill="var(--sky)"><title>${x.y}: revenue</title></rect><rect x="${(i * bw + bw / 2).toFixed(1)}" y="${(x.profit >= 0 ? base - ph : base).toFixed(1)}" width="${(bw / 2 - 3).toFixed(1)}" height="${Math.max(1, ph).toFixed(1)}" rx="3" fill="${x.profit >= 0 ? 'var(--mint)' : 'var(--tomato)'}"><title>${x.y}: profit</title></rect><text x="${(i * bw + bw / 2).toFixed(1)}" y="${hh - 6}" font-size="10" font-family="Montserrat, sans-serif" font-weight="800" text-anchor="middle" fill="currentColor" opacity=".5">${String(x.y).slice(2)}</text>`;
  }).join('');
  el.innerHTML = `<svg viewBox="0 0 ${w} ${hh}" width="100%" height="170" role="img" aria-label="Revenue and profit by year"><line x1="0" x2="${w}" y1="${base}" y2="${base}" stroke="currentColor" opacity=".18"/>${bars}</svg>`;
  el.append(h('div', { class: 'chart-legend' }, h('span', null, h('i', { style: 'background:var(--sky)' }), 'Revenue'), h('span', null, h('i', { style: 'background:var(--mint)' }), 'Profit'), h('span', null, h('i', { style: 'background:var(--tomato)' }), 'Loss')));
  return el;
}

function detail(b: Business): HTMLElement {
  const s = S(); const p = P();
  const ind = industryOf(b);
  const [si, sc] = sec(ind.sector);
  const acts = bizActions(s, p, b);
  const groups = [...new Set(acts.map((a) => a.group))];
  const last = b.history[b.history.length - 1];
  const util = last && last.demand ? Math.round((last.revenue / last.demand) * 100) : 0;
  // hotels and airlines measure demand in beds and seats, not in staff capacity
  const fill = ind.special === 'hotel' ? { k: 'Occupancy', v: b.hotel?.occupancy ?? 0 } : ind.special === 'airline' ? { k: 'Seats filled', v: b.airline?.routes.length ? Math.round(b.airline.routes.reduce((t2, r) => t2 + r.load, 0) / b.airline.routes.length) : 0 } : undefined;
  return h('div', { class: 'screen' },
    h('button', { class: 'back', onclick: () => { app.query.biz = ''; app.render(); } }, svg(I.back), 'All businesses'),
    h('div', { class: 'feature', style: 'margin-bottom:14px' }, art(industryArt(ind.id)),
      h('div', { class: 'f-body' }, h('span', { class: 'row' }, ti(si, sc, 's'), h('span', { class: 'muted small' }, `${ind.name} · founded ${b.founded} · ${b.public ? `publicly listed, family stake ${b.stake}%` : 'privately owned'}`)),
        h('div', { class: 'row' }, h('h2', { style: 'flex:1' }, b.name), btn('Rename', () => { const inp = h('input', { type: 'text', value: b.name, maxlength: '40', 'aria-label': 'New name' }) as HTMLInputElement; modal({ title: 'Rename business', icon: I.store, body: inp, actions: [{ label: 'Rename', cls: 'primary', onClick: () => act(() => renameBusiness(b, inp.value), { quiet: true }) }, { label: 'Cancel' }] }); }, { cls: 'small' })),
        h('p', { class: 'muted small' }, b.manager ? 'Run by a general manager' : 'You run it day-to-day'),
        h('div', { class: 'big-stat' }, money(s, b.valuation), h('small', null, `valuation · you own ${b.stake}%`)))),
    h('div', { class: 'kpis' }, ([['Business cash', b.cash, I.coin], ['Debt', b.debt ? -b.debt : 0, I.link], ['Revenue last year', last?.revenue ?? 0, I.chart], ['Profit last year', last?.profit ?? 0, I.trendUp]] as [string, number, string][]).map(([k, v, ic]) => h('div', { class: `kpi ${v < 0 ? 'neg' : ''}` }, h('small', { class: 'row', style: 'gap:6px' }, svg(ic), k), h('strong', null, money(s, v))))),
    h('div', { class: 'grid2', style: 'margin-top:14px' },
      h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.pulse, 'var(--mint-d)'), h('h3', null, 'Health of the business')),
        meter('Quality', b.quality, I.star, 'var(--sun-d)'), meter('Reputation', b.reputation, I.megaphone, 'var(--violet-d)'), meter('Morale', b.morale, I.smile, 'var(--mint-d)'),
        h('div', { class: 'kv', style: 'margin-top:10px' },
          h('div', null, ti(I.people, 'var(--sky-d)', 's'), h('div', null, h('small', null, 'Team'), h('strong', null, `${b.staff} · pay ${b.wageLevel < 1 ? 'below' : b.wageLevel > 1 ? 'above' : 'at'} market`))),
          h('div', null, ti(I.coin, 'var(--sun-d)', 's'), h('div', null, h('small', null, 'Prices'), h('strong', null, b.priceLevel < 1 ? 'Budget' : b.priceLevel > 1 ? 'Premium' : 'Standard'))),
          h('div', null, ti(I.building, 'var(--teal-d)', 's'), h('div', null, h('small', null, 'Sites'), h('strong', null, String(b.branches)))),
          fill
            ? h('div', null, ti(I.target, fill.v < 65 && last ? 'var(--amber-d)' : 'var(--mint-d)', 's'), h('div', null, h('small', null, fill.k), h('strong', null, last ? `${fill.v}%` : '—')))
            : h('div', null, ti(I.target, util < 95 && last ? 'var(--amber-d)' : 'var(--mint-d)', 's'), h('div', null, h('small', null, 'Demand met'), h('strong', null, last ? `${Math.min(100, util)}%` : '—')))),
        !fill && last && util < 95 ? h('p', { class: 'muted small' }, 'Hire more staff to serve every customer.') : null,
        b.upgrades.length ? h('div', { class: 'chips', style: 'margin-top:8px' }, b.upgrades.map((u) => h('span', { class: 'chip good' }, svg(I.check), u))) : null,
        b.collection.length ? [h('h4', null, ind.special === 'zoo' ? 'Animals' : ind.special === 'museum' ? 'Exhibits' : 'Attractions'), h('div', { class: 'chips' }, b.collection.map((c) => h('span', { class: 'chip gold' }, c)))] : null),
      h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.chart, 'var(--sky-d)'), h('h3', null, 'Trading history')), chart(b))),
    venuePanel(b),
    h('div', { class: 'panel', style: 'margin-top:14px' }, h('div', { class: 'panel-head' }, ti(I.bolt, sc), h('h3', null, 'Decisions'), h('span', { class: 'muted' }, 'Take effect when you age up')),
      groups.map((g) => h('div', { class: 'int-group' }, h('h4', null, g), h('div', { class: 'actions' }, acts.filter((a) => a.group === g).map((a) => btn(a.label + (a.detail ? ` · ${a.detail}` : ''), () => {
        if (a.id === 'sell') return confirmRisky(`Sell ${b.name}? Negotiate for a better price, or accept a quick sale.`, () => modal({ title: 'Sell the business', icon: I.coin, iconColour: 'var(--sun-d)', body: `Estimated value of your stake: ${money(s, Math.round(b.valuation * b.stake / 100))}.`, actions: [
          { label: 'Negotiate with buyers', cls: 'primary', onClick: () => playMinigame('negotiation', (score) => act(() => sellBusiness(s, p, b, score), { icon: I.store })) },
          { label: 'Accept the first offer', onClick: () => act(() => sellBusiness(s, p, b), { icon: I.store }) }, { label: 'Keep it' }] }));
        act(() => bizAction(s, p, b, a.id), { icon: I.store, quiet: a.id.startsWith('wage:') || a.id.startsWith('price:') || a.id.startsWith('mkt:') });
      }, { disabled: a.locked ?? false, cls: `small ${a.danger ? 'danger' : ''}` })))))),
    b.history.length ? h('div', { class: 'panel', style: 'margin-top:14px' }, h('div', { class: 'panel-head' }, ti(I.book, 'var(--slate-d)'), h('h3', null, 'Accounts')), h('div', { class: 'table-wrap' }, h('table', { class: 'table' }, h('thead', null, h('tr', null, h('th', null, 'Year'), h('th', null, 'Revenue'), h('th', null, 'Profit'), h('th', null, 'Staff'))),
      h('tbody', null, [...b.history].reverse().slice(0, 20).map((x) => h('tr', null, h('td', null, String(x.y)), h('td', null, money(s, x.revenue)), h('td', { class: x.profit >= 0 ? 'pos' : 'neg' }, money(s, x.profit)), h('td', null, String(x.staff)))))))) : null);
}

/** Zoos and museums: the animals or the pieces, and running the place yourself. */
function venuePanel(b: Business): HTMLElement | null {
  const s = S(); const p = P();
  const z = zooOf(s, b);
  const m = museumOf(s, b);
  const ho = hotelOf(s, b);
  const al = airlineOf(s, b);
  if (!z && !m && !ho && !al) return null;
  const acts = venueActions(s, p, b);
  const groups = [...new Set(acts.map((a) => a.group))];
  const run = (id: string) => {
    let r = '';
    act(() => { r = venueAct(s, p, b, id); return ''; }, { quiet: true });
    if (r === 'VENUE') { playShift('venue'); return; }
    modal({ title: b.name, emoji: z ? '🦒' : m ? '🏛️' : ho ? '🛎️' : '✈️', body: h('p', { class: 'event-text' }, r), actions: [{ label: 'Continue', cls: 'primary' }] });
  };
  if (ho || al) {
    const facts = opsSummary(s, b);
    const list2 = ho
      ? h('div', { class: 'list' }, ...(Object.keys(ROOM_KINDS) as (keyof typeof ROOM_KINDS)[]).map((k) => h('div', { class: 'li venue-li' }, h('span', { class: 'rb-emo' }, k === 'suite' ? '👑' : k === 'deluxe' ? '🛏️' : '🚪'), h('div', { style: 'flex:1' }, h('b', null, `${ROOM_KINDS[k].name}: ${ho.rooms[k] * b.branches}`)))),
        ho.amenities.length ? h('div', { class: 'li venue-li' }, h('span', { class: 'rb-emo' }, '✨'), h('div', { style: 'flex:1' }, h('b', null, 'Amenities'), h('div', { class: 'muted small' }, ho.amenities.map((x) => AMENITY_BY_ID[x]?.name ?? x).join(' · ')))) : null)
      : h('div', { class: 'list' }, al!.routes.length ? al!.routes.map((r) => { const pl = al!.fleet.find((x) => x.id === r.plane); return h('div', { class: 'li venue-li' }, h('span', { class: 'rb-emo' }, '✈️'), h('div', { style: 'flex:1;min-width:0' }, h('b', null, `${al!.hub.city} – ${r.city}${r.country !== al!.hub.country ? `, ${CBI[r.country]?.name ?? r.country}` : ''}`), h('div', { class: 'muted small' }, `${r.km.toLocaleString('en-GB')} km · ${r.flights}× daily · ${pl ? AIRCRAFT_BY_ID[pl.type]?.name : '—'} · ${Math.round(r.pax / 1000)}k passengers`), meter('Seats filled', r.load, I.people, r.load < 55 ? 'var(--tomato-d)' : 'var(--mint-d)'))); }) : [h('p', { class: 'muted small' }, `No routes yet: ${al!.fleet.length} aircraft are waiting on the apron at ${al!.hub.city}. Open a route below.`)]);
    return h('div', { class: 'panel venue-panel', style: 'margin-top:14px' },
      h('div', { class: 'panel-head' }, h('span', { class: 'rb-emo' }, ho ? '🛎️' : '✈️'), h('h3', null, ho ? 'The hotel' : 'The airline')),
      h('div', { class: 'row wrap' }, facts.map((f) => h('span', { class: 'chip' }, f))), list2,
      groups.map((g) => h('details', { class: 'int-group', open: g.startsWith('Run') || g === 'Open a route' }, h('summary', null, h('h4', { style: 'display:inline' }, g)),
        g === 'Open a route' && acts.filter((x) => x.group === g).every((x) => x.locked) ? h('p', { class: 'muted small' }, 'Every aircraft is already flying a route. Lease another under Fleet to open more.') : null,
        h('div', { class: 'actions' }, acts.filter((x) => x.group === g).map((x) => btn(x.label + (x.detail ? ` · ${x.detail}` : ''), () => run(x.id), { disabled: x.locked ?? false, cls: `small ${x.id === 'v_day' ? 'primary' : ''}`, title: x.locked ?? x.hint }))))));
  }
  const head = z
    ? h('div', { class: 'row wrap' }, h('span', { class: 'chip' }, `👥 ${z.visitors.toLocaleString('en-GB')} visitors last year`), h('span', { class: 'chip' }, `🔒 security ${z.security}/100`), h('span', { class: `chip ${z.vets ? 'good' : ''}` }, z.vets ? '🩺 full-time vets' : '🩺 vets on call'), h('span', { class: 'chip good' }, `🍼 ${z.births} born`), z.escapes ? h('span', { class: 'chip bad' }, `⚠️ ${z.escapes} escapes`) : null, z.conservation ? h('span', { class: 'chip good' }, `🌍 conservation ${z.conservation}`) : null)
    : h('div', { class: 'row wrap' }, h('span', { class: 'chip' }, `👥 ${m!.visitors.toLocaleString('en-GB')} visitors last year`), h('span', { class: 'chip' }, `🔒 security ${m!.security}/100`), h('span', { class: 'chip' }, `🧪 conservation ${m!.conservation}/100`), m!.show ? h('span', { class: 'chip good' }, `🎟️ ${EXHIBITION_BY_ID[m!.show.id]?.name ?? ''} (${m!.show.y})`) : null, m!.thefts ? h('span', { class: 'chip bad' }, `🕵️ ${m!.thefts} thefts`) : null);
  const list = z
    ? h('div', { class: 'list' }, z.animals.map((g) => { const sp = SPECIES_BY_ID[g.sp]!; return h('div', { class: 'li venue-li' }, h('span', { class: 'rb-emo' }, sp.emoji), h('div', { style: 'flex:1;min-width:0' }, h('b', null, `${sp.name} · ${g.n}`), h('div', { class: 'muted small' }, `${sp.status} · enclosure ${g.enclosure}/100${g.breeding ? ' · breeding programme' : ''}${g.born ? ` · ${g.born} born here` : ''}`), meter('Welfare', g.welfare, I.heart, g.welfare < 40 ? 'var(--tomato-d)' : 'var(--mint-d)'))); }))
    : h('div', { class: 'list' }, m!.pieces.filter((x) => !x.exposed).map((x) => h('div', { class: 'li venue-li' }, h('span', { class: 'rb-emo' }, x.itemId ? '🗝️' : '🏺'), h('div', { style: 'flex:1;min-width:0' }, h('b', null, x.name), h('div', { class: 'muted small' }, `${money(s, x.value)} · on display since ${x.since}${x.itemId ? ' · lent by you' : ''}`)))));
  return h('div', { class: 'panel venue-panel', style: 'margin-top:14px' },
    h('div', { class: 'panel-head' }, h('span', { class: 'rb-emo' }, z ? '🦒' : '🏛️'), h('h3', null, z ? 'The animals' : 'The collection')),
    head, list,
    groups.map((g) => h('details', { class: 'int-group', open: g.startsWith('Run') || g === 'Your animals' || g === 'On display' }, h('summary', null, h('h4', { style: 'display:inline' }, g)),
      h('div', { class: 'actions' }, acts.filter((a) => a.group === g).map((a) => btn(a.label + (a.detail ? ` · ${a.detail}` : ''), () => run(a.id), { disabled: a.locked ?? false, cls: `small ${a.id === 'v_day' ? 'primary' : ''}`, title: a.locked ?? a.hint }))))));
}
