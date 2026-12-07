// Viking Life content: Scandinavia from AD 860 to the end of the Viking Age —
// kings, the news that came over the sea, where the ships went raiding and
// trading in each year, crafts, prices and the settlements in the west.
// Money is grams of silver (a mark is about 200 g).

export const NORSE_START = 860;
export const MARK = 200;

export interface NorseKing { name: string; from: number; to: number }
export const NORSE_KINGS: NorseKing[] = [
  { name: 'the petty kings and jarls', from: 800, to: 872 },
  { name: 'Harald Fairhair', from: 872, to: 932 },
  { name: 'Erik Bloodaxe', from: 932, to: 934 },
  { name: 'Hakon the Good', from: 934, to: 961 },
  { name: 'Harald Greycloak', from: 961, to: 970 },
  { name: 'Hakon Jarl', from: 970, to: 995 },
  { name: 'Olaf Tryggvason', from: 995, to: 1000 },
  { name: 'the jarls of Lade', from: 1000, to: 1015 },
  { name: 'Olaf Haraldsson', from: 1015, to: 1028 },
  { name: 'Cnut the Great', from: 1028, to: 1035 },
  { name: 'Magnus the Good', from: 1035, to: 1047 },
  { name: 'Harald Hardrada', from: 1046, to: 1066 },
  { name: 'Olaf the Peaceful', from: 1067, to: 1093 },
];
export function norseKingIn(y: number): NorseKing { return NORSE_KINGS.find((k) => y >= k.from && y < k.to) ?? NORSE_KINGS[NORSE_KINGS.length - 1]!; }

export type NorseFx = 'famine' | 'harald' | 'iceland' | 'greenland' | 'varangian' | 'convert' | 'danegeld' | 'vinland' | 'plague';
export interface NorseChronicle { id: string; y: number; text: string; tone: 'good' | 'bad' | 'neutral'; fx?: NorseFx }
export const NORSE_CHRONICLE: NorseChronicle[] = [
  { id: 'rus860', y: 860, tone: 'neutral', text: 'Traders back from the East say the Rus sailed two hundred ships against Miklagard itself, the great city of the Greeks, and came home laden.' },
  { id: 'army865', y: 865, tone: 'neutral', text: 'The sons of Ragnar have landed a great army in East Anglia — not a summer raid but a host that means to stay. Men are leaving every fjord to join it.' },
  { id: 'york', y: 867, tone: 'good', text: 'The great army has taken York and killed both kings of Northumbria.' },
  { id: 'hafrsfjord', y: 872, tone: 'bad', fx: 'harald', text: 'Harald Fairhair has beaten the last of the western kings at Hafrsfjord. He says he is king of all Norway now, and wants taxes and odal rights from every farm.' },
  { id: 'iceland', y: 874, tone: 'good', fx: 'iceland', text: 'Ingolf Arnarson has thrown his high-seat pillars into the sea off a new land in the west — Iceland — and settled where they came ashore. There is land there for anyone who can get there.' },
  { id: 'edington', y: 878, tone: 'bad', text: 'Guthrum’s army has been beaten by Alfred of Wessex at Edington. Guthrum has been baptised and holds East Anglia by treaty.' },
  { id: 'paris', y: 885, tone: 'neutral', text: 'Hundreds of ships are besieging Paris on the Seine. The Frankish emperor will pay to make them go away.' },
  { id: 'famine', y: 893, tone: 'bad', fx: 'famine', text: 'A cold summer and a wet autumn. The grain rotted in the fields across the whole coast.' },
  { id: 'rollo', y: 911, tone: 'neutral', text: 'The Frankish king has given Rollo the Walker the land at the mouth of the Seine to keep other Northmen out. They are calling it Normandy.' },
  { id: 'althing', y: 930, tone: 'good', text: 'The Icelanders have set up an Althing at Thingvellir, an assembly for the whole island, with a lawspeaker to recite the law.' },
  { id: 'bloodaxe', y: 954, tone: 'neutral', text: 'Erik Bloodaxe, the last king at York, was killed at Stainmore. The English have York again.' },
  { id: 'jelling', y: 965, tone: 'neutral', text: 'Harald Bluetooth, king of the Danes, has had himself baptised and set up a great carved stone at Jelling saying he made the Danes Christian.' },
  { id: 'redoutlaw', y: 982, tone: 'neutral', text: 'Erik the Red has been outlawed from Iceland for killings, and sailed west to look for land seen beyond the sea.' },
  { id: 'greenland', y: 986, tone: 'good', fx: 'greenland', text: 'Erik the Red is back, calling the new land Greenland “because men will want to go there if it has a good name.” Twenty-five ships are sailing with him.' },
  { id: 'varangian', y: 988, tone: 'good', fx: 'varangian', text: 'The Greek emperor has taken six thousand Northmen from Kyiv into his service. Men who join his guard in Miklagard are paid in gold.' },
  { id: 'maldon', y: 991, tone: 'neutral', fx: 'danegeld', text: 'Olaf Tryggvason’s fleet beat the English at Maldon. The English king paid ten thousand pounds of silver to make them leave.' },
  { id: 'olaf', y: 995, tone: 'bad', fx: 'convert', text: 'Olaf Tryggvason has made himself king of Norway, and says every man must be baptised or face him. Temples are being burned.' },
  { id: 'svolder', y: 1000, tone: 'neutral', text: 'King Olaf leapt from his ship in full armour at Svolder rather than be taken by the Danes and Swedes. The jarls of Lade rule Norway now.' },
  { id: 'vinland', y: 1000, tone: 'good', fx: 'vinland', text: 'Leif Eriksson is back in Greenland with a cargo of timber and grapes from a land he calls Vinland, far to the south-west.' },
  { id: 'icelandchrist', y: 1000, tone: 'neutral', text: 'The Althing has decided that all Icelanders will be Christians — though eating horse and worshipping the old gods in private is still allowed.' },
  { id: 'brice', y: 1002, tone: 'bad', text: 'The English king ordered all Danes in England killed on St Brice’s Day. Svein Forkbeard’s sister was among the dead. He will want revenge.' },
  { id: 'svein', y: 1013, tone: 'neutral', fx: 'danegeld', text: 'Svein Forkbeard has conquered England. King Æthelred has fled to Normandy.' },
  { id: 'cnut', y: 1016, tone: 'neutral', text: 'Cnut, Svein’s son, is king of all England. He is paying off his fleet with the biggest Danegeld ever raised.' },
  { id: 'stiklestad', y: 1030, tone: 'bad', text: 'King Olaf Haraldsson was killed fighting his own farmers at Stiklestad. Already people say miracles happen at his grave.' },
  { id: 'hardrada', y: 1046, tone: 'neutral', text: 'Harald Sigurdsson is home from Miklagard with more gold than anyone has ever seen. They call him Hardrada.' },
  { id: 'stamford', y: 1066, tone: 'bad', text: 'King Harald Hardrada invaded England and was killed at Stamford Bridge. Three weeks later the Normans — Rollo’s descendants — won England at Hastings.' },
];

/** Where the ships went in a given year, and the decisive card for that summer. */
export interface NorseRaid { id: string; from: number; to: number; target: string; name: string; card: string; kind: 'raid' | 'army' | 'trade' }
export const NORSE_RAIDS: NorseRaid[] = [
  { id: 'ireland', from: 860, to: 902, target: 'Ireland', name: 'A summer raid on the Irish monasteries', card: 'monastery', kind: 'raid' },
  { id: 'greatarmy', from: 865, to: 878, target: 'England', name: 'Joining the Great Army in England', card: 'york', kind: 'army' },
  { id: 'frankia', from: 879, to: 892, target: 'Frankia', name: 'The great raid up the Seine', card: 'paris', kind: 'army' },
  { id: 'orkney', from: 893, to: 940, target: 'the Western Isles', name: 'Raiding round the Western Isles', card: 'isles', kind: 'raid' },
  { id: 'baltic', from: 940, to: 980, target: 'the Baltic', name: 'Raiding the Wendish coast', card: 'wends', kind: 'raid' },
  { id: 'england2', from: 980, to: 1016, target: 'England', name: 'The new raids on England', card: 'maldon', kind: 'army' },
  { id: 'baltic2', from: 1017, to: 1060, target: 'the Baltic', name: 'Plundering the Baltic coasts', card: 'wends', kind: 'raid' },
  { id: 'stamford', from: 1066, to: 1066, target: 'England', name: 'King Harald’s invasion of England', card: 'stamford', kind: 'army' },
];
export const ALT_RAID_CARDS = ['monastery', 'isles', 'wends'];

export interface Market { id: string; name: string; where: string; from: number; to: number; buys: string; margin: number }
/** Trading towns, the years they flourished and how good the profit could be. */
export const MARKETS: Market[] = [
  { id: 'kaupang', name: 'Kaupang', where: 'Vestfold', from: 800, to: 930, buys: 'soapstone, iron and furs', margin: 0.25 },
  { id: 'hedeby', name: 'Hedeby', where: 'Denmark', from: 800, to: 1066, buys: 'furs, walrus ivory and whetstones', margin: 0.35 },
  { id: 'birka', name: 'Birka', where: 'Sweden', from: 800, to: 975, buys: 'furs and amber for Arab silver', margin: 0.4 },
  { id: 'dublin', name: 'Dublin', where: 'Ireland', from: 841, to: 1066, buys: 'silver, wine and Irish cloth', margin: 0.35 },
  { id: 'york', name: 'Jorvik', where: 'England', from: 867, to: 954, buys: 'everything; it’s a Norse town now', margin: 0.3 },
  { id: 'novgorod', name: 'Holmgard', where: 'the land of the Rus', from: 860, to: 1066, buys: 'swords and furs for silver from Serkland', margin: 0.55 },
];

export interface Craft { id: string; name: string; desc: string; pay: number }
/** A year’s earnings in grams of silver for a competent craftsman (skill 50). */
export const CRAFTS: Craft[] = [
  { id: 'smith', name: 'Smith', desc: 'Iron from the bog, swords and nails, locks and horseshoes.', pay: 300 },
  { id: 'shipwright', name: 'Boatwright', desc: 'Clinker-built boats of oak, riveted with iron.', pay: 400 },
  { id: 'weaver', name: 'Weaver', desc: 'Wadmal cloth and sailcloth — a ship’s sail takes years of weaving.', pay: 220 },
  { id: 'carver', name: 'Woodcarver', desc: 'Gripping beasts on ship-prows, door-posts and sledges.', pay: 250 },
  { id: 'jeweller', name: 'Silversmith', desc: 'Brooches, arm-rings and Thor’s hammers.', pay: 380 },
  { id: 'skald', name: 'Skald', desc: 'Verses for chieftains and kings, paid in rings and fame.', pay: 260 },
];
export const CRAFT_BY_ID: Record<string, Craft> = Object.fromEntries(CRAFTS.map((c) => [c.id, c]));

export const PRICES = {
  cow: 60, sheep: 10, food: 25, // a month’s food for one person
  karve: 3000, longship: 12000, wergild: 2400, landIceland: 400, sword: 400,
};
export const REGIONS = ['Sogn', 'Hordaland', 'Rogaland', 'Trøndelag', 'Vestfold'];
export const SHIP_NAMES = ['Sea-Wolf', 'Long Serpent', 'Wave-Steed', 'Raven', 'Crane', 'Bison', 'Sea-Eagle', 'Storm-Rider'];
