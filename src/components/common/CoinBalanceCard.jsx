import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Coins } from 'lucide-react';
import api from '../services/api';
import { T } from '../utils/T';

// Profil: foydalanuvchining g'ildirakdan yig'gan coinlari
export default function CoinBalanceCard() {
  const [coins, setCoins] = useState(null);
  useEffect(() => {
    let alive = true;
    api.get('/wheel').then((r) => alive && setCoins(r.data.coins || 0)).catch(() => {});
    return () => { alive = false; };
  }, []);
  return (
    <section className="pf-biz-cta">
      <span className="pf-biz-cta__icon"><Coins size={20} /></span>
      <div className="pf-biz-cta__text">
        <strong>{T('Mening coinlarim')}: {coins ?? '—'}</strong>
        <small>{T('G‘ildirakdan yig‘ilgan coinlar va ularning tarixi')}</small>
      </div>
      <Link to="/wheel?coins=1" className="pf-biz-cta__btn">{T('Ko‘rish')}</Link>
    </section>
  );
}
