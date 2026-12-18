import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { patch } from '../api';
import { UI_DEFAULTS, useApp } from '../store';
import { PageHead } from '../components/ui';
import { LangSwitch } from './Login';
import I from '../components/Icon';

const ACCENTS = [
  ['blue', 'linear-gradient(135deg,#1570ef,#0bb4e6)'],
  ['green', 'linear-gradient(135deg,#0f9f6e,#22c5a0)'],
  ['violet', 'linear-gradient(135deg,#6d4aeb,#b26cf5)'],
  ['orange', 'linear-gradient(135deg,#ea6a0c,#f5a524)'],
  ['rose', 'linear-gradient(135deg,#e0285a,#f472b6)'],
];

export function Switch({ on, onChange, disabled, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={!!on}
      aria-label={label}
      disabled={disabled}
      className={`switch${on ? ' switch--on' : ''}`}
      onClick={(e) => { e.stopPropagation(); onChange(!on); }}
    />
  );
}

function Row({ icon, color, title, sub, right, to, onClick }) {
  const inner = (
    <>
      {icon && <span className={`set-row__icon${color ? ` set-row__icon--${color}` : ''}`}><I n={icon} size={18} /></span>}
      <span className="set-row__text"><b>{title}</b>{sub && <small>{sub}</small>}</span>
      {right}
      {(to || onClick) && !right && <span className="chev">›</span>}
    </>
  );
  if (to) return <Link to={to} className="set-row">{inner}</Link>;
  if (onClick) return <button type="button" className="set-row" onClick={onClick}>{inner}</button>;
  return <div className="set-row">{inner}</div>;
}

function Group({ title, children }) {
  return (
    <section className="set-group">
      <div className="set-group__title">{title}</div>
      <div className="set-card">{children}</div>
    </section>
  );
}

export default function Settings() {
  const { t, me, mode, ui, setUi, refresh, logout, testPush, clearCart, cartCount, showToast } = useApp();
  const nav = useNavigate();
  const prefs = me.account.prefs || {};
  const [serverPrefs, setServerPrefs] = useState({ orders: true, messages: true, debts: true, returns: true, ...prefs });
  const pushSupported = typeof Notification !== 'undefined';
  const [perm, setPerm] = useState(pushSupported ? Notification.permission : 'unsupported');

  const setKind = async (k, v) => {
    const next = { ...serverPrefs, [k]: v };
    setServerPrefs(next);
    try { await patch('/me', { prefs: { [k]: v } }); refresh(); } catch (e) { showToast(e.message, 'err'); setServerPrefs(serverPrefs); }
  };

  const togglePush = async (v) => {
    if (!v) { setUi({ push: false }); return; }
    if (!pushSupported) return;
    // Ruxsatni foydalanuvchi o'zi brauzer oynasida beradi
    const p = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission;
    setPerm(p);
    if (p === 'granted') { setUi({ push: true }); showToast(t('push_enabled')); }
  };

  const roles = [];
  if (me.shop) roles.push(['shop', null]);
  me.memberships.forEach((m) => roles.push([m.role, m.company.name]));
  if (me.isAdmin) roles.push(['admin', null]);

  const pushSub = perm === 'denied' ? t('push_denied') : perm === 'unsupported' ? t('push_unsupported') : t('set_push_sub');

  return (
    <div className="page">
      <PageHead back title={t('app_settings')} />
      <div className="settings">
        {/* Ko'rinish */}
        <Group title={t('set_appearance')}>
          <div className="set-block">
            <div className="field__label">{t('set_theme')}</div>
            <div className="theme-cards">
              {['light', 'dark', 'system'].map((th) => (
                <button key={th} type="button" className={`theme-card${ui.theme === th ? ' on' : ''}`} onClick={() => setUi({ theme: th })}>
                  <span className={`theme-prev theme-prev--${th === 'system' ? 'auto' : th}`}><i /><i /><i /></span>
                  {t(`theme_${th}`)}
                </button>
              ))}
            </div>
          </div>
          <div className="set-block">
            <div className="field__label">{t('set_accent')}</div>
            <div className="swatches">
              {ACCENTS.map(([id, bg]) => (
                <button key={id} type="button" aria-label={id} className={`swatch${ui.accent === id ? ' on' : ''}`} style={{ background: bg }} onClick={() => setUi({ accent: id })} />
              ))}
            </div>
          </div>
          <div className="set-block">
            <div className="field__label">{t('set_font')}</div>
            <div className="segment">
              {['sm', 'md', 'lg'].map((f) => (
                <button key={f} type="button" className={ui.font === f ? 'on' : ''} onClick={() => setUi({ font: f })}>{t(`font_${f}`)}</button>
              ))}
            </div>
          </div>
          <Row icon="sparkles" color="violet" title={t('set_motion')} sub={t('set_motion_sub')} right={<Switch on={ui.motion} onChange={(v) => setUi({ motion: v })} label={t('set_motion')} />} />
          <div className="set-block">
            <div className="field__label">{t('language')}</div>
            <LangSwitch />
          </div>
        </Group>

        {/* Bildirishnomalar */}
        <Group title={t('set_notifications')}>
          <Row icon="bell" title={t('set_push')} sub={pushSub} right={<Switch on={ui.push && perm === 'granted'} disabled={perm === 'denied' || perm === 'unsupported'} onChange={togglePush} label={t('set_push')} />} />
          <Row icon="chat" color="cyan" title={t('set_sound')} right={<Switch on={ui.sound} onChange={(v) => setUi({ sound: v })} label={t('set_sound')} />} />
          <Row icon="phone" color="gray" title={t('set_vibrate')} right={<Switch on={ui.vibrate} onChange={(v) => setUi({ vibrate: v })} label={t('set_vibrate')} />} />
          <Row icon="sparkles" color="green" title={t('set_test_push')} sub={t('set_test_push_sub')} onClick={testPush} />
        </Group>

        <Group title={t('set_kinds')}>
          <Row icon="package" title={t('kind_orders')} sub={t('kind_orders_sub')} right={<Switch on={serverPrefs.orders} onChange={(v) => setKind('orders', v)} label={t('kind_orders')} />} />
          <Row icon="chat" color="violet" title={t('kind_messages')} sub={t('kind_messages_sub')} right={<Switch on={serverPrefs.messages} onChange={(v) => setKind('messages', v)} label={t('kind_messages')} />} />
          <Row icon="card" color="orange" title={t('kind_debts')} sub={t('kind_debts_sub')} right={<Switch on={serverPrefs.debts} onChange={(v) => setKind('debts', v)} label={t('kind_debts')} />} />
          <Row icon="undo" color="cyan" title={t('kind_returns')} sub={t('kind_returns_sub')} right={<Switch on={serverPrefs.returns} onChange={(v) => setKind('returns', v)} label={t('kind_returns')} />} />
        </Group>

        {/* Akkaunt */}
        <Group title={t('set_account')}>
          <Row icon="user" title={me.account.name || me.account.phone} sub={t('set_profile_sub')} to="/profile" />
          {mode === 'work' && (me.role === 'owner' || me.role === 'manager') && (
            <Row icon="building" color="orange" title={t('set_company_settings')} sub={t('set_company_settings_sub')} to="/work/settings" />
          )}
        </Group>

        <Group title={t('set_my_roles')}>
          {roles.map(([role, company]) => (
            <div key={`${role}-${company}`} className="set-block">
              <div className="row between gap">
                <b>{t(`role_${role}`)}</b>
                {company && <span className="badge badge--blue"><I n="building" size={13} /> {company}</span>}
              </div>
              <div className="small muted">{t(`perm_${role}`)}</div>
            </div>
          ))}
        </Group>

        {/* Ma'lumotlar */}
        <Group title={t('set_data')}>
          {me.shop && (
            <Row icon="cart" color="orange" title={t('set_clear_cart')} sub={cartCount ? `${cartCount}` : ''} onClick={() => { clearCart(); showToast(t('cart_cleared')); }} />
          )}
          <Row icon="repeat" color="gray" title={t('set_reset_ui')} onClick={() => { setUi(UI_DEFAULTS); showToast(t('saved')); }} />
        </Group>

        {/* Yordam */}
        <Group title={t('set_help')}>
          <div className="set-block">
            <details>
              <summary>{t('set_guide')}</summary>
              <div className="small" style={{ marginTop: 6 }}>{t(mode === 'work' ? 'guide_work' : mode === 'admin' ? 'guide_admin' : 'guide_shop')}</div>
            </details>
          </div>
        </Group>

        <Group title={t('set_about')}>
          <Row icon="info" color="gray" title={t('set_version')} right={<span className="set-row__value">0.3.0</span>} />
          <Row icon="shield" color="gray" title={t('set_env')} right={<span className="set-row__value">{t('set_env_local')}</span>} />
        </Group>

        <button type="button" className="btn btn--danger btn--block" onClick={() => { logout(); nav('/'); }}>{t('logout')}</button>
      </div>
    </div>
  );
}
