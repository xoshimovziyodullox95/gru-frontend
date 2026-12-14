import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Clock } from 'lucide-react';
import { formatPrice } from '../utils/formatPrice';
import { T } from '../utils/T';

/*
 * "Kun tovari" — har kuni bitta tovar tanlanadi (sana bo'yicha, hamma uchun bir xil).
 * Hisoblagich — keyingi tovargacha qolgan vaqt (yarim tun). Soxta chegirma yo'q.
 */

function imageOf(item) {
  const list = [...(Array.isArray(item?.images) ? item.images : []), item?.image, item?.thumbnail];
  return list.find((u) => typeof u === 'string' && u && !/\.(mp4|mov|webm|m3u8)(\?|$)/i.test(u));
}

function daySeed(date) {
  const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
  let h = 0;
  for (let i = 0; i < key.length; i += 1) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return h;
}

function untilMidnight(now) {
  const end = new Date(now);
  end.setHours(24, 0, 0, 0);
  const s = Math.max(0, Math.floor((end - now) / 1000));
  const pad = (n) => String(n).padStart(2, '0');
  return [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map(pad);
}

export default function DealOfDay({ equipment }) {
  const navigate = useNavigate();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const dayKey = now.toDateString();
  const item = useMemo(() => {
    const pool = (equipment || []).filter(
      (x) => (x?._id || x?.id) && imageOf(x) && Number(x?.price) > 0 && !x?.isSold
    );
    if (!pool.length) return null;
    return pool[daySeed(new Date(dayKey)) % pool.length];
  }, [equipment, dayKey]);

  if (!item) return null;

  const [hh, mm, ss] = untilMidnight(now);
  const id = item._id || item.id;

  return (
    <section className="home-listing-section deal-day" aria-label={T('Kun tovari')}>
      <header className="home-listing-section__header">
        <div>
          <h2>{T('Kun tovari')}</h2>
          <p>{T('Har kuni yangi tovar tanlanadi')}</p>
        </div>
        <span className="deal-day__timer" aria-label={T('Keyingi tovargacha')}>
          <Clock size={14} strokeWidth={2.4} />
          <b>{hh}</b>:<b>{mm}</b>:<b>{ss}</b>
        </span>
      </header>

      <button type="button" className="deal-day__card" onClick={() => navigate(`/equipment/${id}`)}>
        <span className="deal-day__media">
          <img src={imageOf(item)} alt="" loading="lazy" decoding="async" />
        </span>
        <span className="deal-day__info">
          <span className="deal-day__title">{item.title || item.name}</span>
          <span className="deal-day__price">{formatPrice(item.price, item.currency)}</span>
          <span className="deal-day__cta">
            {T('Ko‘rish')} <ArrowRight size={15} strokeWidth={2.6} />
          </span>
        </span>
      </button>
    </section>
  );
}
