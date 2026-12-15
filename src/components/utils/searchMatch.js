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
