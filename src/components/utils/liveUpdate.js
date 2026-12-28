// "Havodan yangilash": web qismning yangi yig'masi fonda yuklanadi va ilova keyingi ochilganda ishga tushadi.
// Yangi yig'ma ochilmay qolsa (ready() 20 soniyada chaqirilmasa) plagin o'zi do'kondagi holatiga qaytaradi.
import { Capacitor } from '@capacitor/core';

// Ilovaga yangi plagin qo'shilsa yoki almashsa shu raqam +1 bo'ladi (scripts/ota-release.mjs ham shuni o'qiydi)
export const NATIVE_API = 1;
/* global __BUILD_ID__ */
const BUILD = Number(__BUILD_ID__);
const BASE = 'https://api.zumo.net.uz/api/ota';
const BAD_KEY = 'zumo_ota_bad';
const RECHECK_MS = 10 * 60 * 1000;
let checkedAt = 0;
let busy = false;

async function check(LiveUpdate) {
  if (busy || Date.now() - checkedAt < RECHECK_MS) return;
  busy = true;
  checkedAt = Date.now();
  try {
    const res = await fetch(`${BASE}/latest?nativeApi=${NATIVE_API}`, { cache: 'no-store' });
    const { build } = await res.json();
    if (!build || Number(build) <= BUILD || localStorage.getItem(BAD_KEY) === build) return;
    const { bundleId: next } = await LiveUpdate.getNextBundle();
    if (next === build) return;
    const { bundleIds } = await LiveUpdate.getDownloadedBundles();
    if (!bundleIds.includes(build)) {
      await LiveUpdate.downloadBundle({ bundleId: build, url: `${BASE}/files/${build}`, artifactType: 'manifest' });
    }
    await LiveUpdate.setNextBundle({ bundleId: build });
  } catch {
    // internet uzildi yoki yuklanmadi — ilova keyingi safar ekranga chiqqanda qayta uriniladi
    checkedAt = 0;
  } finally {
    busy = false;
  }
}

// Ilova ekranga chiqqandan keyin chaqiriladi
export async function startLiveUpdate() {
  if (!Capacitor.isNativePlatform() || !Capacitor.isPluginAvailable('LiveUpdate')) return;
  try {
    const { LiveUpdate } = await import('@capawesome/capacitor-live-update');
    const { rollback, previousBundleId } = await LiveUpdate.ready();
    if (rollback && previousBundleId) localStorage.setItem(BAD_KEY, previousBundleId);
    setTimeout(() => check(LiveUpdate), 5000);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') check(LiveUpdate);
    });
  } catch {
    // plagin javob bermadi — ilova odatdagidek ishlayveradi
  }
}
