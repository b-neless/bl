// The auction rooms: this year's lots and storage units, appraisals and selling.
// All rules live in src/engine/auctions.ts.
import { h, btn } from '../dom.js';
import { app, S, P, act, modal } from '../app.js';
import { money } from '../../engine/core.js';
import { itemName, resaleValue, def as defOf } from '../../engine/items.js';
import { locLabel } from '../../engine/places.js';
import { auctionLock, cityAuctions, houseName, currentPrice, placeBid, bidLock, appraise, appraiseLock, appraisalFee, consign, consignLock, sellables, lotItems, PREMIUM, COMMISSION } from '../../engine/auctions.js';
import type { Auction } from '../../engine/itypes.js';

function tabs(screen: string, items: [string, string][], def: string): [HTMLElement, string] {
  const cur = app.tab[screen] ?? def;
  return [h('div', { class: 'tabs', role: 'tablist' }, items.map(([id, label]) => h('button', { class: `tab ${cur === id ? 'active' : ''}`, role: 'tab', 'aria-selected': String(cur === id), onclick: () => { app.tab[screen] = id; app.render(); } }, label))), cur];
}

function bidDialog(a: Auction): void {
  const s = S();
  const [lo, hi] = a.estimate;
  const now = currentPrice(a);
  const opts = [Math.max(a.start, Math.round(lo * 0.8)), lo, Math.round((lo + hi) / 2), hi, Math.round(hi * 1.5)].filter((v, i, arr) => arr.indexOf(v) === i && v >= a.start);
  const input = h('input', { type: 'number', min: String(a.start), step: '1', value: String(Math.round((lo + hi) / 2 / 100)), 'aria-label': 'Your maximum bid' }) as HTMLInputElement;
  const go = (max: number) => {
    let r: ReturnType<typeof placeBid> | undefined;
    act(() => { r = placeBid(S(), P(), a.id, max); return ''; }, { quiet: true });
    if (!r) return;
    modal({ title: r.won ? 'Sold — to you!' : r.log.length ? 'Outbid' : 'Not possible', tone: r.won ? 'good' : 'bad', emoji: r.won ? '🔨' : '😤',
      body: h('div', null, r.log.length ? h('ul', { class: 'au-log' }, r.log.map((l) => h('li', null, l))) : null, h('p', { class: 'event-text' }, r.text)),
      actions: [{ label: 'OK', cls: 'primary', onClick: () => app.render() }] });
  };
  modal({
    title: `Bid on ${a.title}`, emoji: a.kind === 'unit' ? '📦' : '🏺',
    body: h('div', { class: 'au-bid' },
      h('p', null, `Estimate ${money(s, lo)}–${money(s, hi)}. Bidding is at about ${money(s, now)} with ${a.bidders.length} bidders in the room.`),
      h('p', { class: 'muted small' }, `Set the most you’ll pay. You win at one step above the best rival — or not at all. A ${Math.round(PREMIUM * 100)}% buyer’s premium is added.`),
      h('div', { class: 'au-custom' }, h('span', null, 'My maximum (whole units):'), input)),
    actions: [
      ...opts.map((v) => ({ label: `Up to ${money(s, v)}`, cls: 'small', onClick: () => go(v) })),
      { label: 'Bid my maximum', cls: 'primary', onClick: () => go(Math.round(Number(input.value) * 100)) },
      { label: 'Not this one', cls: 'ghost' },
    ],
  });
}

function lotCard(a: Auction): HTMLElement {
  const s = S(); const p = P();
  const items = lotItems(s, a);
  const it = items[0];
  const appraised = a.kind === 'lot' && it?.appraised !== undefined;
  const lock = bidLock(s, p, a, a.start);
  return h('div', { class: `au-card ${a.state !== 'open' ? 'closed' : ''}` },
    h('div', { class: 'au-top' }, h('span', { class: 'au-emo' }, a.kind === 'unit' ? '📦' : '🏺'), h('span', { class: 'au-tt' }, h('b', null, a.title), h('small', null, a.kind === 'unit' ? (a.state === 'open' ? 'Sold unseen — what’s inside is a gamble' : 'Storage unit') : it ? `${defOf(it).cat} · made ${it.made} · condition ${it.cond}%` : 'Lot closed'))),
    a.kind === 'unit' && a.hint?.length ? h('p', { class: 'au-hint' }, `Through the door you can see: ${a.hint.join(', ')}…`) : null,
    h('div', { class: 'au-nums' },
      h('span', null, h('small', null, 'Estimate'), h('b', null, `${money(s, a.estimate[0])}–${money(s, a.estimate[1])}`)),
      a.state === 'open' ? h('span', null, h('small', null, 'Bidders'), h('b', null, String(a.bidders.length))) : h('span', null, h('small', null, a.state === 'sold' ? 'Sold for' : 'Unsold'), h('b', null, a.price ? money(s, a.price) : '—')),
      appraised ? h('span', { class: it!.fake ? 'bad' : 'good' }, h('small', null, 'Appraised'), h('b', null, it!.fake ? `Fake · ${money(s, it!.appraised!)}` : money(s, it!.appraised!))) : null),
    a.state === 'open' ? h('div', { class: 'au-acts' },
      a.kind === 'lot' && it && !appraised ? btn(`Appraise first (${money(s, appraisalFee(s, p, it))})`, () => act(() => appraise(S(), P(), it.id), { title: 'Appraisal' }), { cls: 'small', disabled: appraiseLock(s, p, it) ?? false }) : null,
      btn('🔨 Bid…', () => bidDialog(a), { cls: 'small primary', disabled: lock ?? false })) : h('p', { class: 'muted small' }, a.buyer === p.id ? 'You bought this.' : `Went to ${a.buyer ?? 'nobody'}.`));
}

export function auctionsScreen(): HTMLElement {
  const s = S(); const p = P();
  const lock = auctionLock(s, p);
  if (lock) return h('div', { class: 'screen' }, h('div', { class: 'pa-locked' }, h('div', { class: 'pa-big' }, '🔨'), h('p', null, lock)));
  const sale = cityAuctions(s, p);
  const [bar, cur] = tabs('auctions', [['sale', 'This year’s sale'], ['mine', 'Appraise & sell']], 'sale');
  if (cur === 'mine') {
    const mine = sellables(s, p);
    return h('div', { class: 'screen auctions' }, bar,
      h('p', { class: 'muted' }, `Appraisers value collectibles, art, jewellery and coins — and spot fakes. Anything you sell at auction pays ${Math.round(COMMISSION * 100)}% commission. Bidders pay more for appraised pieces.`),
      mine.length ? h('div', { class: 'au-list' }, mine.map((it) => {
        const al = appraiseLock(s, p, it);
        return h('div', { class: 'au-row' }, h('span', { class: 'au-tt' }, h('b', null, itemName(it)), h('small', null, `${locLabel(s, it.loc, p)} · ${it.appraised !== undefined ? `appraised ${money(s, it.appraised)}${it.fake ? ' (fake)' : ''}` : `roughly ${money(s, resaleValue(s, it, p.country))}?`}`)),
          al && /only value|Already/.test(al) ? null : btn(`Appraise (${money(s, appraisalFee(s, p, it))})`, () => act(() => appraise(S(), P(), it.id), { title: 'Appraisal' }), { cls: 'small', disabled: al ?? false }),
          btn('Sell at auction', () => act(() => consign(S(), P(), it.id), { title: 'At auction' }), { cls: 'small primary', disabled: consignLock(s, p, it) ?? false }));
      })) : h('p', { class: 'muted' }, 'You don’t own anything worth selling.'));
  }
  return h('div', { class: 'screen auctions' }, bar,
    h('p', { class: 'muted' }, `${houseName(p)} — the ${s.year} sale. Lots carry hidden true values (and the odd fake). Storage units are sold unseen. Lots you don’t win go to rivals when the year turns.`),
    h('div', { class: 'au-grid' }, sale.map((a) => lotCard(a))));
}
