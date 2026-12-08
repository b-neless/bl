// Heian-kyō from AD 990: the capital of peace and tranquillity, laid out like a
// chessboard, in the reign of the boy emperor Ichijō, with the Fujiwara regents
// behind the blinds. Ahead: the salons of Empress Teishi and Empress Shōshi, the
// epidemic of 995, the rise of Michinaga, The Pillow Book and The Tale of Genji, the
// Jurchen pirates, the risings in the east and the wars in the north, the Latter Day
// of the Law in 1052, the Phoenix Hall, an emperor without a Fujiwara mother, and the
// retired emperors. Money: rice — a hundred shō to the koku — and bolts of silk.

export const KK = (n: number): number => Math.round(n * 100);
export const HN_START = 990;
export const HN_C = 'heian990';
export const SAKYO = 'the Left Capital';
export const UKYO = 'the Right Capital';
export const PROVINCE = 'a province in the east';
export const ESTATE = 'an estate near the capital';

export type HnClass = 'kuge' | 'zuryo' | 'bushi' | 'artisan' | 'farmer';
export const HN_CLASS_NAME: Record<HnClass, string> = {
  kuge: 'A noble family of the Fujiwara — a mansion with a garden and a pond, ranks at court, and cousins who are regents',
  zuryo: 'A family of the middle rank — scholars and provincial governors, rich when the appointments go well, and clever daughters',
  bushi: 'A warrior family of the eastern provinces — horses, bows, and service to the Minamoto',
  artisan: 'A craftsman’s family of the capital — lacquer, paper, dyeing and fans, for the nobles of the Left Capital',
  farmer: 'A farming family on a noble’s estate — rice, taxes in silk and labour, and the capital a day’s walk away',
};
export type HnFaith = 'tendai' | 'shingon' | 'pureland' | 'kami';
export const HN_FAITH_NAME: Record<HnFaith, string> = { tendai: 'Tendai, of Mount Hiei', shingon: 'Shingon, the secret teachings', pureland: 'the Pure Land of Amida', kami: 'the kami of the shrines' };

export const RULERS: { name: string; from: number }[] = [
  { name: 'Emperor Ichijō, with Fujiwara no Michitaka as regent', from: 990 }, { name: 'Emperor Ichijō, with Fujiwara no Michinaga', from: 995 },
  { name: 'Emperor Sanjō, with Michinaga', from: 1011 }, { name: 'Emperor Go-Ichijō, with Michinaga and Yorimichi', from: 1016 },
  { name: 'Emperor Go-Suzaku, with Yorimichi as regent', from: 1036 }, { name: 'Emperor Go-Reizei, with Yorimichi as regent', from: 1045 },
  { name: 'Emperor Go-Sanjō', from: 1068 }, { name: 'Emperor Shirakawa', from: 1073 }, { name: 'the Retired Emperor Shirakawa', from: 1086 },
];
export function rulerOf(y: number): string { let n = RULERS[0]!.name; for (const p of RULERS) if (y >= p.from) n = p.name; return n; }

export type HnFx = 'epidemic' | 'fire' | 'pillow' | 'genji' | 'toi' | 'mappo' | 'byodoin' | 'insei' | 'monks';
export interface HnChronicle { id: string; y: number; text: string; tone: 'good' | 'bad' | 'neutral'; fx?: HnFx }
export const HN_CHRONICLE: HnChronicle[] = [
  { id: 'teishi', y: 990, tone: 'neutral', text: 'The Emperor Ichijō, who is ten, has been given a bride: Teishi, daughter of the regent Fujiwara no Michitaka. Her father is now the most powerful man in the land.' },
  { id: 'shonagon', y: 993, tone: 'neutral', fx: 'pillow', text: 'A new lady-in-waiting in the Empress Teishi’s salon: the daughter of the poet Kiyohara no Motosuke, sharp-tongued, who knows her Chinese poems. They call her Sei Shōnagon.' },
  { id: 'epidemic', y: 994, tone: 'bad', fx: 'epidemic', text: 'A pestilence in the capital: bodies in the streets and along the riverbed, and half the great nobles ill.' },
  { id: 'regents', y: 995, tone: 'bad', fx: 'epidemic', text: 'The regent Michitaka is dead of drink and the fever. His brother Michikane was regent for seven days, and died too. Now their younger brother, Michinaga, holds the Emperor’s ear.' },
  { id: 'korechika', y: 996, tone: 'neutral', text: 'Michitaka’s son Korechika, who thought he would be regent, shot an arrow at a retired emperor’s sleeve over a woman. He has been exiled to Kyushu, and the Empress Teishi has cut off her hair.' },
  { id: 'shoshi', y: 999, tone: 'neutral', text: 'Michinaga’s daughter Shōshi, eleven years old, has entered the palace as a consort. Now there are two empresses, and two salons of ladies, and everyone must choose.' },
  { id: 'teishidies', y: 1000, tone: 'bad', text: 'The Empress Teishi has died in childbirth, twenty-four years old. Her ladies have scattered.' },
  { id: 'fire', y: 1005, tone: 'bad', fx: 'fire', text: 'The Imperial Palace has burned again. The Emperor has moved to a mansion of the Fujiwara in the city — as he did last time, and the time before.' },
  { id: 'genji', y: 1008, tone: 'good', fx: 'genji', text: 'Everyone at court is reading a tale by one of the Empress Shōshi’s ladies, the widow they call Murasaki: the shining prince Genji and his loves, chapter after chapter, copied and passed from hand to hand.' },
  { id: 'sanjo', y: 1011, tone: 'neutral', text: 'The Emperor Ichijō has died. The new Emperor, Sanjō, is half-blind, and Michinaga wants him gone.' },
  { id: 'moon', y: 1018, tone: 'neutral', text: 'Michinaga has married a third daughter to an emperor. At the banquet he recited a poem: this world, he said, is his world, like the full moon without a flaw.' },
  { id: 'toi', y: 1019, tone: 'bad', fx: 'toi', text: 'Pirates from the continent — the Toi, Jurchen people — have raided Tsushima, Iki and Kyushu in fifty ships, killing and taking captives. The warriors of Dazaifu drove them off.' },
  { id: 'hojoji', y: 1022, tone: 'good', text: 'Michinaga, who has taken the tonsure, has dedicated a great temple, the Hōjōji, with nine statues of Amida.' },
  { id: 'michinaga', y: 1027, tone: 'neutral', text: 'Michinaga is dead, holding five-coloured threads tied to the hands of Amida, so that the Buddha would lead him to the Pure Land.' },
  { id: 'tadatsune', y: 1028, tone: 'bad', text: 'In the east, Taira no Tadatsune has risen and seized Kazusa and Shimōsa. The court has sent a commander; he cannot catch him.' },
  { id: 'surrender', y: 1031, tone: 'neutral', text: 'Tadatsune has surrendered — to Minamoto no Yorinobu, without a fight. The Minamoto are the masters of the east now.' },
  { id: 'abe', y: 1051, tone: 'bad', text: 'In the far north, the Abe clan will no longer pay the court’s taxes. Minamoto no Yoriyoshi has been sent to bring them to heel.' },
  { id: 'mappo', y: 1052, tone: 'bad', fx: 'mappo', text: 'This year, the monks say, the Latter Day of the Law begins: two thousand years since the Buddha, and now the teaching will decline and no one will reach enlightenment by their own effort. Only Amida can save us.' },
  { id: 'byodoin', y: 1053, tone: 'good', fx: 'byodoin', text: 'The regent Yorimichi has dedicated a hall at Uji to Amida: the Phoenix Hall, gilded, floating on its pond like the Pure Land itself.' },
  { id: 'kuriyagawa', y: 1062, tone: 'neutral', text: 'Yoriyoshi and his son Yoshiie, with Kiyohara allies, have taken the Abe stockade at Kuriyagawa. The heads of the Abe are on their way to the capital.' },
  { id: 'gosanjo', y: 1068, tone: 'neutral', text: 'The new Emperor, Go-Sanjō, is the first in a hundred and seventy years whose mother was not a Fujiwara. He is going to rule himself.' },
  { id: 'insei', y: 1086, tone: 'neutral', fx: 'insei', text: 'The Emperor Shirakawa has abdicated in favour of his little son — and goes on ruling, from his palace as a retired emperor.' },
  { id: 'gosannen', y: 1087, tone: 'neutral', text: 'Minamoto no Yoshiie has taken the Kiyohara stockade at Kanazawa in the north, in the snow. The court calls it a private war, and will not reward his men; he has paid them from his own lands.' },
  { id: 'monks', y: 1095, tone: 'bad', fx: 'monks', text: 'The monks of Mount Hiei have come down into the capital carrying the sacred shrine of Hiyoshi, to frighten the court into banishing a governor. The warriors are guarding the gates.' },
];

export interface HnWar { id: string; from: number; to: number; name: string; where: string; card: string; won: boolean; deadly?: number }
export const HN_WARS: HnWar[] = [
  { id: 'toi', from: 1019, to: 1019, name: 'The Toi invasion', where: 'the coast of Kyushu', card: 'toi', won: true },
  { id: 'tadatsune', from: 1028, to: 1030, name: 'The rising of Taira no Tadatsune', where: 'Kazusa', card: 'tadatsune', won: false },
  { id: 'kawasaki', from: 1057, to: 1057, name: 'The Former Nine Years’ War', where: 'Kawasaki, in the snow', card: 'kawasaki', won: false, deadly: 2 },
  { id: 'kuriyagawa', from: 1062, to: 1062, name: 'The Former Nine Years’ War', where: 'Kuriyagawa', card: 'kuriyagawa', won: true, deadly: 1.5 },
  { id: 'numa', from: 1086, to: 1086, name: 'The Later Three Years’ War', where: 'Numa stockade', card: 'numa', won: false },
  { id: 'kanazawa', from: 1087, to: 1087, name: 'The Later Three Years’ War', where: 'Kanazawa stockade', card: 'kanazawa', won: true, deadly: 1.5 },
];
export function hnWarIn(y: number): HnWar | undefined { return HN_WARS.find((w) => y >= w.from && y <= w.to); }

export interface HnTrade { id: string; name: string; desc: string; pay: number; who: 'men' | 'women' | 'any'; min?: number; letters?: boolean; capital?: boolean; country?: boolean; cls?: HnClass[] }
/** Yearly earnings in koku of rice (a koku feeds a person for a year). */
export const HN_TRADES: HnTrade[] = [
  { id: 'farmer', name: 'Rice farmer', pay: 4, who: 'any', country: true, desc: 'Paddies on a noble’s estate: the planting songs in spring, the harvest, and a share for the estate’s steward.' },
  { id: 'lacquer', name: 'Lacquerer', pay: 6, who: 'men', capital: true, desc: 'Boxes for letters and incense, layer after layer, with gold dust sprinkled in.' },
  { id: 'dyer', name: 'Dyer', pay: 5, who: 'any', capital: true, desc: 'Silk dyed in the forbidden colours for those of rank, and the layered robes for the ladies.' },
  { id: 'paper', name: 'Papermaker', pay: 5, who: 'any', desc: 'Mulberry bark, soaked and beaten and laid in frames — and the coloured papers for love letters.' },
  { id: 'carpenter', name: 'Carpenter', pay: 6, who: 'men', capital: true, desc: 'The mansions and temples, rebuilt after every fire.' },
  { id: 'carter', name: 'Ox-cart driver', pay: 4, who: 'men', capital: true, desc: 'The nobles’ carriages, and the quarrels at the festivals about whose cart stands in front.' },
  { id: 'scribe', name: 'Copyist', pay: 8, who: 'any', letters: true, desc: 'Sutras for merit, poems for collections, and — now — chapters of a tale everyone wants.' },
  { id: 'monk', name: 'Monk of a temple', pay: 6, who: 'men', letters: true, desc: 'Sutras, rites for the sick, and prayers for the nobles who pay for them.' },
  { id: 'onmyoji', name: 'Yin-yang master', pay: 14, who: 'men', letters: true, min: 50, desc: 'Lucky days, forbidden directions, and spirits to be driven out — the court cannot move without you.' },
  { id: 'physician', name: 'Physician', pay: 12, who: 'men', letters: true, min: 50, desc: 'Chinese medicine, moxibustion, and the competition of priests who say it is a spirit.' },
  { id: 'nyobo', name: 'Lady-in-waiting', pay: 10, who: 'women', letters: true, capital: true, cls: ['kuge', 'zuryo'], desc: 'Service in a great lady’s salon: poems, robes, screens, and everyone watching everyone.' },
  { id: 'retainer', name: 'Retainer of a great house', pay: 7, who: 'men', cls: ['bushi', 'zuryo'], desc: 'Guarding a noble’s mansion, his estates, and his tax rice on the road.' },
];
export const HN_TRADE_BY_ID: Record<string, HnTrade> = Object.fromEntries(HN_TRADES.map((t) => [t.id, t]));

export interface HnRank { id: string; title: string; pay: number; standing: number; smarts?: number }
export type HnTrack = 'court' | 'warrior';
export const HN_TRACKS: Record<HnTrack, HnRank[]> = {
  court: [
    { id: 'sixth', title: 'Sixth Rank — a clerk of the Ministry', pay: 8, standing: 0 },
    { id: 'fifth', title: 'Fifth Rank — permitted to wear red', pay: 25, standing: 25, smarts: 45 },
    { id: 'fourth', title: 'Fourth Rank — chamberlain', pay: 60, standing: 40, smarts: 48 },
    { id: 'third', title: 'Third Rank — a senior noble', pay: 200, standing: 58, smarts: 52 },
    { id: 'dainagon', title: 'Major Counsellor', pay: 500, standing: 72, smarts: 54 },
    { id: 'minister', title: 'Minister of the Right', pay: 1200, standing: 85, smarts: 56 },
  ],
  warrior: [
    { id: 'retainer', title: 'Retainer', pay: 6, standing: 0 },
    { id: 'mounted', title: 'Mounted warrior', pay: 12, standing: 12 },
    { id: 'captain', title: 'Captain of the Guards', pay: 40, standing: 30, smarts: 42 },
    { id: 'governor', title: 'Governor of a province', pay: 150, standing: 50, smarts: 46 },
    { id: 'chinjufu', title: 'Pacification General of the North', pay: 400, standing: 70, smarts: 50 },
  ],
};

/** Prices against 990: steady, and dear in the epidemic and famine years. */
export function priceLevel(y: number): number { return y === 994 || y === 995 || y === 1052 ? 1.4 : 1; }
export const KEEP_ADULT = 1.6;
