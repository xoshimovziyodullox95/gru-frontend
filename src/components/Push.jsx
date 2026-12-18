import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp, useDate, useMoney } from '../store';
import I from './Icon';

/** Bildirishnoma turi (eski yozuvlarda kind yo'q bo'lishi mumkin) */
export function notifKind(n) {
  if (n.kind && n.kind !== 'system') return n.kind;
  const t = n.text || '';
  if (t === 'n_message') return 'messages';
  if (t.startsWith('n_debt')) return 'debts';
  if (t.startsWith('n_return')) return 'returns';
  if (t.startsWith('n_order') || t === 'n_new_order') return 'orders';
  return 'system';
}

const KIND_ICON = { orders: 'package', messages: 'chat', debts: 'card', returns: 'undo', system: 'bell' };
const KIND_COLOR = { orders: 'var(--grad)', messages: 'linear-gradient(135deg,#7c3aed,#a78bfa)', debts: 'linear-gradient(135deg,#ea580c,#f59e0b)', returns: 'linear-gradient(135deg,#0891b2,#22d3ee)', system: 'linear-gradient(135deg,#475569,#94a3b8)' };

export function NotifIcon({ n, size = 38 }) {
  const kind = notifKind(n);
  return (
    <span className="push__icon" style={{ width: size, height: size, background: KIND_COLOR[kind] }}>
      <I n={KIND_ICON[kind]} size={Math.round(size * 0.5)} />
    </span>
  );
}

/** Bildirishnoma matnini tarjima qilish */
export function useNotifText() {
  const { t } = useApp();
  const money = useMoney();
  const date = useDate();
  return useCallback((n) => {
    const p = { ...n.params };
    for (const k of ['total', 'amount', 'left']) if (p[k] !== undefined) p[k] = money(p[k]);
    if (p.date) p.date = date(p.date);
    if (p.role) p.role = t(`role_${p.role}`);
    return t(n.text, p);
  }, [t, money, date]);
}

function PushCard({ n, onClose }) {
  const { t, mode } = useApp();
  const text = useNotifText();
  const nav = useNavigate();
  const [out, setOut] = useState(false);
  const close = useCallback(() => { setOut(true); setTimeout(onClose, 320); }, [onClose]);
  useEffect(() => {
    const id = setTimeout(close, 6500);
    return () => clearTimeout(id);
  }, [close]);
  const open = () => {
    if (n.link && !(n.link.startsWith('/work') && mode !== 'work')) nav(n.link);
    close();
  };
  return (
    <div className={`push${out ? ' push--out' : ''}`} role="status" onClick={open}>
      <NotifIcon n={n} />
      <div className="push__body">
        <b>ZUMO Biznes · {t(`kind_${notifKind(n)}`)}</b>
        <span>{text(n)}</span>
      </div>
      <button type="button" className="push__x" aria-label="close" onClick={(e) => { e.stopPropagation(); close(); }}>×</button>
    </div>
  );
}

/** Ekranning tepasida chiqadigan bildirishnomalar + tizim (brauzer/telefon) bildirishnomasi */
export default function PushStack() {
  const { pushes, dismissPush, ui, t } = useApp();
  const text = useNotifText();

  useEffect(() => {
    const onPush = (e) => {
      if (!ui.push || typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
      if (!document.hidden) return; // ilova ochiq bo'lsa banner yetarli
      e.detail.forEach((n) => {
        try {
          const sys = new Notification('ZUMO Biznes', { body: text(n), icon: `${import.meta.env.BASE_URL}icon-192.png`, tag: String(n._id) });
          sys.onclick = () => { window.focus(); if (n.link) window.location.assign(import.meta.env.BASE_URL.replace(/\/$/, '') + n.link); sys.close(); };
        } catch { /* ba'zi brauzerlar ruxsat bermaydi */ }
      });
    };
    window.addEventListener('zb:push', onPush);
    return () => window.removeEventListener('zb:push', onPush);
  }, [ui.push, text, t]);

  if (!pushes.length) return null;
  return (
    <div className="push-stack">
      {pushes.map((n) => <PushCard key={n.pid} n={n} onClose={() => dismissPush(n.pid)} />)}
    </div>
  );
}
