import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import api from '../services/api';
import '../../styles/updatePrompt.css';

// Do'kondagi yangi versiya haqida eslatadi (faqat telefon ilovasida).
const SNOOZE_KEY = 'zumo_update_snooze';
const SNOOZE_MS = 24 * 60 * 60 * 1000;

const cmpVersion = (a, b) => {
  const pa = String(a || '').split('.').map(Number);
  const pb = String(b || '').split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i += 1) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d) return d;
  }
  return 0;
};

export default function UpdatePrompt() {
  const [update, setUpdate] = useState(null);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return undefined;
    let cancelled = false;
    (async () => {
      try {
        const platform = Capacitor.getPlatform();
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
    })();
    return () => { cancelled = true; };
  }, []);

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
