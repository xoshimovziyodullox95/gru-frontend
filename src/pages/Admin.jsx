import { useEffect, useState } from 'react';
import { get, patch } from '../api';
import { useApp, useDate, useMoney } from '../store';
import { Badge, Chips, Field, Loader, PageHead, useAction, useLoad } from '../components/ui';
import I from '../components/Icon';

export default function Admin() {
  const { t } = useApp();
  const money = useMoney();
  const date = useDate();
  const { data, loading, reload } = useLoad(() => get('/admin/overview'), []);
  const [s, setS] = useState(null);
  const [tab, setTab] = useState('companies');
  const [busy, run] = useAction();
  useEffect(() => { if (data) setS(data.settings); }, [data]);

  if (loading && !data) return <Loader />;
  const orderStats = Object.fromEntries((data?.orders || []).map((o) => [o._id, o]));
  const setStatus = (kind, id, status) => run(async () => { await patch(`/admin/${kind}/${id}`, { status }); reload(); }, t('saved'));
  const setSub = (kind, id, status) => run(async () => {
    await patch(`/admin/${kind}/${id}`, { subscription: { status, until: new Date(Date.now() + 30 * 86400000) } });
    reload();
  }, t('saved'));

  return (
    <div className="page">
      <PageHead title={t('admin_title')} />
      <div className="stats">
        <div className="stat"><small>{t('companies')}</small><b>{data.companies.length}</b></div>
        <div className="stat"><small>{t('shops')}</small><b>{data.shops.length}</b></div>
        <div className="stat"><small>{t('st_delivered')}</small><b>{orderStats.delivered?.n || 0}</b><small>{money(orderStats.delivered?.sum || 0)}</small></div>
        <div className="stat"><small>{t('st_short_new')}</small><b>{orderStats.new?.n || 0}</b></div>
      </div>

      {s && (
        <div className="card form">
          <Field label={t('debt_mode')}>
            <select value={s.debtBlockMode} onChange={(e) => setS({ ...s, debtBlockMode: e.target.value })}>
              {['any_debt', 'overdue', 'company'].map((m) => <option key={m} value={m}>{t(`dm_${m}`)}</option>)}
            </select>
          </Field>
          <div className="grid2">
            <Field label={t('shop_price')}><input inputMode="numeric" value={s.shopPrice} onChange={(e) => setS({ ...s, shopPrice: e.target.value })} /></Field>
            <Field label={t('company_price')}><input inputMode="numeric" value={s.companyPrice} onChange={(e) => setS({ ...s, companyPrice: e.target.value })} /></Field>
          </div>
          <Field label={t('trial_days')}><input inputMode="numeric" value={s.trialDays} onChange={(e) => setS({ ...s, trialDays: e.target.value })} /></Field>
          <button type="button" className="btn btn--primary" disabled={busy} onClick={() => run(async () => { await patch('/admin/settings', s); reload(); }, t('saved'))}>{t('save')}</button>
        </div>
      )}

      <Chips value={tab} onChange={setTab} options={[{ value: 'companies', label: t('companies') }, { value: 'shops', label: t('shops') }]} />
      <div className="list">
        {(tab === 'companies' ? data.companies : data.shops).map((x) => {
          const kind = tab;
          const blocked = x.status === 'blocked';
          return (
            <div key={x._id} className="card">
              <div className="row between">
                <b><I n={tab === 'companies' ? 'building' : 'store'} /> {x.name}</b>
                <Badge color={blocked ? 'red' : x.status === 'pending' ? 'amber' : 'green'}>{t(`st_${x.status}`)}</Badge>
              </div>
              <div className="small muted">{x.phone} · {tab === 'companies' ? (x.districts || []).join(', ') : `${x.district}, ${x.address}`}</div>
              {x.subscription && (
                <div className="small"><I n="star" /> {t(`sub_${x.subscription.status}`, { d: date(x.subscription.until) })} · {x.subscription.price ? money(x.subscription.price) : t('sub_free')}</div>
              )}
              <div className="row gap wrap">
                <button type="button" className={`btn btn--sm ${blocked ? '' : 'btn--danger'}`} disabled={busy} onClick={() => setStatus(kind, x._id, blocked ? 'active' : 'blocked')}>{blocked ? t('unblock') : t('block')}</button>
                {x.subscription && x.subscription.status !== 'active' && (
                  <button type="button" className="btn btn--sm" disabled={busy} onClick={() => setSub(kind, x._id, 'active')}><I n="star" /> +30</button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
