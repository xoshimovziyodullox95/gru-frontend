// Ko'rilgan hikoyalar — bosh sahifa, chat va profil BITTA ro'yxatdan foydalanadi (localStorage).
// { at:    { [hikoya id]: oxirgi ochilgan vaqt },
//   keys:  { [slayd kaliti]: vaqt }  — halqa kulrang bo'lishi uchun (ochilganda hamma slaydi yoziladi),
//   shown: { [slayd kaliti]: vaqt }  — haqiqatan ekranda ko'ringan slaydlar (qolgan joydan davom etish uchun) }
import { useSyncExternalStore } from 'react';

const SEEN_KEY = 'zumo_stories_seen_v2';
const SEEN_MAX = 600;
const listeners = new Set();
let cache = null;

export function readSeen() {
  if (cache) return cache;
  let v = {};
  try {
    v = JSON.parse(localStorage.getItem(SEEN_KEY) || '{}') || {};
  } catch {
    /* buzilgan yozuv */
  }
  cache = { at: v.at || {}, keys: v.keys || {}, shown: v.shown || {} };
  return cache;
}

// Xotira o'smasin: eng eski yozuvlar tashlanadi
const trim = (map) => {
  const list = Object.entries(map);
  return list.length <= SEEN_MAX ? map : Object.fromEntries(list.sort((a, b) => b[1] - a[1]).slice(0, SEEN_MAX));
};

function save(next) {
  cache = { at: trim(next.at), keys: trim(next.keys), shown: trim(next.shown) };
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify(cache));
  } catch {
    /* xotira to'la */
  }
  listeners.forEach((fn) => fn());
}

const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
export const useStorySeen = () => useSyncExternalStore(subscribe, readSeen);

const slideKey = (sl) => sl.storyId || sl.link || sl.image || '';

// Instagram kabi: halqa faqat haqiqatan yangi narsa qo'shilganda rangli bo'ladi. Avtomatik hikoyalarda
// (tovarlar, ustalar) oxirgi ko'rishdan oldin yaratilgani ham yangi emas — saralash o'zgarsa halqa qayta yonmaydi.
// Odam qo'ygan slayd esa faqat o'zi ko'rilgan bo'lsa "ko'rilgan".
export function isStorySeen(story, seen = readSeen()) {
  const viewedAt = seen.at[story?.id];
  if (!viewedAt) return false;
  return story.slides.every((sl) => seen.keys[slideKey(sl)] || (!sl.storyId && sl.at && sl.at <= viewedAt));
}

export function markStorySeen(story) {
  const seen = readSeen();
  if (!story || isStorySeen(story, seen)) return;
  const now = Date.now();
  const keys = { ...seen.keys };
  story.slides.forEach((sl) => { const k = slideKey(sl); if (k) keys[k] = now; });
  save({ ...seen, at: { ...seen.at, [story.id]: now }, keys });
}

export function markSlideShown(slide) {
  const seen = readSeen();
  const k = slideKey(slide);
  if (k && !seen.shown[k]) save({ ...seen, shown: { ...seen.shown, [k]: Date.now() } });
}

// Hikoya qaysi slayddan boshlanadi: birinchi ko'rilmaganidan; hammasi ko'rilgan bo'lsa — boshidan
export function firstUnseenSlide(story, seen = readSeen()) {
  return Math.max(0, (story?.slides || []).findIndex((sl) => !seen.shown[slideKey(sl)]));
}
