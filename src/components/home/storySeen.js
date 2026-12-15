// Ko'rilgan hikoyalar — bosh sahifa, chat va profil bitta ro'yxatdan foydalanadi (localStorage)
export const SEEN_KEY = 'zumo_stories_seen_v1';

export function readSeen() {
  try {
    return JSON.parse(localStorage.getItem(SEEN_KEY) || '{}') || {};
  } catch {
    return {};
  }
}

// Hikoya "versiyasi": yangi slayd qo'shilsa — yana ko'rilmagan bo'ladi
export const storyVersion = (story) => story?.version || (story?.slides || []).map((x) => x.storyId || x.link).join('|');

export function isStorySeen(story, seen = readSeen()) {
  return Boolean(story) && seen[story.id] === storyVersion(story);
}

export function markStorySeen(story) {
  if (!story) return;
  try {
    const seen = readSeen();
    seen[story.id] = storyVersion(story);
    localStorage.setItem(SEEN_KEY, JSON.stringify(seen));
  } catch {
    /* xotira to'la */
  }
}
