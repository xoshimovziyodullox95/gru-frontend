import { useEffect, useState } from 'react';

const COUNT = 8;
const cache = new Map(); // src -> [dataURL]

// Manba videodan kichik kadrlar (lenta fon rasmi). Ishlamasa bo'sh qaytadi.
export function useThumbs(src, duration) {
  const [fresh, setFresh] = useState({ src: '', list: [] });
  const thumbs = cache.get(src) || (fresh.src === src ? fresh.list : []);
  useEffect(() => {
    if (!src || !duration || cache.has(src)) return undefined;
    let cancelled = false;
    const v = document.createElement('video');
    Object.assign(v, { muted: true, playsInline: true, preload: 'auto', src });
    v.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:0;pointer-events:none';
    document.body.appendChild(v);
    const once = (ev) => new Promise((res) => {
      const timer = setTimeout(() => res(false), 4000);
      v.addEventListener(ev, () => { clearTimeout(timer); res(true); }, { once: true });
    });
    (async () => {
      v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
      v.load();
      v.play().then(() => v.pause()).catch(() => {});
      if (!(await once('loadeddata'))) return;
      const out = [];
      for (let i = 0; i < COUNT && !cancelled; i += 1) {
        v.currentTime = Math.min(duration - 0.05, ((i + 0.5) / COUNT) * duration);
        if (!(await once('seeked'))) break;
        await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
        const w = v.videoWidth; const h = v.videoHeight;
        if (!w || !h) break;
        const c = document.createElement('canvas');
        const k = 96 / Math.max(w, h);
        c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
        c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
        try { out.push(c.toDataURL('image/jpeg', 0.6)); } catch { break; }
        if (!cancelled) setFresh({ src, list: [...out] });
      }
      if (out.length === COUNT) cache.set(src, out);
    })();
    return () => { cancelled = true; v.removeAttribute('src'); v.load(); v.remove(); };
  }, [src, duration]);
  return thumbs;
}
export const THUMB_COUNT = COUNT;
