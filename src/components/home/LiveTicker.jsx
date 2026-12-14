import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight, ShoppingBag, Wrench, MapPin } from 'lucide-react';
import { T } from '../utils/T';

/*
 * "Hozir" jonli lentasi — faqat HAQIQIY yangi e'lonlar (tovar, usta, joy).
 * Soxta faollik ko'rsatmaymiz: ma'lumot bo'lmasa blok yashirinadi.
 */

const KINDS = {
  equipment: { Icon: ShoppingBag, label: 'Yangi tovar', link: (id) => `/equipment/${id}` },
  services: { Icon: Wrench, label: 'Yangi usta', link: (id) => `/service-provider/${id}` },
  locations: { Icon: MapPin, label: 'Yangi joy', link: (id) => `/location/${id}` },
};

const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

function ago(ts, now) {
  const min = Math.max(1, Math.round((now - ts) / 60000));
  if (min < 60) return `${min} ${T('daqiqa oldin')}`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} ${T('soat oldin')}`;
  return `${Math.round(h / 24)} ${T('kun oldin')}`;
}

function cityOf(item) {
  const c = item?.city || item?.region || item?.location?.city || item?.address?.city;
  return typeof c === 'string' && c.length < 30 ? c : '';
}

export default function LiveTicker({ content }) {
  const navigate = useNavigate();
  const [now, setNow] = useState(() => Date.now());
  const [index, setIndex] = useState(0);

  const events = useMemo(() => {
    const list = [];
    Object.entries(KINDS).forEach(([key, kind]) => {
      (content?.[key] || []).forEach((item) => {
        const id = item?._id || item?.id;
        const ts = Date.parse(item?.createdAt || item?.created_at || '');
        const title = item?.title || item?.name || item?.businessName;
        if (!id || !title || Number.isNaN(ts)) return;
        const image = [item?.images?.[0], item?.image, item?.thumbnail, item?.coverImage, item?.avatar_url, item?.photos?.[0]].find((u) => typeof u === 'string' && u && !/\.(mp4|mov|webm|m3u8)(\?|$)/i.test(u));
        list.push({ id: `${key}-${id}`, ts, title: String(title), city: cityOf(item), kind, image, link: kind.link(id) });
      });
    });
    return list
      .filter((e) => now - e.ts < MAX_AGE_MS)
      .sort((a, b) => b.ts - a.ts)
      .slice(0, 12);
  }, [content, now]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (events.length < 2) return undefined;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % events.length), 3500);
    return () => window.clearInterval(id);
  }, [events.length]);

  if (!events.length) return null;
  const current = events[index % events.length];

  return (
    <button type="button" className="live-ticker" onClick={() => navigate(current.link)}>
      <span key={current.id} className="live-ticker__item">
        <span className="live-ticker__thumb">
          {current.image ? <img src={current.image} alt="" loading="lazy" /> : <current.kind.Icon size={20} strokeWidth={2} aria-hidden="true" />}
          <span className="live-ticker__dot" aria-hidden="true" />
        </span>
        <span className="live-ticker__body" aria-live="polite">
          <span className="live-ticker__meta">
            {T(current.kind.label)}{current.city ? ` · ${current.city}` : ''} · {ago(current.ts, now)}
          </span>
          <span className="live-ticker__title">{current.title}</span>
        </span>
        <ChevronRight className="live-ticker__arrow" size={18} aria-hidden="true" />
      </span>
    </button>
  );
}
