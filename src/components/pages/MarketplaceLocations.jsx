import { safeGoBack } from '../utils/navigation.js';
// src/components/pages/MarketplaceLocations.jsx
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useScrollRestore } from '../hooks/useUrlState';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, MapPin } from 'lucide-react';
import { getLocations } from '../services/locations';
import UniversalCard from './UniversalCard';
import EmptyState from '../common/EmptyState';
import { T } from '../utils/T';
import '../../styles/marketplaceHub.css';

export default function MarketplaceLocations() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  useScrollRestore(!loading);

  useEffect(() => {
    getLocations({ limit: 200 })
      .then(res => setLocations(res.data || []))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="mph-loading">{t('common.loading')}</div>;
  }

  return (
    <div className="mph-page">
      <button className="mph-back" onClick={() => safeGoBack(navigate)}>
        <ArrowLeft size={18} /> {t('common.back')}
      </button>
      <h2 className="mph-subtitle">{t('common.locationsTitle')}</h2>
      {locations.length === 0 && (
        <EmptyState
          icon={MapPin}
          title={T('Hozircha joy e’loni yo‘q')}
          text={T('Ijaraga joyingiz bo‘lsa, birinchi bo‘lib joylang.')}
          actionLabel={T('Joy qo‘shish')}
          onAction={() => navigate('/add-location')}
        />
      )}
      <div className="uc-grid">
        {locations.map(loc => (
          <UniversalCard
            key={loc._id}
            id={loc._id}
            type="location"
            title={loc.title}
            image={loc.images?.[0] || '/images/zumo-placeholder.svg'}
            price={loc.price_range}
            currency={loc.currency}
            link={`/location/${loc._id}`}
          />
        ))}
      </div>
    </div>
  );
}