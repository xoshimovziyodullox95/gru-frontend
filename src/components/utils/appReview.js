// Ilovani baholash (App Store / Google Play'ning o'z oynasi, ilovadan chiqmasdan).
// Foydalanuvchi ilovada jami ~1 soat faol bo'lganidan keyin, tinch paytda (bosh sahifa/tab ildizida)
// bir marta so'raladi; keyingisi kamida 120 kundan so'ng. Apple/Google o'zlari ham cheklaydi
// (iOS: yiliga 3 marta), shuning uchun oyna har doim ham chiqmasligi mumkin — bu normal.
import { Capacitor } from '@capacitor/core';

const USE_KEY = 'zumo_active_seconds';
const ASKED_KEY = 'zumo_review_asked_at';
const NEED_SECONDS = 60 * 60;
const AGAIN_MS = 120 * 24 * 3600 * 1000;
const TICK = 30;

const num = (k) => { try { return Number(localStorage.getItem(k)) || 0; } catch { return 0; } };
const save = (k, v) => { try { localStorage.setItem(k, String(v)); } catch { /* yo'q */ } };

let started = false;
/** Faol (ekranda ochiq) vaqtni hisoblashni boshlaydi. Bir marta chaqiriladi. */
export function startUsageTracking() {
  if (started || typeof document === 'undefined') return;
  started = true;
  setInterval(() => {
    if (document.visibilityState === 'visible') save(USE_KEY, num(USE_KEY) + TICK);
  }, TICK * 1000);
}

/** Shartlar bajarilsa — tizim baholash oynasini so'raydi. */
export async function maybeAskForReview() {
  if (!Capacitor.isNativePlatform()) return false;
  if (num(USE_KEY) < NEED_SECONDS) return false;
  const asked = num(ASKED_KEY);
  if (asked && Date.now() - asked < AGAIN_MS) return false;
  save(ASKED_KEY, Date.now());
  try {
    const { AppReview } = await import('@capawesome/capacitor-app-review');
    await AppReview.requestReview();
    return true;
  } catch {
    return false;
  }
}
