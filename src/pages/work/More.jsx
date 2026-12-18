import { Link } from 'react-router-dom';
import { useApp } from '../../store';
import { PageHead } from '../../components/ui';
import I from '../../components/Icon';

export default function More() {
  const { t } = useApp();
  const items = [
    ['/work/returns', 'undo', t('nav_returns')],
    ['/work/products', 'tag', t('nav_products')],
    ['/work/stock', 'warehouse', t('nav_stock')],
    ['/work/team', 'users', t('nav_team')],
    ['/work/settings', 'settings', t('nav_settings')],
    ['/profile', 'user', t('nav_profile')],
    ['/settings', 'sparkles', t('app_settings')],
  ];
  return (
    <div className="page">
      <PageHead title={t('nav_more')} />
      <div className="list">
        {items.map(([to, icon, label]) => (
          <Link key={to} to={to} className="card row between"><span className="row gap"><span className="icon-circle"><I n={icon} size={18} /></span>{label}</span><span className="chev">›</span></Link>
        ))}
      </div>
    </div>
  );
}
