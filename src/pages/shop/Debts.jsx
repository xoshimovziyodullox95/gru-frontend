import { Link } from 'react-router-dom';
import { get } from '../../api';
import { useApp, useDate, useMoney } from '../../store';
import { Badge, Empty, ErrorBox, Loader, PageHead, Phone, useLoad } from '../../components/ui';
import I from '../../components/Icon';

export default function MyDebts() {
  const { t } = useApp();
  const money = useMoney();
  const date = useDate();
  const { data, loading, error, reload } = useLoad(() => get('/debts/my'), []);
  if (loading && !data) return <Loader />;
  const status = data?.status;
  const debts = data?.debts || [];
  const ruleKey = status?.mode === 'overdue' ? 'debt_rule_overdue' : status?.mode === 'company' ? 'debt_rule_company' : 'debt_rule_any';

  return (
    <div className="page">
      <PageHead back title={t('debts_title')} />
      <ErrorBox error={error} onRetry={reload} />
      <div className={`card stat-big ${status?.blocked ? 'card--danger' : ''}`}>
        <small>{t('debt_total')}</small>
        <b>{money(status?.total || 0)}</b>
        {status?.blocked && <div className="small"><I n="ban" /> {t('debt_blocked_banner')}</div>}
      </div>
      <div className="small muted pad-x"><I n="info" /> {t(ruleKey)}</div>
      {!debts.length ? <Empty icon="check" /> : (
        <div className="list">
          {debts.map((d) => {
            const left = d.amount - d.paidAmount - d.returnedAmount;
            const overdue = d.status === 'open' && d.dueDate && new Date(d.dueDate) < new Date();
            return (
              <div key={d._id} className={`card ${overdue ? 'card--danger' : ''}`}>
                <div className="row between">
                  <Link to={`/orders/${d.orderId}`}><b>{t('order_n', { n: d.orderNumber })}</b></Link>
                  {d.status === 'closed' ? <Badge color="green">{t('debt_closed')}</Badge> : overdue ? <Badge color="red">{t('overdue')}</Badge> : <Badge color="amber">{t('debt_open')}</Badge>}
                </div>
                <div className="row between small"><span><I n="building" /> {d.companyId?.name}</span><Phone phone={d.companyId?.phone} /></div>
                <div className="kv small"><span>{t('total')}</span><span>{money(d.amount)}</span></div>
                {d.paidAmount > 0 && <div className="kv small green"><span>{t('debt_paid', { sum: '' })}</span><span>{money(d.paidAmount)}</span></div>}
                {d.returnedAmount > 0 && <div className="kv small"><span>{t('debt_returned', { sum: '' })}</span><span>{money(d.returnedAmount)}</span></div>}
                {d.status === 'open' && <div className="kv"><span>{t('debt_due', { d: date(d.dueDate) })}</span><b className={overdue ? 'red' : ''}>{t('debt_left', { sum: money(left) })}</b></div>}
                {d.payments?.length > 0 && (
                  <details className="small">
                    <summary>{t('payments')} ({d.payments.length})</summary>
                    {d.payments.map((p, i) => (
                      // eslint-disable-next-line react/no-array-index-key
                      <div key={i} className="kv"><span>{date(p.at, true)} · {p.byName}</span><span>{money(p.amount)}</span></div>
                    ))}
                  </details>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
