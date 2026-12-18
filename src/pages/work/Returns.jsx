import { useState } from 'react';
import { Link } from 'react-router-dom';
import { get, post } from '../../api';
import { useApp, useDate, useMoney } from '../../store';
import { Badge, Chips, Empty, ErrorBox, Loader, PageHead, Phone, useAction, useLoad } from '../../components/ui';
import I from '../../components/Icon';

export default function WorkReturns() {
  const { t } = useApp();
  const money = useMoney();
  const date = useDate();
  const [tab, setTab] = useState('requested');
  const [notes, setNotes] = useState({});
  const [busy, run] = useAction();
  const { data, loading, error, reload } = useLoad(() => get('/work/returns', { status: tab === 'all' ? '' : tab }), [tab]);
  const act = (r, action) => run(async () => { await post(`/work/returns/${r._id}/${action}`, { note: notes[r._id] || '' }); reload(); }, t('saved'));

  return (
    <div className="page">
      <PageHead back title={t('returns_title')} />
      <Chips value={tab} onChange={setTab} options={[{ value: 'requested', label: t('r_requested') }, { value: 'accepted', label: t('r_accepted') }, { value: 'rejected', label: t('r_rejected') }, { value: 'all', label: t('tab_all') }]} />
      <ErrorBox error={error} onRetry={reload} />
      {loading ? <Loader /> : !data?.returns?.length ? <Empty icon="undo" /> : (
        <div className="list">
          {data.returns.map((r) => (
            <div key={r._id} className="card">
              <div className="row between">
                <b><I n="store" /> {r.shopId?.name}</b>
                <Badge color={r.status === 'accepted' ? 'green' : r.status === 'rejected' ? 'red' : 'amber'}>{t(`r_${r.status}`)}</Badge>
              </div>
              <div className="row between small muted"><span><I n="pin" /> {r.district} · <Link to={`/work/orders/${r.orderId}`}>{t('order_n', { n: r.orderNumber })}</Link> · {date(r.createdAt, true)}</span><Phone phone={r.shopId?.phone} /></div>
              <div><b>{t(`r_${r.reason}`)}</b></div>
              <div className="small">{r.items.map((i) => `${i.name} × ${i.qty}`).join(', ')}{r.amount ? ` · ${money(r.amount)}` : ''}</div>
              {r.comment && <div className="small muted"><I n="chat" /> {r.comment}</div>}
              {r.agentNote && <div className="small muted">{t('agent_note')}: {r.agentNote}</div>}
              {r.status === 'requested' && (
                <>
                  <input placeholder={t('comment')} value={notes[r._id] || ''} onChange={(e) => setNotes({ ...notes, [r._id]: e.target.value })} />
                  <div className="row gap">
                    <button type="button" className="btn btn--primary grow" disabled={busy} onClick={() => act(r, 'accept')}><I n="check" /> {t('accept')}</button>
                    <button type="button" className="btn btn--danger" disabled={busy} onClick={() => act(r, 'reject')}>{t('reject')}</button>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
