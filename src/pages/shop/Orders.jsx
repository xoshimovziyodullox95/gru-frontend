import { useState } from 'react';
import { Link } from 'react-router-dom';
import { get } from '../../api';
import { useApp, useDate, useMoney } from '../../store';
import { Chips, Empty, ErrorBox, Loader, OrderStatus, PageHead, useLoad } from '../../components/ui';
import I from '../../components/Icon';

export function OrderRow({ order, to, showShop }) {
  const { t } = useApp();
  const money = useMoney();
  const date = useDate();
  return (
    <Link to={to} className="card order-row">
      <div className="row between">
        <b>{t('order_n', { n: order.number })}</b>
        <OrderStatus status={order.status} />
      </div>
      <div className="small muted">
        {showShop ? <><I n="store" size={14} /> {order.shopId?.name || ''} · {order.district}</> : <><I n="building" size={14} /> {order.companyId?.name || ''}</>}
        {' · '}{date(order.createdAt, true)}
      </div>
      <div className="row between small">
        <span>{order.items.length} × · {order.totalQty} {t('pcs')} · {t(`pay_${order.paymentMethod}`)}</span>
        <b>{money(order.total)}</b>
      </div>
      {order.deliveryDate && ['accepted', 'on_way'].includes(order.status) && (
        <div className="small blue"><I n="truck" /> {t('delivery_date')}: {date(order.deliveryDate)}{order.agentName ? ` · ${order.agentName}` : ''}</div>
      )}
    </Link>
  );
}

export default function MyOrders() {
  const { t } = useApp();
  const [tab, setTab] = useState('active');
  const { data, loading, error, reload } = useLoad(() => get('/orders/my'), []);
  const orders = (data?.orders || []).filter((o) => {
    if (tab === 'active') return ['new', 'accepted', 'on_way'].includes(o.status);
    if (tab === 'delivered') return o.status === 'delivered';
    return true;
  });
  return (
    <div className="page">
      <PageHead title={t('orders_title')} right={<Link to="/returns" className="link small"><I n="undo" /> {t('nav_returns')}</Link>} />
      <Chips value={tab} onChange={setTab} options={[
        { value: 'active', label: t('tab_active') },
        { value: 'delivered', label: t('tab_delivered') },
        { value: 'all', label: t('tab_all') },
      ]} />
      <ErrorBox error={error} onRetry={reload} />
      {loading ? <Loader /> : orders.length ? (
        <div className="list">{orders.map((o) => <OrderRow key={o._id} order={o} to={`/orders/${o._id}`} />)}</div>
      ) : <Empty icon="package" />}
    </div>
  );
}
