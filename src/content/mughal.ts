// Agra from 1600: the capital of the Great Mughal, Akbar, in the forty-fifth year
// of his reign. An empire of peasants who paid a third of every harvest, artisans
// in the imperial workshops, merchants with agents from Surat to Dhaka, scribes
// who kept the empire's Persian accounts, and nobles ranked by the number of
// horsemen they commanded. Ahead: Jahangir's chain of justice, the Taj Mahal and
// the Peacock Throne, the new city at Delhi, the war of succession, Aurangzeb's
// fifty years, the Marathas, Nadir Shah, the East India Company, and the rising of
// 1857, which ended the dynasty. Money: silver rupees of forty copper dams. A
// weaver earned about fifty rupees a year in 1600.

export const RUP = (n: number): number => Math.round(n * 100);
export const MG_START = 1600;
export const MG_C = 'agra1600';
export const DELHI = 'Delhi';
export const VILLAGE = 'a village near Agra';

export type MgClass = 'peasant' | 'artisan' | 'merchant' | 'scholar' | 'noble';
export const MG_CLASS_NAME: Record<MgClass, string> = {
  peasant: 'A peasant family — ryots of a village near Agra, ten bighas of wheat, cotton and indigo, and a third of every harvest for the Emperor’s revenue',
  artisan: 'An artisan family — weavers in a lane behind the Kinari Bazaar, with a pit loom in the courtyard',
  merchant: 'A merchant family — cloth and indigo, a shop in the bazaar, and agents in Surat',
  scholar: 'A family of the pen — scribes and scholars, Persian letters and the empire’s accounts',
  noble: 'A noble family — your father holds a mansab, rides in the Emperor’s train, and keeps a mansion on the Yamuna',
};
export type MgFaith = 'sunni' | 'shia' | 'hindu' | 'jain';
export const MG_FAITH_NAME: Record<MgFaith, string> = { sunni: 'Sunni Muslim', shia: 'Shia Muslim (an Irani family from Persia)', hindu: 'Hindu', jain: 'Jain' };
export const muslim = (f: MgFaith): boolean => f === 'sunni' || f === 'shia';

export const RULERS: { name: string; from: number }[] = [
  { name: 'the Emperor Akbar', from: 1556 }, { name: 'the Emperor Jahangir', from: 1605 }, { name: 'the Emperor Shah Jahan', from: 1628 }, { name: 'the Emperor Aurangzeb Alamgir', from: 1658 },
  { name: 'the Emperor Bahadur Shah', from: 1707 }, { name: 'the Emperor Farrukhsiyar', from: 1713 }, { name: 'the Emperor Muhammad Shah', from: 1719 }, { name: 'the Emperor Ahmad Shah', from: 1748 },
  { name: 'the Emperor Alamgir II', from: 1754 }, { name: 'the Emperor Shah Alam II', from: 1759 }, { name: 'the Emperor Akbar II', from: 1806 }, { name: 'the Emperor Bahadur Shah Zafar', from: 1837 },
  { name: 'Queen Victoria', from: 1858 },
];
export function rulerOf(y: number): string { let n = RULERS[0]!.name; for (const p of RULERS) if (y >= p.from) n = p.name; return n; }

export type MgFx = 'war' | 'chain' | 'plague' | 'famine' | 'taj' | 'capital' | 'illness' | 'samugarh' | 'jizya' | 'deccan' | 'deccanend' | 'jizyaend' | 'nadir' | 'company' | 'british' | 'rising' | 'reckoning';
export interface MgChronicle { id: string; y: number; text: string; tone: 'good' | 'bad' | 'neutral'; fx?: MgFx }
export const MG_CHRONICLE: MgChronicle[] = [
  { id: 'ahmadnagar', y: 1600, tone: 'neutral', fx: 'war', text: 'Akbar’s armies have taken Ahmadnagar in the Deccan. Its defender, the queen-regent Chand Bibi, is dead — killed, some say, by her own men.' },
  { id: 'company', y: 1601, tone: 'neutral', text: 'News by way of Surat: the merchants of London have been granted a charter for an East India Company.' },
  { id: 'akbar', y: 1605, tone: 'neutral', fx: 'chain', text: 'The Emperor Akbar is dead, after forty-nine years on the throne. Prince Salim reigns as Jahangir, “World-Seizer”. He has hung a golden chain with sixty bells from the Agra fort down to the riverbank: anyone with a grievance may ring it.' },
  { id: 'arjan', y: 1606, tone: 'bad', text: 'Guru Arjan, the fifth Guru of the Sikhs, has died in Lahore in the Emperor’s custody, for blessing the rebel prince Khusrau.' },
  { id: 'hawkins', y: 1609, tone: 'neutral', text: 'An English sea captain named Hawkins has come to court. He speaks Turkish, drinks with the Emperor, and has been given a wife and a mansab of four hundred.' },
  { id: 'nurjahan', y: 1611, tone: 'neutral', text: 'The Emperor has married Mehrunnisa, a Persian widow of thirty-four, and named her Nur Jahan, “Light of the World”. Her father is chief minister, her brother a great noble. Before long, the coins will bear her name.' },
  { id: 'mewar', y: 1615, tone: 'good', text: 'Rana Amar Singh of Mewar has submitted to Prince Khurram, after years of war in the hills. His son has been received at court with honour.' },
  { id: 'plague', y: 1616, tone: 'bad', fx: 'plague', text: 'Plague: first the rats die, then the people. It came out of the Punjab, and now it is in Agra.' },
  { id: 'roe', y: 1616, tone: 'neutral', text: 'Sir Thomas Roe, the King of England’s ambassador, showed the Emperor an English miniature and boasted that nobody in India could paint like it. By morning the court painters had made five copies, and he could not tell which was his own.' },
  { id: 'kandahar1622', y: 1622, tone: 'bad', text: 'The Shah of Persia has taken Kandahar. Prince Khurram has refused to march against him, and is in rebellion against his father.' },
  { id: 'jahangir', y: 1627, tone: 'neutral', text: 'The Emperor Jahangir has died on the road back from Kashmir.' },
  { id: 'shahjahan', y: 1628, tone: 'neutral', text: 'Prince Khurram has taken the throne as Shah Jahan, “King of the World”. His brother and his nephews are dead.' },
  { id: 'famine', y: 1630, tone: 'bad', fx: 'famine', text: 'Famine in the Deccan and Gujarat: no rain for two years. The Dutch at Surat write that the streets are full of the dead, and that parents are selling their children for a little grain.' },
  { id: 'mumtaz', y: 1631, tone: 'bad', text: 'The Empress Mumtaz Mahal has died at Burhanpur, giving birth to her fourteenth child. They say the Emperor’s beard turned white with grief.' },
  { id: 'taj', y: 1632, tone: 'neutral', fx: 'taj', text: 'Work has begun on her tomb by the river at Agra: twenty thousand workers, white marble from Makrana, jasper from the Punjab, jade from China, lapis from Badakhshan. It will be called the Taj Mahal.' },
  { id: 'peacock', y: 1635, tone: 'neutral', text: 'The Peacock Throne is finished after seven years: gold, rubies, emeralds and pearls, and two jewelled peacocks above the Emperor’s head.' },
  { id: 'foundation', y: 1639, tone: 'neutral', text: 'The foundation of a new city has been laid at Delhi: Shahjahanabad, with a fort of red sandstone on the Yamuna.' },
  { id: 'balkh', y: 1646, tone: 'neutral', fx: 'war', text: 'The Emperor’s armies have crossed the Hindu Kush to win back Balkh and Samarkand, the homeland of his ancestors.' },
  { id: 'redfort', y: 1648, tone: 'neutral', fx: 'capital', text: 'The Emperor has entered the Red Fort of Shahjahanabad by boat. The court has moved to Delhi, and half of Agra is following it.' },
  { id: 'kandahar', y: 1649, tone: 'bad', fx: 'war', text: 'Kandahar has fallen to the Persians again. Three times the Mughal armies will besiege it, and three times they will fail.' },
  { id: 'tajdone', y: 1653, tone: 'good', text: 'The Taj Mahal is finished, with its gardens, its mosque and its guest house. People come from all over Hindustan to see it.' },
  { id: 'jamamasjid', y: 1656, tone: 'good', text: 'The Jama Masjid of Shahjahanabad is finished: the greatest mosque in Hindustan, on a rock above the Chandni Chowk.' },
  { id: 'illness', y: 1657, tone: 'bad', fx: 'illness', text: 'The Emperor is ill — dying, some say. His four sons are raising armies: Dara Shikoh at court, Shuja in Bengal, Aurangzeb in the Deccan, Murad in Gujarat. Every noble must choose.' },
  { id: 'samugarh', y: 1658, tone: 'neutral', fx: 'samugarh', text: 'At Samugarh, near Agra, Aurangzeb has beaten Dara Shikoh. Shah Jahan is a prisoner in the Agra fort, with a view of the Taj Mahal. Aurangzeb has crowned himself Alamgir, “Seizer of the World”.' },
  { id: 'dara', y: 1659, tone: 'bad', text: 'Dara Shikoh, who translated the Upanishads into Persian, has been paraded through Delhi on a filthy elephant and put to death as a heretic.' },
  { id: 'shivaji', y: 1666, tone: 'neutral', text: 'Shah Jahan has died in the Agra fort. And Shivaji, the Maratha chief, came to court at Agra, was kept under guard — and escaped in a basket of sweets.' },
  { id: 'temples', y: 1669, tone: 'bad', text: 'By the Emperor’s order, temples are being pulled down — the Vishwanath temple at Benares among them. Music is no longer played at court.' },
  { id: 'teghbahadur', y: 1675, tone: 'bad', text: 'Guru Tegh Bahadur, the ninth Guru of the Sikhs, has been beheaded in the Chandni Chowk for refusing to give up his faith.' },
  { id: 'jizya', y: 1679, tone: 'bad', fx: 'jizya', text: 'The Emperor has brought back the jizya, the poll tax on non-Muslims that Akbar abolished a century ago. When Hindus crowded the road to the Friday prayers to beg him to relent, elephants were driven through them. He no longer shows himself at the jharokha window.' },
  { id: 'deccan', y: 1681, tone: 'neutral', fx: 'deccan', text: 'The Emperor has gone south to the Deccan with the court and the whole army, to finish the Marathas and the sultans of Bijapur and Golconda. He will never come back north.' },
  { id: 'golconda', y: 1687, tone: 'neutral', text: 'Golconda, the kingdom of diamonds, has fallen after an eight-month siege — opened, in the end, by a bribed gatekeeper.' },
  { id: 'sambhaji', y: 1689, tone: 'neutral', text: 'The Maratha king Sambhaji has been captured and put to death. The Marathas have not surrendered; they are fighting on from the hill forts.' },
  { id: 'calcutta', y: 1690, tone: 'neutral', text: 'The English have founded a trading post in Bengal, on the Hughli river: Calcutta.' },
  { id: 'ganjisawai', y: 1695, tone: 'bad', text: 'The English pirate Henry Every has taken the Ganj-i-Sawai, the Emperor’s own pilgrim ship, on her way home from Mecca. The Emperor has seized the English at Surat until their Company pays.' },
  { id: 'aurangzeb', y: 1707, tone: 'neutral', fx: 'deccanend', text: 'The Emperor Aurangzeb has died at Ahmadnagar, aged eighty-eight, after twenty-six years at war in the Deccan. He asked for a plain grave, paid for with caps he had sewn himself. His sons are fighting for the throne.' },
  { id: 'sayyids', y: 1713, tone: 'neutral', text: 'The Sayyid brothers have put Farrukhsiyar on the throne. They are the real masters now.' },
  { id: 'farman', y: 1717, tone: 'neutral', text: 'The Emperor has given the English Company the right to trade in Bengal free of customs, for three thousand rupees a year.' },
  { id: 'rangila', y: 1720, tone: 'good', fx: 'jizyaend', text: 'The young Emperor Muhammad Shah has broken the Sayyid brothers, and the jizya is abolished for good. The court is full of music and poetry again; they call him Rangila, “the Colourful”.' },
  { id: 'nizam', y: 1724, tone: 'neutral', text: 'The Nizam-ul-Mulk has gone south and made the Deccan his own kingdom, Hyderabad. Awadh and Bengal are going the same way.' },
  { id: 'bajirao', y: 1737, tone: 'bad', text: 'The Maratha general Baji Rao has raided to the very gates of Delhi.' },
  { id: 'nadir', y: 1739, tone: 'bad', fx: 'nadir', text: 'Nadir Shah of Persia has beaten the Mughal army at Karnal and entered Delhi. When a rumour of his death set off a riot, he drew his sword in the Sunehri Masjid and ordered a massacre: tens of thousands dead in a day. He has gone home with the Peacock Throne and the Koh-i-Noor.' },
  { id: 'plassey', y: 1757, tone: 'bad', text: 'Ahmad Shah Abdali’s Afghans have sacked Delhi and Mathura. And far away in Bengal, at Plassey, the English Company’s army under Clive has beaten the Nawab.' },
  { id: 'panipat', y: 1761, tone: 'bad', text: 'At Panipat, Abdali’s Afghans have destroyed the Maratha army. A hundred thousand dead in a day.' },
  { id: 'buxar', y: 1764, tone: 'bad', fx: 'war', text: 'The Emperor Shah Alam, with the Nawabs of Bengal and Awadh, has marched against the English Company.' },
  { id: 'diwani', y: 1765, tone: 'neutral', fx: 'company', text: 'Beaten at Buxar, the Emperor has granted the East India Company the diwani of Bengal, Bihar and Orissa: the right to collect their revenues. The Company is a ruler now, and it is recruiting sepoys.' },
  { id: 'bengalfamine', y: 1770, tone: 'bad', text: 'Famine in Bengal: a third of the people are dead, and the Company’s collectors still took the revenue.' },
  { id: 'shahalam', y: 1772, tone: 'neutral', text: 'Shah Alam has come home to Delhi under Maratha protection, after twelve years in exile.' },
  { id: 'ghulamqadir', y: 1788, tone: 'bad', text: 'The Rohilla chief Ghulam Qadir seized the Red Fort, dug up the floors for treasure, and blinded the old Emperor. The Marathas have taken Delhi back and put Ghulam Qadir to death.' },
  { id: 'lake', y: 1803, tone: 'neutral', fx: 'british', text: 'General Lake’s army has beaten the Marathas outside Delhi. The blind Emperor is a pensioner of the East India Company now, and the British Resident rules the city.' },
  { id: 'persian', y: 1835, tone: 'neutral', text: 'The Company has made English, not Persian, the language of government. The new rupee bears the head of the King of England.' },
  { id: 'zafar', y: 1837, tone: 'neutral', text: 'Bahadur Shah Zafar is Emperor: a poet of sixty-two, with a pension from the Company and a court of poets. Ghalib and Zauq read at the mushairas in the Red Fort.' },
  { id: 'rising', y: 1857, tone: 'neutral', fx: 'rising', text: 'May 11th: sepoys from Meerut have ridden into Delhi, killed the English they could find, and proclaimed the old Emperor ruler of Hindustan. A British army is camped on the Ridge above the city.' },
  { id: 'reckoning', y: 1858, tone: 'bad', fx: 'reckoning', text: 'Delhi fell last September, street by street. The city has been looted and emptied, and rebels are being hanged in the Chandni Chowk. The Emperor’s sons were shot at the Delhi Gate; the old Emperor has been tried and sent into exile in Rangoon. The Mughal empire is over. The East India Company is abolished, and India belongs to Queen Victoria.' },
];

export interface MgWar { id: string; from: number; to: number; name: string; where: string; card: string; won: boolean; side: 'mughal' | 'company' | 'both'; deadly?: number }
export const MG_WARS: MgWar[] = [
  { id: 'ahmadnagar', from: 1600, to: 1601, name: 'The conquest of the Deccan', where: 'Ahmadnagar', card: 'ahmadnagar', won: true, side: 'mughal' },
  { id: 'mewar', from: 1613, to: 1615, name: 'The war with Mewar', where: 'the Aravalli hills', card: 'mewar', won: true, side: 'mughal' },
  { id: 'balkh', from: 1646, to: 1647, name: 'The Central Asian campaign', where: 'Balkh', card: 'balkh', won: false, side: 'mughal', deadly: 1.5 },
  { id: 'kandahar', from: 1649, to: 1653, name: 'The Kandahar sieges', where: 'Kandahar', card: 'kandahar', won: false, side: 'mughal' },
  { id: 'samugarh', from: 1658, to: 1658, name: 'The war of succession', where: 'Samugarh', card: 'samugarh', won: true, side: 'mughal', deadly: 1.5 },
  { id: 'bijapur', from: 1685, to: 1686, name: 'The Deccan wars', where: 'Bijapur', card: 'bijapur', won: true, side: 'mughal' },
  { id: 'golconda', from: 1687, to: 1687, name: 'The Deccan wars', where: 'Golconda', card: 'golconda', won: true, side: 'mughal' },
  { id: 'forts', from: 1688, to: 1707, name: 'The Maratha wars', where: 'the hill forts of the Deccan', card: 'forts', won: false, side: 'mughal' },
  { id: 'karnal', from: 1739, to: 1739, name: 'Nadir Shah’s invasion', where: 'Karnal', card: 'karnal', won: false, side: 'mughal', deadly: 2 },
  { id: 'buxar', from: 1764, to: 1764, name: 'The war with the Company', where: 'Buxar', card: 'buxar', won: false, side: 'mughal', deadly: 1.5 },
  { id: 'laswari', from: 1803, to: 1803, name: 'The Maratha war', where: 'Laswari', card: 'laswari', won: true, side: 'company', deadly: 1.5 },
  { id: 'kabul', from: 1839, to: 1842, name: 'The Afghan war', where: 'Kabul', card: 'kabul', won: false, side: 'company', deadly: 2 },
  { id: 'sobraon', from: 1845, to: 1846, name: 'The first Sikh war', where: 'Sobraon', card: 'sobraon', won: true, side: 'company', deadly: 1.5 },
  { id: 'chillianwala', from: 1848, to: 1849, name: 'The second Sikh war', where: 'Chillianwala', card: 'chillianwala', won: true, side: 'company', deadly: 1.5 },
  { id: 'delhi', from: 1857, to: 1857, name: 'The rising of 1857', where: 'the walls of Delhi', card: 'delhi', won: false, side: 'both', deadly: 2 },
];
export function mgWarIn(y: number, side: 'mughal' | 'company'): MgWar | undefined { return MG_WARS.find((w) => y >= w.from && y <= w.to && (w.side === side || w.side === 'both')); }

export interface MgTrade { id: string; name: string; desc: string; pay: number; who: 'men' | 'women' | 'any'; min?: number; from?: number; until?: number; learned?: boolean; persian?: boolean; port?: boolean; village?: boolean; cls?: MgClass; kind?: 'karkhana' | 'kafila' }
/** Yearly earnings in rupees at the prices of 1600 (for servants, counting their food). */
export const MG_TRADES: MgTrade[] = [
  { id: 'farmer', name: 'Peasant farmer', pay: 12, who: 'any', village: true, desc: 'Wheat and barley in the cold season, millet, cotton and indigo in the rains — and a third of it for the revenue.' },
  { id: 'weaver', name: 'Weaver', pay: 50, who: 'any', kind: 'karkhana', desc: 'Fine cottons and muslins on a pit loom, for the bazaar or the imperial workshops.' },
  { id: 'mason', name: 'Stonemason', pay: 50, who: 'men', kind: 'karkhana', desc: 'Red sandstone and white marble: the Emperors are always building.' },
  { id: 'inlayer', name: 'Inlayer of marble', pay: 70, who: 'men', min: 50, from: 1620, kind: 'karkhana', desc: 'Pietra dura: cornelian, jade and lapis cut to the shape of a petal and set into white marble, a flower at a time.' },
  { id: 'embroiderer', name: 'Zardozi embroiderer', pay: 45, who: 'any', kind: 'karkhana', desc: 'Gold and silver thread on velvet and silk, for the court and the great houses.' },
  { id: 'spinner', name: 'Spinner', pay: 15, who: 'women', desc: 'A wheel in the courtyard and cotton from the bazaar.' },
  { id: 'potter', name: 'Potter', pay: 30, who: 'men', desc: 'Water jars, lamps and cooking pots, on a wheel turned with a stick.' },
  { id: 'bhishti', name: 'Water-carrier', pay: 25, who: 'men', desc: 'A goatskin of river water on your back, for the houses, the gardens and the dusty streets.' },
  { id: 'kahar', name: 'Palanquin bearer', pay: 25, who: 'men', desc: 'Four men, two poles, and a lady behind curtains who must not be seen.' },
  { id: 'cook', name: 'Cook in a great household', pay: 35, who: 'any', desc: 'Pulao, kebabs and sweets for a nobleman’s table.' },
  { id: 'servant', name: 'Servant in a great household', pay: 28, who: 'any', desc: 'One of a nobleman’s hundred servants: fan-pullers, sweepers, grooms and maids.' },
  { id: 'dai', name: 'Midwife', pay: 40, who: 'women', min: 40, desc: 'Every birth in the mohalla — and the secrets of every house.' },
  { id: 'musician', name: 'Musician', pay: 50, who: 'any', min: 40, desc: 'Ragas at weddings, festivals and the houses of the great.' },
  { id: 'trader', name: 'Merchant', pay: 250, who: 'men', kind: 'kafila', desc: 'Cloth, indigo and saltpetre bought up-country and sent by caravan to Surat.' },
  { id: 'jeweller', name: 'Jeweller', pay: 200, who: 'men', min: 50, kind: 'kafila', desc: 'Diamonds from Golconda, pearls from the Gulf, and nobles who pay late.' },
  { id: 'sarraf', name: 'Banker (sarraf)', pay: 400, who: 'men', min: 55, cls: 'merchant', kind: 'kafila', desc: 'Hundis — bills of exchange honoured from Kabul to Dhaka — moneychanging, and loans to the nobility.' },
  { id: 'painter', name: 'Painter in the imperial atelier', pay: 120, who: 'men', min: 55, until: 1680, kind: 'karkhana', desc: 'Squirrel-hair brushes, ground lapis and gold: portraits, hunts and birds for the Emperor’s albums.' },
  { id: 'calligrapher', name: 'Calligrapher', pay: 100, who: 'men', min: 55, persian: true, desc: 'Nastaliq for books, firmans and the inscriptions on tombs.' },
  { id: 'munshi', name: 'Scribe (munshi)', pay: 90, who: 'men', min: 50, persian: true, desc: 'Letters, petitions and accounts in Persian, for whoever will pay.' },
  { id: 'teacher', name: 'Teacher', pay: 60, who: 'men', min: 50, persian: true, desc: 'A maktab or a pathshala: the alphabet, sums and verses learned by heart.' },
  { id: 'hakim', name: 'Physician', pay: 350, who: 'men', min: 60, learned: true, desc: 'A hakim of the Greek medicine, or a vaid of the Ayurveda: the pulse, the humours, and a pharmacy of herbs.' },
  { id: 'dalal', name: 'Broker to the European factories', pay: 300, who: 'men', min: 50, port: true, desc: 'Surat: the English, the Dutch and the French buy through brokers, and the brokers take their share.' },
];
export const MG_TRADE_BY_ID: Record<string, MgTrade> = Object.fromEntries(MG_TRADES.map((t) => [t.id, t]));

export interface MgRank { id: string; title: string; pay: number; standing: number; smarts?: number }
export type MgTrack = 'army' | 'pen' | 'qazi' | 'sepoy';
export const MG_TRACKS: Record<MgTrack, MgRank[]> = {
  army: [
    { id: 'piyada', title: 'Foot soldier', pay: 30, standing: 0 },
    { id: 'barqandaz', title: 'Musketeer', pay: 45, standing: 10 },
    { id: 'ahadi', title: 'Trooper of the Emperor’s horse', pay: 150, standing: 25 },
    { id: 'm100', title: 'Mansabdar of 100', pay: 1200, standing: 35, smarts: 45 },
    { id: 'm500', title: 'Mansabdar of 500', pay: 4000, standing: 50, smarts: 50 },
    { id: 'm1000', title: 'Mansabdar of 1,000', pay: 9000, standing: 65, smarts: 52 },
    { id: 'm5000', title: 'Mansabdar of 5,000', pay: 40000, standing: 85, smarts: 55 },
  ],
  pen: [
    { id: 'clerk', title: 'Clerk in the imperial offices', pay: 100, standing: 0 },
    { id: 'waqianavis', title: 'News-writer', pay: 300, standing: 25, smarts: 50 },
    { id: 'mirmunshi', title: 'Mir Munshi, head of the chancery', pay: 2000, standing: 45, smarts: 55 },
    { id: 'diwan', title: 'Diwan of a province', pay: 8000, standing: 65, smarts: 58 },
    { id: 'wazir', title: 'Wazir of the empire', pay: 50000, standing: 88, smarts: 62 },
  ],
  qazi: [
    { id: 'mufti', title: 'Mufti', pay: 200, standing: 0 },
    { id: 'qazi', title: 'Qazi of the city', pay: 1200, standing: 40, smarts: 55 },
    { id: 'sadr', title: 'Chief Qazi of the empire', pay: 6000, standing: 70, smarts: 60 },
  ],
  sepoy: [
    { id: 'sepoy', title: 'Sepoy', pay: 85, standing: 0 },
    { id: 'naik', title: 'Naik', pay: 110, standing: 15 },
    { id: 'havildar', title: 'Havildar', pay: 170, standing: 30 },
    { id: 'subedar', title: 'Subedar', pay: 800, standing: 50, smarts: 45 },
    { id: 'subedarmajor', title: 'Subedar-major', pay: 1200, standing: 65, smarts: 48 },
  ],
};

/** Prices against 1600: the silver of the Americas, then the troubles of the eighteenth century. */
export function priceLevel(y: number): number {
  if (y < 1620) return 1;
  if (y < 1660) return 1.25;
  if (y < 1710) return 1.5;
  if (y < 1760) return 1.8;
  if (y < 1800) return 2.2;
  return 2.5;
}
/** A bigha of land: about a rupee and a half a year clear, after the revenue. */
export const LAND_YIELD = 1.5;
export const KEEP_ADULT = 14;
export const PASSAGE = 15;
export const MADRASA = 30;
export const HAJJ = 300;
