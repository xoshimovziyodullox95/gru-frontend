// Bozor qidiruvi: so'zlarga bo'lib qidiradi (ketma-ketlik shart emas), ruscha/o'zbekcha qo'shimchalarni
// hisobga oladi. Aniq topilmasa — o'xshashlarini (kamida bitta so'z mos) ball bo'yicha qaytaradi.
//
// Odamlar har xil yozadi: «самсунг», «Samsung», «samsunk», «холодильник», «xolodilnik», «айфон».
// Shuning uchun qidiruv so'zi ham, e'lon matni ham BIR XIL "kalit" ko'rinishga keltiriladi:
// kirill → lotin, o‘/g‘ belgilari olib tashlanadi, o'xshash tovushlar birlashtiriladi (x/h, q/k, ph/f ...).

const CYR = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k',
  л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'x', ц: 's',
  ч: 'ch', ш: 'sh', щ: 'sh', ъ: '', ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya',
  ў: 'o', қ: 'q', ғ: 'g', ҳ: 'h',
};

// Keng tarqalgan brend/so'zlarning boshqacha yozilishi → bitta ko'rinish
const ALIASES = [
  [/\b(ayfon|aifon|ayphone|aiphone)/g, 'iphone'],
  [/\b(syaomi|shaomi|ksiaomi|ksyaomi|siaomi|xiomi|xaomi)/g, 'xiaomi'],
  [/\b(noutbuk|notebuk|noutbok)/g, 'noutbuk'],
  [/\b(televizor|tilivizor|televizr)/g, 'televizor'],
];

// Tovushlarni birlashtirish: so'z ichida (kalit uchun)
function phonetic(s) {
  return s
    .replace(/ph/g, 'f')
    .replace(/ts/g, 's')
    .replace(/[xh]/g, 'h')
    .replace(/q/g, 'k')
    .replace(/w/g, 'v')
    .replace(/c(?=[eiy])/g, 's')
    .replace(/c/g, 'k')
    .replace(/ye/g, 'e')
    .replace(/(.)\1+/g, '$1'); // "kk" → "k", "ss" → "s"
}

function norm(s) {
  let t = String(s || '').toLocaleLowerCase('uz-UZ')
    .replace(/[‘’ʻʼ`´']/g, '')
    .replace(/[а-яёўқғҳ]/g, (ch) => CYR[ch] ?? ch);
  for (const [re, to] of ALIASES) t = t.replace(re, to);
  return phonetic(t);
}

export function searchWords(query) {
  return [...new Set(
    norm(query).split(/[^\p{L}\p{N}]+/u).filter((w) => w.length >= 2)
  )].slice(0, 8);
}

// Qo'shimchalarni kesish: кошки/кошек → kosh; muzlatgichlar → muzlatgich; telefonlar → telefon
function stem(w) {
  if (w.length >= 6) {
    const cut = w.replace(/(larni|larga|larda|lardan|lari|lar|ning|ni|ga|da|dan|ami|ov|ah|om|oy|iy|yy|ie|iya|i|a|u|e|y)$/u, '');
    return cut.length >= 4 ? cut : w;
  }
  if (w.length >= 4 && /[aeiouy]$/.test(w)) return w.slice(0, -1);
  return w;
}

// Nechta so'z matnda bor. fuzzy: so'z boshining 4 harfi ("samsunk" ham "sams" bilan topiladi)
export function wordHits(text, words, fuzzy = false) {
  const hay = norm(text);
  let hits = 0;
  for (const w of words) {
    const s = stem(w);
    const key = fuzzy && s.length >= 5 ? s.slice(0, 4) : s;
    if (hay.includes(key)) hits += 1;
  }
  return hits;
}

export { norm as normalizeSearch };

// ============================================================================
// OLX uslubidagi qidiruv: so'z → tushuncha (kategoriya + sinonimlar).
// «телефон», «смартфон», «telefon» → Telefonlar bo'limidagi BARCHA e'lonlar (sarlavhada «telefon»
// so'zi bo'lmasa ham, masalan «Redmi Note 13»). «наушники» → hamma quloqchinlar va h.k.
// Kategoriya nomlari uchala tilda (uz/ru/en) ham qidiriladi.
// ============================================================================

// triggers — foydalanuvchi yozadigan umumiy so'zlar; keys — e'lon matnida shu tushunchani bildiruvchi
// so'zlar (brend/model); cats — 'level1' yoki 'level1/sub'
const CONCEPTS = [
  { triggers: ['telefon', 'смартфон', 'smartfon', 'smartphone', 'phone', 'мобильный', 'mobil', 'mobilnik', 'сотовый', 'sotoviy', 'телефон', 'айфон', 'iphone'],
    keys: ['iphone', 'galaxy', 'redmi', 'poco', 'pixel', 'honor', 'realme', 'tecno', 'infinix', 'oneplus', 'vivo', 'oppo', 'smartfon', 'telefon'],
    cats: ['elektronika/telefonlar', 'almashish/almashish-telefon'] },
  { triggers: ['планшет', 'planshet', 'tablet', 'ipad'], keys: ['ipad', 'planshet', 'tab'], cats: ['elektronika/telefonlar'] },
  { triggers: ['ноутбук', 'noutbuk', 'laptop', 'notebook', 'macbook'], keys: ['macbook', 'noutbuk', 'laptop', 'notebook', 'thinkpad', 'vivobook', 'ideapad'], cats: ['elektronika/noutbuklar', 'elektronika/kompyuterlar'] },
  { triggers: ['компьютер', 'kompyuter', 'computer', 'пк', 'pk', 'pc', 'системник', 'sistemnik'], keys: ['kompyuter', 'computer', 'sistemnik'], cats: ['elektronika/kompyuterlar', 'elektronika/stolusti-pk', 'elektronika/komplektlar', 'elektronika/noutbuklar'] },
  { triggers: ['наушники', 'naushnik', 'quloqchin', 'quloqlik', 'headphone', 'headphones', 'earphone', 'earbuds', 'airpods', 'гарнитура', 'garnitura', 'headset', 'tws'],
    keys: ['airpods', 'buds', 'headset', 'headphone', 'earphone', 'quloqchin', 'naushnik', 'garnitura', 'tws'], cats: ['elektronika/naushnik'] },
  { triggers: ['колонка', 'kolonka', 'speaker', 'акустика', 'akustika', 'динамик', 'dinamik'], keys: ['jbl', 'kolonka', 'speaker', 'akustika', 'soundbar'], cats: ['elektronika/akustika', 'elektronika/portativ-akustika', 'elektronika/tv-audio'] },
  { triggers: ['телевизор', 'televizor', 'телик', 'tv'], keys: ['televizor', 'smart tv', 'tv'], cats: ['elektronika/televizorlar', 'elektronika/tv-audio'] },
  { triggers: ['часы', 'chasy', 'soat', 'watch', 'smartwatch'], keys: ['soat', 'watch', 'chasy'], cats: ['kiyim/soat'] },
  { triggers: ['приставка', 'pristavka', 'playstation', 'ps5', 'ps4', 'xbox', 'konsol', 'консоль', 'джойстик', 'joystick', 'gamepad'], keys: ['playstation', 'ps5', 'ps4', 'xbox', 'dualsense', 'gamepad', 'nintendo'], cats: ['elektronika/oyin', 'elektronika/oyin-aksessuar'] },
  { triggers: ['фотоаппарат', 'fotoapparat', 'камера', 'kamera', 'camera'], keys: ['canon', 'nikon', 'sony alpha', 'gopro', 'kamera', 'camera'], cats: ['elektronika/foto', 'elektronika/raqamli-foto', 'elektronika/videokamera', 'elektronika/kuzatuv'] },
  { triggers: ['холодильник', 'xolodilnik', 'muzlatgich', 'fridge', 'морозильник'], keys: ['muzlatgich', 'xolodilnik'], cats: ['maishiy-texnika/muzlatgichlar'] },
  { triggers: ['стиральная', 'стиралка', 'stiralka', 'kir yuvish', 'washing'], keys: ['kir yuvish', 'stiralka'], cats: ['maishiy-texnika/kir-yuvish'] },
  { triggers: ['кондиционер', 'konditsioner', 'konditsaner', 'кондер'], keys: ['konditsioner'], cats: ['maishiy-texnika/iqlim'] },
  { triggers: ['обогреватель', 'isitgich', 'isitkich', 'heater'], keys: ['isitgich', 'isitkich', 'obogrevatel'], cats: ['maishiy-texnika/isitgich', 'maishiy-texnika/iqlim'] },
  { triggers: ['пылесос', 'pilesos', 'changyutgich', 'vacuum'], keys: ['changyutgich', 'pilesos', 'dyson'], cats: ['maishiy-texnika/changyutgich', 'maishiy-texnika/tozalash'] },
  { triggers: ['машина', 'mashina', 'moshina', 'авто', 'avto', 'автомобиль', 'avtomobil', 'car', 'машину'], keys: ['chevrolet', 'cobalt', 'gentra', 'nexia', 'malibu', 'spark', 'damas', 'byd', 'kia', 'hyundai', 'toyota'], cats: ['transport/avtomobillar', 'yengil-avto', 'transport'] },
  { triggers: ['велосипед', 'velosiped', 'velik', 'bicycle', 'bike'], keys: ['velosiped', 'velik'], cats: ['transport/velosiped', 'sport-hobbi/velo'] },
  { triggers: ['мотоцикл', 'mototsikl', 'мопед', 'moped', 'скутер', 'skuter', 'moto'], keys: ['moto', 'skuter', 'moped'], cats: ['transport/moto', 'transport/mototsikl', 'transport/moped-skuter'] },
  { triggers: ['шины', 'шина', 'shina', 'balon', 'покрышки', 'pokrishka', 'tires', 'диски', 'disk'], keys: ['shina', 'balon', 'disk'], cats: ['transport/shina-disk', 'transport/avtoshina', 'transport/disklar'] },
  { triggers: ['запчасти', 'zapchast', 'ehtiyot qism'], keys: ['zapchast', 'ehtiyot'], cats: ['transport/ehtiyot-qismlar', 'transport/moto-ehtiyot', 'transport/transport-ehtiyot-boshqa'] },
  { triggers: ['одежда', 'odejda', 'kiyim', 'clothes'], keys: [], cats: ['kiyim', 'bolalar/bolalar-kiyimi'] },
  { triggers: ['обувь', 'obuv', 'poyabzal', 'кроссовки', 'krossovka', 'krasofka', 'krasovka', 'туфли', 'tufli', 'ботинки', 'botinka', 'сапоги', 'etik', 'shoes', 'sneakers', 'бутсы', 'butsa'],
    keys: ['krossovka', 'krasofka', 'krasovka', 'krossovki', 'tufli', 'botinka', 'etik', 'butsa', 'sneakers', 'shippak', 'tapochka'], cats: ['kiyim/poyabzal', 'kiyim/ayollar-poyabzal', 'kiyim/erkaklar-poyabzal', 'bolalar/bolalar-poyabzal'] },
  { triggers: ['мебель', 'mebel', 'диван', 'divan', 'шкаф', 'shkaf', 'кровать', 'krovat', 'karavot', 'furniture'], keys: ['divan', 'shkaf', 'krovat', 'karavot', 'stol', 'stul', 'kreslo'],
    cats: ['uy-mebel/mebel', 'uy-mebel/mehmonxona-mebeli', 'uy-mebel/yotoqxona-mebeli', 'uy-mebel/dahliz-mebeli', 'uy-mebel/oshxona-mebeli', 'uy-mebel/vannaxona-mebeli', 'uy-mebel/ofis-mebeli', 'uy-mebel/buyurtma-mebel', 'uy-mebel/bog-mebeli', 'bolalar/bolalar-mebeli'] },
  { triggers: ['игрушки', 'igrushka', 'oyinchoq', 'toys', 'toy'], keys: ['oyinchoq', 'igrushka', 'lego'], cats: ['bolalar/oyinchoqlar'] },
  { triggers: ['коляска', 'kolyaska', 'aravacha'], keys: ['kolyaska', 'aravacha'], cats: ['bolalar/aravacha'] },
  { triggers: ['духи', 'duxi', 'парфюм', 'parfyum', 'atir', 'perfume'], keys: ['atir', 'parfyum', 'duxi'], cats: ['gozallik/parfyumeriya'] },
  { triggers: ['косметика', 'kosmetika', 'cosmetics'], keys: [], cats: ['gozallik/kosmetika'] },
  { triggers: ['украшения', 'ukrashenie', 'taqinchoq', 'кольцо', 'uzuk', 'серьги', 'zirak', 'браслет', 'bilaguzuk', 'jewelry'], keys: ['uzuk', 'zirak', 'bilaguzuk', 'taqinchoq', 'marjon'], cats: ['kiyim/soat', 'kiyim/zargarlik', 'kiyim/bijuteriya'] },
  { triggers: ['сумка', 'sumka', 'рюкзак', 'ryukzak', 'bag', 'backpack'], keys: ['sumka', 'ryukzak', 'portfel'], cats: ['kiyim/sumka'] },
  { triggers: ['кошка', 'koshka', 'mushuk', 'собака', 'sobaka', 'kuchuk', 'щенок', 'котенок', 'cat', 'dog'], keys: ['mushuk', 'kuchuk', 'koshka', 'sobaka'], cats: ['hayvonlar/uy-hayvonlari'] },
  { triggers: ['инструмент', 'instrument', 'asbob', 'дрель', 'drel', 'болгарка', 'bolgarka', 'шуруповерт', 'shurupovert', 'tools'], keys: ['drel', 'bolgarka', 'shurupovert', 'perforator', 'asbob'], cats: ['qurilish/asboblar', 'qurilish/qol-asbob', 'qurilish/elektr-asbob', 'qurilish/benzo-asbob', 'qurilish/pnevmo-asbob', 'qurilish/asbob-boshqa'] },
  { triggers: ['книга', 'kniga', 'kitob', 'book', 'books'], keys: ['kitob', 'kniga'], cats: ['sport-hobbi/kitoblar', 'sport-hobbi/bukinistika'] },
  { triggers: ['тренажер', 'trenajer', 'trenajyor', 'гантели', 'ganteli', 'gantel', 'штанга', 'shtanga'], keys: ['gantel', 'shtanga', 'trenajyor', 'trenajer'], cats: ['sport-hobbi/trenajyor', 'sport-hobbi/sport-anjomlari', 'sport-hobbi/atletika'] },
  { triggers: ['микроволновка', 'mikrovolnovka', 'microwave'], keys: ['mikrovolnovka', 'mikroto'], cats: ['maishiy-texnika/mikroto-lqin'] },
];

const STOP = new Set(['va', 'uchun', 'bilan', 'i', 'v', 'na', 'dlya', 'and', 'for', 'the', 'of', 'boshka', 'drugoe', 'other', 'prochie', 'prochee', 'raznoe', 'inie']);

const toKeys = (text) => norm(text).split(/[^\p{L}\p{N}]+/u).filter((w) => w && !STOP.has(w));
const isNum = (w) => /^\d+$/.test(w);

// q (foydalanuvchi so'zi) va t (lug'at/kategoriya so'zi) bir xil ma'nodami: biri ikkinchisining boshi
function sameRoot(q, t) {
  const a = stem(q); const b = stem(t);
  if (a === b) return true;
  if (a.length >= 4 && b.startsWith(a)) return true;
  if (b.length >= 4 && a.startsWith(b)) return true;
  return false;
}

// Matndagi so'zlardan birortasi key bilan boshlanadimi (so'z o'rtasidan emas: «tel» «hotel»ga tushmaydi)
function hasWord(tokens, key) {
  if (!key) return false;
  if (key.includes(' ')) return tokens.joined.includes(key);
  // Qisqa so'zni kesmaymiz: «phone»→«fon» «fonar»ga, «часы»→«chas» «частота»ga tushib qolardi
  const st = stem(key);
  const k = st.length >= 5 ? st : key;
  for (const w of tokens.list) {
    if (isNum(k)) { if (w === k || (w.startsWith(k) && !/\d/.test(w[k.length]))) return true; continue; }
    if (k.length < 3 ? w === k : w.startsWith(k)) return true;
  }
  return false;
}
// Bitta harf xato (samsunk → samsung, naushniki → naushnik): Damerau-Levenshtein ≤ max
function nearWord(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return false;
  const prev2 = []; let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i += 1) {
    const cur = [i]; let best = i;
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
      cur[j] = v; if (v < best) best = v;
    }
    if (best > max) return false;
    prev2.splice(0, prev2.length, ...prev); prev = cur;
  }
  return prev[b.length] <= max;
}
function typoHit(tokens, q) {
  if (q.length < 5 || isNum(q)) return false;
  const max = q.length >= 8 ? 2 : 1;
  return tokens.list.some((w) => w.length >= 4 && (nearWord(q, w, max) || (w.length > q.length && nearWord(q, w.slice(0, q.length), max))));
}
const tokenize = (text) => { const list = toKeys(text); return { list, joined: ` ${list.join(' ')} ` }; };

// Kategoriya daraxti (backenddan, uchala tilda) → har bir bo'lim uchun nom so'zlari
function categoryIndex(rawCategories) {
  const out = [];
  for (const cat of rawCategories || []) {
    const words = (name) => [name?.uz, name?.ru, name?.en].flatMap((n) => toKeys(n || '')).filter((w) => w.length >= 3);
    out.push({ key: cat.id, words: [...words(cat.name), ...words(cat.short), ...toKeys(cat.id.replace(/-/g, ' '))] });
    for (const sub of cat.subs || []) {
      if (sub.id === 'boshqa') continue;
      out.push({ key: `${cat.id}/${sub.id}`, words: [...words(sub.name), ...toKeys(sub.id.replace(/-/g, ' '))] });
    }
  }
  return out;
}

// Qidiruv: har so'z uchun kengaytma (sinonim, brendlar, kategoriyalar) tayyorlanadi.
// item: { title, text (tavsif va boshqalar), cats: ['level1', 'level1/sub'] }
export function createSearch(query, rawCategories) {
  const fullNorm = ` ${toKeys(query).join(' ')} `;
  const words = [...new Set(toKeys(query).filter((w) => w.length >= 2 || isNum(w)))].slice(0, 8);
  const catIdx = categoryIndex(rawCategories);

  const plan = words.map((q) => {
    const keys = new Set([q]);
    const strongCats = new Set();
    for (const c of CONCEPTS) {
      const hit = c.triggers.some((t) => {
        const tn = toKeys(t).join(' ');
        return tn.includes(' ') ? fullNorm.includes(` ${tn} `) && tn.split(' ').includes(q) : sameRoot(q, tn);
      });
      if (!hit) continue;
      c.cats.forEach((x) => strongCats.add(x));
      c.keys.forEach((k) => keys.add(toKeys(k).join(' ')));
      c.triggers.forEach((k) => keys.add(toKeys(k).join(' ')));
    }
    const nameCats = new Set();
    if (q.length >= 3 && !isNum(q)) {
      for (const c of catIdx) if (c.words.some((w) => sameRoot(q, w))) nameCats.add(c.key);
    }
    return { q, keys: [...keys].filter(Boolean), strongCats, nameCats };
  });

  const inCats = (set, cats) => cats.some((c) => set.has(c));

  // ball: 0 — mos emas. strict=true bo'lsa hamma so'z topilgan (aniq natija)
  function score(item) {
    const title = tokenize(item.title);
    const body = tokenize(item.text);
    const cats = item.cats || [];
    let total = 0; let matched = 0;
    for (const p of plan) {
      let s = 0;
      if (hasWord(title, p.q)) s = 10;
      else if (p.keys.some((k) => hasWord(title, k))) s = 7;
      else if (typoHit(title, p.q)) s = 6;
      // Tushunchaning o'z bo'limi eng kuchli: «телефон» → avval telefonlar, keyin telefon aksessuarlari
      if (inCats(p.strongCats, cats)) s = 12 + (s ? 3 : 0);
      else if (inCats(p.nameCats, cats)) s = s ? s + 1 : 6;
      if (!s && (hasWord(body, p.q) || p.keys.some((k) => hasWord(body, k)))) s = 3;
      if (s) matched += 1;
      total += s;
    }
    return { score: total, strict: plan.length > 0 && matched === plan.length };
  }

  // Xato yozilgan so'zlar uchun (o'xshashlar): so'z boshining 4 harfi
  function fuzzy(item) {
    const hay = tokenize(`${item.title} ${item.text}`);
    let s = 0;
    for (const p of plan) {
      const k = stem(p.q);
      const key = k.length >= 5 ? k.slice(0, 4) : k;
      if (hay.list.some((w) => w.startsWith(key))) s += 1;
    }
    return s;
  }

  return { words, empty: words.length === 0, score, fuzzy };
}
