// Backend manzili (…/api siz) — rasm, video va chat fayllari shu yerdan olinadi
import { getBackendOrigin } from './apiBase';

export function getImageUrl(path) {
  if (!path) return '/images/zumo-placeholder.svg';
  if (/^(https?:|data:|blob:)/.test(path)) return path;   // to'liq manzil yoki qurilmadagi vaqtinchalik fayl
  return `${getBackendOrigin()}${path}`;
}
// Savat/sevimlilar kabi joylarda saqlangan rasm — kartochkadagi bilan bir xil: server yo'llari
// (/uploads/..., /images/equipment/...) to'liq manzilga aylanadi, faqat ilovaning ZUMO belgisi joyida qoladi
export function resolveMediaUrl(path, fallback = '/images/zumo-placeholder.svg') {
  if (!path || path === fallback) return fallback;
  if (/^(https?:|data:|blob:)/.test(path)) return path;
  return getImageUrl(path);
}

// Kartochka uchun yengil nusxa: server yangi rasmlarni hq-….webp (katta) va hq-…-sm.webp (kichik) qilib saqlaydi
export function getCardImageUrl(path) {
  return getImageUrl(path).replace(/(\/hq-[^/]+)\.webp$/, '$1-sm.webp');
}
