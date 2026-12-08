// Edo from 1700: the shogun’s capital, a city of a million people — samurai in
// the walled compounds of the lords, townspeople packed into the row-houses of
// Nihonbashi and Kanda, the kabuki theatres, the print shops, the bathhouses, and
// fires so frequent they were called “the flowers of Edo”. Then the famines, the
// reforms, the Dutch books, Perry’s black ships in 1853, and the fall of the
// shogunate in 1868, when Edo became Tokyo.
// Money: gold ryō (four bu to the ryō) and copper mon, about four thousand mon to
// the ryō; samurai were paid in koku of rice, worth roughly a ryō each.

export const RYO = (n: number): number => Math.round(n * 4000);
export const EDO_START = 1700;
export const EDO_C = 'edo1700';

export type EdoClass = 'farmer' | 'artisan' | 'merchant' | 'samurai' | 'ronin';
export const EDO_CLASS_NAME: Record<EdoClass, string> = {
  farmer: 'A farming family — rice paddies in the villages outside the city',
  artisan: 'A family of craftsmen — carpenters, dyers and weavers in the row-houses',
  merchant: 'A merchant family — a shop under a blue curtain in Nihonbashi',
  samurai: 'A samurai family — a stipend in rice and two swords',
  ronin: 'A rōnin family — samurai with no lord and no stipend',
};
export type EdoFaith = 'pureland' | 'nichiren' | 'hidden';
export const EDO_FAITH_NAME: Record<EdoFaith, string> = { pureland: 'Pure Land Buddhist', nichiren: 'Nichiren Buddhist', hidden: 'Hidden Christian' };

export const EDO_RULERS: { name: string; from: number; to: number }[] = [
  { name: 'the shogun Tsunayoshi', from: 1700, to: 1709 },
  { name: 'the shogun Ienobu', from: 1710, to: 1712 },
  { name: 'the shogun Ietsugu', from: 1713, to: 1716 },
  { name: 'the shogun Yoshimune', from: 1717, to: 1745 },
  { name: 'the shogun Ieshige', from: 1746, to: 1760 },
  { name: 'the shogun Ieharu', from: 1761, to: 1786 },
  { name: 'the shogun Ienari', from: 1787, to: 1837 },
  { name: 'the shogun Ieyoshi', from: 1838, to: 1853 },
  { name: 'the shogun Iesada', from: 1854, to: 1858 },
  { name: 'the shogun Iemochi', from: 1859, to: 1866 },
  { name: 'the shogun Yoshinobu', from: 1867, to: 1867 },
  { name: 'the Emperor Meiji', from: 1868, to: 1912 },
  { name: 'the Emperor', from: 1913, to: 9999 },
];
export function shogunOf(y: number): string { return EDO_RULERS.find((r) => y >= r.from && y <= r.to)?.name ?? 'the shogun'; }
export const meiji = (y: number): boolean => y >= 1868;

export type EdoFx = 'ronin' | 'quake' | 'ash' | 'famine' | 'riots' | 'fire' | 'ise' | 'perry' | 'cholera' | 'meiji' | 'swords' | 'theatres' | 'dutch';
export interface EdoChronicle { id: string; y: number; text: string; tone: 'good' | 'bad' | 'neutral'; fx?: EdoFx }
export const EDO_CHRONICLE: EdoChronicle[] = [
  { id: 'dogs', y: 1700, tone: 'neutral', text: 'The shogun Tsunayoshi’s Laws of Compassion are in force: it is a crime to harm a dog, and the city keeps tens of thousands of strays in great kennels at Nakano. People call him the Dog Shogun, quietly.' },
  { id: 'asano', y: 1701, tone: 'bad', text: 'Lord Asano of Akō drew his sword on Kira Yoshinaka inside Edo Castle. He was ordered to cut his belly the same day, and his domain has been taken away. His samurai are rōnin now.' },
  { id: 'ronin47', y: 1703, tone: 'neutral', fx: 'ronin', text: 'In the snow before dawn, forty-seven of Asano’s rōnin broke into Kira’s mansion and took his head to their lord’s grave at Sengaku-ji. All Edo is talking of nothing else. The shogunate has ordered them to commit seppuku.' },
  { id: 'genroku', y: 1704, tone: 'bad', fx: 'quake', text: 'A great earthquake shook Edo and Odawara at the end of last year, and a wave came in from the sea. Then fire.' },
  { id: 'okage1705', y: 1705, tone: 'good', fx: 'ise', text: 'Millions are on the road to the Grand Shrine at Ise — servants, children, whole villages, walking off without permission. People along the road give them food and straw sandals.' },
  { id: 'fuji', y: 1707, tone: 'bad', fx: 'ash', text: 'Mount Fuji has erupted. Grey ash fell on Edo for two weeks, and in the villages to the west the fields are buried.' },
  { id: 'dogsend', y: 1709, tone: 'good', text: 'Tsunayoshi is dead. The new shogun has repealed the Laws of Compassion; the dog kennels are being emptied.' },
  { id: 'yoshimune', y: 1716, tone: 'good', text: 'Yoshimune of Kii is shogun. He is frugal, plain-spoken, and fond of rice: he wants the samurai to stop living beyond their stipends.' },
  { id: 'ooka', y: 1717, tone: 'good', text: 'Ōoka Tadasuke has been made town magistrate of Edo. People say he is the wisest judge since the old stories.' },
  { id: 'meyasu', y: 1721, tone: 'good', text: 'A petition box has been set up outside the Hyōjōsho. Anyone may put a complaint in it, and the shogun reads them himself.' },
  { id: 'kyoho', y: 1732, tone: 'bad', fx: 'famine', text: 'Locusts in the west. The rice harvest has failed across Kyushu and Shikoku, and rice in Edo costs twice what it did.' },
  { id: 'riot1733', y: 1733, tone: 'bad', fx: 'riots', text: 'A crowd has smashed the house of a rice merchant accused of hoarding. The first time anyone can remember the townspeople rising.' },
  { id: 'nishiki', y: 1765, tone: 'good', text: 'Suzuki Harunobu has made the first prints in full colour, with ten or more blocks. Everyone wants them.' },
  { id: 'meiwa', y: 1772, tone: 'bad', fx: 'fire', text: 'The great Meiwa fire: it began at a temple in Meguro and burned across the city to Asakusa. Thousands are dead.' },
  { id: 'kaitai', y: 1774, tone: 'neutral', fx: 'dutch', text: 'Sugita Genpaku and his friends have published a translation of a Dutch book of anatomy. It shows the body as it really is, and the Chinese books were wrong.' },
  { id: 'asama', y: 1783, tone: 'bad', fx: 'famine', text: 'Mount Asama has erupted, and the cold summers go on and on. The Tenmei famine: in the north, whole villages are dying.' },
  { id: 'riot1787', y: 1787, tone: 'bad', fx: 'riots', text: 'Rice riots in Edo: for three days crowds have been smashing the shops of the rice dealers. The shogunate did nothing until it was over.' },
  { id: 'kansei', y: 1790, tone: 'bad', text: 'Matsudaira Sadanobu’s reforms: frugality, the old learning only, and no more satire. The publisher Tsutaya has been fined half his fortune.' },
  { id: 'russians', y: 1792, tone: 'neutral', text: 'A Russian ship has come to Nemuro in the far north, asking to trade.' },
  { id: 'siebold', y: 1823, tone: 'neutral', fx: 'dutch', text: 'A German doctor working for the Dutch, Siebold, has arrived at Dejima. Japanese doctors are going to Nagasaki to learn from him.' },
  { id: 'fireonships', y: 1825, tone: 'neutral', text: 'The shogunate has ordered that foreign ships approaching the coast be fired on without warning.' },
  { id: 'okage1830', y: 1830, tone: 'good', fx: 'ise', text: 'Another great pilgrimage to Ise: five million people on the road this year, dancing.' },
  { id: 'hokusai', y: 1831, tone: 'good', text: 'Hokusai’s Thirty-six Views of Mount Fuji are on sale — a great wave curling over the boats, with Fuji tiny behind it. The Prussian blue is a new colour from abroad.' },
  { id: 'tenpo', y: 1836, tone: 'bad', fx: 'famine', text: 'The Tenpō famine: years of rain and cold. Rice is beyond the reach of the poor, and beggars are dying in the streets.' },
  { id: 'oshio', y: 1837, tone: 'bad', text: 'In Osaka, Ōshio Heihachirō, a former police officer, has led a rising against the officials and burned a quarter of the city.' },
  { id: 'theatres', y: 1842, tone: 'bad', fx: 'theatres', text: 'The Tenpō reforms: the kabuki theatres have been moved out to Asakusa, at the edge of the city, and the actors may not mix with ordinary people.' },
  { id: 'perry', y: 1853, tone: 'neutral', fx: 'perry', text: 'Four black American warships, belching smoke, have anchored at Uraga. Commodore Perry has brought a letter from his president demanding that Japan open its ports.' },
  { id: 'kanagawa', y: 1854, tone: 'neutral', text: 'Perry came back with more ships. The shogunate has signed a treaty opening Shimoda and Hakodate.' },
  { id: 'ansei', y: 1855, tone: 'bad', fx: 'quake', text: 'The Ansei earthquake struck Edo at night. Fires broke out everywhere; more than seven thousand people are dead.' },
  { id: 'cholera', y: 1858, tone: 'bad', fx: 'cholera', text: 'Cholera has come to Edo with the foreign ships. They call it korori — “drop dead quickly”.' },
  { id: 'sakurada', y: 1860, tone: 'bad', text: 'The great councillor Ii Naosuke, who signed the treaties, has been cut down in the snow outside the Sakurada gate of the castle.' },
  { id: 'eejanaika', y: 1867, tone: 'neutral', text: 'Paper charms are falling from the sky, people say, and crowds are dancing through the streets singing “Ee ja nai ka — why not?” The shogun has handed his power back to the Emperor.' },
  { id: 'tokyo', y: 1868, tone: 'neutral', fx: 'meiji', text: 'Saigō Takamori and Katsu Kaishū have agreed: Edo has surrendered without a fight. The Emperor is coming to live in the castle, and the city has a new name: Tokyo, the eastern capital.' },
  { id: 'railway', y: 1872, tone: 'good', text: 'A railway now runs from Shinbashi to Yokohama. The Emperor rode on the first train.' },
  { id: 'swords', y: 1876, tone: 'bad', fx: 'swords', text: 'Samurai may no longer wear swords in public, and the last rice stipends have been turned into government bonds.' },
  { id: 'satsuma', y: 1877, tone: 'bad', text: 'Saigō Takamori has rebelled in Satsuma with samurai who hate the new world. The government’s conscript army has crushed them.' },
];

export interface EdoTrade { id: string; name: string; desc: string; pay: number; who: 'men' | 'women' | 'any'; min?: number }
/** Yearly earnings in ryō for an ordinary practitioner. */
export const EDO_TRADES: EdoTrade[] = [
  { id: 'farmer', name: 'Farmer', pay: 3, who: 'any', desc: 'Rice in the paddies, vegetables for the Edo markets, and half the harvest to the lord.' },
  { id: 'carpenter', name: 'Carpenter', pay: 5, who: 'men', desc: 'Edo burns down every few years, so there is always work.' },
  { id: 'weaver', name: 'Weaver', pay: 4.5, who: 'any', desc: 'Cotton and silk on the loom at home, sold through a wholesaler.' },
  { id: 'dyer', name: 'Indigo dyer', pay: 4.5, who: 'any', desc: 'Indigo vats and long strips of cloth drying in the wind.' },
  { id: 'teacher', name: 'Terakoya teacher', pay: 4, who: 'any', min: 50, desc: 'Reading, writing and the abacus for the children of the ward, in your own front room.' },
  { id: 'swordsmith', name: 'Swordsmith', pay: 7, who: 'men', min: 45, desc: 'Folding steel a thousand times — for a peaceful country that still wears swords.' },
  { id: 'soba', name: 'Soba stall keeper', pay: 4.5, who: 'any', desc: 'Buckwheat noodles from a stall carried on a pole, late into the night.' },
  { id: 'bathhouse', name: 'Bathhouse keeper', pay: 8, who: 'any', desc: 'The whole ward comes to your bath every evening, and all the gossip with it.' },
  { id: 'inn', name: 'Innkeeper', pay: 8, who: 'any', desc: 'Rooms for travellers on the Tōkaidō and for country people come to see the city.' },
  { id: 'publisher', name: 'Print publisher', pay: 10, who: 'any', min: 50, desc: 'Woodblock prints of actors and beauties, guidebooks and comic novels — and the censor to keep happy.' },
  { id: 'brewer', name: 'Sake brewer', pay: 15, who: 'men', desc: 'Rice, water and koji, brewed in the cold months.' },
  { id: 'ricebroker', name: 'Rice broker', pay: 25, who: 'men', min: 50, desc: 'You turn samurai stipends into cash — and lend them money against next year’s.' },
  { id: 'physician', name: 'Physician', pay: 9, who: 'any', min: 55, desc: 'Chinese herbs and acupuncture — and, for the bold, the Dutch learning.' },
];
export const EDO_TRADE_BY_ID: Record<string, EdoTrade> = Object.fromEntries(EDO_TRADES.map((t) => [t.id, t]));

export interface EdoRank { id: string; title: string; pay: number; standing: number; smarts?: number }
export const EDO_SERVICE: EdoRank[] = [
  { id: 'gokenin', title: 'Retainer of the shogun (gokenin)', pay: 2, standing: 0 },
  { id: 'hatamoto', title: 'Bannerman (hatamoto)', pay: 30, standing: 30, smarts: 50 },
  { id: 'bugyo', title: 'Town magistrate of Edo', pay: 300, standing: 55, smarts: 60 },
  { id: 'wakadoshiyori', title: 'Junior councillor', pay: 1000, standing: 75, smarts: 66 },
];
export const EDO_HOUSE: EdoRank[] = [
  { id: 'detchi', title: 'Apprentice (detchi)', pay: 0, standing: 0 },
  { id: 'tedai', title: 'Clerk (tedai)', pay: 3, standing: 15 },
  { id: 'banto', title: 'Head clerk (bantō)', pay: 12, standing: 35, smarts: 50 },
  { id: 'master', title: 'Master of a great house', pay: 120, standing: 60, smarts: 55 },
];
export const EDO_STAGE: EdoRank[] = [
  { id: 'bit', title: 'Bit player', pay: 3, standing: 0 },
  { id: 'actor', title: 'Kabuki actor', pay: 10, standing: 15 },
  { id: 'star', title: 'Star of the stage', pay: 60, standing: 40 },
  { id: 'senryo', title: 'Thousand-ryō actor', pay: 1000, standing: 65 },
];

/** A rice field: about 1.2 ryō a year after the lord’s half; about 12 to buy. */
export const LAND_YIELD = 1.2;
export const LAND_PRICE = 12;
export const ISE_COST = 2;
export const WARDS = ['Nihonbashi', 'Kanda', 'Asakusa', 'Fukagawa', 'Shitaya', 'Honjo', 'Shiba'];
export const SAMURAI_QUARTER = 'the samurai quarter at Banchō';
export const FARM_VILLAGE = 'a village at Nerima';
