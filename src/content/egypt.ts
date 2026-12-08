// New Kingdom Egypt from 1350 BC: Thebes in the third year of the king who would
// call himself Akhenaten, with Karnak the greatest temple in the world and the
// tombs of the kings being cut in the Valley across the river. Ahead: the Aten and
// the city of Akhetaten, the restoration under Tutankhamun, Horemheb, Seti and
// Ramesses the Great, Kadesh and the first peace treaty, the Sea Peoples, the
// strike of the tomb-builders, the murder of Ramesses III, the tomb-robbery trials,
// and the end of the New Kingdom in 1070 BC. Money: deben of copper (about 91 grams),
// counted in tenths (kite). Wages were paid in grain: a tomb-builder's monthly
// ration of five and a half sacks came to about 130 deben a year.

export const DBN = (n: number): number => Math.round(n * 10);
/** Years are stored as on the calendar (1 BC = 0, 2 BC = −1); this turns “1350 BC” into one. */
export const BC = (n: number): number => 1 - n;
export const EG_START = BC(1350);
export const EG_END = BC(1070);
export const EG_C = 'thebes1350';
export const THEBES = 'Thebes';
export const DEIR = 'Set Maat, the village of the tomb-builders';
export const VILLAGE = 'a village in the Thebaid';
export const AMARNA = 'Akhetaten';
export const MEMPHIS = 'Memphis';
export const PIRAMESSE = 'Pi-Ramesses';

export type EgClass = 'farmer' | 'craftsman' | 'scribe' | 'priest' | 'noble';
export const EG_CLASS_NAME: Record<EgClass, string> = {
  farmer: 'A farming family — tenants on a field of the estate of Amun, by the river',
  craftsman: 'A family of the tomb — Servants in the Place of Truth, who cut and paint the tombs of the kings',
  scribe: 'A scribe’s family — the father keeps the granary accounts, and the sons learn to write',
  priest: 'A priest’s family — wab priests of Amun at Karnak, serving a month in four',
  noble: 'A noble family — an estate on the west bank, a fan-bearer at court, and a tomb already cut in the hill',
};
export type EgFaith = 'amun' | 'aten';
export const EG_FAITH_NAME: Record<EgFaith, string> = { amun: 'Amun and the old gods', aten: 'The Aten' };

export const RULERS: { name: string; from: number }[] = [
  { name: 'Akhenaten', from: BC(1353) }, { name: 'Neferneferuaten', from: BC(1336) }, { name: 'Tutankhamun', from: BC(1334) }, { name: 'Ay', from: BC(1325) },
  { name: 'Horemheb', from: BC(1321) }, { name: 'Ramesses I', from: BC(1293) }, { name: 'Seti I', from: BC(1291) }, { name: 'Ramesses II', from: BC(1279) },
  { name: 'Merneptah', from: BC(1213) }, { name: 'Seti II', from: BC(1203) }, { name: 'Queen Twosret', from: BC(1191) }, { name: 'Setnakhte', from: BC(1189) },
  { name: 'Ramesses III', from: BC(1186) }, { name: 'Ramesses IV', from: BC(1155) }, { name: 'Ramesses VI', from: BC(1145) }, { name: 'Ramesses IX', from: BC(1129) },
  { name: 'Ramesses XI', from: BC(1107) }, { name: 'Herihor, High Priest of Amun, in Thebes', from: BC(1080) },
];
export function rulerOf(y: number): string { let n = RULERS[0]!.name; for (const p of RULERS) if (y >= p.from) n = p.name; return n; }
/** Akhenaten’s years: the Aten alone, Amun’s temples shut, the court at Akhetaten. */
export const atenYears = (y: number): boolean => y >= BC(1346) && y < BC(1332);
export const amunClosed = (y: number): boolean => y >= BC(1344) && y < BC(1332);
/** Where the court is: Thebes and Memphis, Akhetaten under Akhenaten, Pi-Ramesses from Ramesses II. */
export function capital(y: number): string { return atenYears(y) ? AMARNA : y >= BC(1278) ? PIRAMESSE : MEMPHIS; }

export type EgFx = 'aten' | 'amarna' | 'closure' | 'restoration' | 'erasure' | 'kadesh' | 'treaty' | 'piramesse' | 'turmoil' | 'strike' | 'conspiracy' | 'prices' | 'robbery' | 'panehsy' | 'end';
export interface EgChronicle { id: string; y: number; text: string; tone: 'good' | 'bad' | 'neutral'; fx?: EgFx }
export const EG_CHRONICLE: EgChronicle[] = [
  { id: 'aten', y: BC(1350), tone: 'neutral', fx: 'aten', text: 'At Karnak, east of the temple of Amun, the king is building great temples to the Aten — the disc of the sun — with the king and his queen Nefertiti on every wall, and his own body drawn strangely long.' },
  { id: 'name', y: BC(1349), tone: 'neutral', text: 'The king has changed his name: no longer Amenhotep, “Amun is satisfied”, but Akhenaten, “effective for the Aten”.' },
  { id: 'amarna', y: BC(1346), tone: 'neutral', fx: 'amarna', text: 'The king has marked out boundary stelae in the desert halfway to Memphis: a new city, Akhetaten, the Horizon of the Aten, on ground that belongs to no other god. The court is moving there.' },
  { id: 'closure', y: BC(1344), tone: 'bad', fx: 'closure', text: 'The temples of Amun are shut. Men with chisels are going through the land hacking the name of Amun from the walls — even from the king’s own father’s name.' },
  { id: 'durbar', y: BC(1341), tone: 'good', text: 'In the twelfth year, the great reception at Akhetaten: envoys of every land bring tribute to the king and queen in their carrying chair — gold of Nubia, horses of Syria, and the ships of Keftiu.' },
  { id: 'letters', y: BC(1338), tone: 'neutral', text: 'In the Office of Pharaoh’s Letters, the clay tablets from Canaan pile up, in Babylonian: the princes beg for archers against raiders and each other. Few are answered.' },
  { id: 'akhdeath', y: BC(1336), tone: 'neutral', text: 'Akhenaten is dead, in his seventeenth year, and buried in the royal tomb in the eastern hills of his city.' },
  { id: 'tut', y: BC(1334), tone: 'neutral', text: 'A boy of nine is crowned: Tutankhaten, “the living image of the Aten”. The general Horemheb and the old courtier Ay rule for him.' },
  { id: 'restoration', y: BC(1332), tone: 'good', fx: 'restoration', text: 'The boy king is now Tutankhamun, “the living image of Amun”. The restoration stela at Karnak says the temples had fallen into ruin and the gods had turned their backs on the land. Amun’s temples are open again. The court has left Akhetaten.' },
  { id: 'tutdeath', y: BC(1325), tone: 'bad', text: 'The young king Tutankhamun is dead at eighteen, and buried in a small, hastily finished tomb in the Valley, packed with gold. Old Ay is king, and has married the widow.' },
  { id: 'zannanza', y: BC(1324), tone: 'neutral', text: 'A rumour from the north: the queen of Egypt wrote to the king of the Hittites for one of his sons as her husband — and the prince was killed on the road.' },
  { id: 'horemheb', y: BC(1321), tone: 'neutral', text: 'The general Horemheb is king. His Great Edict at Karnak promises to punish officials who steal from the poor: noses cut off and exile to the frontier fort of Tjaru.' },
  { id: 'erasure', y: BC(1310), tone: 'neutral', fx: 'erasure', text: 'Akhetaten is being torn down, and its blocks carted off for Horemheb’s buildings. The heretic’s name is struck from the lists of kings. In the records he is now only “the criminal of Akhetaten”.' },
  { id: 'ramesses1', y: BC(1293), tone: 'neutral', text: 'Horemheb died without a son. His old vizier, Paramessu, a soldier from the Delta, is king: Ramesses.' },
  { id: 'seti', y: BC(1291), tone: 'neutral', text: 'Seti, son of Ramesses, is king, and means to win back what was lost in Syria. He has begun a great temple at Abydos, and the deepest tomb in the Valley.' },
  { id: 'ramesses2', y: BC(1279), tone: 'neutral', text: 'Ramesses, son of Seti, is king — about twenty-five years old, and already with a dozen children.' },
  { id: 'piramesse', y: BC(1278), tone: 'neutral', fx: 'piramesse', text: 'The king is building a new capital in the Delta, Pi-Ramesses, “the house of Ramesses, great of victories” — palaces, temples, stables for five hundred horses, and the chariot workshops.' },
  { id: 'kadesh', y: BC(1274), tone: 'neutral', fx: 'kadesh', text: 'The army has met the Hittites at Kadesh on the Orontes. Pharaoh says he was cut off, called on Amun, and broke two thousand five hundred chariots alone. The army came home without Kadesh.' },
  { id: 'ramesseum', y: BC(1270), tone: 'neutral', text: 'On the west bank, the king’s Temple of Millions of Years is rising — with a granite colossus of the king himself, a thousand tons in one piece.' },
  { id: 'abusimbel', y: BC(1264), tone: 'neutral', text: 'In Nubia, at Abu Simbel, four colossi of the king are being carved out of a mountain of sandstone.' },
  { id: 'treaty', y: BC(1259), tone: 'good', fx: 'treaty', text: 'Peace with the Hittites, written on a tablet of silver: neither king will attack the other, and each will send back the other’s runaways. Copies are being carved at Karnak.' },
  { id: 'nefertari', y: BC(1255), tone: 'bad', text: 'Queen Nefertari, the king’s great wife — “for whom the sun shines” — is dead, and buried in the most beautiful tomb in the Valley of the Queens.' },
  { id: 'hittitebride', y: BC(1246), tone: 'good', text: 'A Hittite princess has crossed the desert in winter to marry Pharaoh, with a dowry of gold, silver, horses and cattle. The king named her Maathorneferure.' },
  { id: 'sed', y: BC(1249), tone: 'good', text: 'The king’s first jubilee, the Sed festival, in his thirtieth year: he ran the course to prove he could still rule.' },
  { id: 'ram2death', y: BC(1213), tone: 'neutral', text: 'Ramesses the Great is dead, in the sixty-seventh year of his reign. Almost nobody alive remembers another king. Twelve of his sons died before him; the thirteenth, Merneptah, is king — a man of sixty.' },
  { id: 'israel', y: BC(1208), tone: 'good', text: 'Merneptah’s victory stela: the Libyans and the sea peoples who came with them are routed, and in Canaan “Israel is laid waste, his seed is not”.' },
  { id: 'turmoil', y: BC(1203), tone: 'bad', fx: 'turmoil', text: 'Merneptah is dead, and his son Seti has a rival in the south: Amenmesse holds Thebes. The tomb-builders are working for two kings at once.' },
  { id: 'bay', y: BC(1192), tone: 'neutral', text: 'The chancellor Bay, a foreigner who made a king, has been put to death: “the great enemy Bay”, says the order sent to the tomb-builders.' },
  { id: 'setnakhte', y: BC(1189), tone: 'neutral', text: 'Setnakhte has seized the throne, and says he has driven out a Syrian who robbed the land, and cleaned the temples.' },
  { id: 'ram3', y: BC(1186), tone: 'neutral', text: 'Ramesses, son of Setnakhte, is king — the third of the name. He means to be another Ramesses the Great.' },
  { id: 'seapeoples', y: BC(1177), tone: 'bad', text: 'From the islands, the sea peoples — Peleset, Tjeker, Shekelesh, Denyen, Weshesh — have come with their wives and children in ox-carts. The Hittites are gone, Ugarit is burned, and they are at the mouths of the Nile.' },
  { id: 'medinet', y: BC(1175), tone: 'good', text: 'The king’s Temple of Millions of Years at Medinet Habu is finished, with the sea battle carved on its walls: the enemy ships overturned, the prisoners counted by their cut-off hands.' },
  { id: 'punt', y: BC(1170), tone: 'good', text: 'The great ships sent to Punt have come home by the Red Sea and the desert road: myrrh, incense, gold, and baboons.' },
  { id: 'strike', y: BC(1157), tone: 'bad', fx: 'strike', text: 'At Set Maat, the tomb-builders’ rations are eighteen days late. They have walked out of the Valley and sat down behind the temple of Thutmose III, shouting that they are hungry.' },
  { id: 'conspiracy', y: BC(1155), tone: 'bad', fx: 'conspiracy', text: 'Pharaoh is dead, murdered in the harem by the queen Tiye and her son Pentawer, with wax figures and a cut throat. The trials have begun: some of the judges have been caught drinking with the accused women.' },
  { id: 'ram4', y: BC(1155), tone: 'neutral', text: 'Ramesses IV is king. He has doubled the gang of the tomb to a hundred and twenty men, and sent eight thousand to the quarries of the Wadi Hammamat.' },
  { id: 'libyanraids', y: BC(1146), tone: 'bad', text: 'Libyan raiders are in the Thebaid. The tomb-builders sit idle in the village, “because of the foreigners”.' },
  { id: 'prices', y: BC(1140), tone: 'bad', fx: 'prices', text: 'The price of grain has doubled, and is still rising. The temple granaries are full; the people’s bellies are not.' },
  { id: 'robbery', y: BC(1111), tone: 'bad', fx: 'robbery', text: 'The mayor of Thebes has accused the mayor of the west bank of letting the royal tombs be robbed. A stonemason, Amenpanefer, has confessed under the stick: he and seven others broke into the pyramid of King Sobekemsaf and stripped the king and queen of their gold.' },
  { id: 'robbersfate', y: BC(1110), tone: 'bad', text: 'The tomb robbers convicted at the great trials have been impaled. Some of the officials who protected them are still in office.' },
  { id: 'panehsy', y: BC(1086), tone: 'bad', fx: 'panehsy', text: 'Panehsy, the Viceroy of Kush, has marched his Nubian troops into Thebes against the High Priest of Amun. There is fighting in the streets, and the west bank is in chaos.' },
  { id: 'renaissance', y: BC(1080), tone: 'neutral', text: 'A new era, the “Repeating of Births”. In Thebes the High Priest Herihor writes his name in a cartouche, like a king. In the north, Smendes rules from Tanis. The king in the middle, Ramesses XI, rules almost nothing.' },
  { id: 'reburial', y: BC(1075), tone: 'neutral', text: 'The priests are taking the royal mummies out of their plundered tombs, rewrapping them, stripping what gold is left for the treasury, and hiding them together in secret caches.' },
  { id: 'end', y: BC(1077), tone: 'neutral', fx: 'end', text: 'Ramesses XI, last of the Ramessides, is dead. Smendes is king at Tanis; the High Priests rule in Thebes. The Two Lands are two again.' },
  { id: 'wenamun', y: BC(1073), tone: 'neutral', text: 'Wenamun, sent to Byblos to buy cedar for the barque of Amun, has come home with a tale of being robbed, mocked and nearly murdered: nobody abroad fears Egypt any more.' },
];

export type EgSide = 'crown';
export interface EgWar { id: string; from: number; to: number; name: string; where: string; card: string; won: boolean; navy?: boolean; deadly?: number }
export const EG_WARS: EgWar[] = [
  { id: 'ikayta', from: BC(1342), to: BC(1342), name: 'The Nubian campaign', where: 'Ikayta', card: 'ikayta', won: true },
  { id: 'amurru', from: BC(1327), to: BC(1327), name: 'Horemheb’s war in Syria', where: 'Kadesh', card: 'amurru', won: false },
  { id: 'betshean', from: BC(1290), to: BC(1289), name: 'Seti’s war in Canaan', where: 'Beth-Shean', card: 'betshean', won: true },
  { id: 'setikadesh', from: BC(1288), to: BC(1287), name: 'Seti’s war in Syria', where: 'Kadesh', card: 'setikadesh', won: true },
  { id: 'kadesh', from: BC(1274), to: BC(1274), name: 'The war with the Hittites', where: 'Kadesh', card: 'kadesh', won: false, deadly: 2 },
  { id: 'dapur', from: BC(1269), to: BC(1269), name: 'The war with the Hittites', where: 'Dapur', card: 'dapur', won: true },
  { id: 'irem', from: BC(1265), to: BC(1265), name: 'The Nubian campaign', where: 'Irem', card: 'irem', won: true },
  { id: 'perire', from: BC(1208), to: BC(1208), name: 'The Libyan war', where: 'Perire', card: 'perire', won: true, deadly: 1.5 },
  { id: 'libya1', from: BC(1182), to: BC(1182), name: 'The Libyan war', where: 'the western Delta', card: 'libya1', won: true },
  { id: 'djahy', from: BC(1177), to: BC(1177), name: 'The war with the sea peoples', where: 'Djahy', card: 'djahy', won: true, deadly: 1.5 },
  { id: 'delta', from: BC(1177), to: BC(1177), name: 'The war with the sea peoples', where: 'the mouths of the Nile', card: 'delta', won: true, navy: true, deadly: 1.5 },
  { id: 'meshwesh', from: BC(1176), to: BC(1176), name: 'The Libyan war', where: 'the Meshwesh lands', card: 'meshwesh', won: true },
  { id: 'panehsy', from: BC(1086), to: BC(1084), name: 'The war of the High Priest', where: 'Thebes', card: 'panehsy', won: true, deadly: 1.5 },
];
export function egWarIn(y: number, navy: boolean): EgWar | undefined { return EG_WARS.find((w) => y >= w.from && y <= w.to && !!w.navy === navy); }

export interface EgTrade { id: string; name: string; desc: string; pay: number; who: 'men' | 'women' | 'any'; min?: number; learned?: boolean; farm?: boolean; deir?: boolean; cls?: EgClass[]; kind?: 'tomb' | 'barge' }
/** Yearly earnings in deben of copper. */
export const EG_TRADES: EgTrade[] = [
  { id: 'farmer', name: 'Farmer', pay: 100, who: 'any', farm: true, desc: 'Emmer and barley on a field of the estate of Amun, and the tax-scribes measuring your harvest.' },
  { id: 'herdsman', name: 'Herdsman', pay: 75, who: 'men', farm: true, desc: 'The temple’s cattle, counted every two years, and woe if one is missing.' },
  { id: 'fisherman', name: 'Fisherman', pay: 60, who: 'men', desc: 'Nets in the river and the marshes, and a quota of fish to deliver.' },
  { id: 'brickmaker', name: 'Brickmaker', pay: 50, who: 'men', desc: 'Mud, straw and a wooden mould: a quota of bricks a day.' },
  { id: 'washerman', name: 'Washerman', pay: 55, who: 'men', desc: 'Beating linen on the stones by the river, with the crocodiles.' },
  { id: 'potter', name: 'Potter', pay: 65, who: 'men', desc: 'Jars for beer, wine and grain, on a wheel turned by hand.' },
  { id: 'carpenter', name: 'Carpenter', pay: 90, who: 'men', desc: 'Beds, chests, chairs and coffins of sycamore — and of cedar, for the rich.' },
  { id: 'goldsmith', name: 'Goldsmith', pay: 120, who: 'men', min: 45, desc: 'Collars, rings and amulets for the living, and for the dead.' },
  { id: 'weaver', name: 'Weaver', pay: 45, who: 'women', desc: 'Linen so fine it is called woven air — and the household’s coarse cloth.' },
  { id: 'brewer', name: 'Brewer', pay: 50, who: 'women', desc: 'Barley bread soaked and strained into thick, sweet beer, for drinking and for selling.' },
  { id: 'mourner', name: 'Professional mourner', pay: 40, who: 'women', desc: 'Dust on your hair and arms raised at funerals, wailing for strangers.' },
  { id: 'nurse', name: 'Wet nurse', pay: 50, who: 'women', desc: 'Nursing a richer woman’s child, by contract, for three years.' },
  { id: 'chantress', name: 'Chantress of Amun', pay: 60, who: 'women', min: 40, cls: ['scribe', 'priest', 'noble'], desc: 'Singing and shaking the sistrum in the temple of Amun.' },
  { id: 'stonecutter', name: 'Stonecutter of the tomb', pay: 130, who: 'men', deir: true, kind: 'tomb', desc: 'The gang of the tomb: eight days on, two days off, cutting the king’s tomb in the Valley by lamplight.' },
  { id: 'draughtsman', name: 'Draughtsman of the tomb', pay: 160, who: 'men', min: 50, learned: true, deir: true, kind: 'tomb', desc: 'Outlining the Book of Gates on the plastered walls in red ink, for the painters to fill.' },
  { id: 'boatman', name: 'Boatman', pay: 70, who: 'men', kind: 'barge', desc: 'Carrying grain, stone and people up and down the river.' },
  { id: 'shuty', name: 'Temple trader', pay: 150, who: 'men', min: 45, cls: ['scribe', 'priest', 'noble'], kind: 'barge', desc: 'A shuty, buying and selling for the estate of Amun — and a little for yourself.' },
  { id: 'embalmer', name: 'Embalmer', pay: 110, who: 'men', min: 45, desc: 'Seventy days: the brain out by the nose, the organs in jars, the body in natron, then the linen and the amulets.' },
  { id: 'physician', name: 'Physician', pay: 180, who: 'men', min: 55, learned: true, desc: 'Honey on wounds, spells against scorpions, and a willow-bark draught.' },
  { id: 'scribe', name: 'Village scribe', pay: 140, who: 'men', learned: true, desc: 'Letters, contracts, wills and complaints, written for those who cannot.' },
];
export const EG_TRADE_BY_ID: Record<string, EgTrade> = Object.fromEntries(EG_TRADES.map((t) => [t.id, t]));

export interface EgRank { id: string; title: string; pay: number; standing: number; smarts?: number }
export type EgTrack = 'scribe' | 'temple' | 'army' | 'navy' | 'medjay';
export const EG_TRACKS: Record<EgTrack, EgRank[]> = {
  scribe: [
    { id: 'clerk', title: 'Scribe', pay: 120, standing: 0 },
    { id: 'fields', title: 'Scribe of the fields', pay: 200, standing: 20, smarts: 45 },
    { id: 'granary', title: 'Overseer of the granaries', pay: 600, standing: 45, smarts: 52 },
    { id: 'treasury', title: 'Overseer of the treasury', pay: 1500, standing: 65, smarts: 56 },
    { id: 'vizier', title: 'Vizier', pay: 5000, standing: 85, smarts: 60 },
  ],
  temple: [
    { id: 'wab', title: 'Wab priest', pay: 150, standing: 0 },
    { id: 'lector', title: 'Lector priest', pay: 250, standing: 20, smarts: 48 },
    { id: 'godsfather', title: 'God’s father of Amun', pay: 500, standing: 45, smarts: 52 },
    { id: 'second', title: 'Second Prophet of Amun', pay: 1500, standing: 65, smarts: 56 },
    { id: 'hpa', title: 'High Priest of Amun', pay: 5000, standing: 85, smarts: 58 },
  ],
  army: [
    { id: 'soldier', title: 'Soldier', pay: 90, standing: 0 },
    { id: 'standard', title: 'Standard-bearer', pay: 130, standing: 15 },
    { id: 'charioteer', title: 'Charioteer', pay: 200, standing: 30 },
    { id: 'troop', title: 'Commander of a troop', pay: 500, standing: 45, smarts: 45 },
    { id: 'host', title: 'Commander of a host', pay: 1200, standing: 62, smarts: 50 },
    { id: 'general', title: 'Great Overseer of the Army', pay: 4000, standing: 82, smarts: 55 },
  ],
  navy: [
    { id: 'rower', title: 'Rower', pay: 80, standing: 0 },
    { id: 'marine', title: 'Marine', pay: 110, standing: 15 },
    { id: 'standard', title: 'Standard-bearer of a ship', pay: 160, standing: 30 },
    { id: 'captain', title: 'Captain of a ship', pay: 400, standing: 45, smarts: 45 },
    { id: 'admiral', title: 'Commander of the fleet', pay: 2500, standing: 75, smarts: 52 },
  ],
  medjay: [
    { id: 'medjay', title: 'Medjay', pay: 100, standing: 0 },
    { id: 'chief', title: 'Chief of the Medjay of the west bank', pay: 300, standing: 35, smarts: 45 },
    { id: 'mayor', title: 'Mayor of the west of Thebes', pay: 1200, standing: 60, smarts: 52 },
  ],
};

/** Prices against 1350 BC: steady for two centuries, then the grain crisis of the late Ramessides. */
export function priceLevel(y: number): number {
  if (y < BC(1160)) return 1;
  if (y < BC(1140)) return 1.4;
  if (y < BC(1120)) return 2.2;
  if (y < BC(1100)) return 3;
  return 3.5;
}
export const KEEP_ADULT = 40;
export const SCHOOL = 40;
export const TOMB = 400;
export const COFFIN = 40;
export const BOOK = 60;
