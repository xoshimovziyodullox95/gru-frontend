/* ============================================================
   MARKETPLACE LAYOUT — 2 rejim:
   - mode="shell"  → slide-up animatsiya (marketplace sahifalari)
   - mode="layout" → oddiy layout (butun ilova uchun)
   ============================================================ */

import { useEffect, useRef, useState } from 'react';
import { pollEvery } from '../utils/pollEvery';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { X, Bell, Wallet } from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import { getUnreadCount as getNotifUnreadCount } from '../services/notifications';
import '../../styles/marketplaceLayout.css';

import MarketplaceTabbar from './MarketplaceTabbar';
import usePageSlide from '../hooks/usePageSlide';
import { getHomeRoot, goHomeRoot, rememberHomeRoot } from '../utils/homeRoot';
const formatBadge = (n) => (n > 99 ? '99+' : n);

export default function MarketplaceLayout({ children, mode = 'shell', homePath = '/marketplace' }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();
  const { user } = useAuth();
  // Marketplace bosh sahifasining o'zidan tashqari hamma joyda "uy" — foydalanuvchi kelgan bosh sahifa
  const onMarketHome = location.pathname === homePath;
  const resolvedHomePath = location.pathname === '/cart'
    ? (location.state?.fromHome || getHomeRoot(homePath))
    : onMarketHome ? homePath : getHomeRoot(homePath);

  useEffect(() => {
    if (onMarketHome) rememberHomeRoot(homePath);
  }, [onMarketHome, homePath]);
  const closeTarget = location.pathname === resolvedHomePath ? '/home' : resolvedHomePath;

  const isLayout = mode === 'layout';

  const [closing, setClosing] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [notifUnread, setNotifUnread] = useState(0);

  const stageRef = useRef(null);
  const pageRef = useRef(null);
  const rememberScroll = usePageSlide(stageRef, pageRef);

  /* ---------- Kirish animatsiyasi ---------- */
  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  /* ---------- Bildirishnoma unread ---------- */
  useEffect(() => {
    if (!user) return;
    const refresh = () => {
      getNotifUnreadCount()
        .then((res) => setNotifUnread(res.data.count || 0))
        .catch(() => {});
    };
    refresh();
    const interval = pollEvery(refresh, 60000);
    return () => clearInterval(interval);
  }, [user]);

  /* ---------- Chiqish (faqat shell rejimida) ---------- */
  const handleClose = () => {
    if (isLayout) return;
    // Marketplace ichida qolsak — oyna yopilmaydi, faqat kontent suriladi
    if (closeTarget.startsWith('/marketplace')) { goHomeRoot(navigate, closeTarget); return; }
    setClosing(true);
    window.setTimeout(() => {
      if (closeTarget === resolvedHomePath) goHomeRoot(navigate, closeTarget);
      else navigate(closeTarget, { replace: true });
    }, 300);
  };

  return (
    <div
      className={`mkt-shell ${isLayout ? 'mkt-shell--layout' : ''} ${
        mounted && !closing ? 'mkt-shell--open' : ''
      } ${closing ? 'mkt-shell--closing' : ''}`}
    >
      {/* ==================== TOP NAVBAR ==================== */}
      <header className="mkt-navbar">
        <button
          type="button"
          className="mkt-navbar__logo"
            onClick={() => (onMarketHome ? window.scrollTo({ top: 0, behavior: 'smooth' }) : goHomeRoot(navigate, resolvedHomePath))}
          aria-label="ZUMO"
        >
          {/* Bosh sahifa sarlavhasidagi kabi: "Z" logotip + "UMO" */}
          <img src="/ZUMO.png" alt="" className="mkt-navbar__z" />
          <span className="mkt-navbar__umo">UMO</span>
        </button>

        <div className="mkt-navbar__actions">
          <button
            type="button"
            className="mkt-navbar__btn"
            onClick={() => alert(t('wallet.soon'))}
            aria-label={t('tooltips.wallet', 'Hamyon')}
          >
            <Wallet size={19} strokeWidth={2.2} />
          </button>

          <button
            type="button"
            className="mkt-navbar__btn"
            onClick={() => navigate('/notifications')}
            aria-label={t('tooltips.notifications', 'Bildirishnoma')}
          >
            <Bell size={19} strokeWidth={2.2} />
            {notifUnread > 0 && (
              <span className="mkt-badge mkt-badge--red">
                {formatBadge(notifUnread)}
              </span>
            )}
          </button>

          {/* X — faqat shell rejimida */}
          {!isLayout && (
            <button
              type="button"
              className="mkt-navbar__btn mkt-navbar__btn--close"
              onClick={handleClose}
              aria-label={t('common.close', 'Yopish')}
            >
              <X size={20} strokeWidth={2.4} />
            </button>
          )}
        </div>
      </header>

      {/* ==================== CONTENT ==================== */}
      <div className="mkt-stage" ref={stageRef}>
        <main className="mkt-content" key={location.pathname} ref={pageRef} onScrollCapture={rememberScroll}>{children}</main>
      </div>

      {/* ==================== BOTTOM NAV ==================== */}
      <MarketplaceTabbar homePath={resolvedHomePath} />
    </div>
  );
}
