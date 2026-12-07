// The floor-plan editor: your home (or an empty plot) drawn floor by floor on a
// one-metre grid. Pick a room type, tap two corners to draw it, then hire the
// builders. Tap a finished room to convert it or knock it down.
// Rules and prices: src/engine/build.ts.
import { h, btn } from '../dom.js';
import { app, S, P, act } from '../app.js';
import { money } from '../../engine/core.js';
import { ROOM_KINDS, roomKind } from '../../content/rooms.js';
import { buildTargets, buildLock, checkDraft, planRoom, unplan, commitWorks, convertRoom, demolishRoom, plotsForSale, buyPlot, plannedCost, builtArea, floorsInUse, permitFee, type BuildTarget, type Draft } from '../../engine/build.js';
import type { PlanRoom } from '../../engine/itypes.js';

const FLOOR = (f: number) => (f === -1 ? 'Basement' : f === 0 ? 'Ground floor' : f === 1 ? 'First floor' : f === 2 ? 'Second floor' : f === 3 ? 'Third floor' : `Floor ${f + 1}`);
const q = (k: string) => app.query[k] ?? '';
const setQ = (o: Record<string, string>) => { Object.assign(app.query, o); app.render(); };

function plotsPanel(): HTMLElement {
  const s = S(); const p = P();
  return h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, h('h3', null, '🏗️ Buy land and build your own house')),
    h('p', { class: 'muted small' }, `Empty plots in ${p.city}. Design the house room by room; the council has to approve it, and you can move in once it has a kitchen, a bathroom and a bedroom.`),
    h('div', { class: 'actions' }, plotsForSale(s, p).map((o) => btn(`${o.name} · ${o.m2} m² · ${money(s, o.cost)}`, () => act(() => buyPlot(S(), P(), o.id), { title: 'A plot of land' }), { cls: 'small', disabled: o.lock ?? false }))));
}

export function buildScreen(): HTMLElement {
  const s = S(); const p = P();
  const lock = buildLock(s, p);
  const targets = buildTargets(s, p);
  if (lock || !targets.length) return h('div', { class: 'screen stack' }, h('div', { class: 'ju-banner' }, h('b', null, '📐 Floor plans & building work'), h('span', null, lock ?? 'Nothing to build on.')), s.era === 'modern' && !lock?.includes('adult') ? plotsPanel() : null);
  const t = targets.find((x) => x.asset.id === q('b_a')) ?? targets[0]!;
  const { plan } = t;
  const top = floorsInUse(plan);
  const canUp = !plan.flat && top < plan.max;
  const floors: number[] = [];
  if (!plan.flat && (plan.fw > 0 || plan.rooms.some((r) => r.f === 0))) floors.push(-1);
  for (let f = 0; f < Math.max(1, top); f++) floors.push(f);
  if (canUp && top >= 1) floors.push(top);
  const f = floors.includes(Number(q('b_f') || 0)) ? Number(q('b_f') || 0) : 0;
  const kind = q('b_k');
  const anchor = q('b_c') ? q('b_c').split(',').map(Number) as [number, number] : undefined;
  const end = q('b_e') ? q('b_e').split(',').map(Number) as [number, number] : undefined;
  const draft: Draft | undefined = anchor && end && kind ? { kind, f, x: Math.min(anchor[0], end[0]), y: Math.min(anchor[1], end[1]), w: Math.abs(anchor[0] - end[0]) + 1, h: Math.abs(anchor[1] - end[1]) + 1 } : undefined;
  const check = draft ? checkDraft(s, p, t, draft) : undefined;
  const sel = plan.rooms.find((r) => r.id === q('b_s'));
  const cost = plannedCost(s, p, t);
  const here = plan.rooms.filter((r) => r.f === f);
  const below = f >= 1 ? plan.rooms.filter((r) => r.f === f - 1) : f === -1 ? plan.rooms.filter((r) => r.f === 0) : [];
  const support = (x: number, y: number) => (f === 0 ? true : below.some((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h));
  const inFoot = (x: number, y: number) => x >= plan.fx && x < plan.fx + plan.fw && y >= plan.fy && y < plan.fy + plan.fh;
  const tap = (x: number, y: number) => {
    if (!kind) { setQ({ b_s: '' }); return; }
    if (!anchor || end) setQ({ b_c: `${x},${y}`, b_e: '', b_s: '' });
    else setQ({ b_e: `${x},${y}` });
  };
  const cells: HTMLElement[] = [];
  for (let y = 0; y < plan.h; y++) for (let x = 0; x < plan.w; x++) {
    const cls = ['fp-cell', plan.flat || inFoot(x, y) ? 'house' : 'garden', support(x, y) ? '' : 'void', anchor && !end && anchor[0] === x && anchor[1] === y ? 'anchor' : ''].filter(Boolean).join(' ');
    cells.push(h('button', { type: 'button', class: cls, 'aria-label': `${x + 1}, ${y + 1}`, onclick: () => tap(x, y) }));
  }
  const box = (r: { x: number; y: number; w: number; h: number }) => `left:calc(var(--cell) * ${r.x});top:calc(var(--cell) * ${r.y});width:calc(var(--cell) * ${r.w});height:calc(var(--cell) * ${r.h})`;
  const roomEl = (r: PlanRoom) => {
    const k = roomKind(r.kind);
    return h('button', { type: 'button', class: `fp-room ${r.state} ${sel?.id === r.id ? 'sel' : ''}`, style: `${box(r)};--rc:${k.color}`, title: `${r.name} · ${r.w * r.h} m²`, onclick: (e: Event) => { e.stopPropagation(); setQ({ b_s: r.id, b_c: '', b_e: '' }); } },
      h('span', { class: 'fp-emo' }, k.emoji), r.w * r.h >= 6 ? h('span', { class: 'fp-name' }, r.name) : null, r.w * r.h >= 9 ? h('span', { class: 'fp-m2' }, `${r.w * r.h} m²${r.state === 'planned' ? ' · planned' : r.state === 'building' ? ' · being built' : ''}`) : null);
  };
  const W = plan.w;
  return h('div', { class: 'screen stack build' },
    targets.length > 1 ? h('div', { class: 'seg pa-seg' }, targets.map((x) => h('button', { type: 'button', class: x.asset.id === t.asset.id ? 'on' : '', onclick: () => setQ({ b_a: x.asset.id, b_f: '0', b_c: '', b_e: '', b_s: '' }) }, x.asset.name))) : null,
    h('div', { class: 'panel' },
      h('div', { class: 'panel-head' }, h('h3', null, `📐 ${t.asset.name}`), h('span', { class: 'chip' }, money(s, t.asset.value))),
      h('div', { class: 'chips' },
        h('span', { class: 'chip' }, `${builtArea(plan)} m² built`),
        h('span', { class: 'chip' }, `plot ${plan.w} × ${plan.h} m`),
        h('span', { class: 'chip' }, plan.flat ? 'flat — inside only' : `${Math.max(top, 0)} floor${top === 1 ? '' : 's'} · up to ${plan.max}`),
        plan.listed ? h('span', { class: 'chip' }, '🏛️ listed building') : null,
        t.living ? h('span', { class: 'chip on' }, 'you live here') : null,
        plan.permits?.length ? h('span', { class: 'chip' }, `last application ${plan.permits.at(-1)!.y}: ${plan.permits.at(-1)!.ok ? 'approved' : 'refused'}`) : null),
      h('div', { class: 'seg pa-seg fp-floors' }, floors.map((x) => h('button', { type: 'button', class: x === f ? 'on' : '', onclick: () => setQ({ b_f: String(x), b_c: '', b_e: '', b_s: '' }) }, x === top && canUp && top >= 1 ? `+ ${FLOOR(x)}` : FLOOR(x)))),
      h('div', { class: 'fp-palette' }, ROOM_KINDS.filter((k) => !k.legacy).map((k) => h('button', { type: 'button', class: `chip ${kind === k.id ? 'on' : ''}`, onclick: () => setQ({ b_k: kind === k.id ? '' : k.id, b_c: '', b_e: '', b_s: '' }) }, `${k.emoji} ${k.name}`))),
      h('p', { class: 'muted small' }, kind ? (anchor && !end ? 'Now tap the opposite corner.' : `Tap one corner of the new ${roomKind(kind).name.toLowerCase()}, then the opposite corner.`) : 'Choose a room type to draw, or tap a room to change it.' + (plan.flat ? '' : ' Green is garden: building there is an extension.')),
      h('div', { class: 'fp-scroll' },
        h('div', { class: 'fp-grid', style: `--w:${W};grid-template-columns:repeat(${W}, var(--cell))` },
          cells,
          below.map((r) => h('div', { class: 'fp-ghost', style: box(r) })),
          here.map(roomEl),
          draft ? h('div', { class: `fp-draft ${check?.lock ? 'bad' : 'ok'}`, style: box(draft) }) : null))),
    draft && check ? h('div', { class: `panel fp-check ${check.lock ? 'bad' : ''}` },
      h('b', null, `${roomKind(draft.kind).emoji} ${roomKind(draft.kind).name} · ${draft.w} × ${draft.h} m = ${check.area} m² · ${FLOOR(f).toLowerCase()}`),
      check.lock ? h('p', { class: 'sc-lock' }, check.lock) : h('p', { class: 'muted small' }, `${money(s, check.cost)}${check.struct ? ` · ${check.struct === 'extension' ? 'an extension' : check.struct === 'storey' ? 'a new storey' : check.struct === 'basement' ? 'digging a basement' : 'a new house'}` : ''}${check.permit ? ` · needs planning permission (application ${money(s, permitFee(s, p))})` : ''}`),
      h('div', { class: 'row' }, check.lock ? null : btn('Add to the plan', () => { act(() => planRoom(S(), P(), t.asset.id, draft), { quiet: true }); setQ({ b_c: '', b_e: '' }); }, { cls: 'small primary' }), btn('Cancel', () => setQ({ b_c: '', b_e: '' }), { cls: 'small' }))) : null,
    sel ? roomPanel(t, sel) : null,
    worksPanel(t, cost),
    plotsPanel());
}

function roomPanel(t: BuildTarget, r: PlanRoom): HTMLElement {
  const s = S();
  const k = roomKind(r.kind);
  const room = r.room ? s.world.rooms[r.room] : undefined;
  return h('div', { class: 'panel' },
    h('div', { class: 'panel-head' }, h('h3', null, `${k.emoji} ${r.name}`), h('span', { class: 'chip' }, `${r.w} × ${r.h} m · ${r.w * r.h} m² · ${FLOOR(r.f).toLowerCase()}`)),
    k.perk && r.state === 'built' ? h('p', { class: 'muted small' }, `Living with it: ${k.perk.text}.`) : null,
    room ? h('p', { class: 'muted small' }, `Storage: ${room.containers.map((c) => c.name.toLowerCase()).join(', ') || 'none'}.`) : null,
    r.state === 'planned' ? btn('Take it off the plan', () => { act(() => unplan(S(), P(), t.asset.id, r.id), { quiet: true }); setQ({ b_s: '' }); }, { cls: 'small' })
      : r.state === 'building' ? h('p', { class: 'muted small' }, 'The builders are on it. Finished by the end of the year.')
        : h('div', { class: 'stack' },
          h('div', { class: 'fp-palette' }, ROOM_KINDS.filter((x) => !x.legacy && x.id !== r.kind).map((x) => btn(`${x.emoji} ${x.name}`, () => act(() => convertRoom(S(), P(), t.asset.id, r.id, x.id), { title: 'Refit' }), { cls: 'small', title: `Convert into a ${x.name.toLowerCase()}` }))),
          btn('🔨 Knock it down', () => { act(() => demolishRoom(S(), P(), t.asset.id, r.id), { title: 'Demolition' }); setQ({ b_s: '' }); }, { cls: 'small' })));
}

function worksPanel(t: BuildTarget, cost: ReturnType<typeof plannedCost>): HTMLElement {
  const s = S(); const p = P();
  const planned = t.plan.rooms.filter((r) => r.state === 'planned');
  const building = t.plan.rooms.filter((r) => r.state === 'building');
  return h('div', { class: 'panel' },
    h('div', { class: 'panel-head' }, h('h3', null, '🧱 Building work')),
    building.length ? h('p', { class: 'muted small' }, `Being built now, finished by the end of the year: ${building.map((r) => r.name.toLowerCase()).join(', ')}.`) : null,
    planned.length ? h('div', { class: 'list' }, planned.map((r) => h('div', { class: 'li' }, h('span', { style: 'flex:1' }, `${roomKind(r.kind).emoji} ${r.name} · ${r.w * r.h} m² · ${FLOOR(r.f).toLowerCase()}${r.permit ? ' · needs permission' : ''}`), h('b', null, money(s, r.cost ?? 0)), btn('Remove', () => act(() => unplan(S(), P(), t.asset.id, r.id), { quiet: true }), { cls: 'small' }))))
      : h('p', { class: 'muted small' }, 'Nothing planned yet. Choose a room type above and draw it on the plan.'),
    planned.length ? h('div', { class: 'row wrap' },
      cost.needsPermit ? h('span', { class: 'chip' }, `planning application ${money(s, cost.permit)}`) : null,
      btn(`Hire the builders — ${money(s, cost.total)}`, () => act(() => commitWorks(S(), P(), t.asset.id), { title: 'Building work' }), { cls: 'primary', disabled: p.cash < cost.total ? `You need ${money(s, cost.total)}.` : false })) : null);
}
