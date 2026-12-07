// Emoji equivalents of the glyph set, used by the phone-style interface
// (the system's own colour emoji font draws them).
import { I, STAT_ICON } from './icons.js';

export const EMOJI: Record<string, string> = {
  life: '📖', user: '👤', school: '🏫', work: '💼', heart: '❤️', spark: '✨', health: '🩺', wallet: '👛', home: '🏠', store: '🏪', tree: '🌳', globe: '🌍',
  target: '🎯', trophy: '🏆', gear: '⚙️', more: '➕', grid: '📂', smile: '😊', frown: '☹️', pulse: '💓', bulb: '💡', mirror: '🪞', dumbbell: '🏋️', storm: '⛅',
  flame: '🔥', shield: '🛡️', halo: '😇', megaphone: '📣', phone: '📱', search: '🔍', plus: '➕', minus: '➖', close: '✖️', check: '✅', back: '◀️', next: '▶️', forward: '⏩',
  play: '▶️', up: '🔼', down: '🔽', clock: '🕒', hourglass: '⏳', calendar: '📅', lock: '🔒', star: '⭐', info: 'ℹ️', warning: '⚠️', save: '💾', download: '📥',
  upload: '📤', copy: '📋', trash: '🗑️', sound: '🔊', menu: '📱', undo: '↩️', eye: '👁️', coin: '🪙', piggy: '🐷', chart: '📊', trendUp: '📈', trendDown: '📉',
  link: '🔗', building: '🏙️', car: '🚗', plane: '✈️', suitcase: '🧳', paw: '🐾', baby: '👶', cake: '🎂', rings: '💍', cap: '🎓', pill: '💊', badge: '🪪',
  medal: '🏅', gem: '💎', gift: '🎁', chat: '💬', people: '👥', tomb: '🪦', gavel: '⚖️', police: '🚓', music: '🎵', ball: '⚽', ballot: '🗳️', video: '🎬',
  mask: '🎭', dice: '🎲', bolt: '⚡', key: '🔑', skull: '💀', coffee: '☕', flag: '🚩', crown: '👑', fire: '🔥', leaf: '🌿', hammer: '🔨', flask: '🧪',
  laptop: '💻', truck: '🚚', palette: '🎨', tractor: '🚜', chef: '🧑‍🍳', hands: '🙌', bag: '🎒', book: '📚', umbrella: '☂️', sun: '☀️', moon: '🌙', fang: '🧛',
  happiness: '😊', confidence: '😎',
};
export const STAT_EMOJI: Record<string, string> = { happiness: '😊', health: '❤️', smarts: '🧠', looks: '💅', fitness: '🏋️', stress: '😰', fame: '⭐', karma: '😇', discipline: '🎯', confidence: '😎', food: '🍞', drink: '💧', energy: '⚡', warmth: '🔥', clean: '🧼' };

const BY_SVG = new Map<string, string>();
for (const [k, v] of Object.entries(I)) if (EMOJI[k]) BY_SVG.set(v, EMOJI[k]!);
for (const [k, v] of Object.entries(STAT_ICON)) if (STAT_EMOJI[k] && !BY_SVG.has(v)) BY_SVG.set(v, STAT_EMOJI[k]!);

/** The emoji for one of the glyph SVG strings, if there is one. */
export function emojiOf(svgMarkup: string): string | undefined { return BY_SVG.get(svgMarkup); }
export function phoneUI(): boolean { return document.documentElement.classList.contains('ui-phone'); }

const ITEM_WORDS: [RegExp, string][] = [
  [/knife|dagger/i, '🔪'], [/sword/i, '🗡️'], [/belt|pouch|purse/i, '👝'], [/wallet/i, '👛'], [/boot|shoe|clog|trainer|sneaker/i, '👞'], [/hood|hat|cap|coif/i, '🧢'],
  [/hose|trouser|jean|legging/i, '👖'], [/tunic|shirt|t-shirt|kirtle|smock/i, '👕'], [/dress|gown/i, '👗'], [/coat|cloak|jacket|mantle/i, '🧥'], [/glove|mitten/i, '🧤'],
  [/phone/i, '📱'], [/laptop|computer|pc\b/i, '💻'], [/tablet/i, '📲'], [/watch/i, '⌚'], [/headphone|earbud/i, '🎧'], [/camera/i, '📷'], [/tv|television/i, '📺'], [/console|game/i, '🎮'],
  [/novel|book|bible|psalter/i, '📖'], [/bread|loaf/i, '🍞'], [/ale|beer/i, '🍺'], [/wine/i, '🍷'], [/cheese/i, '🧀'], [/egg/i, '🥚'], [/milk/i, '🥛'], [/apple/i, '🍎'], [/meat|bacon|pork|beef/i, '🥩'],
  [/wheat|barley|oats|rye|grain/i, '🌾'], [/pea|bean/i, '🫘'], [/hay|straw/i, '🌾'], [/firewood|wood|log/i, '🪵'], [/candle/i, '🕯️'], [/ring/i, '💍'], [/necklace|pendant/i, '📿'],
  [/guitar/i, '🎸'], [/piano|keyboard/i, '🎹'], [/ball/i, '⚽'], [/bike|bicycle/i, '🚲'], [/teddy|doll/i, '🧸'], [/painting|canvas/i, '🖼️'], [/pill|medicine|tablet/i, '💊'], [/key/i, '🔑'],
];
const ITEM_CAT: Record<string, string> = {
  food: '🍞', drink: '🥤', ingredient: '🧂', produce: '🥕', seed: '🌱', clothing: '👕', shoes: '👞', accessory: '👜', tool: '🔧', electronics: '🔌', book: '📚', furniture: '🛋️',
  collectible: '🏺', jewellery: '💍', material: '🪵', medicine: '💊', toy: '🧸', sport: '⚽', hobby: '🎨', coin: '🪙', document: '📄', container: '📦', fuel: '⛽', art: '🖼️',
  household: '🧽', animal: '🐄', fodder: '🌾', keepsake: '💌',
};
/** An emoji for an item, from its name first and its category second. */
export function itemEmoji(name: string, cat: string): string {
  for (const [re, e] of ITEM_WORDS) if (re.test(name)) return e;
  return ITEM_CAT[cat] ?? '🎒';
}
const SHOP_EMOJI: Record<string, string> = {
  supermarket: '🛒', convenience: '🏪', cafe: '☕', fastfood: '🍔', restaurant: '🍽️', pharmacy: '💊', hardware: '🔨', bookshop: '📚', electronics: '💻', phones: '📱',
  games: '🎮', clothing: '👕', boutique: '👗', shoes: '👟', jeweller: '💍', furniture: '🛋️', sports: '⚽', music: '🎸', art: '🎨', toys: '🧸', antiques: '🏺', pets: '🐶', garden: '🪴',
};
export function shopEmoji(type: string): string { return SHOP_EMOJI[type] ?? '🏪'; }
