// Ilova ochilishidagi animatsiya: "Z" tezlik chiziqlari bilan uchib kiradi, BUSINESS harflari ketma-ket chiqadi.
// Sessiyada bir marta; "Animatsiyalar" o'chirilgan bo'lsa ko'rsatilmaydi.
import { useEffect, useState } from 'react';
import { useApp } from '../store';

const KEY = 'zb_splash_seen';
// Sahifa yuklanganda bir marta hal qilinadi (komponent qayta o'rnatilsa ham o'zgarmaydi)
const SHOW_ON_LOAD = (() => {
  try {
    if (sessionStorage.getItem(KEY)) return false;
    sessionStorage.setItem(KEY, '1');
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
    const ui = JSON.parse(localStorage.getItem('zb_ui') || '{}');
    return ui.motion !== false;
  } catch { return true; }
})();
const START = Date.now();

export default function Splash() {
  const { t } = useApp();
  const [phase, setPhase] = useState(() => (SHOW_ON_LOAD && Date.now() - START < 2400 ? 'show' : 'done'));

  useEffect(() => {
    if (phase === 'done') return undefined;
    const left = Math.max(0, 1900 - (Date.now() - START));
    const a = phase === 'show' ? setTimeout(() => setPhase('out'), left) : null;
    const b = setTimeout(() => setPhase('done'), phase === 'show' ? left + 550 : 550);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [phase]);

  if (phase === 'done') return null;
  return (
    <div className={`splash ${phase === 'out' ? 'is-out' : ''}`} onClick={() => setPhase('out')} aria-hidden="true">
      <div className="splash__glow" />
      <div className="splash__logo">
        <img src={`${import.meta.env.BASE_URL}logo.jpg`} alt="ZUMO Business" />
        <i className="splash__sweep" />
      </div>
      <div className="splash__tag">ZUMO · {t('splash_tag')}</div>
      <div className="splash__bar"><i /></div>
    </div>
  );
}
