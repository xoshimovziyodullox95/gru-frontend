// Backend manzili: asosiy (o'z domenimiz) + zaxira.
// Ilova do'konga bir marta chiqadi, server esa keyin ko'chishi mumkin. Asosiy manzil ishlamasa
// (DNS hali sozlanmagan yoki server o'chiq) ilova o'zi zaxiraga o'tadi — foydalanuvchi sezmaydi.
const PRIMARY = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/, '');
const FALLBACK = (import.meta.env.VITE_API_URL_FALLBACK || '').replace(/\/$/, '');
const STORE_KEY = 'zumo_api_base';
const PROBE_TIMEOUT_MS = 4000;

const read = () => {
  try {
    const saved = localStorage.getItem(STORE_KEY);
    return saved === PRIMARY || (FALLBACK && saved === FALLBACK) ? saved : null;
  } catch {
    return null;
  }
};

let current = read() || PRIMARY;

const remember = (base) => {
  current = base;
  try { localStorage.setItem(STORE_KEY, base); } catch { /* bo'sh */ }
};

/** Hozirgi API manzili (…/api bilan) */
export const getApiUrl = () => current;

/** Hozirgi backend manzili (…/api siz) — rasm, socket uchun */
export const getBackendOrigin = () => current.replace(/\/api$/, '');

async function reachable(base) {
  try {
    const res = await fetch(`${base}/app-version`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/** Tarmoq xatosida chaqiriladi: boshqa manzilga o'tadi. O'tgan bo'lsa true. */
export function switchApiBase() {
  if (!FALLBACK) return false;
  remember(current === PRIMARY ? FALLBACK : PRIMARY);
  return true;
}

/* Ilova ochilganda: asosiy manzil ishlasa — shuni, bo'lmasa zaxirani tanlaydi */
let probed = null;
export function probeApiBase() {
  if (!FALLBACK || probed) return probed || Promise.resolve(current);
  probed = (async () => {
    if (await reachable(PRIMARY)) remember(PRIMARY);
    else if (await reachable(FALLBACK)) remember(FALLBACK);
    return current;
  })();
  return probed;
}
