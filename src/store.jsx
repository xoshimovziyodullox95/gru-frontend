import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { get, patch, session } from './api';
import { translate } from './i18n';
import { supabase } from './supabase';

const Ctx = createContext(null);

/* Ilova ko'rinishi va bildirishnoma sozlamalari (qurilmada saqlanadi) */
export const UI_DEFAULTS = { theme: 'system', accent: 'blue', font: 'md', motion: true, sound: true, vibrate: true, push: false };
const readUi = () => {
  try { return { ...UI_DEFAULTS, ...JSON.parse(localStorage.getItem('zb_ui') || '{}') }; } catch { return { ...UI_DEFAULTS }; }
};
const darkQuery = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

/** Qisqa "ding" ovozi (fayl kerak emas) */
function chime() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = chime.ctx || (chime.ctx = new AC());
    const now = ctx.currentTime;
    [[880, 0], [1320, 0.12]].forEach(([f, d]) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, now + d);
      g.gain.exponentialRampToValueAtTime(0.18, now + d + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + d + 0.35);
      o.connect(g).connect(ctx.destination);
      o.start(now + d);
      o.stop(now + d + 0.4);
    });
  } catch { /* ovoz ixtiyoriy */ }
}
export const useApp = () => useContext(Ctx);

const cartKey = (user) => `zb_cart_${user}`;
const readCart = (user) => {
  try { return JSON.parse(localStorage.getItem(cartKey(user)) || '{}'); } catch { return {}; }
};

export function AppProvider({ children }) {
  const [me, setMe] = useState(null);
  const [meta, setMeta] = useState({ districts: [], categories: [], units: [] });
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(session.user);
  const [lang, setLangState] = useState(localStorage.getItem('zb_lang') || 'uz');
  const [mode, setModeState] = useState(localStorage.getItem('zb_mode') || '');
  const [cart, setCart] = useState(() => readCart(session.user));
  const [toast, setToast] = useState(null);
  const [ui, setUiState] = useState(readUi);
  const [systemDark, setSystemDark] = useState(() => !!darkQuery?.matches);
  const [pushes, setPushes] = useState([]);
  const [ring, setRing] = useState(0);
  const seenRef = useRef({ unread: null, since: Date.now() });
  const uiRef = useRef(ui);
  uiRef.current = ui;

  const setUi = useCallback((patchUi) => {
    setUiState((prev) => {
      const next = { ...prev, ...patchUi };
      localStorage.setItem('zb_ui', JSON.stringify(next));
      return next;
    });
  }, []);

  // Tizim temasi o'zgarsa
  useEffect(() => {
    if (!darkQuery) return undefined;
    const on = (e) => setSystemDark(e.matches);
    darkQuery.addEventListener?.('change', on);
    return () => darkQuery.removeEventListener?.('change', on);
  }, []);
  const resolvedTheme = ui.theme === 'system' ? (systemDark ? 'dark' : 'light') : ui.theme;

  // Temani <html> ga qo'llash
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = resolvedTheme;
    root.dataset.accent = ui.accent;
    root.dataset.font = ui.font;
    root.dataset.motion = ui.motion ? 'on' : 'off';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = resolvedTheme === 'dark' ? '#050a14' : '#0a1120';
  }, [resolvedTheme, ui.accent, ui.font, ui.motion]);

  const t = useCallback((key, params) => translate(lang, key, params), [lang]);

  const refresh = useCallback(async () => {
    if (!session.user) { setMe(null); setLoading(false); return null; }
    try {
      const data = await get('/me');
      setMe(data);
      if (data.account?.lang && !localStorage.getItem('zb_lang')) setLangState(data.account.lang);
      return data;
    } catch (error) {
      if (error.status === 401) { session.user = ''; setUser(''); }
      setMe(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { get('/meta').then(setMeta).catch(() => {}); }, []);
  useEffect(() => { setLoading(true); setCart(readCart(user)); refresh(); }, [user, refresh]);

  // Yangi bildirishnomalarni kuzatish: ilova ichida banner + ovoz + tebranish + tizim bildirishnomasi
  const checkNew = useCallback(async (data) => {
    const seen = seenRef.current;
    const unread = data?.unread || 0;
    if (seen.unread === null) { seen.unread = unread; return; }
    const grew = unread > seen.unread;
    seen.unread = unread;
    if (!grew) return;
    try {
      const { notifications } = await get('/notifications');
      const fresh = notifications.filter((n) => !n.read && new Date(n.createdAt).getTime() > seen.since).slice(0, 3);
      if (!fresh.length) return;
      seen.since = Math.max(...fresh.map((n) => new Date(n.createdAt).getTime()));
      const prefs = uiRef.current;
      setPushes((list) => [...fresh.reverse().map((n) => ({ ...n, pid: `${n._id}` })), ...list].slice(0, 3));
      setRing((x) => x + 1);
      if (prefs.sound) chime();
      if (prefs.vibrate && navigator.vibrate) navigator.vibrate([80, 60, 80]);
      window.dispatchEvent(new CustomEvent('zb:push', { detail: fresh }));
    } catch { /* tarmoq xatosi — keyingi safar */ }
  }, []);

  useEffect(() => {
    if (!user) return undefined;
    seenRef.current = { unread: null, since: Date.now() };
    const tick = () => get('/me').then((d) => { setMe(d); checkNew(d); }).catch(() => {});
    tick();
    const id = setInterval(tick, 12000);
    const onFocus = () => tick();
    window.addEventListener('focus', onFocus);
    return () => { clearInterval(id); window.removeEventListener('focus', onFocus); };
  }, [user, checkNew]);

  const dismissPush = useCallback((pid) => setPushes((list) => list.filter((p) => p.pid !== pid)), []);
  const testPush = useCallback(() => {
    const n = { _id: `test-${Date.now()}`, pid: `test-${Date.now()}`, text: 'n_test', params: {}, link: '', kind: 'system', createdAt: new Date().toISOString() };
    setPushes((list) => [n, ...list].slice(0, 3));
    setRing((x) => x + 1);
    if (uiRef.current.sound) chime();
    if (uiRef.current.vibrate && navigator.vibrate) navigator.vibrate([80, 60, 80]);
    window.dispatchEvent(new CustomEvent('zb:push', { detail: [n] }));
  }, []);

  // Google/Apple (yoki boshqa oynada SMS) bilan kirilganda sessiyani ilib olish
  useEffect(() => {
    if (!supabase) return undefined;
    const take = (sess) => {
      const id = sess?.user?.id;
      if (id && session.user !== id) { session.user = id; session.company = ''; setUser(id); setModeState(''); localStorage.removeItem('zb_mode'); }
    };
    supabase.auth.getSession().then(({ data }) => take(data.session)).catch(() => {});
    const { data: sub } = supabase.auth.onAuthStateChange((event, sess) => { if (event === 'SIGNED_IN') take(sess); });
    let off = null;
    if (window.Capacitor?.isNativePlatform?.()) {
      import('@capacitor/app').then(({ App: CapApp }) => CapApp.addListener('appUrlOpen', ({ url }) => {
        import('./supabase').then(({ completeNativeAuth }) => completeNativeAuth(url).catch(() => {}));
      })).then((h) => { off = h; }).catch(() => {});
    }
    return () => { sub?.subscription?.unsubscribe(); off?.remove?.(); };
  }, []);

  const login = (userId) => { session.user = userId; session.company = ''; setUser(userId); setModeState(''); localStorage.removeItem('zb_mode'); };
  const logout = () => { supabase?.auth.signOut().catch(() => {}); session.user = ''; session.company = ''; localStorage.removeItem('zb_mode'); setModeState(''); setUser(''); setMe(null); };

  const setLang = (l) => {
    setLangState(l);
    localStorage.setItem('zb_lang', l);
    document.documentElement.lang = l;
    if (session.user) patch('/me', { lang: l }).catch(() => {});
  };
  const setMode = (m) => { setModeState(m); localStorage.setItem('zb_mode', m); };

  const saveCart = (next) => {
    setCart(next);
    localStorage.setItem(cartKey(user), JSON.stringify(next));
  };
  const setQty = (productId, qty) => {
    const next = { ...cart };
    if (qty > 0) next[productId] = Math.floor(qty); else delete next[productId];
    saveCart(next);
  };
  const clearCart = (ids) => {
    if (!ids) return saveCart({});
    const next = { ...cart };
    ids.forEach((id) => delete next[id]);
    return saveCart(next);
  };

  const showToast = useCallback((text, kind = 'ok') => {
    setToast({ text, kind, id: Date.now() });
    setTimeout(() => setToast((x) => (x && Date.now() - x.id > 2500 ? null : x)), 2800);
  }, []);

  // Mavjud rejimlar
  const modes = useMemo(() => {
    const list = [];
    if (me?.shop) list.push('shop');
    if (me?.memberships?.length) list.push('work');
    if (me?.isAdmin) list.push('admin');
    return list;
  }, [me]);
  const activeMode = modes.includes(mode) ? mode : modes[0] || '';

  const catLabel = useCallback((id) => {
    const c = meta.categories.find((x) => x.id === id);
    return c ? `${c[lang] || c.uz}` : id;
  }, [meta, lang]);

  const value = {
    me, meta, loading, user, lang, t, setLang, refresh, login, logout,
    mode: activeMode, modes, setMode,
    cart, setQty, clearCart, cartCount: Object.keys(cart).length,
    toast, showToast, catLabel,
    ui, setUi, resolvedTheme, pushes, dismissPush, testPush, ring,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useMoney() {
  const { t } = useApp();
  return useCallback((n) => `${Math.round(Number(n) || 0).toLocaleString('ru-RU').replace(/,/g, ' ')} ${t('sum')}`, [t]);
}

const MONTHS = {
  uz: ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'],
  ru: ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};

export function useDate() {
  const { lang, t } = useApp();
  return useCallback((d, withTime = false) => {
    if (!d) return '';
    const date = new Date(d);
    const today = new Date();
    const diff = Math.round((new Date(date.toDateString()) - new Date(today.toDateString())) / 86400000);
    const pad = (n) => String(n).padStart(2, '0');
    const time = withTime ? `, ${pad(date.getHours())}:${pad(date.getMinutes())}` : '';
    if (diff === 0) return t('today') + time;
    if (diff === 1) return t('tomorrow') + time;
    if (diff === -1) return t('yesterday') + time;
    const month = (MONTHS[lang] || MONTHS.uz)[date.getMonth()];
    const year = date.getFullYear() !== today.getFullYear() ? ` ${date.getFullYear()}` : '';
    return `${date.getDate()}-${month}${year}${time}`.replace(/^(\d+)-/, lang === 'uz' ? '$1-' : '$1 ');
  }, [lang, t]);
}
