// Original mini-games. Every game has instructions, keyboard + mouse controls
// and a "skip" option that resolves with a balanced simulated result.
import { price, pay, money } from '../engine/core.js';
import { h, btn, clear } from './dom.js';
import { modal, S, P, sfx, act } from './app.js';
import { GAMES2, NAMES2 } from './minigames2.js';

type Done = (score: number) => void;

const NAMES: Record<string, string> = { ...NAMES2, memory: 'Memory Sequence', exam: 'Exam Challenge', driving: 'Driving Theory Test', reaction: 'Timing Challenge', maze: 'Escape Route', interview: 'Job Interview', blackjack: 'Blackjack' };

export function playMinigame(kind: string, done: Done): void {
  const area = h('div', { class: 'mg' });
  let finished = false;
  let cleanup: () => void = () => {};
  const finish = (score: number) => {
    if (finished) return;
    finished = true;
    cleanup();
    close();
    sfx(score >= 0.6 ? 'win' : 'lose');
    done(Math.max(0, Math.min(1, score)));
  };
  const close = modal({
    title: NAMES[kind] ?? 'Mini-game', body: area, wide: true, dismissible: false, cls: 'mg-modal',
    actions: kind === 'blackjack' || kind === 'roulette' ? [] : [{ label: 'Skip (auto-play)', onClick: () => { finished = true; cleanup(); done(0.35 + Math.random() * 0.4); }, cls: 'ghost' }],
  });
  const games: Record<string, (a: HTMLElement, f: (s: number) => void) => () => void> = { memory, exam, driving, reaction, maze, interview, blackjack, ...GAMES2 };
  cleanup = (games[kind] ?? exam)(area, finish);
}

function onKey(fn: (e: KeyboardEvent) => void): () => void {
  const handler = (e: KeyboardEvent) => fn(e);
  window.addEventListener('keydown', handler, true);
  return () => window.removeEventListener('keydown', handler, true);
}

// ------------------------------------------------------------ memory
function memory(a: HTMLElement, finish: (s: number) => void): () => void {
  const colours = ['#e8685a', '#2fb5a6', '#e8a33d', '#7c5cff'];
  let seq: number[] = [];
  let pos = 0;
  let round = 0;
  let accepting = false;
  const status = h('p', { class: 'mg-status' }, 'Watch the sequence, then repeat it. Keys 1–4 or click.');
  const pads = colours.map((c, i) => h('button', { class: 'pad', style: `--pad:${c}`, 'aria-label': `Pad ${i + 1}`, onclick: () => press(i) }, String(i + 1)));
  a.append(h('p', null, 'Five rounds. Each round adds to the sequence.'), status, h('div', { class: 'pads' }, pads));
  const flash = (i: number) => { pads[i]!.classList.add('lit'); sfx('tick'); setTimeout(() => pads[i]!.classList.remove('lit'), 320); };
  const next = () => {
    round++;
    if (round > 5) { status.textContent = 'Perfect memory!'; setTimeout(() => finish(1), 500); return; }
    seq = Array.from({ length: round + 2 }, () => Math.floor(Math.random() * 4));
    pos = 0; accepting = false;
    status.textContent = `Round ${round} of 5 — watch…`;
    seq.forEach((v, i) => setTimeout(() => flash(v), 600 + i * 560));
    setTimeout(() => { accepting = true; status.textContent = `Round ${round} of 5 — your turn.`; }, 600 + seq.length * 560);
  };
  const press = (i: number) => {
    if (!accepting) return;
    flash(i);
    if (seq[pos] !== i) { accepting = false; status.textContent = `Wrong! You completed ${round - 1} of 5 rounds.`; setTimeout(() => finish((round - 1) / 5), 700); return; }
    pos++;
    if (pos >= seq.length) { accepting = false; setTimeout(next, 500); }
  };
  const off = onKey((e) => { if (['1', '2', '3', '4'].includes(e.key)) { e.preventDefault(); e.stopPropagation(); press(Number(e.key) - 1); } });
  setTimeout(next, 300);
  return off;
}

// ------------------------------------------------------------ quiz engine
interface Q { q: string; options: string[]; answer: number }
function quiz(a: HTMLElement, finish: (s: number) => void, qs: Q[], seconds: number, intro: string): () => void {
  let i = 0; let correct = 0; let left = seconds;
  const timer = h('div', { class: 'timer' }, h('div', { class: 'timer-fill' }));
  const box = h('div', { class: 'quiz' });
  a.append(h('p', null, intro), timer, box);
  const render = () => {
    clear(box);
    const q = qs[i]!;
    box.append(h('p', { class: 'q' }, `Question ${i + 1} of ${qs.length}: ${q.q}`), h('div', { class: 'answers' }, q.options.map((o, k) => btn(o, () => answer(k), { kbd: String(k + 1) }))));
    (box.querySelector('button') as HTMLElement | null)?.focus();
  };
  const answer = (k: number) => {
    const q = qs[i]!;
    if (k === q.answer) { correct++; sfx('tick'); } else sfx('error');
    i++;
    if (i >= qs.length) { stop(); finish(correct / qs.length); return; }
    render();
  };
  const iv = setInterval(() => {
    left -= 0.1;
    (timer.firstChild as HTMLElement).style.width = `${(left / seconds) * 100}%`;
    if (left <= 0) { stop(); finish(correct / qs.length); }
  }, 100);
  const offKey = onKey((e) => { const n = Number(e.key); if (n >= 1 && n <= 4) { e.preventDefault(); e.stopPropagation(); answer(n - 1); } });
  const stop = () => { clearInterval(iv); offKey(); };
  render();
  return stop;
}

function shuffleQ(q: Q): Q {
  const idx = q.options.map((_, i) => i).sort(() => Math.random() - 0.5);
  return { q: q.q, options: idx.map((i) => q.options[i]!), answer: idx.indexOf(q.answer) };
}

const GENERAL: Q[] = [
  { q: 'What is the chemical symbol for water?', options: ['H₂O', 'O₂', 'CO₂', 'NaCl'], answer: 0 },
  { q: 'How many sides does a hexagon have?', options: ['6', '5', '8', '7'], answer: 0 },
  { q: 'Which planet is closest to the Sun?', options: ['Mercury', 'Venus', 'Mars', 'Earth'], answer: 0 },
  { q: 'What is the largest ocean on Earth?', options: ['Pacific', 'Atlantic', 'Indian', 'Arctic'], answer: 0 },
  { q: 'What gas do plants absorb for photosynthesis?', options: ['Carbon dioxide', 'Oxygen', 'Nitrogen', 'Helium'], answer: 0 },
  { q: 'Which is a prime number?', options: ['13', '21', '27', '9'], answer: 0 },
  { q: 'What is the freezing point of water in °C?', options: ['0', '32', '100', '-10'], answer: 0 },
  { q: 'Which organ pumps blood around the body?', options: ['Heart', 'Lungs', 'Liver', 'Kidneys'], answer: 0 },
  { q: 'How many continents are there?', options: ['7', '5', '6', '8'], answer: 0 },
  { q: 'What is 15% of 200?', options: ['30', '15', '25', '35'], answer: 0 },
  { q: 'Which word is a noun?', options: ['Mountain', 'Quickly', 'Beautiful', 'Run'], answer: 0 },
  { q: 'What is the square root of 81?', options: ['9', '8', '7', '11'], answer: 0 },
];
function exam(a: HTMLElement, finish: (s: number) => void): () => void {
  const qs: Q[] = [];
  for (let k = 0; k < 4; k++) {
    const x = 2 + Math.floor(Math.random() * 12), y = 2 + Math.floor(Math.random() * 12);
    const op = ['+', '−', '×'][k % 3]!;
    const ans = op === '+' ? x + y : op === '−' ? x - y : x * y;
    const opts = [ans, ans + 1 + Math.floor(Math.random() * 3), ans - 1 - Math.floor(Math.random() * 3), ans + 10];
    qs.push(shuffleQ({ q: `${x} ${op} ${y} = ?`, options: opts.map(String), answer: 0 }));
  }
  const pool = [...GENERAL].sort(() => Math.random() - 0.5).slice(0, 4).map(shuffleQ);
  return quiz(a, finish, [...qs, ...pool].sort(() => Math.random() - 0.5), 60, 'Answer 8 questions in 60 seconds. Keys 1–4 select answers.');
}

const DRIVING: Q[] = [
  { q: 'A traffic light turns amber as you approach and you can stop safely. What should you do?', options: ['Stop', 'Speed up', 'Sound the horn', 'Flash your lights'], answer: 0 },
  { q: 'What does a red octagonal sign usually mean?', options: ['Stop', 'Give way', 'No entry', 'Slow down'], answer: 0 },
  { q: 'In wet weather, your stopping distance is…', options: ['Longer', 'Shorter', 'The same', 'Irrelevant'], answer: 0 },
  { q: 'When should you use your mirrors?', options: ['Before signalling or changing speed', 'Only when parking', 'Only on motorways', 'Never while moving'], answer: 0 },
  { q: 'A pedestrian has started crossing at a zebra crossing. You should…', options: ['Wait for them to cross', 'Drive around them', 'Sound your horn', 'Flash your lights'], answer: 0 },
  { q: 'What should you do if you feel tired while driving?', options: ['Stop somewhere safe and rest', 'Open the window and continue', 'Drive faster to get home', 'Turn the music up'], answer: 0 },
  { q: 'An emergency vehicle with flashing lights is behind you. You should…', options: ['Let it pass when safe', 'Brake sharply', 'Speed up', 'Ignore it'], answer: 0 },
  { q: 'Using a hand-held phone while driving is…', options: ['Dangerous and usually illegal', 'Fine at low speed', 'Fine at red lights', 'Recommended for navigation'], answer: 0 },
  { q: 'What is the safest following gap in good conditions?', options: ['At least two seconds', 'Half a second', 'One car length at any speed', 'No gap needed'], answer: 0 },
  { q: 'Before pulling out from a parked position you should…', options: ['Check mirrors and blind spot', 'Just indicate', 'Rev the engine', 'Sound the horn'], answer: 0 },
  { q: 'Children are playing near the road ahead. You should…', options: ['Slow down and be ready to stop', 'Maintain speed', 'Sound the horn continuously', 'Move to the outside lane'], answer: 0 },
  { q: 'Why should seat belts be worn?', options: ['They greatly reduce injury in a crash', 'Only to avoid a fine', 'They improve fuel economy', 'They are optional for short trips'], answer: 0 },
];
function driving(a: HTMLElement, finish: (s: number) => void): () => void {
  return quiz(a, finish, [...DRIVING].sort(() => Math.random() - 0.5).slice(0, 8).map(shuffleQ), 80, 'Answer 8 theory questions. You need 70% to move on to the practical test. (General road-safety knowledge — not a real licence test.)');
}

interface IQ { q: string; a: [string, number][] }
const INTERVIEW: IQ[] = [
  { q: '"Tell me about yourself."', a: [['A focused summary of my experience and what I can bring to this role.', 1], ['My whole life story, starting from primary school.', 0.3], ['"It is all on my CV."', 0]] },
  { q: '"What is your greatest weakness?"', a: [['An honest weakness and the steps I am taking to improve it.', 1], ['"I am a perfectionist."', 0.4], ['"I do not have any."', 0]] },
  { q: '"Why do you want to work here?"', a: [['Specific reasons tied to the company’s work and my goals.', 1], ['"I need a job."', 0.2], ['"The salary is good."', 0.3]] },
  { q: '"Describe a time you handled a conflict."', a: [['A clear example: the situation, what I did, and the result.', 1], ['"I avoid conflict entirely."', 0.3], ['A story where I blame everyone else.', 0]] },
  { q: '"Where do you see yourself in five years?"', a: [['Growing within the organisation and taking on more responsibility.', 1], ['"In your chair."', 0.4], ['"No idea."', 0.1]] },
  { q: '"Do you have any questions for us?"', a: [['Thoughtful questions about the team and what success looks like.', 1], ['"How many holidays do I get?"', 0.3], ['"No."', 0.1]] },
  { q: '"How do you handle pressure?"', a: [['By prioritising, communicating early and staying organised.', 1], ['"I just panic quietly."', 0.2], ['"Pressure does not affect me at all."', 0.4]] },
  { q: '"Why are you leaving your current situation?"', a: [['I am looking for new challenges and growth.', 1], ['A long complaint about my previous boss.', 0], ['"Personal reasons."', 0.5]] },
];
function interview(a: HTMLElement, finish: (s: number) => void): () => void {
  const qs = [...INTERVIEW].sort(() => Math.random() - 0.5).slice(0, 4);
  let i = 0; let total = 0;
  const box = h('div', { class: 'quiz' });
  a.append(h('p', null, 'Choose the best answer to each question. Keys 1–3 select.'), box);
  const render = () => {
    clear(box);
    const q = qs[i]!;
    const order = q.a.map((x, k) => ({ x, k })).sort(() => Math.random() - 0.5);
    box.append(h('p', { class: 'q' }, `Interviewer: ${q.q}`), h('div', { class: 'answers' }, order.map((o, n) => btn(o.x[0], () => pick(o.x[1]), { kbd: String(n + 1) }))));
    (box as HTMLElement & { order?: typeof order }).order = order;
  };
  const pick = (sc: number) => { total += sc; i++; sfx(sc >= 1 ? 'tick' : 'click'); if (i >= qs.length) finish(total / qs.length); else render(); };
  const off = onKey((e) => { const n = Number(e.key); const order = (box as HTMLElement & { order?: { x: [string, number] }[] }).order; if (order && n >= 1 && n <= order.length) { e.preventDefault(); e.stopPropagation(); pick(order[n - 1]!.x[1]); } });
  render();
  return off;
}

// ------------------------------------------------------------ reaction
function reaction(a: HTMLElement, finish: (s: number) => void): () => void {
  const track0 = h('div', { class: 'rtrack' });
  const zone = h('div', { class: 'rzone' });
  const marker = h('div', { class: 'rmarker' });
  track0.append(zone, marker);
  const status = h('p', { class: 'mg-status' }, 'Press Space or click STOP when the marker is in the green zone. 3 attempts.');
  const stopBtn = btn('STOP', () => stop(), { cls: 'primary big' });
  a.append(status, track0, stopBtn);
  let x = 0; let dir = 1; let attempt = 0; const scores: number[] = []; let zc = 50; let zw = 16; let raf = 0; let paused = false; let speed = 0.9;
  const newZone = () => { zw = 12 + Math.random() * 10; zc = 15 + Math.random() * 70; zone.style.left = `${zc - zw / 2}%`; zone.style.width = `${zw}%`; speed = 0.8 + attempt * 0.35; };
  const loop = () => { if (!paused) { x += dir * speed; if (x >= 100) { x = 100; dir = -1; } if (x <= 0) { x = 0; dir = 1; } marker.style.left = `${x}%`; } raf = requestAnimationFrame(loop); };
  const stop = () => {
    if (paused) return;
    paused = true;
    const dist = Math.abs(x - zc);
    const sc = dist <= zw / 2 ? 1 - (dist / (zw / 2)) * 0.3 : Math.max(0, 0.6 - (dist - zw / 2) / 30);
    scores.push(sc); attempt++;
    sfx(sc >= 0.7 ? 'tick' : 'error');
    status.textContent = `Attempt ${attempt}: ${sc >= 0.9 ? 'Perfect!' : sc >= 0.7 ? 'Great!' : sc >= 0.4 ? 'Close.' : 'Missed!'}`;
    if (attempt >= 3) { setTimeout(() => finish(scores.reduce((p, c) => p + c, 0) / scores.length), 600); return; }
    setTimeout(() => { newZone(); paused = false; }, 700);
  };
  newZone();
  raf = requestAnimationFrame(loop);
  const off = onKey((e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); stop(); } });
  return () => { cancelAnimationFrame(raf); off(); };
}

// ------------------------------------------------------------ maze
function maze(a: HTMLElement, finish: (s: number) => void): () => void {
  const N = 11;
  const walls = Array.from({ length: N * N }, () => [true, true, true, true]); // top right bottom left
  const seen = new Set<number>();
  const stack = [0]; seen.add(0);
  while (stack.length) {
    const c = stack[stack.length - 1]!;
    const x = c % N, y = Math.floor(c / N);
    const nb = ([[0, -1, 0, 2], [1, 0, 1, 3], [0, 1, 2, 0], [-1, 0, 3, 1]] as const).map(([dx, dy, w, ow]) => ({ n: (y + dy) * N + (x + dx), ok: x + dx >= 0 && x + dx < N && y + dy >= 0 && y + dy < N, w, ow })).filter((o) => o.ok && !seen.has(o.n));
    if (!nb.length) { stack.pop(); continue; }
    const o = nb[Math.floor(Math.random() * nb.length)]!;
    walls[c]![o.w] = false; walls[o.n]![o.ow] = false; seen.add(o.n); stack.push(o.n);
  }
  let pos = 0; let left = 40;
  const grid = h('div', { class: 'maze', style: `grid-template-columns:repeat(${N},1fr)` });
  const cells = walls.map((w, i) => h('div', { class: 'mcell' + (i === N * N - 1 ? ' exit' : ''), style: `border-top-width:${w[0] ? 2 : 0}px;border-right-width:${w[1] ? 2 : 0}px;border-bottom-width:${w[2] ? 2 : 0}px;border-left-width:${w[3] ? 2 : 0}px` }));
  grid.append(...cells);
  const status = h('p', { class: 'mg-status' }, 'Reach the exit (bottom-right) before the guards finish their round. Arrow keys / WASD or the buttons.');
  const timer = h('div', { class: 'timer' }, h('div', { class: 'timer-fill' }));
  const move = (d: number) => {
    if (walls[pos]![d]) { sfx('error'); return; }
    pos += [-N, 1, N, -1][d]!;
    sfx('tick'); draw();
    if (pos === N * N - 1) { stop(); status.textContent = 'You made it out!'; setTimeout(() => finish(1), 400); }
  };
  const pad = h('div', { class: 'dpad' }, btn('↑', () => move(0)), h('div', null, btn('←', () => move(3)), btn('↓', () => move(2)), btn('→', () => move(1))));
  a.append(status, timer, grid, pad);
  const draw = () => cells.forEach((c, i) => c.classList.toggle('me', i === pos));
  draw();
  const iv = setInterval(() => { left -= 0.1; (timer.firstChild as HTMLElement).style.width = `${(left / 40) * 100}%`; if (left <= 0) { stop(); status.textContent = 'Time is up — the guards spotted you.'; setTimeout(() => finish(0), 400); } }, 100);
  const off = onKey((e) => { const m: Record<string, number> = { ArrowUp: 0, w: 0, ArrowRight: 1, d: 1, ArrowDown: 2, s: 2, ArrowLeft: 3, a: 3 }; if (e.key in m) { e.preventDefault(); e.stopPropagation(); move(m[e.key]!); } });
  const stop = () => { clearInterval(iv); off(); };
  return stop;
}

// ------------------------------------------------------------ blackjack (simulated money)
function blackjack(a: HTMLElement, finish: (s: number) => void): () => void {
  const s = S(); const p = P();
  const suits = ['♠', '♥', '♦', '♣'];
  const ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  let deck: string[] = [];
  const shuffle = () => { deck = suits.flatMap((su) => ranks.map((r) => r + su)).sort(() => Math.random() - 0.5); };
  const val = (hand: string[]) => { let t = 0, aces = 0; for (const c of hand) { const r = c.slice(0, -1); if (r === 'A') { aces++; t += 11; } else t += ['J', 'Q', 'K'].includes(r) ? 10 : Number(r); } while (t > 21 && aces--) t -= 10; return t; };
  let player: string[] = []; let dealer: string[] = []; let bet = 0; let inHand = false; let net = 0;
  const table = h('div', { class: 'bj' });
  const status = h('p', { class: 'mg-status' }, 'Simulated money only. Dealer stands on 17. Blackjack pays 3:2.');
  const controls = h('div', { class: 'actions' });
  a.append(status, table, controls);
  const card = (c: string, hidden = false) => h('span', { class: `card ${hidden ? 'back' : ''} ${/[♥♦]/.test(c) ? 'red' : ''}` }, hidden ? '' : c);
  const draw = (reveal: boolean) => {
    clear(table);
    table.append(h('div', null, h('small', null, `Dealer${reveal ? ` — ${val(dealer)}` : ''}`), h('div', { class: 'hand' }, dealer.map((c, i) => card(c, !reveal && i === 1)))),
      h('div', null, h('small', null, `You — ${val(player)}`), h('div', { class: 'hand' }, player.map((c) => card(c)))));
  };
  const bets = [10, 50, 200, 1000].map((u) => price(s, p.country, u));
  const showBets = () => {
    clear(controls);
    controls.append(...bets.map((b) => btn(`Bet ${money(s, b)}`, () => deal(b), { disabled: p.cash < b ? 'Not enough cash.' : false })), btn(`Leave table (${net >= 0 ? 'up' : 'down'} ${money(s, Math.abs(net))})`, () => finish(net > 0 ? 1 : 0), { cls: 'ghost' }));
  };
  const settle = (mult: number, msg: string) => {
    inHand = false;
    const win = Math.round(bet * mult);
    act(() => { if (win) pay(s, p, win, 'Gambling', 'Blackjack winnings'); if (mult > 1) p.flags.bjWins = (p.flags.bjWins ?? 0) + 1; }, { quiet: true });
    net += win - bet;
    status.textContent = msg + ` (${win - bet >= 0 ? '+' : '−'}${money(s, Math.abs(win - bet))})`;
    sfx(mult > 1 ? 'win' : mult === 1 ? 'neutral' : 'lose');
    draw(true); showBets();
  };
  const deal = (b: number) => {
    if (p.cash < b) return;
    if (deck.length < 15) shuffle();
    bet = b; inHand = true;
    act(() => pay(s, p, -b, 'Gambling', 'Blackjack bet'), { quiet: true });
    player = [deck.pop()!, deck.pop()!]; dealer = [deck.pop()!, deck.pop()!];
    draw(false);
    if (val(player) === 21) { settle(val(dealer) === 21 ? 1 : 2.5, val(dealer) === 21 ? 'Push — both blackjack.' : 'BLACKJACK!'); return; }
    clear(controls);
    controls.append(btn('Hit', hit, { kbd: 'H' }), btn('Stand', stand, { kbd: 'S' }), btn('Double', double, { kbd: 'D', disabled: p.cash < bet ? 'Not enough cash to double.' : false }));
    status.textContent = 'Hit, stand or double?';
  };
  const hit = () => { if (!inHand) return; player.push(deck.pop()!); draw(false); sfx('tick'); if (val(player) > 21) settle(0, 'Bust!'); };
  const stand = () => { if (!inHand) return; while (val(dealer) < 17) dealer.push(deck.pop()!); const pv = val(player), dv = val(dealer); settle(dv > 21 || pv > dv ? 2 : pv === dv ? 1 : 0, dv > 21 ? 'Dealer busts — you win!' : pv > dv ? 'You win!' : pv === dv ? 'Push.' : 'Dealer wins.'); };
  const double = () => { if (!inHand || p.cash < bet) return; act(() => pay(s, p, -bet, 'Gambling', 'Blackjack double'), { quiet: true }); bet *= 2; player.push(deck.pop()!); draw(false); if (val(player) > 21) settle(0, 'Bust!'); else stand(); };
  shuffle(); showBets();
  return onKey((e) => { const k = e.key.toLowerCase(); if (!inHand) return; if (k === 'h') { e.preventDefault(); hit(); } if (k === 's') { e.preventDefault(); e.stopPropagation(); stand(); } if (k === 'd') { e.preventDefault(); double(); } });
}

export const MINIGAME_COUNT = 7 + Object.keys(GAMES2).length;
