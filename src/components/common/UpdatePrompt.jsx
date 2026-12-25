import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import api from '../services/api';
import { startLiveUpdate } from '../utils/liveUpdate';
import '../../styles/updatePrompt.css';

// Do'kondagi yangi versiya haqida eslatadi (faqat telefon ilovasida).
// Android: Google Play'ning rasmiy oynasi (orqa fonda yuklaydi). Play'dan o'rnatilmagan bo'lsa va iOS'da — o'z oynamiz.
const SNOOZE_KEY = 'zumo_update_snooze';
const SNOOZE_MS = 24 * 60 * 60 * 1000;
const RECHECK_MS = 3 * 60 * 60 * 1000; // ilova yopilmay turib qayta ochilganda ham tekshiramiz

const cmpVersion = (a, b) => {
  const pa = String(a || '').split('.').map(Number);
  const pb = String(b || '').split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i += 1) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d) return d;
  }
  return 0;
};

const PLAY_SNOOZE_KEY = 'zumo_play_update_snooze';
const UPDATE_AVAILABLE = 2;
const DOWNLOADED = 11;
const RESULT_CANCELED = 1;

// true — Play o'zi hal qildi (o'z oynamiz kerak emas); false — Play javob bermadi
async function tryPlayUpdate(onDownloaded) {
  try {
    const { AppUpdate } = await import('@capawesome/capacitor-app-update');
    const info = await AppUpdate.getAppUpdateInfo();
    if (info.installStatus === DOWNLOADED) {
      onDownloaded();
      return true;
    }
    if (info.updateAvailability !== UPDATE_AVAILABLE) return info.updateAvailability !== 0;
    if (!info.flexibleUpdateAllowed) return false;
    const code = String(info.availableVersionCode || '');
    const snooze = JSON.parse(localStorage.getItem(PLAY_SNOOZE_KEY) || 'null');
    if (snooze?.v === code && Date.now() - snooze.at < SNOOZE_MS) return true;
    await AppUpdate.removeAllListeners();
    await AppUpdate.addListener('onFlexibleUpdateStateChange', (s) => {
      if (s.installStatus === DOWNLOADED) onDownloaded();
    });
    const res = await AppUpdate.startFlexibleUpdate();
    if (res.code === RESULT_CANCELED) {
      localStorage.setItem(PLAY_SNOOZE_KEY, JSON.stringify({ v: code, at: Date.now() }));
    }
    return res.code <= RESULT_CANCELED;
  } catch {
    return false;
  }
}

export default function UpdatePrompt() {
  const [update, setUpdate] = useState(null);
  const [ready, setReady] = useState(false); // Play yuklab bo'ldi — qayta ishga tushirish kerak

  useEffect(() => { startLiveUpdate(); }, []);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return undefined;
    let cancelled = false;
    let checkedAt = 0;
    const check = async () => {
      checkedAt = Date.now();
      try {
        const platform = Capacitor.getPlatform();
        if (platform === 'android' && (await tryPlayUpdate(() => !cancelled && setReady(true)))) return;
        const { App } = await import('@capacitor/app');
        const info = await App.getInfo();
        const { data } = await api.get('/app-version');
        let latest = null;
        let url = null;
        if (platform === 'android' && data?.android) {
          if (Number(info.build) < Number(data.android.code)) {
            latest = data.android.name;
            url = data.android.url;
          }
        } else if (platform === 'ios' && data?.ios?.version) {
          if (cmpVersion(info.version, data.ios.version) < 0) {
            latest = data.ios.version;
            url = data.ios.url;
          }
        }
        if (!latest || cancelled) return;
        const snooze = JSON.parse(localStorage.getItem(SNOOZE_KEY) || 'null');
        if (snooze?.v === latest && Date.now() - snooze.at < SNOOZE_MS) return;
        setUpdate({ latest, url });
      } catch {
        // tarmoq xatosi — jim o'tamiz
      }
    };
    check();
    const onVisible = () => {
      if (document.visibilityState === 'visible' && Date.now() - checkedAt > RECHECK_MS) check();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => { cancelled = true; document.removeEventListener('visibilitychange', onVisible); };
  }, []);

  if (ready) {
    const install = async () => {
      const { AppUpdate } = await import('@capawesome/capacitor-app-update');
      await AppUpdate.completeFlexibleUpdate().catch(() => setReady(false));
    };
    return (
      <div className="update-ready" role="status">
        <span>Yangi versiya yuklandi</span>
        <button type="button" onClick={install}>O‘rnatish</button>
      </div>
    );
  }

  if (!update) return null;

  const later = () => {
    localStorage.setItem(SNOOZE_KEY, JSON.stringify({ v: update.latest, at: Date.now() }));
    setUpdate(null);
  };
  const go = () => {
    later();
    window.location.href = update.url;
  };

  return (
    <div className="update-prompt" role="dialog" aria-modal="true">
      <div className="update-prompt__card">
        <div className="update-prompt__icon">🚀</div>
        <h3>Yangi versiya chiqdi</h3>
        <p>ZUMO {update.latest} tayyor: yangi imkoniyatlar va tuzatishlar. Yangilab oling!</p>
        <button type="button" className="update-prompt__go" onClick={go}>Yangilash</button>
        <button type="button" className="update-prompt__later" onClick={later}>Keyinroq</button>
      </div>
    </div>
  );
}
