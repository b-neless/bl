// Real shops: each is a business with an owner, a till, limited stock that
// sells out, and suppliers it pays to restock. Buying moves money to the shop
// and the actual item to the buyer — atomically, or not at all.
import type { GameState, Person } from './types.js';
import type { Shop, Item } from './itypes.js';
import { R, newId, pay, money, fullName, log, ageOf, person } from './core.js';
import { spawn, move, def, unitPrice, resaleValue, itemsAt, load, carryCap } from './items.js';
import { homePlace, makePlace } from './places.js';
import { MODERN_ITEMS, itemDef } from '../content/items.js';
import { itemAllowed } from './tech.js';
import { makeNPC } from './people.js';
import { cheatOn } from './cheatflags.js';

export interface ShopType { id: string; name: string; names: string[]; items: string[]; size: number; markup: number; buys: boolean; minAge?: number }

const byCat = (...cats: string[]) => MODERN_ITEMS.filter((d) => cats.includes(d.cat)).map((d) => d.id);
const ids = (t: string) => t.split(' ');

export const SHOP_TYPES: ShopType[] = [
  { id: 'supermarket', name: 'Supermarket', names: ['FreshWay', 'Greenbasket', 'Market Square Foods'], items: [...byCat('food', 'drink', 'ingredient', 'produce').filter((x) => !['restaurant_meal', 'burger_meal', 'coffee', 'sandwich', 'champagne', 'whisky'].includes(x)), 'soap', 'toothpaste', 'detergent', 'dog_food', 'cat_food'], size: 34, markup: 1, buys: false },
  { id: 'convenience', name: 'Convenience Store', names: ['Quik Stop', 'Corner Shop', 'Night Owl'], items: ids('water soda crisps chocolate sandwich bread milk beer_pack wine coffee painkillers ready_meal juice'), size: 13, markup: 1.15, buys: false },
  { id: 'cafe', name: 'Café', names: ['The Daily Grind', 'Bean There', 'Copper Kettle'], items: ids('coffee sandwich'), size: 2, markup: 1, buys: false },
  { id: 'fastfood', name: 'Burger Bar', names: ['Big Bite', 'Flame & Bun'], items: ids('burger_meal soda'), size: 2, markup: 1, buys: false },
  { id: 'restaurant', name: 'Restaurant', names: ['Olive & Thyme', 'The Gilded Fork', 'Lantern House'], items: ids('restaurant_meal wine champagne'), size: 3, markup: 1, buys: false, minAge: 0 },
  { id: 'pharmacy', name: 'Pharmacy', names: ['WellCare Pharmacy', 'Green Cross Chemist'], items: [...byCat('medicine'), 'soap', 'toothpaste', 'sunscreen'], size: 9, markup: 1.05, buys: false },
  { id: 'hardware', name: 'Hardware Store', names: ['Nuts & Bolts', 'Hammer Hardware'], items: ids('toolbox drill paint_tin lumber garden_tools seeds_veg umbrella first_aid'), size: 9, markup: 1, buys: false },
  { id: 'bookshop', name: 'Bookshop', names: ['Chapter & Verse', 'The Reading Room'], items: [...byCat('book'), 'comic'], size: 10, markup: 1, buys: true },
  { id: 'electronics', name: 'Electronics Store', names: ['Volt', 'CircuitCity Direct', 'BrightByte'], items: ids('laptop_basic laptop_pro tablet desktop_pc tv_55 tv_85 headphones speaker camera drone microphone ring_light printer e_reader vr_headset microwave kettle vacuum air_fryer coffee_machine'), size: 20, markup: 1, buys: true },
  { id: 'phones', name: 'Phone Shop', names: ['Signal Mobile', 'Pocket Phones'], items: ids('phone_basic phone_mid phone_flagship smartwatch headphones'), size: 6, markup: 1, buys: true },
  { id: 'games', name: 'Games Store', names: ['Level Up', 'Pixel Palace'], items: ids('console video_game vr_headset board_game'), size: 6, markup: 1, buys: true },
  { id: 'clothing', name: 'Clothing Store', names: ['Threadline', 'Urban Loom', 'Common Cloth'], items: [...byCat('clothing').filter((x) => !['evening_gown', 'tuxedo', 'designer_coat'].includes(x)), 'belt', 'wallet', 'umbrella'], size: 18, markup: 1, buys: false },
  { id: 'boutique', name: 'Designer Boutique', names: ['Maison Verre', 'Atelier Noir'], items: ids('evening_gown tuxedo designer_coat designer_bag designer_trainers sunglasses tie handbag'), size: 8, markup: 1.1, buys: false },
  { id: 'shoes', name: 'Shoe Shop', names: ['Sole Mates', 'Stride'], items: byCat('shoes'), size: 7, markup: 1, buys: false },
  { id: 'jeweller', name: 'Jeweller', names: ['Goldcrest Jewellers', 'Facet & Co.'], items: [...byCat('jewellery'), 'watch_vintage'], size: 11, markup: 1.05, buys: true },
  { id: 'furniture', name: 'Furniture Store', names: ['Homestead Furniture', 'Oak & Iron'], items: [...byCat('furniture').filter((x) => x !== 'mattress_old' && x !== 'lamp_old'), 'bedding', 'towels', 'cookware', 'knife_set'], size: 18, markup: 1, buys: false },
  { id: 'sports', name: 'Sports Shop', names: ['Peak Sports', 'Fit Republic'], items: [...byCat('sport').filter((x) => x !== 'bike_old'), 'gym_kit', 'running_shoes'], size: 14, markup: 1, buys: false },
  { id: 'music', name: 'Music Shop', names: ['Chord & Key', 'Soundhouse'], items: ids('guitar electric_guitar keyboard_instr violin drum_kit piano vinyl'), size: 7, markup: 1, buys: true },
  { id: 'art', name: 'Art Supplies', names: ['Brush & Easel'], items: ids('paint_set canvas sketchbook knitting_kit sewing_machine'), size: 5, markup: 1, buys: false },
  { id: 'toys', name: 'Toy Shop', names: ['Wonderbox Toys', 'Playtime'], items: ids('teddy lego_set jigsaw kite board_game chess_set trading_card'), size: 7, markup: 1, buys: false },
  { id: 'antiques', name: 'Antiques & Curios', names: ['Old Curiosity Shop', 'Patina Antiques'], items: ids('antique_clock antique_vase oil_painting old_coins stamp_album pocket_watch typewriter film_camera globe manuscript fossil rare_vinyl action_figure roman_coin'), size: 8, markup: 1.2, buys: true },
  { id: 'pets', name: 'Pet Shop', names: ['Paws & Claws'], items: ids('dog_food cat_food'), size: 2, markup: 1.05, buys: false },
  { id: 'garden', name: 'Garden Centre', names: ['Greenfingers'], items: ids('garden_tools seeds_veg houseplant'), size: 3, markup: 1, buys: false },
];
export const SHOP_TYPE: Record<string, ShopType> = Object.fromEntries(SHOP_TYPES.map((t) => [t.id, t]));

/** Shops in the player's town (created once, then persistent). */
export function townShops(s: GameState, p: Person): Shop[] {
  if (s.era !== 'modern') return [];
  const key = `${p.country}|${p.city}`;
  let list = s.world.cityShops[key];
  if (!list) {
    list = [];
    const rng = R(s);
    for (const t of SHOP_TYPES) {
      const owner = makeNPC(s, { minAge: 28, maxAge: 66, country: p.country, city: p.city });
      owner.flags.keep = 1;
      owner.trade = `Owner of a ${t.name.toLowerCase()}`;
      const name = rng.pick(t.names);
      const place = makePlace(s, { kind: 'shop', name, era: 'modern', ownerId: owner.id, country: p.country, city: p.city, key: 'shop:' + t.id }, [{ name: 'Shop floor', kind: 'shopfloor', containers: [] }], false);
      const shop: Shop = { id: newId(s, 'sh'), place: place.id, name, type: t.id, ownerId: owner.id, cash: unitPriceUsd(s, p, 3000 + t.size * 400), markup: t.markup * rng.float(0.95, 1.08), rep: rng.int(40, 80), opened: s.year - rng.int(1, 30), restocked: s.year, sales: 0, era: 'modern', country: p.country, city: p.city };
      s.world.shops[shop.id] = shop;
      list.push(shop.id);
      restock(s, shop, true);
    }
    s.world.cityShops[key] = list;
  }
  return list.map((id) => s.world.shops[id]!).filter((x) => x && !x.closed);
}
function unitPriceUsd(s: GameState, p: Person, usd: number): number { return unitPrice(s, { ...itemDef('water'), price: usd }, p.country); }

export function shopStock(s: GameState, shop: Shop): Item[] { return itemsAt(s, 's:' + shop.id); }

/** Price the shop asks for one unit. */
export function askPrice(s: GameState, shop: Shop, it: Item): number {
  const d = def(it);
  const base = unitPrice(s, d, shop.country) * shop.markup;
  const condF = it.cond >= 95 ? 1 : 0.4 + it.cond / 160;
  return Math.max(1, Math.round(base * condF * (0.85 + it.q / 330)));
}

/** Restock from suppliers, paying wholesale (60% of list) from the shop's own cash. */
export function restock(s: GameState, shop: Shop, initial = false): number {
  const t = SHOP_TYPE[shop.type];
  if (!t) return 0;
  const rng = R(s);
  const have = shopStock(s, shop);
  let bought = 0;
  for (const id of t.items) {
    const d = itemDef(id);
    if (itemAllowed(s, d)) continue;
    const already = have.filter((x) => x.def === id).reduce((n, x) => n + x.qty, 0);
    const target = d.stack > 1 ? rng.int(3, 12) : (d.price > 2000 ? 1 : rng.int(1, 3));
    const want = Math.max(0, target - already);
    if (!want) continue;
    const cost = Math.round(unitPrice(s, d, shop.country) * 0.6) * want;
    if (!initial && shop.cash < cost) continue;
    if (!initial) shop.cash -= cost;
    const antique = shop.type === 'antiques';
    const q = antique ? rng.int(20, 90) : rng.int(55, 85);
    for (let i = 0; i < (d.stack > 1 ? 1 : want); i++) {
      spawn(s, id, d.stack > 1 ? want : 1, 'shop:' + shop.id, 's:' + shop.id, {
        q, cond: antique ? rng.int(40, 95) : 100, made: antique ? s.year - rng.int(20, 120) : s.year,
        prov: antique ? 'Bought by the dealer at a house clearance' : `New stock delivered to ${shop.name}`,
        ...(antique ? { worth: rng.chance(0.12) ? rng.float(1.5, 4) : rng.float(0.5, 1.3), fake: rng.chance(0.08) } : {}),
      });
    }
    bought += want;
  }
  shop.restocked = s.year;
  return bought;
}

export function buyLock(s: GameState, p: Person, shop: Shop, it: Item, qty: number): string | undefined {
  if (shop.closed) return 'This shop has closed down.';
  if (it.loc !== 's:' + shop.id) return 'Sold out.';
  if (qty > it.qty) return `Only ${it.qty} left in stock.`;
  if (p.justice.prison) return 'You are in prison.';
  const age = ageOf(s, p);
  const d = def(it);
  if (/wine|beer|whisky|champagne/.test(d.id) && age < 18) return 'You are too young to buy alcohol.';
  if (age < 8) return 'You are too young to go shopping alone.';
  const total = askPrice(s, shop, it) * qty;
  if (!cheatOn(s, 'freeShopping') && p.cash < total) return `You need ${money(s, total)} (you have ${money(s, Math.max(0, p.cash))}).`;
  return undefined;
}

/** Buy from a shop: money to the shop's till, item to the buyer. All-or-nothing. */
export function buy(s: GameState, p: Person, shopId: string, itemId: string, qty = 1): string {
  const shop = s.world.shops[shopId];
  const it = s.world.items[itemId];
  if (!shop || !it) return 'That is no longer available.';
  const why = buyLock(s, p, shop, it, qty);
  if (why) return why;
  const d = def(it);
  const total = askPrice(s, shop, it) * qty;
  const free = cheatOn(s, 'freeShopping');
  // decide where it goes before moving any money
  const heavy = d.kg * qty + load(s, p) > carryCap(s, p);
  const home = heavy ? homePlace(s, p) : undefined;
  const dest = home ? 'r:' + home.rooms[0] : 'p:' + p.id;
  const snapshot = { cash: p.cash, till: shop.cash, sales: shop.sales };
  try {
    if (!free) pay(s, p, -total, 'Shopping', `${d.name}${qty > 1 ? ` ×${qty}` : ''} at ${shop.name}`);
    else pay(s, p, 0, 'Shopping', '');
    shop.cash += total;
    shop.sales += total;
    const got = move(s, it.id, qty, dest, p.id, `Bought by ${fullName(p)} from ${shop.name} for ${money(s, total, p)}${free ? ' (Infinity Mode: free)' : ''}`);
    s.world.trades.push({ y: s.year, buyer: p.id, seller: 'shop:' + shop.id, item: got.def, qty, amt: total });
    if (s.world.trades.length > 200) s.world.trades.splice(0, s.world.trades.length - 200);
  } catch (e) {
    p.cash = snapshot.cash; shop.cash = snapshot.till; shop.sales = snapshot.sales;
    return 'The sale could not be completed: ' + (e as Error).message;
  }
  if (p.id === s.playerId && total >= unitPriceUsd(s, p, 200)) log(s, `I bought ${d.name.toLowerCase()} from ${shop.name} for ${money(s, total)}.`);
  return `You bought ${qty > 1 ? qty + ' × ' : ''}${d.name} for ${free ? 'nothing (Infinity Mode)' : money(s, total)}.${home ? ' It was delivered to your home.' : ''}`;
}

export function sellOffer(s: GameState, shop: Shop, it: Item): number {
  const t = SHOP_TYPE[shop.type];
  if (!t?.buys || !t.items.includes(it.def)) return 0;
  const v = resaleValue(s, it, shop.country);
  return Math.min(shop.cash, Math.round(v * (shop.type === 'antiques' ? 0.55 : 0.45)));
}

/** Sell something you own to a shop that deals in it. The shop pays from its till. */
export function sellToShop(s: GameState, p: Person, shopId: string, itemId: string): string {
  const shop = s.world.shops[shopId];
  const it = s.world.items[itemId];
  if (!shop || !it || it.owner !== p.id) return 'You can only sell your own things.';
  if (it.stolen) return `${shop.name} won’t touch it — it has been reported stolen.`;
  const offer = sellOffer(s, shop, it);
  if (offer <= 0) return `${shop.name} doesn’t buy ${def(it).name.toLowerCase()}.`;
  const d = def(it);
  shop.cash -= offer;
  pay(s, p, offer, 'Sales', `Sold ${d.name} to ${shop.name}`);
  move(s, it.id, it.qty, 's:' + shop.id, 'shop:' + shop.id, `Sold by ${fullName(p)} to ${shop.name} for ${money(s, offer, p)}`);
  s.world.trades.push({ y: s.year, buyer: 'shop:' + shop.id, seller: p.id, item: d.id, qty: it.qty, amt: offer });
  return `${shop.name} paid you ${money(s, offer)} for the ${d.name.toLowerCase()}.`;
}

/** Yearly: shops trade with the (aggregated) town, pay the owner, restock or close. */
export function shopsTick(s: GameState): void {
  if (s.era !== 'modern') return;
  const rng = R(s);
  for (const shop of Object.values(s.world.shops)) {
    if (shop.closed || shop.era !== 'modern') continue;
    const owner = person(s, shop.ownerId);
    if (!owner || !owner.alive) {
      const heir = owner?.children.map((id) => person(s, id)).find((x) => x?.alive && ageOf(s, x) >= 18);
      if (heir) { shop.ownerId = heir.id; heir.flags.keep = 1; heir.trade = owner!.trade; }
      else { closeShop(s, shop, 'The owner died and nobody took it over.'); continue; }
    }
    // the town's other customers: a share of stock sells each year
    const stock = shopStock(s, shop);
    for (const it of stock) {
      const sellShare = rng.float(0.2, 0.6) * (0.6 + shop.rep / 200);
      const n = Math.min(it.qty, Math.floor(it.qty * sellShare + (rng.chance(sellShare) ? 1 : 0)));
      if (n <= 0) continue;
      const amt = askPrice(s, shop, it) * n;
      shop.cash += amt;
      shop.sales += amt;
      if (n === it.qty) delete s.world.items[it.id]; else it.qty -= n;
    }
    // overheads and the owner's drawings
    const overhead = unitPriceUsd(s, owner ?? ({ country: shop.country } as Person), 2500 + (SHOP_TYPE[shop.type]?.size ?? 5) * 300);
    shop.cash -= overhead;
    const owner2 = person(s, shop.ownerId);
    if (shop.cash > overhead * 3 && owner2) { const draw = Math.round((shop.cash - overhead * 3) * 0.5); shop.cash -= draw; owner2.cash += draw; }
    if (shop.cash < -overhead * 2) { closeShop(s, shop, 'It ran out of money.'); continue; }
    restock(s, shop);
    shop.rep = Math.max(5, Math.min(95, shop.rep + rng.int(-3, 3)));
  }
}

function closeShop(s: GameState, shop: Shop, why: string): void {
  shop.closed = s.year;
  for (const it of shopStock(s, shop)) delete s.world.items[it.id];
  const pl = s.people[s.playerId];
  if (pl && pl.city === shop.city) log(s, `${shop.name} in ${shop.city} closed down. ${why}`);
}

export { homePlace, move };
