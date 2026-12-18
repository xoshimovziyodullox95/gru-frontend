import { useState } from 'react';
import { get, patch } from '../../api';
import { useApp, useDate, useMoney } from '../../store';
import { Badge, DistrictSelect, Empty, ErrorBox, Field, Loader, Modal, PageHead, Phone, useAction, useLoad } from '../../components/ui';
import I from '../../components/Icon';

export default function WorkShops() {
  const { t, me } = useApp();
  const money = useMoney();
  const date = useDate();
  const [district, setDistrict] = useState('');
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState(null);
  const [limit, setLimit] = useState('');
  const [busy, run] = useAction();
  const { data, loading, error, reload } = useLoad(() => get('/work/shops'), []);
  const manage = me.role !== 'agent';
  const shops = (data?.shops || []).filter((s) => (!district || s.district === district) && (!q || s.name.toLowerCase().includes(q.toLowerCase())));

  return (
    <div className="page">
      <PageHead title={t('shops_title')} />
      <div className="filters">
        <input placeholder={t('search')} value={q} onChange={(e) => setQ(e.target.value)} />
        <DistrictSelect allowEmpty value={district} onChange={setDistrict} />
      </div>
      <ErrorBox error={error} onRetry={reload} />
      {loading ? <Loader /> : !shops.length ? <Empty icon="store" /> : (
        <div className="list">
          {shops.map((s) => (
            <div key={s._id} className={`card ${s.overdue ? 'card--danger' : ''}`}>
              <div className="row between">
                <b><I n="store" /> {s.name}</b>
                {s.debt > 0 ? <Badge color={s.overdue ? 'red' : 'amber'}><I n="card" /> {money(s.debt)}</Badge> : null}
              </div>
              <div className="row between small muted"><span><I n="pin" /> {s.district}, {s.address}</span><Phone phone={s.phone} /></div>
              <div className="kv small"><span>{t('orders_count', { n: s.orders })}</span><span>{t('turnover')}: {money(s.turnover)}</span></div>
              {s.lastOrder && <div className="kv small"><span>{t('last_order')}</span><span>{date(s.lastOrder)}</span></div>}
              <div className="kv small">
                <span>{t('credit_limit')}: <b>{money(s.creditLimit)}</b></span>
                {manage && <button type="button" className="link small" onClick={() => { setEditing(s); setLimit(String(s.creditLimit)); }}>{t('set_limit')}</button>}
              </div>
            </div>
          ))}
        </div>
      )}
      {editing && (
        <Modal title={`${t('credit_limit')} — ${editing.name}`} onClose={() => setEditing(null)} footer={(
          <button type="button" className="btn btn--primary btn--block" disabled={busy} onClick={() => run(async () => { await patch(`/work/shops/${editing._id}/limit`, { limit: Number(limit) }); setEditing(null); reload(); }, t('saved'))}>{t('save')}</button>
        )}>
          <Field label={t('credit_limit')}><input inputMode="numeric" value={limit} onChange={(e) => setLimit(e.target.value.replace(/\D/g, ''))} /></Field>
          <small className="muted">{money(Number(limit) || 0)}</small>
        </Modal>
      )}
    </div>
  );
}
