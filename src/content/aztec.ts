// Tenochtitlan from 1500: the Mexica capital on its island in Lake Texcoco, a city
// of perhaps two hundred thousand people, with causeways, canals, chinampa gardens,
// the great market at Tlatelolco and the twin temple of Huitzilopochtli and Tlaloc.
// Then Moctezuma, the strangers from the sea, the smallpox, the siege of 1521, and
// a new city built on the ruins: Mexico, capital of New Spain.
// Money: cacao beans for small things and quachtli — standard cotton cloaks — for
// large ones, about a hundred beans to the cloak. Twenty cloaks kept a commoner for
// a year. Cacao stayed in use as small change long after the conquest.

export const QU = (n: number): number => Math.round(n * 100);
export const AZ_START = 1500;
export const AZ_C = 'tenochtitlan1500';

export type AzClass = 'farmer' | 'fisher' | 'artisan' | 'merchant' | 'noble';
export const AZ_CLASS_NAME: Record<AzClass, string> = {
  farmer: 'A chinampa family — maize, beans and flowers on the floating gardens',
  fisher: 'A family of the lake — fish, ducks, salt and reeds',
  artisan: 'A family of craftsmen — feathers, gold and stone',
  merchant: 'A pochteca family — long-distance merchants, and the emperor’s eyes abroad',
  noble: 'A noble family — pipiltin, with land, servants and the calmecac school',
};

export const AZ_RULERS: { name: string; from: number; to: number }[] = [
  { name: 'Ahuitzotl', from: 1500, to: 1502 },
  { name: 'Moctezuma Xocoyotzin', from: 1503, to: 1519 },
  { name: 'Cuitlahuac', from: 1520, to: 1520 },
  { name: 'Cuauhtemoc', from: 1521, to: 1521 },
  { name: 'Hernán Cortés, for the King of Spain', from: 1522, to: 1534 },
  { name: 'the viceroy Antonio de Mendoza', from: 1535, to: 1550 },
  { name: 'the viceroys of New Spain', from: 1551, to: 9999 },
];
export function rulerOf(y: number): string { return AZ_RULERS.find((r) => y >= r.from && y <= r.to)?.name ?? 'the tlatoani'; }
/** After the fall of Tenochtitlan in August 1521, the Spanish rule. */
export const colonial = (y: number): boolean => y >= 1522;
export const cityName = (y: number): string => (y >= 1522 ? 'Mexico City' : 'Tenochtitlan');

export type AzFx = 'flood' | 'newfire' | 'omens' | 'strangers' | 'smallpox' | 'fall' | 'friars' | 'colegio' | 'press' | 'cocoliztli' | 'guadalupe';
export interface AzChronicle { id: string; y: number; text: string; tone: 'good' | 'bad' | 'neutral'; fx?: AzFx }
export const AZ_CHRONICLE: AzChronicle[] = [
  { id: 'acuecuexco', y: 1500, tone: 'bad', fx: 'flood', text: 'The emperor Ahuitzotl’s new aqueduct from the springs at Coyoacán brought too much water: the city is flooded, and the chinampas are under the lake. Ahuitzotl hit his head escaping the water.' },
  { id: 'moctezuma', y: 1502, tone: 'neutral', text: 'Ahuitzotl is dead. The council has chosen his nephew Moctezuma Xocoyotzin, a priest and a general, as huey tlatoani. He is stricter than any ruler before him: commoners may not look at his face.' },
  { id: 'famine1505', y: 1505, tone: 'bad', text: 'Drought and a hungry year. Moctezuma has opened the storehouses of the city.' },
  { id: 'newfire', y: 1507, tone: 'good', fx: 'newfire', text: 'The end of a fifty-two-year bundle. Every fire in the land was put out, and the people waited on the rooftops in the dark. At midnight the priests on the Hill of the Star drilled a new fire in the chest of a captive, and the sun will rise again for another fifty-two years.' },
  { id: 'omens', y: 1509, tone: 'bad', fx: 'omens', text: 'Omens: a column of fire has stood in the eastern sky every night for a year. People say a woman is heard weeping in the night: “My children, we must go far away.”' },
  { id: 'templefire', y: 1510, tone: 'bad', text: 'The shrine of Huitzilopochtli on top of the Great Temple caught fire by itself, and the water thrown on it only made it burn harder.' },
  { id: 'nezahualpilli', y: 1515, tone: 'neutral', text: 'Nezahualpilli, the wise king of Texcoco, is dead. His sons are fighting over the throne, and Moctezuma has chosen one of them.' },
  { id: 'strangers', y: 1517, tone: 'neutral', fx: 'strangers', text: 'Runners from the coast of the Maya: strangers with white faces and beards have come in floating houses, with sticks that spit fire.' },
  { id: 'cortes', y: 1519, tone: 'neutral', text: 'The strangers have landed on the coast with deer as big as houses and dogs with yellow eyes. Their leader, Cortés, has allies now: the Totonacs, and the Tlaxcalans, our old enemies. In the month of Quecholli, Moctezuma welcomed them into the city on the Iztapalapa causeway.' },
  { id: 'toxcatl', y: 1520, tone: 'bad', text: 'At the feast of Toxcatl, while the young men danced in the temple courtyard, the Spaniards closed the gates and killed them. The city rose. Moctezuma is dead; the Spaniards fled across the causeway at night, and many drowned with their gold.' },
  { id: 'smallpox', y: 1520, tone: 'bad', fx: 'smallpox', text: 'A sickness the strangers brought — the great rash — is going through the city. People lie in their houses covered in sores, too weak to move. The new emperor Cuitlahuac has died of it.' },
  { id: 'fall', y: 1521, tone: 'bad', fx: 'fall', text: 'The siege. Cortés came back with thirteen boats built in Tlaxcala and a hundred thousand allies, and cut the causeways and the aqueduct. For eighty days the city fought street by street. On the day One Serpent, Cuauhtemoc was taken in a canoe on the lake. Tenochtitlan has fallen.' },
  { id: 'rebuild', y: 1522, tone: 'neutral', text: 'The Spaniards are building their own city on the ruins, with stones from our temples. The Mexica must live in the four quarters around the edge, and work on the new buildings.' },
  { id: 'friars', y: 1524, tone: 'neutral', fx: 'friars', text: 'Twelve barefoot friars of Saint Francis have arrived, walking all the way from the coast. They are baptising people by the thousand.' },
  { id: 'cuauhtemoc', y: 1525, tone: 'bad', text: 'News from the south: Cortés has hanged Cuauhtemoc on the road to Honduras.' },
  { id: 'guadalupe', y: 1531, tone: 'neutral', fx: 'guadalupe', text: 'People say the Mother of God appeared to a man named Juan Diego on the hill of Tepeyac, where the shrine of Tonantzin used to be, and spoke to him in Nahuatl.' },
  { id: 'viceroy', y: 1535, tone: 'neutral', text: 'The first viceroy, Antonio de Mendoza, has arrived to govern New Spain for the King.' },
  { id: 'colegio', y: 1536, tone: 'good', fx: 'colegio', text: 'The friars have opened a college for the sons of native nobles at Tlatelolco, the Colegio de Santa Cruz. The boys are learning Latin, rhetoric and medicine — and writing down our own history.' },
  { id: 'press', y: 1539, tone: 'neutral', fx: 'press', text: 'A printing press has been set up in the city, the first in this land. Its first books are teachings of the Church in Spanish and Nahuatl.' },
  { id: 'newlaws', y: 1542, tone: 'good', text: 'The King has issued New Laws: native people may no longer be made slaves.' },
  { id: 'cocoliztli1545', y: 1545, tone: 'bad', fx: 'cocoliztli', text: 'Cocoliztli — the great sickness — has come. People bleed from the nose and die in three or four days. In some towns nobody is left to bury the dead.' },
  { id: 'flood1555', y: 1555, tone: 'bad', fx: 'flood', text: 'The lake has risen and flooded the city. The viceroy has ordered a great dyke built, with the labour of six thousand native workers.' },
  { id: 'sahagun', y: 1569, tone: 'neutral', text: 'Father Sahagún and his native scholars from Tlatelolco have written down everything about the old ways — the gods, the calendar, the herbs, the songs — in Nahuatl, with paintings.' },
  { id: 'cocoliztli1576', y: 1576, tone: 'bad', fx: 'cocoliztli', text: 'The cocoliztli has come back. Half the native people of the valley are dead or dying.' },
  { id: 'flood1604', y: 1604, tone: 'bad', fx: 'flood', text: 'Flood again. The viceroy says the lake must be drained.' },
  { id: 'desague', y: 1607, tone: 'neutral', text: 'Thousands of native workers are digging a tunnel through the mountains at Huehuetoca to drain the lake out of the valley.' },
  { id: 'flood1629', y: 1629, tone: 'bad', fx: 'flood', text: 'The great flood of San Mateo: the whole city is under water, and people are going about in canoes again, as in the old days.' },
];

export interface AzWar { id: string; from: number; to: number; name: string; where: string; card: string; won: boolean; deadly?: number }
export const AZ_WARS: AzWar[] = [
  { id: 'soconusco', from: 1500, to: 1501, name: 'The campaign to Xoconochco', where: 'Xoconochco', card: 'soconusco', won: true },
  { id: 'mixteca', from: 1503, to: 1503, name: 'The campaign in the Mixteca', where: 'Achiotlan', card: 'mixteca', won: true },
  { id: 'tlaxcala1', from: 1504, to: 1504, name: 'The flower war with Tlaxcala', where: 'the plain of Atlixco', card: 'flower', won: false },
  { id: 'huexotzinco', from: 1508, to: 1508, name: 'The flower war with Huexotzinco', where: 'Huexotzinco', card: 'flower', won: true },
  { id: 'tototepec', from: 1511, to: 1512, name: 'The campaign to the southern coast', where: 'Tototepec', card: 'mixteca', won: true },
  { id: 'tlaxcala2', from: 1515, to: 1515, name: 'The great war with Tlaxcala', where: 'Tlaxcala', card: 'tlaxcala', won: false, deadly: 1.5 },
  { id: 'atlixco', from: 1517, to: 1517, name: 'The flower war at Atlixco', where: 'Atlixco', card: 'flower', won: true },
  { id: 'nochetriste', from: 1520, to: 1520, name: 'The rising against the Spaniards', where: 'the Tlacopan causeway', card: 'triste', won: true },
  { id: 'siege', from: 1521, to: 1521, name: 'The siege of Tenochtitlan', where: 'Tlatelolco', card: 'siege', won: false, deadly: 3 },
];
export function azWarIn(y: number): AzWar | undefined { return AZ_WARS.find((w) => y >= w.from && y <= w.to); }

export interface AzTrade { id: string; name: string; desc: string; pay: number; who: 'men' | 'women' | 'any'; min?: number }
/** Yearly earnings in quachtli (cloaks) for an ordinary practitioner. */
export const AZ_TRADES: AzTrade[] = [
  { id: 'farmer', name: 'Chinampa farmer', pay: 40, who: 'any', desc: 'Maize, beans, chillies and flowers on the gardens built up from lake mud, worked from a canoe.' },
  { id: 'fisher', name: 'Fisher of the lake', pay: 52, who: 'any', desc: 'Fish, frogs, axolotls and ducks — and the green lake scum that is dried into cakes.' },
  { id: 'salt', name: 'Salt maker', pay: 44, who: 'any', desc: 'Salt boiled from the brackish water at the edge of the lake.' },
  { id: 'potter', name: 'Potter', pay: 50, who: 'any', desc: 'Cooking pots, bowls and griddles for tortillas, sold in the market.' },
  { id: 'weaver', name: 'Weaver', pay: 50, who: 'women', desc: 'Cotton on the backstrap loom — the cloaks that are money, and the tribute that feeds the empire.' },
  { id: 'feather', name: 'Featherworker', pay: 90, who: 'any', desc: 'Quetzal and hummingbird feathers glued into shields, headdresses and pictures that shimmer.' },
  { id: 'goldsmith', name: 'Goldsmith', pay: 100, who: 'men', desc: 'Gold cast in wax moulds into lip plugs, bells and jewels for the nobles.' },
  { id: 'lapidary', name: 'Lapidary', pay: 90, who: 'men', desc: 'Jade, turquoise and obsidian, ground and polished with sand and patience.' },
  { id: 'mats', name: 'Mat maker', pay: 40, who: 'any', desc: 'Reed mats — every house sleeps and sits on them.' },
  { id: 'stone', name: 'Stonecutter', pay: 56, who: 'men', desc: 'Temples, palaces and causeways — and, later, the Spaniards’ churches.' },
  { id: 'vendor', name: 'Market vendor', pay: 60, who: 'any', desc: 'A place in the great market at Tlatelolco, where sixty thousand people come every day.' },
  { id: 'scribe', name: 'Painter of books', pay: 80, who: 'any', min: 50, desc: 'Tlacuilo: painting the tribute lists, histories and calendars on bark paper and deerskin.' },
  { id: 'healer', name: 'Healer', pay: 70, who: 'any', min: 50, desc: 'Ticitl: herbs, steam baths and setting bones — the Spaniards will come to you too.' },
];
export const AZ_TRADE_BY_ID: Record<string, AzTrade> = Object.fromEntries(AZ_TRADES.map((t) => [t.id, t]));

export interface AzRank { id: string; title: string; pay: number; captives?: number; standing?: number; smarts?: number }
/** A warrior rose by the number of captives taken in battle, not by birth or favour. */
export const AZ_WARRIOR: AzRank[] = [
  { id: 'novice', title: 'Young warrior with no captive', pay: 0, captives: 0 },
  { id: 'one', title: 'Warrior who has taken a captive', pay: 10, captives: 1 },
  { id: 'tequihua', title: 'Seasoned warrior (tequihua)', pay: 40, captives: 4 },
  { id: 'eagle', title: 'Eagle warrior', pay: 160, captives: 6 },
  { id: 'general', title: 'General of the Mexica (tlacateccatl)', pay: 600, captives: 10 },
];
export const AZ_PRIEST: AzRank[] = [
  { id: 'novice', title: 'Novice at the calmecac', pay: 0, standing: 0 },
  { id: 'priest', title: 'Priest', pay: 30, standing: 25, smarts: 50 },
  { id: 'keeper', title: 'Keeper of a temple', pay: 120, standing: 50, smarts: 56 },
  { id: 'high', title: 'High priest of the Great Temple', pay: 500, standing: 75, smarts: 62 },
];
export const AZ_POCHTECA: AzRank[] = [
  { id: 'apprentice', title: 'Apprentice merchant', pay: 10, standing: 0 },
  { id: 'merchant', title: 'Pochteca merchant', pay: 60, standing: 20 },
  { id: 'disguised', title: 'Disguised merchant (naualoztomeca)', pay: 80, standing: 40, smarts: 50 },
  { id: 'principal', title: 'Principal merchant of Tlatelolco', pay: 400, standing: 65, smarts: 55 },
];

/** A chinampa plot: about 15 cloaks a year after tribute; about 150 to buy. */
export const LAND_YIELD = 15;
export const LAND_PRICE = 150;
export const CALPULLI = ['Moyotlan', 'Teopan', 'Atzacoalco', 'Cuepopan', 'Tlatelolco'];
