// Footer.jsx
import {
  FiHeart, FiMail, FiPhone,
  FiSend, FiInstagram, FiYoutube,
  FiHome, FiGrid, FiInfo, FiHelpCircle,
  FiFileText, FiShield, FiArrowUp
} from 'react-icons/fi';
import { FaApple, FaGooglePlay, FaTelegramPlane } from 'react-icons/fa';
import { Link } from 'react-router-dom';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';   // <-- qo‘shildi
import '../../styles/footer.css';

import { T } from '../utils/T';
export default function Footer() {
  const { t } = useTranslation();                // <-- i18next hook
  const currentYear = new Date().getFullYear();
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (!email) return;
    setSubscribed(true);
    setEmail('');
    setTimeout(() => setSubscribed(false), 3000);
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-[var(--bg)] border-t border-[var(--border)] py-6 mt-12 footer">
      <div className="footer-container">
        {/* ===== ASOSIY GRID ===== */}
        <div className="footer-grid">

          {/* 1 – Kompaniya haqida */}
          <div className="footer-col">
            <div className="footer-brand">
              <span>ZUMO</span>
              <span className="badge">{T('Corp')}</span>
            </div>
            <p className="footer-description">
              {t('footer.description')}
            </p>
            <div className="footer-socials">
              <a href="https://t.me/Zumo_Uz" target="_blank" rel="noopener noreferrer" aria-label="Telegram"><FaTelegramPlane size={18} /></a>
              <a href="https://www.instagram.com/zumo.uz" target="_blank" rel="noopener noreferrer" aria-label="Instagram"><FiInstagram size={18} /></a>
              <a href="https://www.youtube.com/@ZumoCorporation" target="_blank" rel="noopener noreferrer" aria-label="YouTube"><FiYoutube size={18} /></a>
            </div>
          </div>

          {/* 2 – Sahifalar */}
          <div className="footer-col">
            <h4 className="footer-title">{t('footer.pagesTitle')}</h4>
            <ul className="footer-links">
              <li><Link to="/home"><FiHome size={14} /> {t('footer.links.home')}</Link></li>
              <li><Link to="/marketplace"><FiGrid size={14} /> {t('footer.links.marketplace')}</Link></li>
              <li><Link to="/business-directions"><FiInfo size={14} /> {t('footer.links.directions', 'Biznes yo‘nalishlari')}</Link></li>
              <li><Link to="/ai-assistant"><FiHelpCircle size={14} /> {t('footer.links.ai', 'AI yordamchi')}</Link></li>
            </ul>
          </div>

          {/* 3 – Xizmatlar va huquqiy */}
          <div className="footer-col">
            <h4 className="footer-title">{t('footer.servicesTitle')}</h4>
            <ul className="footer-links">
              <li><Link to="/add-listing"><FiFileText size={14} /> {t('footer.links.addListing')}</Link></li>
              <li><Link to="/profile"><FiShield size={14} /> {t('footer.links.profile')}</Link></li>
              <li><Link to="/request"><FiFileText size={14} /> {t('footer.links.request', 'Mutaxassis chaqirish')}</Link></li>
              <li><Link to="/my-orders"><FiShield size={14} /> {t('footer.links.orders', 'Buyurtmalarim')}</Link></li>
            </ul>
          </div>

          {/* 4 – Ilova va aloqa */}
          <div className="footer-col">
            <h4 className="footer-title">{t('footer.appsTitle')}</h4>
            <div className="footer-apps">
              <a href="#">
                <FaApple size={18} />
                <span>
                  <small>{t('footer.apps.download')}</small>
                  {t('footer.apps.appStore')}
                </span>
              </a>
              <a href="https://play.google.com/store/apps/details?id=uz.zumo.marketplace" target="_blank" rel="noopener noreferrer">
                <FaGooglePlay size={16} />
                <span>
                  <small>{t('footer.apps.download')}</small>
                  {t('footer.apps.googlePlay')}
                </span>
              </a>
            </div>
            <div className="footer-contact">
              <p><FiMail size={14} /> <a href="mailto:zumocorporationuz@gmail.com">zumocorporationuz@gmail.com</a></p>
              <p><FiPhone size={14} /> <a href="tel:+998954351511">+998 95 435 15 11</a></p>
              <p><FiPhone size={14} /> <a href="tel:+998946631600">+998 94 663 16 00</a></p>
            </div>
          </div>
        </div>

        {/* ===== OBUNA FORMASI ===== */}
        <div className="footer-subscribe">
          <div className="footer-subscribe-text">
            <span>{t('footer.subscribe.title')}</span>
            <p>{t('footer.subscribe.desc')}</p>
          </div>
          <form className="footer-subscribe-form" onSubmit={handleSubscribe}>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t('footer.subscribe.placeholder')}
              required
            />
            <button type="submit">
              {subscribed
                ? t('footer.subscribe.thankYou')
                : <>{t('footer.subscribe.button')} <FiSend size={16} /></>
              }
            </button>
          </form>
        </div>

        {/* ===== COPYRIGHT ===== */}
        <div className="footer-copyright">
          <p>{t('footer.copyright.text', { year: currentYear })}</p>
          <p className="footer-made-with">
            <FiHeart size={13} className="heart" />
            {t('footer.copyright.madeWith')}
          </p>
        </div>
      </div>

      {/* ===== YUQORIGA QAYTISH (position:fixed) ===== */}
      <button className="footer-to-top" onClick={scrollToTop} aria-label={t('common.back') || T('Yuqoriga')}>
        <FiArrowUp size={18} />
      </button>
    </footer>
  );
}