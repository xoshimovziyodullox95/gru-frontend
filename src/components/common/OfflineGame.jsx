// Internet yo'q bo'lsa — "Zumik kosmosda" mini-o'yini.
// Zumik pastda turadi (barmoq bilan surish / ← →) va o'zi yuqoriga lazer otadi. Tepadan raketa va
// samolyotlar tushadi: urib tushirsangiz ochko. Biror dushman pastdagi Zumik hududiga (yashil chiziq)
// yetib kelsa yoki Zumikka urilsa — bitta yurak ketadi. Ochko va rekord telefonda saqlanadi.
import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Gamepad2, Heart, RotateCcw, Wifi, WifiOff, X } from 'lucide-react';
import { ZUMIK_GAME_EVENT } from './zumikGameEvents.js';
import ZumoBot from './ZumoBot.jsx';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { T } from '../utils/T';
import '../../styles/offlineGame.css';

// 3D o'yin (three.js) alohida bo'lak — internet bor paytda oldindan yuklab qo'yiladi
const loadSpace3D = () => import('./SpaceGame3D.jsx');
const SpaceGame3D = lazy(loadSpace3D);
const hasWebGL = () => {
  try {
    const c = document.createElement('canvas');
    return Boolean(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch { return false; }
};

const BEST_KEY = 'zumik_game_best';
const COINS_KEY = 'zumik_game_coins';
const STARS_PER_COIN = 10; // server bilan bir xil (routes/wheel.js GAME)
const MAX_COINS_DAY = 10;
const LIVES = 3;
const BOT = 64;       // Zumik o'lchami (px)
const ZONE = 96;      // pastdagi Zumik hududi balandligi (px)
const FIRE = 0.26;    // otish oralig'i (s)
const SHOT_V = 620;   // lazer tezligi (px/s)
const ENEMY = { rocket: { w: 30, h: 46, hp: 1, pts: 1 }, plane: { w: 54, h: 44, hp: 2, pts: 3 } };

const readNum = (k) => { try { return Number(localStorage.getItem(k)) || 0; } catch { return 0; } };
const writeNum = (k, v) => { try { localStorage.setItem(k, String(v)); } catch { /* xotira yo'q */ } };

// Dushmanlar — o'zimizning oddiy SVG rasmlar (pastga qarab uchadi)
function Rocket() {
  return (
    <svg viewBox="0 0 30 46" width="30" height="46" overflow="visible" aria-hidden="true">
      <path className="og-flame" d="M10 10Q15-4 20 10Z" fill="#ffb020" />
      <path d="M7 10 1 4v12l6 4Zm16 0 6-6v12l-6 4Z" fill="#ff5470" />
      <path d="M15 46C9 40 7 32 7 24V10h16v14c0 8-2 16-8 22Z" fill="#e8ecf5" />
      <circle cx="15" cy="25" r="4" fill="#3fa9ff" stroke="#1d2a44" strokeWidth="1.5" />
    </svg>
  );
}
function Plane() {
  return (
    <svg viewBox="0 0 54 44" width="54" height="44" aria-hidden="true">
      <rect x="23" y="2" width="8" height="40" rx="4" fill="#cfd6e6" />
      <path d="M27 24 2 16v7l25 8 25-8v-7Z" fill="#8a96b3" />
      <path d="M27 6 16 2v4l11 5 11-5V2Z" fill="#8a96b3" />
      <circle cx="27" cy="35" r="3" fill="#ff5470" />
      <ellipse cx="27" cy="40" rx="3" ry="2" fill="#3fa9ff" />
    </svg>
  );
}

function useOnline() {
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine !== false));
  useEffect(() => {
    let timer = 0;
    const up = () => { clearTimeout(timer); setOnline(true); };
    // Qisqa uzilishlarda o'yin chiqib-yo'qolmasin — 1.5 s kutib qayta tekshiramiz
    const down = () => { clearTimeout(timer); timer = setTimeout(() => { if (navigator.onLine === false) setOnline(false); }, 1500); };
    window.addEventListener('online', up);
    window.addEventListener('offline', down);
    return () => { clearTimeout(timer); window.removeEventListener('online', up); window.removeEventListener('offline', down); };
  }, []);
  return online;
}

function Game({ onEnd }) {
  const arenaRef = useRef(null);
  const st = useRef(null);
  const [view, setView] = useState({ x: 0, enemies: [], shots: [], booms: [], score: 0, lives: LIVES, hit: 0 });
  const [mood, setMood] = useState('happy');
  const moodTimer = useRef(0);

  const flash = (m) => { setMood(m); clearTimeout(moodTimer.current); moodTimer.current = setTimeout(() => setMood('happy'), 450); };

  useEffect(() => {
    const el = arenaRef.current;
    const W = () => el.clientWidth;
    const H = () => el.clientHeight;
    const s = { x: W() / 2, target: W() / 2, enemies: [], shots: [], booms: [], score: 0, lives: LIVES, t: 0, spawn: 1, fire: 0, id: 0, hit: 0, keys: { l: false, r: false }, over: false };
    st.current = s;
    let raf = 0;
    let last = performance.now();
    const loseLife = () => {
      s.lives -= 1;
      s.hit = s.t;
      flash('sad');
      if (navigator.vibrate) navigator.vibrate(80);
    };
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      s.t += dt;
      const w = W();
      const h = H();
      const line = h - ZONE;          // Zumik hududining chegarasi
      const botY = h - BOT * 0.62;    // Zumik markazi

      // Zumik harakati
      if (s.keys.l) s.target -= 460 * dt;
      if (s.keys.r) s.target += 460 * dt;
      s.target = Math.max(BOT / 2, Math.min(w - BOT / 2, s.target));
      s.x += (s.target - s.x) * Math.min(1, dt * 14);

      // Avtomatik otish
      s.fire -= dt;
      if (s.fire <= 0) {
        s.fire = FIRE;
        s.shots.push({ id: (s.id += 1), x: s.x, y: botY - BOT / 2 });
      }
      s.shots.forEach((b) => { b.y -= SHOT_V * dt; });

      // Yangi dushmanlar — vaqt o'tgan sari tezroq va ko'proq
      s.spawn -= dt;
      if (s.spawn <= 0) {
        s.spawn = Math.max(0.42, 1.25 - s.t * 0.018);
        const kind = Math.random() < Math.min(0.45, 0.15 + s.t * 0.006) ? 'plane' : 'rocket';
        const e = ENEMY[kind];
        const v = (kind === 'plane' ? 70 : 95) + s.t * 2.6 + Math.random() * 40;
        s.enemies.push({ id: (s.id += 1), kind, hp: e.hp, x: e.w / 2 + Math.random() * (w - e.w), y: -e.h, v, drift: kind === 'plane' ? (Math.random() - 0.5) * 50 : 0 });
      }

      // Harakat, urish, chegaradan o'tish
      s.enemies = s.enemies.filter((en) => {
        const e = ENEMY[en.kind];
        en.y += en.v * dt;
        en.x += en.drift * dt;
        if (en.x < e.w / 2 || en.x > w - e.w / 2) en.drift = -en.drift;
        // lazer tegdimi
        for (const b of s.shots) {
          if (!b.dead && Math.abs(b.x - en.x) < e.w / 2 + 3 && b.y < en.y + e.h / 2 && b.y > en.y - e.h / 2) {
            b.dead = true;
            en.hp -= 1;
            if (en.hp <= 0) {
              s.score += e.pts;
              s.booms.push({ id: (s.id += 1), x: en.x, y: en.y, t: s.t });
              if (en.kind === 'plane') flash('love');
              return false;
            }
            en.flash = s.t;
          }
        }
        // Zumikka urildi
        if (Math.abs(en.x - s.x) < (e.w + BOT) / 2 - 14 && Math.abs(en.y - botY) < (e.h + BOT) / 2 - 12) {
          s.booms.push({ id: (s.id += 1), x: en.x, y: en.y, t: s.t });
          loseLife();
          return false;
        }
        // Zumik hududiga kirdi
        if (en.y - e.h / 2 > line) {
          s.booms.push({ id: (s.id += 1), x: en.x, y: line + 10, t: s.t });
          loseLife();
          return false;
        }
        return true;
      });
      s.shots = s.shots.filter((b) => !b.dead && b.y > -20);
      s.booms = s.booms.filter((bm) => s.t - bm.t < 0.45);

      if (s.lives <= 0 && !s.over) {
        s.over = true;
        onEnd(s.score);
        return;
      }
      setView({
        x: s.x,
        enemies: s.enemies.map((en) => ({ id: en.id, kind: en.kind, x: en.x, y: en.y, hurt: en.flash && s.t - en.flash < 0.12 })),
        shots: s.shots.map((b) => ({ id: b.id, x: b.x, y: b.y })),
        booms: s.booms.map((bm) => ({ id: bm.id, x: bm.x, y: bm.y })),
        score: s.score,
        lives: s.lives,
        hit: s.t - s.hit < 0.35,
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const key = (down) => (e) => {
      if (e.key === 'ArrowLeft') s.keys.l = down;
      if (e.key === 'ArrowRight') s.keys.r = down;
    };
    const kd = key(true);
    const ku = key(false);
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(moodTimer.current);
      window.removeEventListener('keydown', kd);
      window.removeEventListener('keyup', ku);
    };
  }, [onEnd]);

  const point = (e) => {
    const s = st.current;
    const el = arenaRef.current;
    if (!s || !el) return;
    s.target = e.clientX - el.getBoundingClientRect().left;
  };

  const v = view;
  return (
    <div className={`og-arena og-space ${v.hit ? 'is-hit' : ''}`} ref={arenaRef} onPointerDown={point} onPointerMove={(e) => { if (e.buttons || e.pointerType === 'touch') point(e); }}>
      <div className="og-stars" aria-hidden="true" />
      <div className="og-stars og-stars--far" aria-hidden="true" />
      <div className="og-hud">
        <span className="og-score">⭐ {v.score}</span>
        <span className="og-lives">
          {Array.from({ length: LIVES }, (_, i) => (
            <Heart key={i} size={18} className={i < v.lives ? 'is-full' : ''} />
          ))}
        </span>
      </div>
      <div className="og-zone" style={{ height: ZONE }} aria-hidden="true" />
      {v.shots.map((b) => (
        <span key={b.id} className="og-shot" style={{ transform: `translate(${b.x - 2}px, ${b.y - 9}px)` }} />
      ))}
      {v.enemies.map((en) => {
        const e = ENEMY[en.kind];
        return (
          <span key={en.id} className={`og-enemy ${en.hurt ? 'is-hurt' : ''}`} style={{ transform: `translate(${en.x - e.w / 2}px, ${en.y - e.h / 2}px)` }}>
            {en.kind === 'plane' ? <Plane /> : <Rocket />}
          </span>
        );
      })}
      {v.booms.map((bm) => (
        <span key={bm.id} className="og-boom" style={{ left: bm.x, top: bm.y }} />
      ))}
      <span className="og-bot" style={{ transform: `translateX(${v.x - BOT / 2}px)` }}>
        <ZumoBot size={BOT} still emotion={mood} />
      </span>
    </div>
  );
}

class Space3DBoundary extends Component {
  constructor(props) { super(props); this.state = { failed: false }; }
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFail?.(); }
  render() { return this.state.failed ? null : this.props.children; }
}

export default function OfflineGame() {
  const online = useOnline();
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState('intro'); // intro | play | over
  const [last, setLast] = useState(0);
  const [best, setBest] = useState(() => readNum(BEST_KEY));
  const [coins, setCoins] = useState(() => readNum(COINS_KEY));
  const { user } = useAuth();
  const [swapping, setSwapping] = useState(false);
  const [swapMsg, setSwapMsg] = useState('');
  const [wantCoins, setWantCoins] = useState(null);
  const [round, setRound] = useState(0);
  const [use2D, setUse2D] = useState(() => typeof document !== 'undefined' && !hasWebGL());
  const on3DFail = useCallback(() => setUse2D(true), []);

  // Internet bor paytda 3D o'yin bo'lagini keshga olib qo'yamiz (uzilganda yuklab bo'lmaydi)
  useEffect(() => {
    if (use2D) return undefined;
    const id = setTimeout(() => { loadSpace3D().catch(() => {}); }, 6000);
    return () => clearTimeout(id);
  }, [use2D]);

  // Menyudan "Zumik o'yini" bosilganda — internet bo'lsa ham ochiladi
  const [manual, setManual] = useState(false);
  useEffect(() => {
    const openGame = () => { setManual(true); setOpen(true); setPhase('intro'); };
    window.addEventListener(ZUMIK_GAME_EVENT, openGame);
    return () => window.removeEventListener(ZUMIK_GAME_EVENT, openGame);
  }, []);

  // Internet uzilsa o'yin oynasi ochiladi (yopib qo'yilgan bo'lsa ham keyingi uzilishda yana)
  const [prevOnline, setPrevOnline] = useState(online);
  if (prevOnline !== online) {
    setPrevOnline(online);
    if (!online) { setManual(false); setOpen(true); setPhase((p) => (p === 'play' ? p : 'intro')); }
  }

  const onEnd = useCallback((score) => {
    setLast(score);
    setCoins((c) => { const n = c + score; writeNum(COINS_KEY, n); return n; });
    setBest((b) => { const n = Math.max(b, score); writeNum(BEST_KEY, n); return n; });
    setPhase('over');
  }, []);

  if (!open) return null;

  const canGet = Math.min(MAX_COINS_DAY, Math.floor(coins / STARS_PER_COIN));
  const want = Math.max(1, Math.min(canGet, wantCoins ?? canGet)); // nechta coin olmoqchi
  const swap = async () => {
    if (swapping || canGet < 1) return;
    setSwapping(true);
    setSwapMsg('');
    try {
      const { data } = await api.post('/wheel/exchange', { stars: want * STARS_PER_COIN });
      setCoins((c) => { const n = Math.max(0, c - data.starsUsed); writeNum(COINS_KEY, n); return n; });
      setWantCoins(null);
      setSwapMsg(T('+{{n}} coin! Jami: {{total}} coin', { n: data.given, total: data.coins }));
    } catch (err) {
      setSwapMsg(T(err.response?.data?.error || 'Almashtirib bo‘lmadi'));
    } finally {
      setSwapping(false);
    }
  };

  const start = () => { setSwapMsg(''); setRound((r) => r + 1); setPhase('play'); };

  return createPortal(
    <div className="og-root" role="dialog" aria-label={T('Zumik bilan o‘yin')}>
      {manual && online ? (
        <div className="og-bar is-online">
          <Gamepad2 size={16} />
          <span>{T('Zumik o‘yini')}</span>
          <button type="button" className="og-x" onClick={() => { setOpen(false); setManual(false); }} aria-label={T('Yopish')}><X size={18} /></button>
        </div>
      ) : (
        <div className={`og-bar ${online ? 'is-online' : ''}`}>
          {online ? <Wifi size={16} /> : <WifiOff size={16} />}
          <span>{online ? T('Internet qaytdi!') : T('Internet yo‘q — ulanguncha Zumik bilan kosmosni himoya qiling')}</span>
          {online
            ? <button type="button" className="og-bar__btn" onClick={() => setOpen(false)}>{T('Ilovaga qaytish')}</button>
            : <button type="button" className="og-x" onClick={() => setOpen(false)} aria-label={T('Yopish')}><X size={18} /></button>}
        </div>
      )}

      {phase === 'play' ? (
        use2D ? <Game key={round} onEnd={onEnd} /> : (
          <Suspense fallback={<div className="og-arena og3d" />}>
            <Space3DBoundary onFail={on3DFail}>
              <SpaceGame3D key={round} onEnd={onEnd} onFail={on3DFail} />
            </Space3DBoundary>
          </Suspense>
        )
      ) : (
        <div className="og-card">
          <ZumoBot size={110} emotion={phase === 'over' ? (last >= best && last > 0 ? 'love' : 'happy') : online ? 'happy' : 'sad'} />
          {phase === 'intro' ? (
            <>
              <h2>{online ? T('Zumik bilan o‘ynaymizmi?') : T('Internet uzildi')}</h2>
              <p>{use2D
                ? T('Zumikni barmog‘ingiz bilan suring — u o‘zi otadi. Raketa va samolyotlarni urib tushiring, ular pastdagi hududga o‘tib ketmasin!')
                : T('Zumik kemasini barmog‘ingiz bilan boshqaring — u o‘zi otadi. Samolyotlar sizga o‘q uzadi, bombardimonchilar bomba tashlaydi: qizil doiradan qoching! Har to‘lqinda qiyinlashadi, oxirida ona kema keladi.')}</p>
            </>
          ) : (
            <>
              <h2>{T('O‘yin tugadi')}</h2>
              <p className="og-result">{T('Bu safar: {{n}} ochko', { n: last })}{last >= best && last > 0 ? ` · ${T('Yangi rekord!')}` : ''}</p>
            </>
          )}
          <div className="og-stats">
            <span><small>{T('Rekord')}</small><strong>{best}</strong></span>
            <span><small>{T('Yulduzlarim')}</small><strong>⭐ {coins}</strong></span>
          </div>
          {online && user && canGet > 0 && (
            <div className="og-pick">
              <button type="button" onClick={() => setWantCoins(want - 1)} disabled={want <= 1} aria-label={T('Kamroq')}>−</button>
              <strong>{want * STARS_PER_COIN} ⭐ → {want} coin</strong>
              <button type="button" onClick={() => setWantCoins(want + 1)} disabled={want >= canGet} aria-label={T('Ko‘proq')}>+</button>
            </div>
          )}
          {online && user && (
            <button type="button" className="og-swap" onClick={swap} disabled={swapping || canGet < 1}>
              {canGet < 1
                ? T('Coin uchun yana {{n}} ⭐ kerak', { n: STARS_PER_COIN - coins })
                : T('Yulduzlarni coinga almashtirish')}
            </button>
          )}
          <p className="og-rate" role="status">{swapMsg || (online && !user ? T('Coin olish uchun akkauntga kiring') : T('10 ⭐ = 1 coin, kuniga 10 coingacha'))}</p>
          <button type="button" className="og-play" onClick={start}>
            {phase === 'over' ? <><RotateCcw size={18} /> {T('Qayta o‘ynash')}</> : T('O‘ynash')}
          </button>
        </div>
      )}
    </div>,
    document.body,
  );
}
