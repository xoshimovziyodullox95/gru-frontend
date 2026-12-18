import { useSearchParams } from 'react-router-dom';
import { get } from '../../api';
import { useApp } from '../../store';
import { Chips, DistrictSelect, Empty, ErrorBox, Loader, PageHead, useLoad } from '../../components/ui';
import { OrderRow } from '../shop/Orders';
import I from '../../components/Icon';

const TAB_QUERY = {
  new: { status: 'new' },
  active: { status: 'active' },
  mine: { status: 'active', mine: '1' },
  delivered: { status: 'delivered' },
  all: {},
};

export default function WorkOrders() {
  const { t, me } = useApp();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') || 'new';
  const district = params.get('district') || '';
  const { data, loading, error, reload } = useLoad(() => get('/work/orders', { ...TAB_QUERY[tab], district }), [tab, district]);
  const set = (k, v) => { const p = new URLSearchParams(params); if (v) p.set(k, v); else p.delete(k); setParams(p, { replace: true }); };

  const tabs = [
    { value: 'new', label: `🆕 ${t('tab_new')}` },
    { value: 'active', label: t('tab_active') },
    ...(me.role === 'agent' ? [{ value: 'mine', label: t('tab_mine') }] : []),
    { value: 'delivered', label: t('tab_delivered') },
    { value: 'all', label: t('tab_all') },
  ];

  return (
    <div className="page">
      <PageHead title={t('nav_orders')} right={<button type="button" className="icon-btn" onClick={reload} aria-label="refresh"><I n="repeat" size={18} /></button>} />
      <Chips value={tab} onChange={(v) => set('tab', v)} options={tabs} />
      <div className="filters"><DistrictSelect allowEmpty value={district} onChange={(v) => set('district', v)} /></div>
      <ErrorBox error={error} onRetry={reload} />
      {loading ? <Loader /> : data?.orders?.length ? (
        <div className="list">{data.orders.map((o) => <OrderRow key={o._id} order={o} to={`/work/orders/${o._id}`} showShop />)}</div>
      ) : <Empty icon="package" />}
    </div>
  );
}
