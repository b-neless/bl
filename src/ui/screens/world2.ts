import { itemEmoji, shopEmoji } from '../emoji.js';
// Conversations, possessions & rooms, and the shops in town.
import type { Item } from '../../engine/itypes.js';
import { fullName, money, person, ageOf } from '../../engine/core.js';
import { openTalk, talkOptions, talkTurn, repay, type TalkSession } from '../../engine/talk.js';
import { carried, def, itemName, useItem, useLock, equip, unequip, giveItem, store, resaleValue, carryCap, load, SLOT_NAME, outfitStyle, outfitWarmth, equipped, isSpoiled } from '../../engine/items.js';
import { homePlace, roomContents, searchRoom, hiddenLeft, locLabel, roomRef } from '../../engine/places.js';
import { townShops, shopStock, askPrice, buy, buyLock, sellOffer, sellToShop, SHOP_TYPE } from '../../engine/shops.js';
import { h, btn, svg, ti } from '../dom.js';
import { I } from '../icons.js';
import { app, S, P, act, modal, toast, sfx, go } from '../app.js';
import { avatarSvg, exprFor } from '../avatar.js';

// ------------------------------------------------------------ conversations
export function talkDialog(otherId: string): void {
  const s = S(); const p = P();
  const o = person(s, otherId);
  if (!o || !o.alive) { toast('They are not here to talk to.', 'bad'); return; }
  let sess: TalkSession;
  try { sess = openTalk(s, p, otherId); } catch (e) { toast((e as Error).message, 'bad'); return; }
  const log = h('div', { class: 'chat-log', role: 'log', 'aria-live': 'polite' });
  const opts = h('div', { class: 'chat-opts' });
  const face = h('span', { class: 'pf' });
  const draw = () => {
    log.replaceChildren(...sess.lines.map((l) => h('div', { class: `bubble ${l.who} ${l.tone ?? ''}` }, l.who === 'note' ? h('i', null, l.text) : l.text)));
    log.scrollTop = log.scrollHeight;
    face.innerHTML = avatarSvg(o, ageOf(s, o), { size: 64, expr: exprFor(Math.round(50 + sess.mood * 15), false) });
    const list = talkOptions(s, p, sess);
    const groups = [...new Set(list.map((x) => x.group))];
    opts.replaceChildren(...(sess.ended ? [btn('Close', () => close(), { cls: 'primary small' })] : groups.map((g) => h('div', { class: 'chat-group' }, h('small', { class: 'muted' }, g),
      h('div', { class: 'row wrap' }, list.filter((x) => x.group === g).map((x) => btn(x.label, () => { talkTurn(s, p, sess, x.id); sfx('click'); app.dirty = true; draw(); if (sess.ended) app.render(); }, { cls: 'small', disabled: x.locked ?? false })))))));
  };
  const rel = p.rels[o.id];
  const owed = s.world.pledges.find((x) => x.from === p.id && x.to === o.id && x.kind === 'money' && x.state === 'open');
  const body = h('div', { class: 'stack chat' },
    h('div', { class: 'row' }, face, h('div', null, h('b', null, fullName(o)), h('div', { class: 'muted small' }, [rel ? rel.kind : 'acquaintance', String(ageOf(s, o)), o.trade ?? (o.job ? 'working' : ''), sess.setting].filter(Boolean).join(' · ')))),
    log, opts,
    owed ? btn(`Repay ${money(s, owed.amount ?? 0)} you owe`, () => act(() => repay(s, p, o.id)), { cls: 'small' }) : null);
  const close = modal({ title: `Talking with ${o.first}`, icon: I.chat, iconColour: 'var(--rose-d)', wide: true, body, actions: [], onClose: () => { if (!sess.ended) { talkTurn(s, p, sess, 'end'); app.render(); } } });
  draw();
}

// ------------------------------------------------------------ possessions & rooms
function itemRow(it: Item, actions: HTMLElement[]): HTMLElement {
  const s = S(); const p = P();
  const d = def(it);
  const v = resaleValue(s, it, p.country);
  return h('div', { class: 'li item-row' }, ti(d.slot ? I.user : d.cat === 'food' || d.cat === 'drink' ? I.chef : d.cat === 'tool' ? I.hammer : d.cat === 'collectible' || d.cat === 'art' ? I.gem : d.cat === 'book' ? I.book : I.bag, it.eq ? 'var(--mint-d)' : 'var(--slate-d)', '', itemEmoji(d.name, d.cat)),
    h('button', { class: 'linkish', style: 'flex:1;min-width:0;text-align:left', onclick: () => inspect(it) }, h('b', null, `${it.qty > 1 ? it.qty + ' × ' : ''}${itemName(it)}`),
      h('div', { class: 'muted small' }, [it.eq ? `Wearing (${SLOT_NAME[it.eq]})` : '', `quality ${it.q}`, `condition ${it.cond}`, v ? `worth ~${money(s, v)}` : '', isSpoiled(s, it) ? 'SPOILED' : ''].filter(Boolean).join(' · '))),
    ...actions);
}

function inspect(it: Item): void {
  const s = S(); const p = P();
  const d = def(it);
  modal({ title: itemName(it), icon: I.eye, body: h('div', { class: 'stack' },
    d.desc ? h('p', null, d.desc) : null,
    h('p', { class: 'muted small' }, `${d.cat} · ${d.kg} kg each${d.mat ? ` · ${d.mat}` : ''}${d.warmth ? ` · warmth ${d.warmth}` : ''}${d.style !== undefined ? ` · smartness ${d.style}` : ''} · made ${it.made} · now ${locLabel(s, it.loc, p)}`),
    it.appraised ? h('p', null, `Appraised at ${money(s, it.appraised)}.`) : (d.cat === 'collectible' || d.cat === 'art') ? h('p', { class: 'muted small' }, 'Its true value is uncertain until an expert appraises it.') : null,
    h('h4', null, 'History of this object'), it.hist.length ? h('ol', { class: 'small' }, it.hist.map((x) => h('li', null, `${x.y}: ${x.t}`))) : h('p', { class: 'muted small' }, 'No recorded history.')) });
}

function giveDialog(it: Item): void {
  const s = S(); const p = P();
  const ppl = Object.keys(p.rels).map((id) => person(s, id)).filter((x) => x?.alive).slice(0, 30);
  let close = () => {};
  close = modal({ title: `Give ${itemName(it)}`, icon: I.gift, body: h('div', { class: 'list' }, ppl.map((o) => h('div', { class: 'li' }, h('span', { style: 'flex:1' }, `${fullName(o!)} (${p.rels[o!.id]!.kind})`), btn('Give', () => { close(); act(() => giveItem(s, p, it.id, o!.id), { title: 'A gift' }); }, { cls: 'small' })))), actions: [{ label: 'Cancel' }] });
}

export function bagScreen(): HTMLElement {
  const s = S(); const p = P();
  const home = s.era === 'medieval' ? s.world.places[s.world.homeOf[p.id] ?? ''] : homePlace(s, p);
  const mine = carried(s, p);
  const eq = equipped(s, p);
  const homeLoc = home ? 'r:' + home.rooms[0] : undefined;
  const carryActs = (it: Item): HTMLElement[] => {
    const d = def(it);
    const out: HTMLElement[] = [];
    if (d.use) out.push(btn(d.use.verb, () => act(() => useItem(s, p, it.id), { title: d.name }), { cls: 'small', disabled: useLock(s, p, it) ?? false }));
    if (d.slot) out.push(it.eq ? btn('Take off', () => act(() => unequip(s, p, it.id), { quiet: true }), { cls: 'small' }) : btn('Wear', () => act(() => equip(s, p, it.id), { quiet: true }), { cls: 'small' }));
    if (homeLoc) out.push(btn('Leave at home', () => act(() => store(s, p, it.id, homeLoc), { quiet: true }), { cls: 'small' }));
    out.push(btn('Give', () => giveDialog(it), { cls: 'small' }));
    return out;
  };
  const roomPanel = (rid: string) => {
    const r = s.world.rooms[rid]!;
    const c = roomContents(s, rid);
    const left = hiddenLeft(s, rid);
    const take = (it: Item) => it.owner === p.id ? btn('Carry', () => act(() => store(s, p, it.id, 'p:' + p.id), { quiet: true }), { cls: 'small' }) : h('small', { class: 'muted' }, `belongs to ${person(s, it.owner)?.first ?? 'the household'}`);
    const useHere = (it: Item) => def(it).use && it.owner === p.id ? btn(def(it).use!.verb, () => act(() => useItem(s, p, it.id), { title: def(it).name }), { cls: 'small', disabled: useLock(s, p, it) ?? false }) : null;
    return h('details', { class: 'panel collapsible', open: r.kind === 'bedroom' || r.kind === 'hall' || r.kind === 'living' },
      h('summary', { class: 'panel-head', style: 'cursor:pointer;list-style:none' }, ti(I.home, 'var(--teal-d)'), h('h3', null, r.name), h('span', { class: 'chip' }, String(c.floor.length + c.containers.reduce((t, x) => t + x.items.length, 0))), svg(I.down)),
      c.floor.map((it) => itemRow(it, [useHere(it), take(it)].filter((x): x is HTMLElement => !!x))),
      c.containers.map((ct) => h('div', { class: 'container' }, h('div', { class: 'muted small' }, ct.c.name), ct.items.length ? ct.items.map((it) => itemRow(it, [useHere(it), take(it)].filter((x): x is HTMLElement => !!x))) : h('div', { class: 'muted small' }, '(empty)'))),
      h('div', { class: 'row' }, btn('Search the room', () => act(() => searchRoom(s, p, rid).text, { title: `Searching ${roomRef(r.name)}` }), { cls: 'small', icon: svg(I.search) }), h('small', { class: 'muted' }, r.searched ? `searched ${r.searched}× · ${r.found} found${left === 0 ? ' · nothing more here' : ''}` : 'not searched yet')));
  };
  return h('div', { class: 'screen stack' },
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.bag, 'var(--slate-d)'), h('h3', null, 'Carrying'), h('span', { class: 'chip' }, `${load(s, p)} / ${carryCap(s, p)} kg`)),
      h('div', { class: 'row wrap' }, h('span', { class: 'chip' }, `Outfit smartness ${outfitStyle(s, p)}/10`), h('span', { class: 'chip' }, `Warmth ${outfitWarmth(s, p)}`), ...Object.entries(eq).map(([sl, it]) => h('span', { class: 'chip good' }, `${SLOT_NAME[sl as keyof typeof SLOT_NAME]}: ${def(it!).name}`))),
      mine.length ? h('div', { class: 'list' }, mine.map((it) => itemRow(it, carryActs(it)))) : h('p', { class: 'muted' }, 'Your pockets are empty.')),
    home ? h('div', { class: 'stack' }, h('div', { class: 'row' }, h('h3', { class: 'section-title', style: 'flex:1' }, `${home.name}${s.era === 'modern' ? ` · ${p.city}` : ''}`), s.era === 'modern' && p.home.kind === 'owned' ? btn('📐 Floor plan & building work', () => go('build'), { cls: 'small' }) : null), home.rooms.map(roomPanel))
      : h('p', { class: 'muted' }, 'You have no home right now.'));
}

// ------------------------------------------------------------ shops
export function townScreen(): HTMLElement {
  const s = S(); const p = P();
  if (s.era !== 'modern') return h('div', { class: 'screen' }, h('p', null, 'There are no modern shops in this period. Visit the market in the Village screen.'));
  const shops = townShops(s, p);
  const pick = app.tab.town && shops.find((x) => x.id === app.tab.town) ? shops.find((x) => x.id === app.tab.town)! : shops[0]!;
  const stock = shopStock(s, pick);
  const owner = person(s, pick.ownerId);
  const mineToSell = Object.values(s.world.items).filter((it) => it.owner === p.id && sellOffer(s, pick, it) > 0);
  return h('div', { class: 'screen stack' },
    h('div', { class: 'tile-grid' }, shops.map((sh) => h('button', { class: `tile-btn ${sh.id === pick.id ? 'active' : ''}`, style: '--c:var(--amber-d)', onclick: () => { app.tab.town = sh.id; app.render(); } }, ti(I.store, 'var(--amber-d)', '', shopEmoji(sh.type)), h('span', null, sh.name), h('small', { class: 'muted' }, SHOP_TYPE[sh.type]?.name ?? '')))),
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.store, 'var(--amber-d)', '', shopEmoji(pick.type)), h('div', { style: 'flex:1' }, h('h3', null, pick.name), h('div', { class: 'muted small' }, `${SHOP_TYPE[pick.type]?.name} · ${p.city} · run by ${owner ? fullName(owner) : 'new owners'} since ${pick.opened} · reputation ${pick.rep}`)), h('span', { class: 'chip' }, `${stock.length} lines in stock`)),
      h('p', { class: 'muted small' }, 'Stock is limited and sells out; the shop restocks from its suppliers once a year, paying for it from its own till.'),
      stock.length ? h('div', { class: 'list' }, stock.map((it) => itemRow(it, [btn(`Buy ${money(s, askPrice(s, pick, it))}`, () => { act(() => buy(s, p, pick.id, it.id, 1), { title: pick.name }); sfx('money'); }, { cls: 'small primary', disabled: buyLock(s, p, pick, it, 1) ?? false })]))) : h('p', { class: 'muted' }, 'Sold out — come back next year.')),
    SHOP_TYPE[pick.type]?.buys ? h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.coin, 'var(--sun-d)'), h('h3', null, `Sell to ${pick.name}`)),
      mineToSell.length ? h('div', { class: 'list' }, mineToSell.map((it) => itemRow(it, [btn(`Sell ${money(s, sellOffer(s, pick, it))}`, () => act(() => sellToShop(s, p, pick.id, it.id), { title: 'Sold' }), { cls: 'small' })]))) : h('p', { class: 'muted small' }, 'You have nothing this shop buys.')) : null);
}
