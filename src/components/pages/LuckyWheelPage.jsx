// Omadli g'ildirak — kuniga 1 marta. Natijani server hisoblaydi, bu yerda faqat animatsiya.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Coins, Gift, Info, Music2, Smartphone, Headphones, Copy, ExternalLink } from 'lucide-react';
import api from '../services/api';
import { safeGoBack } from '../utils/navigation';
import '../../styles/luckyWheel.css';

const COLORS = ['#0b5cff', '#ff8a00', '#12a150', '#7c3aed', '#e11d48', '#0891b2', '#f59e0b', '#1e293b'];
const SPIN_MS = 4800;

function segIcon(seg) {
  if (seg.type === 'part' && seg.prize === 'iphone') return '📱';
  if (seg.type === 'part' && seg.prize === 'airpods') return '🎧';
  if (seg.type === 'yandex') return '🎵';
  return '🪙';
}

function Countdown({ to }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const left = Math.max(0, to - now);
  const h = String(Math.floor(left / 3600000)).padStart(2, '0');
  const m = String(Math.floor((left % 3600000) / 60000)).padStart(2, '0');
  const s = String(Math.floor((left % 60000) / 1000)).padStart(2, '0');
  return <span>{h}:{m}:{s}</span>;
}

function PartsRow({ icon, title, total, owned, finalLabel, claimed }) {
  return (
    <div className="lw-prize">
      <div className="lw-prize__head">
        <span className="lw-prize__icon">{icon}</span>
        <div>
          <strong>{title}</strong>
          <small>{claimed ? 'Yutib olingan' : `Oxirgi qism: ${finalLabel}`}</small>
        </div>
      </div>
      <div className="lw-parts" style={{ gridTemplateColumns: `repeat(${total}, 1fr)` }}>
        {Array.from({ length: total }, (_, i) => i + 1).map((p) => (
          <span key={p} className={`lw-part ${owned.includes(p) ? 'is-on' : ''}`}>{p}</span>
        ))}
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
  const [showRules, setShowRules] = useState(false);
  const pending = useRef(null);

  const load = useCallback(async () => {
    try {
      const res = await api.get('/wheel');
      setData(res.data);
      setError('');
    } catch (err) {
      setError(err.response?.data?.error || 'G‘ildirakni yuklab bo‘lmadi');
    }
  }, []);

  useEffect(() => {
    const first = setTimeout(load, 0);
    return () => clearTimeout(first);
  }, [load]);

  const segs = useMemo(() => data?.segments || [], [data]);
  const n = segs.length || 8;
  const slice = 360 / n;

  const spin = async () => {
    if (spinning || !data?.canSpin) return;
    setSpinning(true);
    setResult(null);
    try {
      const res = await api.post('/wheel/spin');
      const { result: r, state } = res.data;
      pending.current = { r, state };
      // Tanlangan bo'lak tepadagi ko'rsatkichga kelsin: bo'lak markazi = index*slice + slice/2
      const target = 360 - (r.index * slice + slice / 2);
      const base = rotation - (rotation % 360);
      setRotation(base + 360 * 6 + target);
      setTimeout(() => {
        setSpinning(false);
        setResult(pending.current.r);
        setData(pending.current.state);
      }, SPIN_MS + 100);
    } catch (err) {
      setSpinning(false);
      setError(err.response?.data?.error || 'Aylantirishda xatolik');
      load();
    }
  };

  const copyYandex = async () => {
    try { await navigator.clipboard.writeText(data.yandex.url); setResult({ message: 'Havola nusxalandi' }); } catch { /* yo'q */ }
  };

  return (
    <div className="lw-page">
      <header className="lw-head">
        <button type="button" className="rt-round" onClick={() => safeGoBack(navigate)} aria-label="Orqaga">
          <ArrowLeft size={20} />
        </button>
        <h1>Omadli g‘ildirak</h1>
        <button type="button" className="rt-round" onClick={() => setShowRules((v) => !v)} aria-label="Qoidalar">
          <Info size={18} />
        </button>
      </header>

      {error && <p className="lw-error">{error}</p>}

      <section className="lw-balance">
        <Coins size={22} />
        <div>
          <small>Mening coinlarim</small>
          <strong>{data?.coins ?? '—'}</strong>
        </div>
      </section>

      <section className="lw-wheel-wrap">
        <div className="lw-pointer" aria-hidden="true" />
        <svg
          className="lw-wheel"
          viewBox="-100 -100 200 200"
          style={{ transform: `rotate(${rotation}deg)`, transition: spinning ? `transform ${SPIN_MS}ms cubic-bezier(.17,.67,.12,1)` : 'none' }}
          role="img"
          aria-label="G‘ildirak"
        >
          {segs.map((seg, i) => {
            const a0 = ((i * slice - 90) * Math.PI) / 180;
            const a1 = (((i + 1) * slice - 90) * Math.PI) / 180;
            const mid = ((i + 0.5) * slice - 90);
            const x0 = 96 * Math.cos(a0); const y0 = 96 * Math.sin(a0);
            const x1 = 96 * Math.cos(a1); const y1 = 96 * Math.sin(a1);
            return (
              <g key={seg.key}>
                <path d={`M0 0 L${x0} ${y0} A96 96 0 0 1 ${x1} ${y1} Z`} fill={COLORS[i % COLORS.length]} stroke="#fff" strokeWidth="1.5" />
                <g transform={`rotate(${mid}) translate(60 0) rotate(90)`}>
                  <text y="-6" textAnchor="middle" fontSize="13">{segIcon(seg)}</text>
                  <text y="9" textAnchor="middle" fontSize="8" fontWeight="700" fill="#fff">{seg.label}</text>
                </g>
              </g>
            );
          })}
          <circle r="16" fill="#fff" stroke="#0b5cff" strokeWidth="3" />
          <text y="5" textAnchor="middle" fontSize="12" fontWeight="800" fill="#0b5cff">Z</text>
        </svg>
      </section>

      <button type="button" className="lw-spin" onClick={spin} disabled={!data?.canSpin || spinning}>
        {spinning ? 'Aylanmoqda…' : data?.canSpin ? 'Aylantirish' : <>Keyingisi: <Countdown to={data?.nextSpinAt || 0} /></>}
      </button>

      {result?.message && (
        <div className={`lw-result ${result.wonPrize ? 'is-win' : ''}`} role="status">
          <Gift size={20} /> {result.message}
        </div>
      )}

      {data?.yandex && (
        <section className="lw-yandex">
          <div className="lw-yandex__head"><Music2 size={20} /> <strong>Yandex Plus</strong></div>
          <p>Faqat Yandex’ning yangi foydalanuvchilari uchun bepul muddat. Shartlarini Yandex belgilaydi.</p>
          <div className="lw-yandex__actions">
            <a href={data.yandex.url} target="_blank" rel="noopener noreferrer"><ExternalLink size={16} /> Ochish</a>
            <button type="button" onClick={copyYandex}><Copy size={16} /> Nusxalash</button>
          </div>
        </section>
      )}

      {data && (
        <section className="lw-prizes">
          <PartsRow icon={<Smartphone size={20} />} title={data.prizes.iphone.title} total={data.prizes.iphone.parts}
            owned={data.parts.iphone} finalLabel={data.prizes.iphone.finalLabel} claimed={data.prizes.iphone.claimed} />
          <PartsRow icon={<Headphones size={20} />} title={data.prizes.airpods.title} total={data.prizes.airpods.parts}
            owned={data.parts.airpods} finalLabel={data.prizes.airpods.finalLabel} claimed={data.prizes.airpods.claimed} />
        </section>
      )}

      {(showRules || !data?.totalSpins) && data?.rules && (
        <section className="lw-rules">
          <h2>Qoidalar</h2>
          <ol>{data.rules.map((r) => <li key={r}>{r}</li>)}</ol>
        </section>
      )}
    </div>
  );
}
