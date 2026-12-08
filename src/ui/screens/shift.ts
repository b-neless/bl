// Playing a shift (or a match): a short run of situations, one dialog at a time.
// The engine (src/engine/shifts.ts) decides every outcome; this only shows it.
import { h } from '../dom.js';
import { app, S, P, act, modal } from '../app.js';
import { useCount } from '../../engine/core.js';
import { track } from '../../content/careers.js';
import { shiftLock, matchLock, startShift, startMatch, startPrisonDay, shiftView, shiftChoose, finishShift, skillOf, SHIFTS_PER_YEAR, MATCHES_PER_YEAR } from '../../engine/shifts.js';

function oddsClass(c: number): string { return c >= 0.75 ? 'good' : c >= 0.5 ? 'mid' : c >= 0.3 ? 'risk' : 'bad'; }

/** Start (or resume) a shift and walk through it. */
export function playShift(kind: 'job' | 'match' | 'trial' | 'prison' | 'campaign' | 'legion' | 'arena' | 'venue' | 'raid' | 'phalanx' | 'polis' | 'tagma' | 'circus' | 'ghazwa' | 'majlis' | 'kele' | 'audience' | 'yuddha' | 'sabha' | 'zhanyi' | 'keju' | 'hikeshi' | 'butai' | 'yaoyotl' | 'ollama' | 'awqa' | 'chasqui' | 'redcoat' | 'beat' | 'trail' | 'claim' | 'bluecoat' | 'run' | 'gig' | 'gi' | 'mill' | 'rickshaw' | 'heitai' | 'yangin' | 'pazar' | 'asker' | 'kaoshi' | 'chuan' | 'bing' | 'zavod' | 'podpolye' | 'soldat' | 'karkhana' | 'kafila' | 'lashkar' | 'bottega' | 'banco' | 'guerra' | 'jangteo' | 'domang' | 'jeonjaeng' | 'zurkhaneh' | 'abrisham' | 'jang' | 'playhouse' | 'voyage' | 'muster' | 'tomb' | 'barge' | 'mesha' | 'whaler' | 'loom' | 'regiment' | 'barricade' | 'cuisine' | 'grognard' | 'ganho' | 'roda' | 'voluntario' | 'yam' | 'bokh' | 'tumen' | 'retour' | 'schilder' | 'vloot' = 'job'): void {
  const s = S(); const p = P();
  if (!s.shift) {
    if (kind === 'trial' || kind === 'campaign' || kind === 'legion' || kind === 'arena' || kind === 'venue' || kind === 'raid' || kind === 'phalanx' || kind === 'polis' || kind === 'tagma' || kind === 'circus' || kind === 'ghazwa' || kind === 'majlis' || kind === 'kele' || kind === 'audience' || kind === 'yuddha' || kind === 'sabha' || kind === 'zhanyi' || kind === 'keju' || kind === 'hikeshi' || kind === 'butai' || kind === 'yaoyotl' || kind === 'ollama' || kind === 'awqa' || kind === 'chasqui' || kind === 'redcoat' || kind === 'beat' || kind === 'trail' || kind === 'claim' || kind === 'bluecoat' || kind === 'run' || kind === 'gig' || kind === 'gi' || kind === 'mill' || kind === 'rickshaw' || kind === 'heitai' || kind === 'yangin' || kind === 'pazar' || kind === 'asker' || kind === 'kaoshi' || kind === 'chuan' || kind === 'bing' || kind === 'zavod' || kind === 'podpolye' || kind === 'soldat' || kind === 'karkhana' || kind === 'kafila' || kind === 'lashkar' || kind === 'bottega' || kind === 'banco' || kind === 'guerra' || kind === 'jangteo' || kind === 'domang' || kind === 'jeonjaeng' || kind === 'zurkhaneh' || kind === 'abrisham' || kind === 'jang' || kind === 'playhouse' || kind === 'voyage' || kind === 'muster' || kind === 'tomb' || kind === 'barge' || kind === 'mesha' || kind === 'whaler' || kind === 'loom' || kind === 'regiment' || kind === 'barricade' || kind === 'cuisine' || kind === 'grognard' || kind === 'ganho' || kind === 'roda' || kind === 'voluntario' || kind === 'yam' || kind === 'bokh' || kind === 'tumen' || kind === 'retour' || kind === 'schilder' || kind === 'vloot') return;
    let msg = '';
    act(() => { msg = kind === 'match' ? startMatch(s, p) : kind === 'prison' ? startPrisonDay(s, p) : startShift(s, p); return msg; }, { quiet: true });
    if (!s.shift) { modal({ title: kind === 'match' ? 'Match day' : kind === 'prison' ? 'A day inside' : 'Work a shift', body: msg, actions: [{ label: 'OK', cls: 'primary' }] }); return; }
  }
  step();
}

function step(): void {
  const s = S(); const p = P();
  const v = shiftView(s, p);
  if (!v) return;
  if (v.done || !v.card) { finish(); return; }
  const body = h('div', { class: 'shift-card' },
    h('div', { class: 'shift-meta' }, h('span', null, v.title), h('span', null, `${v.step + 1} / ${v.total}`)),
    h('div', { class: 'shift-dots' }, Array.from({ length: v.total }, (_, i) => h('i', { class: i < v.step ? 'done' : i === v.step ? 'here' : '' }))),
    v.scoreLine ? h('div', { class: 'shift-score' }, v.scoreLine) : null,
    h('p', { class: 'event-text' }, v.card.text));
  modal({
    title: v.card.title,
    body,
    dismissible: false,
    cls: 'shift-modal',
    emoji: v.emoji,
    actions: [
      ...v.choices.map((c, i) => ({ label: c.stat ? `${c.label} · ${c.stat}: ${c.odds}` : c.label, cls: `shift-choice odds-${oddsClass(c.chance)}`, onClick: () => choose(i) })),
      ...(v.kind === 'job' || v.kind === 'match' ? [{ label: v.kind === 'match' ? 'Forfeit' : 'Walk out', cls: 'ghost small', onClick: () => walkOut() }] : []),
    ],
  });
}

function choose(i: number): void {
  const s = S(); const p = P();
  let r: ReturnType<typeof shiftChoose> | undefined;
  act(() => { r = shiftChoose(s, p, i); return ''; }, { quiet: true });
  if (!r) return;
  modal({
    title: r.ok ? 'Nice.' : 'Ouch.',
    tone: r.ok ? 'good' : 'bad',
    body: h('div', { class: 'shift-result' }, h('p', { class: 'event-text' }, r.text), r.fx.length ? h('div', { class: 'shift-fx' }, r.fx.map((f) => h('span', { class: `chip ${/−|-\d|Injury|consequences/.test(f) ? 'neg' : 'pos'}` }, f))) : null),
    dismissible: false,
    actions: [{ label: r.done ? ({ match: 'Final whistle', trial: 'Hear the verdict', prison: 'Lights out', job: 'Finish shift', campaign: 'March home', legion: 'Back to winter quarters', arena: 'The verdict', venue: 'Close up for the night', raid: 'Sail home' } as Record<string, string>)[s.shift?.kind ?? 'job'] ?? 'Done' : 'Next', cls: 'primary', onClick: () => step() }],
  });
}

function walkOut(): void {
  modal({
    title: 'Walk out?', body: 'Leaving now will be noticed — it hurts your performance (or counts as a loss).', dismissible: false,
    actions: [{ label: 'Walk out', cls: 'danger', onClick: () => finish(true) }, { label: 'Stay', cls: 'primary', onClick: () => step() }],
  });
}

function finish(walked = false): void {
  const s = S(); const p = P();
  let out = '';
  const kind = s.shift?.kind ?? 'job';
  act(() => { out = finishShift(s, p, walked); return out; }, { quiet: true });
  modal({ title: walked ? 'You left' : (kind === 'campaign' || kind === 'legion' ? (p.alive ? (kind === 'legion' ? 'Back to winter quarters' : 'Home from the war') : 'Fallen') : kind === 'arena' ? (p.alive ? (/Victory/.test(out) ? 'Victory!' : 'Alive') : 'Fallen on the sand') : kind === 'venue' ? 'Day done' : kind === 'raid' ? (p.alive ? 'Home to the fjord' : 'Valhalla') : kind === 'phalanx' ? (p.alive ? 'Home to Athens' : 'Fallen') : kind === 'polis' ? (s.shift === undefined && /victor/.test(out) ? 'Olympic victor!' : 'The day is over') : kind === 'tagma' ? (p.alive ? 'Back from the war' : 'Fallen') : kind === 'circus' ? (p.alive ? (/You won/.test(out) ? 'Victory in the Hippodrome!' : 'The race is over') : 'Fallen at the turning post') : kind === 'ghazwa' ? (p.alive ? 'Back from the war' : 'Fallen') : kind === 'majlis' ? (/purse/.test(out) ? 'A purse and a robe of honour!' : 'The evening is over') : kind === 'kele' ? (p.alive ? 'Back from the war' : 'Fallen') : kind === 'audience' ? (/given/.test(out) ? 'Honoured by the Mansa!' : 'The audience is over') : kind === 'yuddha' ? (p.alive ? 'Back from the war' : 'Fallen') : kind === 'sabha' ? (/anklet|village/.test(out) ? 'The court applauds!' : 'The court rises') : kind === 'zhanyi' ? (p.alive ? 'Back from the war' : 'Fallen') : kind === 'hikeshi' ? (p.alive ? 'The fire is out' : 'Fallen') : kind === 'redcoat' ? (p.alive ? (/Victoria Cross/.test(out) ? 'For Valour!' : 'Back from the war') : 'Killed in action') : kind === 'beat' ? (/commendation/.test(out) ? 'A commendation!' : 'Off duty') : kind === 'retour' ? (p.alive ? (/found out/.test(out) ? 'Found out!' : 'Home from the Indies') : 'Buried at sea') : kind === 'schilder' ? (/master/.test(out) ? 'Master painter!' : 'Sold') : kind === 'vloot' ? (p.alive ? (/gold chain/.test(out) ? 'A gold chain!' : 'Home from the fleet') : 'Fallen') : kind === 'yam' ? (p.alive ? (/two hundred miles/i.test(out) ? 'Two hundred miles in a day!' : 'The message got through') : 'A fall at the gallop') : kind === 'bokh' ? (p.alive ? (/Champion/.test(out) ? 'Champion of the naadam!' : 'The naadam is over') : 'A broken neck') : kind === 'tumen' ? (p.alive ? (/baatar/.test(out) ? 'Baatar!' : 'You came back') : 'Fallen') : kind === 'ganho' ? (p.alive ? (/very good/.test(out) ? 'A good day!' : 'The day is done') : 'Crushed') : kind === 'roda' ? (p.alive ? (/Noronha/.test(out) ? 'Arrested' : /mestre|sang your name/.test(out) ? 'The roda sings your name!' : 'Still standing') : 'A razor in the dark') : kind === 'voluntario' ? (p.alive ? (/Order of the Rose/.test(out) ? 'Decorated!' : 'You came back') : 'Fallen') : kind === 'barricade' ? (p.alive ? (/held/.test(out) ? 'The barricades held!' : /transported|Sainte-Pélagie|New Caledonia|Algeria/.test(out) ? 'Taken' : 'It is lost') : 'Fallen on the barricade') : kind === 'cuisine' ? (p.alive ? (/Almanach|compliments/.test(out) ? 'Compliments to the chef!' : 'Service is over') : 'Burned') : kind === 'grognard' ? (p.alive ? (/Legion of Honour|for bravery/.test(out) ? 'The Legion of Honour!' : 'You came back') : 'Fallen') : kind === 'whaler' ? (p.alive ? (/greasy/.test(out) ? 'A greasy voyage!' : 'A clean ship') : 'Lost at sea') : kind === 'loom' ? (p.alive ? (/first quality/.test(out) ? 'First quality!' : 'The bell rings') : 'Consumption') : kind === 'regiment' ? (p.alive ? (/by name/.test(out) ? 'Mentioned in dispatches!' : 'You came back') : 'Fallen') : kind === 'tomb' ? (p.alive ? (/praised/.test(out) ? 'The vizier is pleased!' : 'The season is over') : 'A rockfall') : kind === 'barge' ? (p.alive ? (/Punt|good trip/.test(out) ? 'A good cargo!' : 'A poor trip') : 'Drowned') : kind === 'mesha' ? (p.alive ? (/gold of valour/.test(out) ? 'The gold of valour!' : 'You came back') : 'Fallen') : kind === 'playhouse' ? (p.alive ? (/roared/.test(out) ? 'The groundlings roar!' : 'The jig is over') : 'A knife in the tavern') : kind === 'voyage' ? (p.alive ? (/hold full/.test(out) ? 'Home with a full hold!' : 'A poor voyage') : 'Lost at sea') : kind === 'muster' ? (p.alive ? (/knighted|gold chain/.test(out) ? 'Honoured!' : 'You came back') : 'Fallen') : kind === 'zurkhaneh' ? (p.alive ? (/pahlavan|armband/.test(out) ? 'A new title!' : 'The drum falls silent') : 'A broken neck') : kind === 'abrisham' ? (p.alive ? (/profit/.test(out) ? 'A good trip' : 'A poor trip') : 'Raiders') : kind === 'jang' ? (p.alive ? (/robe of honour|newspapers|spoils/.test(out) ? 'Honoured!' : 'You came back') : 'Fallen') : kind === 'jangteo' ? (p.alive ? (/profit/.test(out) ? 'A good market' : 'A bad market') : 'Bandits') : kind === 'domang' ? (p.alive ? (/free/.test(out) ? 'Free!' : 'Caught') : 'Caught') : kind === 'jeonjaeng' ? (p.alive ? (/Meritorious|free|every village/.test(out) ? 'Honoured!' : 'You came back') : 'Fallen') : kind === 'bottega' ? (p.alive ? (/by name/.test(out) ? 'A patron asks for you!' : 'The light goes') : 'The scaffolding gave way') : kind === 'banco' ? (p.alive ? (/profit/.test(out) ? 'A good day' : 'A bad day') : 'Murdered') : kind === 'guerra' ? (p.alive ? (/gold chain/.test(out) ? 'Honoured!' : 'You came back') : 'Fallen') : kind === 'karkhana' ? (p.alive ? 'The day’s work is done' : 'The scaffolding gave way') : kind === 'kafila' ? (p.alive ? (/profit/.test(out) ? 'A good trip' : 'A poor trip') : 'Dacoits') : kind === 'lashkar' ? (p.alive ? (/robe of honour|Order of Merit|medal/.test(out) ? 'Honoured!' : 'You came back') : 'Fallen') : kind === 'zavod' ? (p.alive ? 'The evening whistle' : 'An accident at the works') : kind === 'podpolye' ? (p.alive ? 'Dawn' : 'Shot by the gendarmes') : kind === 'soldat' ? (p.alive ? (/St George|Hero of the Soviet Union/.test(out) ? 'Decorated!' : 'You came back') : 'Fallen') : kind === 'kaoshi' ? (/xiucai|juren|Jinshi/.test(out) ? 'Your name is on the list!' : 'Not this time') : kind === 'chuan' ? (p.alive ? 'Back at the moorings' : 'Lost on the river') : kind === 'bing' ? (p.alive ? 'You came back' : 'Fallen') : kind === 'yangin' ? (p.alive ? 'The fire is out' : 'Fallen') : kind === 'pazar' ? 'The shutters come down' : kind === 'asker' ? (p.alive ? (/Medal of Distinction/.test(out) ? 'The Medal of Distinction!' : 'You came back') : 'Şehit') : kind === 'mill' ? 'The whistle' : kind === 'rickshaw' ? 'The last fare' : kind === 'heitai' ? (p.alive ? (/Golden Kite/.test(out) ? 'The Golden Kite!' : 'You came back') : 'Fallen') : kind === 'run' ? (p.alive ? 'The beer got through' : 'Taken for a ride') : kind === 'gig' ? (/talking about you/.test(out) ? 'The house is yours!' : 'Last set') : kind === 'gi' ? (p.alive ? (/Silver Star/.test(out) ? 'The Silver Star!' : 'You came through') : 'Killed in action') : kind === 'trail' ? (p.alive ? 'The end of the trail' : 'Buried on the trail') : kind === 'claim' ? (/Eureka/.test(out) ? 'Eureka!' : 'The season’s cleanup') : kind === 'bluecoat' ? (p.alive ? (/Medal of Honor/.test(out) ? 'The Medal of Honor!' : 'Back from the war') : 'Killed in action') : kind === 'awqa' ? (p.alive ? 'Back from the war' : 'Fallen') : kind === 'chasqui' ? (/record time/.test(out) ? 'Record time!' : 'Message delivered') : kind === 'yaoyotl' ? (p.alive ? (/took a captive|two captives/.test(out) ? 'A captive!' : 'Back from the war') : 'Fallen') : kind === 'ollama' ? (/won/.test(out) && !/lost/.test(out) ? 'Victory on the court!' : 'The game is over') : kind === 'butai' ? (/house name/.test(out) ? 'A triumph!' : 'The season ends') : kind === 'keju' ? (/list posted|jinshi|First in the empire|post at last/.test(out) ? 'Your name is on the list!' : 'The examination is over') : ({ trial: 'The verdict', prison: 'Lights out', match: 'Full time', job: 'Shift over' } as Record<string, string>)[kind] ?? 'Done'), emoji: kind === 'trial' ? (/NOT GUILTY/.test(out) ? '🕊️' : '⚖️') : kind === 'campaign' ? (p.alive ? '🛡️' : '🕯️') : kind === 'legion' ? (p.alive ? '🦅' : '🕯️') : kind === 'arena' ? (p.alive ? (/Victory/.test(out) ? '🌿' : '🏟️') : '🕯️') : kind === 'raid' ? (p.alive ? '🛶' : '⚔️') : kind === 'phalanx' ? (p.alive ? '🏺' : '🕯️') : kind === 'polis' ? (/victor/.test(out) ? '🫒' : '⚖️') : kind === 'tagma' ? (p.alive ? '🛡️' : '🕯️') : kind === 'circus' ? (/You won/.test(out) ? '🏆' : '🏇') : kind === 'ghazwa' ? (p.alive ? '🛡️' : '🕯️') : kind === 'majlis' ? (/purse/.test(out) ? '💰' : '📜') : kind === 'kele' ? (p.alive ? '🏹' : '🕯️') : kind === 'audience' ? (/given/.test(out) ? '👑' : '🥁') : kind === 'yuddha' ? (p.alive ? '🛡️' : '🪨') : kind === 'sabha' ? (/anklet|village/.test(out) ? '🏅' : '📜') : kind === 'zhanyi' ? (p.alive ? '🏹' : '🪦') : kind === 'hikeshi' ? (p.alive ? '🧯' : '🪦') : kind === 'redcoat' ? (p.alive ? (/Victoria Cross/.test(out) ? '🎖️' : '🪖') : '🪦') : kind === 'beat' ? '🔦' : kind === 'retour' ? (p.alive ? '⛵' : '🪦') : kind === 'schilder' ? (/master/.test(out) ? '🏆' : '🎨') : kind === 'vloot' ? (p.alive ? (/gold chain/.test(out) ? '🎖️' : '⚓') : '🪦') : kind === 'yam' ? (p.alive ? '🐎' : '🪦') : kind === 'bokh' ? (p.alive ? (/Champion/.test(out) ? '🏆' : '🤼') : '🪦') : kind === 'tumen' ? (p.alive ? (/baatar/.test(out) ? '🎖️' : '🏹') : '🪦') : kind === 'ganho' ? (p.alive ? '🧺' : '🪦') : kind === 'roda' ? (p.alive ? (/Noronha/.test(out) ? '⛓️' : '🪘') : '🪦') : kind === 'voluntario' ? (p.alive ? (/Order of the Rose/.test(out) ? '🎖️' : '🥁') : '🪦') : kind === 'barricade' ? (p.alive ? '🚩' : '🪦') : kind === 'cuisine' ? (p.alive ? '🍳' : '🪦') : kind === 'grognard' ? (p.alive ? (/Legion of Honour|for bravery/.test(out) ? '🎖️' : '🥁') : '🪦') : kind === 'whaler' ? (p.alive ? '🐋' : '🪦') : kind === 'loom' ? (p.alive ? '🧵' : '🪦') : kind === 'regiment' ? (p.alive ? (/by name/.test(out) ? '🎖️' : '🥁') : '🪦') : kind === 'tomb' ? (p.alive ? '⛏️' : '🪦') : kind === 'barge' ? (p.alive ? '⛵' : '🪦') : kind === 'mesha' ? (p.alive ? (/gold of valour/.test(out) ? '🎖️' : '🏹') : '🪦') : kind === 'playhouse' ? (p.alive ? '🎭' : '🪦') : kind === 'voyage' ? (p.alive ? '⛵' : '🪦') : kind === 'muster' ? (p.alive ? (/knighted|gold chain/.test(out) ? '🎖️' : '⚔️') : '🪦') : kind === 'zurkhaneh' ? (p.alive ? '💪' : '🪦') : kind === 'abrisham' ? (p.alive ? '🐪' : '🪦') : kind === 'jang' ? (p.alive ? (/robe of honour|newspapers|spoils/.test(out) ? '🎖️' : '⚔️') : '🪦') : kind === 'jangteo' ? (p.alive ? '🧺' : '🪦') : kind === 'domang' ? (p.alive ? (/free/.test(out) ? '🕊️' : '⛓️') : '🪦') : kind === 'jeonjaeng' ? (p.alive ? (/Meritorious|free|every village/.test(out) ? '🎖️' : '🏹') : '🪦') : kind === 'bottega' ? (p.alive ? '🎨' : '🪦') : kind === 'banco' ? (p.alive ? '💰' : '🪦') : kind === 'guerra' ? (p.alive ? (/gold chain/.test(out) ? '🎖️' : '⚔️') : '🪦') : kind === 'karkhana' ? (p.alive ? '🏛️' : '🪦') : kind === 'kafila' ? (p.alive ? '🐫' : '🪦') : kind === 'lashkar' ? (p.alive ? (/robe of honour|Order of Merit|medal/.test(out) ? '🎖️' : '🐘') : '🪦') : kind === 'zavod' ? (p.alive ? '🏭' : '🪦') : kind === 'podpolye' ? (p.alive ? '🕯️' : '🪦') : kind === 'soldat' ? (p.alive ? (/St George|Hero of the Soviet Union/.test(out) ? '🎖️' : '🪖') : '🪦') : kind === 'kaoshi' ? (/xiucai|juren|Jinshi/.test(out) ? '🎉' : '📜') : kind === 'chuan' ? (p.alive ? '🛶' : '🪦') : kind === 'bing' ? (p.alive ? '🏮' : '🪦') : kind === 'yangin' ? (p.alive ? '🔥' : '🪦') : kind === 'pazar' ? '🧿' : kind === 'asker' ? (p.alive ? (/Medal of Distinction/.test(out) ? '🎖️' : '🌙') : '🪦') : kind === 'mill' ? '🧵' : kind === 'rickshaw' ? '🏃' : kind === 'heitai' ? (p.alive ? (/Golden Kite/.test(out) ? '🎖️' : '🎌') : '🪦') : kind === 'run' ? (p.alive ? '🚚' : '🪦') : kind === 'gig' ? '🎺' : kind === 'gi' ? (p.alive ? (/Silver Star/.test(out) ? '🎖️' : '🪖') : '🪦') : kind === 'trail' ? (p.alive ? '🐂' : '🪦') : kind === 'claim' ? (/Eureka/.test(out) ? '💰' : '⛏️') : kind === 'bluecoat' ? (p.alive ? (/Medal of Honor/.test(out) ? '🎖️' : '🧢') : '🪦') : kind === 'awqa' ? (p.alive ? '🏔️' : '🪦') : kind === 'chasqui' ? '🏃' : kind === 'yaoyotl' ? (p.alive ? '🦅' : '🪦') : kind === 'ollama' ? (/won/.test(out) && !/lost/.test(out) ? '🏆' : '⚫') : kind === 'butai' ? (/house name/.test(out) ? '🎭' : '🪭') : kind === 'keju' ? (/list posted|jinshi|First in the empire|post at last/.test(out) ? '🎓' : '📜') : undefined, body: h('p', { class: 'event-text' }, out), actions: [{ label: 'Done', cls: 'primary', onClick: () => app.render() }] });
}

/** The card shown on the job screen. */
export function shiftPanel(): HTMLElement | null {
  const s = S(); const p = P();
  const j = p.job;
  if (!j) return null;
  const tr = track(j.trackId);
  const lock = shiftLock(s, p);
  const left = Math.max(0, (tr.partTime ? SHIFTS_PER_YEAR + 2 : SHIFTS_PER_YEAR) - useCount(s, 'shift'));
  const resume = s.shift?.kind === 'job';
  return h('button', { type: 'button', class: `shift-panel ${lock && !resume ? 'locked' : ''}`, 'data-act': 'shift', onclick: () => (lock && !resume ? modal({ title: 'Work a shift', body: lock, actions: [{ label: 'OK', cls: 'primary' }] }) : playShift('job')) },
    h('span', { class: 'sp-emo' }, '⏱️'),
    h('span', { class: 'sp-body' }, h('b', null, resume ? 'Continue your shift' : 'Work a shift'), h('small', null, lock && !resume ? lock : `Do the job yourself · ${left} left this year · skill ${skillOf(s, p)}`)),
    h('span', { class: 'sp-go' }, '›'));
}

/** The card shown in an athlete's career. */
export function matchPanel(): HTMLElement | null {
  const s = S(); const p = P();
  if (p.fameCareer?.kind !== 'athlete') return null;
  const lock = matchLock(s, p);
  const fc = p.fameCareer;
  const resume = s.shift?.kind === 'match';
  const combat = ['Boxing', 'MMA'].includes(String(fc.extra.sport));
  return h('button', { type: 'button', class: `shift-panel ${lock && !resume ? 'locked' : ''}`, 'data-act': 'match', onclick: () => (lock && !resume ? modal({ title: 'Match day', body: lock, actions: [{ label: 'OK', cls: 'primary' }] }) : playShift('match')) },
    h('span', { class: 'sp-emo' }, combat ? '🥊' : '🏟️'),
    h('span', { class: 'sp-body' }, h('b', null, resume ? 'Back to the game' : combat ? 'Take a fight' : 'Play a match'), h('small', null, lock && !resume ? lock : `${MATCHES_PER_YEAR - useCount(s, 'match')} fixtures left · record ${fc.extra.wins ?? 0}–${fc.extra.losses ?? 0} · form ${Number(fc.extra.form ?? 0) >= 0 ? '+' : ''}${fc.extra.form ?? 0}`)),
    h('span', { class: 'sp-go' }, '›'));
}
