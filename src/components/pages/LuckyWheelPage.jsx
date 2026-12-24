// Omadli g'ildirak — kuniga 1 marta. Natijani server hisoblaydi, bu yerda faqat animatsiya va ko'rinish.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Copy, ExternalLink, X, ChevronDown, Volume2, VolumeX } from 'lucide-react';
import api from '../services/api';
import { getImageUrl } from '../utils/imageUrl';
import { safeGoBack } from '../utils/navigation.js';
import { followWheel, isWheelMuted, playResult, playTick, setWheelMuted, unlockWheelSound } from '../utils/wheelSound.js';
import '../../styles/luckyWheel.css';

const SPIN_MS = 5200;
const PRIZE_KEYS = ['iphone', 'airpods', 'cap', 'tshirt', 'thermos'];
const PRIZE_IMG = Object.fromEntries(PRIZE_KEYS.map((k) => [k, `/images/wheel/${k}.webp`]));
const PRIZE_IMG_SM = Object.fromEntries(PRIZE_KEYS.map((k) => [k, `/images/wheel/${k}-sm.webp`]));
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
      viewBox="-92 -92 184 184"
      style={{ transform: `rotate(${rotation}deg)`, transition: spinning ? `transform ${SPIN_MS}ms cubic-bezier(.12,.72,.08,1)` : 'none' }}
      role="img"
      aria-label="Omadli g‘ildirak"
    >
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
              {seg.type === 'part' || seg.type === 'gift' ? (
                <image href={PRIZE_IMG_SM[seg.prize]} x="-12" y="-9" width="24" height="24" preserveAspectRatio="xMidYMid meet" />
              ) : seg.type === 'yandex' ? (
                <image href="/images/wheel/yandex-plus-sm.webp" x="-10" y="-7" width="20" height="20" />
              ) : (
                <g transform="translate(0 3)">
                  <circle r="10" fill="#ffc53d" stroke="#e09b00" strokeWidth="1.5" />
                  <text y="4" textAnchor="middle" fontSize="10" fontWeight="900" fill="#8a5a00">Z</text>
                </g>
              )}
              <text y="-17" textAnchor="middle" fontSize="6.6" fontWeight="800" fill={ink}>{seg.label}</text>
            </g>
          </g>
        );
      })}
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

const fmtDate = (d) => {
  const x = new Date(d);
  const p = (v) => String(v).padStart(2, '0');
  return `${p(x.getDate())}.${p(x.getMonth() + 1)}.${x.getFullYear()} ${p(x.getHours())}:${p(x.getMinutes())}`;
};

// Coin hamyoni: balans va qaysi kuni qancha tushgani
function CoinsSheet({ coins, onClose, onCoins }) {
  const [items, setItems] = useState(null);
  const [mine, setMine] = useState(null);
  const [picked, setPicked] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    api.get('/wheel/history')
      .then((r) => alive && setItems(r.data.items || []))
      .catch(() => alive && setFailed(true));
    api.get('/wheel/listings').then((r) => alive && setMine(r.data)).catch(() => {});
    return () => { alive = false; };
  }, []);

  const price = mine?.boost?.coins || 50;
  const boost = async () => {
    if (busy || !picked) return;
    setBusy(true);
    setMsg('');
    try {
      const { data } = await api.post('/wheel/boost', { listingId: picked });
      onCoins(data.coins);
      setMine((m) => ({ ...m, items: m.items.map((x) => (x.id === picked ? { ...x, topUntil: data.topUntil } : x)) }));
      setItems((h) => [{ id: `b${Date.now()}`, coins: -price, kind: 'boost', at: Date.now() }, ...(h || [])]);
      setPicked(null);
      setMsg('E’lon TOP’ga chiqdi!');
    } catch (err) {
      setMsg(err.response?.data?.error || 'TOP’ga chiqarib bo‘lmadi');
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="lw-modal lw-modal--sheet" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="lw-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="lw-sheet__head">
          <h3>Mening coinlarim</h3>
          <button type="button" className="lw-modal__x" onClick={onClose} aria-label="Yopish"><X size={18} /></button>
        </div>
        <div className="lw-wallet"><CoinIcon size={44} /><div><strong>{coins}</strong><span>coin bor</span></div></div>
        <p className="lw-wallet__note">Coinlar akkauntingizda saqlanadi: telefonni almashtirsangiz ham yo‘qolmaydi.</p>
        {mine && (
          <>
            <h4 className="lw-wallet__title">E’lonni TOP’ga chiqarish</h4>
            <p className="lw-wallet__note">{price} coin — e’loningiz {mine.boost.hours} soat ro‘yxat boshida turadi.</p>
            {mine.items.length === 0 && <p className="lw-wallet__note">Hozircha sizda faol e’lon yo‘q.</p>}
            {mine.items.length > 0 && (
              <div className="lw-mine">
                {mine.items.map((x) => (
                  <button key={x.id} type="button" className={picked === x.id ? 'is-on' : ''} disabled={Boolean(x.topUntil)} onClick={() => setPicked(x.id)} aria-pressed={picked === x.id}>
                    <img src={getImageUrl(x.image)} alt="" loading="lazy" />
                    <span>{x.title}</span>
                    {x.topUntil && <em>TOP · {fmtDate(x.topUntil).slice(-5)} gacha</em>}
                  </button>
                ))}
              </div>
            )}
            {mine.items.length > 0 && (
              <button type="button" className="lw-modal__ok" onClick={boost} disabled={busy || !picked || coins < price}>
                {coins < price ? `Yana ${price - coins} coin kerak` : picked ? `TOP’ga chiqarish — ${price} coin` : 'E’lonni tanlang'}
              </button>
            )}
            {msg && <p className="lw-wallet__note" role="status"><b>{msg}</b></p>}
          </>
        )}
        <h4 className="lw-wallet__title">Tarix</h4>
        {failed && <p className="lw-error">Tarixni yuklab bo‘lmadi</p>}
        {!failed && !items && <p className="lw-wallet__note">Yuklanmoqda…</p>}
        {items?.length === 0 && <p className="lw-wallet__note">Hali coin yo‘q. G‘ildirakni aylantiring!</p>}
        {items?.length > 0 && (
          <ul className="lw-history">
            {items.map((i) => <li key={i.id}><span>{fmtDate(i.at)}{i.kind === 'boost' && ' · TOP e’lon'}{i.kind === 'game' && ' · Zumik o‘yini'}</span><strong className={i.coins < 0 ? 'is-out' : ''}>{i.coins > 0 ? `+${i.coins}` : i.coins}</strong></li>)}
          </ul>
        )}
      </div>
    </div>
  );
}

export default function LuckyWheelPage() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [result, setResult] = useState(null);
  const [toast, setToast] = useState('');
  const [params] = useSearchParams();
  const [showCoins, setShowCoins] = useState(params.get('coins') === '1');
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
          <button type="button" className="lw-round" onClick={toggleSound} aria-pressed={!muted} aria-label={muted ? 'Ovozni yoqish' : 'Ovozni o‘chirish'}>
            {muted ? <VolumeX size={19} /> : <Volume2 size={19} />}
          </button>
        </header>

        <button type="button" className="lw-coins" onClick={() => setShowCoins(true)} aria-label="Mening coinlarim">
          <CoinIcon size={22} />
          <strong>{data?.coins ?? '—'}</strong>
          <span>coin</span>
          <ChevronDown size={16} />
        </button>

        <div className="lw-stage">
          <Wheel svgRef={wheelRef} segs={segs} rotation={rotation} spinning={spinning} />
          <img className="lw-frame" src="/images/wheel/frame.webp" alt="" aria-hidden="true" />
          <div className="lw-hub" aria-hidden="true"><img src="/images/wheel/zumo-z.webp" alt="" /></div>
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

        {data?.gifts && (
          <section>
            <h2 className="lw-title">ZUMO sovg‘alari</h2>
            <div className="lw-gifts">
              {data.gifts.map((g) => (
                <article key={g.key} className="lw-gift">
                  <div className="lw-gift__img"><img src={PRIZE_IMG[g.key]} alt="" loading="lazy" /></div>
                  <strong>{g.title}</strong>
                  {g.claimed && <small>Yutib olindi 🎉</small>}
                </article>
              ))}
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

      {showCoins && data && <CoinsSheet coins={data.coins} onClose={() => setShowCoins(false)} onCoins={(c) => setData((d) => ({ ...d, coins: c }))} />}

      {toast && <div className="lw-toast">{toast}</div>}
    </div>
  );
}
