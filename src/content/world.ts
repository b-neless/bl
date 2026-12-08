// Countries are simplified, labelled game models — not legal or financial advice.
// fx = local currency units per US dollar (approximate, fixed for gameplay).
// wage / price = income and cost-of-living levels relative to the United States.

export interface Country {
  id: string;
  name: string;
  currency: string;
  fx: number;
  wage: number;
  price: number;
  tax: [number, number][]; // [threshold in USD-equivalent, marginal rate]
  tuition: number;          // yearly university tuition in USD-equivalent
  universalHealth: boolean;
  monarchy: boolean;
  driveAge: number;
  drinkAge: number;
  retireAge: number;
  pool: string;
  cities: string[];
  demonym: string;
  /** historical eras: the range of skin tones (0–7), natural hair colours (0–4) and eye colours of people born there without known parents */
  look?: { skin: [number, number]; hair: [number, number]; eyes: number[] };
}

const T_LOW: [number, number][] = [[0, 0], [12000, 0.15], [50000, 0.25], [150000, 0.35]];
const T_MID: [number, number][] = [[0, 0], [12000, 0.2], [45000, 0.32], [120000, 0.42]];
const T_HIGH: [number, number][] = [[0, 0], [10000, 0.25], [40000, 0.4], [90000, 0.52]];
const T_US: [number, number][] = [[0, 0], [14000, 0.12], [50000, 0.22], [100000, 0.24], [190000, 0.32], [580000, 0.37]];

function c(id: string, name: string, demonym: string, currency: string, fx: number, wage: number, price: number,
  tax: [number, number][], tuition: number, universalHealth: boolean, monarchy: boolean, pool: string,
  cities: string, driveAge = 18, drinkAge = 18, retireAge = 65): Country {
  return { id, name, demonym, currency, fx, wage, price, tax, tuition, universalHealth, monarchy, driveAge, drinkAge, retireAge, pool, cities: cities.split(',') };
}

export const COUNTRIES: Country[] = [
  c('us', 'United States', 'American', 'USD', 1, 1, 1, T_US, 26000, false, false, 'anglo', 'New York,Los Angeles,Chicago,Houston,Phoenix,Philadelphia,San Diego,Dallas,Seattle,Denver,Boston,Atlanta,Miami,Nashville,Portland', 16, 21, 67),
  c('gb', 'United Kingdom', 'British', 'GBP', 0.79, 0.82, 0.9, T_MID, 11800, true, true, 'anglo', 'London,Manchester,Birmingham,Leeds,Glasgow,Liverpool,Bristol,Edinburgh,Cardiff,Belfast,Newcastle,Sheffield,Nottingham', 17, 18, 67),
  c('ca', 'Canada', 'Canadian', 'CAD', 1.36, 0.85, 0.88, T_MID, 7000, true, true, 'anglo', 'Toronto,Montreal,Vancouver,Calgary,Edmonton,Ottawa,Winnipeg,Quebec City,Halifax,Victoria', 16, 19, 65),
  c('au', 'Australia', 'Australian', 'AUD', 1.52, 0.9, 0.92, T_MID, 9000, true, true, 'anglo', 'Sydney,Melbourne,Brisbane,Perth,Adelaide,Canberra,Hobart,Darwin,Gold Coast', 17, 18, 67),
  c('nz', 'New Zealand', 'New Zealander', 'NZD', 1.65, 0.75, 0.85, T_MID, 6500, true, true, 'anglo', 'Auckland,Wellington,Christchurch,Hamilton,Dunedin,Tauranga', 16, 18, 65),
  c('ie', 'Ireland', 'Irish', 'EUR', 0.92, 0.88, 0.95, T_MID, 3300, true, false, 'anglo', 'Dublin,Cork,Galway,Limerick,Waterford,Kilkenny', 17, 18, 66),
  c('fr', 'France', 'French', 'EUR', 0.92, 0.72, 0.82, T_HIGH, 300, true, false, 'french', 'Paris,Marseille,Lyon,Toulouse,Nice,Nantes,Strasbourg,Bordeaux,Lille,Montpellier', 18, 18, 64),
  c('de', 'Germany', 'German', 'EUR', 0.92, 0.8, 0.8, T_HIGH, 0, true, false, 'german', 'Berlin,Hamburg,Munich,Cologne,Frankfurt,Stuttgart,Dusseldorf,Leipzig,Dresden,Hanover', 18, 16, 67),
  c('nl', 'Netherlands', 'Dutch', 'EUR', 0.92, 0.84, 0.86, T_HIGH, 2400, true, true, 'dutch', 'Amsterdam,Rotterdam,The Hague,Utrecht,Eindhoven,Groningen,Leiden', 18, 18, 67),
  c('se', 'Sweden', 'Swedish', 'SEK', 10.5, 0.78, 0.82, T_HIGH, 0, true, true, 'nordic', 'Stockholm,Gothenburg,Malmo,Uppsala,Vasteras,Orebro,Linkoping', 18, 18, 65),
  c('no', 'Norway', 'Norwegian', 'NOK', 10.7, 0.95, 1.0, T_HIGH, 0, true, true, 'nordic', 'Oslo,Bergen,Trondheim,Stavanger,Tromso,Drammen', 18, 18, 67),
  c('es', 'Spain', 'Spanish', 'EUR', 0.92, 0.55, 0.66, T_MID, 1500, true, true, 'hispanic', 'Madrid,Barcelona,Valencia,Seville,Zaragoza,Malaga,Bilbao,Granada,Palma', 18, 18, 66),
  c('it', 'Italy', 'Italian', 'EUR', 0.92, 0.58, 0.7, T_HIGH, 2000, true, false, 'italian', 'Rome,Milan,Naples,Turin,Palermo,Genoa,Bologna,Florence,Venice,Verona', 18, 18, 67),
  c('pt', 'Portugal', 'Portuguese', 'EUR', 0.92, 0.42, 0.58, T_MID, 800, true, false, 'portuguese', 'Lisbon,Porto,Braga,Coimbra,Faro,Funchal', 18, 18, 66),
  c('pl', 'Poland', 'Polish', 'PLN', 4.0, 0.42, 0.5, T_MID, 0, true, false, 'slavic', 'Warsaw,Krakow,Lodz,Wroclaw,Poznan,Gdansk,Katowice', 18, 18, 65),
  c('gr', 'Greece', 'Greek', 'EUR', 0.92, 0.38, 0.55, T_MID, 0, true, false, 'greek', 'Athens,Thessaloniki,Patras,Heraklion,Larissa', 18, 18, 67),
  c('tr', 'Turkey', 'Turkish', 'TRY', 32, 0.22, 0.3, T_LOW, 300, true, false, 'turkish', 'Istanbul,Ankara,Izmir,Bursa,Antalya,Adana', 18, 18, 60),
  c('mx', 'Mexico', 'Mexican', 'MXN', 17, 0.2, 0.38, T_LOW, 2000, false, false, 'hispanic', 'Mexico City,Guadalajara,Monterrey,Puebla,Tijuana,Leon,Merida,Cancun', 18, 18, 65),
  c('br', 'Brazil', 'Brazilian', 'BRL', 5.0, 0.2, 0.36, T_LOW, 2500, true, false, 'portuguese', 'Sao Paulo,Rio de Janeiro,Brasilia,Salvador,Fortaleza,Belo Horizonte,Recife,Curitiba', 18, 18, 65),
  c('ar', 'Argentina', 'Argentine', 'ARS', 900, 0.2, 0.35, T_LOW, 0, true, false, 'hispanic', 'Buenos Aires,Cordoba,Rosario,Mendoza,La Plata,Mar del Plata', 17, 18, 65),
  c('co', 'Colombia', 'Colombian', 'COP', 4000, 0.15, 0.3, T_LOW, 2500, true, false, 'hispanic', 'Bogota,Medellin,Cali,Barranquilla,Cartagena', 16, 18, 62),
  c('jp', 'Japan', 'Japanese', 'JPY', 150, 0.65, 0.75, T_MID, 5000, true, true, 'japanese', 'Tokyo,Osaka,Yokohama,Nagoya,Sapporo,Kobe,Kyoto,Fukuoka,Hiroshima,Sendai', 18, 20, 65),
  c('kr', 'South Korea', 'South Korean', 'KRW', 1330, 0.6, 0.7, T_MID, 6000, true, false, 'korean', 'Seoul,Busan,Incheon,Daegu,Daejeon,Gwangju,Ulsan', 18, 19, 62),
  c('cn', 'China', 'Chinese', 'CNY', 7.2, 0.3, 0.45, T_LOW, 1000, true, false, 'chinese', 'Shanghai,Beijing,Shenzhen,Guangzhou,Chengdu,Hangzhou,Wuhan,Xian,Nanjing,Chongqing', 18, 18, 60),
  c('sg', 'Singapore', 'Singaporean', 'SGD', 1.35, 0.95, 0.95, T_LOW, 9000, false, false, 'chinese', 'Singapore', 18, 18, 63),
  c('in', 'India', 'Indian', 'INR', 83, 0.1, 0.25, T_LOW, 1200, false, false, 'indian', 'Mumbai,Delhi,Bengaluru,Hyderabad,Chennai,Kolkata,Pune,Ahmedabad,Jaipur,Lucknow', 18, 21, 60),
  c('ph', 'Philippines', 'Filipino', 'PHP', 56, 0.12, 0.3, T_LOW, 1500, false, false, 'filipino', 'Manila,Quezon City,Cebu City,Davao City,Zamboanga,Baguio', 17, 18, 60),
  c('id', 'Indonesia', 'Indonesian', 'IDR', 15700, 0.12, 0.3, T_LOW, 1200, true, false, 'indonesian', 'Jakarta,Surabaya,Bandung,Medan,Semarang,Denpasar,Yogyakarta', 17, 21, 58),
  c('vn', 'Vietnam', 'Vietnamese', 'VND', 24500, 0.1, 0.28, T_LOW, 1000, true, false, 'vietnamese', 'Ho Chi Minh City,Hanoi,Da Nang,Hai Phong,Can Tho,Hue', 18, 18, 62),
  c('eg', 'Egypt', 'Egyptian', 'EGP', 48, 0.08, 0.22, T_LOW, 600, false, false, 'arabic', 'Cairo,Alexandria,Giza,Luxor,Aswan,Port Said', 18, 21, 60),
  c('ae', 'United Arab Emirates', 'Emirati', 'AED', 3.67, 0.9, 0.9, [[0, 0]], 12000, false, true, 'arabic', 'Dubai,Abu Dhabi,Sharjah,Al Ain,Ajman', 18, 21, 60),
  c('ma', 'Morocco', 'Moroccan', 'MAD', 10, 0.1, 0.27, T_LOW, 500, false, true, 'arabic', 'Casablanca,Rabat,Marrakesh,Fes,Tangier,Agadir', 18, 18, 63),
  c('ng', 'Nigeria', 'Nigerian', 'NGN', 1500, 0.06, 0.2, T_LOW, 800, false, false, 'nigerian', 'Lagos,Abuja,Kano,Ibadan,Port Harcourt,Benin City,Enugu', 18, 18, 60),
  c('ke', 'Kenya', 'Kenyan', 'KES', 130, 0.07, 0.22, T_LOW, 900, false, false, 'eastafrican', 'Nairobi,Mombasa,Kisumu,Nakuru,Eldoret', 18, 18, 60),
  c('za', 'South Africa', 'South African', 'ZAR', 18.5, 0.2, 0.35, T_MID, 3000, false, false, 'southafrican', 'Johannesburg,Cape Town,Durban,Pretoria,Port Elizabeth,Bloemfontein', 18, 18, 65),
];

export const COUNTRY_BY_ID: Record<string, Country> = Object.fromEntries(COUNTRIES.map((x) => [x.id, x]));
// Historical realms are looked up like countries but never appear in modern
// lists (emigration, random birthplaces…). Money is counted in farthings and
// shown as pounds, shillings and pence ('LSD').
export const HIST_COUNTRIES: Country[] = [
  { id: 'eng1340', name: 'Kingdom of England', demonym: 'English', currency: 'LSD', fx: 1, wage: 1, price: 1, tax: [[0, 0]], tuition: 0, universalHealth: false, monarchy: true, driveAge: 99, drinkAge: 0, retireAge: 99, pool: 'medieval_en', cities: ['Ashby Parva', 'Kingsford', 'Wexcombe', 'Little Holme'] },
  { id: 'rome54', name: 'Roman Empire', demonym: 'Roman', currency: 'HS', fx: 1, wage: 1, price: 1, tax: [[0, 0]], tuition: 0, universalHealth: false, monarchy: true, driveAge: 99, drinkAge: 0, retireAge: 99, pool: 'roman', cities: ['Rome', 'Ostia', 'Puteoli', 'Capua'] },
  { id: 'athens480', name: 'Athens', demonym: 'Athenian', currency: 'DRACHMA', fx: 1, wage: 1, price: 1, tax: [[0, 0]], tuition: 0, universalHealth: false, monarchy: false, driveAge: 99, drinkAge: 0, retireAge: 99, pool: 'athenian', cities: ['Acharnae', 'Marathon', 'Eleusis', 'Piraeus', 'Kerameikos', 'Kollytos', 'Melite', 'Sounion', 'Alopeke', 'Kydathenaion', 'Cholargos', 'Thorikos'] },
  { id: 'hampi1509', name: 'Vijayanagara', demonym: 'Vijayanagaran', currency: 'VARAHA', fx: 1, wage: 1, price: 1, tax: [[0, 0]], tuition: 0, universalHealth: false, monarchy: true, driveAge: 99, drinkAge: 0, retireAge: 99, pool: 'vijaya', cities: ['the Krishna bazaar', 'the Hampi bazaar', 'the royal centre', 'Kamalapura', 'Anegondi across the river', 'Hospet', 'the Muslim quarter', 'the Jain temples quarter', 'Penukonda'] },
  { id: 'kaifeng1100', name: 'Song China', demonym: 'Song', currency: 'CASH', fx: 1, wage: 1, price: 1, tax: [[0, 0]], tuition: 0, universalHealth: false, monarchy: true, driveAge: 99, drinkAge: 0, retireAge: 99, pool: 'song', cities: ['Kaifeng', 'Lin’an', 'the Bian canal by the Rainbow Bridge', 'the Xiangguo temple market', 'outside the Song Gate', 'the shore of West Lake', 'the Imperial Way'] },
  { id: 'edo1700', name: 'Japan', demonym: 'Japanese', currency: 'RYO', fx: 1, wage: 1, price: 1, tax: [[0, 0]], tuition: 0, universalHealth: false, monarchy: true, driveAge: 99, drinkAge: 0, retireAge: 99, pool: 'edo', cities: ['Nihonbashi', 'Kanda', 'Asakusa', 'Fukagawa', 'Shitaya', 'Honjo', 'Shiba', 'the samurai quarter at Banchō', 'a village at Nerima'] },
  { id: 'tenochtitlan1500', name: 'The Mexica empire', demonym: 'Mexica', currency: 'CACAO', fx: 1, wage: 1, price: 1, tax: [[0, 0]], tuition: 0, universalHealth: false, monarchy: true, driveAge: 99, drinkAge: 52, retireAge: 99, pool: 'nahua', cities: ['Moyotlan', 'Teopan', 'Atzacoalco', 'Cuepopan', 'Tlatelolco', 'San Juan Moyotlan', 'San Pablo Teopan', 'San Sebastián Atzacoalco', 'Santa María Cuepopan', 'Santiago Tlatelolco'] },
  { id: 'cusco1500', name: 'Tawantinsuyu', demonym: 'Inca', currency: 'CLOTH', fx: 1, wage: 1, price: 1, tax: [[0, 0]], tuition: 0, universalHealth: false, monarchy: true, driveAge: 99, drinkAge: 0, retireAge: 99, pool: 'quechua', cities: ['Hanan Cusco', 'Hurin Cusco', 'Cayaucachi', 'Carmenca', 'Colcampata', 'Toctocachi'] },
  { id: 'london1840', name: 'Victorian Britain', demonym: 'British', currency: 'LSD', fx: 1, wage: 1, price: 1, tax: [[0, 0]], tuition: 0, universalHealth: false, monarchy: true, driveAge: 99, drinkAge: 0, retireAge: 99, pool: 'victorian', cities: ['Whitechapel', 'Spitalfields', 'Bermondsey', 'St Giles', 'Stepney', 'Southwark', 'Clerkenwell', 'Lambeth', 'Shoreditch', 'Islington', 'Camden Town', 'Holborn', 'Kennington', 'Bloomsbury', 'Kensington', 'Highbury', 'Mayfair', 'Belgravia', 'the City'] },
  { id: 'west1850', name: 'The United States', demonym: 'American', currency: 'DOLLAR', fx: 1, wage: 1, price: 1, tax: [[0, 0]], tuition: 0, universalHealth: false, monarchy: false, driveAge: 99, drinkAge: 0, retireAge: 99, pool: 'frontier', cities: ['St. Louis', 'California', 'Oregon', 'Colorado', 'Kansas', 'Texas', 'Oklahoma'] },
  { id: 'chicago1920', name: 'The United States', demonym: 'American', currency: 'DOLLAR', fx: 1, wage: 1, price: 1, tax: [[0, 0]], tuition: 0, universalHealth: false, monarchy: false, driveAge: 99, drinkAge: 0, retireAge: 99, pool: 'chicago', cities: ['Bridgeport', 'Back of the Yards', 'Little Italy', 'Bronzeville', 'Maxwell Street', 'Hyde Park', 'the Gold Coast'] },
  { id: 'tokyo1868', name: 'Japan', demonym: 'Japanese', currency: 'YEN', fx: 1, wage: 1, price: 1, tax: [[0, 0]], tuition: 0, universalHealth: false, monarchy: true, driveAge: 99, drinkAge: 0, retireAge: 99, pool: 'meiji', cities: ['Tokyo', 'Osaka', 'Kagoshima', 'Hagi', 'Aizu-Wakamatsu', 'Suwa', 'Hokkaidō', 'Hawaii', 'California'] },
  { id: 'istanbul1850', name: 'The Ottoman Empire', demonym: 'Ottoman', currency: 'KURUS', fx: 1, wage: 1, price: 1, tax: [[0, 0]], tuition: 0, universalHealth: false, monarchy: true, driveAge: 99, drinkAge: 0, retireAge: 99, pool: 'ottoman', cities: ['Fatih', 'Fener', 'Kumkapı', 'Balat', 'Pera', 'Galata', 'Üsküdar', 'Kandilli, on the Bosphorus', 'New York'] },
  { id: 'canton1840', name: 'Qing China', demonym: 'Chinese', currency: 'TAEL', fx: 1, wage: 1, price: 1, tax: [[0, 0]], tuition: 0, universalHealth: false, monarchy: true, driveAge: 99, drinkAge: 0, retireAge: 99, pool: 'qing', cities: ['Canton', 'the old city', 'the western suburbs', 'a village in Nanhai', 'the river at Shamian', 'the Manchu quarter', 'Gold Mountain', 'the Nanyang', 'the Heavenly Capital'] },
  { id: 'petersburg1861', name: 'The Russian Empire', demonym: 'Russian', currency: 'RUBLE', fx: 1, wage: 1, price: 1, tax: [[0, 0]], tuition: 0, universalHealth: false, monarchy: true, driveAge: 99, drinkAge: 0, retireAge: 99, pool: 'russia', cities: ['St Petersburg', 'a village near Novgorod', 'Vilna', 'Siberia', 'Kolyma', 'Tashkent', 'New York'] },
  { id: 'agra1600', name: 'The Mughal Empire', demonym: 'Mughal', currency: 'MRUPEE', fx: 1, wage: 1, price: 1, tax: [[0, 0]], tuition: 0, universalHealth: false, monarchy: true, driveAge: 99, drinkAge: 0, retireAge: 99, pool: 'mughal', cities: ['Agra', 'Delhi', 'a village near Agra', 'Surat', 'Gwalior fort', 'the Andaman Islands'] },
  { id: 'florence1490', name: 'Florence', demonym: 'Florentine', currency: 'LIRA', fx: 1, wage: 1, price: 1, tax: [[0, 0]], tuition: 0, universalHealth: false, monarchy: false, driveAge: 99, drinkAge: 0, retireAge: 99, pool: 'florence', cities: ['Florence', 'a farm in the Mugello', 'Livorno', 'in exile'] },
  { id: 'hanseong1592', name: 'Joseon', demonym: 'Korean', currency: 'NYANG', fx: 1, wage: 1, price: 1, tax: [[0, 0]], tuition: 0, universalHealth: false, monarchy: true, driveAge: 99, drinkAge: 0, retireAge: 99, pool: 'joseon', cities: ['Hanseong', 'a village in Gyeonggi', 'a mountain temple', 'Uiju', 'exile on a far island'] },
  { id: 'isfahan1598', name: 'Safavid Persia', demonym: 'Persian', currency: 'TUMAN', fx: 1, wage: 1, price: 1, tax: [[0, 0]], tuition: 0, universalHealth: false, monarchy: true, driveAge: 99, drinkAge: 0, retireAge: 99, pool: 'persia', cities: ['Isfahan', 'New Julfa', 'a village on the Zayandeh river', 'Bandar Abbas', 'Tehran'] },
  { id: 'london1530', name: 'Tudor England', demonym: 'English', currency: 'LSD', fx: 1, wage: 1, price: 1, tax: [[0, 0]], tuition: 0, universalHealth: false, monarchy: true, driveAge: 99, drinkAge: 0, retireAge: 99, pool: 'tudor', cities: ['the City of London', 'Southwark', 'a farm in Middlesex', 'Geneva', 'Massachusetts'] },
  { id: 'thebes1350', name: 'New Kingdom Egypt', demonym: 'Egyptian', currency: 'DEBEN', fx: 1, wage: 1, price: 1, tax: [[0, 0]], tuition: 0, universalHealth: false, monarchy: true, driveAge: 99, drinkAge: 0, retireAge: 99, pool: 'egypt', cities: ['Thebes', 'Set Maat, the village of the tomb-builders', 'a village in the Thebaid', 'Akhetaten', 'Memphis', 'Pi-Ramesses'] },
  { id: 'boston1760', name: 'Massachusetts', demonym: 'New Englander', currency: 'LSD', fx: 1, wage: 1, price: 1, tax: [[0, 0]], tuition: 0, universalHealth: false, monarchy: false, driveAge: 99, drinkAge: 0, retireAge: 99, pool: 'boston', cities: ['Boston', 'a farm in Middlesex County', 'Nantucket', 'Halifax, Nova Scotia', 'Lowell'] },
  { id: 'paris1780', name: 'France', demonym: 'French', currency: 'LIVRE', fx: 1, wage: 1, price: 1, tax: [[0, 0]], tuition: 0, universalHealth: false, monarchy: true, driveAge: 99, drinkAge: 0, retireAge: 99, pool: 'paris', cities: ['Paris', 'a village in the Île-de-France', 'Koblenz, in exile'] },
  { id: 'paris1795', name: 'France', demonym: 'French', currency: 'FRANC', fx: 1, wage: 1, price: 1, tax: [[0, 0]], tuition: 0, universalHealth: false, monarchy: true, driveAge: 99, drinkAge: 0, retireAge: 99, pool: 'paris', cities: ['Paris', 'a village in the Île-de-France', 'Koblenz, in exile'] },
  { id: 'rio1850', name: 'Brazil', demonym: 'Brazilian', currency: 'REIS', fx: 1, wage: 1, price: 1, tax: [[0, 0]], tuition: 0, universalHealth: false, monarchy: true, driveAge: 99, drinkAge: 0, retireAge: 99, pool: 'rio', cities: ['Rio de Janeiro', 'a coffee fazenda in the Paraíba valley', 'a quilombo in the hills', 'Petrópolis'] },
  { id: 'mongol1206', name: 'The Mongol Empire', demonym: 'Mongol', currency: 'SUKHE', fx: 1, wage: 1, price: 1, tax: [[0, 0]], tuition: 0, universalHealth: false, monarchy: true, driveAge: 99, drinkAge: 0, retireAge: 99, pool: 'mongol', cities: ['the steppe by the Onon', 'Karakorum', 'Khanbaliq', 'Samarkand'] },
  { id: 'amsterdam1620', name: 'The Dutch Republic', demonym: 'Dutch', currency: 'GULDEN', fx: 1, wage: 1, price: 1, tax: [[0, 0]], tuition: 0, universalHealth: false, monarchy: false, driveAge: 99, drinkAge: 0, retireAge: 99, pool: 'amsterdam', cities: ['the Jordaan', 'the Herengracht', 'the Vlooienburg', 'Waterland'] },
  { id: 'babylon1792', name: 'Babylon', demonym: 'Babylonian', currency: 'SHEKEL', fx: 1, wage: 1, price: 1, tax: [[0, 0]], tuition: 0, universalHealth: false, monarchy: true, driveAge: 99, drinkAge: 0, retireAge: 99, pool: 'babylon', cities: ['Babylon', 'Sippar', 'Larsa', 'a village on the Euphrates'] },
  { id: 'tikal682', name: 'Tikal', demonym: 'Maya', currency: 'CACAO', fx: 1, wage: 1, price: 1, tax: [[0, 0]], tuition: 0, universalHealth: false, monarchy: true, driveAge: 99, drinkAge: 0, retireAge: 99, pool: 'maya', cities: ['Tikal', 'Uaxactun', 'a hamlet among the milpas'] },
  { id: 'bombay1896', name: 'Bombay', demonym: 'Bombayite', currency: 'ANNA', fx: 1, wage: 1, price: 1, tax: [[0, 0]], tuition: 0, universalHealth: false, monarchy: true, driveAge: 99, drinkAge: 0, retireAge: 99, pool: 'bombay', cities: ['Girangaon', 'the Fort', 'Kalbadevi', 'a village in the Konkan'] },
  { id: 'heian990', name: 'Heian Japan', demonym: 'Japanese', currency: 'KOKU', fx: 1, wage: 1, price: 1, tax: [[0, 0]], tuition: 0, universalHealth: false, monarchy: true, driveAge: 99, drinkAge: 0, retireAge: 99, pool: 'heian', cities: ['the Left Capital', 'the Right Capital', 'an estate near the capital', 'a province in the east'] },
  { id: 'mali1312', name: 'Mali', demonym: 'Malian', currency: 'COWRIE', fx: 1, wage: 1, price: 1, tax: [[0, 0]], tuition: 0, universalHealth: false, monarchy: true, driveAge: 99, drinkAge: 0, retireAge: 99, pool: 'mande', cities: ['Niani', 'Timbuktu', 'Djenné', 'Gao', 'Walata'] },
  { id: 'baghdad786', name: 'Baghdad', demonym: 'Baghdadi', currency: 'DIRHAM', fx: 1, wage: 1, price: 1, tax: [[0, 0]], tuition: 0, universalHealth: false, monarchy: true, driveAge: 99, drinkAge: 0, retireAge: 99, pool: 'baghdadi', cities: ['al-Karkh', 'the Round City', 'Rusafa', 'Harbiyya', 'Bab al-Taq', 'Shammasiyya', 'Bab al-Sham', 'the Christian quarter of Dar al-Rum', 'al-Mukharrim', 'Suq al-Thalatha'] },
  { id: 'cpl527', name: 'Constantinople', demonym: 'Roman', currency: 'SOLIDUS', fx: 1, wage: 1, price: 1, tax: [[0, 0]], tuition: 0, universalHealth: false, monarchy: true, driveAge: 99, drinkAge: 0, retireAge: 99, pool: 'byzantine', cities: ['Studios', 'the Forum of Constantine', 'Blachernae', 'Sykai across the Horn', 'Psamathia', 'the Strategion', 'Hormisdas', 'Chalkoprateia', 'the Exokionion', 'Petrion'] },
  { id: 'norse860', name: 'Norway', demonym: 'Norse', currency: 'SILVER', fx: 1, wage: 1, price: 1, tax: [[0, 0]], tuition: 0, universalHealth: false, monarchy: true, driveAge: 99, drinkAge: 0, retireAge: 99, pool: 'norse', cities: ['Sogn', 'Hordaland', 'Rogaland', 'Trøndelag', 'Vestfold', 'Iceland', 'Greenland'] },
];
// eyes: 0 brown, 1 blue, 2 green, 3 grey, 4 dark brown; hair: 0 black, 1 dark brown, 2 brown, 3 red, 4 blond
const LOOKS: Record<string, NonNullable<Country['look']>> = {
  eng1340: { skin: [0, 2], hair: [0, 4], eyes: [0, 1, 1, 2, 3, 4] },
  rome54: { skin: [1, 5], hair: [0, 3], eyes: [0, 0, 4, 4, 2, 3, 1] },
  athens480: { skin: [1, 3], hair: [0, 2], eyes: [0, 0, 4, 2, 3] },
  hampi1509: { skin: [3, 6], hair: [0, 1], eyes: [0, 4, 4] },
  mali1312: { skin: [5, 7], hair: [0, 0], eyes: [4, 4, 0] },
  kaifeng1100: { skin: [1, 3], hair: [0, 0], eyes: [4, 4, 0] },
  edo1700: { skin: [1, 2], hair: [0, 0], eyes: [4, 4, 0] },
  tenochtitlan1500: { skin: [3, 5], hair: [0, 0], eyes: [4, 4, 0] },
  cusco1500: { skin: [3, 5], hair: [0, 0], eyes: [4, 4, 0] },
  london1840: { skin: [0, 2], hair: [0, 4], eyes: [0, 1, 1, 2, 3, 4] },
  west1850: { skin: [0, 4], hair: [0, 4], eyes: [0, 0, 1, 1, 2, 3, 4, 4] },
  chicago1920: { skin: [0, 2], hair: [0, 4], eyes: [0, 0, 1, 1, 2, 3, 4, 4] },
  tokyo1868: { skin: [1, 2], hair: [0, 0], eyes: [4, 4, 0] },
  istanbul1850: { skin: [0, 3], hair: [0, 2], eyes: [0, 0, 4, 4, 2, 3] },
  canton1840: { skin: [1, 3], hair: [0, 0], eyes: [4, 4, 0] },
  petersburg1861: { skin: [0, 1], hair: [0, 4], eyes: [0, 1, 1, 2, 3, 4] },
  agra1600: { skin: [2, 5], hair: [0, 1], eyes: [4, 4, 4, 0, 2] },
  florence1490: { skin: [0, 2], hair: [0, 3], eyes: [0, 0, 1, 2, 4, 4] },
  hanseong1592: { skin: [1, 3], hair: [0, 0], eyes: [4, 4, 4, 0] },
  isfahan1598: { skin: [1, 4], hair: [0, 1], eyes: [0, 0, 4, 4, 2] },
  london1530: { skin: [0, 1], hair: [0, 4], eyes: [0, 1, 1, 2, 3] },
  thebes1350: { skin: [2, 4], hair: [0, 0], eyes: [0, 0, 1, 2] },
  boston1760: { skin: [0, 1], hair: [0, 4], eyes: [0, 1, 1, 2, 3] },
  paris1780: { skin: [0, 1], hair: [0, 4], eyes: [0, 1, 1, 2, 3] },
  paris1795: { skin: [0, 1], hair: [0, 4], eyes: [0, 1, 1, 2, 3] },
  rio1850: { skin: [1, 5], hair: [0, 2], eyes: [0, 0, 1, 2] },
  mongol1206: { skin: [1, 2], hair: [0, 0], eyes: [0, 0, 0, 1] },
  amsterdam1620: { skin: [0, 1], hair: [0, 4], eyes: [0, 1, 1, 2, 3] },
  babylon1792: { skin: [1, 3], hair: [0, 0], eyes: [0, 0, 1, 2] },
  tikal682: { skin: [3, 5], hair: [0, 0], eyes: [4, 4, 0] },
  bombay1896: { skin: [2, 5], hair: [0, 1], eyes: [4, 4, 4, 0, 2] },
  heian990: { skin: [0, 2], hair: [0, 0], eyes: [0, 0, 1] },
  baghdad786: { skin: [2, 5], hair: [0, 1], eyes: [0, 4, 4, 2] },
  cpl527: { skin: [1, 4], hair: [0, 2], eyes: [0, 0, 4, 2, 3] },
  norse860: { skin: [0, 1], hair: [1, 4], eyes: [1, 1, 3, 2, 0] },
};
for (const hc of HIST_COUNTRIES) { const l = LOOKS[hc.id]; if (l) hc.look = l; COUNTRY_BY_ID[hc.id] = hc; }

export function country(id: string): Country {
  const k = COUNTRY_BY_ID[id];
  if (!k) throw new Error('Unknown country ' + id);
  return k;
}

// ---------------------------------------------------------------- names
const s = (x: string) => x.split(' ').map((n) => n.replace(/_/g, ' '));
export const NAME_POOLS: Record<string, { m: string[]; f: string[]; last: string[] }> = {
  // 14th-century English names (poll-tax and court-roll favourites); surnames from trades, places and fathers' names
  // The Viking Age: first names, and the family name is the father’s name + -son / -dóttir (set when a child is born)
  norse: {
    m: s('Ragnar Bjorn Thorstein Olaf Harald Sigurd Erik Leif Gunnar Ketil Hrolf Halfdan Ivar Ulf Thorkel Ingolf Egil Grim Hakon Arne Sven Asbjorn Thorvald Hallbjorn Orm Skeggi Floki Sten Toki Kolbein'),
    f: s('Astrid Gudrun Ingrid Sigrid Thora Helga Ragnhild Freydis Aud Gunnhild Thorgerd Hallgerd Bergthora Ingunn Asa Ylva Signy Thordis Vigdis Ragna Gyda Sæunn Jorunn Ulfhild Alfhild'),
    last: s('Ketilsson Bjornsson Thorsteinsson Olafsson Haraldsson Sigurdsson Eriksson Gunnarsson Hrolfsson Ivarsson Ulfsson Egilsson Grimsson Hakonarson Svensson Asbjornsson Ormsson Kolbeinsson'),
  },
  // Vijayanagara: Kannada and Telugu given names; family and title names (Nayaka, Setti, Achari, Bhatta, Gowda, Reddi)
  vijaya: {
    m: s('Krishna Rama Venkata Timma Basava Mallikarjuna Virupaksha Narasimha Chennappa Hanuma Peddana Tenali Lakshmana Siddha Govinda Madhava Ranga Somanatha Achyuta Kumara Bukka Harihara Devaraya Sadashiva Appaji'),
    f: s('Tirumalamba Chinnadevi Lakshmi Gowri Parvati Kamala Padmavati Ganga Sita Bhagirathi Mohana Varadambika Rukmini Savitri Annapurna Kanakamma Mallamma Honnamma Akka Ratna'),
    last: s('Nayaka Setti Achari Bhatta Gowda Reddi Raju Sharma Rao Shetty Naidu Pillai Kamma'),
  },
  // Heian Japan (names by family in src/engine/heian/life.ts)
  heian: {
    m: s('Michitsuna Kintō Yukinari Tadanobu Takaie Sanesuke Tarō Jirō'),
    f: s('Ukon Saishō Kodayū Izumi Akazome Koshikibu Otome Tamame'),
    last: s('Fujiwara Minamoto Taira Kiyohara Tachibana Sugawara Ōe'),
  },
  // Bombay (names by community in src/engine/bombay/life.ts)
  bombay: {
    m: s('Ganpat Vithal Jamshed Dinshaw Mulji Abdul Joaquim Tukaram Rustom'),
    f: s('Laxmi Sakhubai Bhikaiji Shirin Maniben Fatima Maria Tara'),
    last: s('Sawant Parab Wadia Mistry Shah Mehta Ansari D’Souza Gaikwad'),
  },
  // The Classic Maya (names by family in src/engine/maya/life.ts)
  maya: {
    m: s('Bahlam Chan K’inich Tuun Ukit Hix Ahiin Mut'),
    f: s('Ix_Ch’ak Ix_Wak Ix_Tuun Ix_Yohl Ix_Chan Ix_Naah').map((n) => n.replace('_', ' ')),
    last: s('Bahlam Chan Tuun Mut Hix Ahiin'),
  },
  // Old Babylon (names by family in src/engine/babylon/life.ts)
  babylon: {
    m: s('Sin-iddinam Awil-Marduk Ibni-Amurrum Warad-Sin Ilshu-ibni Apil-Sin Belshunu'),
    f: s('Amat-Shamash Beltani Iltani Lamassani Huzalatum Ahassunu'),
    last: s('Sin-magir Ilshu-bani Balmunamhe Ea-nasir Ahuni Nabi-ilishu'),
  },
  // Golden Age Amsterdam (names by family in src/engine/amsterdam/life.ts)
  amsterdam: {
    m: s('Jan Pieter Claes Cornelis Hendrick Willem Dirck Jacob Gerrit Adriaen'),
    f: s('Grietje Trijntje Neeltje Aeltje Geertruyd Maritgen Saskia Catharina'),
    last: s('Vries Smit Visser Brouwer Bicker Hooft Six Witsen Schouten Boon'),
  },
  // The Mongol Empire (names by people in src/engine/mongol/life.ts)
  mongol: {
    m: s('Batu Jebe Mukhali Chilaun Sorkhan Temür Bayan Khasar'),
    f: s('Börte Khojin Altani Khutulun Chabi Oghul Altan Gerel'),
    last: s('Jalayir Besüd Urianghai Sünit Arulat Baarin Khongirad Kerait'),
  },
  // Imperial Rio de Janeiro (names by family in src/engine/rio/life.ts)
  rio: {
    m: s('José João Antônio Manuel Francisco Joaquim Luís Pedro'),
    f: s('Maria Ana Francisca Joana Rita Luísa Isabel Rosa'),
    last: s('Silva Santos Conceição Rosário Ferreira Carvalho Pereira Rodrigues'),
  },
  // Revolutionary Paris (names by family in src/engine/paris/life.ts)
  paris: {
    m: s('Jean Pierre Jacques Louis François Antoine Nicolas Michel'),
    f: s('Marie Marguerite Jeanne Catherine Anne Geneviève Madeleine Louise'),
    last: s('Martin Bernard Durand Petit Lefèvre Moreau Roux Fournier'),
  },
  // Colonial Boston (names by family in src/engine/boston/life.ts)
  boston: {
    m: s('John William Samuel Joseph Thomas Benjamin Nathaniel Ebenezer'),
    f: s('Mary Elizabeth Sarah Abigail Hannah Mercy Lydia Rebecca'),
    last: s('Gray Snow Hall Parker Munroe Wheeler Pierce Draper'),
  },
  // New Kingdom Egypt (names, and “son of …”, in src/engine/egypt/life.ts)
  egypt: {
    m: s('Amenmose Ahmose Thutmose Ramose Paneb Sennedjem Nakhtamun Kha'),
    f: s('Iyneferti Meritamun Tiy Baketamun Mutemwia Takhat Iset Tuy'),
    last: s('Amenmose Ahmose Thutmose Ramose Paneb Sennedjem Nakhtamun Kha'),
  },
  // Tudor London (names by family in src/engine/tudor/life.ts)
  tudor: {
    m: s('John William Thomas Richard Robert Henry Edward George'),
    f: s('Elizabeth Anne Mary Margaret Joan Alice Agnes Katherine'),
    last: s('Smith Baker Turner Carter Fletcher Wright Walker Webb'),
  },
  // Safavid Isfahan (each faith has its own names in src/engine/persia/life.ts)
  persia: {
    m: s('Abbas Hasan Husayn Ali Mohammad Reza Mahdi Rostam'),
    f: s('Fatemeh Zahra Maryam Zeynab Shirin Parisa Golnar Mahin'),
    last: s('Esfahani Tabrizi Shirazi Kashani Qazvini Mashhadi Yazdi Kermani'),
  },
  // Joseon (names, surname first, in src/engine/joseon/life.ts)
  joseon: {
    m: s('Sun-sin Deok-su Man-sik Seong-ho Ik-su Jae-u Si-min Mun-su'),
    f: s('Ok-hui Bun-i Gap-sun Seol-hwa Mae-hwa Yeon-hwa Hyang-i Sun-i'),
    last: s('Kim Yi Bak Choe Jeong Gang Jo Yun'),
  },
  // Florence (each family and faith has its own names in src/engine/florence/life.ts)
  florence: {
    m: s('Giovanni Lorenzo Piero Francesco Antonio Niccolò Bernardo Filippo'),
    f: s('Caterina Lucrezia Maria Ginevra Alessandra Bianca Lisa Margherita'),
    last: s('Strozzi Rucellai Bardi Martelli Neri Lippi Bruni Poggi'),
  },
  // Mughal Agra (each faith and family has its own names in src/engine/mughal/life.ts)
  mughal: {
    m: s('Muhammad Ahmad Yusuf Salim Ram Gopal Mohan Kishan'),
    f: s('Fatima Ayesha Zainab Hamida Sita Radha Ganga Kamla'),
    last: s('Khan Ansari Siddiqui Qureshi Gupta Mathur Agarwal Yadav'),
  },
  // St Petersburg (each faith and estate has its own names in src/engine/russia/life.ts)
  russia: {
    m: s('Ivan Pyotr Nikolai Alexei Mikhail Sergei Vasily Fyodor'),
    f: s('Maria Anna Yekaterina Tatiana Olga Natalia Yelena Varvara'),
    last: s('Ivanov Petrov Smirnov Kuznetsov Popov Vasiliev Sokolov'),
  },
  // Qing Canton (each people has its own names in src/engine/qing/life.ts)
  qing: {
    m: s('Sing Wing Shing Hon Kam Ping Tak Yiu'),
    f: s('Lan Mui Yuk Lai Sum Yuet Fong Ngan'),
    last: s('Chan Wong Lee Leung Lau Cheung Ho Lam'),
  },
  // Ottoman Istanbul (each community has its own names in src/engine/ottoman/life.ts)
  ottoman: {
    m: s('Mehmed Ahmed Mustafa Ali Hasan Hüseyin İbrahim Osman Halil Süleyman'),
    f: s('Fatma Ayşe Emine Hatice Zeynep Hafize Şerife Saliha Naciye Rukiye'),
    last: s('Hacıoğlu Kalaycıoğlu Bostancıoğlu Tellioğlu Kuyumcuoğlu Demircioğlu'),
  },
  // Meiji Japan (each class has its own names in src/engine/meiji/life.ts)
  meiji: {
    m: s('Tarō Jirō Saburō Kumakichi Sakichi Seiichi Heikichi Genzō Tokujirō Kōtarō'),
    f: s('Hana Kiku Haru Tome Matsu Ume Yoshi Fuku Kane Tsuru'),
    last: s('Satō Suzuki Takahashi Tanaka Watanabe Itō Yamamoto Nakamura Kobayashi Katō'),
  },
  // Chicago, 1920s–1940s (each origin has its own names in src/engine/chicago/life.ts)
  chicago: {
    m: s('John William James Robert Charles George Frank Edward Joseph Walter Raymond Richard'),
    f: s('Mary Dorothy Helen Margaret Ruth Mildred Virginia Elizabeth Frances Evelyn Alice Betty'),
    last: s('Smith Johnson Miller Anderson Wilson Taylor Moore Clark Lewis Hall Young Wright'),
  },
  // The American West, 1850s–1890s: the commonest American, Irish and German names
  frontier: {
    m: s('John William James George Charles Thomas Joseph Henry Samuel David Jacob Patrick Michael Daniel Benjamin Isaac Wilhelm Friedrich Heinrich Andrew Jesse Elijah Wyatt Levi Abraham'),
    f: s('Mary Sarah Elizabeth Martha Nancy Margaret Catherine Susan Rebecca Ellen Hannah Bridget Anna Lucy Harriet Clara Emma Abigail Rachel Eliza Laura Lydia Katharina Louisa'),
    last: s('Smith Johnson Brown Miller Davis Wilson Clark Walker Hall Young Allen Baker Carter Mitchell Turner'),
  },
  // Victorian England: the commonest names of the 1840s–1890s
  victorian: {
    m: s('William John George Thomas James Henry Charles Joseph Edward Frederick Albert Arthur Alfred Walter Samuel Robert Ernest Harry Herbert Richard Percy Sidney'),
    f: s('Mary Elizabeth Sarah Ann Jane Emma Eliza Alice Florence Ellen Martha Harriet Charlotte Emily Ada Edith Clara Louisa Annie Fanny Lily Rose'),
    last: s('Smith Jones Brown Taylor Williams Wilson Johnson Wright Robinson Thompson White Hughes Edwards Green Hall Wood Harris Clarke Jackson'),
  },
  // Quechua personal names; people belonged to an ayllu (the game shows it as the family name)
  quechua: {
    m: s('Amaru Kusi Waman Titu Sayri Yupanki Inti Wayna Paukar Rumi Kuntur Atuq Puma Sinchi Chalco Qhispi Mayta Rimachi Wallpa Apaza Kunturi Tupaq'),
    f: s('Chuqi Qori Sisa Ima Killa Urma Rawa Ocllo Paqari Tika Kantu Asiri Wayta Illa Pilpintu Chaska Qoyllur Mama_Kuka Kusi_Qoyllur'),
    last: s('of_Cayaucachi of_Carmenca of_Colcampata of_Toctocachi'),
  },
  // Nahua names: day-signs, animals, flowers and stars; no family names (the game shows the calpulli instead)
  nahua: {
    m: s('Cuauhtli Ocelotl Tochtli Mazatl Itzcoatl Yaotl Chimalli Cuetlachtli Mixcoatl Ehecatl Tenoch Huitzilin Acamapich Cipactli Xolotl Tlacotzin Matlal Coyotl Tecuani Acatl Cuauhtemoc Tezcatl Ozomatli Calli'),
    f: s('Xochitl Citlalli Papalotl Quiahuitl Atotoztli Malinalli Miahuaxihuitl Ayauhcihuatl Tlazohtzin Necahual Centehua Yohualli Cuicatl Chalchiuhnenetl Izel Xiuhtonal Quetzalxochitl Atl Coatl Metztli'),
    last: s('of_Moyotlan of_Teopan of_Atzacoalco of_Cuepopan of_Tlatelolco'),
  },
  // Edo Japan: men’s names of the time; women were called with the polite O- before a short name
  edo: {
    m: s('Hachirōbei Kichiemon Gonbei Tarō Jirōkichi Sōsuke Heikichi Kumakichi Yasuke Chōbei Kuranosuke Shinzaburō Matahei Denzaemon Seibei Tōkichi Hikozō Ichirō Kanzō Genzō Yohei Sanjūrō Rokubei Isaburō'),
    f: s('O-Kiku O-Haru O-Ume O-Tsuru O-Hana O-Natsu O-Shin O-Kame O-Sen O-Fuku O-Yuki O-Tama O-Sato O-Kane O-Ine O-Matsu O-Tomi O-Chiyo O-Nobu O-Kino'),
    last: s('Tanaka Yamada Suzuki Takahashi Kobayashi Nakamura Ishikawa Kato Sato Ito Watanabe Kimura Hayashi Inoue'),
  },
  // Song China: given names of one or two syllables (written after the family name); daughters were often called by their place in the family (Erniang, “second girl”)
  song: {
    m: s('Anshi Shi Guang Xiu Fei Yu Jun Hao Wen Zhong Kang Ming Tingjian Zhiyuan Shizhong Boyan Gongyi Zifang Chongwen Yanzhi Kejia Jiuling Mengde Shaoyou Ziyou Qiji Bangyan Xi Lian Hong Jie Tao'),
    f: s('Qingzhao Shuzhen Yuxiu Lanying Meiniang Xiaoyun Ruyi Hongyu Suzhen Yuehua Liniang Qiaoniang Huiniang Erniang Sanniang Siniang Lianhua Baozhu Yingying Cuiying Xiangyun Wanniang Jinying Fengxian'),
    last: s('Zhao Wang Li Zhang Liu Chen Yang Huang Zhou Wu Xu Sun Ma Zhu Hu Lin Guo He Gao Luo Zheng Liang Xie Song Tang Han Cao Deng Feng Shen Su Lu Fan Ouyang Sima'),
  },
  // The Mali empire: Mande and Muslim given names; the clan name (jamu) is the surname
  mande: {
    m: s('Musa Sundiata Mari Kankan Sulayman Maghan Bakary Mamadou Seydou Fode Sekou Lansana Sidiki Boubacar Ousmane Ibrahima Moussa Sory Kalifa Amadou Djibril Yacouba Souleymane Dugha'),
    f: s('Sogolon Nana Kassa Fatoumata Mariama Aminata Kadiatou Oumou Djeneba Assitan Hawa Kankou Sira Nyagalen Bintou Salimata Rokia Tenin Mah Awa'),
    last: s('Keita Traoré Konaté Camara Diarra Kouyaté Diabaté Kanté Coulibaly Diallo Sangaré Doumbia Touré Cissé Sylla Dramé Sidibé Bagayoko'),
  },
  // Abbasid Baghdad: given names, with a nisba for where a family came from or what it did
  baghdadi: {
    m: s('Ahmad Muhammad Ali Hasan Husayn Ja’far Abdallah Ibrahim Ishaq Yahya Yusuf Harun Musa Isa Sulayman Khalid Umar Fadl Abbas Tahir Hamid Zayd Salih Yuhanna Hunayn Jibril Thabit Sahl Ya’qub Dawud'),
    f: s('Fatima Zubayda Aisha Khadija Maryam Ulayya Rabi’a Asma Sakina Zaynab Ruqayya Layla Hind Su’ad Amina Hafsa Buran Shaghab Arib Sara Hanna Rahil Thamal Qabiha'),
    last: s('al-Baghdadi al-Basri al-Kufi al-Khurasani al-Warraq al-Attar al-Tamimi al-Anbari al-Mawsili al-Harrani al-Farghani al-Wasiti al-Isfahani al-Dimashqi al-Sufi ibn_Yahya ibn_Ishaq ibn_Sahl'),
  },
  // Constantinople, 6th century: Christian and old Roman names; bynames from a place or a trait (John the Cappadocian)
  byzantine: {
    m: s('John Peter Theodore George Stephen Constantine Paul Sergius Leontius Anastasius Philip Andrew Thomas Basil Gregory Cyril Menas Theophanes Isidore Germanus Marcellus Victor Eustathius Domninus Justin Tiberius Callinicus Procopius Agathias Romanus'),
    f: s('Theodora Sophia Anastasia Euphemia Maria Irene Anna Helena Eudokia Antonina Comito Juliana Thekla Kyra Martha Agatha Zoe Pelagia Eugenia Basilissa Matrona Barbara Euphrosyne Macrina Olympias'),
    last: s('the_Cappadocian of_Antioch the_Isaurian of_Alexandria the_Armenian of_Thessalonica the_Syrian of_Nicomedia the_Thracian of_Ephesus of_Caesarea the_Illyrian of_Tyre the_Paphlagonian of_Edessa'),
  },
  // Classical Athens: one name each; citizens are known by their deme (Pericles of Cholargos), metics by their home city
  athenian: {
    m: s('Kallias Nikias Lysias Demetrios Philippos Kleon Hippias Aristides Xenophon Theodoros Glaukon Kritias Lykon Charmides Apollodoros Diodotos Eukrates Laches Menon Phaidros Simon Timon Polemarchos Kephalos Ariston Euthydemos Hagnon Diphilos Mnesikles Stratokles'),
    f: s('Aspasia Hipparete Lysistrata Myrrhine Theano Kallisto Eirene Philomene Nikarete Archippe Melissa Chrysis Phanostrate Agariste Elpinike Kleito Phaino Glykera Demarete Theodote Thrassa Lampito Praxinoa Korinna Mnesarete'),
    last: s('of_Acharnae of_Marathon of_Eleusis of_Piraeus of_Kerameikos of_Kollytos of_Melite of_Sounion of_Alopeke of_Kydathenaion'),
  },
  // Imperial Rome: praenomina for men; women go by the feminine of the family name; surnames are nomen + cognomen
  roman: {
    m: s('Gaius Lucius Marcus Publius Quintus Titus Gnaeus Sextus Aulus Decimus Servius Tiberius Manius Spurius Appius'),
    f: s('Julia Cornelia Claudia Valeria Aemilia Fabia Livia Octavia Antonia Calpurnia Terentia Pomponia Servilia Sempronia Licinia Junia Fulvia Caecilia Marcia Domitia Flavia Vibia Annia Plautia Sulpicia'),
    last: s('Julius_Rufus Cornelius_Lentulus Claudius_Nero Valerius_Flaccus Aemilius_Paullus Fabius_Maximus Licinius_Crassus Tullius_Longus Antonius_Felix Domitius_Celer Caecilius_Niger Calpurnius_Piso Junius_Silanus Sulpicius_Galba Terentius_Varro Octavius_Balbus Vibius_Pansa Fulvius_Nobilior Plautius_Sabinus Mucius_Scaevola Sergius_Priscus Flavius_Sabinus Petronius_Arbiter Annius_Verus Rutilius_Gallicus Statilius_Taurus Volusius_Saturninus Cassius_Longinus Pompeius_Magnus Sempronius_Gracchus Popillius_Laenas Arruntius_Stella Vettius_Bolanus Seius_Strabo Lollius_Urbicus'),
  },
  medieval_en: {
    m: s('John William Richard Robert Thomas Walter Henry Roger Hugh Nicholas Simon Adam Geoffrey Ralph Stephen Peter Gilbert Philip Laurence Reginald Alan Martin Andrew Hamo Osbert'),
    f: s('Alice Agnes Joan Margery Matilda Emma Isabel Juliana Cecily Margaret Christina Edith Avice Beatrice Mabel Petronilla Sibyl Amice Felicia Rose Lucy Denise Eleanor Hawise Maud'),
    last: s('atte_Wode atte_Welle Miller Smyth Carter Baker Webbe Thatcher Cooke Fletcher Reeve Hayward Ploughwright Shepherd Cowherd Fuller Tailor Taverner Wright Turner Bonde Freeman Godwin Aleyn Hobbes Wattes Dawson Gibbes Pyke Swyn Croft Brook Heth Hulle Grene Lane Mere'),
  },
  anglo: {
    m: s('James Oliver Jack Harry Noah Liam William Thomas George Henry Leo Ethan Lucas Mason Logan Daniel Samuel Joseph Benjamin Isaac Aiden Ryan Owen Caleb Nathan Dylan Arthur Theo Max Charlie Finn Jacob Michael David Christopher'),
    f: s('Olivia Amelia Isla Ava Emily Sophia Grace Lily Mia Ella Charlotte Ruby Evie Freya Chloe Harper Abigail Emma Hannah Zoe Poppy Rose Alice Florence Matilda Sienna Madison Avery Layla Scarlett Phoebe Jessica Sarah Lucy Megan'),
    last: s('Smith Jones Williams Taylor Brown Davies Evans Wilson Thomas Johnson Roberts Walker Wright Robinson Thompson White Hughes Edwards Green Hall Wood Harris Clarke Jackson Turner Hill Moore Cooper Ward King Baker Carter Murphy Kelly Bennett Collins Price Fletcher Lawson Pearce'),
  },
  french: {
    m: s('Gabriel Louis Raphael Jules Adam Lucas Leo Hugo Arthur Nathan Paul Mathis Theo Tom Victor Antoine Baptiste Clement Maxime Julien'),
    f: s('Jade Louise Emma Alice Chloe Lina Rose Lea Mila Ambre Anna Julia Ines Manon Camille Juliette Margaux Sarah Clara Eloise'),
    last: s('Martin Bernard Dubois Thomas Robert Richard Petit Durand Leroy Moreau Simon Laurent Lefebvre Michel Garcia David Bertrand Roux Vincent Fournier Morel Girard Andre Mercier Blanc'),
  },
  german: {
    m: s('Noah Ben Matteo Finn Leon Elias Paul Henry Luis Felix Lukas Jonas Maximilian Moritz Jakob Emil Anton Theo Niklas Tim'),
    f: s('Emilia Mia Sofia Hannah Emma Lina Mila Ella Lea Clara Marie Lena Johanna Anna Leonie Frieda Charlotte Greta Paula Ida'),
    last: s('Muller Schmidt Schneider Fischer Weber Meyer Wagner Becker Schulz Hoffmann Koch Bauer Richter Klein Wolf Schroder Neumann Schwarz Zimmermann Braun Kruger Hartmann Lange Werner Krause'),
  },
  dutch: {
    m: s('Daan Sem Lucas Levi Finn Milan Noah Bram Jesse Thijs Ruben Luuk Lars Sven Jens Stijn'),
    f: s('Emma Julia Mila Tess Sophie Zoe Sara Nora Fenna Eva Lotte Lieke Anouk Sanne Femke Isa'),
    last: s('de_Jong Jansen de_Vries van_den_Berg van_Dijk Bakker Janssen Visser Smit Meijer de_Boer Mulder de_Groot Bos Vos Peters Hendriks Dekker Brouwer'),
  },
  nordic: {
    m: s('William Liam Noah Hugo Lucas Oliver Elias Oscar Axel Emil Erik Lars Magnus Nils Johan Anders Henrik Olav Sindre Mattias'),
    f: s('Alice Maja Elsa Astrid Wilma Freja Ebba Olivia Saga Alva Ingrid Nora Sofie Linnea Sigrid Thea Hedda Karin Elin Ida'),
    last: s('Andersson Johansson Karlsson Nilsson Eriksson Larsson Olsson Hansen Johansen Olsen Pedersen Nielsen Berg Lund Lindqvist Dahl Strand Haugen Bakken Holm'),
  },
  hispanic: {
    m: s('Santiago Mateo Sebastian Leonardo Matias Diego Daniel Alejandro Lucas Hugo Pablo Martin Javier Carlos Miguel Andres Juan Jose Luis Gabriel Emiliano Tomas'),
    f: s('Sofia Valentina Isabella Camila Valeria Lucia Martina Paula Daniela Mariana Ximena Elena Carmen Gabriela Natalia Julia Sara Victoria Renata Alba Regina Lola'),
    last: s('Garcia Rodriguez Gonzalez Fernandez Lopez Martinez Sanchez Perez Gomez Martin Jimenez Ruiz Hernandez Diaz Moreno Alvarez Romero Torres Ramirez Flores Vargas Castro Ortiz Rojas Herrera Mendoza'),
  },
  portuguese: {
    m: s('Joao Pedro Miguel Rafael Gabriel Lucas Arthur Bernardo Heitor Davi Tiago Rodrigo Andre Bruno Diogo Thiago Gustavo Felipe Caio Vitor'),
    f: s('Maria Ana Beatriz Mariana Leonor Alice Helena Laura Valentina Julia Larissa Camila Fernanda Leticia Ines Carolina Gabriela Luana Clara Bianca'),
    last: s('Silva Santos Ferreira Pereira Oliveira Costa Rodrigues Martins Jesus Sousa Fernandes Goncalves Gomes Lopes Marques Alves Almeida Ribeiro Pinto Carvalho Teixeira Moreira Barbosa Rocha'),
  },
  italian: {
    m: s('Leonardo Francesco Alessandro Lorenzo Mattia Tommaso Gabriele Andrea Riccardo Edoardo Matteo Giuseppe Marco Luca Davide Stefano Antonio Pietro Federico Giovanni'),
    f: s('Sofia Aurora Giulia Ginevra Alice Beatrice Emma Giorgia Vittoria Martina Chiara Francesca Elena Sara Anna Ludovica Bianca Camilla Valentina Alessia'),
    last: s('Rossi Russo Ferrari Esposito Bianchi Romano Colombo Ricci Marino Greco Bruno Gallo Conti De_Luca Mancini Costa Giordano Rizzo Lombardi Moretti Barbieri Fontana Caruso Ferrara'),
  },
  slavic: {
    m: s('Jakub Antoni Jan Szymon Filip Kacper Aleksander Mikolaj Wojciech Adam Piotr Pawel Tomasz Marek Krzysztof Michal Dmitri Ivan Nikolai Viktor'),
    f: s('Zuzanna Julia Zofia Hanna Maja Lena Alicja Maria Oliwia Amelia Natalia Anna Katarzyna Magdalena Agnieszka Ewa Olga Irina Tatiana Daria'),
    last: s('Nowak Kowalski Wisniewski Wojcik Kowalczyk Kaminski Lewandowski Zielinski Szymanski Wozniak Dabrowski Kozlowski Jankowski Mazur Kwiatkowski Krawczyk Piotrowski Grabowski Pawlowski Michalski'),
  },
  greek: {
    m: s('Georgios Ioannis Konstantinos Dimitrios Nikolaos Panagiotis Vasileios Christos Athanasios Michail Evangelos Spyridon Alexandros Stavros Petros'),
    f: s('Maria Eleni Aikaterini Vasiliki Sofia Angeliki Georgia Dimitra Konstantina Paraskevi Christina Eirini Ioanna Despoina Anastasia'),
    last: s('Papadopoulos Pappas Oikonomou Georgiou Vlachos Angelopoulos Nikolaidis Karagiannis Dimitriou Konstantinidis Ioannou Christodoulou Makris Antoniou Petridis'),
  },
  turkish: {
    m: s('Yusuf Eymen Omer Mustafa Ahmet Ali Emir Kerem Mehmet Hamza Burak Emre Can Murat Serkan Kaan Baris Deniz Ege Arda'),
    f: s('Zeynep Elif Defne Asel Eylul Azra Ecrin Nehir Ayse Fatma Emine Merve Ebru Selin Ceren Dilara Irem Gizem Ozge Busra'),
    last: s('Yilmaz Kaya Demir Sahin Celik Yildiz Yildirim Ozturk Aydin Ozdemir Arslan Dogan Kilic Aslan Cetin Kara Koc Kurt Ozkan Simsek'),
  },
  japanese: {
    m: s('Haruto Minato Riku Sota Yuto Hinata Hayato Ren Kaito Takumi Daiki Kenta Shota Yuki Kazuki Ryo Takeshi Hiroshi Kenji Akira'),
    f: s('Himari Hina Yui Sakura Mei Aoi Rin Yuna Mio Akari Haruka Nanami Ayaka Misaki Yuka Emi Keiko Naomi Sayuri Kana'),
    last: s('Sato Suzuki Takahashi Tanaka Watanabe Ito Yamamoto Nakamura Kobayashi Kato Yoshida Yamada Sasaki Yamaguchi Matsumoto Inoue Kimura Hayashi Shimizu Mori'),
  },
  korean: {
    m: s('Min-jun Seo-jun Do-yun Ye-jun Si-woo Ha-jun Ji-ho Joo-won Ji-hoon Hyun-woo Sung-min Jae-won Dong-hyun Tae-yang Woo-jin'),
    f: s('Seo-yeon Ha-eun Ji-woo Seo-yun Min-seo Ha-yoon Ji-min Soo-ah Ye-eun Chae-won Yu-na Da-eun Su-bin Eun-ji Hye-jin'),
    last: s('Kim Lee Park Choi Jung Kang Cho Yoon Jang Lim Han Oh Seo Shin Kwon Hwang Ahn Song Yoo Hong'),
  },
  chinese: {
    m: s('Wei Hao Jun Ming Lei Jie Tao Yang Bo Chen Yi Kai Zhen Rui Hui Xiang Long Feng Jian Qiang'),
    f: s('Mei Li Xin Yan Jing Ying Hui Ling Fang Na Xue Lan Qian Yu Ting Jia Rou Hong Min Zhi'),
    last: s('Wang Li Zhang Liu Chen Yang Huang Zhao Wu Zhou Xu Sun Ma Zhu Hu Guo He Lin Gao Luo Tan Lim Ng Tan Ong'),
  },
  indian: {
    m: s('Aarav Vihaan Vivaan Aditya Arjun Sai Reyansh Krishna Ishaan Rohan Rahul Amit Vikram Karan Anil Sanjay Ravi Suresh Pranav Dev'),
    f: s('Aadhya Ananya Diya Saanvi Pari Anika Navya Myra Isha Priya Pooja Neha Kavya Riya Shreya Meera Lakshmi Sunita Anjali Divya'),
    last: s('Sharma Verma Gupta Singh Kumar Patel Shah Mehta Reddy Rao Nair Iyer Menon Das Bose Banerjee Chatterjee Joshi Kulkarni Desai Pillai Malhotra Kapoor'),
  },
  filipino: {
    m: s('Jose Juan Mark John Paul Christian Angelo Miguel Joshua Carlo Rafael Gabriel Jericho Paolo Emmanuel'),
    f: s('Maria Angel Mary Joy Kristine Andrea Nicole Camille Patricia Bea Princess Jasmine Aira Rica Grace'),
    last: s('Santos Reyes Cruz Bautista Ocampo Garcia Mendoza Torres Tomas Andrada Castillo Flores Villanueva Ramos Castro Rivera Aquino Navarro Dela_Cruz Salazar'),
  },
  indonesian: {
    m: s('Budi Agus Ahmad Andi Dimas Rizky Fajar Bayu Eko Hendra Joko Putra Arif Bagus Wahyu'),
    f: s('Siti Dewi Sri Putri Ayu Rina Fitri Indah Wulan Lestari Nur Ratna Sari Intan Kartika'),
    last: s('Santoso Wijaya Pratama Saputra Hidayat Gunawan Halim Kusuma Setiawan Nugroho Wibowo Susanto Purnomo Hakim Siregar'),
  },
  vietnamese: {
    m: s('Minh Huy Khang Bao Phuc Anh Duc Tuan Hoang Long Nam Quang Thanh Trung Viet'),
    f: s('Linh Anh Ngoc Mai Thao Trang Huong Lan Hoa Thu Vy Nhung Hanh Uyen Yen'),
    last: s('Nguyen Tran Le Pham Hoang Huynh Phan Vu Vo Dang Bui Do Ho Ngo Duong'),
  },
  arabic: {
    m: s('Mohamed Ahmed Omar Ali Youssef Khaled Hassan Ibrahim Mahmoud Mostafa Karim Tarek Hamza Adam Ziad Rami Samir Nabil Faisal Saeed'),
    f: s('Fatima Mariam Nour Salma Aisha Layla Yasmin Hana Malak Farida Amira Huda Rania Dina Sara Lina Mona Reem Noura Jana'),
    last: s('Hassan Ali Mohamed Ibrahim Mahmoud Abdullah Saleh Mansour Khalil Haddad Nasser Farouk Rashid Hamdan Aziz Saad Darwish Bakr Kamal Youssef'),
  },
  nigerian: {
    m: s('Chinedu Emeka Oluwaseun Tunde Ifeanyi Chukwuemeka Babatunde Obinna Ayodele Kelechi Musa Ibrahim Femi Segun Uche Nnamdi Kunle Tobi David Samuel'),
    f: s('Chiamaka Ngozi Adaeze Funmilayo Folake Amaka Chioma Ifeoma Aisha Zainab Yetunde Bukola Temitope Blessing Precious Nkechi Kemi Tolu Esther Grace'),
    last: s('Okafor Adeyemi Okonkwo Eze Nwosu Bello Abubakar Adebayo Ogunleye Olawale Chukwu Obi Nwachukwu Balogun Afolabi Ibrahim Danjuma Onyeka Akande Ogbu'),
  },
  eastafrican: {
    m: s('Brian Kevin Dennis Collins Victor Felix Joseph Peter John Samuel Otieno Kamau Mwangi Kiprop Omondi'),
    f: s('Faith Mercy Grace Joy Esther Wanjiru Achieng Akinyi Njeri Wairimu Chebet Atieno Mumbua Nyambura Zawadi'),
    last: s('Mwangi Otieno Kamau Kariuki Odhiambo Njoroge Wanjiku Kiprono Ochieng Mutua Kimani Onyango Chege Kipchoge Wambui'),
  },
  southafrican: {
    m: s('Sipho Thabo Lwazi Bongani Kagiso Mandla Johan Pieter Ruan Liam Ethan Lethabo Tshepo Musa Neo'),
    f: s('Thandiwe Lerato Naledi Nomvula Zanele Palesa Busisiwe Anke Lize Emma Olivia Amahle Lindiwe Karabo Refilwe'),
    last: s('Nkosi Dlamini Ndlovu Khumalo Mokoena Mahlangu Botha van_der_Merwe Pretorius Smith Naidoo Zulu Mthembu Sithole Molefe'),
  },
};

export const SCHOOL_PREFIX = s('North South East West Central Riverside Hillcrest Oakwood Maple Lakeside Kingsway Elmwood Brookfield Fairview Westbury Greenfield Highgate Stonebridge Ashford Meadowbank');
export const UNI_NAMES = 'Northgate|Westmoor|Kingsbridge|Ashcombe|Harrowfield|Silverlake|Eastvale|Brightwater|Old Quarry|Ravenshaw|Redcliff|Saint Aldric|Coldharbour|Fenmoor|Highmoor|Marlow Hill'.split('|');
export const COMPANY_WORDS_A = s('Apex Blue Bright Cedar Crest Delta Echo Ember Falcon Forge Golden Granite Harbor Horizon Iron Juniper Keystone Lumen Maple Meridian Nimbus North Orbit Pine Prime Quill Silver Summit Terra Union Vista Willow Zenith Copper Atlas Beacon Cobalt');
export const COMPANY_WORDS_B = s('Partners Group Holdings Labs Works Systems Solutions Dynamics Industries Logistics Health Foods Media Studios Capital Motors Energy Networks Retail Bank Ventures Consulting Analytics Foundry Collective');
