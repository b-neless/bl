// Education, careers, special careers and prison.
import type { Person } from '../../engine/types.js';
import { ageOf, money, fullName, relLabel, diminish } from '../../engine/core.js';
import { enrollmentName, gradeLabel, degreeText, universityOptions, tradeOptions, gradOptions, enroll, dropOut, studyHarder, reqText, type EnrolOption } from '../../engine/education.js';
import { shiftPanel, matchPanel, playShift } from './shift.js';
import { prisonDayLock } from '../../engine/shifts.js';
import { listings, applyForJob, jobTitle, workHarder, askRaise, askPromotion, quitJob, retire, hireChance, investigateCase, type Listing } from '../../engine/career.js';
import { fameActions, fameAction, FAME, POLICIES } from '../../engine/fame.js';
import { prisonAction, attemptEscape } from '../../engine/justice.js';
import { track, FAMILIES } from '../../content/careers.js';
import { CLUBS } from '../../content/education.js';
import { h, bar, btn, svg, ti, art, meter } from '../dom.js';
import { I } from '../icons.js';
import { app, S, P, act, modal, go, confirmRisky } from '../app.js';
import { playMinigame } from '../minigames.js';
import { avatarSvg } from '../avatar.js';
import { jobArt, schoolArt, placeArt, eventArt } from '../art.js';

export const FAM: Record<string, [string, string]> = {
  starter: [I.bag, 'var(--amber)'], health: [I.health, 'var(--tomato-d)'], tech: [I.laptop, 'var(--sky-d)'], science: [I.flask, 'var(--teal-d)'], business: [I.chart, 'var(--sun-d)'],
  law: [I.gavel, '#3B5174'], safety: [I.police, '#2C4A7A'], trades: [I.hammer, 'var(--amber-d)'], transport: [I.truck, 'var(--slate-d)'], creative: [I.palette, 'var(--violet-d)'],
  hospitality: [I.chef, 'var(--coral)'], outdoors: [I.tractor, '#2E9E62'], education: [I.cap, 'var(--sky-d)'], military: [I.shield, '#5C6B3C'], care: [I.hands, 'var(--rose-d)'],
};
const fam = (f: string): [string, string] => FAM[f] ?? [I.work, 'var(--amber-d)'];

function tabs(screen: string, items: [string, string, string][], def: string): [HTMLElement, string] {
  const cur = app.tab[screen] ?? def;
  return [h('div', { class: 'tabs', role: 'tablist' }, items.map(([id, label, icon]) => h('button', { class: `tab ${cur === id ? 'active' : ''}`, role: 'tab', 'aria-selected': String(cur === id), onclick: () => go(screen, id) }, svg(icon), label))), cur];
}

function tile(label: string, sub: string | null, icon: string, colour: string, on: () => void, opts: { locked?: string | false; danger?: boolean } = {}): HTMLElement {
  const b = h('button', { class: `act ${opts.locked ? 'locked' : ''} ${opts.danger ? 'danger' : ''}`, title: opts.locked || sub || label }, ti(icon, colour), h('b', null, label), opts.locked ? h('small', null, opts.locked) : sub ? h('small', null, sub) : null);
  b.addEventListener('click', () => { if (opts.locked) { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); return; } on(); });
  return b;
}

export function occupationScreen(): HTMLElement {
  const p = P();
  const items: [string, string, string][] = [['school', 'Education', I.cap], ['career', 'Career', I.work], ['jobs', 'Job board', I.search], ['special', 'Special careers', I.star]];
  if (p.justice.prison) items.unshift(['prison', 'Prison', I.gavel]);
  const [bar0, cur] = tabs('work', items, p.justice.prison ? 'prison' : p.edu.current && ageOf(S(), p) < 18 ? 'school' : p.job ? 'career' : p.fameCareer ? 'special' : ageOf(S(), p) < 18 ? 'school' : 'jobs');
  const body = cur === 'school' ? schoolTab() : cur === 'career' ? careerTab() : cur === 'jobs' ? jobBoard() : cur === 'special' ? specialTab() : prisonTab();
  return h('div', { class: 'screen' }, bar0, body);
}

// ------------------------------------------------------------ education
function letter(perf: number): [string, string] {
  return perf >= 90 ? ['A+', 'var(--mint-d)'] : perf >= 80 ? ['A', 'var(--mint-d)'] : perf >= 68 ? ['B', '#5FAE3C'] : perf >= 55 ? ['C', 'var(--sun-d)'] : perf >= 40 ? ['D', 'var(--amber-d)'] : ['F', 'var(--tomato-d)'];
}

function schoolTab(): HTMLElement {
  const s = S();
  const p = P();
  const e = p.edu.current;
  const age = ageOf(s, p);
  const out: (HTMLElement | null)[] = [];
  if (e) {
    const n = s.yearUse['study'] ?? 0;
    const [lt, lc] = letter(e.perf);
    out.push(h('div', { class: 'feature' }, art(schoolArt(e.kind)),
      h('div', { class: 'f-body' },
        h('div', { class: 'row' }, h('div', { style: 'flex:1;min-width:0' }, h('h2', null, enrollmentName(e)), h('p', { class: 'muted' }, `${e.school}${e.loan ? ` · Student loan ${money(s, e.loan)}` : ''}${e.scholarship ? ' · Scholarship' : ''}`)), h('span', { class: 'grade', style: `--c:${lc}`, title: gradeLabel(e.perf) }, lt)),
        h('div', { class: 'row' }, h('span', { class: 'small muted' }, `Year ${Math.min(e.length, e.done + 1)} of ${e.length}`), h('span', { class: 'yearpips' }, Array.from({ length: e.length }, (_, i) => h('i', { class: i < e.done ? 'on' : i === e.done ? 'now' : '' })))),
        meter('Grades', e.perf, I.cap, 'var(--sky-d)', { title: gradeLabel(e.perf) }),
        e.clubs.length ? h('div', { class: 'chips' }, e.clubs.map((c) => h('span', { class: 'chip' }, svg(I.star), CLUBS.find((x) => x.id === c)?.name ?? c))) : null)));
    out.push(h('div', { class: 'act-grid' },
      tile('Study harder', 'Better grades, a little stress', I.book, 'var(--sky-d)', () => { s.yearUse['study'] = n + 1; act(() => studyHarder(s, p, diminish(n + 1))); }),
      tile('Practice exam', 'Mini-game: beat the clock', I.check, 'var(--violet-d)', () => { s.yearUse['exam'] = (s.yearUse['exam'] ?? 0) + 1; playMinigame('exam', (score) => act(() => { const g = Math.round((score - 0.45) * 20); e.perf = Math.max(0, Math.min(100, e.perf + g)); if (score >= 1) p.flags.examPerfect = (p.flags.examPerfect ?? 0) + 1; return { text: `I scored ${Math.round(score * 100)}% on a practice exam. ${g >= 0 ? 'My grades went up.' : 'My grades slipped.'}`, tone: g >= 0 ? 'good' : 'bad' }; })); }, { locked: (s.yearUse['exam'] ?? 0) >= 2 ? 'Two practice exams a year is enough.' : false }),
      tile('Skip class', 'Fun now, worse grades', I.coffee, 'var(--amber-d)', () => act(() => { e.perf = Math.max(0, e.perf - 6); p.stats.happiness = Math.min(100, p.stats.happiness + 3); return 'I skipped class and hung out instead. Fun, but my grades will suffer.'; }), { locked: age < 8 ? 'Too young.' : false }),
      e.kind !== 'primary' ? tile('Join a club', 'Make friends, build skills', I.people, 'var(--mint-d)', () => clubPicker(), { locked: e.clubs.length >= 3 ? 'You are already in three clubs.' : false }) : null,
      tile('Drop out', 'Could limit your options', I.close, 'var(--tomato-d)', () => confirmRisky('Dropping out could limit your future options.', () => act(() => dropOut(s, p))), { danger: true, locked: (e.kind === 'primary' || e.kind === 'secondary') && age < 16 ? 'You must stay in school until 16.' : false })));
  } else if (age < 5) {
    out.push(h('div', { class: 'panel empty' }, art(eventArt('baby'), 'round'), h('p', null, 'School starts at age 5. For now: naps, snacks and discovering the world.')));
  }
  out.push(h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.medal, 'var(--sun-d)'), h('h3', null, 'Qualifications')),
    p.edu.degrees.length ? h('div', { class: 'list' }, p.edu.degrees.map((d) => h('div', { class: 'list-item' }, ti(I.cap, d.honors ? 'var(--sun-d)' : 'var(--sky-d)', 's'), h('span', { class: 'li-main' }, h('strong', null, degreeText(d)), h('small', null, `${d.school}, ${d.year} · GPA ${(d.gpa / 100).toFixed(2)}${d.honors ? ' · Honours' : ''}`))))) : h('p', { class: 'muted' }, 'No qualifications yet.')));
  if (age >= 16) {
    out.push(enrolList('University', I.cap, 'var(--sky-d)', universityOptions(s, p)));
    out.push(enrolList('College & vocational training', I.hammer, 'var(--amber-d)', tradeOptions(s, p)));
    if (p.edu.degrees.some((d) => d.kind === 'bachelor')) out.push(enrolList('Graduate school', I.medal, 'var(--violet-d)', gradOptions(s, p)));
  }
  return h('div', { class: 'stack' }, out);
}

function clubPicker(): void {
  const s = S(); const p = P(); const e = p.edu.current!;
  modal({ title: 'Join a club', icon: I.people, iconColour: 'var(--mint-d)', body: h('div', { class: 'list' }, CLUBS.filter((c) => !e.clubs.includes(c.id)).map((c) => h('button', { class: 'list-item', onclick: () => { document.querySelectorAll('.modal-wrap').forEach((w) => w.remove()); act(() => { e.clubs.push(c.id); const k = c.stat; if (k === 'smarts' || k === 'happiness') p.stats[k] = Math.min(100, p.stats[k] + 3); else (p.ext as unknown as Record<string, number>)[k] = Math.min(100, ((p.ext as unknown as Record<string, number>)[k] ?? 0) + 4); void s; return `I joined the ${c.name}.`; }); } }, ti(I.star, 'var(--mint-d)', 's'), h('span', { class: 'li-main' }, h('strong', null, c.name)), svg(I.next)))), actions: [{ label: 'Close' }] });
}

function enrolList(title: string, icon: string, colour: string, opts: EnrolOption[]): HTMLElement {
  const s = S(); const p = P();
  const q = app.query['enrol:' + title] ?? '';
  const filtered = opts.filter((o) => !q || o.label.toLowerCase().includes(q.toLowerCase()));
  const input = h('input', { type: 'search', placeholder: 'Search programmes…', value: q, 'aria-label': 'Search ' + title, oninput: (e: Event) => { app.query['enrol:' + title] = (e.target as HTMLInputElement).value; app.render(); setTimeout(() => (document.querySelector(`[aria-label="Search ${title}"]`) as HTMLInputElement | null)?.focus(), 0); } });
  return h('details', { class: 'panel collapsible', open: !!q },
    h('summary', { class: 'panel-head', style: 'cursor:pointer;list-style:none' }, ti(icon, colour), h('h3', null, title), h('span', { class: 'chip good' }, `${opts.filter((o) => !o.locked).length} available`), svg(I.down)),
    h('div', { class: 'toolbar' }, input),
    h('div', { class: 'list' }, filtered.map((o) => h('button', { class: `list-item ${o.locked ? 'locked' : ''}`, title: o.locked ?? '', onclick: () => {
      if (o.locked) { modal({ title: o.label, body: o.locked, icon: I.lock, iconColour: 'var(--slate-d)' }); return; }
      modal({ title: o.label, icon, iconColour: colour, body: h('div', null, h('p', null, `${o.detail}. Tuition: ${money(s, o.cost)} per year (${o.years} years).`), h('p', { class: 'muted' }, 'How will you pay?')),
        actions: [
          { label: 'Ask my parents', onClick: () => act(() => enroll(s, p, o.id, 'parents')) },
          { label: 'Apply for a scholarship', onClick: () => act(() => enroll(s, p, o.id, 'scholarship')) },
          { label: 'Student loan', onClick: () => act(() => enroll(s, p, o.id, 'loan')) },
          { label: `Pay ${money(s, o.cost * o.years)} myself`, ...(p.cash < o.cost * o.years ? { locked: 'Not enough cash.' } : {}), onClick: () => act(() => enroll(s, p, o.id, 'cash')) },
        ] });
    } }, ti(o.locked ? I.lock : icon, o.locked ? 'var(--slate-d)' : colour, 's'), h('span', { class: 'li-main' }, h('strong', null, o.label), h('small', null, o.locked ?? `${o.detail} · ${money(s, o.cost)}/yr`)), svg(I.next)))));
}

// ------------------------------------------------------------ career
function careerTab(): HTMLElement {
  const s = S(); const p = P();
  const j = p.job;
  if (!j) return h('div', { class: 'stack' }, h('div', { class: 'panel empty' }, art(eventArt(p.flags.retired ? 'retire' : 'job'), 'round'), h('h2', null, p.flags.retired ? 'Enjoying retirement' : 'Not employed'), h('p', null, p.flags.retired ? 'You are retired. Time for hobbies, travel and grandchildren.' : 'Find your first (or next) job on the job board.'), ageOf(s, p) >= 13 ? btn('Browse the job board', () => go('work', 'jobs'), { cls: 'primary', icon: svg(I.search) }) : null), pastJobs(p));
  const tr = track(j.trackId);
  const [fi, fc] = fam(tr.family);
  const boss = j.bossId ? s.people[j.bossId] : undefined;
  const n = s.yearUse['work'] ?? 0;
  const coworkers = Object.entries(p.rels).filter(([, r]) => r.kind === 'coworker' || r.kind === 'boss');
  return h('div', { class: 'stack' },
    h('div', { class: 'feature', style: `--c:${fc}` }, art(jobArt(tr.family)),
      h('div', { class: 'f-body' },
        h('span', { class: 'row' }, ti(fi, fc, 's'), h('span', { class: 'muted small' }, `${FAMILIES[tr.family]} · ${j.hours} hrs/week`)),
        h('h2', null, jobTitle(p)), h('p', { class: 'muted' }, `${j.employer} · ${j.years} yr in role · ${j.totalYears} yr in field`),
        h('div', { class: 'big-stat' }, money(s, j.salary), h('small', null, '/ year')),
        meter('Performance', j.perf, I.bolt, 'var(--mint-d)'))),
    shiftPanel(),
    h('div', { class: 'split' },
      h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.spark, fc), h('h3', null, 'At work')),
        h('div', { class: 'act-grid' },
          tile('Work harder', 'Boost performance', I.bolt, 'var(--mint-d)', () => { s.yearUse['work'] = n + 1; act(() => workHarder(s, p, diminish(n + 1))); }),
          tile('Ask for a raise', 'Negotiate or just ask', I.coin, 'var(--sun-d)', () => modal({ title: 'Ask for a raise', icon: I.coin, iconColour: 'var(--sun-d)', body: 'Negotiate with your boss, or just ask.', actions: [{ label: 'Negotiate', cls: 'primary', onClick: () => playMinigame('negotiation', (score) => act(() => askRaise(s, p, score))) }, { label: 'Just ask', onClick: () => act(() => askRaise(s, p)) }, { label: 'Cancel' }] }), { locked: s.yearUse['raise'] ? 'Already asked this year.' : false }),
          ['safety', 'law'].includes(tr.family) ? tile('Investigate a case', 'Detective mini-game', I.search, '#3B5174', () => playMinigame('detective', (score) => act(() => investigateCase(s, p, score))), { locked: (s.yearUse['case'] ?? 0) >= 2 ? 'Enough cases this year.' : false }) : null,
          tile('Ask for a promotion', tr.levels[j.level + 1] ? `Next: ${tr.levels[j.level + 1]!.title}` : 'Top of the ladder', I.up, 'var(--amber-d)', () => act(() => askPromotion(s, p)), { locked: s.yearUse['promo'] ? 'Already asked this year.' : j.level >= tr.levels.length - 1 ? 'Already at the top.' : false }),
          tile('Training course', `Costs ${money(s, Math.round(j.salary * 0.03))}`, I.cap, 'var(--sky-d)', () => act(() => { const c = Math.round(j.salary * 0.03); s.yearUse['training'] = 1; if (p.cash < c) return `Training costs ${money(s, c)}.`; p.cash -= c; s.ledger.push({ y: s.year, amt: -c, cat: 'Education', d: 'Professional training' }); j.perf = Math.min(100, j.perf + 8); p.stats.smarts = Math.min(100, p.stats.smarts + 1); return 'I completed a professional development course.'; }), { locked: s.yearUse['training'] ? 'Once a year.' : false }),
          tile('Retire', ageOf(s, p) < 50 ? 'From age 50' : 'Start your pension', I.hourglass, 'var(--teal-d)', () => confirmRisky('Retire and start drawing your pension?', () => act(() => retire(s, p))), { locked: ageOf(s, p) < 50 ? 'Available from 50 (with reduced pension before state retirement age).' : false }),
          tile('Quit', 'Resign from this job', I.close, 'var(--tomato-d)', () => confirmRisky(`Resign from your job as ${jobTitle(p)}?`, () => act(() => quitJob(s, p))), { danger: true }))),
      h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.up, 'var(--amber-d)'), h('h3', null, 'Career ladder'), h('span', { class: 'muted' }, `~${tr.promoYears} yrs per step`)),
        h('ol', { class: 'ladder' }, tr.levels.map((l, i) => h('li', { class: i === j.level ? 'here' : i < j.level ? 'done' : '' }, l.title))))),
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.people, 'var(--amber-d)'), h('h3', null, 'Colleagues'), boss ? h('span', { class: 'muted' }, `Manager: ${fullName(boss)}`) : null),
      coworkers.length ? h('div', { class: 'people-row' }, coworkers.map(([id, r]) => { const o = s.people[id]; return o ? h('button', { class: 'mini-person', onclick: () => { app.profileId = id; go('people'); } }, h('span', { class: 'portrait sm', html: avatarSvg(o, ageOf(s, o), { size: 48, mood: o.rels[p.id]?.aff }) }), h('span', null, o.first), h('small', null, relLabel(p, o, r.kind))) : null; })) : h('p', { class: 'muted' }, 'You work alone.')),
    pastJobs(p));
}

function pastJobs(p: Person): HTMLElement {
  return h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.book, 'var(--slate-d)'), h('h3', null, 'Work history')),
    p.jobs.length ? h('div', { class: 'list' }, [...p.jobs].reverse().map((j) => h('div', { class: 'list-item' }, ti(I.work, 'var(--slate-d)', 's'), h('span', { class: 'li-main' }, h('strong', null, j.title), h('small', null, `${j.employer} · ${j.from}–${j.to} · ${j.reason}`))))) : h('p', { class: 'muted' }, 'No previous jobs.'));
}

function jobBoard(): HTMLElement {
  const s = S(); const p = P();
  if (ageOf(s, p) < 13) return h('div', { class: 'panel empty' }, art(eventArt('job'), 'round'), h('p', null, 'Part-time jobs become available at 13.'));
  const all = listings(s, p);
  const q = (app.query.jobs ?? '').toLowerCase();
  const famSel = app.query.jobFam ?? '';
  const onlyOpen = app.query.jobOpen !== '0';
  const list = all.filter((l) => (!q || l.title.toLowerCase().includes(q) || track(l.trackId).name.toLowerCase().includes(q)) && (!famSel || l.family === famSel) && (!onlyOpen || !l.locked));
  const sort = app.query.jobSort ?? 'salary';
  list.sort((a, b) => (sort === 'salary' ? b.salary - a.salary : a.title.localeCompare(b.title)));
  const search = h('input', { type: 'search', id: 'job-search', placeholder: 'Search jobs…', value: app.query.jobs ?? '', 'aria-label': 'Search jobs', oninput: (e: Event) => { app.query.jobs = (e.target as HTMLInputElement).value; app.render(); setTimeout(() => { const el = document.getElementById('job-search') as HTMLInputElement | null; el?.focus(); el?.setSelectionRange(el.value.length, el.value.length); }, 0); } });
  const fSel = h('select', { 'aria-label': 'Industry', onchange: (e: Event) => { app.query.jobFam = (e.target as HTMLSelectElement).value; app.render(); } }, h('option', { value: '' }, 'All industries'), Object.entries(FAMILIES).map(([k, v]) => h('option', { value: k, selected: famSel === k }, v)));
  const sortSel = h('select', { 'aria-label': 'Sort', onchange: (e: Event) => { app.query.jobSort = (e.target as HTMLSelectElement).value; app.render(); } }, h('option', { value: 'salary', selected: sort === 'salary' }, 'Highest salary'), h('option', { value: 'title', selected: sort === 'title' }, 'A–Z'));
  const openChk = h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: onlyOpen, onchange: (e: Event) => { app.query.jobOpen = (e.target as HTMLInputElement).checked ? '1' : '0'; app.render(); } }), 'Only jobs I qualify for');
  return h('div', { class: 'stack' },
    h('div', { class: 'toolbar' }, search, fSel, sortSel, openChk),
    h('p', { class: 'muted small' }, `${list.length} of ${all.length} positions shown · ${all.filter((l) => !l.locked).length} you qualify for`),
    h('div', { class: 'list' }, list.slice(0, 200).map((l) => jobItem(l))));
}

function jobItem(l: Listing): HTMLElement {
  const s = S(); const p = P();
  const tr = track(l.trackId);
  const [fi, fc] = fam(l.family);
  return h('button', { class: `job-row ${l.locked ? 'locked' : ''}`, onclick: () => {
    const chance = l.locked ? 0 : Math.round(hireChance(s, p, tr, l.level) * 100);
    modal({ title: l.title, icon: fi, iconColour: fc, wide: true, hero: { art: jobArt(l.family).replace('viewBox="0 0 160 100"', 'viewBox="20 0 120 100"'), c: fc, small: true, tag: FAMILIES[l.family], tagIcon: fi },
      body: h('div', null,
        h('p', { class: 'muted' }, `${l.employer} · ${l.partTime ? 'Part-time' : 'Full-time'}`),
        h('div', { class: 'kv', style: 'margin:10px 0' },
          h('div', null, ti(I.coin, 'var(--sun-d)', 's'), h('div', null, h('small', null, 'Salary'), h('strong', null, `${money(s, l.salary)}/yr`))),
          h('div', null, ti(I.clock, 'var(--sky-d)', 's'), h('div', null, h('small', null, 'Hours'), h('strong', null, `${l.hours}/week`))),
          h('div', null, ti(I.storm, 'var(--violet-d)', 's'), h('div', null, h('small', null, 'Stress'), h('strong', null, '●'.repeat(Math.ceil(tr.stress / 2)) + '○'.repeat(5 - Math.ceil(tr.stress / 2))))),
          !l.locked ? h('div', null, ti(I.target, 'var(--mint-d)', 's'), h('div', null, h('small', null, 'Hiring chance'), h('strong', null, `${chance}%`))) : null),
        h('dl', { class: 'facts' },
          h('dt', null, 'Requirements'), h('dd', null, reqText(tr.req) + (tr.smarts ? ` · smarts ${tr.smarts}+` : '') + (tr.fitness ? ` · fitness ${tr.fitness}+` : '') + (tr.looks ? ` · looks ${tr.looks}+` : '') + (tr.minAge > 18 ? ` · age ${tr.minAge}+` : '')),
          h('dt', null, 'Career path'), h('dd', null, tr.levels.map((x) => x.title).join(' → ')),
          tr.risk ? [h('dt', null, 'Hazards'), h('dd', null, 'This job carries a risk of workplace injury.')] : null),
        l.locked ? h('p', { class: 'chip bad', style: 'margin-top:10px' }, svg(I.lock), l.locked) : h('p', { class: 'muted small', style: 'margin-top:10px' }, 'Preparing for the interview can improve your odds.')),
      actions: l.locked ? [{ label: 'Close' }] : [
        { label: 'Prepare & interview', cls: 'primary', onClick: () => playMinigame('interview', (score) => act(() => { const r = applyForJob(s, p, l.trackId, score); return { text: r.text, tone: r.ok ? 'big' : 'bad' }; }, { icon: I.work })) },
        { label: 'Just apply', onClick: () => act(() => { const r = applyForJob(s, p, l.trackId); return { text: r.text, tone: r.ok ? 'big' : 'bad' }; }, { icon: I.work }) },
      ] });
  } }, ti(fi, fc), h('span', { class: 'li-main' }, h('strong', null, l.title), h('small', null, l.locked ?? `${tr.name} · ${l.employer}`)), h('span', { class: 'salary' }, money(s, l.salary)), l.locked ? h('span', { class: 'icon lk', html: I.lock }) : h('span', { class: 'icon lk', html: I.next }));
}

// ------------------------------------------------------------ special careers
const FAME_ART: Record<string, [string, string, string]> = { actor: ['stage', I.mask, 'var(--violet-d)'], musician: ['stage', I.music, 'var(--rose-d)'], athlete: ['stadium', I.ball, 'var(--mint-d)'], politician: ['podium', I.ballot, '#3B5174'], creator: ['camera', I.video, 'var(--coral)'], royal: ['castle', I.crown, '#B8862F'] };

function specialTab(): HTMLElement {
  const s = S(); const p = P();
  const fc = p.fameCareer;
  if (!fc) {
    return h('div', { class: 'stack' }, h('p', { class: 'muted' }, 'Special careers have their own gameplay — auditions, seasons, campaigns and followers. Start one from Activities.'),
      h('div', { class: 'grid3' }, (Object.keys(FAME) as (keyof typeof FAME)[]).filter((k) => k !== 'royal').map((k) => {
        const [a, ic, c] = FAME_ART[k]!;
        return h('button', { class: 'gcard', onclick: () => go('activities', 'Special Careers') }, art(placeArt(a)), h('div', { class: 'gc-body' }, h('span', { class: 'row' }, ti(ic, c, 's'), h('span', { class: 'gc-title' }, FAME[k].name)), h('span', { class: 'gc-sub' }, FAME[k].blurb)));
      })));
  }
  const d = FAME[fc.kind];
  const [a, ic, col] = FAME_ART[fc.kind] ?? ['stage', I.star, 'var(--violet-d)'];
  const acts = fameActions(s, p);
  const approvalCareer = fc.kind === 'politician' || fc.kind === 'royal';
  const extra = [fc.extra.sport, fc.extra.genre, fc.extra.niche, fc.extra.team, fc.extra.label, fc.kind === 'politician' ? `Party: ${fc.extra.party}` : ''].filter(Boolean).join(' · ');
  return h('div', { class: 'stack' },
    h('div', { class: 'feature' }, art(a === 'castle' ? placeArt('museum') : placeArt(a)),
      h('div', { class: 'f-body' }, h('span', { class: 'row' }, ti(ic, col, 's'), h('span', { class: 'muted small' }, `${d.name}${extra ? ' · ' + extra : ''}`)), h('h2', null, fc.title),
        h('div', { class: 'big-stat' }, approvalCareer ? `${fc.extra.approval ?? 50}%` : fc.fans.toLocaleString(), h('small', null, approvalCareer ? 'approval' : fc.kind === 'creator' ? 'followers' : 'fans')),
        meter(approvalCareer ? 'Approval' : 'Skill', approvalCareer ? Number(fc.extra.approval ?? 50) : fc.skill, approvalCareer ? I.ballot : I.star, col))),
    fc.kind === 'athlete' ? matchPanel() : null,
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.up, col), h('h3', null, 'Rank')), h('ol', { class: 'ladder horizontal' }, d.ranks.map((r, i) => h('li', { class: i === fc.level ? 'here' : i < fc.level ? 'done' : '' }, r)))),
    h('div', { class: 'act-grid' }, acts.map((x) => tile(x.label, x.detail ?? null, x.id === 'quit' || x.id === 'abdicate' ? I.close : ic, x.id === 'quit' || x.id === 'abdicate' ? 'var(--tomato-d)' : col, () => {
      if (x.id === 'quit') return confirmRisky(`Leave your ${d.name.toLowerCase()} career?`, () => act(() => fameAction(s, p, 'quit')));
      if (x.id === 'abdicate') return confirmRisky('Give up your royal title for good?', () => act(() => fameAction(s, p, 'abdicate')));
      if (x.id === 'tryout') return playMinigame('penalty', (score) => act(() => fameAction(s, p, 'tryout', score)));
      if (x.id === 'debate') return playMinigame('debate', (score) => act(() => fameAction(s, p, 'debate', score)));
      if (x.id === 'policy') return modal({ title: 'Champion a policy', icon: I.ballot, iconColour: '#3B5174', body: h('div', { class: 'list' }, POLICIES.map((pol) => h('button', { class: 'list-item', onclick: () => { document.querySelectorAll('.modal-wrap').forEach((w) => w.remove()); act(() => fameAction(s, p, 'policy', pol.id)); } }, ti(I.ballot, '#3B5174', 's'), h('span', { class: 'li-main' }, h('strong', null, pol.name)), svg(I.next)))), actions: [{ label: 'Close' }] });
      act(() => fameAction(s, p, x.id));
    }, { locked: x.locked ?? false, danger: x.id === 'quit' }))),
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.book, col), h('h3', null, fc.kind === 'politician' ? 'Policy record' : fc.kind === 'athlete' ? 'Seasons' : 'Body of work')),
      fc.works.length ? h('div', { class: 'table-wrap' }, h('table', { class: 'table' }, h('thead', null, h('tr', null, h('th', null, 'Year'), h('th', null, 'Title'), h('th', null, fc.kind === 'politician' ? 'Approval' : 'Score'), h('th', null, 'Earned'))), h('tbody', null, [...fc.works].reverse().slice(0, 30).map((w) => h('tr', null, h('td', null, String(w.y)), h('td', null, w.name), h('td', null, String(w.score)), h('td', { class: 'pos' }, w.earned ? money(s, w.earned) : '—')))))) : h('p', { class: 'muted' }, 'Nothing yet — get to work!')));
}

// ------------------------------------------------------------ prison
function prisonTab(): HTMLElement {
  const s = S(); const p = P();
  const pr = p.justice.prison!;
  const items: [string, string, string, string][] = [['behave', 'Behave well', I.halo, 'var(--mint-d)'], ['workout', 'Work out in the yard', I.dumbbell, 'var(--amber-d)'], ['library', 'Prison library', I.book, 'var(--sky-d)'], ['study', 'Study for a diploma', I.cap, 'var(--sky-d)'], ['job', 'Kitchen shifts', I.chef, 'var(--coral)'], ['parole', 'Apply for parole', I.key, 'var(--teal-d)'], ['appeal', 'Appeal conviction', I.gavel, '#3B5174'], ['riot', 'Start a riot', I.fire, 'var(--tomato-d)']];
  return h('div', { class: 'stack' },
    h('div', { class: 'feature' }, art(placeArt('prison')),
      h('div', { class: 'f-body' }, h('h2', null, pr.facility), h('p', { class: 'muted' }, `Convicted of ${pr.crime.toLowerCase()}`),
        h('div', { class: 'big-stat' }, `${pr.served}/${pr.sentence}`, h('small', null, 'years served')),
        h('div', { class: 'row' }, bar((pr.served / Math.max(1, pr.sentence)) * 100, { label: 'Sentence served', tone: 'mid' })),
        meter('Behaviour', pr.behaviour, I.halo, 'var(--mint-d)'))),
    h('button', { type: 'button', class: 'shift-panel', 'data-act': 'prisonday', onclick: () => playShift('prison') }, h('span', { class: 'sp-emo' }, '🔒'), h('span', { class: 'sp-body' }, h('b', null, s.shift?.kind === 'prison' ? 'Continue the day' : 'Live a day inside'), h('small', null, prisonDayLock(s, p) ?? `Respect ${pr.respect ?? 30}/100${pr.gang ? ' · in a gang' : ''}`)), h('span', { class: 'sp-go' }, '›')),
    h('div', { class: 'act-grid' }, items.map(([id, label, ic, c]) => tile(label, null, ic, c, () => act(() => prisonAction(s, p, id)), { danger: id === 'riot' })),
      tile('Attempt an escape', 'Maze mini-game — adds years if caught', I.forward, 'var(--tomato-d)', () => confirmRisky('Escape attempts add years if they fail. Try anyway?', () => playMinigame('maze', (score) => act(() => attemptEscape(s, p, score)))), { danger: true, locked: s.yearUse['escape'] ? 'Security is too tight this year.' : false })));
}
