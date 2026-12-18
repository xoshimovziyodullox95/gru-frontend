import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { patch } from '../api';
import { useApp, useDate, useMoney } from '../store';
import { Badge, DistrictSelect, Field, PageHead, useAction } from '../components/ui';
import { LangSwitch } from './Login';
import I from '../components/Icon';
import { LocationField } from '../components/MapPicker';

export function SubscriptionCard({ sub }) {
  const { t } = useApp();
  const money = useMoney();
  const date = useDate();
  if (!sub) return null;
  const label = sub.status === 'trial' ? t('sub_trial', { d: date(sub.until) }) : sub.status === 'active' ? t('sub_active', { d: date(sub.until) }) : t('sub_expired');
  return (
    <div className="card">
      <div className="row between"><b><I n="star" /> {t('subscription')}</b><Badge color={sub.status === 'expired' ? 'red' : sub.status === 'trial' ? 'blue' : 'green'}>{label}</Badge></div>
      <small className="muted">{sub.price ? t('sub_price', { sum: money(sub.price) }) : t('sub_free')}</small>
    </div>
  );
}

export default function Profile() {
  const { t, me, refresh, logout, modes, mode, setMode } = useApp();
  const nav = useNavigate();
  const [busy, run] = useAction();
  const [name, setName] = useState(me.account.name || '');
  const [shop, setShop] = useState(me.shop ? { ...me.shop } : null);

  return (
    <div className="page">
      <PageHead title={t('profile_title')} right={<Link to="/settings" className="icon-btn" aria-label={t('app_settings')}><I n="settings" size={18} /></Link>} />
      <Link to="/settings" className="card row between">
        <span className="row gap"><span className="icon-circle"><I n="settings" size={18} /></span><span><b>{t('app_settings')}</b><small className="muted block">{t('set_appearance')} · {t('set_notifications')} · {t('set_my_roles')}</small></span></span>
        <span className="chev">›</span>
      </Link>
      <div className="card form">
        <Field label={t('login_name')}><input value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <div className="small muted"><I n="phone" /> {me.account.phone}</div>
        <button type="button" className="btn" disabled={busy} onClick={() => run(async () => { await patch('/me', { name }); await refresh(); }, t('saved'))}>{t('save')}</button>
      </div>

      <div className="card">
        <div className="field__label">{t('language')}</div>
        <LangSwitch />
      </div>

      {modes.length > 1 && (
        <div className="card">
          <div className="field__label">{t('switch_mode')}</div>
          <div className="chips">
            {modes.map((m) => (
              <button key={m} type="button" className={`chip${mode === m ? ' chip--on' : ''}`} onClick={() => { setMode(m); nav(m === 'shop' ? '/' : m === 'work' ? '/work' : '/admin'); }}>{t(`mode_${m}`)}</button>
            ))}
          </div>
        </div>
      )}

      {me.memberships.length > 0 && (
        <div className="card">
          {me.memberships.map((m) => (
            <div key={m._id} className="kv"><span><I n="building" /> {m.company.name}</span><Badge color="blue">{t(`role_${m.role}`)}</Badge></div>
          ))}
        </div>
      )}

      {shop && (
        <div className="card form">
          <h4><I n="store" /> {t('my_shop')}</h4>
          <Field label={t('shop_name')}><input value={shop.name} onChange={(e) => setShop({ ...shop, name: e.target.value })} /></Field>
          <Field label={t('phone')}><input value={shop.phone} onChange={(e) => setShop({ ...shop, phone: e.target.value })} /></Field>
          <Field label={t('map_location')}><LocationField shop={shop} setShop={setShop} /></Field>
          <Field label={t('district')}><DistrictSelect value={shop.district} onChange={(v) => setShop({ ...shop, district: v })} /></Field>
          <Field label={t('address')}><input value={shop.address} onChange={(e) => setShop({ ...shop, address: e.target.value })} /></Field>
          <Field label={t('landmark')}><input value={shop.landmark} onChange={(e) => setShop({ ...shop, landmark: e.target.value })} /></Field>
          <button type="button" className="btn btn--primary" disabled={busy} onClick={() => run(async () => { await patch('/shops/me', shop); await refresh(); }, t('saved'))}>{t('save')}</button>
          <div className="row gap">
            <Link to="/debts" className="btn grow"><I n="card" /> {t('nav_debts')}</Link>
            <Link to="/returns" className="btn grow"><I n="undo" /> {t('nav_returns')}</Link>
          </div>
        </div>
      )}
      {mode === 'shop' && <SubscriptionCard sub={me.subscription} />}
      {!me.shop && (
        <Link to="/onboarding" className="card row between"><span><I n="store" /> {t('onb_shop')}</span><span className="chev">›</span></Link>
      )}

      <button type="button" className="btn btn--danger btn--block" onClick={logout}>{t('logout')}</button>
    </div>
  );
}
