// Infinity Mode (sandbox control centre) and the Time Machine.
import type { GameState } from '../../engine/types.js';
import { player, fullName, ageOf, bioAgeOf, money, person } from '../../engine/core.js';
import { CHEATS, PRESETS, cheatLock, setCheat, runCheat, applyPreset, savePreset, toggleFav, undoCheat, toggleLock, isLocked, editPerson, editRelationship, spawnItem, cheatOn, cheatVal, type CheatDef } from '../../engine/cheats.js';
import { snapshotsFor, restore, checkpoint, deleteSnapshot, summarise, duplicateLife } from '../../engine/chrono.js';
import { availableDefs } from '../../engine/items.js';
import { h, btn, svg, ti } from '../dom.js';
import { I } from '../icons.js';
import { app, S, P, act, modal, toast, sfx, confirmRisky, saveNow, saveMeta } from '../app.js';
import { storage } from '../storage.js';

function swapState(next: GameState, msg: string): void {
  app.s = next;
  app.dirty = true;
  app.lastDiff = {};
  sfx('big');
  toast(msg, 'good');
  app.render();
  void saveNow(true);
}

function cheatCard(c: CheatDef): HTMLElement {
  const s = S();
  const lock = cheatLock(s, c);
  const fav = s.cheats.favs.includes(c.id);
  const on = cheatOn(s, c.id);
  let control: HTMLElement;
  if (c.kind === 'toggle') control = h('label', { class: 'switch' }, (() => { const i = h('input', { type: 'checkbox', role: 'switch', 'aria-label': c.name }) as HTMLInputElement; i.checked = on; i.disabled = !!lock; i.onchange = () => act(() => setCheat(s, c.id, i.checked), { quiet: true }); return i; })(), h('span', { class: 'slider' }));
  else {
    const inp = c.input ? h('input', { type: 'number', value: String(c.kind === 'value' ? cheatVal(s, c.id) ?? c.input.def : c.input.def), min: String(c.input.min), max: String(c.input.max), step: String(c.input.step ?? 1), 'aria-label': c.input.label, style: 'width:9em' }) as HTMLInputElement : null;
    const run = () => {
      const v = inp ? Number(inp.value) : undefined;
      if (c.kind === 'value') act(() => setCheat(s, c.id, v ?? 0), { quiet: false, title: c.name });
      else if (c.id === 'spawnItem') spawnDialog();
      else act(() => runCheat(s, c.id, v), { title: c.name });
    };
    control = h('div', { class: 'row' }, inp, btn(c.kind === 'value' ? (on ? 'Update' : 'Set') : 'Do it', run, { cls: 'small primary', disabled: lock ?? false }), c.kind === 'value' && on ? btn('Off', () => act(() => setCheat(s, c.id, 0), { quiet: true }), { cls: 'small' }) : null);
  }
  return h('div', { class: `li cheat ${on ? 'on' : ''} ${lock ? 'locked' : ''}` },
    h('button', { class: 'icon-btn', 'aria-label': fav ? 'Remove from favourites' : 'Add to favourites', title: 'Favourite', onclick: () => { toggleFav(s, c.id); app.render(); } }, svg(fav ? I.star : I.plus)),
    h('div', { style: 'flex:1;min-width:0' }, h('b', null, c.name), h('div', { class: 'muted small' }, lock ?? c.desc)), control);
}

export function infinityScreen(): HTMLElement {
  const s = S(); const p = P();
  const q = (app.query.infinity ?? '').toLowerCase();
  const cat = app.tab.infinity ?? 'All';
  const cats = ['All', 'Favourites', ...new Set(CHEATS.map((c) => c.cat))];
  const list = CHEATS.filter((c) => (cat === 'All' || (cat === 'Favourites' ? s.cheats.favs.includes(c.id) : c.cat === cat)) && (!q || (c.name + ' ' + c.desc).toLowerCase().includes(q)));
  const search = h('input', { type: 'search', placeholder: 'Search cheats…', value: app.query.infinity ?? '', 'aria-label': 'Search cheats' }) as HTMLInputElement;
  search.oninput = () => { app.query.infinity = search.value; const pos = search.selectionStart; app.render(); const el = document.querySelector<HTMLInputElement>('input[aria-label="Search cheats"]'); if (el) { el.focus(); el.setSelectionRange(pos, pos); } };
  const onCount = Object.keys(s.cheats.on).length;
  const presetName = h('input', { type: 'text', placeholder: 'Name your preset', maxlength: '40' }) as HTMLInputElement;
  return h('div', { class: 'screen stack' },
    h('div', { class: 'panel', style: '--c:var(--violet-d)' }, h('div', { class: 'panel-head' }, ti(I.bolt, 'var(--violet-d)'), h('h3', null, 'Infinity Mode'), h('span', { class: `chip ${onCount ? 'gold' : ''}` }, `${onCount} switch${onCount === 1 ? '' : 'es'} on`)),
      h('p', { class: 'muted small' }, 'An optional sandbox. Everything is free and every switch is independent. While it is in use, new medals go to a separate sandbox record — nothing you have already earned is taken away. Normal play stays as uncertain as ever when the switches are off.'),
      h('div', { class: 'row wrap' }, btn('Undo last change', () => { const back = undoCheat(s); if (typeof back === 'string') toast(back, 'neutral'); else swapState(back, 'Undone.'); }, { cls: 'small', icon: svg(I.undo), disabled: s.cheats.undo.length ? false : 'Nothing to undo' }),
        btn('All switches off', () => act(() => applyPreset(s, 'Normal Life'), { quiet: true }), { cls: 'small' }))),
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.star, 'var(--sun-d)'), h('h3', null, 'Presets')),
      h('div', { class: 'tile-grid' }, [...PRESETS, ...s.cheats.presets.map((x) => ({ ...x, desc: 'Your preset' }))].map((pr) => h('button', { class: 'tile-btn', style: '--c:var(--violet-d)', title: pr.desc, onclick: () => act(() => applyPreset(s, pr.name), { title: pr.name }) }, ti(I.bolt, 'var(--violet-d)'), h('span', null, pr.name), h('small', { class: 'muted' }, pr.desc)))),
      h('div', { class: 'row' }, presetName, btn('Save current switches as a preset', () => act(() => savePreset(s, presetName.value), { quiet: true }), { cls: 'small' }))),
    h('div', { class: 'row wrap' }, search, ...cats.map((c) => btn(c, () => { app.tab.infinity = c; app.render(); }, { cls: `small ${c === cat ? 'primary' : ''}` }))),
    h('div', { class: 'panel' }, h('div', { class: 'list' }, list.length ? list.map(cheatCard) : h('p', { class: 'muted' }, 'No cheats match.'))),
    editorPanel(),
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.lock, 'var(--teal-d)'), h('h3', null, 'Lock stats')), h('p', { class: 'muted small' }, 'A locked stat can still rise, but never falls.'),
      h('div', { class: 'row wrap' }, ['happiness', 'health', 'smarts', 'looks', 'fitness', 'confidence', 'discipline', 'karma', 'fame'].map((k) => btn(`${isLocked(p, k) ? '🔒 ' : ''}${k}`, () => act(() => toggleLock(s, k), { quiet: true }), { cls: `small ${isLocked(p, k) ? 'primary' : ''}` })))),
    relationshipPanel(),
    s.cheats.log.length ? h('details', { class: 'panel collapsible' }, h('summary', { class: 'panel-head', style: 'cursor:pointer;list-style:none' }, ti(I.clock, 'var(--slate-d)'), h('h3', null, 'Infinity Mode log')), h('ol', { class: 'small' }, s.cheats.log.slice(-30).reverse().map((l) => h('li', null, `${l.y}: ${l.t}`)))) : null);
}

function editorPanel(): HTMLElement {
  const s = S(); const p = P();
  const f = (label: string, v: string | number, type = 'text', extra: Record<string, string> = {}) => h('label', { class: 'field' }, h('span', null, label), h('input', { type, value: String(v), 'data-k': label, ...extra }));
  const stats = ['happiness', 'health', 'smarts', 'looks'] as const;
  const exts = ['fitness', 'stress', 'fame', 'karma', 'discipline', 'confidence'] as const;
  const box = h('div', { class: 'grid2' }, f('First name', p.first), f('Surname', p.last),
    ...stats.map((k) => f(k, p.stats[k], 'number', { min: '0', max: '100' })), ...exts.map((k) => f(k, p.ext[k], 'number', { min: '0', max: '100' })));
  const gender = h('select', { 'aria-label': 'Gender' }, (['male', 'female', 'nonbinary'] as const).map((g) => h('option', { value: g, selected: p.gender === g }, g))) as HTMLSelectElement;
  const read = (k: string) => (box.querySelector(`[data-k="${k}"]`) as HTMLInputElement).value;
  return h('details', { class: 'panel collapsible' }, h('summary', { class: 'panel-head', style: 'cursor:pointer;list-style:none' }, ti(I.user, 'var(--sky-d)'), h('h3', null, 'Character editor'), h('span', { class: 'muted small' }, `calendar age ${ageOf(s, p)} · body age ${bioAgeOf(s, p)}`), svg(I.down)),
    box, h('label', { class: 'field' }, h('span', null, 'Gender'), gender),
    btn('Apply changes', () => act(() => editPerson(s, p.id, { first: read('First name'), last: read('Surname'), gender: gender.value as 'male' | 'female' | 'nonbinary', stats: Object.fromEntries(stats.map((k) => [k, Number(read(k))])), ext: Object.fromEntries(exts.map((k) => [k, Number(read(k))])) }), { title: 'Character edited' }), { cls: 'primary small' }));
}

function relationshipPanel(): HTMLElement {
  const s = S(); const p = P();
  const ids = Object.keys(p.rels).filter((id) => s.people[id]);
  const sel = h('select', { 'aria-label': 'Person' }, ids.map((id) => { const o = s.people[id]!; return h('option', { value: id }, `${fullName(o)} — ${p.rels[id]!.kind}${o.alive ? '' : ' (dead)'}`); })) as HTMLSelectElement;
  const num = (label: string) => h('label', { class: 'field' }, h('span', null, label), h('input', { type: 'number', min: '0', max: '100', 'data-k': label })) as HTMLElement;
  const fields = h('div', { class: 'grid2' }, num('Their fondness for you'), num('Your fondness'), num('Trust'), num('Respect'));
  const kind = h('select', { 'aria-label': 'Relationship' }, ['', 'friend', 'bestfriend', 'rival', 'partner', 'ex', 'coworker'].map((k) => h('option', { value: k }, k || '(keep)'))) as HTMLSelectElement;
  const fill = () => { const id = sel.value; const r = p.rels[id]; const o = s.people[id]; if (!r || !o) return; const set = (k: string, v: number) => { (fields.querySelector(`[data-k="${k}"]`) as HTMLInputElement).value = String(v); }; set('Their fondness for you', o.rels[p.id]?.aff ?? 0); set('Your fondness', r.aff); set('Trust', r.trust); set('Respect', r.respect); };
  sel.onchange = fill; queueMicrotask(fill);
  const val = (k: string) => { const v = (fields.querySelector(`[data-k="${k}"]`) as HTMLInputElement).value; return v === '' ? undefined : Number(v); };
  return h('details', { class: 'panel collapsible' }, h('summary', { class: 'panel-head', style: 'cursor:pointer;list-style:none' }, ti(I.heart, 'var(--rose-d)'), h('h3', null, 'Relationship editor'), svg(I.down)),
    h('p', { class: 'muted small' }, 'Family links come from the family tree and can’t be re-labelled; romance is only possible between adults who are free to be together.'),
    sel, fields, h('label', { class: 'field' }, h('span', null, 'Relationship'), kind),
    h('div', { class: 'row wrap' }, btn('Apply', () => act(() => editRelationship(s, sel.value, { theirAff: val('Their fondness for you'), aff: val('Your fondness'), trust: val('Trust'), respect: val('Respect'), ...(kind.value ? { kind: kind.value as 'friend' } : {}) }), { title: 'Relationship edited' }), { cls: 'small primary' }),
      btn('Resurrect this person', () => act(() => editPerson(s, sel.value, { alive: true }), { title: 'Resurrection' }), { cls: 'small' })));
}

function spawnDialog(): void {
  const s = S();
  const defs = availableDefs(s);
  const q = h('input', { type: 'search', placeholder: `Search ${defs.length} items that exist in ${s.year}…` }) as HTMLInputElement;
  const qty = h('input', { type: 'number', value: '1', min: '1', max: '999', style: 'width:6em', 'aria-label': 'Quantity' }) as HTMLInputElement;
  const list = h('div', { class: 'list', style: 'max-height:50vh;overflow:auto' });
  const draw = () => { const t = q.value.toLowerCase(); list.replaceChildren(...defs.filter((d) => !t || d.name.toLowerCase().includes(t) || d.cat.includes(t)).slice(0, 80).map((d) => h('div', { class: 'li' }, h('span', { style: 'flex:1' }, d.name, h('small', { class: 'muted' }, ` · ${d.cat}`)), btn('Spawn', () => { act(() => spawnItem(s, d.id, Number(qty.value)), { quiet: false, title: 'Infinity Mode' }); }, { cls: 'small' })))); };
  q.oninput = draw; draw();
  modal({ title: 'Item spawner', icon: I.gift, wide: true, body: h('div', { class: 'stack' }, h('p', { class: 'muted small' }, 'Only things that can exist in this place and year are listed — the era registry refuses anything else.'), h('div', { class: 'row' }, q, qty), list), actions: [{ label: 'Done' }] });
}

// ------------------------------------------------------------ Time Machine
export function timeScreen(): HTMLElement {
  const s = S(); const p = P();
  const snaps = snapshotsFor(s);
  const name = h('input', { type: 'text', placeholder: 'Name this moment (e.g. “Before the wedding”)', maxlength: '60' }) as HTMLInputElement;
  const group = (title: string, kinds: string[]) => { const l = snaps.filter((x) => kinds.includes(x.kind)); return l.length ? h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, h('h3', null, title), h('span', { class: 'chip' }, String(l.length))), h('div', { class: 'list' }, l.map((x) => h('div', { class: 'li' }, ti(x.kind === 'named' ? I.flag : I.clock, x.branch === s.chrono.branch ? 'var(--sky-d)' : 'var(--slate-d)'),
    h('div', { style: 'flex:1;min-width:0' }, h('b', null, x.label), h('div', { class: 'muted small' }, `age ${x.age} · ${x.year}${x.gen !== s.generation ? ` · generation ${x.gen}` : ''}${x.branch !== s.chrono.branch ? ` · timeline ${x.branch}` : ''}`)),
    btn('Travel here', () => confirmRisky(`Rewind to “${x.label}”? The whole world returns to that moment — money, possessions, people, the economy. The present is kept in the Time Machine as another timeline you can return to.`, () => { try { const back = restore(s, x.id); swapState(back, `You are back at ${x.label}.`); } catch (e) { toast((e as Error).message, 'bad'); } }), { cls: 'small primary' }),
    x.kind === 'named' ? btn('Forget', () => { deleteSnapshot(s, x.id); app.dirty = true; app.render(); }, { cls: 'small ghost' }) : null)))) : null; };
  const branches = s.chrono.branches;
  return h('div', { class: 'screen stack' },
    h('div', { class: 'panel', style: '--c:var(--sky-d)' }, h('div', { class: 'panel-head' }, ti(I.hourglass, 'var(--sky-d)'), h('h3', null, 'Time Machine')),
      h('p', { class: 'muted small' }, `A snapshot of the entire world is kept at the start of every ${s.era === 'medieval' ? 'day (the last week), every year' : 'year (the last 25)'} and every decade, plus any moments you name. Travelling back restores everything exactly; the future you leave behind becomes another timeline.`),
      h('div', { class: 'row' }, name, btn('Save this moment', () => { checkpoint(s, name.value || `${fullName(p)} at ${ageOf(s, p)}`); app.dirty = true; toast('Moment saved in the Time Machine.', 'good'); app.render(); void saveNow(true); }, { cls: 'small primary', icon: svg(I.flag) })),
      h('div', { class: 'row wrap' }, btn('Copy this life into a new save (alternate timeline)', async () => { const copy = duplicateLife(s); const slot = 'life-' + Date.now().toString(36); await storage.save({ meta: { ...saveMeta(copy), slot, name: `${fullName(player(copy))} (alternate)` }, state: copy }); toast('Copied into a new save slot. Load it from the main menu.', 'good'); }, { cls: 'small', icon: svg(I.copy) }))),
    branches.length > 1 ? h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.link, 'var(--violet-d)'), h('h3', null, 'Timelines')), h('div', { class: 'list' }, branches.map((b) => { const last = s.chrono.snaps.filter((x) => x.branch === b.id).sort((a, c) => c.year - a.year)[0]; const sm = last ? summarise(last) : undefined; return h('div', { class: 'li' }, h('span', { class: `chip ${b.id === s.chrono.branch ? 'gold' : ''}` }, `#${b.id}`), h('div', { style: 'flex:1' }, h('b', null, b.label), sm ? h('div', { class: 'muted small' }, `Latest: ${sm.name}, ${sm.age}, ${sm.year} · ${money(s, sm.cash)} · spouse ${sm.spouse} · ${sm.kids} children${sm.alive ? '' : ' · dead'}`) : null)); }))) : null,
    group('Named moments', ['named']), group('Recent', ['year', 'day', 'auto']), group('Decades', ['decade']),
    !snaps.length ? h('p', { class: 'muted' }, 'Age up once and the first snapshot will appear here.') : null);
}

export { person };
