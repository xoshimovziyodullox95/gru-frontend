import { useState } from 'react';
import { Link } from 'react-router-dom';
import { get, post } from '../../api';
import { useApp, useDate, useMoney } from '../../store';
import { Badge, Chips, Empty, ErrorBox, Field, Loader, Modal, PageHead, Phone, useAction, useLoad } from '../../components/ui';
import I from '../../components/Icon';

function PayModal({ debt, onClose, onDone }) {
  const { t } = useApp();
  const money = useMoney();
  const left = debt.amount - debt.paidAmount - debt.returnedAmount;
  const [amount, setAmount] = useState(String(left));
  const [method, setMethod] = useState('cash');
  const [note, setNote] = useState('');
  const [busy, run] = useAction();
  return (
    <Modal title={t('receive_payment')} onClose={onClose} footer={(
      <button type="button" className="btn btn--primary btn--block" disabled={busy || !Number(amount)} onClick={() => run(async () => { await post(`/work/debts/${debt._id}/pay`, { amount: Number(amount), method, note }); onDone(); }, t('saved'))}>{t('confirm')} · {money(Number(amount) || 0)}</button>
    )}>
      <div className="kv"><span><I n="store" /> {debt.shopId?.name}</span><b>{t('debt_left', { sum: money(left) })}</b></div>
      <Field label={t('amount')}>
        <div className="row gap">
          <input className="grow" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))} />
          <button type="button" className="btn btn--sm" onClick={() => setAmount(String(left))}>{t('pay_full')}</button>
        </div>
      </Field>
      <Field label={t('method')}>
        <select value={method} onChange={(e) => setMethod(e.target.value)}>
          <option value="cash">{t('pay_cash')}</option>
          <option value="transfer">{t('pay_transfer')}</option>
        </select>
      </Field>
      <Field label={t('comment')}><input value={note} onChange={(e) => setNote(e.target.value)} /></Field>
    </Modal>
  );
}

export default function WorkDebts() {
  const { t } = useApp();
  const money = useMoney();
  const date = useDate();
  const [tab, setTab] = useState('open');
  const [paying, setPaying] = useState(null);
  const { data, loading, error, reload } = useLoad(() => get('/work/debts', { status: tab === 'all' ? '' : tab }), [tab]);
  const debts = data?.debts || [];
  const total = debts.filter((d) => d.status === 'open').reduce((s, d) => s + d.amount - d.paidAmount - d.returnedAmount, 0);

  return (
    <div className="page">
      <PageHead title={t('nav_debts')} />
      <Chips value={tab} onChange={setTab} options={[{ value: 'open', label: t('debt_open') }, { value: 'closed', label: t('debt_closed') }, { value: 'all', label: t('tab_all') }]} />
      {tab !== 'closed' && <div className="card stat-big"><small>{t('w_debts')}</small><b>{money(total)}</b></div>}
      <ErrorBox error={error} onRetry={reload} />
      {loading ? <Loader /> : !debts.length ? <Empty icon="check" /> : (
        <div className="list">
          {debts.map((d) => {
            const left = d.amount - d.paidAmount - d.returnedAmount;
            const overdue = d.status === 'open' && d.dueDate && new Date(d.dueDate) < new Date();
            return (
              <div key={d._id} className={`card ${overdue ? 'card--danger' : ''}`}>
                <div className="row between">
                  <b><I n="store" /> {d.shopId?.name}</b>
                  {d.status === 'closed' ? <Badge color="green">{t('debt_closed')}</Badge> : overdue ? <Badge color="red">{t('overdue')}</Badge> : <Badge color="amber">{t('debt_open')}</Badge>}
                </div>
                <div className="row between small muted"><span><I n="pin" /> {d.shopId?.district} · <Link to={`/work/orders/${d.orderId}`}>{t('order_n', { n: d.orderNumber })}</Link></span><Phone phone={d.shopId?.phone} /></div>
                <div className="kv small"><span>{t('total')}: {money(d.amount)}</span><span>{t('debt_due', { d: date(d.dueDate) })}</span></div>
                {d.status === 'open' && (
                  <div className="row between">
                    <b className={overdue ? 'red' : ''}>{t('debt_left', { sum: money(left) })}</b>
                    <button type="button" className="btn btn--primary btn--sm" onClick={() => setPaying(d)}><I n="cash" /> {t('receive_payment')}</button>
                  </div>
                )}
                {d.payments?.length > 0 && (
                  <details className="small">
                    <summary>{t('payments')} ({d.payments.length})</summary>
                    {d.payments.map((p, i) => (
                      // eslint-disable-next-line react/no-array-index-key
                      <div key={i} className="kv"><span>{date(p.at, true)} · {p.byName} · {t(`pay_${p.method}`)}</span><span>{money(p.amount)}</span></div>
                    ))}
                  </details>
                )}
              </div>
            );
          })}
        </div>
      )}
      {paying && <PayModal debt={paying} onClose={() => setPaying(null)} onDone={() => { setPaying(null); reload(); }} />}
    </div>
  );
}
