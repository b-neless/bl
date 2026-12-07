// Fame & fans: reach at home and abroad, image, acclaim, notoriety, the fan base, and what to do about it.
import { money } from '../../engine/core.js';
import { celebView, celebActions, celebAct, isFamous, type CelebAction } from '../../engine/celebrity.js';
import { h, btn, ti, meter } from '../dom.js';
import { I } from '../icons.js';
import { S, P, act, modal } from '../app.js';
import { flagSvg } from '../art.js';

const fmt = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)}m` : n >= 1e3 ? `${Math.round(n / 1e3)}k` : String(n));

function doAct(a: CelebAction): void {
  const s = S(); const p = P();
  let r = '';
  act(() => { r = celebAct(s, p, a.id); return ''; }, { quiet: true });
  modal({ title: a.label, emoji: '⭐', body: h('p', { class: 'event-text' }, r), tone: /worse|bonfire|grabbed|defensive|laughed|no difference|lawyer wrote/.test(r) ? 'bad' : 'neutral', actions: [{ label: 'Continue', cls: 'primary' }] });
}

export function fameScreen(): HTMLElement {
  const s = S(); const p = P();
  const v = celebView(s, p);
  if (!v || !isFamous(p)) {
    return h('div', { class: 'screen stack' }, h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.star, 'var(--sun-d)'), h('h3', null, 'Fame & fans')),
      h('p', null, `Nobody stops you in the street — yet. Fame ${Math.round(p.ext.fame)}/100.`),
      h('p', { class: 'muted small' }, 'Become an actor, musician, athlete, creator or politician, go viral, or do something the papers can’t ignore. At 20 fame this page fills up with fans, critics, countries, paparazzi and brand deals.')));
  }
  const c = v.c;
  const f = c.fans;
  const sum = Math.max(1, f.casual + f.loyal + f.superfans);
  const acts = celebActions(s, p);
  const groups = [...new Set(acts.map((a) => a.group))];
  return h('div', { class: 'screen stack' },
    h('div', { class: 'panel fame-hero' },
      h('div', { class: 'panel-head' }, h('span', { class: 'rb-emo' }, '⭐'), h('div', { style: 'flex:1' }, h('h3', null, 'Fame & fans'), h('div', { class: 'muted small' }, `${fmt(v.total)} fans · public image: ${v.image}`)), c.fanclub ? h('span', { class: 'chip good' }, `💌 ${c.fanclub.name}`) : null),
      meter('Known at home', c.reach.home, I.home, 'var(--sun-d)'),
      meter('Known abroad', c.reach.world, I.globe, 'var(--sky-d)'),
      meter('Public image', Math.round((c.image + 100) / 2), I.smile, c.image >= 0 ? 'var(--mint-d)' : 'var(--tomato-d)'),
      meter('Critical acclaim', c.acclaim, I.star, 'var(--violet-d)'),
      meter('Notoriety', c.notoriety, I.warning, 'var(--tomato-d)')),
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.people, 'var(--rose-d)'), h('h3', null, 'Your fans')),
      h('div', { class: 'fan-bar' }, h('i', { class: 'fb-super', style: `flex:${f.superfans / sum}` }), h('i', { class: 'fb-loyal', style: `flex:${f.loyal / sum}` }), h('i', { class: 'fb-casual', style: `flex:${f.casual / sum}` })),
      h('div', { class: 'row wrap' },
        h('span', { class: 'chip' }, `🔥 ${fmt(f.superfans)} superfans`), h('span', { class: 'chip' }, `💛 ${fmt(f.loyal)} loyal`), h('span', { class: 'chip' }, `🙂 ${fmt(f.casual)} casual`), h('span', { class: `chip ${f.haters > f.loyal ? 'bad' : ''}` }, `👎 ${fmt(f.haters)} haters`)),
      c.stalker ? h('p', { class: 'small bad-text' }, `⚠️ ${c.stalker.name} is obsessed with you (${['', 'letters', 'turning up outside', 'dangerous'][Math.min(3, c.stalker.level)]}).`) : null,
      h('p', { class: 'muted small' }, `${c.scandals} scandal${c.scandals === 1 ? '' : 's'} so far · ${c.deals} brand deal${c.deals === 1 ? '' : 's'} · ${c.security ? 'personal security on' : 'no security'}`)),
    v.abroad.length ? h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.globe, 'var(--sky-d)'), h('h3', null, 'Where you’ve broken through')),
      h('div', { class: 'list' }, v.abroad.map((x) => h('div', { class: 'li' }, h('span', { html: flagSvg(x.id, 24) }), h('span', { style: 'flex:1' }, x.name), h('div', { class: 'progress-line', style: 'flex:2' }, h('div', { style: `width:${x.v}%` })), h('b', null, String(x.v)))))) : null,
    h('div', { class: 'stack' }, groups.map((g) => h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, h('h3', null, g)),
      h('div', { class: 'act-grid' }, acts.filter((a) => a.group === g).map((a) => h('div', { class: `act-row ${a.locked ? 'locked' : ''}` },
        btn(a.label, () => doAct(a), { cls: 'small block', disabled: a.locked ?? false, title: a.locked ?? a.hint }),
        a.locked && a.locked !== 'Done this year.' ? h('small', { class: 'muted' }, a.locked) : a.hint ? h('small', { class: 'muted' }, a.hint) : null)))))),
    h('p', { class: 'muted small' }, `Brand fees and security are paid from your own account (${money(s, p.cash)}).`));
}
