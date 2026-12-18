import { Link } from 'react-router-dom';
import { get } from '../../api';
import { useApp, useDate, useMoney } from '../../store';
import { Badge, Empty, ErrorBox, Loader, PageHead, useLoad } from '../../components/ui';
import I from '../../components/Icon';

export default function MyReturns() {
  const { t } = useApp();
  const money = useMoney();
  const date = useDate();
  const { data, loading, error, reload } = useLoad(() => get('/returns/my'), []);
  if (loading && !data) return <Loader />;
  const list = data?.returns || [];
  return (
    <div className="page">
      <PageHead back title={t('returns_title')} />
      <ErrorBox error={error} onRetry={reload} />
      <div className="small muted pad-x"><I n="info" /> {t('return_request')}: {t('nav_orders')} → {t('st_delivered')} → <I n="undo" /></div>
      {!list.length ? <Empty icon="undo" /> : (
        <div className="list">
          {list.map((r) => (
            <Link key={r._id} to={`/orders/${r.orderId}`} className="card">
              <div className="row between">
                <b>{t('order_n', { n: r.orderNumber })} · {t(`r_${r.reason}`)}</b>
                <Badge color={r.status === 'accepted' ? 'green' : r.status === 'rejected' ? 'red' : 'amber'}>{t(`r_${r.status}`)}</Badge>
              </div>
              <div className="small muted"><I n="building" /> {r.companyId?.name} · {date(r.createdAt, true)}</div>
              <div className="small">{r.items.map((i) => `${i.name} × ${i.qty}`).join(', ')}{r.amount ? ` · ${money(r.amount)}` : ''}</div>
              {r.agentNote && <div className="small muted">{t('agent_note')}: {r.agentNote}</div>}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
