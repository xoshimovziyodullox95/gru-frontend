/* ============================================================
   MARKETPLACE TABBAR — pastki menyu (Asosiy, Savat, Qo'shish, Chat, Profil)
   Marketplace ichida va bosh sahifada (floating) bir xil ishlatiladi.
   ============================================================ */

import { onAvatarError } from '../utils/avatar.js';
import { useEffect, useState } from 'react';
import { pollEvery } from '../utils/pollEvery';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ShoppingCart, PlusCircle, MessageCircle, User, Clapperboard } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getUserProfile } from '../services/user';
import { getUnreadCount as getChatUnreadCount } from '../services/chat';
import { getImageUrl } from '../utils/imageUrl';
import { goHomeRoot } from '../utils/homeRoot';
import '../../styles/marketplaceLayout.css';
import '../../styles/liquidGlass.css';

const formatBadge = (n) => (n > 99 ? '99+' : n);

export default function MarketplaceTabbar({ homePath = '/marketplace', floating = false }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();
  const { user } = useAuth();

  const [cartCount, setCartCount] = useState(0);
  const [chatUnread, setChatUnread] = useState(0);
  const [profileAvatar, setProfileAvatar] = useState('');
  const [addMenuOpen, setAddMenuOpen] = useState(false);

  /* ---------- Avatar ---------- */
  useEffect(() => {
    if (!user) return;
    getUserProfile()
      .then((res) => setProfileAvatar(res.data.avatar_url || ''))
      .catch(() => {});
  }, [user]);

  // Profilda rasm almashtirilsa — qayta yuklamasdan yangilanadi
  useEffect(() => {
    const onAvatar = (e) => setProfileAvatar(e.detail || '');
    window.addEventListener('zumo:avatar', onAvatar);
    return () => window.removeEventListener('zumo:avatar', onAvatar);
  }, []);

  /* ---------- Chat unread ---------- */
  useEffect(() => {
    if (!user) return;
    const refresh = () => {
      getChatUnreadCount()
        .then((res) => setChatUnread(res.data.count || 0))
        .catch(() => {});
    };
    refresh();
    window.addEventListener('chatRead', refresh);
    const interval = pollEvery(refresh, 60000);
    return () => {
      window.removeEventListener('chatRead', refresh);
      clearInterval(interval);
    };
  }, [user]);

  /* ---------- Savat ---------- */
  useEffect(() => {
    const update = () => {
      try {
        const cart = JSON.parse(localStorage.getItem('cart') || '[]');
        setCartCount(cart.reduce((sum, item) => sum + item.quantity, 0));
      } catch {
        setCartCount(0);
      }
    };
    update();
    window.addEventListener('cartUpdated', update);
    return () => window.removeEventListener('cartUpdated', update);
  }, []);

  const isActive = (path) => {
    if (path === '/marketplace') return location.pathname === '/marketplace';
    return location.pathname.startsWith(path);
  };


  const avatarUrl =
    (profileAvatar && getImageUrl(profileAvatar)) ||
    user?.user_metadata?.avatar_url ||
    '/images/user-default.svg';

  const homeActive = location.pathname === homePath;

  // iPhone Liquid Glass: faol bo'lim ostidagi suyuq "linza" qaysi tabda turishi
  const routeIdx = homeActive ? 0
    : isActive('/cart') ? 1
    : isActive('/chat') ? 3
    : isActive('/marketplace/profile') ? 4
    : -1;
  const [pressIdx, setPressIdx] = useState(null);
  useEffect(() => { setPressIdx(null); }, [location.pathname]);
  const lensIdx = pressIdx ?? routeIdx;
  // Bosilgan zahoti linza siljiydi; o'tish bo'lmasa (bekor qilinsa) joyiga qaytadi
  const lensPress = (i) => () => { setPressIdx(i); setTimeout(() => setPressIdx(null), 900); };

  // Instagram/YouTube kabi: tablar orasida yurish tarixni to'ldirmaydi — istalgan tabdan
  // "orqaga" Bosh sahifaga qaytaradi. Bosh sahifadan ochilgan tab buni history state'da eslab qoladi.
  const TAB_ROOTS = [homePath, '/cart', '/chat', '/marketplace/profile', '/profile'];
  const goTab = (path, extraState = {}) => {
    const here = location.pathname;
    if (here === path) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const onTabRoot = TAB_ROOTS.includes(here);
    const fromHome = Boolean(location.state?.tabFromHome);
    if (path === homePath) {
      if (onTabRoot && fromHome) navigate(-1);
      else if (onTabRoot) navigate(homePath, { replace: true });
      else goHomeRoot(navigate, homePath);
      return;
    }
    if (here === homePath) navigate(path, { state: { ...extraState, tabFromHome: true } });
    else if (onTabRoot) navigate(path, { replace: true, state: { ...extraState, tabFromHome: fromHome } });
    else navigate(path, { state: extraState });
  };

  // "+" menyusi ochiq bo'lsa, telefonning "orqaga" tugmasi (Escape) avval uni yopadi
  useEffect(() => {
    if (!addMenuOpen) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setAddMenuOpen(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [addMenuOpen]);

  return (
    <>
      <nav className={`mkt-tabbar ${floating ? 'mkt-tabbar--floating' : ''}`}>
        {lensIdx >= 0 && (
          <span className="mkt-tab-lens" style={{ '--lens-i': lensIdx }} aria-hidden="true">
            <span key={lensIdx} className="mkt-tab-lens__drop" />
          </span>
        )}
        {/* Asosiy — ZUMO logo */}
        <button
          type="button"
          className={`mkt-tab ${homeActive ? 'mkt-tab--active' : ''}`}
          onPointerDown={lensPress(0)}
          onClick={() => goTab(homePath)}
        >
          <img
            src="/ZUMO.png"
            alt="ZUMO"
            className={`mkt-tab__logo ${
              homeActive ? 'mkt-tab__logo--active' : ''
            }`}
          />
          <span>{t('nav.home', 'Asosiy')}</span>
        </button>

        {/* Savat */}
        <button
          type="button"
          className={`mkt-tab ${isActive('/cart') ? 'mkt-tab--active' : ''}`}
          onPointerDown={lensPress(1)}
          onClick={() => goTab('/cart', { from: location.pathname + location.search, fromHome: homePath })}
        >
          <span className="mkt-tab__iconwrap">
            <ShoppingCart size={23} strokeWidth={isActive('/cart') ? 2.5 : 1.9} />
            {cartCount > 0 && <span className="mkt-badge">{cartCount}</span>}
          </span>
          <span>{t('nav.cart', 'Savat')}</span>
        </button>

        {/* Qo'shish */}
        <button
          type="button"
          className="mkt-tab mkt-tab--add"
          data-tour="add"
          onClick={() => setAddMenuOpen((open) => !open)}
          aria-expanded={addMenuOpen}
          aria-label={t('nav.add', 'Qo‘shish')}
        >
          <PlusCircle size={28} strokeWidth={2} />
          <span>{t('nav.add', 'Qo‘shish')}</span>
        </button>

        {/* Chat */}
        <button
          type="button"
          className={`mkt-tab ${isActive('/chat') ? 'mkt-tab--active' : ''}`}
          data-tour="chat"
          onPointerDown={lensPress(3)}
          onClick={() => goTab('/chat')}
        >
          <span className="mkt-tab__iconwrap">
            <MessageCircle size={23} strokeWidth={isActive('/chat') ? 2.5 : 1.9} />
            {chatUnread > 0 && (
              <span className="mkt-badge mkt-badge--red">
                {formatBadge(chatUnread)}
              </span>
            )}
          </span>
          <span>{t('nav.chat', 'Chat')}</span>
        </button>

        {/* Profil */}
        <button
          type="button"
          className={`mkt-tab ${
            isActive('/marketplace/profile') ? 'mkt-tab--active' : ''
          }`}
          data-tour="profile"
          onPointerDown={lensPress(4)}
          onClick={() => goTab('/marketplace/profile')}
        >
          {user ? (
            <img referrerPolicy="no-referrer" onError={onAvatarError} src={avatarUrl} alt="" className="mkt-tab__avatar" />
          ) : (
            <User size={23} strokeWidth={1.9} />
          )}
          <span>{t('nav.profile', 'Profil')}</span>
        </button>
      </nav>

      {addMenuOpen && (
        <>
          <button
            type="button"
            className="mkt-add-menu-backdrop"
            aria-label={t('common.close', 'Yopish')}
            onClick={() => setAddMenuOpen(false)}
          />
          <div className="mkt-add-menu" role="menu">
            <button
              type="button"
              role="menuitem"
              onClick={() => { setAddMenuOpen(false); navigate('/add-listing'); }}
            >
              <PlusCircle size={20} /> {t('nav.addListing', 'E’lon joylash')}
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => { setAddMenuOpen(false); navigate('/add-video'); }}
            >
              <Clapperboard size={20} /> {t('nav.addVideo', 'Video post qo‘shish')}
            </button>
          </div>
        </>
      )}
    </>
  );
}
