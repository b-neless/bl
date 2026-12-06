// Sixteen more original mini-games. Each: instructions, keyboard + mouse, returns 0..1.
import { price, pay, money } from '../engine/core.js';
import { h, btn, clear } from './dom.js';
import { S, P, sfx, act } from './app.js';

type Finish = (s: number) => void;
type Game = (a: HTMLElement, finish: Finish) => () => void;

function onKey(fn: (e: KeyboardEvent) => void): () => void {
  const handler = (e: KeyboardEvent) => fn(e);
  window.addEventListener('keydown', handler, true);
  return () => window.removeEventListener('keydown', handler, true);
}
const shuffle = <T>(a: T[]): T[] => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!]; } return a; };
const pick = <T>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)]!;
function timerBar(seconds: number, onEnd: () => void): { el: HTMLElement; stop: () => void } {
  const el = h('div', { class: 'timer' }, h('div', { class: 'timer-fill' }));
  let left = seconds;
  const iv = setInterval(() => { left -= 0.1; (el.firstChild as HTMLElement).style.width = `${Math.max(0, left / seconds) * 100}%`; if (left <= 0) { clearInterval(iv); onEnd(); } }, 100);
  return { el, stop: () => clearInterval(iv) };
}

// ------------------------------------------------------------ penalty shoot-out
const penalty: Game = (a, finish) => {
  let shot = 0; let goals = 0; let aim = 1; let busy = false;
  const status = h('p', { class: 'mg-status' }, 'Five penalties. Choose a corner (← ↑ → or click), then shoot. The keeper guesses a side.');
  const goal = h('div', { class: 'goalmouth' }, ...['Left', 'Centre', 'Right'].map((l, i) => h('button', { class: 'gcell', 'aria-label': 'Aim ' + l, onclick: () => { aim = i; draw(); } }, l)));
  const draw = () => [...goal.children].forEach((c, i) => c.classList.toggle('aim', i === aim));
  const shoot = () => {
    if (busy) return; busy = true;
    const keeper = Math.random() < 0.45 ? aim : pick([0, 1, 2].filter((x) => x !== aim));
    const miss = Math.random() < (aim === 1 ? 0.03 : 0.12);
    shot++;
    const scored = !miss && keeper !== aim;
    if (scored) goals++;
    goal.children[keeper]!.classList.add('keeper');
    sfx(scored ? 'tick' : 'error');
    status.textContent = `Penalty ${shot}: ${miss ? 'off the post!' : scored ? 'GOAL!' : 'saved by the keeper.'} (${goals}/${shot})`;
    setTimeout(() => { goal.children[keeper]!.classList.remove('keeper'); busy = false; if (shot >= 5) finish(goals / 5); }, 700);
  };
  a.append(status, goal, btn('Shoot!', shoot, { cls: 'primary big', kbd: 'Space' }));
  draw();
  return onKey((e) => { if (e.key === 'ArrowLeft') aim = 0; else if (e.key === 'ArrowUp') aim = 1; else if (e.key === 'ArrowRight') aim = 2; else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); shoot(); return; } else return; e.preventDefault(); draw(); });
};

// ------------------------------------------------------------ rhythm
const rhythm: Game = (a, finish) => {
  const beats = 12; const period = 650; let i = 0; const scores: number[] = []; let lastBeat = 0;
  const pulse = h('div', { class: 'pulse' });
  const status = h('p', { class: 'mg-status' }, 'Press Space (or tap the circle) exactly when it flashes. 12 beats.');
  a.append(status, pulse);
  const iv = setInterval(() => {
    if (i >= beats) { clearInterval(iv); setTimeout(() => finish(scores.reduce((x, y) => x + y, 0) / beats), 300); return; }
    lastBeat = performance.now(); i++; pulse.classList.remove('beat'); void pulse.offsetWidth; pulse.classList.add('beat'); sfx('tick');
  }, period);
  const hit = () => {
    const d = Math.abs(performance.now() - lastBeat);
    const off = Math.min(d, period - d);
    const sc = off < 70 ? 1 : off < 140 ? 0.6 : off < 220 ? 0.25 : 0;
    if (scores.length < i) scores.push(sc);
    status.textContent = sc >= 1 ? 'Perfect!' : sc >= 0.6 ? 'Good' : sc > 0 ? 'Off-beat' : 'Miss';
  };
  pulse.addEventListener('click', hit);
  const off = onKey((e) => { if (e.key === ' ') { e.preventDefault(); e.stopPropagation(); hit(); } });
  return () => { clearInterval(iv); off(); };
};

// ------------------------------------------------------------ cooking (order the steps)
const RECIPES: [string, string[]][] = [
  ['Pancakes', ['Whisk flour, eggs and milk', 'Rest the batter', 'Heat a buttered pan', 'Pour a ladle of batter', 'Flip when bubbles appear', 'Serve with lemon']],
  ['Tomato pasta', ['Boil salted water', 'Soften garlic in olive oil', 'Add chopped tomatoes', 'Simmer the sauce', 'Cook the pasta', 'Toss pasta in the sauce']],
  ['Vegetable curry', ['Fry onions until golden', 'Add spices', 'Add vegetables', 'Pour in coconut milk', 'Simmer until tender', 'Finish with coriander']],
  ['Bread loaf', ['Mix flour, yeast, salt and water', 'Knead the dough', 'Leave to rise', 'Shape the loaf', 'Prove again', 'Bake until hollow-sounding']],
];
const cooking: Game = (a, finish) => {
  const [name, steps] = pick(RECIPES);
  const order: number[] = [];
  const status = h('p', { class: 'mg-status' }, `Make ${name}: click the steps in the right order before time runs out.`);
  const t = timerBar(40, () => done());
  const list = h('div', { class: 'answers' });
  const shuffled = shuffle(steps.map((s, i) => ({ s, i })));
  const render = () => { clear(list); shuffled.forEach((x, k) => { if (!order.includes(x.i)) list.appendChild(btn(x.s, () => choose(x.i), { kbd: String(k + 1) })); }); };
  const done = () => { t.stop(); let correct = 0; order.forEach((v, k) => { if (v === k) correct++; }); finish(correct / steps.length); };
  const choose = (i: number) => { order.push(i); sfx(i === order.length - 1 ? 'tick' : 'error'); if (order.length >= steps.length) done(); else render(); };
  a.append(status, t.el, list);
  render();
  const off = onKey((e) => { const n = Number(e.key); if (n >= 1 && n <= shuffled.length) { const x = shuffled[n - 1]!; if (!order.includes(x.i)) { e.preventDefault(); e.stopPropagation(); choose(x.i); } } });
  return () => { t.stop(); off(); };
};

// ------------------------------------------------------------ typing / coding
const WORDS = 'function return const array object string number loop render deploy commit merge branch server client pixel vector shader cache query index module export import async await promise event button layout cursor buffer thread socket'.split(' ');
const typing: Game = (a, finish) => {
  let typed = 0; let errors = 0;
  const target = h('p', { class: 'q mono' });
  const input = h('input', { type: 'text', 'aria-label': 'Type the word', autocomplete: 'off', spellcheck: 'false' }) as HTMLInputElement;
  let word = pick(WORDS);
  target.textContent = word;
  const t = timerBar(30, () => { finish(Math.min(1, typed / 18) * Math.max(0.3, 1 - errors * 0.05)); });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (input.value.trim() === word) { typed++; sfx('tick'); } else { errors++; sfx('error'); }
      input.value = ''; word = pick(WORDS); target.textContent = word;
    }
  });
  a.append(h('p', null, 'Type each word and press Space or Enter. 30 seconds — aim for 18 words.'), t.el, target, input);
  setTimeout(() => input.focus(), 50);
  return () => t.stop();
};

// ------------------------------------------------------------ negotiation
const negotiation: Game = (a, finish) => {
  const reserve = 0.55 + Math.random() * 0.4;   // hidden: best the other side will accept (0..1 of the range)
  let round = 0; let lastOffer = 0.3; let patience = 3;
  const status = h('p', { class: 'mg-status' }, 'Make offers. Ask too much and they may walk away; too little and you leave money on the table. 4 rounds.');
  const log0 = h('ul', { class: 'plain' });
  const opts = [0.95, 0.85, 0.75, 0.65, 0.5];
  const row = h('div', { class: 'actions' }, opts.map((o) => btn(['Ask for the top', 'Ask high', 'Ask fair', 'Ask modest', 'Ask low'][opts.indexOf(o)]!, () => offer(o))));
  const offer = (o: number) => {
    round++;
    if (o <= reserve) { status.textContent = 'Deal agreed!'; sfx('win'); setTimeout(() => finish(Math.min(1, o / reserve * 0.9 + 0.1 * (o >= reserve - 0.05 ? 1 : 0))), 500); return; }
    patience -= o - reserve > 0.2 ? 2 : 1;
    const counter = reserve - Math.random() * 0.1;
    log0.appendChild(h('li', null, `You asked for ${Math.round(o * 100)}%. They countered with ${Math.round(Math.max(lastOffer, counter) * 100)}%.`));
    lastOffer = Math.max(lastOffer, counter);
    if (patience <= 0) { status.textContent = 'They walked away — you settled for their last counter-offer.'; setTimeout(() => finish(lastOffer * 0.85), 700); return; }
    if (round >= 4) { status.textContent = 'Final round — you accepted their counter-offer.'; setTimeout(() => finish(lastOffer), 700); }
  };
  a.append(status, row, log0);
  return () => {};
};

// ------------------------------------------------------------ quiz-style games with their own content
interface Q { q: string; options: string[]; answer: number }
function quiz(a: HTMLElement, finish: Finish, qs: Q[], seconds: number, intro: string): () => void {
  let i = 0; let correct = 0;
  const box = h('div', { class: 'quiz' });
  const t = timerBar(seconds, () => finish(correct / qs.length));
  a.append(h('p', null, intro), t.el, box);
  const render = () => { clear(box); const q = qs[i]!; box.append(h('p', { class: 'q' }, `${i + 1}/${qs.length}: ${q.q}`), h('div', { class: 'answers' }, q.options.map((o, k) => btn(o, () => answer(k), { kbd: String(k + 1) })))); };
  const answer = (k: number) => { if (k === qs[i]!.answer) { correct++; sfx('tick'); } else sfx('error'); i++; if (i >= qs.length) { t.stop(); finish(correct / qs.length); } else render(); };
  render();
  const off = onKey((e) => { const n = Number(e.key); if (n >= 1 && n <= (qs[i]?.options.length ?? 0)) { e.preventDefault(); e.stopPropagation(); answer(n - 1); } });
  return () => { t.stop(); off(); };
}
const mix = (q: Q): Q => { const idx = shuffle(q.options.map((_, i) => i)); return { q: q.q, options: idx.map((i) => q.options[i]!), answer: idx.indexOf(q.answer) }; };

const DEBATE: Q[] = [
  { q: 'Opponent: "This policy costs too much."', options: ['Show it pays for itself through savings within five years', 'Say money is not important', 'Accuse them of lying'], answer: 0 },
  { q: 'Opponent: "Nobody asked for this change."', options: ['Cite the public consultation and local survey results', 'Say people do not know what is good for them', 'Change the subject'], answer: 0 },
  { q: 'Opponent: "Your plan failed elsewhere."', options: ['Explain what was different and how you fixed it', 'Deny it ever happened', 'Laugh it off'], answer: 0 },
  { q: 'Opponent: "You have no experience."', options: ['Point to concrete results from your record', 'Say experience is overrated', 'Attack their age'], answer: 0 },
  { q: 'Opponent: "This will hurt small businesses."', options: ['Describe the support package for small firms', 'Say big firms matter more', 'Ignore the question'], answer: 0 },
  { q: 'Opponent: "The numbers do not add up."', options: ['Walk through the independent costing', 'Say numbers are boring', 'Raise your voice'], answer: 0 },
  { q: 'Moderator: "Will you rule out raising taxes?"', options: ['Give a clear, honest answer with conditions', 'Promise everything to everyone', 'Refuse to answer'], answer: 0 },
];
const debate: Game = (a, finish) => quiz(a, finish, shuffle([...DEBATE]).slice(0, 5).map(mix), 45, 'Pick the strongest response to each point. Keys 1–3.');

const LANG: [string, string][] = [['bonjour', 'hello'], ['gracias', 'thank you'], ['Hund', 'dog'], ['gato', 'cat'], ['acqua', 'water'], ['libro', 'book'], ['casa', 'house'], ['Zug', 'train'], ['soleil', 'sun'], ['mela', 'apple'], ['amigo', 'friend'], ['Schule', 'school'], ['noche', 'night'], ['fleur', 'flower'], ['pane', 'bread']];
const language: Game = (a, finish) => {
  const set = shuffle([...LANG]).slice(0, 6);
  return quiz(a, finish, set.map(([w, m]) => mix({ q: `What does "${w}" mean?`, options: [m, ...shuffle(LANG.filter((x) => x[1] !== m).map((x) => x[1])).slice(0, 3)], answer: 0 })), 40, 'Translate six words. Keys 1–4.');
};

function patternQ(): Q {
  const kind = Math.floor(Math.random() * 4);
  const a0 = 1 + Math.floor(Math.random() * 9), d = 2 + Math.floor(Math.random() * 6);
  let seq: number[];
  if (kind === 0) seq = [0, 1, 2, 3, 4].map((i) => a0 + i * d);
  else if (kind === 1) seq = [0, 1, 2, 3, 4].map((i) => a0 * Math.pow(2, i));
  else if (kind === 2) seq = [0, 1, 2, 3, 4].map((i) => (i + a0) * (i + a0));
  else { seq = [a0, a0 + 1]; for (let i = 2; i < 5; i++) seq.push(seq[i - 1]! + seq[i - 2]!); }
  const ans = seq.pop()!;
  return mix({ q: `${seq.join(', ')}, ?`, options: [String(ans), String(ans + d), String(ans - 1), String(ans + 2 * d + 1)], answer: 0 });
}
const pattern: Game = (a, finish) => quiz(a, finish, [0, 1, 2, 3, 4, 5].map(patternQ), 50, 'What comes next in each sequence? Keys 1–4.');

const TRIVIA: Q[] = [
  { q: 'How many minutes are in a day?', options: ['1,440', '1,240', '2,400', '960'], answer: 0 },
  { q: 'Which is the longest river in Africa?', options: ['Nile', 'Congo', 'Niger', 'Zambezi'], answer: 0 },
  { q: 'What colour do you get mixing blue and yellow?', options: ['Green', 'Purple', 'Orange', 'Brown'], answer: 0 },
  { q: 'How many players are on a football (soccer) team on the pitch?', options: ['11', '9', '10', '12'], answer: 0 },
  { q: 'Which planet is known as the Red Planet?', options: ['Mars', 'Jupiter', 'Venus', 'Saturn'], answer: 0 },
  { q: 'What is the hardest natural substance?', options: ['Diamond', 'Granite', 'Iron', 'Quartz'], answer: 0 },
  { q: 'How many strings does a standard guitar have?', options: ['6', '4', '7', '8'], answer: 0 },
  { q: 'Which gas makes up most of Earth’s atmosphere?', options: ['Nitrogen', 'Oxygen', 'Carbon dioxide', 'Argon'], answer: 0 },
  { q: 'What is the largest planet in our solar system?', options: ['Jupiter', 'Saturn', 'Neptune', 'Earth'], answer: 0 },
  { q: 'In which continent is the Sahara Desert?', options: ['Africa', 'Asia', 'Australia', 'South America'], answer: 0 },
  { q: 'How many bones are in the adult human body (approx.)?', options: ['206', '106', '306', '256'], answer: 0 },
  { q: 'What is the boiling point of water at sea level in °C?', options: ['100', '90', '120', '80'], answer: 0 },
  { q: 'Which instrument has 88 keys?', options: ['Piano', 'Organ', 'Accordion', 'Harpsichord'], answer: 0 },
  { q: 'Which shape has three sides?', options: ['Triangle', 'Square', 'Pentagon', 'Circle'], answer: 0 },
];
const trivia: Game = (a, finish) => quiz(a, finish, shuffle([...TRIVIA]).slice(0, 8).map(mix), 70, 'Pub quiz night: 8 questions. Keys 1–4.');

const CASES: { story: string; suspects: [string, string][]; culprit: number }[] = [
  { story: 'A cake vanished from the bakery between 2pm and 3pm. The thief left flour footprints.', suspects: [['Ava', 'Was on the phone at the bank all afternoon (bank confirms).'], ['Ben', 'Says he was jogging; his shoes are dusted white.'], ['Cara', 'Was teaching a class across town until 4pm.']], culprit: 1 },
  { story: 'A painting was swapped for a fake overnight. Only staff with a key card could enter.', suspects: [['The cleaner', 'Has no key card; works with a supervisor.'], ['The curator', 'Card used at 2:14am; claims they were asleep.'], ['The guard', 'Was on CCTV at the front desk all night.']], culprit: 1 },
  { story: 'The office coffee fund is £40 short. The tin was locked in a drawer.', suspects: [['Dev', 'Has the only drawer key and recently bought new trainers.'], ['Eli', 'Was on holiday all week.'], ['Fay', 'Started the job yesterday and has no key.']], culprit: 0 },
  { story: 'Someone let the zoo’s penguins out at dawn. The gate needs a code.', suspects: [['Gus', 'Night keeper; knows the code; was asleep in the staff room per his own word only.'], ['Hana', 'Visitor; left the day before.'], ['Ivo', 'Vet; was in surgery with two nurses.']], culprit: 0 },
];
const detective: Game = (a, finish) => {
  const c = pick(CASES);
  a.append(h('p', { class: 'q' }, c.story), h('ul', { class: 'plain' }, c.suspects.map(([n, alibi]) => h('li', null, h('strong', null, n + ': '), alibi))), h('p', { class: 'mg-status' }, 'Who did it? Keys 1–3.'));
  const answers = h('div', { class: 'answers' }, c.suspects.map(([n], i) => btn(`Accuse ${n}`, () => pickIt(i), { kbd: String(i + 1) })));
  const pickIt = (i: number) => finish(i === c.culprit ? 1 : 0.1);
  a.append(answers);
  return onKey((e) => { const n = Number(e.key); if (n >= 1 && n <= c.suspects.length) { e.preventDefault(); e.stopPropagation(); pickIt(n - 1); } });
};

// ------------------------------------------------------------ photo (timing)
const photo: Game = (a, finish) => {
  const stage = h('div', { class: 'photo-stage' }, h('div', { class: 'frame' }), h('div', { class: 'subject' }));
  const status = h('p', { class: 'mg-status' }, 'A bird is flying past. Press Space or click "Snap" when it is inside the frame. 3 shots.');
  a.append(status, stage, btn('Snap', () => snap(), { cls: 'primary', kbd: 'Space' }));
  const subj = stage.querySelector('.subject') as HTMLElement;
  let x = 0, y = 50, vx = 0.7 + Math.random() * 0.6, vy = 0.4; const scores: number[] = []; let raf = 0;
  const loop = () => { x += vx; y += vy * Math.sin(x / 9); if (x > 100) x = 0; subj.style.left = x + '%'; subj.style.top = Math.max(5, Math.min(85, y)) + '%'; raf = requestAnimationFrame(loop); };
  const snap = () => { const d = Math.abs(x - 50); const sc = d < 4 ? 1 : d < 9 ? 0.7 : d < 15 ? 0.35 : 0; scores.push(sc); sfx(sc >= 0.7 ? 'tick' : 'error'); status.textContent = `Shot ${scores.length}: ${sc >= 1 ? 'Stunning!' : sc >= 0.7 ? 'Nice' : sc > 0 ? 'Blurry' : 'Missed'}`; vx += 0.3; if (scores.length >= 3) setTimeout(() => finish(scores.reduce((p, c) => p + c, 0) / 3), 400); };
  raf = requestAnimationFrame(loop);
  const off = onKey((e) => { if (e.key === ' ') { e.preventDefault(); e.stopPropagation(); snap(); } });
  return () => { cancelAnimationFrame(raf); off(); };
};

// ------------------------------------------------------------ gardening (whack-a-mole)
const gardening: Game = (a, finish) => {
  const N = 9; let saved = 0; let wilted = 0; let spawned = 0;
  const beds = Array.from({ length: N }, (_, i) => h('button', { class: 'bed', 'aria-label': `Plant ${i + 1}`, onclick: () => water(i) }, ''));
  const status = h('p', { class: 'mg-status' }, 'Water wilting plants (they turn brown) before they die. Keys 1–9 or click.');
  a.append(status, h('div', { class: 'beds' }, beds));
  const state = Array<number>(N).fill(0);
  const draw = () => beds.forEach((b, i) => { b.className = 'bed ' + (state[i] ? 'thirsty' : 'ok'); b.textContent = state[i] ? 'thirsty' : 'healthy'; });
  const water = (i: number) => { if (state[i]) { state[i] = 0; saved++; sfx('tick'); draw(); } };
  const iv = setInterval(() => {
    for (let i = 0; i < N; i++) if (state[i] && performance.now() - state[i]! > 1600) { state[i] = 0; wilted++; sfx('error'); }
    if (spawned < 18) { const free = state.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0); if (free.length) { state[pick(free)] = performance.now(); spawned++; } }
    else if (state.every((v) => !v)) { clearInterval(iv); finish(saved / 18); }
    draw();
  }, 650);
  draw();
  const off = onKey((e) => { const n = Number(e.key); if (n >= 1 && n <= 9) { e.preventDefault(); e.stopPropagation(); water(n - 1); } });
  return () => { clearInterval(iv); off(); };
};

// ------------------------------------------------------------ pairs (memory cards)
const pairs: Game = (a, finish) => {
  const symbols = shuffle(['★', '♥', '♣', '♦', '☀', '☂', '♪', '✿']).slice(0, 6);
  const deck = shuffle([...symbols, ...symbols]);
  const open: number[] = []; const found = new Set<number>(); let moves = 0;
  const cards = deck.map((_, i) => h('button', { class: 'pcard', 'aria-label': `Card ${i + 1}`, onclick: () => flip(i) }, ''));
  const status = h('p', { class: 'mg-status' }, 'Find all six pairs in as few moves as possible.');
  a.append(status, h('div', { class: 'pgrid' }, cards));
  const flip = (i: number) => {
    if (found.has(i) || open.includes(i) || open.length >= 2) return;
    open.push(i); cards[i]!.textContent = deck[i]!; cards[i]!.classList.add('up'); sfx('tick');
    if (open.length === 2) {
      moves++;
      const [x, y] = open as [number, number];
      setTimeout(() => {
        if (deck[x] === deck[y]) { found.add(x); found.add(y); cards[x]!.classList.add('found'); cards[y]!.classList.add('found'); }
        else { for (const k of [x, y]) { cards[k]!.textContent = ''; cards[k]!.classList.remove('up'); } }
        open.length = 0;
        status.textContent = `Moves: ${moves} · pairs: ${found.size / 2}/6`;
        if (found.size === 12) finish(Math.max(0.2, Math.min(1, 1 - (moves - 6) / 14)));
      }, 550);
    }
  };
  return () => {};
};

// ------------------------------------------------------------ roulette (simulated money)
const roulette: Game = (a, finish) => {
  const s = S(); const p = P();
  const reds = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
  let net = 0; let spins = 0;
  const stake = price(s, p.country, 20);
  const wheel = h('div', { class: 'wheel' }, '—');
  const status = h('p', { class: 'mg-status' }, `Simulated money only. Each bet is ${money(s, stake)}. Red/black pays 1:1, a single number pays 35:1.`);
  const spin = (kind: 'red' | 'black' | 'num', num = 0) => {
    if (p.cash < stake) { status.textContent = 'Out of cash.'; return; }
    const n = Math.floor(Math.random() * 37);
    const win = kind === 'num' ? n === num : n !== 0 && (kind === 'red' ? reds.has(n) : !reds.has(n));
    const mult = win ? (kind === 'num' ? 36 : 2) : 0;
    act(() => { pay(s, p, -stake, 'Gambling', 'Roulette bet'); if (mult) pay(s, p, stake * mult, 'Gambling', 'Roulette win'); }, { quiet: true });
    net += stake * mult - stake; spins++;
    wheel.textContent = String(n); wheel.className = 'wheel ' + (n === 0 ? 'green' : reds.has(n) ? 'red' : 'black');
    sfx(win ? 'win' : 'lose');
    status.textContent = `${n} ${n === 0 ? 'green' : reds.has(n) ? 'red' : 'black'} — ${win ? 'you win!' : 'you lose.'} Net: ${net >= 0 ? '+' : '−'}${money(s, Math.abs(net))}`;
  };
  const numSel = h('select', { 'aria-label': 'Number' }, Array.from({ length: 37 }, (_, i) => h('option', { value: String(i) }, String(i)))) as HTMLSelectElement;
  a.append(status, wheel, h('div', { class: 'actions' }, btn('Bet red', () => spin('red')), btn('Bet black', () => spin('black')), numSel, btn('Bet on number', () => spin('num', Number(numSel.value))), btn('Leave the table', () => finish(net > 0 ? 1 : 0), { cls: 'ghost' })));
  void spins;
  return () => {};
};

// ------------------------------------------------------------ treasure hunt (metal detecting)
const treasure: Game = (a, finish) => {
  const N = 7; const tx = Math.floor(Math.random() * N), ty = Math.floor(Math.random() * N);
  let digs = 0;
  const status = h('p', { class: 'mg-status' }, 'Your detector beeps louder the closer you dig. Find the buried item in 6 digs.');
  const grid = h('div', { class: 'tgrid', style: `grid-template-columns:repeat(${N},1fr)` });
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) grid.appendChild(h('button', { class: 'tcell', 'aria-label': `Dig ${x + 1},${y + 1}`, onclick: (e: MouseEvent) => dig(x, y, e.currentTarget as HTMLElement) }, ''));
  const dig = (x: number, y: number, el: HTMLElement) => {
    if (el.classList.contains('dug')) return;
    digs++; el.classList.add('dug');
    const d = Math.abs(x - tx) + Math.abs(y - ty);
    if (d === 0) { el.textContent = '◆'; status.textContent = 'You found something!'; sfx('win'); setTimeout(() => finish(Math.max(0.5, 1 - (digs - 1) * 0.08)), 500); return; }
    el.textContent = String(d);
    status.textContent = d <= 1 ? 'BEEP BEEP BEEP — very close!' : d <= 3 ? 'Beep beep — warm.' : 'Faint beep — cold.';
    sfx('tick');
    if (digs >= 6) { status.textContent = 'Out of time. Nothing but bottle caps today.'; setTimeout(() => finish(0.1), 500); }
  };
  a.append(status, grid);
  return () => {};
};

// ------------------------------------------------------------ parking (steer into a bay)
const parking: Game = (a, finish) => {
  const lot = h('div', { class: 'lot' }, h('div', { class: 'bay' }), h('div', { class: 'car' }));
  const status = h('p', { class: 'mg-status' }, 'The car rolls forward. Steer with ← → (or the buttons) to stop it inside the bay. 3 attempts.');
  a.append(status, lot, h('div', { class: 'actions' }, btn('← Left', () => { vx = -1.2; }), btn('→ Right', () => { vx = 1.2; })));
  const car = lot.querySelector('.car') as HTMLElement; const bay = lot.querySelector('.bay') as HTMLElement;
  let x = 50, y = 0, vx = 0, bx = 30 + Math.random() * 40, tries = 0; const scores: number[] = []; let raf = 0;
  const reset = () => { x = 50 + (Math.random() - 0.5) * 50; y = 0; vx = 0; bx = 20 + Math.random() * 60; bay.style.left = bx - 8 + '%'; };
  const loop = () => {
    y += 0.55; x += vx; vx *= 0.92;
    car.style.left = x - 5 + '%'; car.style.top = y + '%';
    if (y >= 78) {
      const d = Math.abs(x - bx); const sc = d < 3 ? 1 : d < 6 ? 0.6 : d < 9 ? 0.25 : 0;
      scores.push(sc); tries++; sfx(sc >= 0.6 ? 'tick' : 'error');
      status.textContent = `Attempt ${tries}: ${sc >= 1 ? 'Perfectly parked!' : sc >= 0.6 ? 'A little wonky' : sc > 0 ? 'Over the line' : 'Missed the bay'}`;
      if (tries >= 3) { finish(scores.reduce((p, c) => p + c, 0) / 3); return; }
      reset();
    }
    raf = requestAnimationFrame(loop);
  };
  reset(); raf = requestAnimationFrame(loop);
  const off = onKey((e) => { if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); vx = -1.2; } if (e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); vx = 1.2; } });
  return () => { cancelAnimationFrame(raf); off(); };
};

export const GAMES2: Record<string, Game> = { penalty, rhythm, cooking, typing, negotiation, debate, language, pattern, trivia, detective, photo, gardening, pairs, roulette, treasure, parking };
export const NAMES2: Record<string, string> = {
  penalty: 'Penalty Shoot-out', rhythm: 'Rhythm Practice', cooking: 'In the Kitchen', typing: 'Code Sprint', negotiation: 'Negotiation', debate: 'Debate', language: 'Language Lesson',
  pattern: 'Pattern Puzzle', trivia: 'Pub Quiz', detective: 'Whodunnit', photo: 'Perfect Shot', gardening: 'Garden Rescue', pairs: 'Matching Pairs', roulette: 'Roulette', treasure: 'Metal Detecting', parking: 'Parking Practice',
};
