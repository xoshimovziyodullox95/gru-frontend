import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useScrollRestore } from '../hooks/useUrlState';
import { ArrowLeft, SearchX, Send, Wrench } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { getServiceProviders } from '../services/serviceProviders';
import ServiceProviderCard from '../marketplace/ServiceProviderCard';
import '../../styles/marketplaceHub.css';

import { T } from '../utils/T';
const formatSlug = (slug = '') => slug.replace(/[-_]+/g, ' ').replace(/^./, (c) => c.toUpperCase());

export default function MarketplaceServiceList() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation();
  // Natija qaysi slug uchunligini saqlaymiz: yo'nalish almashsa eski ro'yxat ko'rinmaydi
  const [state, setState] = useState({ slug: null, items: [], error: false });
  const [attempt, setAttempt] = useState(0);
  const loading = state.slug !== slug;
  useScrollRestore(!loading);

  useEffect(() => {
    let alive = true;
    getServiceProviders({ category: slug, limit: 200 })
      .then((res) => {
        if (!alive) return;
        const items = Array.isArray(res.data) ? res.data : res.data?.providers || [];
        setState({ slug, items, error: false });
      })
      .catch(() => { if (alive) setState({ slug, items: [], error: true }); });
    return () => { alive = false; };
  }, [slug, attempt]);

  const title = t(`svc.cat.${slug}`, formatSlug(slug));

  return (
    <div className="mph-page">
      <button className="mph-back" onClick={() => navigate('/marketplace/services')}><ArrowLeft size={18} /> {T('Orqaga')}</button>
      <h2 className="mph-subtitle">{title}</h2>

      {loading ? (
        <div className="mph-loading">{T('Yuklanmoqda...')}</div>
      ) : state.items.length === 0 ? (
        <div className="mph-empty">
          <SearchX size={40} strokeWidth={1.4} />
          <p>{state.error ? T('Ma’lumotni yuklab bo‘lmadi') : T('Bu yo‘nalishda hozircha usta yo‘q')}</p>
          <span>
            {state.error
              ? T('Internetni tekshirib, qayta urinib ko‘ring')
              : T('So‘rov qoldiring — usta paydo bo‘lishi bilan sizga taklif yuboradi')}
          </span>
          <div className="mph-empty__actions">
            {state.error ? (
              <button type="button" className="mph-empty__btn" onClick={() => { setState({ slug: null, items: [], error: false }); setAttempt((n) => n + 1); }}>
                {T('Qayta urinish')}
              </button>
            ) : (
              <>
                <button type="button" className="mph-empty__btn" onClick={() => navigate(`/request?category=${encodeURIComponent(slug)}`)}>
                  <Send size={16} /> {T('So‘rov qoldirish')}
                </button>
                <button type="button" className="mph-empty__btn mph-empty__btn--ghost" onClick={() => navigate('/add-service')}>
                  <Wrench size={16} /> {T('Men shu ishni qilaman')}
                </button>
              </>
            )}
          </div>
        </div>
      ) : (
        <>
        {/* Tezkor yo'l: ustani tanlamasdan hamma ustalarga so'rov — ular o'zi narx taklif qiladi */}
        <button type="button" className="mph-quick" onClick={() => navigate(`/request?category=${encodeURIComponent(slug)}`)}>
          <Send size={18} />
          <span><b>{T('Hamma ustalarga so‘rov yuborish')}</b><small>{T('Muammoni yozing — ustalar narx taklif qiladi, siz tanlaysiz')}</small></span>
        </button>
        <div className="uc-grid">
          {state.items.map(s => (
            <ServiceProviderCard key={s._id} id={s._id} name={s.name} company={s.company} image={s.image} price_range={s.price_range} description={s.description} />
          ))}
        </div>
        </>
      )}
    </div>
  );
}
