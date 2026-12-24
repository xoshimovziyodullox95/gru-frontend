// Omadli g'ildirak — kuniga 1 marta. Natijani server hisoblaydi, bu yerda faqat animatsiya va ko'rinish.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Info, Copy, ExternalLink, X, ChevronDown, Volume2, VolumeX } from 'lucide-react';
import api from '../services/api';
import { safeGoBack } from '../utils/navigation.js';
import { followWheel, isWheelMuted, playResult, playTick, setWheelMuted, unlockWheelSound } from '../utils/wheelSound.js';
import '../../styles/luckyWheel.css';

const SPIN_MS = 5200;
const PRIZE_IMG = { iphone: '/images/wheel/iphone.webp', airpods: '/images/wheel/airpods.webp' };
const PRIZE_IMG_SM = { iphone: '/images/wheel/iphone-sm.webp', airpods: '/images/wheel/airpods-sm.webp' };
// Bo'laklar navbatma-navbat: to'q ko'k / oq — bosh sahifa uslubida
const FILL = ['#0b3fb3', '#ffffff', '#1e6bff', '#eef4ff'];
const INK = ['#ffffff', '#0b3fb3', '#ffffff', '#0b3fb3'];

function Countdown({ to }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const left = Math.max(0, to - now);
  const pad = (v) => String(v).padStart(2, '0');
  return <span>{pad(Math.floor(left / 3600000))}:{pad(Math.floor((left % 3600000) / 60000))}:{pad(Math.floor((left % 60000) / 1000))}</span>;
}

function CoinIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#ffc53d" stroke="#e09b00" strokeWidth="2" />
      <text x="12" y="16.5" textAnchor="middle" fontSize="12" fontWeight="900" fill="#8a5a00">Z</text>
    </svg>
  );
}

function Wheel({ segs, rotation, spinning, svgRef }) {
  const n = segs.length || 8;
  const slice = 360 / n;
  const R = 92;
  return (
    <svg
      ref={svgRef}
      className="lw-wheel"
      viewBox="-100 -100 200 200"
      style={{ transform: `rotate(${rotation}deg)`, transition: spinning ? `transform ${SPIN_MS}ms cubic-bezier(.12,.72,.08,1)` : 'none' }}
      role="img"
      aria-label="Omadli g‘ildirak"
    >
      <defs>
        <radialGradient id="lwHub" cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#3d8bff" />
          <stop offset="100%" stopColor="#0b3fb3" />
        </radialGradient>
      </defs>
      {segs.map((seg, i) => {
        const a0 = ((i * slice - 90) * Math.PI) / 180;
        const a1 = (((i + 1) * slice - 90) * Math.PI) / 180;
        const mid = (i + 0.5) * slice - 90;
        const fill = FILL[i % FILL.length];
        const ink = INK[i % INK.length];
        return (
          <g key={seg.key}>
            <path d={`M0 0 L${R * Math.cos(a0)} ${R * Math.sin(a0)} A${R} ${R} 0 0 1 ${R * Math.cos(a1)} ${R * Math.sin(a1)} Z`} fill={fill} />
            <g transform={`rotate(${mid}) translate(58 0) rotate(90)`}>
              {seg.type === 'part' ? (
                <image href={PRIZE_IMG_SM[seg.prize]} x="-14" y="-10" width="28" height="28" preserveAspectRatio="xMidYMid meet" />
              ) : seg.type === 'yandex' ? (
                <image href="/images/wheel/yandex-plus-sm.webp" x="-11" y="-8" width="22" height="22" />
              ) : (
                <g transform="translate(0 3)">
                  <circle r="10" fill="#ffc53d" stroke="#e09b00" strokeWidth="1.5" />
                  <text y="4" textAnchor="middle" fontSize="10" fontWeight="900" fill="#8a5a00">Z</text>
                </g>
              )}
              <text y="-17" textAnchor="middle" fontSize="7.6" fontWeight="800" fill={ink}>{seg.label}</text>
            </g>
          </g>
        );
      })}
      {/* Oltin hoshiya va chiroqlar */}
      <circle r={R + 3} fill="none" stroke="#f5b300" strokeWidth="7" />
      {Array.from({ length: 24 }, (_, i) => {
        const a = (i * 15 * Math.PI) / 180;
        return <circle key={i} cx={(R + 3) * Math.cos(a)} cy={(R + 3) * Math.sin(a)} r="1.9" className={i % 2 ? 'lw-bulb' : 'lw-bulb lw-bulb--alt'} />;
      })}
      <circle r="19" fill="url(#lwHub)" stroke="#fff" strokeWidth="3" />
      <text y="6" textAnchor="middle" fontSize="17" fontWeight="900" fill="#fff" fontStyle="italic">Z</text>
    </svg>
  );
}

function PrizeCard({ prizeKey, prize, owned }) {
  const total = prize.parts;
  const count = owned.length;
  return (
    <article className="lw-card">
      <div className="lw-card__img"><img src={PRIZE_IMG[prizeKey]} alt={prize.title} loading="lazy" /></div>
      <div className="lw-card__body">
        <strong>{prize.title}</strong>
        <small>{prize.claimed ? 'Yutib olindi 🎉' : `${count}/${total} qism yig‘ildi`}</small>
        <div className="lw-pieces" style={{ gridTemplateColumns: `repeat(${total}, 1fr)` }}>
          {Array.from({ length: total }, (_, i) => i + 1).map((p) => (
            <span key={p} className={`lw-piece ${owned.includes(p) ? 'is-on' : ''} ${p === total ? 'is-final' : ''}`}>
              {owned.includes(p) ? '✓' : p}
            </span>
          ))}
        </div>
        <em>Oxirgi qism: {prize.finalLabel}</em>
      </div>
    </article>
  );
}

export default function LuckyWheelPage() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [result, setResult] = useState(null);
  const [showRules, setShowRules] = useState(false);
  const [toast, setToast] = useState('');
  const [muted, setMuted] = useState(isWheelMuted);
  const wheelRef = useRef(null);
  const stopTicks = useRef(null);
  const spinTimer = useRef(null);

  // Sahifadan chiqilganda ovoz va taymer to'xtaydi
  useEffect(() => () => {
    stopTicks.current?.();
    clearTimeout(spinTimer.current);
  }, []);

  const toggleSound = () => {
    const next = !muted;
    setWheelMuted(next);
    setMuted(next);
    unlockWheelSound();
  };

  const load = useCallback(async () => {
    try {
      const res = await api.get('/wheel');
      setData(res.data);
      setError('');
    } catch (err) {
      setError(err.response?.data?.error || 'G‘ildirakni yuklab bo‘lmadi');
    }
  }, []);

  // To'liq ekran sahifa: global navbar uchun body'dagi yuqori bo'shliqni olib tashlaymiz
  useLayoutEffect(() => {
    document.body.classList.add('no-global-navbar-offset');
    return () => document.body.classList.remove('no-global-navbar-offset');
  }, []);

  useEffect(() => {
    const first = setTimeout(load, 0);
    return () => clearTimeout(first);
  }, [load]);

  const segs = useMemo(() => data?.segments || [], [data]);
  const slice = 360 / (segs.length || 8);

  const spin = async () => {
    if (spinning || !data?.canSpin) return;
    unlockWheelSound();
    setSpinning(true);
    setResult(null);
    setError('');
    try {
      const res = await api.post('/wheel/spin');
      const { result: won, state } = res.data;
      const target = 360 - (won.index * slice + slice / 2);
      const base = rotation - (rotation % 360);
      setRotation(base + 360 * 7 + target);
      stopTicks.current?.();
      if (wheelRef.current) stopTicks.current = followWheel(wheelRef.current, slice, playTick);
      spinTimer.current = setTimeout(() => {
        stopTicks.current?.();
        setSpinning(false);
        setResult(won);
        setData(state);
        playResult(won.wonPrize ? 'win' : won.part || won.segment === 'yandex' ? 'part' : 'coin');
        try { navigator.vibrate?.([30, 40, 60]); } catch { /* yo'q */ }
      }, SPIN_MS + 150);
    } catch (err) {
      setSpinning(false);
      setError(err.response?.data?.error || 'Aylantirishda xatolik');
      load();
    }
  };

  const copyYandex = async () => {
    try {
      await navigator.clipboard.writeText(data.yandex.code || data.yandex.url);
      setToast(data.yandex.code ? 'Promokod nusxalandi' : 'Havola nusxalandi');
      setTimeout(() => setToast(''), 1800);
    } catch { /* yo'q */ }
  };

  const resultImg = result?.prize ? PRIZE_IMG[result.prize] : null;

  return (
    <div className="lw-page">
      <div className="lw-hero">
        <span className="lw-snow" aria-hidden="true" />
        <header className="lw-head">
          <button type="button" className="lw-round" onClick={() => safeGoBack(navigate)} aria-label="Orqaga"><ArrowLeft size={20} /></button>
          <h1>Omadli g‘ildirak</h1>
          <button type="button" className="lw-round" onClick={() => setShowRules(true)} aria-label="Qoidalar"><Info size={19} /></button>
        </header>

        <div className="lw-coins">
          <CoinIcon size={22} />
          <strong>{data?.coins ?? '—'}</strong>
          <span>coin</span>
        </div>
        <button type="button" className="lw-round lw-sound" onClick={toggleSound} aria-pressed={!muted} aria-label={muted ? 'Ovozni yoqish' : 'Ovozni o‘chirish'}>
          {muted ? <VolumeX size={19} /> : <Volume2 size={19} />}
        </button>

        <div className="lw-stage">
          <div className="lw-pointer" aria-hidden="true" />
          <Wheel svgRef={wheelRef} segs={segs} rotation={rotation} spinning={spinning} />
        </div>

        <button type="button" className="lw-spin" onClick={spin} disabled={!data?.canSpin || spinning}>
          {spinning ? 'Aylanmoqda…' : data?.canSpin ? 'AYLANTIRISH' : <>Keyingi urinish <Countdown to={data?.nextSpinAt || 0} /></>}
        </button>
        <p className="lw-hint">Har kuni 1 marta bepul</p>
      </div>

      <main className="lw-body">
        {error && <p className="lw-error">{error}</p>}

        {data && (
          <section>
            <h2 className="lw-title">Asosiy sovrinlar</h2>
            <div className="lw-cards">
              <PrizeCard prizeKey="iphone" prize={data.prizes.iphone} owned={data.parts.iphone} />
              <PrizeCard prizeKey="airpods" prize={data.prizes.airpods} owned={data.parts.airpods} />
            </div>
          </section>
        )}

        {data?.yandex && (
          <section className="lw-yandex">
            <div className="lw-yandex__banner">
              <img src="/images/wheel/yandex-plus-banner.webp" alt="Yandex Plus" />
              <span className="lw-yandex__ad">Reklama</span>
            </div>
            <div className="lw-yandex__inner">
              <strong>Sizning sovg‘angiz — Yandex Plus</strong>
              <small>Yandex Plus’ning yangi foydalanuvchilari uchun bepul muddat</small>
              {data.yandex.code && (
                <button type="button" className="lw-yandex__code" onClick={copyYandex}>
                  <span>{data.yandex.code}</span>
                  <Copy size={16} />
                </button>
              )}
              <a className="lw-yandex__go" href={data.yandex.url} target="_blank" rel="noopener noreferrer">
                Sovg‘ani olish <ExternalLink size={16} />
              </a>
            </div>
          </section>
        )}

        <button type="button" className="lw-rules-btn" onClick={() => setShowRules(true)}>
          Aksiya qoidalari <ChevronDown size={16} />
        </button>
      </main>

      {result && (
        <div className="lw-modal" role="dialog" aria-modal="true" onClick={() => setResult(null)}>
          <div className={`lw-modal__card ${result.wonPrize ? 'is-win' : ''}`} onClick={(e) => e.stopPropagation()}>
            <button type="button" className="lw-modal__x" onClick={() => setResult(null)} aria-label="Yopish"><X size={18} /></button>
            <div className="lw-modal__art">
              {resultImg ? <img src={resultImg} alt="" /> : result.segment === 'yandex' ? <img src="/images/wheel/yandex-plus.webp" alt="Yandex Plus" /> : <CoinIcon size={84} />}
            </div>
            <h3>{result.wonPrize ? 'Tabriklaymiz!' : result.part ? `${result.part}-qism sizda!` : result.coins ? `+${result.coins} coin` : result.segment === 'yandex' ? 'Yandex Plus sovg‘a!' : 'Sovrin!'}</h3>
            <p>{result.message}</p>
            <button type="button" className="lw-modal__ok" onClick={() => setResult(null)}>Zo‘r!</button>
          </div>
        </div>
      )}

      {showRules && data?.rules && (
        <div className="lw-modal lw-modal--sheet" role="dialog" aria-modal="true" onClick={() => setShowRules(false)}>
          <div className="lw-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="lw-sheet__head">
              <h3>Aksiya qoidalari</h3>
              <button type="button" className="lw-modal__x" onClick={() => setShowRules(false)} aria-label="Yopish"><X size={18} /></button>
            </div>
            <ol>{data.rules.map((r) => <li key={r}>{r}</li>)}</ol>
          </div>
        </div>
      )}

      {toast && <div className="lw-toast">{toast}</div>}
    </div>
  );
}
