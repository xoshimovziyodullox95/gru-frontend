import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight } from 'lucide-react';
import { T } from '../utils/T';
import { SERVICE_ICONS, POPULAR_SERVICES } from '../utils/serviceImages';
import '../../styles/serviceCats.css';

const label = (slug) => slug.replace(/[-_]+/g, ' ').replace(/^./, (c) => c.toUpperCase());

// Bosh sahifadagi tezkor xizmatlar qatori (3D ikonkalar)
export default function HomeServiceStrip() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  return (
    <section className="svc-strip">
      <header>
        <h2>{T('Sizga qanday xizmat kerak?')}</h2>
        <button type="button" onClick={() => navigate('/marketplace/services')}>{T('Barchasi')} <ArrowRight size={15} /></button>
      </header>
      <div className="svc-strip__row">
        {POPULAR_SERVICES.map((s) => (
          <button key={s} type="button" onClick={() => navigate(`/marketplace/services/${s}`)}>
            <img src={SERVICE_ICONS[s]} alt="" loading="lazy" />
            <span>{t(`svc.cat.${s}`, label(s))}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
