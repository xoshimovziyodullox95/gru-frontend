// Internet yo'q bo'lsa — "Zumik tanga teradi" mini-o'yini.
// Zumik pastda yuradi (barmoq bilan surish / ← →), tepadan tangalar tushadi: tanga +1, olmos +5,
// "Wi-Fi yo'q" buluti — bitta yurak ketadi. Tangalar va rekord telefonda saqlanadi.
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Heart, RotateCcw, Wifi, WifiOff, X } from 'lucide-react';
import ZumoBot from './ZumoBot.jsx';
import { T } from '../utils/T';
import '../../styles/offlineGame.css';

const BEST_KEY = 'zumik_game_best';
const COINS_KEY = 'zumik_game_coins';
const LIVES = 3;
const BOT = 64; // Zumik o'lchami (px)
const ITEM = 34;

const readNum = (k) => { try { return Number(localStorage.getItem(k)) || 0; } catch { return 0; } };
const writeNum = (k, v) => { try { localStorage.setItem(k, String(v)); } catch { /* xotira yo'q */ } };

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
  const [view, setView] = useState({ x: 0, items: [], score: 0, lives: LIVES });
  const [mood, setMood] = useState('happy');
  const moodTimer = useRef(0);

  const flash = (m) => { setMood(m); clearTimeout(moodTimer.current); moodTimer.current = setTimeout(() => setMood('happy'), 450); };

  useEffect(() => {
    const el = arenaRef.current;
    const W = () => el.clientWidth;
    const H = () => el.clientHeight;
    const s = { x: W() / 2, target: W() / 2, items: [], score: 0, lives: LIVES, t: 0, spawn: 0, id: 0, keys: { l: false, r: false }, over: false };
    st.current = s;
    let raf = 0;
    let last = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      s.t += dt;
      const speed = 170 + s.t * 7; // asta-sekin tezlashadi
      // Zumik harakati
      if (s.keys.l) s.target -= 420 * dt;
      if (s.keys.r) s.target += 420 * dt;
      s.target = Math.max(BOT / 2, Math.min(W() - BOT / 2, s.target));
      s.x += (s.target - s.x) * Math.min(1, dt * 14);
      // Yangi buyumlar
      s.spawn -= dt;
      if (s.spawn <= 0) {
        s.spawn = Math.max(0.32, 0.9 - s.t * 0.012);
        const r = Math.random();
        const kind = r < 0.06 ? 'gem' : r < 0.06 + Math.min(0.32, 0.14 + s.t * 0.004) ? 'cloud' : 'coin';
        s.items.push({ id: (s.id += 1), kind, x: ITEM / 2 + Math.random() * (W() - ITEM), y: -ITEM, v: speed * (0.85 + Math.random() * 0.35) });
      }
      // Tushish va tutish
      const botY = H() - BOT * 0.75;
      s.items = s.items.filter((it) => {
        it.y += it.v * dt;
        if (Math.abs(it.y - botY) < BOT * 0.55 && Math.abs(it.x - s.x) < (BOT + ITEM) / 2 - 8) {
          if (it.kind === 'cloud') {
            s.lives -= 1;
            flash('sad');
            if (navigator.vibrate) navigator.vibrate(60);
          } else {
            s.score += it.kind === 'gem' ? 5 : 1;
            flash(it.kind === 'gem' ? 'love' : 'surprised');
          }
          return false;
        }
        return it.y < H() + ITEM;
      });
      if (s.lives <= 0 && !s.over) {
        s.over = true;
        onEnd(s.score);
        return;
      }
      setView({ x: s.x, items: s.items.map((it) => ({ id: it.id, kind: it.kind, x: it.x, y: it.y })), score: s.score, lives: s.lives });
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

  const s = view;
  return (
    <div className="og-arena" ref={arenaRef} onPointerDown={point} onPointerMove={(e) => { if (e.buttons || e.pointerType === 'touch') point(e); }}>
      <div className="og-hud">
        <span className="og-score"><i className="og-coin og-coin--hud" />{s.score}</span>
        <span className="og-lives">
          {Array.from({ length: LIVES }, (_, i) => (
            <Heart key={i} size={18} className={i < s.lives ? 'is-full' : ''} />
          ))}
        </span>
      </div>
      {s.items.map((it) => (
        <span key={it.id} className={`og-item og-item--${it.kind}`} style={{ transform: `translate(${it.x - ITEM / 2}px, ${it.y - ITEM / 2}px)` }}>
          {it.kind === 'cloud' ? <WifiOff size={18} /> : it.kind === 'gem' ? '💎' : <i className="og-coin" />}
        </span>
      ))}
      <span className="og-bot" style={{ transform: `translateX(${s.x - BOT / 2}px)` }}>
        <ZumoBot size={BOT} still emotion={mood} />
      </span>
    </div>
  );
}

export default function OfflineGame() {
  const online = useOnline();
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState('intro'); // intro | play | over
  const [last, setLast] = useState(0);
  const [best, setBest] = useState(() => readNum(BEST_KEY));
  const [coins, setCoins] = useState(() => readNum(COINS_KEY));
  const [round, setRound] = useState(0);

  // Internet uzilsa o'yin oynasi ochiladi (yopib qo'yilgan bo'lsa ham keyingi uzilishda yana)
  const [prevOnline, setPrevOnline] = useState(online);
  if (prevOnline !== online) {
    setPrevOnline(online);
    if (!online) { setOpen(true); setPhase((p) => (p === 'play' ? p : 'intro')); }
  }

  const onEnd = useCallback((score) => {
    setLast(score);
    setCoins((c) => { const n = c + score; writeNum(COINS_KEY, n); return n; });
    setBest((b) => { const n = Math.max(b, score); writeNum(BEST_KEY, n); return n; });
    setPhase('over');
  }, []);

  if (!open) return null;

  const start = () => { setRound((r) => r + 1); setPhase('play'); };

  return createPortal(
    <div className="og-root" role="dialog" aria-label={T('Zumik bilan o‘yin')}>
      <div className={`og-bar ${online ? 'is-online' : ''}`}>
        {online ? <Wifi size={16} /> : <WifiOff size={16} />}
        <span>{online ? T('Internet qaytdi!') : T('Internet yo‘q — ulanguncha Zumik bilan tanga tering')}</span>
        {online
          ? <button type="button" className="og-bar__btn" onClick={() => setOpen(false)}>{T('Ilovaga qaytish')}</button>
          : <button type="button" className="og-x" onClick={() => setOpen(false)} aria-label={T('Yopish')}><X size={18} /></button>}
      </div>

      {phase === 'play' ? (
        <Game key={round} onEnd={onEnd} />
      ) : (
        <div className="og-card">
          <ZumoBot size={110} emotion={phase === 'over' ? (last >= best && last > 0 ? 'love' : 'happy') : online ? 'happy' : 'sad'} />
          {phase === 'intro' ? (
            <>
              <h2>{online ? T('Zumik bilan o‘ynaymizmi?') : T('Internet uzildi')}</h2>
              <p>{T('Barmog‘ingiz bilan Zumikni suring: tangalarni tering, “Wi-Fi yo‘q” bulutlaridan qoching.')}</p>
            </>
          ) : (
            <>
              <h2>{T('O‘yin tugadi')}</h2>
              <p className="og-result">{T('Bu safar: {{n}} tanga', { n: last })}{last >= best && last > 0 ? ` · ${T('Yangi rekord!')}` : ''}</p>
            </>
          )}
          <div className="og-stats">
            <span><small>{T('Rekord')}</small><strong>{best}</strong></span>
            <span><small>{T('Jami tangalar')}</small><strong><i className="og-coin og-coin--hud" />{coins}</strong></span>
          </div>
          <button type="button" className="og-play" onClick={start}>
            {phase === 'over' ? <><RotateCcw size={18} /> {T('Qayta o‘ynash')}</> : T('O‘ynash')}
          </button>
        </div>
      )}
    </div>,
    document.body,
  );
}
