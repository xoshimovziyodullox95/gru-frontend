import { useEffect, useRef, useState } from 'react';
import { pollEvery } from '../utils/pollEvery';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  Gamepad2,
  Heart,
  Menu,
  Plus,
  Search,
  Settings,
  Sparkles,
  UserRound,
  Video,
} from 'lucide-react';
import '../../styles/zumoQuickMenu.css';
import { openZumoGuide } from './zumoGuideEvents.js';
import { openZumikGame } from './zumikGameEvents.js';
import { useAuth } from '../context/AuthContext';
import { getUnreadCount as getNotifUnreadCount } from '../services/notifications';

import { T } from '../utils/T';
const ACTIONS = [
  { label: T('Qidiruv va barcha e’lonlar'), icon: Search, path: '/marketplace/all?openSearch=1' },
  { label: T('E’lon joylash'), icon: Plus, path: '/add-listing' },
  { label: T('Video post qo‘shish'), icon: Video, path: '/add-video' },
  { label: T('ZUMO AI yordamchisi'), icon: Sparkles, path: '/ai-assistant' },
  { label: T('Zumik o‘yini'), icon: Gamepad2, game: true },
  { label: T('Saqlangan e’lonlar'), icon: Heart, path: '/saved' },
  { label: T('Bildirishnomalar'), icon: Bell, path: '/notifications' },
  { label: T('Profil'), icon: UserRound, path: '/profile' },
  { label: T('Sozlamalar'), icon: Settings, path: '/settings' },
  { label: T('ZUMO bilan tanishuv'), icon: Sparkles, guide: true },
];

export default function ZumoQuickMenu({ isOpen, onToggle }) {
  const navigate = useNavigate();
  const rootRef = useRef(null);
  const drawerRef = useRef(null);
  const { user } = useAuth();
  const [notifUnread, setNotifUnread] = useState(0);

  // Instagram kabi: o'ng tepada bildirishnoma qo'ng'irog'i, o'qilmaganlar soni bilan
  useEffect(() => {
    if (!user) return undefined;
    const refresh = () => getNotifUnreadCount().then((res) => setNotifUnread(res.data.count || 0)).catch(() => {});
    refresh();
    const interval = pollEvery(refresh, 60000);
    window.addEventListener('focus', refresh);
    return () => { clearInterval(interval); window.removeEventListener('focus', refresh); };
  }, [user]);
  // iPhone: sahifa tepasida sarlavha tiniq, surilganda ko'k shisha (liquidGlass.css)
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  // Yopilganda panel darrov yo'qolmasin — chapga qaytib ketish animatsiyasi tugaguncha ko'rsatamiz
  const [rendered, setRendered] = useState(isOpen);
  if (isOpen && !rendered) setRendered(true);
  useEffect(() => {
    if (isOpen || !rendered) return undefined;
    const id = setTimeout(() => setRendered(false), 280);
    return () => clearTimeout(id);
  }, [isOpen, rendered]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const closeOnOutsideClick = (event) => {
      if (!rootRef.current?.contains(event.target) && !drawerRef.current?.contains(event.target)) onToggle(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') onToggle(false);
    };
    document.addEventListener('pointerdown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [isOpen, onToggle]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <>
    <header className={`zumo-topbar${scrolled ? ' is-scrolled' : ''}`} ref={rootRef}>
      <button
        type="button"
        className="zumo-topbar__menu"
        onClick={() => onToggle(!isOpen)}
        aria-label={T('Tezkor amallar menyusi')}
        aria-expanded={isOpen}
        aria-haspopup="menu"
      >
        <Menu size={22} strokeWidth={2.2} />
      </button>

      <div className="zumo-topbar__brand" aria-label="ZUMO">
        <img src="/ZUMO.png" alt="" className="zumo-topbar__z" loading="eager" />
        <span className="zumo-topbar__umo">UMO</span>
      </div>
      <div className="zumo-topbar__actions">
        <button type="button" className="zumo-topbar__icon" onClick={() => navigate('/saved')} aria-label={T('Saqlangan e’lonlar')}>
          <Heart size={22} strokeWidth={2.1} />
        </button>
        <button type="button" className="zumo-topbar__icon" onClick={() => navigate('/notifications')} aria-label={T('Bildirishnomalar')}>
          <Bell size={22} strokeWidth={2.1} />
          {notifUnread > 0 && <span className="zumo-topbar__badge">{notifUnread > 99 ? '99+' : notifUnread}</span>}
        </button>
      </div>

    </header>
    {/* Panel sarlavhadan tashqarida: sarlavhaning backdrop-filter'i fixed elementni o'ziga qamab qo'yadi */}
    <div className="zumo-quick-drawer" ref={drawerRef}>
      {rendered && (
        <>
          <button
            type="button"
            className={`zumo-quick-menu__scrim${isOpen ? '' : ' is-closing'}`}
            aria-label={T('Menyuni yopish')}
            onClick={() => onToggle(false)}
          />
          <nav className={`zumo-quick-menu${isOpen ? '' : ' is-closing'}`} role="menu" aria-label={T('Tezkor amallar')}>
            <div className="zumo-quick-menu__heading">
              <strong>{T('Tezkor amallar')}</strong>
              <span>{T('Kerakli bo‘limni tanlang')}</span>
            </div>
            {ACTIONS.map(({ label, icon: Icon, path, guide, game }) => (
              <button
                key={label}
                type="button"
                role="menuitem"
                className="zumo-quick-menu__item"
                onClick={() => {
                  onToggle(false);
                  if (guide) openZumoGuide('welcome');
                  else if (game) openZumikGame();
                  else navigate(path);
                }}
              >
                <span className="zumo-quick-menu__icon"><Icon size={18} strokeWidth={2} /></span>
                <span>{label}</span>
                <ArrowRight size={15} className="zumo-quick-menu__arrow" />
              </button>
            ))}
          </nav>
        </>
      )}
    </div>
    </>,
    document.body
  );
}
