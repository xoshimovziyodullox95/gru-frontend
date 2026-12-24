import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight } from 'lucide-react';
import '../../styles/heroBanners.css';

const AUTOPLAY_MS = 4500;

export default function HeroBanners() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touch = useRef(null);
  const resumeTimer = useRef(null);

  const slides = useMemo(
    () => [
      {
        id: 'newyear',
        image: '/images/banners/newyear.webp',
        from: '#7a0710',
        to: '#c3141f',
        badge: t('hero.newyear.badge', 'Yangi yil 2027'),
        title: t('hero.newyear.title', 'Sovg‘alarni ZUMO’dan toping'),
        subtitle: t('hero.newyear.subtitle', 'Yaqinlaringizni xursand qiling'),
        cta: t('hero.newyear.cta', 'Tanlash'),
        path: '/marketplace/all',
      },
      {
        id: 'wheel',
        image: '/images/banners/wheel-prizes.webp',
        from: '#000f4a',
        to: '#0b5cff',
        badge: t('hero.wheel.badge', 'Har kuni bepul'),
        title: t('hero.wheel.title', 'Omadli g‘ildirak'),
        subtitle: t('hero.wheel.subtitle', 'Aylantiring, iPhone va AirPods qismlarini yig‘ing'),
        cta: t('hero.wheel.cta', 'Aylantirish'),
        path: '/wheel',
      },
      {
        id: 'seller',
        image: '/images/banners/seller.webp',
        from: '#0047d6',
        to: '#0a8cff',
        badge: t('hero.seller.badge', 'Sotuvchilar uchun'),
        title: t('hero.seller.title', 'Tovaringiz bormi?'),
        subtitle: t('hero.seller.subtitle', 'ZUMO’da bepul joylang va soting'),
        cta: t('hero.seller.cta', 'E’lon berish'),
        path: '/add-equipment',
      },
      {
        id: 'provider',
        image: '/images/banners/provider.webp',
        from: '#e85d00',
        to: '#ff9500',
        badge: t('hero.provider.badge', 'Ustalar uchun'),
        title: t('hero.provider.title', 'Hunaringiz bormi?'),
        subtitle: t('hero.provider.subtitle', 'Usta bo‘ling — mijozlar sizni topsin'),
        cta: t('hero.provider.cta', 'Usta bo‘lish'),
        path: '/become-provider',
      },
      {
        id: 'services',
        image: '/images/banners/services.webp',
        from: '#0d8f3a',
        to: '#1fbf55',
        badge: t('hero.services.badge', 'Uy xizmatlari'),
        title: t('hero.services.title', 'Usta kerakmi?'),
        subtitle: t('hero.services.subtitle', 'Ishonchli ustani tez toping'),
        cta: t('hero.services.cta', 'Usta topish'),
        path: '/marketplace/services',
      },
    ],
    [t]
  );

  const count = slides.length;

  useEffect(() => {
    if (paused) return undefined;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % count), AUTOPLAY_MS);
    return () => window.clearInterval(id);
  }, [paused, count]);

  useEffect(() => () => window.clearTimeout(resumeTimer.current), []);

  const goTo = (next) => {
    setIndex(((next % count) + count) % count);
    setPaused(true);
    window.clearTimeout(resumeTimer.current);
    resumeTimer.current = window.setTimeout(() => setPaused(false), 8000);
  };

  const onTouchStart = (e) => {
    const p = e.touches[0];
    touch.current = { x: p.clientX, y: p.clientY, moved: false };
  };
  const onTouchEnd = (e) => {
    const start = touch.current;
    touch.current = null;
    if (!start) return;
    const p = e.changedTouches[0];
    const dx = p.clientX - start.x;
    const dy = p.clientY - start.y;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      e.preventDefault();
      goTo(index + (dx < 0 ? 1 : -1));
    }
  };

  return (
    <section
      className="hero-banners"
      aria-roledescription="carousel"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <div className="hero-banners__track" style={{ transform: `translateX(-${index * 100}%)` }}>
        {slides.map((s, i) => (
          <article
            key={s.id}
            className={`hero-banner${i === index ? ' is-active' : ''}`}
            style={{ '--hb-from': s.from, '--hb-to': s.to }}
            role="button"
            tabIndex={i === index ? 0 : -1}
            aria-hidden={i !== index}
            onClick={() => navigate(s.path)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                navigate(s.path);
              }
            }}
          >
            <img
              className={`hero-banner__img hero-banner__img--${s.id}`}
              src={s.image}
              alt=""
              loading={i === 0 ? 'eager' : 'lazy'}
              decoding="async"
              draggable={false}
            />
            <div className="hero-banner__shade" aria-hidden="true" />
            <div className="hero-banner__text">
              <span className="hero-banner__badge">{s.badge}</span>
              <h2 className="hero-banner__title">{s.title}</h2>
              <p className="hero-banner__subtitle">{s.subtitle}</p>
              <span className="hero-banner__cta">
                {s.cta}
                <ArrowRight size={14} strokeWidth={2.6} />
              </span>
            </div>
          </article>
        ))}
      </div>

      <div className="hero-banners__dots">
        {slides.map((s, i) => (
          <button
            key={s.id}
            type="button"
            className={`hero-banners__dot${i === index ? ' is-active' : ''}${paused ? ' is-paused' : ''}`}
            onClick={() => goTo(i)}
            aria-label={`${i + 1}-slayd`}
          >
            <span style={{ animationDuration: `${AUTOPLAY_MS}ms` }} />
          </button>
        ))}
      </div>
    </section>
  );
}
