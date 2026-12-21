// Real cities and real place names. Map positions are lon/lat.
export const CITIES = [
  {
    id: 'amd', name: ['અમદાવાદ', 'अहमदाबाद', 'Ahmedabad'], lonlat: [72.58, 23.02],
    walls: [0xe9c46a, 0xf4a261, 0xdeb887, 0xc9a27e, 0xf1e3c6, 0xb5838d, 0x9fc5b0, 0xe07a5f, 0xd4a373],
    roof: [0xb7b2a8, 0xa89f91, 0xc2b8a3],
    areas: [
      { id: 'khadia', name: ['ખાડિયા પોળ', 'खाड़िया पोल', 'Khadia Pol'], kind: 'pol', seed: 11, desc: ['જૂની પોળ, ચબૂતરો અને સાંકડી ગલીઓ', 'पुरानी पोल, चबूतरा और तंग गलियाँ', 'Old pol, bird-feeder tower and narrow lanes'] },
      { id: 'raipur', name: ['રાયપુર દરવાજા', 'रायपुर दरवाज़ा', 'Raipur Darwaja'], kind: 'pol', seed: 12, desc: ['રાયપુરના ભજીયા અને ઊંચા ધાબા', 'रायपुर के भजिये और ऊँची छतें', 'Raipur bhajiya and tall terraces'] },
      { id: 'manek', name: ['માણેક ચોક', 'माणेक चौक', 'Manek Chowk'], kind: 'chowk', seed: 13, desc: ['ખાણી-પીણીનો મોટો ચોક', 'खाने-पीने का बड़ा चौक', 'The big food square'] },
      { id: 'kankaria', name: ['કાંકરિયા તળાવ', 'कांकरिया झील', 'Kankaria Lake'], kind: 'lake', seed: 14, desc: ['ગોળ તળાવ ફરતે ધાબા', 'गोल झील के चारों ओर छतें', 'Terraces around the round lake'] },
      { id: 'river', name: ['સાબરમતી રિવરફ્રન્ટ', 'साबरमती रिवरफ्रंट', 'Sabarmati Riverfront'], kind: 'river', seed: 15, desc: ['નદી કિનારે ખુલ્લો પવન', 'नदी किनारे खुली हवा', 'Open wind by the river'] },
      { id: 'law', name: ['લૉ ગાર્ડન', 'लॉ गार्डन', 'Law Garden'], kind: 'garden', seed: 16, desc: ['બગીચો અને રાતનું બજાર', 'बगीचा और रात का बाज़ार', 'Garden and night market'] },
    ],
  },
  {
    id: 'srt', name: ['સુરત', 'सूरत', 'Surat'], lonlat: [72.83, 21.17],
    walls: [0x8ecae6, 0xa8dadc, 0xffd6a5, 0xcaffbf, 0xfdffb6, 0xffadad, 0xbdb2ff, 0xf6bd60, 0x84a59d],
    roof: [0xbdbdbd, 0xa3a3a3, 0xc7c0b5],
    areas: [
      { id: 'rander', name: ['રાંદેર', 'रांदेर', 'Rander'], kind: 'pol', seed: 21, desc: ['તાપી પાસેનો જૂનો વિસ્તાર', 'तापी के पास पुराना इलाका', 'Old quarter near the Tapi'] },
      { id: 'chowkbazaar', name: ['ચોક બજાર', 'चौक बाज़ार', 'Chowk Bazaar'], kind: 'chowk', seed: 22, desc: ['સુરતી ખમણ અને લોચો', 'सूरती खमण और लोचो', 'Surti khaman and locho'] },
      { id: 'gopipura', name: ['ગોપીપુરા', 'गोपीपुरा', 'Gopipura'], kind: 'pol', seed: 23, desc: ['ગીચ ઘરો, ઘણા પતંગબાજ', 'घने घर, बहुत पतंगबाज़', 'Packed houses, lots of flyers'] },
      { id: 'tapi', name: ['તાપી રિવરફ્રન્ટ, અડાજણ', 'तापी रिवरफ्रंट, अडाजण', 'Tapi Riverfront, Adajan'], kind: 'river', seed: 24, desc: ['નદી પરથી જોરદાર પવન', 'नदी से तेज़ हवा', 'Strong wind off the river'] },
    ],
  },
  {
    id: 'vdr', name: ['વડોદરા', 'वडोदरा', 'Vadodara'], lonlat: [73.18, 22.31],
    walls: [0xf2e8cf, 0xe9d8a6, 0xee9b00, 0xca6702, 0xbb3e03, 0xd8c3a5, 0xa3b18a, 0xf4f1de, 0xe6ccb2],
    roof: [0xb08968, 0xa89f91, 0xc2b8a3],
    areas: [
      { id: 'mandvi', name: ['માંડવી દરવાજો', 'मांडवी दरवाज़ा', 'Mandvi Gate'], kind: 'gate', seed: 31, desc: ['ચાર દરવાજાવાળો માંડવી', 'चार दरवाज़ों वाला मांडवी', 'The four-arched Mandvi'] },
      { id: 'raopura', name: ['રાવપુરા', 'रावपुरा', 'Raopura'], kind: 'pol', seed: 32, desc: ['જૂના વડોદરાની પોળો', 'पुराने वडोदरा की पोलें', 'Old Vadodara pols'] },
      { id: 'sayaji', name: ['સયાજીબાગ', 'सयाजीबाग', 'Sayajibaug'], kind: 'garden', seed: 33, desc: ['મોટો બાગ, વૃક્ષો', 'बड़ा बाग़, पेड़', 'Big garden with trees'] },
      { id: 'lvp', name: ['લક્ષ્મી વિલાસ પેલેસ', 'लक्ष्मी विलास पैलेस', 'Laxmi Vilas Palace'], kind: 'palace', seed: 34, desc: ['મહેલ પાસેના ધાબા', 'महल के पास की छतें', 'Terraces near the palace'] },
    ],
  },
];

export const KITE_TYPES = [
  { id: 'saadi', name: ['સાદી પતંગ', 'सादी पतंग', 'Plain kite'], price: 0, speed: 1.0, lift: 1.0, stab: 1.0, size: 1.0 },
  { id: 'ghensiyo', name: ['ઘેંસિયો', 'घेंसियो', 'Ghensiyo'], price: 300, speed: 0.95, lift: 1.15, stab: 1.3, size: 1.05 },
  { id: 'chil', name: ['ચીલ', 'चील', 'Chil'], price: 600, speed: 1.35, lift: 1.05, stab: 0.9, size: 1.0 },
  { id: 'adhiyo', name: ['અઢિયો (મોટી)', 'अढ़ियो (बड़ी)', 'Adhiyo (big)'], price: 900, speed: 1.05, lift: 1.35, stab: 1.2, size: 1.35 },
  { id: 'pavalo', name: ['પાવલો', 'पावलो', 'Pavalo'], price: 1400, speed: 1.3, lift: 1.3, stab: 1.25, size: 1.15 },
];
export const MANJOS = [
  { id: 'saado', name: ['સાદો દોરો', 'सादा धागा', 'Plain string'], price: 0, str: 1.0, col: 0xffffff },
  { id: 'surti', name: ['સુરતી માંજો', 'सूरती मांजा', 'Surti manja'], price: 500, str: 1.35, col: 0xff5fa2 },
  { id: 'nav', name: ['9 તારનો માંજો', '9 तार मांजा', '9-ply manja'], price: 1200, str: 1.75, col: 0xffd23f },
  { id: 'loh', name: ['લોખંડી માંજો (સૌથી પાકો)', 'लोहे जैसा मांजा', 'Iron-strong manja'], price: 0, str: 3.0, col: 0xff3b3b },
];
export const FIRKIS = [
  { id: 'nani', name: ['નાની ફીરકી', 'छोटी फिरकी', 'Small spool'], price: 0, len: 45 },
  { id: 'moti', name: ['મોટી ફીરકી', 'बड़ी फिरकी', 'Big spool'], price: 400, len: 70 },
  { id: 'jumbo', name: ['જમ્બો ફીરકી', 'जंबो फिरकी', 'Jumbo spool'], price: 1000, len: 100 },
  { id: 'anant', name: ['અનંત ફીરકી (ખૂટે જ નહીં)', 'अनंत फिरकी', 'Endless spool'], price: 0, len: 600 },
];
export const DECOR = [
  { id: 'lights', price: 200 }, { id: 'toran', price: 150 }, { id: 'umbrella', price: 180 },
  { id: 'gadla', price: 120 }, { id: 'speaker', price: 220 }, { id: 'flags', price: 100 },
];
export const FOODS = [
  { id: 'undhiyu', e: '🥘', name: ['ઊંધિયું', 'उंधियू', 'Undhiyu'], en: 60 },
  { id: 'jalebi', e: '🥨', name: ['જલેબી', 'जलेबी', 'Jalebi'], en: 35 },
  { id: 'chikki', e: '🍬', name: ['ચીક્કી', 'चिक्की', 'Chikki'], en: 30 },
  { id: 'bor', e: '🫐', name: ['બોર', 'बेर', 'Ber (jujube)'], en: 20 },
  { id: 'fafda', e: '🥖', name: ['ફાફડા', 'फाफड़ा', 'Fafda'], en: 40 },
  { id: 'ladoo', e: '🟤', name: ['તલના લાડુ', 'तिल के लड्डू', 'Til ladoo'], en: 35 },
];
export const KITE_COLORS = [
  ['red', 0xe63946], ['yellow', 0xffd23f], ['green', 0x2a9d8f], ['blue', 0x3a86ff],
  ['pink', 0xff5fa2], ['orange', 0xf77f00], ['purple', 0x8338ec], ['black', 0x222222],
];
export const PATTERNS = ['saadi', 'adhi', 'trikon', 'aankh', 'patta', 'taaro'];
export const PATTERN_NAMES = {
  saadi: ['સાદી', 'सादी', 'Plain'], adhi: ['અડધી', 'आधी', 'Half'], trikon: ['ત્રિકોણ', 'त्रिकोण', 'Triangle'],
  aankh: ['આંખ', 'आँख', 'Eyes'], patta: ['પટ્ટા', 'पट्टे', 'Stripes'], taaro: ['તારો', 'तारा', 'Star'],
};
export const STICKERS = ['', '⭐', '🦚', '🌞', '🪷', '🔥', '❤️', '🐯', '🕉️', '🇮🇳'];

export const STORY = [
  { id: 'fly1', need: ['launch', 1], coins: 50, t: ['પહેલી પતંગ ચગાવો', 'पहली पतंग उड़ाओ', 'Fly your first kite'] },
  { id: 'cut1', need: ['cut', 1], coins: 100, t: ['પહેલો પેચ જીતો', 'पहला पेच जीतो', 'Win your first pech'] },
  { id: 'loot1', need: ['loot', 1], coins: 80, t: ['એક પતંગ લૂંટો', 'एक पतंग लूटो', 'Grab a cut kite'] },
  { id: 'bird1', need: ['bird', 1], coins: 100, t: ['એક પક્ષી બચાવો', 'एक पक्षी बचाओ', 'Save an injured bird'] },
  { id: 'manjo', need: ['manjo', 1], coins: 60, t: ['જાતે માંજો બનાવો', 'खुद मांजा बनाओ', 'Make your own manja'] },
  { id: 'garba', need: ['garba', 1], coins: 80, t: ['સાંજે ગરબા રમો', 'शाम को गरबा खेलो', 'Play garba in the evening'] },
  { id: 'tukkal', need: ['tukkal', 1], coins: 60, t: ['રાતે તુક્કલ ઉડાડો', 'रात को तुक्कल उड़ाओ', 'Release a lantern at night'] },
  { id: 'dada', need: ['dada', 1], coins: 300, t: ['દાદાની પતંગ કાપો', 'दादा की पतंग काटो', 'Cut Dada’s kite'] },
  { id: 'surat', need: ['visit_srt', 1], coins: 100, t: ['સુરત જાઓ', 'सूरत जाओ', 'Visit Surat'] },
  { id: 'vdr', need: ['visit_vdr', 1], coins: 100, t: ['વડોદરા જાઓ', 'वडोदरा जाओ', 'Visit Vadodara'] },
  { id: 'cut10', need: ['cut', 10], coins: 300, t: ['10 પતંગ કાપો', '10 पतंग काटो', 'Cut 10 kites'] },
  { id: 'loot10', need: ['loot', 10], coins: 300, t: ['10 પતંગ લૂંટો', '10 पतंग लूटो', 'Grab 10 kites'] },
  { id: 'design', need: ['design', 1], coins: 50, t: ['તમારી પતંગ ડિઝાઇન કરો', 'अपनी पतंग डिज़ाइन करो', 'Design your own kite'] },
  { id: 'cut50', need: ['cut', 50], coins: 1000, t: ['50 પતંગ કાપો: ઉસ્તાદ!', '50 पतंग काटो: उस्ताद!', 'Cut 50 kites: Ustad!'] },
];
export const DAILY_POOL = [
  { k: 'cut', n: 3, coins: 80, t: ['આજે {n} પતંગ કાપો', 'आज {n} पतंग काटो', 'Cut {n} kites today'] },
  { k: 'cut', n: 6, coins: 160, t: ['આજે {n} પતંગ કાપો', 'आज {n} पतंग काटो', 'Cut {n} kites today'] },
  { k: 'loot', n: 2, coins: 70, t: ['આજે {n} પતંગ લૂંટો', 'आज {n} पतंग लूटो', 'Grab {n} kites today'] },
  { k: 'loot', n: 4, coins: 140, t: ['આજે {n} પતંગ લૂંટો', 'आज {n} पतंग लूटो', 'Grab {n} kites today'] },
  { k: 'bird', n: 1, coins: 90, t: ['{n} પક્ષી બચાવો', '{n} पक्षी बचाओ', 'Save {n} bird'] },
  { k: 'garba', n: 1, coins: 60, t: ['ગરબા રમો', 'गरबा खेलो', 'Play garba'] },
  { k: 'eat', n: 3, coins: 40, t: ['{n} વાર નાસ્તો કરો', '{n} बार नाश्ता करो', 'Eat {n} snacks'] },
  { k: 'tukkal', n: 2, coins: 60, t: ['{n} તુક્કલ ઉડાડો', '{n} तुक्कल उड़ाओ', 'Release {n} lanterns'] },
];
