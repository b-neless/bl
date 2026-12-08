// Conversations. Every line is built from the simulation: the other person's
// personality, mood and circumstances, your shared memories, promises between
// you, and only the facts they actually know. The engine decides what
// happens; the text describes it. Nothing here invents people or events.
import type { GameState, Person, Memory } from './types.js';
import { R, ageOf, fullName, feel, remember, log, hasTrait, relLabel, person, money, price, pay, heShe, hisHer, cap, FAMILY_KINDS } from './core.js';
import { clamp } from './rng.js';
import { knows, addFact } from './worldtick.js';
import { jobTitle } from './career.js';
import { isRomantic, compatibility } from './relationships.js';

export interface TalkLine { who: 'me' | 'them' | 'note'; text: string; tone?: 'warm' | 'cool' | 'hurt' | 'happy' | 'neutral' }
export interface TalkOption { id: string; label: string; group: string; locked?: string }
export interface TalkSession { withId: string; lines: TalkLine[]; mood: number; turns: number; ended: boolean; used: string[]; setting: string }

const MAX_TURNS = 7;
const medieval = (s: GameState) => s.era === 'medieval';
const roman = (s: GameState) => s.era === 'roman';
const viking = (s: GameState) => s.era === 'viking';
const greek = (s: GameState) => s.era === 'greek';
const byz = (s: GameState) => s.era === 'byzantine';
const abb = (s: GameState) => s.era === 'abbasid';
const mali = (s: GameState) => s.era === 'mali';
const vij = (s: GameState) => s.era === 'vijayanagara';
const sung = (s: GameState) => s.era === 'song';
const edo = (s: GameState) => s.era === 'edo';
const azt = (s: GameState) => s.era === 'aztec';
const inc = (s: GameState) => s.era === 'inca';
const vic = (s: GameState) => s.era === 'victorian';
const wst = (s: GameState) => s.era === 'frontier';
const chi = (s: GameState) => s.era === 'chicago';
const mji = (s: GameState) => s.era === 'meiji';
const otm = (s: GameState) => s.era === 'ottoman';
const qng = (s: GameState) => s.era === 'qing';
const rus = (s: GameState) => s.era === 'russia';
const mgh = (s: GameState) => s.era === 'mughal';
const flo = (s: GameState) => s.era === 'florence';
const jsn = (s: GameState) => s.era === 'joseon';
const prs = (s: GameState) => s.era === 'persia';
const tdr = (s: GameState) => s.era === 'tudor';
const egy = (s: GameState) => s.era === 'egypt';
const bos = (s: GameState) => s.era === 'boston';
const par = (s: GameState) => s.era === 'paris';
const rjo = (s: GameState) => s.era === 'rio';
const mng = (s: GameState) => s.era === 'mongol';
const ams = (s: GameState) => s.era === 'amsterdam';
const bab = (s: GameState) => s.era === 'babylon';
const mya = (s: GameState) => s.era === 'maya';
const bom = (s: GameState) => s.era === 'bombay';
const hei = (s: GameState) => s.era === 'heian';

function ago(s: GameState, y: number): string {
  const n = s.year - y;
  return n <= 0 ? 'this year' : n === 1 ? 'last year' : n < 10 ? `${['', '', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'][n]} years ago` : `${n} years ago`;
}
function strongest(mem: Memory[], sign: 1 | -1): Memory | undefined {
  return [...mem].filter((m) => m.w * sign > 0).sort((a, b) => Math.abs(b.w) - Math.abs(a.w) || b.y - a.y)[0];
}
function voice(o: Person): { warm: boolean; terse: boolean; funny: boolean; blunt: boolean } {
  return {
    warm: hasTrait(o, 'warm') || hasTrait(o, 'empathetic') || hasTrait(o, 'romantic'),
    terse: hasTrait(o, 'shy') || hasTrait(o, 'cold'),
    funny: hasTrait(o, 'funny'),
    blunt: hasTrait(o, 'hotheaded') || hasTrait(o, 'stubborn') || hasTrait(o, 'proud'),
  };
}
function moodOf(s: GameState, o: Person, p: Person): number {
  const r = o.rels[p.id];
  const base = (r?.aff ?? 40) / 25 + (o.stats.happiness - 50) / 40 - (o.ext.stress - 40) / 50;
  return Math.round(clamp(base - 2, -3, 3) * 10) / 10;
}

/** What the conversation is like, where and how it starts. */
export function openTalk(s: GameState, p: Person, otherId: string): TalkSession {
  const o = person(s, otherId);
  if (!o) throw new Error('No such person');
  const r = o.rels[p.id];
  const v = voice(o);
  const rk = p.rels[o.id]?.kind;
  const setting = hei(s) ? (rk && FAMILY_KINDS.includes(rk) ? 'behind the screens in the evening' : 'on the veranda by the garden') : bom(s) ? (rk && FAMILY_KINDS.includes(rk) ? 'in the gallery of the chawl' : 'at the Irani café on the corner') : mya(s) ? (rk && FAMILY_KINDS.includes(rk) ? 'by the hearth-stones' : 'in the plaza on market day') : bab(s) ? (rk && FAMILY_KINDS.includes(rk) ? 'on the roof in the evening' : 'in the tavern by the gate') : ams(s) ? (rk && FAMILY_KINDS.includes(rk) ? 'on the stoop in the evening' : 'in the tavern by the Westermarkt') : mng(s) ? (rk && FAMILY_KINDS.includes(rk) ? 'by the hearth in the ger' : 'over a bowl of kumis') : rjo(s) ? (rk && FAMILY_KINDS.includes(rk) ? 'on the doorstep in the evening' : 'at the corner tavern') : par(s) ? (rk && FAMILY_KINDS.includes(rk) ? 'at the kitchen table' : 'in the wine shop') : bos(s) ? (rk && FAMILY_KINDS.includes(rk) ? 'by the kitchen hearth' : 'in the tavern') : egy(s) ? (rk && FAMILY_KINDS.includes(rk) ? 'on the roof in the evening cool' : 'in the beer house') : tdr(s) ? (rk && FAMILY_KINDS.includes(rk) ? 'by the fire at home' : 'in the alehouse') : prs(s) ? (rk && FAMILY_KINDS.includes(rk) ? 'over tea in the courtyard' : 'in the coffeehouse') : jsn(s) ? (rk && FAMILY_KINDS.includes(rk) ? 'on the warm floor at home' : 'at the jumak') : flo(s) ? (rk && FAMILY_KINDS.includes(rk) ? 'over supper at home' : 'in the tavern') : mgh(s) ? (rk && FAMILY_KINDS.includes(rk) ? 'over the hookah in the courtyard' : 'in the sarai') : rus(s) ? (rk && FAMILY_KINDS.includes(rk) ? 'over the samovar' : 'in the traktir') : qng(s) ? (rk && FAMILY_KINDS.includes(rk) ? 'over tea at home' : 'in the teahouse') : otm(s) ? (rk && FAMILY_KINDS.includes(rk) ? 'in the courtyard under the vine' : 'in the coffeehouse') : mji(s) ? (rk && FAMILY_KINDS.includes(rk) ? 'by the hibachi' : 'over a beef pot in a gyūnabe house') : chi(s) ? (rk && FAMILY_KINDS.includes(rk) ? 'on the front stoop' : 'at the corner tavern') : wst(s) ? (rk && FAMILY_KINDS.includes(rk) ? 'on the porch' : 'at the bar of the saloon') : vic(s) ? (rk && FAMILY_KINDS.includes(rk) ? 'in the front parlour' : 'in the snug of the Red Lion') : inc(s) ? (rk && FAMILY_KINDS.includes(rk) ? 'in the courtyard of the kancha' : 'chewing coca on a terrace wall') : azt(s) ? (rk && FAMILY_KINDS.includes(rk) ? 'by the hearth stones' : 'in the shade of the market at Tlatelolco') : edo(s) ? (rk && FAMILY_KINDS.includes(rk) ? 'by the brazier in the back room' : 'in the steam of the bathhouse') : sung(s) ? (rk && FAMILY_KINDS.includes(rk) ? 'in the courtyard of the house' : 'in a teahouse on the corner') : vij(s) ? (rk && FAMILY_KINDS.includes(rk) ? 'on the veranda of the house' : 'in the shade of a temple mandapa') : mali(s) ? (rk && FAMILY_KINDS.includes(rk) ? 'in the shade of the family compound' : 'under the big tree in the village square') : abb(s) ? (rk && FAMILY_KINDS.includes(rk) ? 'in the courtyard of the house, by the fountain' : 'in a booksellers’ shop in the Suq al-Warraqin') : byz(s) ? (rk && FAMILY_KINDS.includes(rk) ? 'in the courtyard of the house' : 'under the colonnades of the Mese') : greek(s) ? (rk && FAMILY_KINDS.includes(rk) ? 'in the courtyard of the house' : 'in the shade of a stoa in the agora') : viking(s) ? (rk && FAMILY_KINDS.includes(rk) ? 'by the long-fire in the hall' : 'on the shore by the boat-sheds') : roman(s) ? (rk && FAMILY_KINDS.includes(rk) ? 'in the atrium' : 'under the colonnade of the Forum') : medieval(s) ? (rk && FAMILY_KINDS.includes(rk) ? 'by the hearth' : 'on the village green') : rk === 'spouse' || rk === 'partner' ? 'at home' : rk === 'coworker' || rk === 'boss' ? 'at work' : 'over coffee';
  const sess: TalkSession = { withId: o.id, lines: [], mood: moodOf(s, o, p), turns: 0, ended: false, used: [], setting };
  const say = (text: string, tone: TalkLine['tone'] = 'neutral') => sess.lines.push({ who: 'them', text, tone });
  // 1) a broken promise is the first thing on their mind
  const broken = s.world.pledges.filter((x) => x.from === p.id && x.to === o.id && x.state === 'broken' && x.due >= s.year - 2).sort((a, b) => b.due - a.due)[0];
  // 2) something they heard about you and haven't raised yet
  const news = s.world.facts.filter((f) => f.about === p.id && f.y >= s.year - 2 && knows(s, o, f.id) && !(s.world.talk[o.id]?.topics['fact:' + f.id])).sort((a, b) => b.w - a.w)[0];
  if (broken) {
    say(v.blunt ? `You promised me you would ${broken.what.replace(/^to /, '')}. You didn't.` : v.warm ? `I keep thinking about your promise ${broken.what}. I really believed you.` : `You said you would ${broken.what.replace(/^to /, '')}.`, 'hurt');
    sess.mood -= 1;
  } else if (news) {
    s.world.talk[o.id] ??= { n: 0, last: 0, topics: {} };
    s.world.talk[o.id]!.topics['fact:' + news.id] = s.year;
    const yt = news.text.replace(/^was /, 'were ');
    say(news.kind === 'crime' ? `I heard you ${yt}. Tell me that isn't true.` : `I heard you ${yt}! ${v.warm ? 'I’m so pleased for you.' : 'Is that right?'}`, news.kind === 'crime' ? 'cool' : 'happy');
    if (news.kind === 'crime') sess.mood -= 0.7;
  } else {
    // 3) their own life right now
    const bereaved = Object.entries(o.rels).find(([id, rr]) => FAMILY_KINDS.includes(rr.kind) && s.people[id] && !s.people[id]!.alive && s.people[id]!.deathYear! >= s.year - 1);
    if (bereaved) say(`It’s been hard since ${s.people[bereaved[0]]!.first} died. ${v.terse ? '' : 'Some days I forget, and then I remember.'}`.trim(), 'hurt');
    else if (o.stats.happiness < 30) say(v.terse ? 'Oh. Hello.' : `I’m not having the best time, if I’m honest.`, 'cool');
    else if (!r || r.aff < 25) say(v.blunt ? 'What do you want?' : 'Oh — it’s you.', 'cool');
    else if (sess.mood > 1.2) say(v.funny ? `There you are! I was starting to think you’d moved ${hei(s) ? 'to the provinces' : bom(s) ? 'to Poona' : mya(s) ? 'to Calakmul' : bab(s) ? 'to Mari' : ams(s) ? 'to Batavia' : mng(s) ? 'to the Golden Horde' : rjo(s) ? 'to São Paulo' : par(s) ? 'to Lyon' : bos(s) ? 'to the Ohio country' : egy(s) ? 'to Memphis' : tdr(s) ? 'to Bristol' : prs(s) ? 'to Shiraz' : jsn(s) ? 'to Pyongyang' : flo(s) ? 'to Rome' : mgh(s) ? 'to Lahore' : rus(s) ? 'to Moscow' : qng(s) ? 'to Hong Kong' : otm(s) ? 'to Izmir' : mji(s) ? 'to Hokkaidō' : chi(s) ? 'to Detroit' : wst(s) ? 'to California' : vic(s) ? 'to Manchester' : inc(s) ? 'to Quito' : azt(s) ? 'to Texcoco' : edo(s) ? 'to Osaka' : sung(s) ? 'to Quanzhou' : vij(s) ? 'to Goa' : mali(s) ? 'to Gao' : abb(s) ? 'to Basra' : byz(s) ? 'to Antioch' : greek(s) ? 'to Sicily' : viking(s) ? 'to Iceland' : roman(s) ? 'to Alexandria' : medieval(s) ? 'to London' : 'abroad'} without telling me.` : `It’s so good to see you${p.first ? ', ' + p.first : ''}.`, 'warm');
    else say(hei(s) ? 'Come in, come in — sit by the brazier, have some warm sake.' : bom(s) ? 'Come in, come in — sit down, have some cutting chai.' : mya(s) ? 'Come in, come in — sit on the bench, have some cacao.' : bab(s) ? 'Come in, come in — sit on the mat, have some beer and dates.' : ams(s) ? 'Come in, come in — sit down, have a pipe and a glass of beer.' : mng(s) ? 'Come in, come in — sit on the left side, have some kumis.' : rjo(s) ? 'Come in, come in — sit down, have a little coffee.' : par(s) ? 'Come in, come in — sit down, have a glass of wine.' : bos(s) ? 'Come in, come in — sit by the fire, have a mug of cider.' : egy(s) ? 'Come in, come in — sit on the roof, have some beer and dates.' : tdr(s) ? 'Come in, come in — sit by the fire, have a cup of ale.' : prs(s) ? 'Come in, come in — you honour my house. Sit, have some tea.' : jsn(s) ? 'Come in, come in — sit on the warm floor, have some rice wine.' : flo(s) ? 'Come in, come in — sit, have a glass of wine.' : mgh(s) ? 'Come in, come in — sit, have some paan.' : rus(s) ? 'Come in, come in — the samovar is on.' : qng(s) ? 'Ah, you’ve come! Sit, sit — have some tea.' : otm(s) ? 'Welcome, welcome! Come in — I will make coffee.' : mji(s) ? 'Ah, welcome! Come in — the kettle has just boiled.' : chi(s) ? 'Hey, look who it is! Come on in — I just put the coffee on.' : wst(s) ? 'Well, I’ll be! Come in, sit down — coffee’s on the stove.' : vic(s) ? 'Well, look who it is! Come in out of the fog — kettle’s on.' : inc(s) ? 'Allillanchu? Come, sit — there is chicha.' : azt(s) ? 'Welcome, welcome — come in, sit on the mat. Will you drink chocolate?' : edo(s) ? 'Ah, welcome, welcome! Come in — you’ll have tea?' : sung(s) ? 'Have you eaten yet? Come in, come in.' : vij(s) ? 'Namaskara! Have you eaten?' : mali(s) ? 'I ni sɔgɔma! Did you sleep in peace?' : abb(s) ? 'Peace be upon you! God keep you well.' : byz(s) ? 'Peace be with you! God keep you.' : greek(s) ? 'Chaire! May the gods be kind to you.' : viking(s) ? 'Heil! May Thor keep the weather fair for you.' : roman(s) ? 'Salve! May the gods keep you.' : medieval(s) ? `Good day to you. ${s.med ? weatherSmallTalk(s) : ''}`.trim() : `Hey. How have you been?`, 'neutral');
  }
  return sess;
}

function weatherSmallTalk(s: GameState): string {
  const w = s.med!.weather;
  return w.kind === 'rain' || w.kind === 'storm' ? 'Foul weather again — the lanes are all mud.' : w.kind === 'snow' || w.kind === 'frost' ? 'Bitter cold. Mind the ice by the well.' : w.kind === 'heat' ? 'Hot enough to wilt the beans.' : 'Fine weather for once.';
}

export function talkOptions(s: GameState, p: Person, sess: TalkSession): TalkOption[] {
  const o = s.people[sess.withId]!;
  const r = o.rels[p.id];
  const mine = p.rels[o.id];
  const out: TalkOption[] = [];
  const add = (id: string, label: string, group: string, locked?: string) => out.push({ id, label, group, ...(locked ? { locked } : {}) });
  if (sess.ended) return out;
  const used = (id: string) => sess.used.includes(id) ? 'You already talked about that.' : undefined;
  const adultPair = ageOf(s, p) >= 18 && ageOf(s, o) >= 18;
  const family = !!mine && FAMILY_KINDS.includes(mine.kind) && mine.kind !== 'spouse';
  add('ask_how', `Ask how ${heShe(o)} really is`, 'Ask', used('ask_how'));
  add('ask_family', `Ask about ${hisHer(o)} family`, 'Ask', used('ask_family'));
  add('ask_work', medieval(s) ? `Ask about ${hisHer(o)} work` : `Ask about ${hisHer(o)} work`, 'Ask', used('ask_work'));
  add('gossip', 'Ask what news there is', 'Ask', used('gossip'));
  add('reminisce', 'Share a memory', 'Share', used('reminisce') ?? (r && r.mem.some((m) => m.w > 0) ? undefined : 'You have no shared memories yet.'));
  add('about_me', 'Tell them what’s new with you', 'Share', used('about_me'));
  const secret = s.world.facts.find((f) => f.about === p.id && !f.pub && !f.knownBy.includes(o.id));
  add('confide', 'Confide a secret', 'Share', used('confide') ?? (secret ? undefined : 'You have no secrets they don’t know.'));
  add('joke', 'Make a joke', 'Feelings', used('joke'));
  add('compliment', 'Pay a compliment', 'Feelings', used('compliment'));
  const sad = o.stats.happiness < 45 || sess.lines.some((l) => l.tone === 'hurt');
  add('comfort', 'Comfort them', 'Feelings', sad ? used('comfort') : 'They don’t seem to need comforting.');
  const grudge = r?.mem.some((m) => m.w < -2 && m.y >= s.year - 15) || s.world.pledges.some((x) => x.from === p.id && x.to === o.id && x.state === 'broken');
  add('apologise', 'Apologise', 'Feelings', used('apologise') ?? (grudge ? undefined : 'There is nothing to apologise for.'));
  add('debate', hei(s) ? 'Argue about the Fujiwara, the appointments and whose poem was better' : bom(s) ? 'Argue about the Congress, the British and the price of rice' : mya(s) ? 'Argue about the king, the rains and the price of cacao' : bab(s) ? 'Argue about the king, the gods and the price of barley' : ams(s) ? 'Argue about the Stadtholder, the preachers and the price of Company shares' : mng(s) ? 'Argue about the khans, the gods and the price of horses' : rjo(s) ? 'Argue about the Emperor, slavery and the price of beans' : par(s) ? 'Argue about the King, the Assembly and the price of bread' : bos(s) ? 'Argue about Parliament, the ministers and the price of rum' : egy(s) ? 'Argue about the king, the gods and the price of grain' : tdr(s) ? 'Argue about the King, the Pope and the price of bread' : prs(s) ? 'Argue about the Shah, the mullahs and the price of bread' : jsn(s) ? 'Argue about the factions, the rites and the price of rice' : flo(s) ? 'Argue about the Medici, the friar and the price of bread' : mgh(s) ? 'Argue about the Emperor, the nobles and the price of wheat' : rus(s) ? 'Argue about the Tsar, the war and the price of bread' : qng(s) ? 'Argue about the foreigners, the rebels and the price of rice' : otm(s) ? 'Argue about the Sultan, the reforms and the price of bread' : mji(s) ? 'Argue about the Diet, the price of rice and the war' : chi(s) ? 'Argue about the Cubs, the Sox and the mayor' : wst(s) ? 'Argue about the railroad, the price of wheat and the election' : vic(s) ? 'Argue about Gladstone, Disraeli and the price of bread' : inc(s) ? 'Argue about the Sapa Inca’s wars in the north' : azt(s) ? 'Argue about the omens and the strangers' : edo(s) ? 'Argue about actors, rice prices and the latest reforms' : sung(s) ? 'Argue about the chief councillor and the war in the north' : vij(s) ? 'Argue about the Raya’s ministers and the price of horses' : mali(s) ? 'Argue about the Mansa’s court and the price of salt' : abb(s) ? 'Argue about poetry and the caliph’s ministers' : byz(s) ? 'Argue about the Blues and the Greens' : greek(s) ? 'Argue about the war and the Assembly' : viking(s) ? 'Argue about the king and his taxes' : roman(s) ? 'Argue about the emperor' : medieval(s) ? 'Argue about the lord’s new rules' : 'Debate politics', 'Feelings', used('debate'));
  const romanticOK = adultPair && !family && (isRomantic(mine?.kind) || (!p.spouseId && !o.spouseId && !p.partnerId && !o.partnerId));
  add('flirt', 'Flirt', 'Feelings', !adultPair ? 'Only between adults.' : family ? 'Not with family.' : romanticOK ? used('flirt') : 'One of you is with someone else.');
  add('promise_visit', 'Promise to see them more often', 'Promise', used('promise_visit') ?? (s.world.pledges.some((x) => x.from === p.id && x.to === o.id && x.state === 'open') ? 'You already have a promise outstanding.' : undefined));
  add('ask_help', hei(s) ? 'Ask to borrow a little rice till the appointments' : bom(s) ? 'Ask to borrow a few rupees till pay-day' : mya(s) ? 'Ask to borrow a little maize till the harvest' : bab(s) ? 'Ask to borrow a little barley till the harvest' : ams(s) ? 'Ask to borrow a few guilders till the fleet comes in' : mng(s) ? 'Ask to borrow a few sheep till the spring' : rjo(s) ? 'Ask to borrow a few mil-réis till the end of the month' : par(s) ? 'Ask to borrow a few livres till the end of the month' : bos(s) ? 'Ask to borrow a few shillings till the ship comes in' : egy(s) ? 'Ask to borrow a sack of barley till the harvest' : tdr(s) ? 'Ask to borrow a few shillings till quarter day' : prs(s) ? 'Ask to borrow a few abbasis till the end of the month' : jsn(s) ? 'Ask to borrow a little till the harvest' : flo(s) ? 'Ask to borrow a few lire till Saturday' : mgh(s) ? 'Ask to borrow a couple of rupees till the harvest' : rus(s) ? 'Ask to borrow a few rubles till payday' : qng(s) ? 'Ask to borrow a few taels till the New Year' : otm(s) ? 'Ask to borrow a few lira till the end of the month' : mji(s) ? 'Ask to borrow a few yen till the end of the month' : chi(s) ? 'Ask to borrow a few bucks till payday' : wst(s) ? 'Ask to borrow a few dollars till harvest' : vic(s) ? 'Ask to borrow a few shillings till Saturday' : inc(s) ? 'Ask for help with the harvest' : azt(s) ? 'Ask to borrow a few cloaks' : edo(s) ? 'Ask to borrow a bu or two' : sung(s) ? 'Ask to borrow a few strings of cash' : vij(s) ? 'Ask to borrow a few varahas' : mali(s) ? 'Ask to borrow some cowries' : abb(s) ? 'Ask to borrow a few dirhams' : byz(s) ? 'Ask to borrow a few solidi' : greek(s) ? 'Ask to borrow a few drachmas' : viking(s) ? 'Ask to borrow some silver' : roman(s) ? 'Ask to borrow a few denarii' : medieval(s) ? 'Ask to borrow a few shillings' : 'Ask to borrow money', 'Promise', used('ask_help') ?? (ageOf(s, p) < 16 ? 'You are too young.' : undefined));
  add('end', 'Say goodbye', 'End');
  return out;
}

/** Take one conversational turn. Returns the updated session. */
export function talkTurn(s: GameState, p: Person, sess: TalkSession, optId: string): TalkSession {
  const o = s.people[sess.withId]!;
  const opt = talkOptions(s, p, sess).find((x) => x.id === optId);
  if (!opt || opt.locked) return sess;
  const rng = R(s);
  const r = o.rels[p.id] ?? (o.rels[p.id] = { kind: 'friend', aff: 40, trust: 50, respect: 50, since: s.year, last: s.year, mem: [] });
  const v = voice(o);
  const me = (t: string) => sess.lines.push({ who: 'me', text: t });
  const them = (t: string, tone: TalkLine['tone'] = 'neutral') => sess.lines.push({ who: 'them', text: t, tone });
  const note = (t: string) => sess.lines.push({ who: 'note', text: t });
  const stat = (s.world.talk[o.id] ??= { n: 0, last: 0, topics: {} });
  sess.used.push(optId);
  sess.turns += 1;
  const receptive = clamp(0.35 + r.aff / 220 + r.trust / 400 + sess.mood * 0.08 + (p.ext.confidence - 50) / 400, 0.05, 0.95);
  const ok = rng.chance(receptive);
  const name = o.first;

  switch (optId) {
    case 'ask_how': {
      me(`How are you — really?`);
      const ill = o.conditions.find((c) => c.diagnosed);
      if (ill && r.trust > 45) them(`Truthfully? The ${ill.id.replace(/_/g, ' ')} has been wearing me down. Thank you for asking.`, 'hurt');
      else if (!o.job && ageOf(s, o) >= 18 && ageOf(s, o) < 64 && s.era === 'modern') them(v.terse ? 'Still looking for work.' : 'Still looking for work. It’s harder than I expected.', 'cool');
      else if (o.stats.happiness >= 70) them(v.funny ? 'Disgustingly well, thanks.' : 'Happy, honestly. Things are good.', 'happy');
      else them(v.terse ? 'Fine.' : 'Getting by. Some days are better than others.', 'neutral');
      feel(s, o, p, ok ? 3 : 1, 2);
      break;
    }
    case 'ask_family': {
      me(`How’s the family?`);
      const kids = o.children.map((id) => s.people[id]).filter((x): x is Person => !!x && x.alive);
      const sp = person(s, o.spouseId);
      if (kids.length) {
        const k = kids[rng.int(0, kids.length - 1)]!;
        const ka = ageOf(s, k);
        them(`${k.first} is ${ka} now${ka >= 18 && k.job ? ` and working as ${jobTitle(k).toLowerCase()}` : ka < 5 ? ' and into everything' : ''}. ${kids.length > 1 ? `And ${kids.filter((x) => x !== k).map((x) => x.first).join(' and ')} ${kids.length > 2 ? 'are' : 'is'} keeping me busy too.` : ''}`.trim(), 'warm');
      } else if (sp) them(`${sp.first} and I are ${(o.rels[sp.id]?.aff ?? 50) > 60 ? 'doing well' : 'having a rough patch, if I’m honest'}.`, (o.rels[sp.id]?.aff ?? 50) > 60 ? 'warm' : 'cool');
      else them(v.terse ? 'Not much to tell.' : 'It’s just me at the moment. I don’t mind.', 'neutral');
      feel(s, o, p, ok ? 3 : 1, 1);
      break;
    }
    case 'ask_work': {
      me(medieval(s) ? `How goes the work?` : `How’s work going?`);
      if (hei(s)) them(o.trade ? `${o.trade} — and the appointments are coming. ${rng.pick(['The yin-yang master says my direction is closed till spring.', 'Did you see the Empress’s ladies at the festival?', 'Another fire in the palace, they say.'])}` : 'Not much, these days.');
      else if (bom(s)) them(o.trade ? `${o.trade} — it pays the rent, just. ${rng.pick(['The mill is cutting wages again.', 'My brother has gone back to the village.', 'They say there will be a strike.'])}` : 'Not much, these days.');
      else if (mya(s)) them(o.trade ? `${o.trade} — the maize is ${rng.pick(['tall', 'thin', 'late'])} this year. ${rng.pick(['The reservoir is low again.', 'My son has gone with the warriors.', 'The lords want more cloth every year.'])}` : 'Not much, these days.');
      else if (bab(s)) them(o.trade ? `${o.trade} — the barley is good this year. ${rng.pick(['The canal needs dredging again.', 'My brother has gone with the army to the south.', 'The merchant wants a third on the barley.'])}` : 'Not much, these days.');
      else if (ams(s)) them(o.trade ? `${o.trade} — it keeps us in bread and beer. ${rng.pick(['The return fleet is late again.', 'My brother signed on for the Indies.', 'They say the canals will freeze early this year.'])}` : 'Not much, these days.');
      else if (mng(s)) them(o.trade ? `${o.trade} — the herds are fat this year. ${rng.pick(['The winter was hard on the horses.', 'My son has gone west with the tümen.', 'A yam rider came through yesterday, in a terrible hurry.'])}` : 'Not much, these days.');
      else if (rjo(s)) them(o.trade ? `${o.trade} — it pays the rent. ${rng.pick(['The police broke up the roda again last night.', 'Beans are dearer every week.', 'My cousin bought her freedom at last.'])}` : 'Not much, these days.');
      else if (par(s)) them(o.trade ? `${o.trade} — it keeps body and soul together. ${rng.pick(['Bread is dear again.', 'The baker’s loaf was short weight — the section will hear of it.', 'My son has been drawn for the army.'])}` : 'Not much, these days.');
      else if (bos(s)) them(o.trade ? `${o.trade} — it keeps us. ${rng.pick(['Hard money is scarce as hen’s teeth.', 'My brother has shipped out for the West Indies.', 'The selectmen want to widen the street through my garden.'])}` : 'Not much, these days.');
      else if (egy(s)) them(o.trade ? `${o.trade} — it fills the belly. ${rng.pick(['The rations are late again.', 'The scribe of the fields measured my harvest twice, and got two answers.', 'My brother has been called up for the corvée.'])}` : 'Not much, these days.');
      else if (tdr(s)) them(o.trade ? `${o.trade} — we shift. ${rng.pick(['Bread is dear again.', 'The wardens fined me for working after curfew.', 'My cousin has gone for a soldier in Flanders.'])}` : 'Not much, these days.');
      else if (prs(s)) them(o.trade ? `${o.trade} — God is great. ${rng.pick(['Bread is dear again.', 'The guild master wants another pishkesh.', 'My cousin has gone down to the Gulf.'])}` : 'Not much, these days.');
      else if (jsn(s)) them(o.trade ? `${o.trade} — we eat, at least. ${rng.pick(['Rice is dear again.', 'The tax collector took the cloth tax twice this year.', 'My cousin has gone north to Uiju.'])}` : 'Not much, these days.');
      else if (flo(s)) them(o.trade ? `${o.trade} — we get by. ${rng.pick(['Bread is dear again.', 'The guild consuls have raised the dues.', 'My cousin has gone to work in Rome.'])}` : 'Not much, these days.');
      else if (mgh(s)) them(o.trade ? `${o.trade} — by God’s grace. ${rng.pick(['Wheat is dear again.', 'The kotwal’s men took their cut again.', 'My cousin has gone south with the army.'])}` : 'Not much, these days.');
      else if (rus(s)) them(o.trade ? `${o.trade} — we manage. ${rng.pick(['Bread is dearer again.', 'The foreman fined me for whistling.', 'My cousin has gone to America.'])}` : 'Not much, these days.');
      else if (qng(s)) them(o.trade ? `${o.trade} — rice in the bowl, at least. ${rng.pick(['Rice is up again.', 'The guild has raised its dues.', 'My cousin is going to Gold Mountain.'])}` : 'Not much, these days.');
      else if (otm(s)) them(o.trade ? `${o.trade} — God provides. ${rng.pick(['Bread is up again.', 'The guild steward is impossible this year.', 'My cousin is off to America.'])}` : 'Not much, these days.');
      else if (mji(s)) them(o.trade ? `${o.trade} — there is always work. ${rng.pick(['Rice is up again.', 'The tax assessor came round.', 'My son has been called up for his examination.'])}` : 'Not much, these days.');
      else if (chi(s)) them(o.trade ? `${o.trade} — it’s a living. ${rng.pick(['They’re laying off at the plant again.', 'The foreman’s brother-in-law got the promotion.', 'Rent’s due Friday and I’m short.'])}` : 'Not much, these days.');
      else if (wst(s)) them(o.trade ? `${o.trade} — it’s a living. ${rng.pick(['The grasshoppers took the Hendersons’ whole crop.', 'Flour’s up to eight dollars a barrel.', 'They say there’s a new preacher coming out from Ohio.'])}` : 'Not much, these days.');
      else if (vic(s)) them(o.trade ? `${o.trade} — it’s a living. ${rng.pick(['They say the new railway will go right through our street.', 'Bread’s up a ha’penny again.', 'There was a fog so thick last night you couldn’t see your own boots.'])}` : 'Not much, these days.');
      else if (inc(s)) them(o.trade ? `${o.trade} — there is always work. ${rng.pick(['They say the Sapa Inca will come back from the north this year.', 'The storehouses on the hill are full to the roof.', 'A chasqui ran past with news from Quito, but would not stop.'])}` : 'Not much, these days.');
      else if (azt(s)) them(o.trade ? `${o.trade} — it keeps maize on the griddle. ${rng.pick(['They say the tlatoani is building another palace.', 'Maize is dear in the market again.', 'My cousin came back from the wars with a captive!'])}` : 'Not much, these days.');
      else if (edo(s)) them(o.trade ? `${o.trade} — it keeps rice in the pot. ${rng.pick(['They say the new play at the Nakamura-za is the best in years.', 'Rice is up again — the brokers are hoarding.', 'There was a fire in Kanda last night; my cousin lost everything.'])}` : 'Not much, these days.');
      else if (sung(s)) them(o.trade ? `${o.trade} — it keeps rice in the bowl. ${rng.pick(['They say the examiners this year are very strict.', 'The paper money buys less every month.', 'The canal is so full of grain barges you could walk across it.'])}` : 'Not much, these days.');
      else if (vij(s)) them(o.trade ? `${o.trade} — it keeps rice in the pot. ${rng.pick(['They say the Raya is marching on Raichur.', 'A Portuguese ship has landed horses at Bhatkal.', 'The monsoon is late again.'])}` : 'Not much, these days.');
      else if (mali(s)) them(o.trade ? `${o.trade} — it feeds the family. ${rng.pick(['They say the salt caravan is late this year.', 'The river is high; the rice will be good.', 'A griot sang a new song about the Mansa.'])}` : 'Not much, these days.');
      else if (abb(s)) them(o.trade ? `${o.trade} — God provides. ${rng.pick(['They say the caliph paid a poet ten thousand dirhams for one poem.', 'The price of bread has gone up again.', 'A ship from China has come in at Basra.'])}` : 'Not much, these days.');
      else if (byz(s)) them(o.trade ? `${o.trade} — it keeps bread on the table. ${rng.pick(['The Greens won everything at the races again.', 'They say the plague is in Egypt.', 'The prefect has raised the price of bread.'])}` : 'Not much, these days.');
      else if (greek(s)) them(o.trade ? `${o.trade} — it puts bread and oil on the table. ${rng.pick(['The Assembly voted for war again.', 'My brother sails with the fleet in the spring.', 'Business is good while the festivals are on.'])}` : 'Not much, these days.');
      else if (viking(s)) them(o.trade ? `${o.trade} — and fishing when the weather allows. ${rng.pick(['The hay was thin this year.', 'My brother went west with the ships.', 'Pray the winter is short.'])}` : 'I work where I can.', 'neutral');
      else if (roman(s)) them(o.trade ? `${o.trade} — it pays for the rent and the bread, most years. ${rng.pick(['The landlord raised the rent again.', 'Business is good while the games are on.', 'My patron has been generous.'])}` : 'I get by on the grain dole and what my patron gives.', 'neutral');
      else if (medieval(s)) them(o.trade ? `Same as ever — ${o.trade.toLowerCase()} is never finished. ${o.trade.match(/miller/i) ? 'Everyone wants their grain ground at once after harvest.' : o.trade.match(/smith/i) ? 'Ploughshares to mend, always.' : o.trade.match(/ale/i) ? 'The ale-taster came round again.' : 'But it keeps bread on the table.'}` : 'There’s always work on the land.', 'neutral');
      else if (o.job) them(`Still ${jobTitle(o).toLowerCase()} at ${o.job.employer}. ${o.job.perf > 70 ? 'They’ve been very happy with me lately.' : o.job.perf < 35 ? 'My boss isn’t thrilled with me.' : 'Steady enough.'}`, o.job.perf > 70 ? 'happy' : 'neutral');
      else if (o.flags.retired) them('Retired! I recommend it.', 'happy');
      else them(ageOf(s, o) < 18 ? 'I’m still at school.' : 'I’m between jobs.', 'neutral');
      feel(s, o, p, ok ? 2 : 1);
      break;
    }
    case 'gossip': {
      me(medieval(s) ? `What news is there?` : `So — any news?`);
      const heard = s.world.facts.filter((f) => f.about !== p.id && f.about !== o.id && knows(s, o, f.id) && !f.knownBy.includes(p.id) && !f.pub).sort((a, b) => b.w - a.w)[0];
      if (heard && (hasTrait(o, 'sly') || hasTrait(o, 'outgoing') || r.trust > 60)) {
        const who = s.people[heard.about];
        them(`Between us? ${who ? fullName(who) : 'Someone'} ${heard.text}. You didn’t hear it from me.`, 'neutral');
        heard.knownBy.push(p.id);
        note(`You learned something about ${who?.first ?? 'someone'}.`);
      } else if (heard) them('I might have heard something, but it’s not my place to say.', 'cool');
      else them(hei(s) ? 'Nothing the whole court doesn’t already know.' : bom(s) ? 'Nothing the whole chawl doesn’t already know.' : mya(s) ? 'Nothing the whole plaza doesn’t already know.' : bab(s) ? 'Nothing the whole gate doesn’t already know.' : ams(s) ? 'Nothing the whole Exchange doesn’t already know.' : mng(s) ? 'Nothing the whole camp doesn’t already know.' : rjo(s) ? 'Nothing the whole Rua do Ouvidor doesn’t already know.' : par(s) ? 'Nothing the whole Palais-Royal doesn’t already know.' : bos(s) ? 'Nothing the whole town meeting doesn’t already know.' : egy(s) ? 'Nothing the whole well doesn’t already know.' : tdr(s) ? 'Nothing that isn’t being said in Paul’s Walk already.' : prs(s) ? 'Nothing the whole bazaar doesn’t already know.' : jsn(s) ? 'Nothing that isn’t being said at every well in the city.' : flo(s) ? 'Nothing that isn’t being said in every shop on the Mercato Vecchio.' : mgh(s) ? 'Nothing the whole bazaar doesn’t already know.' : rus(s) ? 'Nothing that the yard-keeper hasn’t already told the police.' : qng(s) ? 'Nothing that isn’t being said in every teahouse.' : otm(s) ? 'Nothing the coffeehouse doesn’t already know.' : mji(s) ? 'Nothing that isn’t already in the Yomiuri.' : chi(s) ? 'Nothing that wasn’t in the Tribune this morning.' : wst(s) ? 'Nothing that wasn’t in the newspaper last week.' : vic(s) ? 'Nothing that isn’t in the penny papers already.' : inc(s) ? 'Nothing the chasquis haven’t already carried.' : azt(s) ? 'Nothing that isn’t already being said in the market.' : edo(s) ? 'Nothing that isn’t already being said in every bathhouse.' : sung(s) ? 'Nothing the storytellers aren’t already telling.' : vij(s) ? 'Nothing that isn’t already being said in every bazaar.' : mali(s) ? 'Nothing the griots haven’t already sung about.' : abb(s) ? 'Nothing that hasn’t already been told in every bookshop in the souk.' : byz(s) ? 'Nothing that hasn’t already been chanted in the Hippodrome.' : greek(s) ? 'Nothing that hasn’t already been shouted across the agora.' : viking(s) ? 'Nothing that hasn’t already been told at every hearth in the fjord.' : roman(s) ? 'Nothing that hasn’t already been scrawled on every wall in the Subura.' : medieval(s) ? 'Nothing that hasn’t already gone round the alehouse twice.' : 'Honestly, nothing exciting.', 'neutral');
      break;
    }
    case 'reminisce': {
      const m = strongest(r.mem, 1)!;
      me(`Do you remember — ${ago(s, m.y)} — when you said I ${m.t}?`);
      them(v.warm ? `Of course I remember. I think about it more often than you’d guess.` : v.funny ? `How could I forget? I still tell people about it.` : `I remember.`, 'warm');
      feel(s, o, p, Math.round(3 + m.w / 3), 2);
      remember(s, o, p.id, 'we talked for hours about old times', 3);
      break;
    }
    case 'about_me': {
      const block = s.journal.slice(-2).flatMap((y) => y.lines).filter((l) => l.tone === 'big' || l.tone === 'good');
      const pick = block[block.length - 1];
      if (pick) {
        me(pick.t.replace(/^I /, 'I '));
        them(ok ? (v.warm ? 'That’s wonderful. I’m proud of you.' : 'Good for you.') : v.blunt ? 'Right. Well.' : 'Oh. Good.', ok ? 'happy' : 'cool');
        addFact(s, p.id, 'news', pick.t.replace(/^I /, '').replace(/\.$/, ''), false, [o.id], 3);
      } else {
        me('Honestly? Not much has happened lately.');
        them(v.funny ? 'Then let’s make something happen.' : 'Quiet can be good.', 'neutral');
      }
      feel(s, o, p, ok ? 2 : 0, 2);
      break;
    }
    case 'confide': {
      const f = s.world.facts.find((x) => x.about === p.id && !x.pub && !x.knownBy.includes(o.id))!;
      me(`Can I tell you something? I ${f.text}.`);
      f.knownBy.push(o.id);
      const shock = f.kind === 'crime' ? (hasTrait(o, 'honest') ? -10 : -4) : 2;
      them(shock < 0 ? (hasTrait(o, 'honest') ? 'I… I wish you hadn’t told me that.' : 'I won’t pretend that doesn’t worry me. But thank you for trusting me.') : 'Thank you for telling me. It stays between us.', shock < 0 ? 'cool' : 'warm');
      feel(s, o, p, shock, 8, shock < 0 ? -4 : 1, { t: 'trusted me with a secret', w: 5 });
      break;
    }
    case 'joke': {
      me(hei(s) ? rng.pick(['They say Michinaga’s daughter will be the next empress.', 'I hear one of the Empress’s ladies is writing a tale about a shining prince.', 'They say a fox spirit was seen in the Right Capital.']) : bom(s) ? rng.pick(['They say Gandhi will be arrested again.', 'I hear the new talkie has twelve songs.', 'They say the mill owners have met the Governor.']) : mya(s) ? rng.pick(['They say the king saw his ancestor in the smoke.', 'I hear Calakmul’s warriors were seen near the lakes.', 'They say the daykeepers have found a bad day coming.']) : bab(s) ? rng.pick(['They say the king writes to every governor himself, about every canal.', 'I hear the diviners found a bad omen in the liver this morning.', 'They say Rim-Sin of Larsa is ninety years old and still won’t die.']) : ams(s) ? rng.pick(['They say a single tulip bulb went for the price of a house.', 'I hear the Company’s ships are home with pepper enough to sink the Dam.', 'They say the burgomasters’ sons get every post in the city.']) : mng(s) ? rng.pick(['They say the khan’s sons are quarrelling again.', 'I hear the armies have reached the sea in the west.', 'They say a Frankish priest has come to argue with the shamans.']) : rjo(s) ? rng.pick(['They say the Emperor reads Sanskrit and Hebrew.', 'I hear Patrocínio is hiding runaways in his newspaper office.', 'They say the yellow fever is back on the ships.']) : par(s) ? rng.pick(['They say the Queen spent a million on a necklace.', 'I hear the bakers are hoarding flour to drive up the price.', 'They say there will be barricades tonight in the Faubourg.']) : bos(s) ? rng.pick(['They say the Governor writes letters to London about us.', 'I hear the Sons of Liberty met at the Green Dragon last night.', 'They say a ship from Canton came in with tea and silk.']) : egy(s) ? rng.pick(['They say the king has two hundred children.', 'I hear the Medjay caught robbers in the Valley again.', 'They say the vizier is coming to inspect the granary.']) : tdr(s) ? rng.pick(['They say the Queen will never marry.', 'I hear the Spaniards are building a great fleet.', 'They say there is a new play at the Globe with a ghost in it.']) : prs(s) ? rng.pick(['They say the Shah has a new favourite.', 'I hear the Afghans are stirring in Kandahar.', 'They say the Armenians of Julfa have a ship in Venice.']) : jsn(s) ? rng.pick(['They say the Westerners will be out by spring.', 'I hear there are foreign ships off the coast again.', 'They say a slave bought his freedom and a yangban title in the same year.']) : flo(s) ? rng.pick(['They say the Medici are plotting to come back.', 'I hear a painter has been arrested for digging up corpses to draw them.', 'They say the Pope is furious with the city again.']) : mgh(s) ? rng.pick(['They say the Emperor is ill again.', 'I hear the English have brought the Emperor a coach with glass windows.', 'They say the treasury seized a noble’s house the day he died.']) : rus(s) ? rng.pick(['They say the students are making bombs on Vasilievsky Island.', 'I hear bread will be dearer next month.', 'Somebody saw the Tsar’s sledge on the Nevsky without any guards.']) : qng(s) ? rng.pick(['They say the foreigners’ ships sail against the wind on fire and smoke.', 'I hear the examiner this year can be bought.', 'Somebody’s cousin came back rich from Gold Mountain.']) : otm(s) ? rng.pick(['They say the Sultan has spies in every coffeehouse.', 'I hear there was another fire in Aksaray last night.', 'Somebody says the Franks in Pera eat frogs.']) : mji(s) ? rng.pick(['They say the railway will reach Aomori next year.', 'I hear the silk mill in Okaya is taking girls again.', 'Somebody saw a foreigner eating raw beef in Yokohama — imagine.']) : chi(s) ? rng.pick(['They say the alderman’s nephew got the contract for the new bridge.', 'I hear the bank on Ashland Avenue is in trouble.', 'Somebody said the Cubs might actually win it this year.']) : wst(s) ? rng.pick(['They say the railroad’s coming through, and land by the depot will be worth a fortune.', 'Somebody’s been stealing horses out of the livery at night.', 'I hear there’s gold up the north fork, if you believe a word a miner says.']) : vic(s) ? rng.pick(['They say the Queen hasn’t smiled since the Prince died.', 'I hear there’s a man at the Egyptian Hall who can make a table float.', 'Somebody’s been selling diseased meat in Leadenhall.']) : inc(s) ? rng.pick(['They say a condor circled the Coricancha three times.', 'I hear the quipu-keepers found a mistake in the count of llamas.', 'Someone saw a rainbow over Sacsayhuamán at dawn — a good sign.']) : azt(s) ? rng.pick(['They say the merchants saw a two-headed bird on the coast.', 'I hear the ball game at the palace was won by a commoner.', 'Someone heard the weeping woman again last night.']) : edo(s) ? rng.pick(['They say a new print of the star Danjūrō sold out in a morning.', 'I hear the magistrate let a thief go because his mother was starving.', 'Someone saw a fox spirit on the Sumida embankment.']) : sung(s) ? rng.pick(['They say the emperor has painted another crane.', 'I hear a boy of seventeen came first in the palace examination.', 'There is news from the north — the Jurchens are restless.']) : vij(s) ? rng.pick(['They say a diamond as big as a hen’s egg was sold in the bazaar.', 'I hear Tenali Ramakrishna made a fool of a minister again.', 'The sultans are quarrelling among themselves.']) : mali(s) ? rng.pick(['They say the Mansa is going to Mecca.', 'I hear a nugget the size of a stone was found at Bure.', 'The Tuareg were seen near Walata.']) : abb(s) ? rng.pick(['They say a new book of al-Jahiz is out.', 'I hear the vizier has been arrested.', 'Someone saw a comet over the Round City.']) : byz(s) ? rng.pick(['They say Belisarius is sailing for Italy.', 'I hear the empress has had another official arrested.', 'Someone saw a comet over the Golden Horn.']) : greek(s) ? rng.pick(['They say the Spartans are mustering again.', 'I hear a new comedy mocks the generals.', 'Someone saw an owl on the Acropolis — a good sign.']) : viking(s) ? rng.pick(['They say a whale beached itself at the head of the fjord.', 'I hear the king’s men are counting cows again.']) : roman(s) ? rng.pick(['They say the emperor’s horse dines better than the Senate.', 'My landlord says the building is perfectly safe. He lives on the other side of the city.']) : medieval(s) ? rng.pick(['Did you hear the reeve tried to count the geese and came up two short — both of them were his?', 'They say the miller’s thumb is made of gold — it’s been on the scales long enough.']) : rng.pick(['I told my plants a joke yesterday. Nothing. Tough crowd.', 'My phone autocorrected “on my way” to “one my whey”. Cheese emergency.']));
      const lands = hasTrait(o, 'funny') ? 0.85 : hasTrait(o, 'cold') || hasTrait(o, 'perfectionist') ? 0.25 : receptive;
      if (rng.chance(lands)) { them(v.funny ? 'Ha! That’s terrible. I love it.' : 'Ha! You haven’t changed.', 'happy'); feel(s, o, p, 4, 1); sess.mood += 0.4; }
      else { them(v.blunt ? 'That’s not funny.' : '…Right.', 'cool'); feel(s, o, p, -2); sess.mood -= 0.4; }
      break;
    }
    case 'compliment': {
      me(o.job && s.era === 'modern' ? `You’re really good at what you do, you know.` : `You always know how to make people feel welcome.`);
      if (hasTrait(o, 'humble')) them('Oh, stop it. But — thank you.', 'warm');
      else if (hasTrait(o, 'proud')) them('I know. But it’s nice to hear.', 'happy');
      else them(ok ? 'That means a lot coming from you.' : 'Thanks, I suppose.', ok ? 'warm' : 'neutral');
      feel(s, o, p, ok ? 4 : 1, 0, 1);
      break;
    }
    case 'comfort': {
      me('Whatever it is, you don’t have to carry it alone.');
      them(hasTrait(o, 'proud') && !ok ? 'I don’t need pity.' : 'Thank you. I needed to hear that.', hasTrait(o, 'proud') && !ok ? 'cool' : 'warm');
      if (!(hasTrait(o, 'proud') && !ok)) { o.stats.happiness = Math.round(clamp(o.stats.happiness + 4)); feel(s, o, p, 6, 4, 1, { t: 'was there for me when I was low', w: 7 }); sess.mood += 0.6; }
      break;
    }
    case 'apologise': {
      const pledge = s.world.pledges.filter((x) => x.from === p.id && x.to === o.id && x.state === 'broken').sort((a, b) => b.due - a.due)[0];
      const m = strongest(r.mem.filter((x) => x.y >= s.year - 15), -1);
      const what = pledge ? `for breaking my promise ${pledge.what}` : m ? `for when I ${m.t.replace(/^I /, '')}` : 'for everything';
      me(`I’m sorry ${what}.`);
      const weight = Math.abs(m?.w ?? 6) + (pledge ? 4 : 0);
      const forgiving = hasTrait(o, 'forgiving') ? 0.25 : hasTrait(o, 'grudging') ? -0.25 : 0;
      const priorApologies = stat.topics['apology'] ?? 0;
      const accept = rng.chance(clamp(receptive + forgiving - weight / 60 - priorApologies * 0.08, 0.05, 0.95));
      stat.topics['apology'] = priorApologies + 1;
      if (accept) { them(v.warm ? 'Thank you. I forgive you — I just needed to hear it.' : 'Alright. Apology accepted. Don’t make me regret it.', 'warm'); feel(s, o, p, 5, 6, 2, { t: `apologised ${what}`, w: Math.min(12, weight * 0.6) }); sess.mood += 0.8; }
      else { them(priorApologies >= 2 ? 'You always say sorry. Nothing changes.' : 'Sorry doesn’t undo it.', 'hurt'); feel(s, o, p, -1); sess.mood -= 0.3; }
      break;
    }
    case 'debate': {
      me(viking(s) ? 'Kings! We managed well enough with jarls and the Thing.' : roman(s) ? 'The emperor spends our grain money on games while the tenements burn.' : medieval(s) ? 'The lord takes too much — two days a week on his demesne while our own crops rot.' : 'I think the government has got this completely wrong.');
      const agrees = rng.chance(0.45);
      if (agrees) { them(viking(s) ? 'Say that at the Thing, if you have the friends for it.' : roman(s) ? 'Lower your voice — there are informers everywhere.' : medieval(s) ? 'Say it louder and the reeve will hear — but you’re not wrong.' : 'Finally, someone who sees it.', 'happy'); feel(s, o, p, 3, 0, 2); }
      else if (hasTrait(o, 'hotheaded') || hasTrait(o, 'stubborn')) { them('That’s nonsense and you know it.', 'cool'); feel(s, o, p, -5, -1, -1, { t: 'we argued', w: -3 }); sess.mood -= 0.8; }
      else { them('I see it differently. But fair enough.', 'neutral'); feel(s, o, p, 0, 0, 2); }
      break;
    }
    case 'flirt': {
      me(rng.pick(['You look especially good today.', 'I could listen to you talk all day.', 'Has anyone told you that you have a lovely smile?']));
      const attraction = clamp(compatibility(p, o) / 100 * 0.6 + (p.stats.looks - 50) / 200 + r.aff / 300 + (isRomantic(p.rels[o.id]?.kind) ? 0.35 : 0) + sess.mood * 0.05, 0.03, 0.95);
      if (rng.chance(attraction)) { them(isRomantic(p.rels[o.id]?.kind) ? 'Still trying to charm me after all this time? It’s working.' : 'Are you flirting with me? …Don’t stop.', 'happy'); feel(s, o, p, 6, 1, 0, { t: 'flirted with me', w: 4 }); sess.mood += 0.6; }
      else { them(v.blunt ? 'I’m not interested. Please don’t.' : 'That’s sweet, but I don’t see you that way.', 'cool'); feel(s, o, p, -3, -1); sess.mood -= 0.6; }
      break;
    }
    case 'promise_visit': {
      me(`I promise I’ll make more time for you this year.`);
      s.world.pledges.push({ id: 'pg' + (s.nextId += 1).toString(36), from: p.id, to: o.id, what: 'to make more time for them', kind: 'visit', made: s.year, due: s.year + 1, state: 'open' });
      const doubts = s.world.pledges.filter((x) => x.from === p.id && x.to === o.id && x.state === 'broken').length;
      them(doubts ? `You said that before. I’ll believe it when I see it.` : `I’ll hold you to that.`, doubts ? 'cool' : 'warm');
      feel(s, o, p, doubts ? 0 : 3, doubts ? -2 : 2);
      note('Promise made: see them again before the end of next year.');
      break;
    }
    case 'ask_help': {
      const amt = hei(s) ? 50 : bom(s) ? 320 : mya(s) ? 500 : bab(s) ? 180 : ams(s) ? 100 : mng(s) ? 20 : rjo(s) ? 5000 : par(s) ? 100 : bos(s) ? 240 : egy(s) ? 50 : tdr(s) ? 240 : prs(s) ? 50 : jsn(s) ? 100 : flo(s) ? 300 : mgh(s) ? 200 : rus(s) ? 500 : qng(s) ? 300 : otm(s) ? 500 : mji(s) ? 200 : chi(s) ? 1000 : wst(s) ? 500 : vic(s) ? 480 : inc(s) ? 60 : azt(s) ? 500 : edo(s) ? 2000 : sung(s) ? 3000 : vij(s) ? 30 : mali(s) ? 2000 : abb(s) ? 6 * 30 : byz(s) ? 180 * 3 : greek(s) ? 6 * 20 : viking(s) ? 40 : roman(s) ? 100 * 4 : medieval(s) ? 48 * 4 : price(s, p.country, 500);
      me(hei(s) ? 'Could you lend me half a koku of rice till the appointments?' : bom(s) ? 'Could you lend me five rupees till pay-day?' : mya(s) ? 'Could you lend me five cloaks till the harvest?' : bab(s) ? 'Could you lend me a shekel of silver till the harvest?' : ams(s) ? 'Could you lend me five guilders till the fleet comes in?' : mng(s) ? 'Could you lend me two liang of silver till the autumn?' : rjo(s) ? 'Could you lend me five mil-réis till the end of the month?' : par(s) ? 'Could you lend me five livres till the end of the month?' : bos(s) ? 'Could you lend me five shillings till my ship comes in?' : egy(s) ? 'Could you lend me five deben of copper till the harvest?' : tdr(s) ? 'Could you lend me five shillings till quarter day?' : prs(s) ? 'Could you lend me twenty-five abbasis till the end of the month?' : jsn(s) ? 'Could you lend me a nyang till the harvest?' : flo(s) ? 'Could you lend me three lire till Saturday?' : mgh(s) ? 'Could you lend me two rupees till the harvest?' : rus(s) ? 'Could you lend me five rubles till payday?' : qng(s) ? 'Could you lend me three taels until the New Year?' : otm(s) ? 'Could you lend me five lira until the end of the month?' : mji(s) ? 'Could you lend me two yen until the end of the month?' : chi(s) ? 'Could you lend me ten bucks till payday?' : wst(s) ? 'Could you lend me five dollars till the harvest?' : vic(s) ? 'Could you lend me ten shillings till Saturday?' : inc(s) ? 'Could you spare three bolts of cloth until the harvest?' : azt(s) ? 'Could you lend me five cloaks until the harvest?' : edo(s) ? 'Could you lend me two bu until the end of the month?' : sung(s) ? 'Could you lend me three strings of cash until the New Year?' : vij(s) ? 'Could you lend me three varahas until the harvest?' : mali(s) ? 'Could you lend me two thousand cowries until the harvest?' : abb(s) ? 'Could you lend me thirty dirhams until the caravans come?' : byz(s) ? 'Could you lend me three solidi until the spring?' : greek(s) ? 'Could you lend me twenty drachmas until the harvest?' : viking(s) ? `Could you lend me a couple of ounces of silver until the ships come home?` : roman(s) ? `Could you lend me twenty-five denarii until the Kalends?` : medieval(s) ? `Could you spare four shillings until Michaelmas?` : `Could you lend me ${money(s, amt)}? I’ll pay you back.`);
      const can = o.cash >= amt * 2;
      const generous = hasTrait(o, 'generous') ? 0.25 : hasTrait(o, 'frugal') ? -0.2 : 0;
      if (can && rng.chance(clamp(r.trust / 120 + r.aff / 300 + generous, 0.05, 0.9))) {
        o.cash -= amt;
        pay(s, p, amt, 'Loans', `Borrowed from ${fullName(o)}`);
        s.world.pledges.push({ id: 'pg' + (s.nextId += 1).toString(36), from: p.id, to: o.id, what: `to repay ${money(s, amt)}`, kind: 'money', amount: amt, made: s.year, due: s.year + 2, state: 'open' });
        them('Alright. But I need it back.', 'neutral');
        note(`Borrowed ${money(s, amt)}. Repay it within two years (from their profile).`);
        feel(s, o, p, -1, -2);
      } else them(can ? 'I’m sorry, I can’t.' : 'I wish I could. I’m stretched thin myself.', 'cool');
      break;
    }
    case 'end': {
      me(rng.pick(['I should get going.', 'Let’s do this again soon.', 'Take care of yourself.']));
      them(sess.mood > 1 ? (v.warm ? 'Don’t be a stranger.' : 'See you soon.') : sess.mood < -0.5 ? 'Fine.' : 'Bye, then.', sess.mood > 1 ? 'warm' : sess.mood < -0.5 ? 'cool' : 'neutral');
      sess.ended = true;
      break;
    }
  }
  if (sess.turns >= MAX_TURNS && !sess.ended) { note(`${name} has to go.`); sess.ended = true; }
  if (sess.ended) finishTalk(s, p, sess);
  return sess;
}

/** Book-keeping when a conversation ends: contact time, a summary memory if it mattered. */
export function finishTalk(s: GameState, p: Person, sess: TalkSession): void {
  const o = s.people[sess.withId];
  if (!o) return;
  const st = (s.world.talk[o.id] ??= { n: 0, last: 0, topics: {} });
  st.n += 1;
  st.last = s.year;
  st.lastMood = sess.mood;
  for (const t of sess.used) st.topics[t] = (st.topics[t] ?? 0) + 1;
  const r = o.rels[p.id];
  if (r) r.last = s.year;
  const mine = p.rels[o.id];
  if (mine) mine.last = s.year;
  if (sess.mood >= 2) remember(s, o, p.id, 'we had a long, lovely talk', 2);
  else if (sess.mood <= -1.5) remember(s, o, p.id, 'our conversation went badly', -2);
  if (sess.turns >= 3 && p.id === s.playerId && (sess.mood >= 2 || sess.mood <= -1.5)) log(s, sess.mood >= 2 ? `${o.first} and I had a long talk ${sess.setting}. It did us both good.` : `A talk with ${o.first} went badly.`, sess.mood >= 2 ? 'good' : 'bad');
}

/** Paying back a loan you promised to repay. */
export function repay(s: GameState, p: Person, otherId: string): string {
  const pl = s.world.pledges.find((x) => x.from === p.id && x.to === otherId && x.kind === 'money' && x.state === 'open');
  const o = person(s, otherId);
  if (!pl || !o) return 'You don’t owe them anything.';
  const amt = pl.amount ?? 0;
  if (p.cash < amt) return `You need ${money(s, amt)}.`;
  pay(s, p, -amt, 'Loans', `Repaid ${fullName(o)}`);
  o.cash += amt;
  p.flags['repaid:' + o.id] = (p.flags['repaid:' + o.id] ?? 0) + amt;
  pl.state = 'kept';
  feel(s, o, p, 4, 10, 3, { t: 'paid back what they owed me', w: 6 });
  return `You paid ${o.first} back ${money(s, amt)}. ${cap(heShe(o))} looked relieved.`;
}

export function relLabelFor(s: GameState, p: Person, o: Person): string {
  const k = p.rels[o.id]?.kind;
  return k ? relLabel(p, o, k) : 'Acquaintance';
}
