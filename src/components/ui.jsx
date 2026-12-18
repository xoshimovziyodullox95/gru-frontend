import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp, useMoney } from '../store';
import I, { CatIcon } from './Icon';
import { asset } from '../supabase';

export function Loader() {
  const { t } = useApp();
  return (
    <div className="skeleton-page" aria-busy="true" aria-label={t('loading')}>
      <div className="sk sk--title" />
      <div className="sk sk--card" />
      <div className="sk sk--row" />
      <div className="sk sk--row" />
      <div className="sk sk--row" />
    </div>
  );
}

/** Sonni 0 dan sanab chiqish animatsiyasi */
export function CountUp({ value, format = (n) => n, ms = 700 }) {
  const target = Number(value) || 0;
  const [n, setN] = useState(target);
  useEffect(() => {
    if (document.documentElement.dataset.motion === 'off' || !target) { setN(target); return undefined; }
    let raf;
    const start = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - start) / ms);
      setN(Math.round(target * (1 - (1 - k) ** 3)));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return <>{format(n)}</>;
}

export function Empty({ text, icon = 'inbox', children }) {
  const { t } = useApp();
  return (
    <div className="empty">
      <div className="empty__icon"><I n={icon} size={34} /></div>
      <div>{text || t('empty')}</div>
      {children}
    </div>
  );
}

export function ErrorBox({ error, onRetry }) {
  const { t } = useApp();
  if (!error) return null;
  return (
    <div className="alert alert--err">
      {error.message || String(error)}
      {onRetry && <button type="button" className="link" onClick={onRetry}>{t('retry')}</button>}
    </div>
  );
}

export function PageHead({ title, back, right }) {
  const nav = useNavigate();
  return (
    <div className="page-head">
      {back && <button type="button" className="icon-btn" onClick={() => nav(-1)} aria-label="back">‹</button>}
      <h1>{title}</h1>
      <div className="page-head__right">{right}</div>
    </div>
  );
}

export function Modal({ title, onClose, children, footer }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="modal" role="dialog" aria-modal="true" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal__card">
        <div className="modal__head">
          <h3>{title}</h3>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="close">×</button>
        </div>
        <div className="modal__body">{children}</div>
        {footer && <div className="modal__foot">{footer}</div>}
      </div>
    </div>
  );
}

export function Stepper({ value, onChange, min = 0, step = 1 }) {
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);
  const commit = (v) => {
    const n = Math.max(min, Math.floor(Number(v) || 0));
    onChange(n);
    setText(String(n));
  };
  return (
    <div className="stepper">
      <button type="button" onClick={() => commit(value - step)} disabled={value <= min}>−</button>
      <input
        inputMode="numeric"
        value={text}
        onChange={(e) => setText(e.target.value.replace(/\D/g, ''))}
        onBlur={() => commit(text)}
        onKeyDown={(e) => e.key === 'Enter' && commit(text)}
      />
      <button type="button" onClick={() => commit(value + step)}>+</button>
    </div>
  );
}

export function Money({ value, className }) {
  const money = useMoney();
  return <span className={className}>{money(value)}</span>;
}

const ORDER_COLORS = {
  new: 'blue', accepted: 'violet', on_way: 'amber', delivered: 'green', rejected: 'red', cancelled: 'gray',
};
export function OrderStatus({ status, short }) {
  const { t } = useApp();
  const key = short && status === 'new' ? 'st_short_new' : `st_${status}`;
  return <span className={`badge badge--${ORDER_COLORS[status] || 'gray'}`}>{t(key)}</span>;
}

export function Badge({ color = 'gray', children }) {
  return <span className={`badge badge--${color}`}>{children}</span>;
}

export function ProductThumb({ product, size = 56 }) {
  if (product?.image) return <img className="thumb" loading="lazy" src={asset(product.image)} alt="" style={{ width: size, height: size }} />;
  return <CatIcon id={product?.category} tile={size} size={Math.round(size * 0.46)} radius={Math.round(size * 0.24)} />;
}

export function Field({ label, children, hint }) {
  return (
    <label className="field">
      {label && <span className="field__label">{label}</span>}
      {children}
      {hint && <span className="field__hint">{hint}</span>}
    </label>
  );
}

export function DistrictSelect({ value, onChange, allowEmpty, emptyLabel }) {
  const { meta, t } = useApp();
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)}>
      {allowEmpty ? <option value="">{emptyLabel || t('any_district')}</option> : <option value="" disabled>{t('choose_district')}</option>}
      {meta.districts.map((d) => <option key={d} value={d}>{d}</option>)}
    </select>
  );
}

export function Chips({ options, value, onChange, multi }) {
  const selected = multi ? new Set(value) : null;
  return (
    <div className="chips">
      {options.map((o) => {
        const active = multi ? selected.has(o.value) : value === o.value;
        return (
          <button
            key={o.value}
            type="button"
            className={`chip${active ? ' chip--on' : ''}`}
            onClick={() => {
              if (!multi) return onChange(o.value);
              const next = new Set(selected);
              if (next.has(o.value)) next.delete(o.value); else next.add(o.value);
              return onChange([...next]);
            }}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function useLoad(fn, deps) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    fn().then((data) => alive && setState({ data, error: null, loading: false }))
      .catch((error) => alive && setState({ data: null, error, loading: false }));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);
  return { ...state, reload: () => setTick((x) => x + 1) };
}

/** Bir martalik amal: tugma bosilganda yuklanish va xatoni ko'rsatish */
export function useAction() {
  const { showToast } = useApp();
  const [busy, setBusy] = useState(false);
  const run = async (fn, okText) => {
    if (busy) return undefined;
    setBusy(true);
    try {
      const result = await fn();
      if (okText) showToast(okText);
      return result;
    } catch (error) {
      showToast(error.message, 'err');
      throw error;
    } finally {
      setBusy(false);
    }
  };
  return [busy, run];
}

export function Toast() {
  const { toast } = useApp();
  if (!toast) return null;
  return <div key={toast.id} className={`toast toast--${toast.kind}`}>{toast.text}</div>;
}

export function Phone({ phone }) {
  if (!phone) return null;
  return <a className="phone" href={`tel:${phone}`}><I n="phone" size={14} /> {phone}</a>;
}
