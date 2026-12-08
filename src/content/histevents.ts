// Life events with choices for the year-by-year historical eras (0.31.0): Athens,
// Constantinople, Baghdad, Mali, Vijayanagara and Song China. Twenty everyday
// situations are shared, written for each city and faith; three more belong to
// each place alone. Money is counted in "keeps": what one person costs to feed,
// clothe and house for a year in that era, so a fire costs the same share of a
// household’s means in Athens as in Kaifeng. Events never kill; they hurt.
import type { EventDef, EvCtx } from '../engine/events.js';
import type { Person, RelKind } from '../engine/types.js';
import type { Era } from '../engine/itypes.js';
import { stat, ext, pay, money, ageOf, person } from '../engine/core.js';
import { katunEnd } from './maya.js';

type HistEra = 'greek' | 'byzantine' | 'abbasid' | 'mali' | 'vijayanagara' | 'song' | 'edo' | 'aztec' | 'inca' | 'victorian' | 'frontier' | 'chicago' | 'meiji' | 'ottoman' | 'qing' | 'russia' | 'mughal' | 'florence' | 'joseon' | 'persia' | 'tudor' | 'egypt' | 'boston' | 'paris' | 'rio' | 'mongol' | 'amsterdam' | 'babylon' | 'maya' | 'bombay' | 'heian' | 'roman' | 'viking';
const HIST: HistEra[] = ['greek', 'byzantine', 'abbasid', 'mali', 'vijayanagara', 'song', 'edo', 'aztec', 'inca', 'victorian', 'frontier', 'chicago', 'meiji', 'ottoman', 'qing', 'russia', 'mughal', 'florence', 'joseon', 'persia', 'tudor', 'egypt', 'boston', 'paris', 'rio', 'mongol', 'amsterdam', 'babylon', 'maya', 'bombay', 'heian', 'roman', 'viking'];

/** One person’s keep for a year, in each era’s smallest coin. */
const KEEP: Record<HistEra, number> = { greek: 420, byzantine: 630, abbasid: 270, mali: 2600, vijayanagara: 24, song: 10000, edo: 4800, aztec: 2000, inca: 70, victorian: 13440, frontier: 10000, chicago: 45000, meiji: 2800, ottoman: 700, qing: 1200, russia: 5500, mughal: 1400, florence: 4500, joseon: 600, persia: 350, tudor: 2880, egypt: 400, boston: 7200, paris: 2200, rio: 120000, mongol: 30, amsterdam: 1400, babylon: 720, maya: 1500, bombay: 4480, heian: 160, roman: 2800, viking: 300 };
const era = (c: EvCtx) => c.s.era as HistEra;
const K = (c: EvCtx, k: number) => Math.max(1, Math.round(KEEP[era(c)] * k));
const M = (c: EvCtx, k: number) => money(c.s, K(c, k));
function spend(c: EvCtx, k: number, d: string): number { const a = Math.min(K(c, k), Math.max(0, c.p.cash)); if (a) pay(c.s, c.p, -a, 'Living', d); return a; }
function gain(c: EvCtx, k: number, d: string): number { const a = K(c, k); pay(c.s, c.p, a, 'Gifts', d); return a; }
const afford = (k: number) => (c: EvCtx) => (c.p.cash >= K(c, k) ? undefined : `You need ${M(c, k)}.`);
const ES = (c: EvCtx) => ({ greek: c.s.greek, byzantine: c.s.byz, abbasid: c.s.abb, mali: c.s.mali, vijayanagara: c.s.vij, song: c.s.song, edo: c.s.edo, aztec: c.s.az, inca: c.s.inca, victorian: c.s.vic, frontier: c.s.west, chicago: c.s.chi, meiji: c.s.meiji, ottoman: c.s.otto, qing: c.s.qing, russia: c.s.rus, mughal: c.s.mug, florence: c.s.flo, joseon: c.s.jos, persia: c.s.per, tudor: c.s.tud, egypt: c.s.egy, boston: c.s.bos, paris: c.s.par, rio: c.s.rio, mongol: c.s.mon, amsterdam: c.s.ams, babylon: c.s.bab, maya: c.s.maya, bombay: c.s.bom, heian: c.s.heian } as Record<string, { standing: number } | undefined>)[c.s.era];
/** standing among one’s peers: dignitas in Rome, honour among the Norse */
const stand = (c: EvCtx, d: number) => {
  const [o, k] = c.s.era === 'roman' ? [c.s.rome as unknown as Record<string, number> | undefined, 'dignitas'] : c.s.era === 'viking' ? [c.s.norse as unknown as Record<string, number> | undefined, 'honour'] : [ES(c) as unknown as Record<string, number> | undefined, 'standing'];
  if (o && typeof o[k] === 'number') o[k] = Math.max(0, Math.min(100, o[k]! + d));
};
const bond = (c: EvCtx, d: number) => { const r = c.o ? c.p.rels[c.o.id] : undefined; if (r) r.aff = Math.max(0, Math.min(100, r.aff + d)); };
function rel(c: EvCtx, kinds: RelKind[], f?: (o: Person) => boolean): Person | undefined {
  const opts = Object.entries(c.p.rels).filter(([, r]) => kinds.includes(r.kind)).map(([id]) => c.s.people[id]).filter((o): o is Person => !!o && o.alive && (!f || f(o)));
  return opts.length ? c.rng.pick(opts) : undefined;
}
const O = (c: EvCtx) => c.o!;
const they = (o: Person) => (o.gender === 'male' ? 'he' : 'she');
const them = (o: Person) => (o.gender === 'male' ? 'him' : 'her');
const man = (c: EvCtx) => c.p.gender === 'male';

// ------------------------------------------------------------ the flavour of each place
function faith(c: EvCtx): string {
  switch (era(c)) {
    case 'abbasid': return c.s.abb?.faith ?? 'muslim';
    case 'mali': return c.s.mali?.faith ?? 'muslim';
    case 'vijayanagara': return c.s.vij?.faith ?? 'hindu';
    case 'song': return c.s.song?.faith ?? 'buddhist';
    case 'edo': return c.s.edo?.faith ?? 'pureland';
    case 'aztec': return c.s.year >= 1522 ? 'christian' : 'mexica';
    case 'inca': return c.s.year >= 1534 ? 'christian' : 'andean';
    case 'victorian': return c.s.vic?.faith === 'jewish' ? 'jewish' : 'christian';
    case 'mongol': return c.s.mon?.faith ?? 'tengri';
    case 'babylon': return c.s.bab?.faith ?? 'marduk';
    case 'maya': return c.s.maya?.faith ?? 'maize';
    case 'heian': return c.s.heian?.faith === 'kami' ? 'kami' : 'buddhist';
    case 'bombay': return c.s.bom?.faith === 'catholic' ? 'christian' : c.s.bom?.faith ?? 'hindu';
    case 'amsterdam': return c.s.ams?.faith === 'jewish' ? 'jewish' : c.s.ams?.faith === 'catholic' ? 'catholic' : 'protestant';
    case 'rio': return c.s.rio?.faith === 'candomble' ? 'candomble' : 'catholic';
    case 'paris': return c.s.par?.faith === 'jewish' ? 'jewish' : c.s.par?.faith === 'protestant' ? 'protestant' : 'catholic';
    case 'boston': return c.s.bos?.faith === 'anglican' ? 'anglican' : 'protestant';
    case 'egypt': return c.s.egy?.faith === 'aten' ? 'aten' : 'amun';
    case 'tudor': return c.s.tud?.faith === 'catholic' ? 'catholic' : 'protestant';
    case 'persia': return c.s.per?.faith === 'armenian' ? 'christian' : c.s.per?.faith === 'jewish' ? 'jewish' : c.s.per?.faith === 'zoroastrian' ? 'zoroastrian' : c.s.per?.faith === 'babi' ? 'babi' : 'muslim';
    case 'joseon': return c.s.jos?.faith === 'buddhist' ? 'buddhist' : c.s.jos?.faith === 'catholic' ? 'catholic' : c.s.jos?.faith === 'donghak' ? 'donghak' : 'confucian';
    case 'florence': return c.s.flo?.faith === 'jewish' ? 'jewish' : 'catholic';
    case 'mughal': return c.s.mug?.faith === 'hindu' ? 'hindu' : c.s.mug?.faith === 'jain' ? 'jain' : 'muslim';
    case 'russia': return c.s.rus?.faith === 'jewish' ? 'jewish' : c.s.rus?.faith === 'orthodox' ? 'orthodox' : 'christian';
    case 'qing': return c.s.qing?.people === 'manchu' ? 'buddhist' : 'chinese';
    case 'ottoman': return c.s.otto?.millet === 'muslim' ? 'muslim' : c.s.otto?.millet === 'jewish' ? 'jewish' : c.s.otto?.millet === 'armenian' ? 'armenian' : 'christian';
    case 'meiji': return c.s.meiji?.faith === 'christian' ? 'christian' : 'buddhist';
    case 'chicago': return c.s.chi?.origin === 'jewish' ? 'jewish' : c.s.chi?.origin === 'black' ? 'baptist' : c.s.chi?.origin === 'american' ? 'protestant' : 'catholic';
    case 'frontier': return c.s.west?.origin === 'chinese' ? 'chinese' : c.s.west?.origin === 'irish' || c.s.west?.origin === 'californio' ? 'catholic' : 'protestant';
    case 'roman': return 'roman';
    case 'viking': return c.s.norse?.faith ?? 'old';
    case 'byzantine': return 'christian';
    default: return 'pagan';
  }
}
function god(c: EvCtx): string {
  const f = faith(c);
  if (era(c) === 'greek') return 'the gods';
  if (era(c) === 'victorian') return 'God';
  if (era(c) === 'boston') return 'God';
  if (era(c) === 'heian') return f === 'kami' ? 'the kami' : 'the Buddha and Amida';
  if (era(c) === 'bombay') return f === 'zoroastrian' ? 'Ahura Mazda' : f === 'muslim' ? 'God' : f === 'christian' ? 'God and Our Lady' : 'Ganpati and the goddess';
  if (era(c) === 'maya') return f === 'chaak' ? 'Chaak' : f === 'kawiil' ? 'K’awiil' : f === 'itzamnaaj' ? 'Itzamnaaj' : f === 'ixchel' ? 'the Moon Goddess' : 'the Maize God';
  if (era(c) === 'babylon') return f === 'shamash' ? 'Shamash' : f === 'ishtar' ? 'Ishtar' : f === 'sin' ? 'Sin' : f === 'enlil' ? 'Enlil' : 'Marduk';
  if (era(c) === 'amsterdam') return f === 'jewish' ? 'God' : f === 'catholic' ? 'God, the Virgin and the saints' : 'God';
  if (era(c) === 'mongol') return f === 'muslim' ? 'God' : f === 'christian' ? 'God and the Messiah' : f === 'buddhist' ? 'the Buddha' : 'Eternal Blue Heaven';
  if (era(c) === 'rio') return f === 'candomble' ? 'the orixás' : 'God and Our Lady';
  if (era(c) === 'paris') return f === 'catholic' ? 'God, the Virgin and Saint Geneviève' : 'God';
  if (era(c) === 'egypt') return f === 'aten' ? 'the Aten' : 'Amun and the gods';
  if (era(c) === 'tudor') return f === 'catholic' ? 'God, the Virgin and the saints' : 'God';
  if (era(c) === 'persia') return f === 'christian' ? 'God and Saint Gregory the Illuminator' : f === 'zoroastrian' ? 'Ahura Mazda' : f === 'babi' ? 'God and His Manifestation' : f === 'jewish' ? 'God' : 'God and the Imams';
  if (era(c) === 'joseon') return f === 'catholic' ? 'the Lord of Heaven' : f === 'donghak' ? 'Hanul-nim, the Lord of Heaven' : f === 'buddhist' ? 'the Buddha and Gwaneum' : 'Heaven and the ancestors';
  if (era(c) === 'florence') return f === 'jewish' ? 'God' : 'God, the Virgin and San Giovanni';
  if (era(c) === 'mughal') return f === 'hindu' ? 'Ram and Krishna' : f === 'jain' ? 'the Jinas' : 'God';
  if (era(c) === 'russia') return f === 'jewish' ? 'God' : f === 'orthodox' ? 'God and the Mother of God' : 'God and the saints';
  if (era(c) === 'qing') return 'the ancestors and the gods of the temple';
  if (era(c) === 'ottoman') return f === 'armenian' ? 'God and Saint Gregory the Illuminator' : f === 'christian' ? 'God and the saints' : 'God';
  if (era(c) === 'meiji') return f === 'christian' ? 'God and the Virgin' : 'the kami and the Buddha';
  if (era(c) === 'chicago') return f === 'jewish' ? 'God' : f === 'catholic' ? 'God and the saints' : 'the Lord';
  if (era(c) === 'frontier') return f === 'chinese' ? 'Guan Di and the ancestors' : f === 'catholic' ? 'God and the saints' : 'the Lord';
  if (era(c) === 'roman') return 'Jupiter and the gods of the household';
  if (era(c) === 'viking') return f === 'christian' ? 'the White Christ' : f === 'primsigned' ? 'Thor — and the White Christ, to be safe' : 'Odin and Thor';
  if (era(c) === 'inca') return c.s.year >= 1534 ? 'God and the saints — and the huacas, quietly' : 'Inti and the huacas';
  if (era(c) === 'aztec') return c.s.year >= 1522 ? 'God and the saints — and, quietly, the old gods' : 'Tlaloc and Huitzilopochtli';
  if (era(c) === 'edo') return f === 'hidden' ? 'God and the Virgin, in secret' : 'the Buddha and the kami';
  if (era(c) === 'byzantine' || f === 'christian') return 'God and the saints';
  if (f === 'muslim' || f === 'jewish') return 'God';
  if (f === 'traditional') return 'the ancestors';
  if (f === 'jain') return 'the Jinas';
  if (f === 'daoist') return 'the immortals';
  if (f === 'buddhist') return 'the Buddha and Guanyin';
  return 'the gods';
}
function festival(c: EvCtx): string {
  const f = faith(c);
  switch (era(c)) {
    case 'greek': return 'The Panathenaia: the procession up to the Acropolis with the new robe for Athena, and a hundred cattle sacrificed';
    case 'byzantine': return 'Easter: candles in every church, and lamb and red eggs on every table';
    case 'abbasid': return f === 'christian' ? 'Palm Sunday: the Christians of Baghdad walk in procession to the monasteries with olive branches' : f === 'jewish' ? 'Passover: the house swept for leaven, the family at the table, and the old story told again' : 'The feast at the end of Ramadan: new clothes, sweets, and the whole city visiting';
    case 'mali': return f === 'muslim' ? 'Tabaski: a ram for every family that can afford one, and the whole town at prayer' : 'The harvest festival: masks, drums, and the first millet given to the ancestors';
    case 'vijayanagara': return f === 'muslim' ? 'Eid: new clothes, prayers in the Muslim quarter, and sweets sent to the neighbours' : 'Deepavali: lamps on every wall and roof, fireworks, and new clothes';
    case 'song': return 'The New Year: firecrackers, door gods pasted on the gates, and three days of visiting';
    case 'roman': return 'The Saturnalia: masters wait on their slaves at table, dice are allowed in the street, and the whole city wears the felt cap of freedom';
    case 'viking': return f === 'christian' ? 'Christmas, the new feast — kept with the old Yule ale' : 'Yule at midwinter: a boar brought in, oaths sworn over it, and ale for three nights';
    case 'victorian': return f === 'jewish' ? 'Passover: the house turned upside down for leaven, and the whole family at the Seder' : 'Christmas: a goose from the goose club, a pudding boiled in a cloth, and a tree in the window like the Queen’s';
    case 'inca': return c.s.year >= 1534 ? 'Corpus Christi in Cusco: the saints of every parish carried through the square, and the old dances in front of them' : 'Inti Raymi, the feast of the sun at midwinter: the Sapa Inca in the square at dawn, and chicha for everyone';
    case 'aztec': return c.s.year >= 1522 ? 'Corpus Christi: the streets strewn with flowers, and dancers in feathers from every barrio in front of the procession' : 'Panquetzaliztli, the raising of the banners: paper flags on every house and fruit tree, and the whole city at the Great Temple';
    case 'heian': return 'the New Year at court: the White Horses parade, the first rat day, young pine shoots pulled up for long life, and seven herbs in the rice gruel';
    case 'bombay': return f === 'zoroastrian' ? 'Navroz: new clothes, sev and ravo, and the fire temple' : f === 'muslim' ? 'Eid: new clothes, prayers at the Minara mosque, and sheer khurma for every visitor' : f === 'christian' ? 'Christmas: midnight mass, the band, and kuswar sweets for the neighbours' : 'Ganeshotsav: ten days of Ganpati in every lane, and the immersion at Chowpatty — Tilak’s festival';
    case 'maya': return 'the new year, after the five nameless days of Wayeb: the old pots broken, the house swept, and copal burned for the year-bearer';
    case 'babylon': return 'the Akitu, the New Year in spring: eleven days, Marduk carried in procession to the house of the New Year, and the king struck on the cheek by the high priest until he weeps';
    case 'amsterdam': return f === 'jewish' ? 'Purim: the Megillah read in the synagogue, noise at every mention of Haman, and plays in the street' : 'Sinterklaas: shoes by the hearth, gingerbread men and sweets, and the preachers complaining that it is popish';
    case 'mongol': return 'Tsagaan Sar, the White Moon: the new year, white food, gifts of silk scarves, and visiting every ger in the valley';
    case 'rio': return 'Carnival: three days of masks, cordões, drums and water fights, and Ash Wednesday at the end';
    case 'paris': return 'the Fourteenth of July in later years, and before that Carnival: masks on the boulevards, the fat ox paraded through the streets, and dancing until Ash Wednesday';
    case 'boston': return 'Thanksgiving, proclaimed by the Governor every November: meeting in the morning, and a dinner of turkey, pies and cider in the afternoon';
    case 'egypt': return 'Opet: the barque of Amun carried from Karnak to Luxor, with bread and beer for the whole city for twenty-four days';
    case 'tudor': return 'Christmas: twelve days of it, a Lord of Misrule, mince pies, wassail, and plays at the Inns of Court';
    case 'persia': return 'Nowruz, the new year at the spring equinox: the seven-S table, new clothes, jumping over bonfires, and picnics on the thirteenth day';
    case 'joseon': return f === 'buddhist' ? 'The Buddha’s birthday: paper lanterns on every temple and every gate' : f === 'catholic' ? 'Christmas, kept in secret in a back room' : 'Seollal, the new year: ancestral rites, new clothes, bowing to the elders, rice-cake soup and yut games';
    case 'florence': return f === 'jewish' ? 'Purim: the Megillah read in the synagogue, noise at every mention of Haman, and sweets sent to friends' : 'Carnival: masks, songs in the streets, a mock battle in the Piazza Santa Croce, and Lent the next morning';
    case 'mughal': return f === 'muslim' ? 'Eid: new clothes, prayers at the great mosque, sweet vermicelli, and the Emperor riding out on an elephant' : f === 'jain' ? 'Paryushan: eight days of fasting, and at the end, asking everyone you know to forgive you' : 'Diwali: little clay lamps on every wall and roof, dice games all night, and sweets sent to the neighbours';
    case 'russia': return f === 'jewish' ? 'Pesach: the Seder, and the door opened for Elijah' : f === 'orthodox' ? (c.s.year >= 1929 && c.s.year < 1990 ? 'The New Year: a fir tree with a red star on top, mandarins, and Grandfather Frost' : 'Easter: the midnight procession, “Christ is risen!”, kulich and painted eggs') : 'Christmas: a tree with candles, carols in German or Polish, and a goose';
    case 'qing': return 'The New Year: firecrackers, red couplets on the doors, lion dancers in the street, and lucky money in red packets';
    case 'ottoman': return f === 'muslim' ? 'The Şeker Bayramı at the end of Ramadan: new clothes, sweets, hands kissed, and swings and carousels in the squares' : f === 'jewish' ? 'Pesah: the Seder in Ladino, the way it has been sung since Spain' : f === 'armenian' ? 'Easter at the Patriarchal church in Kumkapı: candles, red eggs and choreg' : 'Easter at the Patriarchate in Fener: midnight candles, red eggs and the lamb';
    case 'meiji': return f === 'christian' && c.s.year >= 1873 ? 'Christmas, kept openly at last, in the new church' : 'The New Year: pine and bamboo at the gate, mochi pounded in the yard, and the first visit of the year to the shrine';
    case 'chicago': return c.s.chi?.origin === 'jewish' ? 'Passover: the Seder at your grandmother’s table, and the youngest asking the Four Questions' : c.s.chi?.origin === 'polish' ? 'Wigilia, Christmas Eve: an empty place set at the table for the stranger, the wafer shared, and midnight mass at St. Joseph’s' : c.s.chi?.origin === 'italian' ? 'The feast of Our Lady of Mount Carmel: the statue carried through the streets with dollar bills pinned to her robe, and a brass band behind her' : c.s.chi?.origin === 'black' ? 'The Bud Billiken parade down South Parkway: marching bands, drill teams and every child on the South Side' : c.s.chi?.origin === 'irish' ? 'St. Patrick’s Day: the parade down State Street, and the whole of Bridgeport in green' : 'The Fourth of July: fireworks over the lake and a picnic in Lincoln Park';
    case 'frontier': return f === 'chinese' ? 'The New Year: firecrackers in Chinatown, a lion dance down the street, and red envelopes for the children' : 'The Fourth of July: a parade down Main Street, a speech from the courthouse steps, a picnic, and fireworks after dark';
    case 'edo': return 'O-bon: lanterns lit to guide the ancestors home, and the whole ward dancing in the street';
  }
}
const FL: Record<HistEra, { place: string; healer: string; diviner: string; lender: string; judge: string; grain: string; fire: string; quarrel: string }> = {
  greek: { place: 'the deme', healer: 'a doctor trained at Kos', diviner: 'a seer who reads the flight of birds', lender: 'a banker at the Piraeus', judge: 'the deme’s arbitrators', grain: 'Barley', fire: 'Fire in the potters’ quarter, and the wind is carrying it up the hill towards your house.', quarrel: 'Your neighbour has moved the boundary stone between your plots.' },
  byzantine: { place: 'the quarter', healer: 'a physician from the hospital of Sampson', diviner: 'a dream-interpreter by the Forum', lender: 'a banker under the colonnades', judge: 'the city prefect’s court', grain: 'Bread', fire: 'Fire! It started in a bakery near the Forum, and the wind off the sea is driving it towards your street.', quarrel: 'Your neighbour has built a balcony out over the street that blocks your light and your view of the sea.' },
  abbasid: { place: 'the quarter', healer: 'a physician from the bimaristan', diviner: 'an interpreter of dreams', lender: 'a jahbadh, a banker', judge: 'the qadi', grain: 'Bread', fire: 'Fire in the suq! The reed roofs of the stalls are burning one after another down the street.', quarrel: 'Your neighbour has opened a window that looks straight into your courtyard, where the women of the house sit.' },
  mali: { place: 'the town', healer: 'a healer who knows the leaves and the roots', diviner: 'a diviner who reads the sand', lender: 'a Wangara trader', judge: 'the elders', grain: 'Millet', fire: 'Fire! A spark from a cooking fire has caught the thatch, and the dry harmattan is carrying it from roof to roof.', quarrel: 'Your neighbour’s goats have eaten half your garden again.' },
  vijayanagara: { place: 'the street', healer: 'a vaidya', diviner: 'an astrologer', lender: 'a moneylender in the bazaar', judge: 'the elders of the street', grain: 'Rice', fire: 'Fire in the bazaar! The palm-leaf roofs are going up one after another.', quarrel: 'Your neighbour has dug a channel that takes your share of the water from the canal.' },
  roman: { place: 'the insula', healer: 'a Greek doctor', diviner: 'an astrologer from the East', lender: 'a moneylender in the Forum', judge: 'the praetor’s court', grain: 'Bread', fire: 'Fire! The insula across the street is burning, and the vigiles are still three streets away with their buckets and blankets.', quarrel: 'Your neighbour on the floor above throws his slops out of the window, and most of them land on your doorstep.' },
  viking: { place: 'the district', healer: 'a wise woman who knows herbs and healing runes', diviner: 'a seeress with her staff', lender: 'a rich farmer', judge: 'the Thing', grain: 'Barley', fire: 'Fire! The roof of the longhouse next door has caught, and the wind is carrying sparks towards yours.', quarrel: 'Your neighbour’s sheep keep getting into your hayfield, and he laughs when you complain.' },
  victorian: { place: 'the street', healer: 'the doctor', diviner: 'a gypsy fortune-teller at the fair', lender: 'the pawnbroker', judge: 'the magistrate', grain: 'Bread', fire: 'Fire! The house two doors down is alight, and the brigade’s engine has not come.', quarrel: 'The family through the wall rows every night, and the man has started on you.' },
  heian: { place: 'the ward', healer: 'a physician of the Bureau of Medicine', diviner: 'a yin-yang master', lender: 'a provincial governor’s steward with rice to lend', judge: 'the Police Commissioner’s office', grain: 'Rice', fire: 'Fire! A mansion in the next ward is burning, and the wind is carrying the sparks over the wall.', quarrel: 'Your neighbour’s ox-cart has taken your place at the festival again.' },
  bombay: { place: 'the chawl', healer: 'a doctor at the municipal dispensary', diviner: 'an astrologer with a parrot', lender: 'the Pathan moneylender', judge: 'the Presidency magistrate', grain: 'Rice', fire: 'Fire! A kerosene stove has caught in the next room, and the whole gallery is passing buckets.', quarrel: 'Your neighbours are fighting over the tap again.' },
  maya: { place: 'the plaza group', healer: 'a healer with herbs and the sweat-bath', diviner: 'a daykeeper', lender: 'a kinsman with maize to spare', judge: 'the lord of the town', grain: 'Maize', fire: 'Fire! The thatch of the next house has caught, and everyone is beating it out with wet mats.', quarrel: 'Your neighbour’s turkeys are in your kitchen garden again.' },
  babylon: { place: 'the quarter', healer: 'an asu with a bronze lancet', diviner: 'a diviner who reads livers', lender: 'a merchant who lends at a fifth', judge: 'the judges at the gate of Shamash', grain: 'Barley', fire: 'Fire! A reed roof has caught in the next lane, and the whole quarter is passing water jars up from the canal.', quarrel: 'Your neighbour has let his canal bank crumble, and your barley is under water.' },
  amsterdam: { place: 'the neighbourhood', healer: 'a surgeon of the guild', diviner: 'a fortune-teller at the kermis', lender: 'the Bank van Lening, the city pawnshop', judge: 'the schepenen', grain: 'Rye bread', fire: 'Fire! A warehouse on the next canal is burning, and the fire engines are coming over the bridge.', quarrel: 'Your neighbour’s maid scrubs the stoop every morning and sends the water straight under your door.' },
  mongol: { place: 'the camp', healer: 'a bone-setter', diviner: 'a shaman', lender: 'the commander of your hundred', judge: 'the jarghuchi, the khan’s judge', grain: 'Millet', fire: 'Fire! A ger has caught from its stove, and the felt is burning like a torch.', quarrel: 'A neighbour’s horses have been grazing on your winter pasture.' },
  rio: { place: 'the street', healer: 'a barber who bleeds and cups', diviner: 'a mãe de santo', lender: 'the Portuguese grocer', judge: 'the delegado of the parish', grain: 'Beans', fire: 'Fire! A lamp has caught the next room of the cortiço, and everyone is passing buckets from the fountain.', quarrel: 'The neighbour’s washing is hanging across your doorway again.' },
  paris: { place: 'the quarter', healer: 'a surgeon-barber', diviner: 'a fortune-teller on the Pont-Neuf', lender: 'the Mont-de-Piété', judge: 'the commissaire of the quarter', grain: 'Bread', fire: 'Fire! A candle has caught the curtains on the floor below, and the firemen are running with their pump.', quarrel: 'The neighbour on the landing has been emptying her slops on your doorstep.' },
  boston: { place: 'the town', healer: 'a physician', diviner: 'a fortune-teller', lender: 'a merchant', judge: 'the justice of the peace', grain: 'Corn', fire: 'Fire! A chimney has caught in the next lane, and the fire engines and the bucket lines are coming.', quarrel: 'Your neighbour’s pigs have broken into your garden again.' },
  egypt: { place: 'the village', healer: 'a physician of the temple', diviner: 'a wise woman', lender: 'a neighbour with a full granary', judge: 'the kenbet, the village court', grain: 'Grain', fire: 'Fire! A lamp has caught the palm-rib roof of the next house, and the whole lane is throwing water.', quarrel: 'Your neighbour has moved the boundary stone between your fields by a cubit.' },
  tudor: { place: 'the parish', healer: 'a barber-surgeon', diviner: 'a cunning woman', lender: 'a goldsmith', judge: 'the justices at Guildhall', grain: 'Bread', fire: 'Fire! A thatched roof in the next lane has caught, and the parish buckets and hooks are coming.', quarrel: 'Your neighbour empties his chamber pot out of the upstairs window onto your step.' },
  persia: { place: 'the quarter', healer: 'a hakim', diviner: 'a fortune-teller with a book of Hafez', lender: 'a sarraf in the bazaar', judge: 'the qazi', grain: 'Bread', fire: 'Fire in the bazaar! The cloth-sellers’ arcade is burning under its vaults.', quarrel: 'Your neighbour has blocked the channel that brings water to your courtyard pool.' },
  joseon: { place: 'the village', healer: 'a physician with needles and ginseng', diviner: 'a shaman', lender: 'a moneylender', judge: 'the magistrate', grain: 'Rice', fire: 'Fire! The thatched roofs in the next lane are burning, and the wind is carrying sparks over the walls.', quarrel: 'Your neighbour has moved the boundary stones between your fields.' },
  florence: { place: 'the parish', healer: 'a physician from the guild', diviner: 'an astrologer', lender: 'the pawnbroker', judge: 'the court of the Podestà', grain: 'Bread', fire: 'Fire! The wooden shops on the next street are burning, and the friars of the Misericordia are coming with buckets.', quarrel: 'Your neighbour has built a jettied upper storey that takes all the light from your windows.' },
  mughal: { place: 'the mohalla', healer: 'a hakim', diviner: 'an astrologer with his charts', lender: 'a moneylender', judge: 'the kotwal', grain: 'Wheat', fire: 'Fire! The thatched roofs in the next lane are burning, and the wind is blowing sparks across the rooftops.', quarrel: 'Your neighbour has built an upper room that looks straight down into your courtyard — where the women sit.' },
  russia: { place: 'the courtyard', healer: 'the doctor — or the old woman with herbs', diviner: 'a gypsy fortune-teller', lender: 'the pawnshop', judge: 'the justice of the peace', grain: 'Bread', fire: 'Fire! The wooden houses on the next street are burning, and the fire brigade’s horses are galloping down the Liteiny.', quarrel: 'The family through the wall have taken over your half of the kitchen.' },
  qing: { place: 'the street', healer: 'a doctor who reads the pulse', diviner: 'a fortune-teller with bamboo sticks at the temple', lender: 'the pawnshop', judge: 'the magistrate’s yamen', grain: 'Rice', fire: 'Fire! The shops on the next street are burning, and the fire guild’s men are coming with their pumps.', quarrel: 'Your neighbour has built a wall that spoils the fengshui of your front door.' },
  ottoman: { place: 'the mahalle', healer: 'a hekim — or one of the new doctors from the medical school', diviner: 'a hoca who writes amulets', lender: 'a banker in Galata', judge: 'the kadı', grain: 'Bread', fire: 'Yangın var! The watchman on the Beyazıt tower is signalling fire, and the wooden houses of the next street are going up one after another.', quarrel: 'Your neighbour’s new upper storey looks straight into your courtyard, where the women of the house sit.' },
  meiji: { place: 'the neighbourhood', healer: 'a doctor of Chinese medicine — or one of the new Western doctors', diviner: 'a fortune-teller at the shrine gate', lender: 'the pawnbroker', judge: 'the police magistrate', grain: 'Rice', fire: 'Fire! The fire bell is ringing fast, and the wind is carrying sparks over the rooftops towards your house.', quarrel: 'Your neighbour has put up a Western-style fence a foot onto your land.' },
  chicago: { place: 'the block', healer: 'the doctor at the dispensary', diviner: 'a dream book from the drugstore', lender: 'the loan shark on the corner', judge: 'the alderman', grain: 'Bread', fire: 'Fire! The wooden three-flat next door is burning, and the engine company is still coming up Halsted.', quarrel: 'The family downstairs has started keeping chickens in the yard, and they come up the back stairs into your kitchen.' },
  frontier: { place: 'the county', healer: 'the doctor, if he is sober', diviner: 'a travelling phrenologist', lender: 'the bank in town', judge: 'the justice of the peace', grain: 'Flour', fire: 'Fire! A lamp has gone over in the livery stable, and the whole wooden street is going up.', quarrel: 'Your neighbour’s fence has moved twenty feet onto your land, and his cattle are in your corn.' },
  inca: { place: 'the ayllu', healer: 'a healer who reads coca leaves', diviner: 'a diviner who reads coca leaves and the fat of a llama', lender: 'the kuraka', judge: 'the kuraka', grain: 'Maize', fire: 'Fire! The thatch of the kancha next to yours is burning, and the wind is carrying the sparks over the wall.', quarrel: 'Your neighbour’s llamas have broken down the wall of your terrace and eaten the young maize.' },
  aztec: { place: 'the calpulli', healer: 'a ticitl, a healer with herbs and steam', diviner: 'a reader of the day-signs', lender: 'a pochteca trader', judge: 'the calpulli elders', grain: 'Maize', fire: 'Fire! The thatch on the houses next to yours has caught, and the wind off the lake is driving the sparks.', quarrel: 'Your neighbour has moved the willow stakes at the edge of his chinampa into the canal you share.' },
  edo: { place: 'the ward', healer: 'a doctor of Chinese medicine', diviner: 'a fortune-teller at the shrine gate', lender: 'a rice broker', judge: 'the ward headman', grain: 'Rice', fire: 'Fire! The bell on the fire tower is ringing fast, and the wind is blowing sparks over the rooftops towards your row-house.', quarrel: 'Your neighbour on the other side of the paper wall plays the shamisen until the small hours, badly.' },
  song: { place: 'the ward', healer: 'a physician who reads the pulse', diviner: 'a fortune-teller with a pot of bamboo sticks', lender: 'the pawnshop', judge: 'the magistrate', grain: 'Rice', fire: 'Fire! The drums are beating on the fire watchtower, and the flames are two streets away.', quarrel: 'Your neighbour has built his new wall a foot onto your side of the lane.' },
};
const F = (c: EvCtx) => FL[era(c)];
const ev = (d: Omit<EventDef, 'era' | 'cat'> & { era?: HistEra[]; cat?: string }): EventDef => ({ cat: 'Life', cooldown: 8, ...d, era: d.era ?? HIST });

// ------------------------------------------------------------ shared everyday events
const SHARED: EventDef[] = [
  ev({ id: 'h_fire', title: 'Fire!', min: 12, weight: 0.8, text: (c) => F(c).fire, choices: [
    { label: 'Carry out what you can', run: (c) => { const a = spend(c, 0.25, 'Lost in a fire'); stat(c.p, 'happiness', -4); return `You got out the strongbox and the bedding. The rest went up${a ? ` — about ${money(c.s, a)} worth` : ''}.`; } },
    { label: 'Help the neighbours fight it', run: (c) => {
      if (c.rng.chance(0.45 + c.p.ext.fitness / 200)) { stand(c, 3); ext(c.p, 'karma', 4); return 'A line of buckets from the well, wet blankets on the roofs. The fire was stopped two doors from your house, and the street knows who stood with them.'; }
      stat(c.p, 'health', -10); const a = spend(c, 0.4, 'Lost in a fire'); return `You were burned on the arms, and your own house caught while you were next door. You lost ${money(c.s, a)}.`;
    } },
  ] }),
  ev({ id: 'h_thief', title: 'A Thief in the Night', min: 14, weight: 0.8, text: () => 'You wake to a noise. Someone is in the house, going through your things in the dark.', choices: [
    { label: 'Go after him', run: (c) => {
      if (c.rng.chance(0.35 + c.p.ext.fitness / 150)) { stand(c, 2); ext(c.p, 'confidence', 3); return 'You caught him in the street with your things under his arm. The neighbours came out with lamps.'; }
      stat(c.p, 'health', -8); const a = spend(c, 0.3, 'Stolen'); return `He had a knife. You have a cut on your arm, and he got away with ${money(c.s, a)}.`;
    } },
    { label: 'Shout for the neighbours', run: (c) => { if (c.rng.chance(0.5)) return 'Lamps and shouting all down the street. He dropped everything and ran.'; const a = spend(c, 0.3, 'Stolen'); return `By the time anyone came he was gone, with ${money(c.s, a)}.`; } },
    { label: 'Lie still and let him go', run: (c) => { const a = spend(c, 0.4, 'Stolen'); ext(c.p, 'stress', 6); return `He took ${money(c.s, a)}. You are alive, and so is everyone in the house.`; } },
  ] }),
  ev({ id: 'h_fever', title: 'A Fever', min: 16, weight: 1.2, who: (c) => rel(c, ['child'], (o) => ageOf(c.s, o) < 12), text: (c) => `${O(c).first} is burning with fever and will not eat.`, choices: [
    { label: (c) => `Send for ${F(c).healer} (${M(c, 0.15)})`, lock: afford(0.15), run: (c) => { spend(c, 0.15, 'A healer'); stat(O(c), 'health', 15); bond(c, 4); return `The ${F(c).healer.replace(/^an? /, '')} came, and stayed the night. By morning the fever had broken.`; } },
    { label: (c) => `Pray to ${god(c)}`, run: (c) => { if (c.rng.chance(0.6)) { stat(O(c), 'health', 6); return `You prayed all night. On the third day the fever broke.`; } stat(O(c), 'health', -12); stat(c.p, 'happiness', -6); return `${O(c).first} is still very weak. It will be a long time before ${they(O(c))} runs about again.`; } },
    { label: (c) => `Nurse ${them(O(c))} yourself, day and night`, run: (c) => { stat(O(c), 'health', 8); stat(c.p, 'health', -4); bond(c, 8); return 'Cool cloths, broth, and no sleep for a week. The fever broke, and you nearly broke with it.'; } },
  ] }),
  ev({ id: 'h_oldparent', title: 'Getting Old', min: 20, weight: 1, cooldown: 12, who: (c) => rel(c, ['parent'], (o) => ageOf(c.s, o) >= 62), text: (c) => `${O(c).first} is getting frail, and can no longer manage alone.`, choices: [
    { label: (c) => `Bring ${them(O(c))} to live with you`, run: (c) => { bond(c, 15); ext(c.p, 'karma', 4); ext(c.p, 'stress', 4); return `${O(c).first} has the warm corner by the hearth now, and an opinion on everything you do.`; } },
    { label: (c) => `Send money every month (${M(c, 0.15)})`, lock: afford(0.15), run: (c) => { spend(c, 0.15, `For ${O(c).first}`); bond(c, 5); return 'The money arrives. So do the complaints that you never visit.'; } },
    { label: 'Visit when you can', run: (c) => { bond(c, -6); return 'You visit when you can. It is not as often as you meant.'; } },
  ] }),
  ev({ id: 'h_purse', title: 'A Purse in the Street', min: 10, weight: 0.8, text: () => 'Lying in the dust of the street is a purse. It is heavy.', choices: [
    { label: 'Keep it', run: (c) => { const a = gain(c, 0.3, 'Found in the street'); ext(c.p, 'karma', -5); return `${money(c.s, a)}. Nobody saw you pick it up.`; } },
    { label: 'Find the owner', run: (c) => { ext(c.p, 'karma', 5); if (c.rng.chance(0.4)) { const a = gain(c, 0.1, 'A reward'); stand(c, 2); return `It belonged to a merchant, who wept with relief and gave you ${money(c.s, a)} for your honesty. He is telling everyone.`; } return 'It belonged to an old woman’s son. She blessed you, and your children, and their children.'; } },
  ] }),
  ev({ id: 'h_neighbour', title: 'Next Door', min: 18, weight: 0.8, text: (c) => F(c).quarrel, choices: [
    { label: (c) => `Take it to ${F(c).judge} (${M(c, 0.1)})`, lock: afford(0.1), run: (c) => { spend(c, 0.1, 'Fees and gifts'); if (c.rng.chance(0.55)) { stand(c, 2); return 'Judgement went your way. Your neighbour has stopped greeting you.'; } stand(c, -1); return 'Judgement went his way. You paid for the privilege of being told so.'; } },
    { label: 'Let it go', run: (c) => { stat(c.p, 'happiness', -3); return 'You let it go. You think about it every time you pass.'; } },
    { label: 'Put it right yourself, at night', run: (c) => { ext(c.p, 'karma', -3); if (c.rng.chance(0.4)) { stand(c, -4); return 'You were seen. Now it is the whole street’s business.'; } return 'By morning it was back the way it should be. Your neighbour knows, and cannot prove it.'; } },
  ] }),
  ev({ id: 'h_stranger', title: 'A Stranger at the Door', min: 18, weight: 0.8, text: () => 'A traveller, soaked through and hungry, asks for a place to sleep tonight.', choices: [
    { label: 'Take him in', run: (c) => { ext(c.p, 'karma', 4); const r = c.rng.float(0, 1); if (r < 0.15) { const a = spend(c, 0.2, 'Stolen by a guest'); return `In the morning he was gone, and so was ${money(c.s, a)}.`; } if (r < 0.3) { stand(c, 3); return 'He turned out to be a man of some importance travelling in secret. He has not forgotten your kindness, and neither have the people he told.'; } return 'He ate everything, slept like a stone, and told wonderful stories of the places he had been.'; } },
    { label: 'Give him bread and send him on', run: (c) => { ext(c.p, 'karma', 2); return 'He thanked you and went on into the rain.'; } },
    { label: 'Bar the door', run: () => 'You barred the door. After a while he went away.' },
  ] }),
  ev({ id: 'h_loan', title: 'A Loan', min: 18, weight: 1, who: (c) => rel(c, ['friend', 'sibling'], (o) => ageOf(c.s, o) >= 18), text: (c) => `${O(c).first} needs money — ${c.rng.pick(['a debt has come due', 'the roof has fallen in', 'a daughter’s marriage', 'a bad year in the trade'])} — and has come to you.`, choices: [
    { label: (c) => `Lend ${M(c, 0.3)}`, lock: afford(0.3), run: (c) => { spend(c, 0.3, `Lent to ${O(c).first}`); bond(c, 12); if (c.rng.chance(0.5)) { gain(c, 0.3, `${O(c).first} paid you back`); return `${O(c).first} paid you back at the end of the season, every coin, with a gift besides.`; } return `${O(c).first} was grateful. You will not see the money again, and you both know it.`; } },
    { label: 'Refuse', run: (c) => { bond(c, -10); return `${O(c).first} went away without a word.`; } },
  ] }),
  ev({ id: 'h_dream', title: 'A Strange Dream', min: 10, weight: 0.7, text: (c) => c.rng.pick(['You dreamed of a white horse walking into the river and not coming out.', 'You dreamed that your teeth fell out one by one.', 'You dreamed of a tree growing out of the roof of your house, full of birds.']), choices: [
    { label: (c) => `Ask ${F(c).diviner} (${M(c, 0.03)})`, lock: afford(0.03), run: (c) => { spend(c, 0.03, 'A reading'); if (c.rng.chance(0.6)) { stat(c.p, 'happiness', 5); return 'A very good sign, it seems: prosperity, and sons. You paid gladly.'; } ext(c.p, 'stress', 5); return 'A warning, it seems — of a false friend. You look at everyone differently now.'; } },
    { label: 'Forget about it', run: () => 'By noon you had forgotten it.' },
  ] }),
  ev({ id: 'h_festival', title: 'The Festival', min: 8, weight: 1, cooldown: 4, text: (c) => `${festival(c)}.`, choices: [
    { label: (c) => `Spend freely (${M(c, 0.2)})`, lock: afford(0.2), run: (c) => { spend(c, 0.2, 'The festival'); stat(c.p, 'happiness', 8); stand(c, 1); for (const r of Object.values(c.p.rels)) if (r.kind === 'friend') r.aff = Math.min(100, r.aff + 2); return 'New clothes, the best food, gifts for everyone. It will be a lean month after.'; } },
    { label: 'Join in, but carefully', run: (c) => { stat(c.p, 'happiness', 4); return 'A wonderful day, and money left over.'; } },
  ] }),
  ev({ id: 'h_inherit', title: 'Dividing the Inheritance', min: 20, weight: 1, once: true, when: (c) => c.p.parents.some((id) => person(c.s, id)?.alive === false), who: (c) => rel(c, ['sibling'], (o) => ageOf(c.s, o) >= 18), text: (c) => `The family’s things must be divided. ${O(c).first} wants the best of it.`, choices: [
    { label: 'Give way', run: (c) => { ext(c.p, 'karma', 4); bond(c, 10); return `${O(c).first} took the best of it. Peace in the family is worth something.`; } },
    { label: 'Insist on your share', run: (c) => { const a = gain(c, 0.4, 'Your share of the inheritance'); bond(c, -15); return `You got your share — ${money(c.s, a)} — and ${O(c).first} will not speak to you.`; } },
    { label: (c) => `Ask ${F(c).judge} to decide`, run: (c) => { if (c.rng.chance(0.5)) { const a = gain(c, 0.25, 'Your share of the inheritance'); return `Judgement split it fairly: ${money(c.s, a)} for you.`; } bond(c, -5); return `Judgement went to ${O(c).first}.`; } },
  ] }),
  ev({ id: 'h_sickness', title: 'Sickness in the City', min: 6, weight: 0.7, text: () => 'A sickness is going through the city. In some streets there is a death in every house.', choices: [
    { label: 'Keep the family indoors', run: (c) => { stat(c.p, 'happiness', -3); if (c.rng.chance(0.15)) { stat(c.p, 'health', -10); return 'Weeks indoors, and it came in anyway. You were very ill, but you lived.'; } return 'Weeks indoors. The sickness passed you by.'; } },
    { label: (c) => `Go to the country until it passes (${M(c, 0.2)})`, lock: (c) => (ageOf(c.s, c.p) < 16 ? 'Not your decision.' : afford(0.2)(c)), run: (c) => { spend(c, 0.2, 'Away from the sickness'); return 'You rented rooms in a village until it was over. The city was quieter when you came back.'; } },
    { label: 'Carry on as usual', run: (c) => { if (c.rng.chance(0.35)) { stat(c.p, 'health', -15); return 'It caught you. For a week nobody thought you would live.'; } return 'You carried on. Luck was with you.'; } },
  ] }),
  ev({ id: 'h_wedding', title: 'A Wedding', min: 14, weight: 0.9, who: (c) => rel(c, ['friend']), text: (c) => `${O(c).first} is getting married, and you are invited.`, choices: [
    { label: (c) => `Bring a fine gift (${M(c, 0.1)})`, lock: afford(0.1), run: (c) => { spend(c, 0.1, 'A wedding gift'); bond(c, 10); stand(c, 1); stat(c.p, 'happiness', 3); return 'Your gift was the talk of the wedding.'; } },
    { label: 'Bring something small', run: (c) => { bond(c, 3); stat(c.p, 'happiness', 3); return 'Music, food, and dancing until late.'; } },
  ] }),
  ev({ id: 'h_teacher', title: 'A Teacher', min: 7, max: 15, weight: 0.8, once: true, text: () => 'A learned old man in the neighbourhood has offered to teach you to read and reckon properly.', choices: [
    { label: 'Study with him', run: (c) => { stat(c.p, 'smarts', 5); stat(c.p, 'happiness', -1); if (c.s.song && man(c)) c.s.song.study += 1; return 'Every morning before the heat, at his feet. He is strict, and he is right.'; } },
    { label: 'Play instead', run: (c) => { stat(c.p, 'happiness', 3); return 'You slipped away every morning. He gave up in the end.'; } },
  ] }),
  ev({ id: 'h_accident', title: 'An Accident', min: 16, weight: 0.7, text: (c) => c.rng.pick(['You fell from a ladder and hurt your back.', 'A heavy load slipped and crushed your hand.', 'You cut yourself badly at work.']), choices: [
    { label: (c) => `Rest until it heals (lose ${M(c, 0.1)} in work)`, run: (c) => { spend(c, 0.1, 'Work lost to an injury'); stat(c.p, 'health', -4); return 'A month of rest. It healed straight.'; } },
    { label: 'Keep working', run: (c) => { stat(c.p, 'health', -12); ext(c.p, 'stress', 5); return 'You kept working. It healed crooked, and it aches when the weather turns.'; } },
  ] }),
  ev({ id: 'h_gossip', title: 'Gossip', min: 16, weight: 0.8, text: (c) => `Someone is telling stories about you all over ${F(c).place}.`, choices: [
    { label: 'Confront them', run: (c) => { if (c.rng.chance(0.3 + c.p.ext.confidence / 200)) { stand(c, 2); return 'You faced them in front of everyone. They backed down, and the stories stopped.'; } stand(c, -2); return 'It turned into a shouting match in the street. Now there are more stories.'; } },
    { label: 'Ignore it', run: (c) => { stand(c, -1); return 'It died down, slowly.'; } },
    { label: 'Tell some stories of your own about them', run: (c) => { ext(c.p, 'karma', -4); stand(c, 1); return 'Yours were better. Now everyone is talking about them instead.'; } },
  ] }),
  ev({ id: 'h_beggar', title: 'A Beggar', min: 8, weight: 0.8, cooldown: 4, text: () => 'An old man with one leg is begging at the corner. He says he lost the other in the wars.', choices: [
    { label: (c) => `Give generously (${M(c, 0.02)})`, lock: afford(0.02), run: (c) => { spend(c, 0.02, 'Alms'); ext(c.p, 'karma', 3); stat(c.p, 'happiness', 1); return `He blessed you in the name of ${god(c)}.`; } },
    { label: 'Pass by', run: (c) => { ext(c.p, 'karma', -1); return 'You walked past. He did not look up.'; } },
  ] }),
  ev({ id: 'h_prices', title: 'Prices Are Rising', min: 18, weight: 0.8, text: (c) => `${F(c).grain} costs twice what it did a month ago, and people say it will get worse.`, choices: [
    { label: (c) => `Buy a store now (${M(c, 0.25)})`, lock: afford(0.25), run: (c) => { spend(c, 0.25, 'A store of food'); return 'The bins are full. Whatever happens now, the household will eat.'; } },
    { label: 'Wait and hope', run: (c) => { if (c.rng.chance(0.5)) return 'Prices fell again after the next harvest came in. You were right to wait.'; const a = spend(c, 0.35, 'Food at famine prices'); ext(c.p, 'stress', 5); return `They went higher. You paid ${money(c.s, a)} in the end.`; } },
  ] }),
  ev({ id: 'h_oldfriend', title: 'An Old Friend', min: 18, weight: 0.8, who: (c) => rel(c, ['friend']), text: (c) => `${O(c).first} turned up at the door with a jug and a basket of food, and no reason at all.`, choices: [
    { label: 'Talk until the lamp runs out', run: (c) => { bond(c, 8); stat(c.p, 'happiness', 5); ext(c.p, 'stress', -4); return 'You talked about everything and nothing until the lamp went out.'; } },
    { label: 'You are busy — another day', run: (c) => { bond(c, -4); return `${O(c).first} said of course, another day.`; } },
  ] }),
  ev({ id: 'h_stray', title: 'A Stray', min: 6, weight: 0.6, once: true, text: (c) => c.rng.pick(['A thin dog has followed you home and will not leave the doorstep.', 'A cat has moved into the storeroom and is killing the mice.']), choices: [
    { label: 'Let it stay', run: (c) => { stat(c.p, 'happiness', 5); return 'It sleeps by the door now, and nobody remembers when it was not there.'; } },
    { label: 'Chase it off', run: () => 'You chased it off. It came back twice, then gave up.' },
  ] }),
];

// ------------------------------------------------------------ the places themselves
const PLACES: EventDef[] = [
  // Athens
  ev({ id: 'gr_comedy', era: ['greek'], title: 'In the Comedy', min: 22, weight: 0.8, once: true, when: (c) => c.s.year >= -486 && c.s.year <= -300, text: () => 'At the Dionysia, a comic poet put you in his play by name — a fool with a big mouth and a bigger purse. Fifteen thousand people laughed.', choices: [
    { label: 'Laugh along in the theatre', run: (c) => { stand(c, 2); stat(c.p, 'happiness', 2); return 'You laughed loudest of all. People liked you for it.'; } },
    { label: 'Stand up and protest', run: (c) => { stand(c, -3); return 'You stood up and shouted. The audience thought it was part of the play.'; } },
    { label: (c) => `Pay for a chorus next year and answer him (${M(c, 3)})`, lock: afford(3), run: (c) => { spend(c, 3, 'A chorus for the Dionysia'); stand(c, 5); ext(c.p, 'fame', 4); return 'Your chorus won the prize. Nobody remembers his joke now.'; } },
  ] }),
  ev({ id: 'gr_symposium', era: ['greek'], title: 'The Symposium', min: 18, weight: 1, cooldown: 4, when: (c) => man(c), text: () => 'Couches round the room, garlands, a great bowl of wine mixed with water, and talk until dawn.', choices: [
    { label: (c) => c.s.year >= -439 && c.s.year <= -398 ? 'Argue about justice with the stonemason’s son who asks awkward questions' : 'Argue about justice', run: (c) => { stat(c.p, 'smarts', 3); return c.s.year >= -439 && c.s.year <= -398 ? 'By dawn he had shown that you did not know what justice was. Neither did anyone else. You cannot stop thinking about it.' : 'You argued until the lamps went out.'; } },
    { label: 'Drink deep and sing', run: (c) => { stat(c.p, 'happiness', 5); stat(c.p, 'health', -3); return 'You sang Harmodius and Aristogeiton, badly, and were carried home.'; } },
    { label: 'Leave early', run: (c) => { ext(c.p, 'stress', -2); return 'You left before the third bowl. Wise.'; } },
  ] }),
  ev({ id: 'gr_olives', era: ['greek'], title: 'The Olive Harvest', min: 18, weight: 0.8, text: () => 'A good year for the olives: the trees are heavy, and the presses are running day and night.', choices: [
    { label: 'Sell the oil in the agora', run: (c) => { const a = gain(c, 0.3, 'Olive oil'); return `It sold well: ${money(c.s, a)}.`; } },
    { label: 'Give a jar to Athena’s temple', run: (c) => { ext(c.p, 'karma', 3); stand(c, 1); gain(c, 0.15, 'Olive oil'); return 'One jar for the goddess, the rest to market.'; } },
  ] }),
  // Constantinople
  ev({ id: 'by_relic', era: ['byzantine'], title: 'A Relic for Sale', min: 16, weight: 0.8, text: () => 'A monk in the Forum is selling a finger bone of Saint Stephen, in a little silver box.', choices: [
    { label: (c) => `Buy it (${M(c, 0.5)})`, lock: afford(0.5), run: (c) => { spend(c, 0.5, 'A relic'); stat(c.p, 'happiness', 4); return 'It sits in the corner by the icons now, and the house feels safer.'; } },
    { label: 'Ask where it came from', run: (c) => { stat(c.p, 'smarts', 1); return 'He became very vague, and then he was gone. Saint Stephen seems to have had a great many fingers.'; } },
    { label: 'Walk on', run: () => 'You walked on.' },
  ] }),
  ev({ id: 'by_stylite', era: ['byzantine'], title: 'The Man on the Pillar', min: 14, weight: 0.7, cooldown: 12, text: () => 'A holy man has lived on top of a column outside the walls for years, in sun and snow. People climb a ladder to ask his advice.', choices: [
    { label: 'Climb up and ask', run: (c) => { stat(c.p, 'happiness', 4); ext(c.p, 'stress', -5); return 'He said very little, and all of it was exactly what you needed to hear.'; } },
    { label: 'Leave bread at the foot of the column', run: (c) => { ext(c.p, 'karma', 3); return 'His disciple took it up in a basket on a rope.'; } },
  ] }),
  ev({ id: 'by_taxman', era: ['byzantine'], title: 'The Tax Collector', min: 20, weight: 0.8, text: (c) => `${c.s.year >= 531 && c.s.year <= 541 ? 'John the Cappadocian’s men' : 'The prefect’s men'} are at the door with a new assessment, twice the last one.`, choices: [
    { label: (c) => `Pay (${M(c, 0.4)})`, lock: afford(0.4), run: (c) => { spend(c, 0.4, 'Taxes'); return 'You paid. They went next door.'; } },
    { label: (c) => `Slip them something (${M(c, 0.15)})`, lock: afford(0.15), run: (c) => { spend(c, 0.15, 'A bribe'); ext(c.p, 'karma', -2); if (c.rng.chance(0.6)) return 'The assessment was found to contain an error.'; spend(c, 0.4, 'Taxes'); return 'They took the bribe and the tax.'; } },
    { label: 'Hide the money and plead poverty', run: (c) => { if (c.rng.chance(0.5)) return 'They searched, found nothing, and went away cursing.'; stat(c.p, 'health', -10); spend(c, 0.4, 'Taxes'); return 'They found it, and beat you for the trouble.'; } },
  ] }),
  // Baghdad
  ev({ id: 'ab_book', era: ['abbasid'], title: 'A Rare Book', min: 14, weight: 0.8, text: () => 'A bookseller in the Suq al-Warraqin has a copy of a Greek book on medicine, newly translated at the House of Wisdom.', choices: [
    { label: (c) => `Buy it (${M(c, 0.6)})`, lock: afford(0.6), run: (c) => { spend(c, 0.6, 'A book'); stat(c.p, 'smarts', 4); return 'Galen, in Arabic, on good paper. You read it in one night.'; } },
    { label: 'Copy it out in the shop, a page a day', run: (c) => { stat(c.p, 'smarts', 2); stat(c.p, 'health', -2); return 'The bookseller let you, for a small fee and a lot of patience.'; } },
    { label: 'Leave it', run: () => 'You left it. You think about it still.' },
  ] }),
  ev({ id: 'ab_voyage', era: ['abbasid'], title: 'A Voyage to China', min: 20, weight: 0.7, cooldown: 10, text: () => 'A Basra merchant is fitting out a ship for China — silk, porcelain, musk — and is looking for partners.', choices: [
    { label: (c) => `Put in ${M(c, 1.5)}`, lock: afford(1.5), run: (c) => { spend(c, 1.5, 'A share in a voyage'); const r = c.rng.float(0, 1); if (r < 0.4) { const a = gain(c, 3.5, 'Profit from the China voyage'); return `Two years later the ship came back to Basra low in the water. Your share: ${money(c.s, a)}.`; } if (r < 0.65) { gain(c, 1.5, 'Your stake back'); return 'The ship came back half-empty. You got your money back, and no more.'; } return 'The ship was lost in the sea of Harkand. So was your money.'; } },
    { label: 'Decline', run: () => 'You kept your money on dry land.' },
  ] }),
  ev({ id: 'ab_story', era: ['abbasid'], title: 'The Storyteller', min: 8, weight: 0.8, cooldown: 4, text: () => 'A storyteller in the square is telling of a fisherman who found a jinn in a copper jar.', choices: [
    { label: 'Stay to the end', run: (c) => { stat(c.p, 'happiness', 4); return 'He stopped at the most exciting moment and passed round the bowl. You will be back tomorrow.'; } },
    { label: (c) => `Pay him to come and tell it at home (${M(c, 0.05)})`, lock: afford(0.05), run: (c) => { spend(c, 0.05, 'A storyteller'); stat(c.p, 'happiness', 5); for (const r of Object.values(c.p.rels)) if (['child', 'spouse', 'parent'].includes(r.kind)) r.aff = Math.min(100, r.aff + 3); return 'The whole household sat up half the night.'; } },
  ] }),
  // Mali
  ev({ id: 'ml_griot', era: ['mali'], title: 'The Griot', min: 18, weight: 0.9, cooldown: 6, text: () => 'A griot is singing the praises of your family in the market — your grandfather’s courage, your mother’s beauty — and waiting to be paid.', choices: [
    { label: (c) => `Pay him well (${M(c, 0.3)})`, lock: afford(0.3), run: (c) => { spend(c, 0.3, 'A griot'); stand(c, 3); return 'The song got longer and better. By evening the whole town had heard it.'; } },
    { label: 'Pay him a little', run: (c) => { spend(c, 0.03, 'A griot'); stand(c, -1); return 'The song took a turn. Somehow your grandfather’s courage became a joke about his goat.'; } },
    { label: 'Walk away', run: (c) => { stand(c, -3); return 'A griot never forgets. Neither will the market.'; } },
  ] }),
  ev({ id: 'ml_hippo', era: ['mali'], title: 'A Hippopotamus', min: 14, weight: 0.7, text: () => 'A hippopotamus has come up out of the Niger at night and trampled the fields along the river.', choices: [
    { label: 'Drive it off with drums and torches', run: (c) => { if (c.rng.chance(0.4 + c.p.ext.fitness / 200)) { stand(c, 2); return 'It went back into the river, grumbling. The whole village came to watch.'; } stat(c.p, 'health', -12); return 'It turned on you. You got out of the way — just.'; } },
    { label: (c) => `Pay the Somono hunters (${M(c, 0.1)})`, lock: afford(0.1), run: (c) => { spend(c, 0.1, 'Hunters'); return 'The hunters came in their canoes with harpoons. There was meat for the whole village.'; } },
  ] }),
  ev({ id: 'ml_salt', era: ['mali'], title: 'The Salt Caravan', min: 18, weight: 0.8, text: () => 'The caravan from Taghaza is in, and salt is cheap for a week.', choices: [
    { label: (c) => `Buy salt to sell later (${M(c, 0.4)})`, lock: afford(0.4), run: (c) => { spend(c, 0.4, 'Salt'); if (c.rng.chance(0.65)) { const a = gain(c, 0.75, 'Salt sold dear'); return `By the rains, salt was dear again. You sold for ${money(c.s, a)}.`; } gain(c, 0.3, 'Salt sold cheap'); return 'Another caravan came in. You sold at a loss.'; } },
    { label: 'Leave it', run: () => 'You let the traders have it.' },
  ] }),
  // Vijayanagara
  ev({ id: 'vj_cobra', era: ['vijayanagara'], title: 'A Cobra', min: 8, weight: 0.8, text: () => 'A cobra has made its home under the granary.', choices: [
    { label: (c) => `Call a snake charmer (${M(c, 0.1)})`, lock: afford(0.1), run: (c) => { spend(c, 0.1, 'A snake charmer'); return 'He played to it, and it came out and into his basket. He says it was a very big one.'; } },
    { label: 'Leave milk and an offering — it is sacred', run: (c) => { if (c.rng.chance(0.15)) { stat(c.p, 'health', -20); return 'It bit you. The vaidya cut the wound and you lived, but it was close.'; } stat(c.p, 'happiness', 2); return 'It drank the milk and, one night, went away.'; } },
    { label: 'Kill it', run: (c) => { if (faith(c) === 'hindu') ext(c.p, 'karma', -2); if (c.rng.chance(0.5 + c.p.ext.fitness / 200)) return 'One blow with the stick. The old women of the street shook their heads.'; stat(c.p, 'health', -20); return 'It was quicker than you. You lived — barely.'; } },
  ] }),
  ev({ id: 'vj_stars', era: ['vijayanagara'], title: 'The Horoscope', min: 14, weight: 0.8, text: () => 'The astrologer says Saturn is against you this year.', choices: [
    { label: (c) => `Pay for a ritual to set it right (${M(c, 0.2)})`, lock: afford(0.2), run: (c) => { spend(c, 0.2, 'A ritual'); ext(c.p, 'stress', -5); return 'Sesame oil, black cloth, and offerings at the Navagraha shrine. You feel better already.'; } },
    { label: 'Ignore him', run: (c) => { ext(c.p, 'stress', 3); return 'You ignored him. You noticed every bad thing that happened all year.'; } },
  ] }),
  ev({ id: 'vj_car', era: ['vijayanagara'], title: 'The Temple Car', min: 10, weight: 0.8, cooldown: 4, when: (c) => faith(c) === 'hindu', text: () => 'The great temple car, as tall as a house, is being pulled down the bazaar by thousands of people on ropes.', choices: [
    { label: 'Take hold of a rope', run: (c) => { ext(c.p, 'karma', 3); stat(c.p, 'happiness', 5); ext(c.p, 'fitness', 2); return 'You pulled with ten thousand others, and the god moved.'; } },
    { label: 'Watch from a rooftop', run: (c) => { stat(c.p, 'happiness', 3); return 'Flowers, drums, and the car swaying above the crowd like a ship.'; } },
  ] }),
  // Song China
  ev({ id: 'sg_forgery', era: ['song'], title: 'A Forged Note', min: 16, weight: 0.8, when: (c) => c.s.song?.history !== 'alternate' && c.s.year >= 1160, text: () => 'A paper note you took at the market is a forgery. The paper is wrong and the seal is smudged.', choices: [
    { label: 'Report it to the authorities', run: (c) => { spend(c, 0.1, 'A forged note'); ext(c.p, 'karma', 2); return 'They took the note and thanked you. Forgers are beheaded; the reward for informing is large, but not for you.'; } },
    { label: 'Pass it on to someone else', run: (c) => { ext(c.p, 'karma', -5); if (c.rng.chance(0.3)) { stand(c, -5); spend(c, 0.2, 'A fine'); return 'The teahouse keeper looked at it twice and called the watch. You paid a heavy fine to avoid worse.'; } return 'The teahouse keeper took it without looking.'; } },
    { label: 'Burn it', run: (c) => { spend(c, 0.1, 'A forged note'); return 'You burned it. An expensive fire.'; } },
  ] }),
  ev({ id: 'sg_clerk', era: ['song'], title: 'The Clerk', min: 18, weight: 0.8, text: () => 'A clerk at the magistrate’s office says your house deed has an error in it — which he can fix, for a fee.', choices: [
    { label: (c) => `Pay him (${M(c, 0.15)})`, lock: afford(0.15), run: (c) => { spend(c, 0.15, 'A clerk’s fee'); return 'The error was corrected. You are not sure there ever was one.'; } },
    { label: 'Go over his head to the magistrate', run: (c) => { if (c.rng.chance(0.3 + c.p.stats.smarts / 200)) { stand(c, 2); return 'The magistrate read the deed himself, found nothing wrong, and had the clerk beaten.'; } spend(c, 0.3, 'Fees and costs'); return 'The magistrate took his clerk’s word. It cost you twice as much in the end.'; } },
  ] }),
  ev({ id: 'sg_printed', era: ['song'], title: 'A Printed Book', min: 10, weight: 0.8, cooldown: 6, text: () => 'A bookshop on the street has a new printed edition of the Analects with Zhu Xi’s commentary — cheap, small, and easy to read.', when: (c) => c.s.year >= 1190, choices: [
    { label: (c) => `Buy it (${M(c, 0.05)})`, lock: afford(0.05), run: (c) => { spend(c, 0.05, 'A book'); stat(c.p, 'smarts', 2); if (c.s.song && man(c)) c.s.song.study += 1; return 'You read it walking home, and walked into a pillar.'; } },
    { label: 'Read a page in the shop', run: (c) => { stat(c.p, 'smarts', 1); return 'The owner let you read for a while, then coughed.'; } },
  ] }),
  // Edo
  ev({ id: 'ed_informer', era: ['edo'], title: 'An Informer', min: 16, weight: 1.2, cooldown: 15, when: (c) => faith(c) === 'hidden', text: () => 'A neighbour has seen something through a gap in the shutters. He hints that the magistrate pays well for news of Christians.', choices: [
    { label: (c) => `Pay him to keep quiet (${M(c, 0.4)})`, lock: afford(0.4), run: (c) => { spend(c, 0.4, 'Silence'); ext(c.p, 'stress', 6); return 'He took the money. He will be back.'; } },
    { label: 'Make a show of devotion at the Buddhist temple', run: (c) => { stand(c, 1); ext(c.p, 'stress', 4); return 'You were at the temple every day for a month, loudly. The talk died down.'; } },
    { label: 'Move to another ward', run: (c) => { spend(c, 0.3, 'Moving house'); stand(c, -3); if (c.s.edo) c.s.edo.ward = c.rng.pick(['Fukagawa', 'Honjo', 'Shiba'].filter((w) => w !== c.s.edo!.ward)); return 'You moved across the river in the night. The hidden image came with you, wrapped in a quilt.'; } },
  ] }),
  ev({ id: 'ed_debt', era: ['edo'], title: 'The Samurai’s Bill', min: 20, weight: 0.8, when: (c) => !!c.s.edo?.trade && c.s.edo.cls !== 'samurai' && c.s.edo.cls !== 'ronin', text: () => 'A samurai of the neighbourhood has not paid his bill for a year. He looks straight through you in the street.', choices: [
    { label: 'Ask him politely for the money', run: (c) => { if (c.rng.chance(0.5)) { gain(c, 0.3, 'A bill paid'); return 'He paid, red-faced, in old coins.'; } stand(c, -1); return 'He put his hand on his sword and asked if you were calling him a thief.'; } },
    { label: 'Forget it', run: (c) => { spend(c, 0.3, 'An unpaid bill'); return 'You wrote it off. Everyone does.'; } },
  ] }),
  ev({ id: 'ed_kawaraban', era: ['edo'], title: 'The News Sheet', min: 10, weight: 0.8, cooldown: 4, text: () => 'A man with his face half-hidden under a straw hat is selling an illegal news sheet on the bridge, singing out the headlines.', choices: [
    { label: (c) => `Buy one (${money(c.s, 16)})`, run: (c) => { if (c.p.cash >= 16) pay(c.s, c.p, -16, 'Living', 'A news sheet'); stat(c.p, 'happiness', 2); return c.rng.pick(['A double love suicide at Sonezaki — with a picture.', 'A two-headed calf born in Shimōsa.', 'A great fire in Osaka, with the death toll, probably invented.']); } },
    { label: 'Walk on', run: () => 'You walked on.' },
  ] }),
];

// Tenochtitlan
const AZ_EVENTS: EventDef[] = [
  ev({ id: 'az_daysign', era: ['aztec'], title: 'The Day-Sign', min: 16, weight: 1, cooldown: 6, when: (c) => c.s.year < 1522 && c.p.children.some((id) => { const k = person(c.s, id); return !!k && k.alive && ageOf(c.s, k) === 0; }), text: () => 'Your baby was born on a bad day — One Rabbit, the reader of the day-signs says, and that means a drunkard.', choices: [
    { label: (c) => `Pay him to find a better day for the naming (${M(c, 0.1)})`, lock: afford(0.1), run: (c) => { spend(c, 0.1, 'A reader of day-signs'); stat(c.p, 'happiness', 3); return 'Four days later, under a good sign, the baby was bathed and named. The bad day no longer counts.'; } },
    { label: 'Name the baby on the day of birth anyway', run: (c) => { ext(c.p, 'stress', 3); return 'Your mother is very unhappy about it.'; } },
  ] }),
  ev({ id: 'az_pulque', era: ['aztec'], title: 'Pulque', min: 18, weight: 0.8, cooldown: 6, text: (c) => c.s.year < 1522 ? 'A friend has a jar of pulque hidden in his house. Drinking it is for the old and for feast days; a young man found drunk in the street can be beaten, or worse.' : 'The pulque shops are open on every corner now. The Spaniards tax it and do not care who drinks.', choices: [
    { label: 'Drink with him', run: (c) => { stat(c.p, 'happiness', 4); if (c.s.year < 1522 && c.rng.chance(0.25)) { stand(c, -5); stat(c.p, 'health', -6); return 'You were found singing in the street. The elders had your head shaved in public.'; } return 'Sour, white and strong. You slept well.'; } },
    { label: 'Leave it', run: (c) => { stand(c, 1); return 'You left them to it.'; } },
  ] }),
  ev({ id: 'az_friars', era: ['aztec'], title: 'The Friar’s Questions', min: 30, weight: 0.8, once: true, when: (c) => c.s.year >= 1540, text: () => 'A friar from Tlatelolco is going house to house asking the old people about the way things were done before — the gods, the feasts, the herbs, the songs — and writing it all down.', choices: [
    { label: 'Tell him everything you remember', run: (c) => { ext(c.p, 'fame', 2); stat(c.p, 'happiness', 3); return 'He wrote for three days. Your words will be in his great book, in Nahuatl, with paintings.'; } },
    { label: 'Say you remember nothing', run: (c) => { ext(c.p, 'stress', -2); return 'Some things are better not written down where priests can read them.'; } },
  ] }),
];

// Cusco
const INCA_EVENTS: EventDef[] = [
  ev({ id: 'ic_haircut', era: ['inca'], title: 'The First Haircut', min: 18, weight: 1, cooldown: 4, when: (c) => c.p.children.some((id) => { const k = person(c.s, id); return !!k && k.alive && ageOf(c.s, k) === 2; }), text: () => 'Your child is two, and it is time for the first haircut and the naming. Each relative cuts a lock and gives a gift.', choices: [
    { label: (c) => `Give a feast for the whole ayllu (${M(c, 0.3)})`, lock: afford(0.3), run: (c) => { spend(c, 0.3, 'A naming feast'); stand(c, 2); stat(c.p, 'happiness', 5); return 'Everyone came. The uncle who made the first cut gave a llama.'; } },
    { label: 'Keep it to the family', run: (c) => { stat(c.p, 'happiness', 3); return 'A small feast, and a good name.'; } },
  ] }),
  ev({ id: 'ic_coca', era: ['inca'], title: 'The Coca Leaves', min: 16, weight: 0.8, cooldown: 6, text: () => 'Something has been going wrong — a sick llama, a bad dream, a cough that will not go. An old woman offers to read the coca leaves.', choices: [
    { label: (c) => `Let her read them (${M(c, 0.05)})`, lock: afford(0.05), run: (c) => { spend(c, 0.05, 'A reading'); if (c.rng.chance(0.6)) { ext(c.p, 'stress', -5); return 'The leaves fell well. An offering to the mountain, she says, and it will pass.'; } ext(c.p, 'stress', 4); return 'The leaves fell badly. Someone is envious of you, she says.'; } },
    { label: 'Leave it', run: () => 'You left it.' },
  ] }),
  ev({ id: 'ic_extirpation', era: ['inca'], title: 'The Extirpator', min: 16, weight: 0.8, once: true, when: (c) => c.s.year >= 1564, text: () => 'A priest has come to the village hunting idolatry. He wants to know where the old huacas are, and the mummies of the ancestors.', choices: [
    { label: 'Show him nothing', run: (c) => { if (c.rng.chance(0.3)) { stand(c, -3); stat(c.p, 'health', -6); return 'A neighbour told him anyway. You were whipped in the square for lying.'; } return 'He went away with nothing. The ancestors are safe in the cave above the fields.'; } },
    { label: 'Show him one, to keep the rest safe', run: (c) => { ext(c.p, 'stress', 4); return 'He burned the stone you showed him in the square. The others are still hidden.'; } },
  ] }),
];

// Victorian London
const VIC_EVENTS: EventDef[] = [
  ev({ id: 'vc_fog', era: ['victorian'], title: 'A London Particular', min: 10, weight: 1, cooldown: 4, text: () => 'A yellow fog has come down so thick that the gas lamps are lit at noon, and people are walking into the river.', choices: [
    { label: 'Stay in by the fire', run: (c) => { stat(c.p, 'happiness', 1); return 'Three days indoors, coughing.'; } },
    { label: 'Go out anyway — there is work', run: (c) => { if (c.rng.chance(0.25)) { stat(c.p, 'health', -8); return 'You came home with a cough that lasted till spring.'; } return 'You felt your way along the railings.'; } },
  ] }),
  ev({ id: 'vc_dreadful', era: ['victorian'], title: 'The Penny Dreadful', min: 10, weight: 0.8, cooldown: 5, text: () => 'A new penny dreadful: Sweeney Todd, the Demon Barber of Fleet Street. Everyone is reading it.', choices: [
    { label: (c) => `Buy every number (${money(c.s, 4)} a week)`, run: (c) => { if (c.p.cash >= 200) pay(c.s, c.p, -200, 'Living', 'Penny dreadfuls'); stat(c.p, 'happiness', 4); return 'You read them all, and will never eat a meat pie again.'; } },
    { label: 'Read over someone’s shoulder', run: (c) => { stat(c.p, 'happiness', 2); return 'You got most of it.'; } },
  ] }),
  ev({ id: 'vc_emigrate', era: ['victorian'], title: 'A Letter from Australia', min: 18, weight: 0.7, once: true, when: (c) => c.s.vic?.cls === 'labourer' || c.s.vic?.cls === 'artisan', text: () => 'A cousin writes from Melbourne: there is gold, and work, and a man is as good as his master. He says to come.', choices: [
    { label: 'Stay in London', run: (c) => { stat(c.p, 'happiness', -1); return 'You kept the letter in a drawer, and took it out sometimes.'; } },
    { label: (c) => `Send him money to keep a place for you (${M(c, 0.2)})`, lock: afford(0.2), run: (c) => { spend(c, 0.2, 'Sent to Australia'); return 'He wrote back to thank you. That was the last you heard.'; } },
  ] }),
];

// The American frontier
const WEST_EVENTS: EventDef[] = [
  ev({ id: 'fw_medicine', era: ['frontier'], title: 'The Medicine Show', min: 10, weight: 0.9, cooldown: 5, text: () => 'A painted wagon has rolled into town: a banjo player, a man who can swallow a sword, and “Doctor” Hamlin’s Wizard Oil — good for rheumatism, toothache, cholera and the blues.', choices: [
    { label: (c) => `Buy a bottle (${M(c, 0.01)})`, lock: afford(0.01), run: (c) => { spend(c, 0.01, 'Wizard Oil'); if (c.rng.chance(0.5)) { stat(c.p, 'happiness', 3); return 'It was mostly alcohol. You felt wonderful for an evening.'; } stat(c.p, 'health', -3); return 'It was mostly turpentine.'; } },
    { label: 'Watch the show and keep your money', run: (c) => { stat(c.p, 'happiness', 3); return 'The sword-swallower was real, at least.'; } },
  ] }),
  ev({ id: 'fw_horsethief', era: ['frontier'], title: 'Horse Thieves', min: 16, weight: 0.7, cooldown: 6, text: () => 'Your best horse is gone from the corral, and there are tracks heading for the river.', choices: [
    { label: 'Ride after them', run: (c) => { if (c.rng.chance(0.45)) { stand(c, 3); return 'You found the horse tied in a draw and brought her home. The thief left on foot, fast.'; } stat(c.p, 'health', -6); return 'You lost the tracks at the river and came home empty-handed, with a cold.'; } },
    { label: 'Report it to the sheriff', run: (c) => { if (c.rng.chance(0.3)) return 'The sheriff found her in a livery two counties over.'; spend(c, 0.4, 'A new horse'); return 'You never saw her again, and had to buy another.'; } },
  ] }),
  ev({ id: 'fw_circuit', era: ['frontier'], title: 'The Circuit Rider', min: 8, weight: 0.8, cooldown: 6, when: (c) => c.s.west?.origin !== 'chinese', text: () => 'The circuit-riding preacher has come through for the first time in three months. There is to be a camp meeting by the river: three days of preaching, hymns, baptisms and weddings saved up since he last came.', choices: [
    { label: 'Go to the camp meeting', run: (c) => { ext(c.p, 'stress', -4); stat(c.p, 'happiness', 3); stand(c, 1); return 'Three days of hymns, tears and fried chicken, and half the county baptized in the river.'; } },
    { label: (c) => `Give to the collection (${M(c, 0.05)})`, lock: afford(0.05), run: (c) => { spend(c, 0.05, 'The collection'); ext(c.p, 'karma', 2); stand(c, 2); return 'He will be back in three months, and there is talk of a church.'; } },
    { label: 'Stay home — there is work', run: () => 'You heard the singing from the field.' },
  ] }),
];

// Chicago
const CHI_EVENTS: EventDef[] = [
  ev({ id: 'cg_rentparty', era: ['chicago'], title: 'The Rent Party', min: 14, weight: 0.9, cooldown: 4, text: () => 'The family upstairs is short on the rent, so tonight there is a party: a quarter at the door, a piano player, fried chicken and a pot of greens, and the whole building dancing.', choices: [
    { label: (c) => `Pay your quarter and dance (${money(c.s, 25)})`, run: (c) => { if (c.p.cash >= 25) pay(c.s, c.p, -25, 'Living', 'A rent party'); stat(c.p, 'happiness', 5); stand(c, 1); return 'The piano player went till dawn, and the rent got paid.'; } },
    { label: (c) => `Slip them something extra (${M(c, 0.05)})`, lock: afford(0.05), run: (c) => { spend(c, 0.05, 'Help with the rent'); ext(c.p, 'karma', 2); stand(c, 2); return 'They will not forget it.'; } },
    { label: 'Stay in and try to sleep', run: () => 'The floor shook until five in the morning.' },
  ] }),
  ev({ id: 'cg_worldseries', era: ['chicago'], title: 'The World Series', min: 6, weight: 6, cooldown: 3, when: (c) => [1929, 1932, 1935, 1938, 1945].includes(c.s.year), text: () => 'The Cubs are in the World Series! The whole block is gathered around the radio in the barbershop.', choices: [
    { label: (c) => `Bet ${M(c, 0.02)} on the Cubs`, lock: afford(0.02), run: (c) => { if (c.s.chi?.history === 'alternate' && c.rng.chance(0.5)) { gain(c, 0.04, 'Won a bet on the Cubs'); return 'They won! The whole North Side went crazy.'; } spend(c, 0.02, 'Lost a bet on the Cubs'); return 'They lost. Wait till next year.'; } },
    { label: 'Listen on the radio with everyone', run: (c) => { stat(c.p, 'happiness', 3); return 'They lost, but what a week it was.'; } },
  ] }),
  ev({ id: 'cg_policy', era: ['chicago'], title: 'The Policy Wheel', min: 16, weight: 0.8, cooldown: 4, text: () => 'The policy runner is on the block with his slips: a nickel on three numbers, drawn twice a day. The policy kings of Bronzeville are the richest men on the South Side.', choices: [
    { label: (c) => `Play a nickel on your dream-book numbers (${money(c.s, 5)})`, run: (c) => { if (c.p.cash >= 5) pay(c.s, c.p, -5, 'Living', 'Policy'); if (c.rng.chance(0.03)) { pay(c.s, c.p, 1000, 'Gifts', 'Hit the policy'); stat(c.p, 'happiness', 8); return 'Your numbers came out! Ten dollars, paid in cash on the spot.'; } return 'Not your numbers. Not this time.'; } },
    { label: 'Keep your nickel', run: () => 'The runner moved on down the block.' },
  ] }),
];

// Meiji Japan
const MJ_EVENTS: EventDef[] = [
  ev({ id: 'mj_strike', era: ['meiji'], title: 'The Walkout', min: 12, weight: 2, cooldown: 6, when: (c) => (c.s.meiji?.trade?.id === 'silk' || c.s.meiji?.trade?.id === 'cotton') && (c.s.meiji?.history === 'alternate' || c.s.year >= 1886), text: () => 'The mill owners have agreed among themselves on longer hours and lower pay. The girls of your dormitory are whispering about walking out, as the girls did at the Amamiya mill in Kōfu.', choices: [
    { label: 'Walk out with the others', run: (c) => { c.p.flags.mjStrike = 1; if (c.rng.chance(0.5)) { stand(c, 3); stat(c.p, 'happiness', 4); return 'A hundred girls in the temple yard, and the owners gave way on the hours.'; } stand(c, -2); spend(c, 0.3, 'Wages lost in the strike'); return 'The owners held out, and the ringleaders were sent home. You went back to your basin.'; } },
    { label: 'Sign the petition, but stay at your basin', run: (c) => { stand(c, 1); return 'The owners read the petition, and changed nothing.'; } },
    { label: 'Keep your head down', run: () => 'Your father needs every sen.' },
  ] }),
  ev({ id: 'mj_gyunabe', era: ['meiji'], title: 'Civilisation and Enlightenment', min: 10, weight: 0.8, cooldown: 6, when: (c) => c.s.meiji?.history === 'alternate' || c.s.year >= 1870, text: () => 'Everyone is talking about the beef-pot houses: “A man who does not eat beef is no man of the new age.” Your grandmother says the house will be polluted.', choices: [
    { label: (c) => `Try it (${M(c, 0.01)})`, run: (c) => { spend(c, 0.01, 'Beef'); stat(c.p, 'happiness', 3); return 'Tough, sweet with soy and sugar, and very modern. You did not tell your grandmother.'; } },
    { label: 'Keep to fish and vegetables', run: () => 'Your grandmother approves.' },
  ] }),
  ev({ id: 'mj_lantern', era: ['meiji'], title: 'The Lantern Procession', min: 6, weight: 6, cooldown: 4, when: (c) => [1895, 1905].includes(c.s.year), text: () => 'Victory! Tonight there is a lantern procession through the city, and the whole neighbourhood is out with paper lanterns on poles, shouting banzai.', choices: [
    { label: 'Carry a lantern and shout banzai', run: (c) => { stat(c.p, 'happiness', 4); stand(c, 1); return 'Ten thousand lanterns over the moat, and a crush at the palace gate.'; } },
    { label: (c) => `Give to the fund for the families of the dead (${M(c, 0.05)})`, lock: afford(0.05), run: (c) => { spend(c, 0.05, 'For the families of the dead'); ext(c.p, 'karma', 2); stand(c, 2); return 'Your name was printed in the newspaper’s list of donors.'; } },
    { label: 'Stay home', run: () => 'The cheering went on until midnight.' },
  ] }),
];

// Ottoman Istanbul
const OT_EVENTS: EventDef[] = [
  ev({ id: 'ot_hurriyet', era: ['ottoman'], title: 'Hürriyet!', min: 10, weight: 8, cooldown: 10, when: (c) => c.s.year === 1908, text: () => 'Liberty! The constitution is restored. Crowds are filling the streets of every quarter — imams arm in arm with priests and rabbis, soldiers handing out ribbons, speeches from every balcony.', choices: [
    { label: 'Join the crowds', run: (c) => { c.p.flags.otHurriyet = 1; stat(c.p, 'happiness', 6); stand(c, 1); return 'You marched from Beyazıt to the Sublime Porte, singing, with strangers of every faith.'; } },
    { label: 'Watch from the window', run: (c) => { stat(c.p, 'happiness', 2); return 'Your father said he would believe it when he saw it last a year.'; } },
  ] }),
  ev({ id: 'ot_karagoz', era: ['ottoman'], title: 'Ramadan Nights', min: 6, weight: 0.9, cooldown: 4, when: (c) => c.s.otto?.millet === 'muslim', text: () => 'Ramadan: after the fast is broken, the coffeehouses stay open all night, with storytellers, Karagöz plays and the drummer going round at dawn to wake everyone for the last meal.', choices: [
    { label: 'Spend the nights in the coffeehouses', run: (c) => { stat(c.p, 'happiness', 4); ext(c.p, 'stress', -2); return 'A month of nights you will remember.'; } },
    { label: (c) => `Give to the poor at the Bayram (${M(c, 0.05)})`, lock: afford(0.05), run: (c) => { spend(c, 0.05, 'Alms'); ext(c.p, 'karma', 3); stand(c, 2); return 'The mahalle saw.'; } },
  ] }),
  ev({ id: 'ot_dogs', era: ['ottoman'], title: 'The Street Dogs', min: 8, weight: 6, cooldown: 10, when: (c) => c.s.year === 1910 && c.s.otto?.history === 'historical', text: () => 'The city has decided to get rid of its street dogs — tens of thousands of them, fed for centuries by the people of every quarter. They are being rounded up and shipped to the barren island of Sivriada.', choices: [
    { label: 'Hide the dog of your street in the courtyard', run: (c) => { ext(c.p, 'karma', 2); stat(c.p, 'happiness', 2); return 'She stayed hidden, and lived in your courtyard for ten more years.'; } },
    { label: 'Let them take her', run: (c) => { stat(c.p, 'happiness', -3); return 'For weeks, people said, you could hear the howling from the island on the wind.'; } },
  ] }),
];

// Qing Canton
const QG_EVENTS: EventDef[] = [
  ev({ id: 'qg_dragonboat', era: ['qing'], title: 'The Dragon Boats', min: 8, weight: 0.9, cooldown: 4, text: () => 'The fifth day of the fifth month: the dragon boats are racing on the Pearl River, forty paddlers to a boat and a drummer in the bow, and every village has bet on its own.', choices: [
    { label: 'Paddle for your village', run: (c) => { ext(c.p, 'fitness', 3); if (c.rng.chance(0.4)) { stand(c, 3); stat(c.p, 'happiness', 6); return 'Your boat won by a length! Roast pork for the whole village.'; } stat(c.p, 'happiness', 2); return 'Your boat came third. Next year.'; } },
    { label: (c) => `Bet on your village (${M(c, 0.05)})`, lock: afford(0.05), run: (c) => { if (c.rng.chance(0.4)) { gain(c, 0.1, 'Won a bet on the dragon boats'); return 'Your village won!'; } spend(c, 0.05, 'Lost a bet on the dragon boats'); return 'Your village lost.'; } },
    { label: 'Watch from the bank and eat zongzi', run: (c) => { stat(c.p, 'happiness', 3); return 'Sticky rice in bamboo leaves, and the drums all afternoon.'; } },
  ] }),
  ev({ id: 'qg_plague', era: ['qing'], title: 'The Plague', min: 12, weight: 8, cooldown: 10, when: (c) => c.s.year === 1894 && c.s.qing?.history === 'historical', text: () => 'The plague is in the city. Coffins are stacked in the streets, and the rich are leaving for the countryside.', choices: [
    { label: 'Take the family to the countryside', run: (c) => { spend(c, 0.1, 'Fleeing the plague'); return 'You waited it out in a village in the hills.'; } },
    { label: 'Help at the charity hall', run: (c) => { ext(c.p, 'karma', 4); stand(c, 3); if (c.rng.chance(0.15)) { stat(c.p, 'health', -15); return 'You caught a fever, and lived. Many who helped did not.'; } return 'You carried water and buried the dead for a month.'; } },
    { label: 'Stay home and keep the doors shut', run: () => 'You heard the coffin-makers hammering all night.' },
  ] }),
  ev({ id: 'qg_letter', era: ['qing'], title: 'The Letter from Gold Mountain', min: 14, weight: 0.8, cooldown: 6, when: (c) => c.s.year >= 1852, text: () => 'A letter from a cousin overseas, with a remittance folded inside, and a request: the village needs a new school in the ancestral hall.', choices: [
    { label: (c) => `Give to the school (${M(c, 0.1)})`, lock: afford(0.1), run: (c) => { spend(c, 0.1, 'The lineage school'); stand(c, 3); ext(c.p, 'karma', 2); return 'Your name will be carved on the board in the ancestral hall.'; } },
    { label: 'Write back with the news', run: (c) => { stat(c.p, 'happiness', 2); return 'You told him who had married and who had died.'; } },
  ] }),
];

// St Petersburg
const RU_EVENTS: EventDef[] = [
  ev({ id: 'rs_bloodysunday', era: ['russia'], title: 'Bloody Sunday', min: 14, weight: 8, cooldown: 10, when: (c) => c.s.year === 1905 && c.s.rus?.history === 'historical' && c.s.rus?.place === 'St Petersburg', text: () => 'Sunday, January 9th. Father Gapon is leading the workers to the Winter Palace with icons, portraits of the Tsar and a petition: an eight-hour day, a constituent assembly, an end to the war. “Sire, we have come to you to seek justice and protection.”', choices: [
    { label: 'March with them', run: (c) => { if (c.rng.chance(0.1) && !c.s.cheats?.on?.immortal) { stat(c.p, 'health', -30); return 'The Guards fired. You were hit in the shoulder and carried away by strangers.'; } c.p.flags.rsBloodySunday = 1; stat(c.p, 'happiness', -10); stand(c, 2); return 'At the Narva Gate the soldiers fired into the crowd. You lay flat in the snow while the bullets went over. You will never believe in the Tsar again.'; } },
    { label: 'Stay at home', run: (c) => { stat(c.p, 'happiness', -4); return 'You heard the volleys from across the river.'; } },
  ] }),
  ev({ id: 'rs_october', era: ['russia'], title: 'October 25th', min: 16, weight: 8, cooldown: 10, when: (c) => c.s.year === 1917 && c.s.rus?.history === 'historical' && c.s.rus?.place === 'St Petersburg', text: () => 'Night. The cruiser Aurora has fired a blank shot. Red Guards are gathering in the Palace Square for the Winter Palace, where the Provisional Government sits defended by cadets and a women’s battalion.', choices: [
    { label: 'Go in with the Red Guards', run: (c) => { c.p.flags.rsWinterPalace = 1; stand(c, 3); return 'Through a side door, up the Jordan staircase, and into the room where the ministers sat waiting to be arrested.'; } },
    { label: 'Stay away from the streets', run: () => 'In the morning the trams were running, and the world had changed.' },
  ] }),
  ev({ id: 'rs_whitenights', era: ['russia'], title: 'The White Nights', min: 12, weight: 0.9, cooldown: 4, when: (c) => c.s.rus?.place === 'St Petersburg', text: () => 'June: the sun barely sets, and half the city is out on the embankments at midnight, watching the bridges open for the ships.', choices: [
    { label: 'Walk the embankments all night', run: (c) => { stat(c.p, 'happiness', 5); ext(c.p, 'stress', -3); return 'You were caught on the wrong side of the river when the bridges rose, and did not mind.'; } },
    { label: (c) => `Take a boat on the Neva (${M(c, 0.01)})`, lock: afford(0.01), run: (c) => { spend(c, 0.01, 'A boat on the Neva'); stat(c.p, 'happiness', 6); return 'The palaces glowing pink in the light that never quite went.'; } },
  ] }),
];

// Mughal Agra
const MG_EVENTS: EventDef[] = [
  ev({ id: 'mg_holi', era: ['mughal'], title: 'Holi', min: 6, weight: 0.9, cooldown: 4, when: (c) => !!c.s.mug && c.s.mug.place !== 'Gwalior fort' && c.s.mug.place !== 'the Andaman Islands', text: () => 'Spring, and the street is full of people throwing coloured powder and squirting coloured water from brass syringes. At court, the Emperor is playing Holi with his nobles.', choices: [
    { label: 'Join in', run: (c) => { stat(c.p, 'happiness', 6); ext(c.p, 'stress', -3); return 'You came home pink, green and saffron from head to foot, and could not stop laughing.'; } },
    { label: 'Stay indoors', run: () => 'You watched from behind the lattice, and someone threw a bucket of saffron water through it anyway.' },
  ] }),
  ev({ id: 'mg_elephants', era: ['mughal'], title: 'The Elephant Fight', min: 8, weight: 0.8, cooldown: 5, when: (c) => !!c.s.mug && (c.s.mug.place === 'Agra' || c.s.mug.place === 'Delhi'), text: () => 'Two of the Emperor’s fighting elephants are to fight on the sand below the fort, with a wall of earth between them that they will smash through. The whole city is on the riverbank.', choices: [
    { label: (c) => `Bet on the bigger one (${M(c, 0.05)})`, lock: afford(0.05), run: (c) => { if (c.rng.chance(0.5)) { gain(c, 0.05, 'A bet on an elephant'); return 'Your elephant drove the other into the river. You won your bet.'; } spend(c, 0.05, 'A bet on an elephant'); return 'The smaller one was quicker. You lost your bet.'; } },
    { label: 'Watch from a safe distance', run: (c) => { stat(c.p, 'happiness', 4); return 'One of them broke loose and charged the crowd, until the men with fireworks turned it.'; } },
  ] }),
  ev({ id: 'mg_monsoon', era: ['mughal'], title: 'The Rains', min: 6, weight: 0.9, cooldown: 4, when: (c) => !!c.s.mug && c.s.mug.place !== 'the Andaman Islands', text: () => 'June, after weeks of heat that cracked the ground: black clouds, a wind full of dust, and then the first rain.', choices: [
    { label: 'Run out into it', run: (c) => { stat(c.p, 'happiness', 5); ext(c.p, 'stress', -2); return 'Everybody was out on the roofs and in the lanes, soaked, laughing, smelling the wet earth.'; } },
    { label: 'Hang a swing in the mango tree', run: (c) => { stat(c.p, 'happiness', 4); return 'Swings and songs of the rains, as everyone does in Sawan.'; } },
  ] }),
];

// Florence
const inFlorence = (c: EvCtx) => c.s.flo?.history === 'historical' && c.s.flo?.place === 'Florence';
const FL_EVENTS: EventDef[] = [
  ev({ id: 'fl_bonfire', era: ['florence'], title: 'The Bonfire of the Vanities', min: 12, weight: 8, cooldown: 10, when: (c) => c.s.year === 1497 && inFlorence(c) && c.s.flo?.faith === 'catholic', text: () => 'Carnival, but no masks: Savonarola’s boys in white are at your door with a basket, asking for vanities for the great fire in the Piazza — mirrors, cards, perfume, fine clothes, books of love poems, paintings of naked goddesses.', choices: [
    { label: 'Give them your best things', run: (c) => { c.p.flags.flBonfire = 1; ext(c.p, 'karma', 2); stand(c, 2); return 'You gave them your mirror, your best sleeves and a book of Petrarch. That night you watched it all burn, and the crowd sang hymns.'; } },
    { label: 'Hide them under the floor', run: (c) => { stat(c.p, 'happiness', 2); return 'They went away with an old pack of cards. The mirror is still under the floorboards.'; } },
  ] }),
  ev({ id: 'fl_david', era: ['florence'], title: 'The Giant', min: 12, weight: 8, cooldown: 10, when: (c) => c.s.year === 1504 && inFlorence(c), text: () => 'May: they are moving Michelangelo’s marble Giant from the cathedral workshop to the Piazza della Signoria, standing upright in a wooden cage, on greased beams. They need men to haul — and someone threw stones at it last night.', choices: [
    { label: 'Help haul on the ropes', run: (c) => { c.p.flags.flDavid = 1; ext(c.p, 'fitness', 2); stand(c, 2); return 'Four days, a few yards an hour, through the streets — and on the fifth day he stood in front of the Palazzo Vecchio, looking toward Rome.'; } },
    { label: 'Watch from the crowd', run: (c) => { stat(c.p, 'happiness', 4); return 'The whole city came out to watch the Giant go by.'; } },
  ] }),
  ev({ id: 'fl_calcio', era: ['florence'], title: 'Calcio', min: 10, weight: 0.8, cooldown: 4, when: (c) => c.s.flo?.place === 'Florence', text: () => 'Carnival: a match of calcio in the Piazza Santa Croce, twenty-seven a side, the Whites against the Greens. The young men of your quarter are short of a player.', choices: [
    { label: (c) => (c.p.gender === 'male' ? 'Play' : 'Cheer from the stands'), run: (c) => { if (c.p.gender !== 'male') { stat(c.p, 'happiness', 4); return 'You shouted yourself hoarse. The Whites won.'; } if (c.rng.chance(0.25)) { stat(c.p, 'health', -8); return 'You were punched, kicked, sat on — and scored.'; } stat(c.p, 'happiness', 6); stand(c, 1); return 'Your side won, and you were carried round the piazza.'; } },
    { label: 'Stay out of it', run: () => 'You heard the roar from three streets away.' },
  ] }),
];

// Joseon
const JS_EVENTS: EventDef[] = [
  ev({ id: 'js_haengju', era: ['joseon'], title: 'Haengju', min: 12, weight: 8, cooldown: 10, when: (c) => c.s.year === 1593 && c.s.jos?.history === 'historical' && c.s.jos?.place !== 'exile on a far island', text: () => 'February: thirty thousand Japanese are marching on the hill fortress of Haengju, by the Han, held by a few thousand soldiers, monks and villagers. The defenders need stones to throw from the walls — and people to carry them.', choices: [
    { label: 'Go to the fortress and carry stones', run: (c) => { if (c.rng.chance(0.08) && !c.s.cheats?.on?.immortal) { stat(c.p, 'health', -25); return 'An arrow found you on the wall. They carried you down alive.'; } c.p.flags.jsHaengju = 1; stand(c, 3); return c.p.gender === 'female' ? 'You carried stones up to the walls all day in your apron, with the other women, and the Japanese broke and ran by evening.' : 'You threw stones until your arms gave out. By evening, the Japanese had broken and run.'; } },
    { label: 'Stay hidden', run: (c) => { stat(c.p, 'happiness', -3); return 'You heard the shouting from across the river all day.'; } },
  ] }),
  ev({ id: 'js_hwaseong', era: ['joseon'], title: 'Hwaseong', min: 16, weight: 3, cooldown: 3, when: (c) => c.s.jos?.history === 'historical' && c.s.year >= 1794 && c.s.year <= 1796 && c.s.jos?.cls !== 'yangban' && c.s.jos?.cls !== 'nobi' && c.s.jos?.place !== 'exile on a far island', text: () => 'The King is building a great fortress at Suwon — and, for the first time, paying the workers wages instead of calling them up for forced labour.', choices: [
    { label: 'Go and work on it', run: (c) => { c.p.flags.jsHwaseong = 1; gain(c, 2, 'Wages on the Hwaseong works'); ext(c.p, 'fitness', 2); return 'A season hauling stone with a crane of pulleys that lifts what forty men could not — and wages paid every ten days.'; } },
    { label: 'Stay at home', run: () => 'You heard the walls were beautiful.' },
  ] }),
  ev({ id: 'js_dano', era: ['joseon'], title: 'Dano', min: 8, weight: 0.9, cooldown: 4, when: (c) => !!c.s.jos && c.s.jos.place !== 'exile on a far island', text: () => 'The fifth day of the fifth month: Dano. Girls on the great swings, washing their hair in iris water; men wrestling in a ring of sand for the prize of an ox.', choices: [
    { label: (c) => (c.p.gender === 'male' ? 'Wrestle for the ox' : 'Ride the swing'), run: (c) => { if (c.p.gender !== 'male') { stat(c.p, 'happiness', 5); return 'Higher and higher, until you could see over the walls.'; } if (c.rng.chance(0.15 + (c.p.ext.fitness ?? 50) / 300)) { gain(c, 3, 'The Dano wrestling prize'); stand(c, 2); return 'You threw the last man on his back, and led the ox home.'; } stat(c.p, 'happiness', 2); return 'Thrown in the second round.'; } },
    { label: 'Watch', run: (c) => { stat(c.p, 'happiness', 3); return 'Rice cakes, the swings, and the wrestling.'; } },
  ] }),
];

// Safavid Isfahan
const PR_EVENTS: EventDef[] = [
  ev({ id: 'pr_tobacco', era: ['persia'], title: 'The Tobacco Fatwa', min: 14, weight: 8, cooldown: 10, when: (c) => c.s.year === 1891 && c.s.per?.history === 'historical', text: () => 'The word has come from Samarra: the great mujtahid has declared that smoking tobacco, while an English company owns it, is like waging war on the Hidden Imam. The tobacco shops are shut. Your water pipe is sitting by the door.', choices: [
    { label: 'Break your water pipe', run: (c) => { c.p.flags.prTobacco = 1; stand(c, 2); stat(c.p, 'happiness', -2); return 'You smashed it on the step, like your neighbours. In January the Shah gave in and cancelled the concession.'; } },
    { label: 'Smoke in secret', run: (c) => { stat(c.p, 'happiness', 2); stand(c, -2); return 'Behind a locked door — and your servant told the whole street.'; } },
  ] }),
  ev({ id: 'pr_bast', era: ['persia'], title: 'Bast', min: 16, weight: 8, cooldown: 10, when: (c) => c.s.year === 1906 && c.s.per?.history === 'historical' && c.s.per?.place !== 'a village on the Zayandeh river', text: () => 'The bazaar has shut. Merchants, guildsmen and students are taking sanctuary — bast — in the garden of the British legation in Tehran, and at the British consulate here, and will not come out until the Shah grants a house of justice.', choices: [
    { label: 'Take bast with them', run: (c) => { c.p.flags.prBast = 1; stand(c, 3); return 'Weeks in a tent in a legation garden, with the guilds cooking for everyone, and students lecturing on the French constitution. In August, the Shah signed.'; } },
    { label: 'Keep your shop shut and wait', run: () => 'You waited. In August, the Shah signed.' },
  ] }),
  ev({ id: 'pr_nowruz', era: ['persia'], title: 'Nowruz', min: 6, weight: 0.9, cooldown: 4, when: (c) => !!c.s.per, text: () => 'The spring equinox: the new year. The house is scrubbed, the table laid with seven things beginning with “s”, and on the last Wednesday of the old year people jump over bonfires.', choices: [
    { label: 'Jump over the fire', run: (c) => { stat(c.p, 'happiness', 5); ext(c.p, 'stress', -3); return '“My yellowness to you, your redness to me!” — and you did not singe your clothes.'; } },
    { label: (c) => `Give new coins to the children (${M(c, 0.1)})`, lock: afford(0.1), run: (c) => { spend(c, 0.1, 'Nowruz gifts'); stat(c.p, 'happiness', 6); bond(c, 3); return 'Bright new coins, pressed into small hands, and visits to every relative in the city.'; } },
  ] }),
];

// Tudor London
const inLondon = (c: EvCtx) => c.s.tud?.history === 'historical' && (c.s.tud?.place === 'the City of London' || c.s.tud?.place === 'Southwark');
const TD_EVENTS: EventDef[] = [
  ev({ id: 'td_oath', era: ['tudor'], title: 'The Oath', min: 16, weight: 8, cooldown: 10, when: (c) => c.s.year === 1534 && inLondon(c), text: () => 'The commissioners have come to the parish with the Oath of Succession: every man must swear that the King’s marriage to Anne Boleyn is lawful, and the children of it his heirs — and, by the words of it, that the Pope has no power here.', choices: [
    { label: 'Swear', run: (c) => { stand(c, 1); return 'You swore, like nearly everyone. Sir Thomas More would not; he is in the Tower.'; } },
    { label: 'Refuse', run: (c) => { if (c.rng.chance(0.25) && !c.s.cheats?.on?.immortal) { stat(c.p, 'health', -30); return 'They put you in the Tower, and let you out in the winter half dead, with a warning.'; } stand(c, -3); return 'They wrote your name down. Nobody came — this time.'; } },
  ] }),
  ev({ id: 'td_regicide', era: ['tudor'], title: 'Whitehall', min: 12, weight: 8, cooldown: 10, when: (c) => c.s.year === 1649 && inLondon(c), text: () => 'January 30th, bitterly cold. A scaffold draped in black outside the Banqueting House. They say the King has put on two shirts, so the crowd will not see him shiver and think him afraid.', choices: [
    { label: 'Go and stand in the crowd', run: (c) => { c.p.flags.ttRegicide = 1; stat(c.p, 'happiness', -6); return 'One blow. The executioner held up the head, and from the crowd came a groan such as you have never heard, and hope never to hear again.'; } },
    { label: 'Stay at home', run: () => 'You heard about it from everyone you met for a month.' },
  ] }),
  ev({ id: 'td_frostfair', era: ['tudor'], title: 'The Frost Fair', min: 8, weight: 6, cooldown: 10, when: (c) => [1608, 1684].includes(c.s.year) && inLondon(c), text: () => 'The Thames has frozen solid. There is a street of booths on the ice from the Temple to Southwark: an ox roasting, skittles, horse races, and a printing press selling your name on a card, “printed on the Thames”.', choices: [
    { label: (c) => `Have your name printed (${M(c, 0.002)})`, lock: afford(0.002), run: (c) => { spend(c, 0.002, 'A card printed on the ice'); stat(c.p, 'happiness', 6); return 'A little card with your name on it and the date, printed on the river. You will keep it all your life.'; } },
    { label: 'Slide on the ice', run: (c) => { stat(c.p, 'happiness', 5); if (c.rng.chance(0.15)) { stat(c.p, 'health', -5); return 'You fell flat and cracked your head, and everyone laughed.'; } return 'You slid from the Temple stairs halfway to Southwark.'; } },
  ] }),
];

// New Kingdom Egypt
const atDeir = (c: EvCtx) => c.s.egy?.history === 'historical' && c.s.egy?.place === 'Set Maat, the village of the tomb-builders';
const EG_EVENTS: EventDef[] = [
  ev({ id: 'eg_strike', era: ['egypt'], title: 'We Are Hungry', min: 14, weight: 8, cooldown: 10, when: (c) => c.s.year === -1156 && atDeir(c), text: () => 'Eighteen days into the month, and no rations from the granary. The gang has walked out of the Valley, past the guard posts, and sat down behind the temple of Thutmose III. “We are hungry! There is no clothing, no ointment, no fish, no vegetables. Send to Pharaoh!”', choices: [
    { label: 'Sit down with the gang', run: (c) => { c.p.flags.egStrike = 1; stand(c, 1); return 'You sat all day and all night by the temple wall, shouting. The officials came with fifty-five sacks of grain — and the next month, it happened again.'; } },
    { label: 'Keep working', run: (c) => { stand(c, -2); return 'You went up to the Valley alone. The foreman thanked you; the gang did not.'; } },
  ] }),
  ev({ id: 'eg_scorpion', era: ['egypt'], title: 'The Scorpion', min: 4, weight: 4, cooldown: 12, text: () => 'A scorpion, under the sleeping mat. The sting burns like fire, and your arm is going numb.', choices: [
    { label: 'Send for the scorpion-charmer', run: (c) => { if (c.rng.chance(0.85)) return 'The priest of Serqet recited the spell, cut the wound and laid on an onion. By morning you could move your arm.'; stat(c.p, 'health', -15); return 'The spell was long and the night was longer. You lived, barely.'; } },
    { label: 'Endure it', run: (c) => { stat(c.p, 'health', -10); return 'Two days of fever, and then it passed.'; } },
  ] }),
  ev({ id: 'eg_will', era: ['egypt'], title: 'The Will', min: 60, weight: 4, cooldown: 20, when: (c) => c.p.gender === 'female' && c.p.children.length >= 2, text: () => 'You are old, and you have been thinking about who looked after you and who did not. Before the village court you can make a will: your share of your husband’s goods, and what you made yourself, are yours to leave as you like.', choices: [
    { label: 'Leave equal shares', run: (c) => { stat(c.p, 'happiness', 3); return 'Equal shares, in the old way. The scribe wrote it down and the court witnessed it.'; } },
    { label: 'Disinherit the ones who never came', run: (c) => { stat(c.p, 'happiness', 6); return '“As for these children of mine, they have not cared for me in my old age — they shall not share in my property.” The court witnessed it, and you slept well.'; } },
  ] }),
];

// Colonial Boston
const bsHist = (c: EvCtx) => c.s.bos?.history === 'historical';
const inBoston = (c: EvCtx) => bsHist(c) && c.s.bos?.place === 'Boston';
const BS_EVENTS: EventDef[] = [
  ev({ id: 'bs_massacre', era: ['boston'], title: 'King Street', min: 12, weight: 8, cooldown: 10, when: (c) => c.s.year === 1770 && inBoston(c), text: () => 'A cold night in March, snow on the ground. The bells are ringing as if for a fire, and a crowd is gathering in King Street, throwing snowballs and oyster shells at the sentry outside the Custom House.', choices: [
    { label: 'Go and see', run: (c) => { stat(c.p, 'happiness', -6); if (c.rng.chance(0.1) && !c.s.cheats?.on?.immortal) { stat(c.p, 'health', -20); return 'The soldiers fired. A ball took you in the arm. Five men lay in the snow, and Crispus Attucks was the first of them.'; } return 'The soldiers fired. Five men lay in the snow. You helped carry one of them to a doorway.'; } },
    { label: 'Stay indoors', run: () => 'In the morning, the whole town was talking of murder.' },
  ] }),
  ev({ id: 'bs_tea', era: ['boston'], title: 'Griffin’s Wharf', min: 14, weight: 9, cooldown: 10, when: (c) => c.s.year === 1773 && inBoston(c) && c.p.gender === 'male' && c.s.bos?.side !== 'loyalist', text: () => 'December 16th. The meeting at the Old South has broken up with a war whoop. Men with soot and red paint on their faces are heading for Griffin’s Wharf, where the tea ships are tied up.', choices: [
    { label: 'Blacken your face and go aboard', run: (c) => { c.p.flags.bsTea = 1; stand(c, 2); return 'Three hours by lantern light: hoisting the chests, splitting them with hatchets, and pouring the tea over the side. Not a thing else was touched. The tide went out and left it piled like hay.'; } },
    { label: 'Watch from the wharf', run: () => 'You watched in silence, with a thousand others. Nobody said a word.' },
  ] }),
  ev({ id: 'bs_lexington', era: ['boston'], title: 'The Alarm', min: 16, weight: 9, cooldown: 10, when: (c) => c.s.year === 1775 && bsHist(c) && c.s.bos?.place === 'a farm in Middlesex County' && c.p.gender === 'male' && c.s.bos?.side !== 'loyalist', text: () => 'Before dawn on April 19th: hoofbeats, and a rider shouting at every house. The regulars are out — marching on Concord, for the powder.', choices: [
    { label: 'Take down the musket and go', run: (c) => { c.p.flags.bsLexington = 1; stand(c, 3); if (c.rng.chance(0.08) && !c.s.cheats?.on?.immortal) { stat(c.p, 'health', -25); return 'You fired from behind a stone wall all the way to Menotomy, and took a ball in the side.'; } return 'At the North Bridge the regulars fired, and you fired back. Then all afternoon from behind the stone walls, as they marched back to Boston.'; } },
    { label: 'Hide the cattle and stay home', run: () => 'You heard the firing all day, from the direction of the Concord road.' },
  ] }),
  ev({ id: 'bs_turnout', era: ['boston'], title: 'The Turnout', min: 14, weight: 9, cooldown: 3, when: (c) => (c.s.year === 1834 || c.s.year === 1836) && bsHist(c) && c.s.bos?.place === 'Lowell' && c.s.bos?.trade?.id === 'millgirl', text: () => 'The corporations have cut wages — again. One of the girls has climbed onto the town pump and is making a speech about the daughters of freemen.', choices: [
    { label: 'Walk out with them', run: (c) => { c.p.flags.bsTurnout = 1; stand(c, 1); return 'Fifteen hundred girls marched through the streets singing. The mills stood still. In a week most of them were back at the looms — but not all of them, and not for long.'; } },
    { label: 'Stay at your looms', run: (c) => { stand(c, -1); return 'You kept your place. Some of the girls who walked out did not keep theirs.'; } },
  ] }),
];

// Revolutionary Paris
const paHist = (c: EvCtx) => c.s.par?.history === 'historical';
const inParis = (c: EvCtx) => paHist(c) && c.s.par?.place === 'Paris' && !c.s.par?.prison;
const PA_EVENTS: EventDef[] = [
  ev({ id: 'pa_bastille', era: ['paris'], title: 'The Bastille', min: 14, weight: 9, cooldown: 10, when: (c) => c.s.year === 1789 && inParis(c), text: () => 'July 14th. The crowd took thirty thousand muskets from the Invalides this morning, but no powder. The powder is in the Bastille. The tocsin is ringing, and the Faubourg Saint-Antoine is marching on the fortress.', choices: [
    { label: 'Go with them to the Bastille', run: (c) => { c.p.flags.paBastille = 1; stand(c, 3); if (c.rng.chance(0.1) && !c.s.cheats?.on?.immortal) { stat(c.p, 'health', -25); return 'You were in the inner courtyard when the garrison fired. A ball took you in the leg. But by five o’clock the drawbridge was down and the Bastille was the people’s.'; } return 'Four hours under the walls, the drawbridge cut down, the French Guards’ cannon — and then the white flag. You were one of the first in. There were seven prisoners.'; } },
    { label: 'Stay at home and bar the door', run: () => 'You heard the firing all afternoon, and the cheering after.' },
  ] }),
  ev({ id: 'pa_versailles', era: ['paris'], title: 'To Versailles!', min: 14, weight: 9, cooldown: 10, when: (c) => c.s.year === 1789 && inParis(c) && c.p.gender === 'female', text: () => 'October 5th, raining. The market women have rung the tocsin at the Hôtel de Ville: there is no bread, and the King is at Versailles feasting the soldiers. Seven thousand women are setting off to walk the twelve miles, dragging cannon.', choices: [
    { label: 'March to Versailles', run: (c) => { c.p.flags.paVersailles = 1; stand(c, 2); return 'Twelve miles in the rain, a night in the Assembly’s benches, and the palace in the morning. The King came out on the balcony, and agreed to come to Paris. You walked back beside his carriage singing: “We are bringing back the baker, the baker’s wife and the baker’s boy!”'; } },
    { label: 'Stay and mind the children', run: () => 'They came back the next day with the King, and loaves of bread on their pikes.' },
  ] }),
  ev({ id: 'pa_oath', era: ['paris'], title: 'The Oath', min: 18, weight: 9, cooldown: 30, when: (c) => c.s.year === 1791 && paHist(c) && c.s.par?.career?.track === 'church', text: () => 'Sunday, after Mass, in front of the municipal officers: you must swear to be faithful to the nation, the law and the King, and to uphold the Civil Constitution of the Clergy. The Pope has condemned it.', choices: [
    { label: 'Swear the oath', run: (c) => { c.p.flags.paJuror = 1; stand(c, 1); return 'You swore. Half your parishioners will not come to your Masses any more.'; } },
    { label: 'Refuse', run: (c) => { c.p.flags.paRefractory = 1; if (c.s.par) delete c.s.par.career; c.p.trade = 'A refractory priest'; return 'You refused. A constitutional priest has taken your parish, and the faithful come to you in secret.'; } },
  ] }),
  ev({ id: 'pa_conscript', era: ['paris'], title: 'The Draw', min: 20, max: 25, weight: 7, cooldown: 30, when: (c) => paHist(c) && c.p.gender === 'male' && (c.s.year === 1793 || (c.s.year >= 1798 && c.s.year <= 1813)) && !!c.s.par && !c.s.par.career && !c.s.par.drawn && !c.s.par.prison && c.s.par.place !== 'Koblenz, in exile', text: () => 'The conscription: the young men of the canton draw numbers from an urn at the mairie. Yours is a low one. You are for the army.', choices: [
    { label: 'Go', run: (c) => { const g = c.s.par!; g.drawn = true; g.oldTrade = g.trade; delete g.trade; g.career = { track: 'army', rank: 0, since: c.s.year, until: c.s.year + 5 }; c.p.trade = 'Soldier'; return 'A blue coat, a shako, a musket — and the road to the frontier.'; } },
    { label: (c) => `Pay a man to go in your place (${M(c, 14)})`, lock: afford(14), run: (c) => { spend(c, 14, 'A replacement for the army'); c.s.par!.drawn = true; return 'A farmhand from the Beauce will march in your place, for the price of a small house. It is legal, and the rich all do it.'; } },
    { label: 'Hide', run: (c) => { c.s.par!.drawn = true; if (c.rng.chance(0.4)) { stat(c.p, 'health', -10); stand(c, -5); const g = c.s.par!; g.oldTrade = g.trade; delete g.trade; g.career = { track: 'army', rank: 0, since: c.s.year, until: c.s.year + 6 }; c.p.trade = 'Soldier'; return 'The gendarmes found you in a hayloft, and marched you to the depot in chains.'; } return 'You hid in the quarries under Montrouge until the column left. You are a refractory now, and must keep out of sight.'; } },
  ] }),
];

// Imperial Rio de Janeiro
const rjHist = (c: EvCtx) => c.s.rio?.history === 'historical';
const inRio = (c: EvCtx) => rjHist(c) && c.s.rio?.place === 'Rio de Janeiro' && !c.s.rio?.prison;
const RJ_EVENTS: EventDef[] = [
  ev({ id: 'rj_aurea', era: ['rio'], title: 'The Thirteenth of May', min: 10, weight: 9, cooldown: 10, when: (c) => c.s.year === 1888 && inRio(c), text: () => 'Sunday, May 13th. The Senate passed the law this morning. Princess Isabel has come down from Petrópolis to sign it at the Paço, and the square outside is packed: abolitionists, bands, freedmen, and the enslaved who have walked in from everywhere.', choices: [
    { label: 'Go to the Paço', run: (c) => { c.p.flags.rjAurea = 1; stat(c.p, 'happiness', 12); return 'At three o’clock she signed. Someone came out on the balcony and shouted it, and the square went mad: flowers, hats in the air, strangers embracing, Patrocínio on his knees kissing the Princess’s hands. It went on for a week.'; } },
    { label: 'Stay at home', run: () => 'You heard the rockets and the bands all night, from every part of the city.' },
  ] }),
  ev({ id: 'rj_vacina', era: ['rio'], title: 'The Vaccine Revolt', min: 14, weight: 7, cooldown: 10, when: (c) => c.s.year === 1904 && inRio(c), text: () => 'November. The health brigades are going from house to house with the smallpox vaccine — by force, if need be. In the Saúde the people have torn up the paving stones and overturned the trams. “Down with the vaccine!”', choices: [
    { label: 'Go to the barricades in the Saúde', run: (c) => { stand(c, 1); if (c.rng.chance(0.2)) { stat(c.p, 'health', -15); return 'A week of fighting, and then the army. You were beaten, and lucky not to be shipped to Acre with the others they rounded up.'; } return 'A week behind the barricades of Porto Arthur, as they called it. The government gave up the mandatory vaccine — and the smallpox came back four years later.'; } },
    { label: 'Get vaccinated', run: (c) => { stat(c.p, 'health', 3); return 'A scratch on the arm, a sore week, and no smallpox — ever.'; } },
  ] }),
  ev({ id: 'rj_chibata', era: ['rio'], title: 'The Revolt of the Lash', min: 16, weight: 9, cooldown: 10, when: (c) => c.s.year === 1910 && rjHist(c) && c.s.rio?.career?.track === 'navy' && c.p.gender === 'male', text: () => 'November 22nd. A sailor of the Minas Geraes was given two hundred and fifty lashes this morning, in front of the whole crew. Tonight, João Cândido and the others are taking the ship — and the São Paulo, and the Bahia.', choices: [
    { label: 'Take the ship with João Cândido', run: (c) => { c.p.flags.rjChibata = 1; stand(c, 2); if (c.rng.chance(0.25) && !c.s.cheats?.on?.immortal) { stat(c.p, 'health', -25); return 'Four days with the guns trained on the capital, until Congress abolished the lash and voted an amnesty. Then the government broke it: you were thrown into the cells on the Ilha das Cobras, and came out half dead.'; } return 'Four days with the guns of the newest battleships in the world trained on the capital — and Congress abolished the lash. The amnesty did not last; you were discharged, and lucky.'; } },
    { label: 'Stay below', run: () => 'You kept your head down. The lash was abolished anyway.' },
  ] }),
  ev({ id: 'rj_telefone', era: ['rio'], title: 'At Tia Ciata’s', min: 14, weight: 7, cooldown: 10, when: (c) => (c.s.year === 1916 || c.s.year === 1917) && inRio(c), text: () => 'In Praça Onze, Little Africa, the house of Tia Ciata: candomblé in the back room, choro in the parlour, and samba in the yard — Donga, Pixinguinha, João da Baiana — all night, with the police paid to look the other way.', choices: [
    { label: 'Go into the yard and join the samba', run: (c) => { c.p.flags.rjSamba = 1; stat(c.p, 'happiness', 8); return 'A circle of hands clapping, a pandeiro, a plate scraped with a knife, and verses made up on the spot. Some of them are on a record now, under Donga’s name.'; } },
    { label: 'Stay home', run: () => 'You heard about it — everyone did.' },
  ] }),
];

// The Mongol Empire
const mnHist = (c: EvCtx) => c.s.mon?.history === 'historical';
const MN_EVENTS: EventDef[] = [
  ev({ id: 'mn_kurultai', era: ['mongol'], title: 'The Great Kurultai', min: 10, weight: 9, cooldown: 10, when: (c) => c.s.year === 1206 && mnHist(c) && c.s.mon?.place === 'the steppe by the Onon', text: () => 'Spring, by the source of the Onon: the white standard of nine yak tails, the chiefs of every tribe on the steppe, and the shaman Teb Tenggeri declaring that Eternal Heaven has given Temüjin the world.', choices: [
    { label: 'Push to the front to see him raised', run: (c) => { c.p.flags.mnKurultai = 1; stand(c, 2); return 'They lifted him up on a white felt, and shouted his new name: Chinggis Khan. Then nine days of feasting, wrestling and kumis.'; } },
    { label: 'Mind the herds', run: () => 'Someone has to. You heard the shouting across the valley.' },
  ] }),
  ev({ id: 'mn_rubruck', era: ['mongol'], title: 'The Debate', min: 14, weight: 9, cooldown: 10, when: (c) => c.s.year === 1254 && mnHist(c) && c.s.mon?.place === 'Karakorum', text: () => 'By order of Möngke Khan, a debate in the palace: a Frankish friar, Nestorian priests, Muslim scholars and Buddhist monks, to argue which religion is true — with three judges, and the beautiful silver tree pouring drinks between rounds.', choices: [
    { label: 'Squeeze in to watch', run: (c) => { c.p.flags.mnRubruck = 1; stat(c.p, 'smarts', 2); return 'The friar argued well about one God. Then everyone got drunk, the Nestorians sang, and nobody converted anyone. Möngke said: “As God has given the hand several fingers, so He has given men several ways.”'; } },
    { label: 'Stay away', run: () => 'You heard they all got drunk.' },
  ] }),
  ev({ id: 'mn_polo', era: ['mongol'], title: 'The Venetian', min: 14, weight: 5, cooldown: 30, when: (c) => c.s.year >= 1275 && c.s.year <= 1292 && mnHist(c) && c.s.mon?.place === 'Khanbaliq', text: () => 'A young Latin from Venice, in the Khan’s service, is asking everyone questions and writing the answers down — about paper money, black stones that burn, and the size of everything.', choices: [
    { label: 'Tell him everything you know', run: (c) => { stat(c.p, 'happiness', 3); return 'He listened for hours. He will probably exaggerate all of it.'; } },
    { label: 'Tell him tall stories', run: (c) => { stat(c.p, 'happiness', 4); return 'He wrote down every word about the unicorns.'; } },
  ] }),
];

// Golden Age Amsterdam
const amHist = (c: EvCtx) => c.s.ams?.history === 'historical';
const AM_EVENTS: EventDef[] = [
  ev({ id: 'am_nightwatch', era: ['amsterdam'], title: 'The Company Portrait', min: 18, weight: 12, cooldown: 10, when: (c) => c.s.year === 1642 && amHist(c) && !!c.s.ams?.schutter, text: () => 'Captain Banninck Cocq’s company of the civic guard is having its portrait painted for the new hall of the Kloveniersdoelen, by Rembrandt van Rijn. A hundred guilders each, more or less, depending on how visible you want to be.', choices: [
    { label: 'Pay your hundred guilders', lock: (c) => (c.p.cash >= 2000 ? undefined : 'You need 100 guilders.'), run: (c) => { pay(c.s, c.p, -2000, 'Living', 'A place in the company portrait'); c.p.flags.amNightWatch = 1; stand(c, 3); return 'You stood for him twice. In the finished picture you are behind a pike and a drummer, half in shadow, and your wife cannot find you.'; } },
    { label: 'Keep your money', run: () => 'You saw it when it was hung. Your friends are complaining they can hardly be seen.' },
  ] }),
  ev({ id: 'am_cherem', era: ['amsterdam'], title: 'The Cherem', min: 14, weight: 9, cooldown: 10, when: (c) => c.s.year === 1656 && amHist(c) && c.s.ams?.faith === 'jewish', text: () => 'In the synagogue on the Houtgracht, the parnassim are reading out the cherem against the merchant Baruch d’Espinoza: cursed by day and cursed by night, and no one may speak with him, or read anything he writes.', choices: [
    { label: 'Obey the parnassim', run: (c) => { stand(c, 2); return 'You crossed the street when you saw him by the Amstel.'; } },
    { label: 'Visit him anyway, secretly', run: (c) => { stat(c.p, 'smarts', 3); stand(c, -2); return 'He was grinding lenses, and talked about God and nature as if they were the same thing. You did not understand half of it, and could not stop thinking about it.'; } },
  ] }),
  ev({ id: 'am_auction', era: ['amsterdam'], title: 'The Bankrupt’s Sale', min: 18, weight: 6, cooldown: 30, when: (c) => c.s.year >= 1656 && c.s.year <= 1658 && amHist(c) && c.s.ams?.place !== 'Waterland' && c.p.cash >= 1000, text: () => 'The house in the Breestraat of the painter Rembrandt, bankrupt, is being sold up at the Keizerskroon inn: his paintings, his prints, Roman busts, armour, shells, a stuffed bird of paradise.', choices: [
    { label: 'Buy a painting (fifty guilders)', lock: (c) => (c.p.cash >= 1000 ? undefined : 'You need 50 guilders.'), run: (c) => { pay(c.s, c.p, -1000, 'Living', 'A painting from Rembrandt’s sale'); stat(c.p, 'happiness', 4); stand(c, 1); return 'A small, dark picture of an old woman reading. Your wife says it needs cleaning.'; } },
    { label: 'Buy a shell', run: (c) => { pay(c.s, c.p, -60, 'Living', 'A shell from the Indies'); return 'A conch from the Indies, for three guilders.'; } },
    { label: 'Just look', run: () => 'Everything went cheap. The creditors were not pleased.' },
  ] }),
];

// Old Babylon
const bbHist = (c: EvCtx) => c.s.bab?.history === 'historical';
const BB_EVENTS: EventDef[] = [
  ev({ id: 'bb_stele', era: ['babylon'], title: 'The Stele', min: 14, weight: 12, cooldown: 10, when: (c) => c.s.year >= -1753 && c.s.year <= -1745 && bbHist(c) && c.s.bab?.place === 'Babylon' && !!c.s.bab?.literate && !c.p.flags.bbStele, text: () => 'In the Esagila, a crowd round the new stele of black stone: the king standing before Shamash at the top, and below them, column after column, the laws. “If a man has put out the eye of an awilum, they shall put out his eye…”', choices: [
    { label: 'Read it all, column by column', run: (c) => { c.p.flags.bbStele = 1; stat(c.p, 'smarts', 2); stand(c, 1); return 'Two hundred and eighty-two laws: on theft, on boats, on oxen that gore, on doctors, on builders, on wives and adopted sons. Your case is there too — everyone’s case is there.'; } },
    { label: 'Read out a law to the people who cannot read', run: (c) => { c.p.flags.bbStele = 1; stand(c, 2); return 'A crowd round you, asking what the law says about a ferryman who sinks a boat.'; } },
  ] }),
  ev({ id: 'bb_ordeal', era: ['babylon'], title: 'The Accusation', min: 18, weight: 2, cooldown: 40, when: (c) => bbHist(c) && !c.s.bab?.slave && !c.p.flags.bbRiver, text: () => 'A neighbour has accused you of sorcery before the judges — and he cannot prove it. The law says: let the accused go to the holy river. If the river overwhelms him, his accuser takes his house. If the river shows him innocent, the accuser dies, and the accused takes his house.', choices: [
    { label: 'Go into the river', run: (c) => { if (c.rng.chance(0.7)) { c.p.flags.bbRiver = 1; stand(c, 4); gain(c, 2, 'Your accuser’s house'); return 'You went down into the river, and it gave you back. Your accuser’s house is yours.'; } stat(c.p, 'health', -25); stand(c, -6); spend(c, 2, 'Your house, to your accuser'); return 'The river took you, and the boatmen pulled you out half-drowned. The god has spoken: your accuser takes your house.'; } },
    { label: 'Pay him to withdraw it', lock: afford(0.5), run: (c) => { spend(c, 0.5, 'Silver, to make an accusation go away'); return 'He withdrew it. Everyone knows you paid.'; } },
  ] }),
  ev({ id: 'bb_akitu', era: ['babylon'], title: 'The Akitu', min: 6, weight: 3, cooldown: 8, when: (c) => bbHist(c) && c.s.bab?.place === 'Babylon', text: () => 'The New Year in spring: on the fifth day the high priest strikes the king on the cheek — if tears come, Marduk is pleased — and on the eighth the gods are carried in procession down the great street.', choices: [
    { label: 'Follow the procession to the house of the New Year', run: (c) => { stat(c.p, 'happiness', 4); return 'Marduk on his boat-shaped cart, and the whole city behind him.'; } },
    { label: 'Watch from the roof', run: (c) => { stat(c.p, 'happiness', 2); return 'The king wept, they say. A good year, then.'; } },
  ] }),
];

// The Classic Maya
const myHist = (c: EvCtx) => c.s.maya?.history === 'historical';
const MY_EVENTS: EventDef[] = [
  ev({ id: 'my_katun', era: ['maya'], title: 'The End of a Katun', min: 6, weight: 12, cooldown: 15, when: (c) => myHist(c) && !!katunEnd(c.s.year) && c.s.maya?.place === 'Tikal', text: () => 'The katun is ending. In the twin pyramids built for it, the king climbs one stair to the east and comes down the other, scattering incense and his own blood, and a new stela stands in the enclosure with his portrait and the date.', choices: [
    { label: 'Push to the front of the crowd', run: (c) => { c.p.flags.myKatun = 1; stat(c.p, 'happiness', 4); return 'You saw the king in his headdress of quetzal feathers, the smoke rising, and the date carved deep: twenty years complete.'; } },
    { label: 'Offer your own blood with the nobles', lock: (c) => (c.s.maya?.cls === 'ajaw' ? undefined : 'Only the nobles stand with the king.'), run: (c) => { c.p.flags.myKatun = 1; stand(c, 3); stat(c.p, 'health', -2); return 'The stingray spine, the paper, the fire. The ancestors were close that night.'; } },
  ] }),
  ev({ id: 'my_feast', era: ['maya'], title: 'The Lord’s Feast', min: 16, weight: 4, cooldown: 6, when: (c) => myHist(c) && c.s.maya?.place !== 'a hamlet among the milpas', text: () => 'A lord is giving a feast: tamales, roast deer, and foaming cacao poured from a height into painted cups — and the cups themselves as gifts for the guests.', choices: [
    { label: 'Bring a fine gift', lock: afford(0.2), run: (c) => { spend(c, 0.2, 'A gift for a lord’s feast'); stand(c, 3); return 'He noticed. You went home with a painted cup.'; } },
    { label: 'Go and eat', run: (c) => { stat(c.p, 'happiness', 3); return 'The best cacao you have ever drunk.'; } },
  ] }),
  ev({ id: 'my_venus', era: ['maya'], title: 'The Evening Star', min: 12, weight: 3, cooldown: 10, when: (c) => myHist(c), text: () => 'The daykeepers say the evening star has risen again, after eight days below the earth. It is a dangerous star: the old books say it spears whoever it looks on first.', choices: [
    { label: 'Stay indoors at dusk', run: (c) => { ext(c.p, 'stress', -2); return 'Nothing speared you.'; } },
    { label: 'Watch it rise', run: (c) => { stat(c.p, 'smarts', 1); return 'Bright as a lamp over the forest.'; } },
  ] }),
];

// Bombay
const boHist = (c: EvCtx) => c.s.bom?.history === 'historical';
const boTown = (c: EvCtx) => c.s.bom?.place !== 'a village in the Konkan';
const BO_EVENTS: EventDef[] = [
  ev({ id: 'bo_phalke', era: ['bombay'], title: 'The Moving Picture', min: 6, weight: 12, cooldown: 10, when: (c) => c.s.year === 1913 && boHist(c) && boTown(c), text: () => 'At the Coronation Cinema in Girgaum, a moving picture made in Bombay by an Indian — Raja Harishchandra, the king who would not tell a lie. Tickets at three annas.', choices: [
    { label: 'Go and see it', run: (c) => { c.p.flags.boPhalke = 1; stat(c.p, 'happiness', 5); return 'Gods and kings moving on a sheet, in silence, and a man in the front row shouting the story to the people at the back.'; } },
    { label: 'Save your annas', run: () => 'Everyone else went.' },
  ] }),
  ev({ id: 'bo_mahad', era: ['bombay'], title: 'The Chavdar Tank', min: 14, weight: 12, cooldown: 10, when: (c) => c.s.year === 1927 && boHist(c), text: () => 'Dr Ambedkar is calling Dalits — and anyone else who will come — to Mahad, to drink from the public tank that the law opened to them and caste Hindus still keep them from.', choices: [
    { label: 'Go to Mahad', run: (c) => { c.p.flags.boMahad = 1; stand(c, 3); return 'You walked with thousands to the tank, and drank. The next day the caste Hindus of the town attacked, and purified the tank with cow dung. It does not matter: you drank.'; } },
    { label: 'Stay in Bombay', run: () => 'You read about it in Bahishkrit Bharat.' },
  ] }),
  ev({ id: 'bo_ganpati', era: ['bombay'], title: 'Ganeshotsav', min: 6, weight: 3, cooldown: 6, when: (c) => boHist(c) && boTown(c) && c.s.year >= 1896, text: () => 'Ten days of Ganpati in every lane — Tilak’s public festival — with plays, speeches, and on the last day the whole city walking the idols down to the sea.', choices: [
    { label: 'Dance in the procession to Chowpatty', run: (c) => { stat(c.p, 'happiness', 4); return 'Drums, gulal, and the idol going into the waves at dusk.'; } },
    { label: 'Watch from the balcony', run: (c) => { stat(c.p, 'happiness', 2); return 'A river of people for six hours.'; } },
  ] }),
];

// Heian-kyō
const hnHist = (c: EvCtx) => c.s.heian?.history === 'historical';
const hnCap = (c: EvCtx) => c.s.heian?.place === 'the Left Capital' || c.s.heian?.place === 'the Right Capital';
const HN_EVENTS: EventDef[] = [
  ev({ id: 'hn_koro', era: ['heian'], title: 'The Snow on Kōro Peak', min: 14, weight: 12, cooldown: 10, when: (c) => c.s.year >= 993 && c.s.year <= 1000 && hnHist(c) && hnCap(c) && c.p.gender === 'female' && c.s.heian?.trade?.id === 'nyobo', text: () => 'Snow has fallen, and the shutters are closed. The Empress Teishi turns to her ladies and asks: “How is the snow on Kōro Peak?”', choices: [
    { label: 'Raise the blind — as in Po Chü-i’s poem', run: (c) => { c.p.flags.hnKoro = 1; stand(c, 4); return 'You rolled up the blind. The Empress smiled; the other ladies said they knew the poem too, but had not thought of it. Someone will write this down.'; } },
    { label: 'Say the snow is very deep', run: () => 'The Empress said nothing. Another lady raised the blind.' },
  ] }),
  ev({ id: 'hn_genji', era: ['heian'], title: 'The Tale', min: 12, weight: 12, cooldown: 10, when: (c) => c.s.year >= 1008 && c.s.year <= 1025 && hnHist(c) && !!c.s.heian?.letters && !c.p.flags.hnGenji, text: () => 'A copy of the tale everyone is talking about has come your way — the shining prince, the lady of the evening faces, the young Murasaki — chapter by chapter, borrowed and copied.', choices: [
    { label: 'Read it all night, by lamplight', run: (c) => { c.p.flags.hnGenji = 1; stat(c.p, 'happiness', 5); stat(c.p, 'smarts', 2); return 'You read until the lamp went out, and wanted to be the lady of Akashi, or the prince, or both.'; } },
    { label: 'Copy it out to keep', lock: afford(0.3), run: (c) => { c.p.flags.hnGenji = 1; spend(c, 0.3, 'Paper and ink for a copy'); stat(c.p, 'happiness', 3); return 'Weeks of copying. It is yours now, and everyone wants to borrow it.'; } },
  ] }),
  ev({ id: 'hn_spirit', era: ['heian'], title: 'The Possessing Spirit', min: 10, weight: 3, cooldown: 12, when: (c) => hnHist(c), text: () => 'Someone in the household has fallen ill, and the exorcist says a spirit has possessed them — perhaps the living spirit of someone jealous.', choices: [
    { label: 'Call the monks to drive it into a medium', lock: afford(0.2), run: (c) => { spend(c, 0.2, 'Monks and a medium'); return 'Two days of chanting. The medium screamed, and named a name. The patient is better.'; } },
    { label: 'Call a physician', run: () => 'He prescribed ginseng and rest. The monks were offended.' },
  ] }),
];

// Rome, Empire and Republic
const ROME_EVENTS: EventDef[] = [
  ev({ id: 'ro_salutatio', era: ['roman'], title: 'The Morning Call', min: 18, weight: 0.9, cooldown: 4, text: () => 'Before dawn, the clients are gathering at a great man’s door for the morning greeting. He gives a little money to those who come, and remembers those who do not.', choices: [
    { label: 'Put on your toga and wait in line', run: (c) => { const a = gain(c, 0.05, 'The sportula'); stand(c, 1); return `Two hours in the cold, a nod from the great man, and ${money(c.s, a)} in a little basket.`; } },
    { label: 'Stay in bed', run: (c) => { stand(c, -1); return 'Warm, and noticed.'; } },
  ] }),
  ev({ id: 'ro_grainship', era: ['roman'], title: 'A Grain Ship', min: 20, weight: 0.7, cooldown: 10, text: () => 'At the baths, a rich freedman offers you a share in a grain ship to Alexandria.', choices: [
    { label: (c) => `Put in ${M(c, 1)}`, lock: afford(1), run: (c) => { spend(c, 1, 'A share in a grain ship'); const r = c.rng.float(0, 1); if (r < 0.45) { const a = gain(c, 2.2, 'Profit from the grain ship'); return `The ship came back to Ostia low in the water. Your share: ${money(c.s, a)}.`; } if (r < 0.7) { gain(c, 1, 'Your stake back'); return 'A slow voyage. You got your money back.'; } return 'The ship went down off Sicily. So did your money.'; } },
    { label: 'Decline', run: () => 'You kept your money in the strongbox.' },
  ] }),
  ev({ id: 'ro_omen', era: ['roman'], title: 'Lightning', min: 16, weight: 0.8, cooldown: 6, text: () => 'Lightning struck the roof of the house next to yours. Everyone knows it is a sign — but of what?', choices: [
    { label: (c) => `Pay a haruspex to read it (${M(c, 0.05)})`, lock: afford(0.05), run: (c) => { spend(c, 0.05, 'A haruspex'); if (c.rng.chance(0.6)) { ext(c.p, 'stress', -4); return 'The liver of the lamb was clean. The gods are content.'; } ext(c.p, 'stress', 5); return 'The liver was spotted. An expiation is needed, and another lamb.'; } },
    { label: 'Make an offering at the household shrine', run: (c) => { ext(c.p, 'stress', -2); return 'Salt, cake and wine for the Lares.'; } },
  ] }),
];
// the Viking Age
const NORSE_EVENTS: EventDef[] = [
  ev({ id: 'vk_whale', era: ['viking'], title: 'A Whale on the Shore', min: 18, weight: 0.8, cooldown: 10, text: () => 'A whale has come ashore on the beach between your land and your neighbour’s. A whale is worth a fortune in meat, oil and bone — and men have killed each other over less.', choices: [
    { label: 'Share it with him', run: (c) => { gain(c, 0.3, 'Half a whale'); stand(c, 2); return 'You cut it up together, and drank to it after.'; } },
    { label: 'Claim it all', run: (c) => { if (c.rng.chance(0.5)) { gain(c, 0.6, 'A whole whale'); stand(c, -2); return 'He backed down. He will not forget it.'; } stat(c.p, 'health', -10); stand(c, -3); return 'It came to blows on the beach.'; } },
    { label: 'Take it to the Thing', run: (c) => { gain(c, 0.25, 'Part of a whale'); return 'The lawspeaker recited the law on stranded whales, and you each got your share — after it had begun to stink.'; } },
  ] }),
  ev({ id: 'vk_seeress', era: ['viking'], title: 'The Seeress', min: 14, weight: 0.8, once: true, when: (c) => c.s.norse?.faith !== 'christian', text: () => 'A seeress has come to the district in winter, with her staff and her cloak of black lambskin. The farmers are giving a feast so she can sit on a high seat and tell them what is coming.', choices: [
    { label: 'Ask her about your fate', run: (c) => { if (c.rng.chance(0.6)) { stat(c.p, 'happiness', 5); return 'She said you will be remembered. You decided to believe her.'; } ext(c.p, 'stress', 6); return 'She would not say. She looked at you a long time, and asked for more meat.'; } },
    { label: 'Stay away', run: () => 'You stayed away. Some things are better not known.' },
  ] }),
  ev({ id: 'vk_nid', era: ['viking'], title: 'A Mocking Verse', min: 18, weight: 0.8, cooldown: 10, text: () => 'A poet has made a verse about you — a cruel one — and it is being repeated at every farm in the district.', choices: [
    { label: 'Answer him with a better verse', run: (c) => { if (c.rng.chance(0.3 + c.p.stats.smarts / 200)) { stand(c, 4); return 'Your verse was better. Now they are laughing at him.'; } stand(c, -2); return 'Your verse was worse. Now there are two.'; } },
    { label: 'Take him to the Thing', run: (c) => { gain(c, 0.2, 'Compensation for the verse'); stand(c, 1); return 'The law is clear: a man who makes mocking verses must pay. He paid.'; } },
    { label: 'Ignore it', run: (c) => { stand(c, -3); return 'It went round the district all winter.'; } },
  ] }),
];

export const HIST_EVENTS: EventDef[] = [...SHARED, ...PLACES, ...AZ_EVENTS, ...INCA_EVENTS, ...VIC_EVENTS, ...WEST_EVENTS, ...CHI_EVENTS, ...MJ_EVENTS, ...OT_EVENTS, ...QG_EVENTS, ...RU_EVENTS, ...MG_EVENTS, ...FL_EVENTS, ...JS_EVENTS, ...PR_EVENTS, ...TD_EVENTS, ...EG_EVENTS, ...BS_EVENTS, ...PA_EVENTS, ...RJ_EVENTS, ...MN_EVENTS, ...AM_EVENTS, ...BB_EVENTS, ...MY_EVENTS, ...BO_EVENTS, ...HN_EVENTS, ...ROME_EVENTS, ...NORSE_EVENTS];
export const HIST_ERAS: Era[] = HIST;
