import { NavLink, Link, useLocation, useNavigate } from 'react-router-dom';
import PushStack from './Push';
import { useApp } from '../store';
import { Toast } from './ui';
import I from './Icon';

function navItems(mode, role, t, cartCount) {
  if (mode === 'shop') {
    return [
      { to: '/', icon: 'home', label: t('nav_home'), end: true },
      { to: '/catalog', icon: 'grid', label: t('nav_catalog') },
      { to: '/cart', icon: 'cart', label: t('nav_cart'), count: cartCount },
      { to: '/orders', icon: 'package', label: t('nav_orders') },
      { to: '/profile', icon: 'user', label: t('nav_profile') },
    ];
  }
  if (mode === 'work') {
    const manage = role === 'owner' || role === 'manager';
    const all = [
      { to: '/work', icon: 'chart', label: t('nav_dashboard'), end: true },
      { to: '/work/orders', icon: 'package', label: t('nav_orders_s') },
      { to: '/work/debts', icon: 'card', label: t('nav_debts') },
      { to: '/work/shops', icon: 'store', label: t('nav_shops') },
      { to: '/work/returns', icon: 'undo', label: t('nav_returns'), desktopOnly: manage },
      { to: '/work/products', icon: 'tag', label: t('nav_products'), desktopOnly: true, manage: true },
      { to: '/work/stock', icon: 'warehouse', label: t('nav_stock'), desktopOnly: true, manage: true },
      { to: '/work/team', icon: 'users', label: t('nav_team'), desktopOnly: true, manage: true },
      { to: '/work/settings', icon: 'settings', label: t('nav_settings'), desktopOnly: true, manage: true },
      { to: '/profile', icon: 'user', label: t('nav_profile'), desktopOnly: manage },
      { to: '/work/more', icon: 'menu', label: t('nav_more'), mobileOnly: true, manage: true },
    ];
    return all.filter((i) => !i.manage || manage);
  }
  return [
    { to: '/admin', icon: 'shield', label: t('nav_admin') },
    { to: '/profile', icon: 'user', label: t('nav_profile') },
  ];
}

export default function Layout({ children }) {
  const { t, me, mode, modes, setMode, cartCount, ring } = useApp();
  const nav = useNavigate();
  const location = useLocation();
  const items = navItems(mode, me?.role, t, cartCount);
  const title = mode === 'work' ? me?.company?.name : mode === 'shop' ? me?.shop?.name : t('admin_title');

  const switchMode = (m) => {
    setMode(m);
    nav(m === 'shop' ? '/' : m === 'work' ? '/work' : '/admin');
  };

  return (
    <div className="shell">
      <header className="topbar">
        <Link to={mode === 'work' ? '/work' : mode === 'admin' ? '/admin' : '/'} className="brand">
          <img src={`${import.meta.env.BASE_URL}logo-z.png`} alt="" />
          <div>
            <b>ZUMO Biznes</b>
            <small>{title}</small>
          </div>
        </Link>
        <div className="topbar__right">
          {modes.length > 1 && (
            <select className="mode-select" value={mode} onChange={(e) => switchMode(e.target.value)} aria-label={t('switch_mode')}>
              {modes.map((m) => <option key={m} value={m}>{t(`mode_${m}`)}</option>)}
            </select>
          )}
          <Link to="/settings" className="top-btn" aria-label={t('app_settings')}><I n="settings" size={20} /></Link>
          <Link key={ring} to="/notifications" className={`top-btn${ring ? ' bell--ring' : ''}`} aria-label={t('notifications')}>
            <I n="bell" size={20} />{me?.unread > 0 && <span key={me.unread} className="bell__count">{me.unread > 99 ? '99+' : me.unread}</span>}
          </Link>
        </div>
      </header>
      <nav className="nav">
        {items.map((i) => (
          <NavLink
            key={i.to}
            to={i.to}
            end={i.end}
            className={({ isActive }) => `nav__item${isActive ? ' nav__item--on' : ''}${i.desktopOnly ? ' desk-only' : ''}${i.mobileOnly ? ' mob-only' : ''}`}
          >
            <span className="nav__icon"><I n={i.icon} size={21} />{i.count > 0 && <span key={i.count} className="nav__count">{i.count}</span>}</span>
            <span className="nav__label">{i.label}</span>
          </NavLink>
        ))}
      </nav>
      <main className="main"><div key={location.pathname} className="page-anim">{children}</div></main>
      <PushStack />
      <Toast />
    </div>
  );
}
