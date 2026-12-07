// Police & courts: your court case, investigations into you, crimes against you
// and your record. Rules live in src/engine/justice.ts and investigations.ts.
import { h, btn } from '../dom.js';
import { S, P, act, go } from '../app.js';
import { itemName } from '../../engine/items.js';
import { CRIMES } from '../../engine/justice.js';
import { casesAgainst, crimesAgainst, heatLabel, crimeName, coverTracks, coverLock, reportCrime, reportLock } from '../../engine/investigations.js';
import { prisonDayLock, PRISON_DAYS_PER_YEAR } from '../../engine/shifts.js';
import { useCount } from '../../engine/core.js';
import { playShift } from './shift.js';

export function justiceScreen(): HTMLElement {
  const s = S(); const p = P();
  const pending = p.flags.pendingTrial ? CRIMES[p.flags.pendingTrial - 1] : undefined;
  const mine = casesAgainst(s, p);
  const against = crimesAgainst(s, p);
  const pr = p.justice.prison;
  return h('div', { class: 'screen justice' },
    s.shift?.kind === 'trial' ? h('div', { class: 'ju-banner' }, h('b', null, '⚖️ Your trial is under way'), btn('Back to court', () => playShift('trial'), { cls: 'primary small' }))
      : pending ? h('div', { class: 'ju-banner' }, h('b', null, `⚖️ You are charged with ${pending.name.toLowerCase()}`), h('small', null, `The evidence looks ${(p.justice.case?.evidence ?? 70) >= 75 ? 'strong' : (p.justice.case?.evidence ?? 70) >= 55 ? 'solid' : 'thin'}. Choose how to plead when your court date comes up.`), btn('Go to court', () => go('life'), { cls: 'primary small' })) : null,
    pr ? h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, h('h3', null, `🔒 ${pr.facility}`), h('span', { class: 'muted' }, `year ${pr.served + 1} of ${pr.sentence}`)),
      h('div', { class: 'au-nums' }, h('span', null, h('small', null, 'Behaviour'), h('b', null, `${pr.behaviour}/100`)), h('span', null, h('small', null, 'Respect'), h('b', null, `${pr.respect ?? 30}/100`)), h('span', null, h('small', null, 'Gang'), h('b', null, pr.gang ? 'Member' : 'None'))),
      btn(s.shift?.kind === 'prison' ? 'Continue the day' : `Live a day inside (${Math.max(0, PRISON_DAYS_PER_YEAR - useCount(s, 'prisonday'))} left this year)`, () => playShift('prison'), { cls: 'primary small', disabled: prisonDayLock(s, p) ?? false })) : null,
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, h('h3', null, '🕵️ Investigations into you')),
      mine.length ? h('div', { class: 'au-list' }, mine.map((inc) => h('div', { class: 'au-row' },
        h('span', { class: 'au-tt' }, h('b', null, `${crimeName(inc.kind)} (${inc.y})`), h('small', null, heatLabel(inc))),
        btn('Lie low', () => act(() => coverTracks(S(), P(), inc.id, 'laylow'), { title: 'Lying low' }), { cls: 'small', disabled: coverLock(s, p, inc.id, 'laylow') ?? false }),
        btn('Destroy evidence', () => act(() => coverTracks(S(), P(), inc.id, 'destroy'), { title: 'Covering tracks' }), { cls: 'small', disabled: coverLock(s, p, inc.id, 'destroy') ?? false }),
        btn('Pay off a witness', () => act(() => coverTracks(S(), P(), inc.id, 'witness'), { title: 'A quiet word' }), { cls: 'small', disabled: coverLock(s, p, inc.id, 'witness') ?? false })))) : h('p', { class: 'muted' }, 'Nobody is investigating you. Keep it that way.')),
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, h('h3', null, '🚨 Crimes against you')),
      against.length ? h('div', { class: 'au-list' }, against.map((inc) => h('div', { class: 'au-row' },
        h('span', { class: 'au-tt' }, h('b', null, `${inc.kind === 'mugging' ? 'Mugged' : 'Burgled'} (${inc.y})`), h('small', null, `${inc.items.length ? `Taken: ${inc.items.map((id) => (s.world.items[id] ? itemName(s.world.items[id]!) : '?')).join(', ')} · ` : ''}${inc.state === 'convicted' ? 'Solved — someone was convicted' : inc.state === 'cold' ? 'Case closed, unsolved' : inc.pub ? 'Reported — the police are investigating' : 'Not reported'}`)),
        inc.state === 'open' && !inc.pub ? btn('Report to police', () => act(() => reportCrime(S(), P(), inc.id), { title: 'Reported' }), { cls: 'small primary', disabled: reportLock(s, p, inc) ?? false }) : null))) : h('p', { class: 'muted' }, 'Nothing has happened to you. Touch wood.')),
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, h('h3', null, '📁 Your record')),
      p.justice.record.length ? h('ul', { class: 'rep-list' }, p.justice.record.map((r) => h('li', { class: 'bad' }, `${r.year}: ${r.crime} — ${r.outcome}`))) : h('p', { class: 'muted' }, 'Clean.'),
      p.justice.probation ? h('p', { class: 'muted small' }, `On probation for ${p.justice.probation} more year${p.justice.probation > 1 ? 's' : ''}.`) : null));
}
