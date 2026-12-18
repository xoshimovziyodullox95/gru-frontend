import { useEffect, useState } from 'react';
import { get, patch } from '../../api';
import { useApp, useMoney } from '../../store';
import { Chips, DistrictSelect, Field, Loader, PageHead, useAction } from '../../components/ui';
import I from '../../components/Icon';
import { Switch } from '../Settings';

export default function CompanySettings() {
  const { t, meta, lang, refresh, me } = useApp();
  const owner = me.role === 'owner';
  const money = useMoney();
  const [c, setC] = useState(null);
  const [busy, run] = useAction();
  useEffect(() => { get('/company').then((d) => setC(d.company)); }, []);
  if (!c) return <Loader />;
  const set = (k, v) => setC({ ...c, [k]: v });
  const setRule = (i, k, v) => set('deliveryRules', c.deliveryRules.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  const setMin = (i, k, v) => set('minOrders', c.minOrders.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  const num = (v) => v.replace(/\D/g, '');

  const save = () => run(async () => {
    // Menejer kompaniya profilini o'zgartira olmaydi — faqat qoidalarni yuboramiz
    const body = owner ? c : { deliveryRules: c.deliveryRules, minOrders: c.minOrders, nasiya: c.nasiya, paused: c.paused, pauseNote: c.pauseNote };
    const { company } = await patch('/company', body);
    setC(company);
    await refresh();
  }, t('saved'));

  return (
    <div className="page">
      <PageHead title={t('settings_title')} />
      <div className={`card form${c.paused ? ' card--warn' : ''}`}>
        <div className="row between gap">
          <div className="grow"><h4 style={{ marginBottom: 2 }}><I n="store" /> {t('pause_title')}</h4><small className="muted">{c.paused ? t('paused_badge') : t('pause_sub')}</small></div>
          <Switch on={!c.paused} onChange={(v) => set('paused', !v)} label={t('pause_title')} />
        </div>
        {c.paused && <Field label={t('pause_note')}><input value={c.pauseNote || ''} onChange={(e) => set('pauseNote', e.target.value)} /></Field>}
      </div>

      <div className="card form">
        <h4><I n="building" /> {t('company_profile')}</h4>
        {!owner && <div className="alert alert--info small"><I n="info" /><div>{t('owner_only_hint')}</div></div>}
        <fieldset disabled={!owner} style={{ border: 0, padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 12, opacity: owner ? 1 : 0.6 }}>
        <Field label={t('company_name')}><input value={c.name} onChange={(e) => set('name', e.target.value)} /></Field>
        <Field label={t('phone')}><input value={c.phone} onChange={(e) => set('phone', e.target.value)} /></Field>
        <Field label={t('about')}><textarea rows={2} value={c.about} onChange={(e) => set('about', e.target.value)} /></Field>
        <Field label={t('districts_served')}>
          <Chips multi value={c.districts} onChange={(v) => set('districts', v)} options={meta.districts.map((d) => ({ value: d, label: d }))} />
        </Field>
        <Field label={t('categories')}>
          <Chips multi value={c.categories} onChange={(v) => set('categories', v)} options={meta.categories.map((x) => ({ value: x.id, label: x[lang] || x.uz }))} />
        </Field>
        </fieldset>
      </div>

      <div className="card form">
        <h4><I n="truck" /> {t('delivery_rules')}</h4>
        <small className="muted">{t('delivery_rules_hint')}</small>
        {c.deliveryRules.map((r, i) => (
          // eslint-disable-next-line react/no-array-index-key
          <div key={i} className="row gap">
            <input className="qty-input" inputMode="numeric" value={r.minQty} onChange={(e) => setRule(i, 'minQty', num(e.target.value))} />
            <span className="small">{t('rule_from')} →</span>
            <input className="qty-input" inputMode="numeric" value={r.days} onChange={(e) => setRule(i, 'days', num(e.target.value))} />
            <span className="small grow">{t('rule_days')}</span>
            <button type="button" className="icon-btn" onClick={() => set('deliveryRules', c.deliveryRules.filter((_, j) => j !== i))}>×</button>
          </div>
        ))}
        <button type="button" className="btn btn--sm" onClick={() => set('deliveryRules', [...c.deliveryRules, { minQty: '', days: '' }])}>+ {t('add')}</button>
      </div>

      <div className="card form">
        <h4><I n="package" /> {t('min_orders')}</h4>
        <small className="muted">{t('min_orders_hint')}</small>
        {c.minOrders.map((m, i) => (
          // eslint-disable-next-line react/no-array-index-key
          <div key={i} className="min-row">
            <DistrictSelect allowEmpty value={m.district} onChange={(v) => setMin(i, 'district', v)} />
            <input inputMode="numeric" placeholder={t('min_qty_short')} value={m.minQty} onChange={(e) => setMin(i, 'minQty', num(e.target.value))} />
            <input inputMode="numeric" placeholder={t('min_amount_short')} value={m.minAmount} onChange={(e) => setMin(i, 'minAmount', num(e.target.value))} />
            <button type="button" className="icon-btn" onClick={() => set('minOrders', c.minOrders.filter((_, j) => j !== i))}>×</button>
          </div>
        ))}
        <button type="button" className="btn btn--sm" onClick={() => set('minOrders', [...c.minOrders, { district: '', minQty: '', minAmount: '' }])}>+ {t('add')}</button>
      </div>

      <div className="card form">
        <h4><I n="card" /> {t('nasiya_settings')}</h4>
        <label className="check"><input type="checkbox" checked={c.nasiya.enabled} onChange={(e) => set('nasiya', { ...c.nasiya, enabled: e.target.checked })} /> {t('nasiya_enabled')}</label>
        {c.nasiya.enabled && (
          <div className="grid2">
            <Field label={t('default_limit')} hint={money(c.nasiya.defaultLimit)}><input inputMode="numeric" value={c.nasiya.defaultLimit} onChange={(e) => set('nasiya', { ...c.nasiya, defaultLimit: num(e.target.value) })} /></Field>
            <Field label={t('nasiya_days')}><input inputMode="numeric" value={c.nasiya.days} onChange={(e) => set('nasiya', { ...c.nasiya, days: num(e.target.value) })} /></Field>
          </div>
        )}
      </div>
      <button type="button" className="btn btn--primary btn--block" disabled={busy} onClick={save}>{t('save')}</button>
    </div>
  );
}
