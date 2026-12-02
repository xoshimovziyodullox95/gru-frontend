import { T } from '../utils/T';
import { safeGoBack } from '../utils/navigation.js';
// src/components/pages/MarketplaceServiceCats.jsx
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, BriefcaseBusiness, LoaderCircle, Search } from 'lucide-react';
import { getServiceTaxonomy } from '../services/serviceProviders';
import '../../styles/marketplaceHub.css';
import '../../styles/serviceCats.css';
import { SERVICE_ICONS as ICONS, POPULAR_SERVICES as POPULAR } from '../utils/serviceImages';
import urgent from '../../assets/svc/urgent.webp';

const formatSlug = (slug = '') => slug.replace(/[-_]+/g, ' ').replace(/^./, (c) => c.toUpperCase());


export default function MarketplaceServiceCats() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [taxonomy, setTaxonomy] = useState({});
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');

  useEffect(() => {
    let active = true;
    getServiceTaxonomy()
      .then((res) => { if (active) setTaxonomy(res.data?.taxonomy || res.data?.data?.taxonomy || {}); })
      .catch(() => { if (active) setTaxonomy({}); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const name = (slug) => t(`svc.cat.${slug}`, formatSlug(slug));
  const go = (slug) => navigate(`/marketplace/services/${slug}`);
  const all = useMemo(() => new Set(Object.values(taxonomy).flat()), [taxonomy]);
  const query = q.trim().toLowerCase();
  const groups = Object.entries(taxonomy)
    .map(([d, cats]) => [d, (Array.isArray(cats) ? cats : []).filter((s) => !query || name(s).toLowerCase().includes(query))])
    .filter(([, cats]) => cats.length);
  const popular = POPULAR.filter((s) => all.has(s));

  return (
    <div className="mph-page svc-page">
      <button className="mph-back" onClick={() => safeGoBack(navigate)}>
        <ArrowLeft size={18} /> {t('common.back')}
      </button>
      <h2 className="mph-subtitle">{t('marketplace.services.catsTitle', 'Xizmatlar')}</h2>

      <label className="svc-search">
        <Search size={18} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={T('Xizmat yoki ustani qidiring...')} />
      </label>

      {loading ? <div className="mph-loading"><LoaderCircle className="spin" /> {T('Yuklanmoqda...')}</div> : (
        <>
          {!query && popular.length > 0 && (
            <section>
              <h3 className="svc-h">{T('Sizga qanday xizmat kerak?')}</h3>
              <div className="svc-pop">
                {all.has('bir-soatga-usta') && (
                  <button className="svc-urgent" onClick={() => go('bir-soatga-usta')}>
                    <b>{T('Zudlik bilan usta kerakmi?')}</b>
                    <small>{T('Bir soat ichida usta chaqiring')}</small>
                    <img src={urgent} alt="" loading="lazy" />
                  </button>
                )}
                {popular.map((s) => (
                  <button key={s} className="svc-card" onClick={() => go(s)}>
                    <span>{name(s)}</span>
                    <img src={ICONS[s]} alt="" loading="lazy" />
                  </button>
                ))}
              </div>
            </section>
          )}

          {groups.map(([direction, cats]) => (
            <section key={direction}>
              <h3 className="svc-h">{t(`svc.dir.${direction}`, formatSlug(direction))}</h3>
              <div className="svc-list">
                {cats.map((s) => (
                  <button key={s} className="svc-row" onClick={() => go(s)}>
                    {ICONS[s] ? <img src={ICONS[s]} alt="" loading="lazy" /> : <BriefcaseBusiness size={22} />}
                    <span>{name(s)}</span>
                  </button>
                ))}
              </div>
            </section>
          ))}
          {!groups.length && <p>{t('marketplace.services.empty', 'Xizmat kategoriyalari yuklanmadi.')}</p>}
        </>
      )}
    </div>
  );
}
