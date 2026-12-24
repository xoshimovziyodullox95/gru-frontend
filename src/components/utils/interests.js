// "Siz uchun" lenta: foydalanuvchi qaysi bo'limdagi tovarlarni ko'rsa, o'sha yo'nalish tepaga chiqadi.
// Qiziqish faqat telefonda (localStorage) saqlanadi — serverga yuk yo'q, mehmon uchun ham ishlaydi.

const KEY = 'zumo_interests_v1';
const HALF_LIFE_DAYS = 14; // eski qiziqish 2 haftada yarmiga tushadi
const MAX_KEYS = 60;

function read() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
    return raw && typeof raw === 'object' ? raw : {};
  } catch {
    return {};
  }
}

function decayed(entry, now) {
  if (!entry) return 0;
  const days = (now - (entry.t || now)) / 86400000;
  return (entry.s || 0) * Math.pow(0.5, days / HALF_LIFE_DAYS);
}

/** Qiziqish qo'shish: ko'rish = 1, savat/saralangan = 3. */
export function trackInterest(level1, category, weight = 1) {
  if (!level1) return;
  try {
    const now = Date.now();
    const data = read();
    const bump = (k, w) => { data[k] = { s: decayed(data[k], now) + w, t: now }; };
    bump(level1, weight);
    if (category) bump(`${level1}/${category}`, weight);
    const keys = Object.keys(data);
    if (keys.length > MAX_KEYS) {
      keys.sort((a, b) => decayed(data[a], now) - decayed(data[b], now))
        .slice(0, keys.length - MAX_KEYS)
        .forEach((k) => delete data[k]);
    }
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // xotira yopiq bo'lsa — oddiy lenta
  }
}

/** { 'elektronika': 0.8, 'elektronika/naushnik': 1, ... } — 0..1 oralig'ida */
export function getInterests() {
  const now = Date.now();
  const data = read();
  const out = {};
  let max = 0;
  for (const [k, v] of Object.entries(data)) {
    const s = decayed(v, now);
    if (s > 0.05) { out[k] = s; max = Math.max(max, s); }
  }
  if (max > 0) for (const k of Object.keys(out)) out[k] /= max;
  return out;
}

// Sessiya davomida barqaror, lekin har kirishda biroz boshqacha tartib (lenta "jonli" tursin)
const SESSION_SALT = Math.random();
function jitter(id) {
  let h = 0;
  const s = `${id}${SESSION_SALT}`;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return ((h >>> 0) % 1000) / 1000;
}

/**
 * Tovarlarni "siz uchun" tartibida qaytaradi:
 *  - qiziqqan bo'lim/kichik bo'lim tovarlari yuqoriroq;
 *  - yangiligi ham hisobga olinadi, lekin bitta katta yuklama (bir sotuvchining 100 ta e'loni) lentani bosib ketmaydi;
 *  - ketma-ket bir xil sotuvchi yoki bir xil kichik bo'lim 2 tadan oshmaydi.
 * get: item → { id, level1, category, sellerId, createdAt }
 */
// Coin evaziga ko'tarilgan (boosted) e'lonlar har doim boshida
export function rankForYou(items, get) {
  const ranked = rankByInterest(items, get);
  const top = ranked.filter((x) => x.boosted);
  return top.length ? [...top, ...ranked.filter((x) => !x.boosted)] : ranked;
}

function rankByInterest(items, get) {
  if (!Array.isArray(items) || items.length < 3) return items || [];
  const interests = getInterests();
  const hasInterests = Object.keys(interests).length > 0;
  const now = Date.now();

  // Har sotuvchining nechanchi e'loni — ko'p e'lonli sotuvchining keyingilari pastroq
  const sellerSeen = new Map();
  const scored = items
    .map((item) => ({ item, f: get(item) }))
    .sort((a, b) => new Date(b.f.createdAt || 0) - new Date(a.f.createdAt || 0))
    .map(({ item, f }) => {
      const n = (sellerSeen.get(f.sellerId) || 0) + 1;
      sellerSeen.set(f.sellerId, n);
      const ageDays = Math.max(0, (now - new Date(f.createdAt || 0)) / 86400000);
      const fresh = Math.pow(0.5, ageDays / 20); // 20 kunda yarmi
      const interest = hasInterests
        ? Math.max(interests[`${f.level1}/${f.category}`] || 0, (interests[f.level1] || 0) * 0.6)
        : 0;
      const sellerPenalty = 1 / Math.sqrt(n); // 1, 0.71, 0.58, 0.5 ...
      const score = (fresh * 0.3 + interest * 1.2 + jitter(f.id) * 0.45) * sellerPenalty;
      return { item, f, score };
    })
    .sort((a, b) => b.score - a.score);

  // Xilma-xillik: ketma-ket bir sotuvchi / bir kichik bo'lim 2 tadan oshmasin
  const out = [];
  const pool = [...scored];
  while (pool.length) {
    const last = out.slice(-2);
    let idx = pool.findIndex(({ f }) => !(last.length === 2
      && (last.every((x) => x.f.sellerId === f.sellerId)
        || last.every((x) => `${x.f.level1}/${x.f.category}` === `${f.level1}/${f.category}`))));
    if (idx < 0) idx = 0;
    out.push(pool.splice(idx, 1)[0]);
  }
  return out.map((x) => x.item);
}

/** Server javobidagi Equipment obyekti uchun tayyor "get" */
export const equipmentFeatures = (e) => ({
  id: e._id || e.id,
  level1: e.level1,
  category: e.category,
  sellerId: String(e.userId?._id || e.userId || ''),
  createdAt: e.createdAt,
});
