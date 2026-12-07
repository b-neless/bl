// Where places are: latitude/longitude for every city in the game, so travel
// uses real distances. Cities not listed fall back to their country's centre.

type LL = [number, number];
export const CITY_LL: Record<string, Record<string, LL>> = {
  us: { 'New York': [40.7, -74.0], 'Los Angeles': [34.05, -118.24], Chicago: [41.88, -87.63], Houston: [29.76, -95.37], Phoenix: [33.45, -112.07], Philadelphia: [39.95, -75.17], 'San Diego': [32.72, -117.16], Dallas: [32.78, -96.8], Seattle: [47.6, -122.33], Denver: [39.74, -104.99], Boston: [42.36, -71.06], Atlanta: [33.75, -84.39], Miami: [25.76, -80.19], Nashville: [36.16, -86.78] },
  gb: { London: [51.51, -0.13], Manchester: [53.48, -2.24], Birmingham: [52.49, -1.89], Leeds: [53.8, -1.55], Glasgow: [55.86, -4.25], Liverpool: [53.41, -2.98], Bristol: [51.45, -2.59], Edinburgh: [55.95, -3.19], Cardiff: [51.48, -3.18], Belfast: [54.6, -5.93], Newcastle: [54.98, -1.62], Sheffield: [53.38, -1.47], Nottingham: [52.95, -1.15] },
  ca: { Toronto: [43.65, -79.38], Montreal: [45.5, -73.57], Vancouver: [49.28, -123.12], Calgary: [51.05, -114.07], Edmonton: [53.55, -113.49], Ottawa: [45.42, -75.7], Winnipeg: [49.9, -97.14], 'Quebec City': [46.81, -71.21], Halifax: [44.65, -63.58], Victoria: [48.43, -123.37] },
  au: { Sydney: [-33.87, 151.21], Melbourne: [-37.81, 144.96], Brisbane: [-27.47, 153.03], Perth: [-31.95, 115.86], Adelaide: [-34.93, 138.6], Canberra: [-35.28, 149.13], Hobart: [-42.88, 147.33], Darwin: [-12.46, 130.84], 'Gold Coast': [-28.02, 153.4] },
  nz: { Auckland: [-36.85, 174.76], Wellington: [-41.29, 174.78], Christchurch: [-43.53, 172.64], Hamilton: [-37.79, 175.28], Dunedin: [-45.88, 170.5], Tauranga: [-37.69, 176.17] },
  ie: { Dublin: [53.35, -6.26], Cork: [51.9, -8.47], Galway: [53.27, -9.05], Limerick: [52.66, -8.63], Waterford: [52.26, -7.11], Kilkenny: [52.65, -7.25] },
  fr: { Paris: [48.86, 2.35], Marseille: [43.3, 5.37], Lyon: [45.76, 4.84], Toulouse: [43.6, 1.44], Nice: [43.7, 7.27], Nantes: [47.22, -1.55], Strasbourg: [48.57, 7.75], Bordeaux: [44.84, -0.58], Lille: [50.63, 3.06], Montpellier: [43.61, 3.88] },
  de: { Berlin: [52.52, 13.4], Hamburg: [53.55, 9.99], Munich: [48.14, 11.58], Cologne: [50.94, 6.96], Frankfurt: [50.11, 8.68], Stuttgart: [48.78, 9.18], Dusseldorf: [51.23, 6.77], Leipzig: [51.34, 12.37], Dresden: [51.05, 13.74], Hanover: [52.37, 9.73] },
  nl: { Amsterdam: [52.37, 4.9], Rotterdam: [51.92, 4.48], 'The Hague': [52.08, 4.3], Utrecht: [52.09, 5.12], Eindhoven: [51.44, 5.47], Groningen: [53.22, 6.57], Leiden: [52.16, 4.49] },
  se: { Stockholm: [59.33, 18.07], Gothenburg: [57.71, 11.97], Malmo: [55.6, 13.0], Uppsala: [59.86, 17.64], Vasteras: [59.61, 16.54], Orebro: [59.27, 15.21], Linkoping: [58.41, 15.62] },
  no: { Oslo: [59.91, 10.75], Bergen: [60.39, 5.32], Trondheim: [63.43, 10.4], Stavanger: [58.97, 5.73], Tromso: [69.65, 18.96], Drammen: [59.74, 10.2] },
  es: { Madrid: [40.42, -3.7], Barcelona: [41.39, 2.17], Valencia: [39.47, -0.38], Seville: [37.39, -5.98], Zaragoza: [41.65, -0.89], Malaga: [36.72, -4.42], Bilbao: [43.26, -2.93], Granada: [37.18, -3.6], Palma: [39.57, 2.65] },
  it: { Rome: [41.9, 12.5], Milan: [45.46, 9.19], Naples: [40.85, 14.27], Turin: [45.07, 7.69], Palermo: [38.12, 13.36], Genoa: [44.41, 8.93], Bologna: [44.49, 11.34], Florence: [43.77, 11.26], Venice: [45.44, 12.32], Verona: [45.44, 10.99] },
  pt: { Lisbon: [38.72, -9.14], Porto: [41.15, -8.61], Braga: [41.55, -8.42], Coimbra: [40.21, -8.43], Faro: [37.02, -7.93], Funchal: [32.65, -16.91] },
  pl: { Warsaw: [52.23, 21.01], Krakow: [50.06, 19.94], Lodz: [51.76, 19.46], Wroclaw: [51.11, 17.03], Poznan: [52.41, 16.93], Gdansk: [54.35, 18.65], Katowice: [50.26, 19.02] },
  gr: { Athens: [37.98, 23.73], Thessaloniki: [40.64, 22.94], Patras: [38.25, 21.73], Heraklion: [35.34, 25.14], Larissa: [39.64, 22.42] },
  tr: { Istanbul: [41.01, 28.98], Ankara: [39.93, 32.86], Izmir: [38.42, 27.14], Bursa: [40.19, 29.06], Antalya: [36.9, 30.7], Adana: [37.0, 35.32] },
  mx: { 'Mexico City': [19.43, -99.13], Guadalajara: [20.66, -103.35], Monterrey: [25.69, -100.32], Puebla: [19.04, -98.2], Tijuana: [32.51, -117.04], Leon: [21.12, -101.68], Merida: [20.97, -89.62], Cancun: [21.16, -86.85] },
  br: { 'Sao Paulo': [-23.55, -46.63], 'Rio de Janeiro': [-22.91, -43.17], Brasilia: [-15.79, -47.88], Salvador: [-12.97, -38.5], Fortaleza: [-3.73, -38.53], 'Belo Horizonte': [-19.92, -43.94], Recife: [-8.05, -34.9], Curitiba: [-25.43, -49.27] },
  ar: { 'Buenos Aires': [-34.6, -58.38], Cordoba: [-31.42, -64.18], Rosario: [-32.94, -60.65], Mendoza: [-32.89, -68.84], 'La Plata': [-34.92, -57.95], 'Mar del Plata': [-38.0, -57.56] },
  co: { Bogota: [4.71, -74.07], Medellin: [6.24, -75.58], Cali: [3.45, -76.53], Barranquilla: [10.96, -74.8], Cartagena: [10.39, -75.51] },
  jp: { Tokyo: [35.68, 139.69], Osaka: [34.69, 135.5], Yokohama: [35.44, 139.64], Nagoya: [35.18, 136.91], Sapporo: [43.06, 141.35], Kobe: [34.69, 135.2], Kyoto: [35.01, 135.77], Fukuoka: [33.59, 130.4], Hiroshima: [34.39, 132.46], Sendai: [38.27, 140.87] },
  kr: { Seoul: [37.57, 126.98], Busan: [35.18, 129.08], Incheon: [37.46, 126.71], Daegu: [35.87, 128.6], Daejeon: [36.35, 127.38], Gwangju: [35.16, 126.85], Ulsan: [35.54, 129.31] },
  cn: { Shanghai: [31.23, 121.47], Beijing: [39.9, 116.41], Shenzhen: [22.54, 114.06], Guangzhou: [23.13, 113.26], Chengdu: [30.57, 104.07], Hangzhou: [30.27, 120.16], Wuhan: [30.59, 114.31], Xian: [34.34, 108.94], Nanjing: [32.06, 118.8], Chongqing: [29.56, 106.55] },
  sg: { Singapore: [1.35, 103.82] },
  in: { Mumbai: [19.08, 72.88], Delhi: [28.61, 77.21], Bengaluru: [12.97, 77.59], Hyderabad: [17.39, 78.49], Chennai: [13.08, 80.27], Kolkata: [22.57, 88.36], Pune: [18.52, 73.86], Ahmedabad: [23.02, 72.57], Jaipur: [26.91, 75.79], Lucknow: [26.85, 80.95] },
  ph: { Manila: [14.6, 120.98], 'Quezon City': [14.68, 121.04], 'Cebu City': [10.32, 123.89], 'Davao City': [7.19, 125.46], Zamboanga: [6.92, 122.08], Baguio: [16.4, 120.6] },
  id: { Jakarta: [-6.21, 106.85], Surabaya: [-7.25, 112.75], Bandung: [-6.92, 107.62], Medan: [3.6, 98.67], Semarang: [-6.97, 110.42], Denpasar: [-8.65, 115.22], Yogyakarta: [-7.8, 110.36] },
  vn: { 'Ho Chi Minh City': [10.82, 106.63], Hanoi: [21.03, 105.85], 'Da Nang': [16.05, 108.2], 'Hai Phong': [20.84, 106.69], 'Can Tho': [10.05, 105.75], Hue: [16.46, 107.59] },
  eg: { Cairo: [30.04, 31.24], Alexandria: [31.2, 29.92], Giza: [30.01, 31.21], Luxor: [25.69, 32.64], Aswan: [24.09, 32.9], 'Port Said': [31.26, 32.3] },
  ae: { Dubai: [25.2, 55.27], 'Abu Dhabi': [24.45, 54.38], Sharjah: [25.35, 55.42], 'Al Ain': [24.21, 55.74], Ajman: [25.41, 55.51] },
  ma: { Casablanca: [33.57, -7.59], Rabat: [34.02, -6.84], Marrakesh: [31.63, -7.99], Fes: [34.03, -5.0], Tangier: [35.76, -5.83], Agadir: [30.43, -9.6] },
  ng: { Lagos: [6.52, 3.38], Abuja: [9.08, 7.4], Kano: [12.0, 8.52], Ibadan: [7.38, 3.95], 'Port Harcourt': [4.82, 7.03], 'Benin City': [6.34, 5.63], Enugu: [6.52, 7.52] },
  ke: { Nairobi: [-1.29, 36.82], Mombasa: [-4.04, 39.67], Kisumu: [-0.09, 34.77], Nakuru: [-0.3, 36.07], Eldoret: [0.51, 35.27] },
  za: { Johannesburg: [-26.2, 28.05], 'Cape Town': [-33.92, 18.42], Durban: [-29.86, 31.02], Pretoria: [-25.75, 28.19], 'Port Elizabeth': [-33.96, 25.6], Bloemfontein: [-29.09, 26.16] },
};

/** Land you can cross by road or rail (islands and oceans need a plane — or a ferry, short hops only). */
export const LANDMASS: Record<string, string> = {
  us: 'na', ca: 'na', mx: 'na', br: 'sa', ar: 'sa', co: 'sa',
  gb: 'eu', fr: 'eu', de: 'eu', nl: 'eu', se: 'eu', no: 'eu', es: 'eu', it: 'eu', pt: 'eu', pl: 'eu', gr: 'eu', tr: 'eu',
  cn: 'as', in: 'as', vn: 'as', sg: 'as', ae: 'as',
  eg: 'af', ma: 'af', ng: 'af', ke: 'af', za: 'af',
  ie: 'ie', jp: 'jp', kr: 'kr', ph: 'ph', id: 'id', au: 'au', nz: 'nz',
};

export function countryCentre(cid: string): LL {
  const all = Object.values(CITY_LL[cid] ?? {});
  if (!all.length) return [0, 0];
  return [all.reduce((a, x) => a + x[0], 0) / all.length, all.reduce((a, x) => a + x[1], 0) / all.length];
}
export function cityLL(cid: string, city: string): LL { return CITY_LL[cid]?.[city] ?? countryCentre(cid); }

export function distanceKm(a: LL, b: LL): number {
  const R = 6371, toR = Math.PI / 180;
  const dLat = (b[0] - a[0]) * toR, dLon = (b[1] - a[1]) * toR;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * toR) * Math.cos(b[0] * toR) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.min(1, Math.sqrt(h))));
}
