// Education, careers, special careers and prison.
import type { Person } from '../../engine/types.js';
import { ageOf, money, fullName, relLabel } from '../../engine/core.js';
import { enrollmentName, gradeLabel, degreeText, universityOptions, tradeOptions, gradOptions, enroll, dropOut, studyHarder, type EnrolOption } from '../../engine/education.js';
import { listings, applyForJob, jobTitle, workHarder, askRaise, askPromotion, quitJob, retire, hireChance, investigateCase, type Listing } from '../../engine/career.js';
import { fameActions, fameAction, FAME, POLICIES } from '../../engine/fame.js';
import { prisonAction, attemptEscape } from '../../engine/justice.js';
import { track, FAMILIES } from '../../content/careers.js';
import { CLUBS } from '../../content/education.js';
import { reqText } from '../../engine/education.js';
import { h, bar, btn, svg } from '../dom.js';
import { I } from '../icons.js';
import { app, S, P, act, modal, go, confirmRisky } from '../app.js';
import { playMinigame } from '../minigames.js';
import { avatarSvg } from '../avatar.js';
import { diminish } from '../../engine/core.js';

function tabs(screen: string, items: [string, string][], def: string): [HTMLElement, string] {
  const cur = app.tab[screen] ?? def;
  return [h('div', { class: 'tabs', role: 'tablist' }, items.map(([id, label]) => h('button', { class: `tab ${cur === id ? 'active' : ''}`, role: 'tab', 'aria-selected': String(cur === id), onclick: () => go(screen, id) }, label))), cur];
}

export function occupationScreen(): HTMLElement {
  const p = P();
  const items: [string, string][] = [['school', 'Education'], ['career', 'Career'], ['jobs', 'Job board'], ['special', 'Special careers']];
  if (p.justice.prison) items.unshift(['prison', 'Prison']);
  const [bar0, cur] = tabs('work', items, p.justice.prison ? 'prison' : p.edu.current && ageOf(S(), p) < 18 ? 'school' : p.job ? 'career' : p.fameCareer ? 'special' : ageOf(S(), p) < 18 ? 'school' : 'jobs');
  const body = cur === 'school' ? schoolTab() : cur === 'career' ? careerTab() : cur === 'jobs' ? jobBoard() : cur === 'special' ? specialTab() : prisonTab();
  return h('div', { class: 'screen' }, h('h1', null, 'Occupation'), bar0, body);
}

// ------------------------------------------------------------ education
function schoolTab(): HTMLElement {
  const s = S();
  const p = P();
  const e = p.edu.current;
  const age = ageOf(s, p);
  const cards: HTMLElement[] = [];
  if (e) {
    const n = s.yearUse['study'] ?? 0;
    cards.push(h('div', { class: 'card' },
      h('div', { class: 'card-title' }, svg(I.school), h('div', null, h('h3', null, enrollmentName(e)), h('p', { class: 'muted' }, `${e.school} · Year ${Math.min(e.length, e.done + 1)} of ${e.length}${e.loan ? ` · Student loan ${money(s, e.loan)}` : ''}${e.scholarship ? ' · Scholarship' : ''}`))),
      h('div', { class: 'stat-row' }, h('span', { class: 'stat-name' }, 'Grades'), bar(e.perf, { label: 'Grades' }), h('span', { class: 'stat-val' }, gradeLabel(e.perf))),
      h('div', { class: 'actions' },
        btn('Study harder', () => { s.yearUse['study'] = n + 1; act(() => studyHarder(s, p, diminish(n + 1))); }, { icon: svg(I.life) }),
        btn('Sit a practice exam', () => { s.yearUse['exam'] = (s.yearUse['exam'] ?? 0) + 1; playMinigame('exam', (score) => act(() => { const g = Math.round((score - 0.45) * 20); e.perf = Math.max(0, Math.min(100, e.perf + g)); if (score >= 1) p.flags.examPerfect = (p.flags.examPerfect ?? 0) + 1; return { text: `I scored ${Math.round(score * 100)}% on a practice exam. ${g >= 0 ? 'My grades went up.' : 'My grades slipped.'}`, tone: g >= 0 ? 'good' : 'bad' }; })); }, { icon: svg(I.check), disabled: (s.yearUse['exam'] ?? 0) >= 2 ? 'Two practice exams a year is enough.' : false }),
        btn('Skip class', () => act(() => { e.perf = Math.max(0, e.perf - 6); p.stats.happiness = Math.min(100, p.stats.happiness + 3); return 'I skipped class and hung out instead. Fun, but my grades will suffer.'; }), { icon: svg(I.coffee), disabled: age < 8 ? 'Too young.' : false }),
        e.kind !== 'primary' ? btn('Join a club', () => clubPicker(), { icon: svg(I.star), disabled: e.clubs.length >= 3 ? 'You are already in three clubs.' : false }) : null,
        btn('Drop out', () => confirmRisky('Dropping out could limit your future options.', () => act(() => dropOut(s, p))), { cls: 'danger', disabled: (e.kind === 'primary' || e.kind === 'secondary') && age < 16 ? 'You must stay in school until 16.' : false })),
      e.clubs.length ? h('p', { class: 'muted' }, 'Clubs: ' + e.clubs.map((c) => CLUBS.find((x) => x.id === c)?.name ?? c).join(', ')) : null));
  } else if (age < 5) {
    cards.push(h('div', { class: 'card empty' }, svg(I.baby), h('p', null, 'School starts at age 5.')));
  }
  cards.push(h('div', { class: 'card' }, h('h3', null, 'Qualifications'), p.edu.degrees.length ? h('ul', { class: 'plain' }, p.edu.degrees.map((d) => h('li', null, h('strong', null, degreeText(d)), ` — ${d.school}, ${d.year} · GPA ${(d.gpa / 100).toFixed(2)}${d.honors ? ' · Honours' : ''}`))) : h('p', { class: 'muted' }, 'No qualifications yet.')));
  if (age >= 16) {
    cards.push(enrolList('University', universityOptions(s, p)));
    cards.push(enrolList('College & vocational training', tradeOptions(s, p)));
    if (p.edu.degrees.some((d) => d.kind === 'bachelor')) cards.push(enrolList('Graduate school', gradOptions(s, p)));
  }
  return h('div', { class: 'stack' }, cards);
}

function clubPicker(): void {
  const s = S(); const p = P(); const e = p.edu.current!;
  modal({ title: 'Join a club', body: h('div', { class: 'list' }, CLUBS.filter((c) => !e.clubs.includes(c.id)).map((c) => btn(c.name, () => act(() => { e.clubs.push(c.id); const k = c.stat; if (k === 'smarts' || k === 'happiness') p.stats[k] = Math.min(100, p.stats[k] + 3); else (p.ext as unknown as Record<string, number>)[k] = Math.min(100, ((p.ext as unknown as Record<string, number>)[k] ?? 0) + 4); void s; return `I joined the ${c.name}.`; }), { cls: 'list-item' }))), actions: [{ label: 'Close' }] });
}

function enrolList(title: string, opts: EnrolOption[]): HTMLElement {
  const s = S(); const p = P();
  const q = app.query['enrol:' + title] ?? '';
  const filtered = opts.filter((o) => !q || o.label.toLowerCase().includes(q.toLowerCase()));
  const input = h('input', { type: 'search', placeholder: 'Search programmes…', value: q, 'aria-label': 'Search ' + title, oninput: (e: Event) => { app.query['enrol:' + title] = (e.target as HTMLInputElement).value; app.render(); setTimeout(() => (document.querySelector(`[aria-label="Search ${title}"]`) as HTMLInputElement | null)?.focus(), 0); } });
  return h('details', { class: 'card collapsible', open: !!q },
    h('summary', null, h('h3', null, title), h('span', { class: 'muted' }, `${opts.filter((o) => !o.locked).length} available`)),
    input,
    h('div', { class: 'list' }, filtered.map((o) => h('button', { class: `list-item ${o.locked ? 'locked' : ''}`, title: o.locked ?? '', onclick: () => {
      if (o.locked) { modal({ title: o.label, body: o.locked, icon: I.lock }); return; }
      modal({ title: o.label, body: h('div', null, h('p', null, `${o.detail}. Tuition: ${money(s, o.cost)} per year (${o.years} years).`), h('p', { class: 'muted' }, 'How will you pay?')),
        actions: [
          { label: 'Ask my parents', onClick: () => act(() => enroll(s, p, o.id, 'parents')) },
          { label: 'Apply for a scholarship', onClick: () => act(() => enroll(s, p, o.id, 'scholarship')) },
          { label: 'Student loan', onClick: () => act(() => enroll(s, p, o.id, 'loan')) },
          { label: `Pay ${money(s, o.cost * o.years)} myself`, ...(p.cash < o.cost * o.years ? { locked: 'Not enough cash.' } : {}), onClick: () => act(() => enroll(s, p, o.id, 'cash')) },
        ] });
    } }, h('span', { class: 'li-main' }, h('strong', null, o.label), h('small', null, o.locked ?? `${o.detail} · ${money(s, o.cost)}/yr`)), o.locked ? svg(I.lock) : svg(I.forward)))));
}

// ------------------------------------------------------------ career
function careerTab(): HTMLElement {
  const s = S(); const p = P();
  const j = p.job;
  if (!j) return h('div', { class: 'card empty' }, svg(I.work), h('p', null, p.flags.retired ? 'You are retired. Enjoy it!' : 'You are not employed.'), ageOf(s, p) >= 13 ? btn('Browse the job board', () => go('work', 'jobs'), { cls: 'primary' }) : null, pastJobs(p));
  const tr = track(j.trackId);
  const boss = j.bossId ? s.people[j.bossId] : undefined;
  const n = s.yearUse['work'] ?? 0;
  const coworkers = Object.entries(p.rels).filter(([, r]) => r.kind === 'coworker' || r.kind === 'boss');
  return h('div', { class: 'stack' },
    h('div', { class: 'card' },
      h('div', { class: 'card-title' }, svg(I.work), h('div', null, h('h3', null, jobTitle(p)), h('p', { class: 'muted' }, `${j.employer} · ${FAMILIES[tr.family]} · ${j.hours} hrs/week`))),
      h('dl', { class: 'facts' },
        h('dt', null, 'Salary'), h('dd', null, `${money(s, j.salary)} / year`),
        h('dt', null, 'Time in role'), h('dd', null, `${j.years} yr (${j.totalYears} yr in this field)`),
        h('dt', null, 'Next step'), h('dd', null, tr.levels[j.level + 1] ? `${tr.levels[j.level + 1]!.title} (typically after ${tr.promoYears} yrs)` : 'Top of the ladder'),
        h('dt', null, 'Career ladder'), h('dd', null, h('ol', { class: 'ladder' }, tr.levels.map((l, i) => h('li', { class: i === j.level ? 'here' : i < j.level ? 'done' : '' }, l.title))))),
      h('div', { class: 'stat-row' }, h('span', { class: 'stat-name' }, 'Performance'), bar(j.perf, { label: 'Performance' }), h('span', { class: 'stat-val' }, String(j.perf))),
      h('div', { class: 'actions' },
        btn('Work harder', () => { s.yearUse['work'] = n + 1; act(() => workHarder(s, p, diminish(n + 1))); }, { icon: svg(I.bolt) }),
        btn('Ask for a raise', () => modal({ title: 'Ask for a raise', body: 'Negotiate with your boss, or just ask.', actions: [{ label: 'Negotiate', cls: 'primary', onClick: () => playMinigame('negotiation', (score) => act(() => askRaise(s, p, score))) }, { label: 'Just ask', onClick: () => act(() => askRaise(s, p)) }, { label: 'Cancel' }] }), { icon: svg(I.wallet), disabled: s.yearUse['raise'] ? 'Already asked this year.' : false }),
        ['safety', 'law'].includes(tr.family) ? btn('Investigate a case', () => playMinigame('detective', (score) => act(() => investigateCase(s, p, score))), { icon: svg(I.search), disabled: (s.yearUse['case'] ?? 0) >= 2 ? 'Enough cases this year.' : false }) : null,
        btn('Ask for a promotion', () => act(() => askPromotion(s, p)), { icon: svg(I.star), disabled: s.yearUse['promo'] ? 'Already asked this year.' : j.level >= tr.levels.length - 1 ? 'Already at the top.' : false }),
        btn('Professional training', () => act(() => { const c = Math.round(j.salary * 0.03); s.yearUse['training'] = 1; if (p.cash < c) return `Training costs ${money(s, c)}.`; p.cash -= c; s.ledger.push({ y: s.year, amt: -c, cat: 'Education', d: 'Professional training' }); j.perf = Math.min(100, j.perf + 8); p.stats.smarts = Math.min(100, p.stats.smarts + 1); return 'I completed a professional development course.'; }), { icon: svg(I.school), disabled: s.yearUse['training'] ? 'Once a year.' : false }),
        btn('Quit', () => confirmRisky(`Resign from your job as ${jobTitle(p)}?`, () => act(() => quitJob(s, p))), { cls: 'danger' }),
        btn('Retire', () => confirmRisky('Retire and start drawing your pension?', () => act(() => retire(s, p))), { disabled: ageOf(s, p) < 50 ? 'Available from 50 (with reduced pension before state retirement age).' : false }))),
    h('div', { class: 'card' }, h('h3', null, 'Colleagues'), coworkers.length ? h('div', { class: 'people-row' }, coworkers.map(([id, r]) => { const o = s.people[id]; return o ? h('button', { class: 'mini-person', onclick: () => { app.profileId = id; go('people'); } }, h('span', { class: 'portrait sm', html: avatarSvg(o, ageOf(s, o), { size: 44 }) }), h('span', null, o.first), h('small', null, relLabel(p, o, r.kind))) : null; })) : h('p', { class: 'muted' }, 'You work alone.'), boss ? h('p', { class: 'muted' }, `Your manager is ${fullName(boss)}.`) : null),
    pastJobs(p));
}

function pastJobs(p: Person): HTMLElement {
  return h('div', { class: 'card' }, h('h3', null, 'Work history'), p.jobs.length ? h('ul', { class: 'plain' }, [...p.jobs].reverse().map((j) => h('li', null, h('strong', null, j.title), ` — ${j.employer} (${j.from}–${j.to}) · ${j.reason}`))) : h('p', { class: 'muted' }, 'No previous jobs.'));
}

function jobBoard(): HTMLElement {
  const s = S(); const p = P();
  if (ageOf(s, p) < 13) return h('div', { class: 'card empty' }, svg(I.work), h('p', null, 'Part-time jobs become available at 13.'));
  const all = listings(s, p);
  const q = (app.query.jobs ?? '').toLowerCase();
  const fam = app.query.jobFam ?? '';
  const onlyOpen = app.query.jobOpen !== '0';
  const list = all.filter((l) => (!q || l.title.toLowerCase().includes(q) || track(l.trackId).name.toLowerCase().includes(q)) && (!fam || l.family === fam) && (!onlyOpen || !l.locked));
  const sort = app.query.jobSort ?? 'salary';
  list.sort((a, b) => (sort === 'salary' ? b.salary - a.salary : a.title.localeCompare(b.title)));
  const search = h('input', { type: 'search', id: 'job-search', placeholder: 'Search jobs…', value: app.query.jobs ?? '', 'aria-label': 'Search jobs', oninput: (e: Event) => { app.query.jobs = (e.target as HTMLInputElement).value; app.render(); setTimeout(() => { const el = document.getElementById('job-search') as HTMLInputElement | null; el?.focus(); el?.setSelectionRange(el.value.length, el.value.length); }, 0); } });
  const famSel = h('select', { 'aria-label': 'Industry', onchange: (e: Event) => { app.query.jobFam = (e.target as HTMLSelectElement).value; app.render(); } }, h('option', { value: '' }, 'All industries'), Object.entries(FAMILIES).map(([k, v]) => h('option', { value: k, selected: fam === k }, v)));
  const sortSel = h('select', { 'aria-label': 'Sort', onchange: (e: Event) => { app.query.jobSort = (e.target as HTMLSelectElement).value; app.render(); } }, h('option', { value: 'salary', selected: sort === 'salary' }, 'Highest salary'), h('option', { value: 'title', selected: sort === 'title' }, 'A–Z'));
  const openChk = h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: onlyOpen, onchange: (e: Event) => { app.query.jobOpen = (e.target as HTMLInputElement).checked ? '1' : '0'; app.render(); } }), 'Only jobs I qualify for');
  return h('div', { class: 'stack' },
    h('div', { class: 'toolbar' }, search, famSel, sortSel, openChk),
    h('p', { class: 'muted' }, `${list.length} of ${all.length} positions shown · ${all.filter((l) => !l.locked).length} you qualify for`),
    h('div', { class: 'list' }, list.map((l) => jobItem(l))));
}

function jobItem(l: Listing): HTMLElement {
  const s = S(); const p = P();
  const tr = track(l.trackId);
  return h('button', { class: `list-item ${l.locked ? 'locked' : ''}`, onclick: () => {
    const chance = l.locked ? 0 : Math.round(hireChance(s, p, tr, l.level) * 100);
    modal({ title: l.title, icon: I.work, wide: true,
      body: h('div', null,
        h('p', { class: 'muted' }, `${l.employer} · ${FAMILIES[l.family]}`),
        h('dl', { class: 'facts' },
          h('dt', null, 'Salary'), h('dd', null, `${money(s, l.salary)} / year`),
          h('dt', null, 'Hours'), h('dd', null, `${l.hours} per week${l.partTime ? ' (part-time)' : ''}`),
          h('dt', null, 'Requirements'), h('dd', null, reqText(tr.req) + (tr.smarts ? ` · smarts ${tr.smarts}+` : '') + (tr.fitness ? ` · fitness ${tr.fitness}+` : '') + (tr.looks ? ` · looks ${tr.looks}+` : '') + (tr.minAge > 18 ? ` · age ${tr.minAge}+` : '')),
          h('dt', null, 'Career path'), h('dd', null, tr.levels.map((x) => x.title).join(' → ')),
          h('dt', null, 'Stress'), h('dd', null, '●'.repeat(Math.ceil(tr.stress / 2)) + '○'.repeat(5 - Math.ceil(tr.stress / 2))),
          tr.risk ? [h('dt', null, 'Hazards'), h('dd', null, 'This job carries a risk of workplace injury.')] : null),
        l.locked ? h('p', { class: 'locked-note' }, svg(I.lock), l.locked) : h('p', null, `Estimated hiring chance: ${chance}%. Preparing for the interview can improve your odds.`)),
      actions: l.locked ? [{ label: 'Close' }] : [
        { label: 'Prepare & interview', cls: 'primary', onClick: () => playMinigame('interview', (score) => act(() => { const r = applyForJob(s, p, l.trackId, score); return { text: r.text, tone: r.ok ? 'big' : 'bad' }; }, { icon: I.work })) },
        { label: 'Just apply', onClick: () => act(() => { const r = applyForJob(s, p, l.trackId); return { text: r.text, tone: r.ok ? 'big' : 'bad' }; }, { icon: I.work }) },
      ] });
  } }, h('span', { class: 'li-main' }, h('strong', null, l.title), h('small', null, l.locked ?? `${tr.name} · ${l.employer}`)), h('span', { class: 'li-side' }, money(s, l.salary)), l.locked ? svg(I.lock) : null);
}

// ------------------------------------------------------------ special careers
function specialTab(): HTMLElement {
  const s = S(); const p = P();
  const fc = p.fameCareer;
  if (!fc) {
    return h('div', { class: 'stack' }, h('p', { class: 'muted' }, 'Special careers have their own gameplay. Start one from here or from Activities.'),
      h('div', { class: 'grid3' }, (Object.keys(FAME) as (keyof typeof FAME)[]).filter((k) => k !== 'royal').map((k) => h('div', { class: 'card' }, svg(k === 'actor' ? I.mask : k === 'musician' ? I.music : k === 'athlete' ? I.ball : k === 'politician' ? I.ballot : I.video), h('h3', null, FAME[k].name), h('p', { class: 'muted' }, FAME[k].blurb), btn('Learn more', () => go('activities', 'Special Careers'))))));
  }
  const d = FAME[fc.kind];
  const acts = fameActions(s, p);
  const stat2 = fc.kind === 'royal' ? `Approval ${fc.extra.approval ?? 60}%` : fc.kind === 'politician' ? `Approval ${fc.extra.approval ?? 50}% · Party: ${fc.extra.party}` : `${fc.fans.toLocaleString()} ${fc.kind === 'creator' ? 'followers' : 'fans'}`;
  return h('div', { class: 'stack' },
    h('div', { class: 'card' }, h('div', { class: 'card-title' }, svg(fc.kind === 'actor' ? I.mask : fc.kind === 'musician' ? I.music : fc.kind === 'athlete' ? I.ball : fc.kind === 'politician' ? I.ballot : fc.kind === 'royal' ? I.crown : I.video), h('div', null, h('h3', null, fc.title), h('p', { class: 'muted' }, `${d.name}${fc.extra.sport ? ' · ' + fc.extra.sport : ''}${fc.extra.genre ? ' · ' + fc.extra.genre : ''}${fc.extra.niche ? ' · ' + fc.extra.niche : ''}${fc.extra.team ? ' · ' + fc.extra.team : ''}${fc.extra.label ? ' · ' + fc.extra.label : ''} · ${stat2}`))),
      h('div', { class: 'stat-row' }, h('span', { class: 'stat-name' }, fc.kind === 'politician' || fc.kind === 'royal' ? 'Approval' : 'Skill'), bar(fc.kind === 'politician' || fc.kind === 'royal' ? Number(fc.extra.approval ?? 50) : fc.skill), h('span', { class: 'stat-val' }, String(fc.kind === 'politician' || fc.kind === 'royal' ? fc.extra.approval : fc.skill))),
      h('ol', { class: 'ladder' }, d.ranks.map((r, i) => h('li', { class: i === fc.level ? 'here' : i < fc.level ? 'done' : '' }, r))),
      h('div', { class: 'actions' }, acts.map((a) => btn(a.label + (a.detail ? ` · ${a.detail}` : ''), () => {
        if (a.id === 'quit') return confirmRisky(`Leave your ${d.name.toLowerCase()} career?`, () => act(() => fameAction(s, p, 'quit')));
        if (a.id === 'abdicate') return confirmRisky('Give up your royal title for good?', () => act(() => fameAction(s, p, 'abdicate')));
        if (a.id === 'tryout') return playMinigame('penalty', (score) => act(() => fameAction(s, p, 'tryout', score)));
        if (a.id === 'debate') return playMinigame('debate', (score) => act(() => fameAction(s, p, 'debate', score)));
        if (a.id === 'policy') return modal({ title: 'Champion a policy', body: h('div', { class: 'list' }, POLICIES.map((pol) => btn(pol.name, () => act(() => fameAction(s, p, 'policy', pol.id)), { cls: 'list-item' }))), actions: [{ label: 'Close' }] });
        act(() => fameAction(s, p, a.id));
      }, { disabled: a.locked ?? false, cls: a.id === 'quit' ? 'danger' : '' })))),
    h('div', { class: 'card' }, h('h3', null, fc.kind === 'politician' ? 'Policy record' : fc.kind === 'athlete' ? 'Seasons' : 'Body of work'),
      fc.works.length ? h('table', { class: 'table' }, h('thead', null, h('tr', null, h('th', null, 'Year'), h('th', null, 'Title'), h('th', null, fc.kind === 'politician' ? 'Approval' : 'Score'), h('th', null, 'Earned'))), h('tbody', null, [...fc.works].reverse().slice(0, 30).map((w) => h('tr', null, h('td', null, String(w.y)), h('td', null, w.name), h('td', null, String(w.score)), h('td', null, w.earned ? money(s, w.earned) : '—'))))) : h('p', { class: 'muted' }, 'Nothing yet — get to work!')));
}

// ------------------------------------------------------------ prison
function prisonTab(): HTMLElement {
  const s = S(); const p = P();
  const pr = p.justice.prison!;
  const items: [string, string][] = [['behave', 'Behave well'], ['workout', 'Work out in the yard'], ['library', 'Visit the prison library'], ['study', 'Study for a diploma'], ['job', 'Work in the kitchen'], ['parole', 'Apply for parole'], ['appeal', 'Appeal your conviction'], ['riot', 'Start a riot']];
  return h('div', { class: 'stack' },
    h('div', { class: 'card' }, h('div', { class: 'card-title' }, svg(I.gavel), h('div', null, h('h3', null, pr.facility), h('p', { class: 'muted' }, `Convicted of ${pr.crime.toLowerCase()} · served ${pr.served} of ${pr.sentence} years`))),
      h('div', { class: 'stat-row' }, h('span', { class: 'stat-name' }, 'Behaviour'), bar(pr.behaviour), h('span', { class: 'stat-val' }, String(pr.behaviour))),
      h('div', { class: 'actions' }, items.map(([id, label]) => btn(label, () => act(() => prisonAction(s, p, id)), { cls: id === 'riot' ? 'danger' : '' })),
        btn('Attempt an escape', () => confirmRisky('Escape attempts add years if they fail. Try anyway?', () => playMinigame('maze', (score) => act(() => attemptEscape(s, p, score)))), { cls: 'danger', disabled: s.yearUse['escape'] ? 'Security is too tight this year.' : false }))));
}
