import { Link } from 'react-router-dom';
import { get } from '../../api';
import { useApp, useMoney } from '../../store';
import { Badge, CountUp, Loader, PageHead, useLoad } from '../../components/ui';
import { OrderRow } from '../shop/Orders';
import { SubscriptionCard } from '../Profile';
import I from '../../components/Icon';

export default function Dashboard() {
  const { t, me } = useApp();
  const money = useMoney();
  const { data, loading } = useLoad(async () => {
    const [stats, orders, company] = await Promise.all([get('/company/stats'), get('/work/orders', { status: 'new' }), get('/company')]);
    return { stats, orders: orders.orders, company };
  }, []);
  if (loading && !data) return <Loader />;
  const { stats } = data;
  const maxDistrict = Math.max(1, ...stats.byDistrict.map((d) => d.sum));
  const membership = me.memberships.find((m) => m.company._id === me.company?._id) || me.memberships[0];

  return (
    <div className="page">
      <PageHead title={me.company?.name} right={<Badge color="blue">{t(`role_${me.role}`)}</Badge>} />
      {me.role === 'agent' && <div className="small muted pad-x"><I n="pin" /> {t('w_my_districts', { d: (membership?.districts || []).join(', ') })}</div>}
      <div className="stats">
        <Link to="/work/orders?tab=new" className="stat stat--blue"><span className="stat__icon"><I n="bell" size={18} /></span><small>{t('w_new_orders')}</small><b><CountUp value={stats.newCount} /></b></Link>
        <Link to="/work/orders?tab=active" className="stat"><span className="stat__icon"><I n="truck" size={18} /></span><small>{t('w_active')}</small><b><CountUp value={stats.activeCount} /></b></Link>
        <div className="stat"><span className="stat__icon"><I n="orders" size={18} /></span><small>{t('w_today')}</small><b><CountUp value={stats.todayOrders} /></b></div>
        <div className="stat stat--green"><span className="stat__icon"><I n="chart" size={18} /></span><small>{t('w_month_revenue')}</small><b><CountUp value={stats.month.revenue} format={money} /></b><small>{t('orders_count', { n: stats.month.orders })}</small></div>
        <Link to="/work/debts" className={`stat ${stats.debts.overdueCount ? 'stat--red' : ''}`}>
          <span className="stat__icon"><I n="card" size={18} /></span><small>{t('w_debts')}</small><b><CountUp value={stats.debts.sum} format={money} /></b>
          {stats.debts.overdueCount > 0 && <small>{t('w_overdue', { n: stats.debts.overdueCount, sum: money(stats.debts.overdueSum) })}</small>}
        </Link>
        <Link to="/work/returns" className="stat"><span className="stat__icon"><I n="undo" size={18} /></span><small>{t('w_returns')}</small><b>{stats.pendingReturns}</b></Link>
      </div>

      {data.orders.length > 0 && (
        <section>
          <div className="section-head"><h3><I n="bell" /> {t('w_new_orders')}</h3><Link to="/work/orders">{t('see_all')}</Link></div>
          <div className="list">{data.orders.slice(0, 5).map((o) => <OrderRow key={o._id} order={o} to={`/work/orders/${o._id}`} showShop />)}</div>
        </section>
      )}

      {stats.byDistrict.length > 0 && (
        <div className="card">
          <h4><I n="pin" /> {t('w_by_district')}</h4>
          {stats.byDistrict.map((d) => (
            <div key={d._id} className="bar-row">
              <span>{d._id}</span>
              <div className="bar"><div style={{ width: `${(d.sum / maxDistrict) * 100}%` }} /></div>
              <small>{money(d.sum)} · {d.n}</small>
            </div>
          ))}
        </div>
      )}
      {stats.topProducts.length > 0 && (
        <div className="card">
          <h4><I n="trophy" /> {t('w_top_products')}</h4>
          {stats.topProducts.map((p) => (
            <div key={p._id} className="kv small"><span>{p._id}</span><span>{p.qty} · {money(p.sum)}</span></div>
          ))}
        </div>
      )}
      {me.role !== 'agent' && <SubscriptionCard sub={data.company.subscription} />}
    </div>
  );
}
