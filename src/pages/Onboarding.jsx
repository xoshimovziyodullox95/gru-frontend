import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { post } from '../api';
import { useApp } from '../store';
import { Chips, DistrictSelect, Field, useAction } from '../components/ui';
import { LangSwitch } from './Login';
import I from '../components/Icon';
import { LocationField } from '../components/MapPicker';

export default function Onboarding() {
  const { t, me, meta, refresh, setMode, logout, lang } = useApp();
  const nav = useNavigate();
  const [kind, setKind] = useState('');
  const [busy, run] = useAction();
  const [shop, setShop] = useState({
    name: '', ownerName: me?.account?.name || '', phone: me?.account?.phone || '', district: '', address: '', landmark: '', type: 'oziq-ovqat',
  });
  const [company, setCompany] = useState({ name: '', phone: me?.account?.phone || '', about: '', districts: [], categories: [] });

  const submitShop = (e) => {
    e.preventDefault();
    run(async () => {
      await post('/shops', shop);
      await refresh();
      setMode('shop');
      nav('/');
    }, t('saved'));
  };
  const submitCompany = (e) => {
    e.preventDefault();
    run(async () => {
      await post('/companies', company);
      await refresh();
      setMode('work');
      nav('/work/settings');
    }, t('saved'));
  };

  return (
    <div className="login">
      <div className="login__hero login__hero--small">
        <img src={`${import.meta.env.BASE_URL}logo.jpg`} alt="" />
        <h1>{t('onb_title')}</h1>
        <LangSwitch />
      </div>
      <div className="login__body">
        {!kind && (
          <>
            <button type="button" className="choice" onClick={() => setKind('shop')}>
              <span><I n="store" /></span><div><b>{t('onb_shop')}</b><small>{t('onb_shop_sub')}</small></div>
            </button>
            <button type="button" className="choice" onClick={() => setKind('company')}>
              <span><I n="building" /></span><div><b>{t('onb_company')}</b><small>{t('onb_company_sub')}</small></div>
            </button>
            <div className="alert alert--info"><I n="truck" /> {t('onb_agent_hint')}</div>
            <button type="button" className="link" onClick={logout}>{t('logout')}</button>
          </>
        )}
        {kind === 'shop' && (
          <form className="card form" onSubmit={submitShop}>
            <Field label={t('shop_name')}><input required value={shop.name} onChange={(e) => setShop({ ...shop, name: e.target.value })} /></Field>
            <Field label={t('owner_name')}><input value={shop.ownerName} onChange={(e) => setShop({ ...shop, ownerName: e.target.value })} /></Field>
            <Field label={t('phone')}><input value={shop.phone} inputMode="tel" onChange={(e) => setShop({ ...shop, phone: e.target.value })} /></Field>
            <Field label={t('map_location')}><LocationField shop={shop} setShop={setShop} /></Field>
            <Field label={t('district')}><DistrictSelect value={shop.district} onChange={(v) => setShop({ ...shop, district: v })} /></Field>
            <Field label={t('address')}><input value={shop.address} onChange={(e) => setShop({ ...shop, address: e.target.value })} /></Field>
            <Field label={t('landmark')}><input value={shop.landmark} onChange={(e) => setShop({ ...shop, landmark: e.target.value })} /></Field>
            <div className="row gap">
              <button type="button" className="btn" onClick={() => setKind('')}>{t('back')}</button>
              <button type="submit" className="btn btn--primary grow" disabled={busy || !shop.district}>{t('register')}</button>
            </div>
          </form>
        )}
        {kind === 'company' && (
          <form className="card form" onSubmit={submitCompany}>
            <Field label={t('company_name')}><input required value={company.name} onChange={(e) => setCompany({ ...company, name: e.target.value })} /></Field>
            <Field label={t('phone')}><input value={company.phone} inputMode="tel" onChange={(e) => setCompany({ ...company, phone: e.target.value })} /></Field>
            <Field label={t('about')}><textarea rows={2} value={company.about} onChange={(e) => setCompany({ ...company, about: e.target.value })} /></Field>
            <Field label={t('districts_served')}>
              <Chips multi value={company.districts} onChange={(v) => setCompany({ ...company, districts: v })} options={meta.districts.map((d) => ({ value: d, label: d }))} />
            </Field>
            <Field label={t('categories')}>
              <Chips multi value={company.categories} onChange={(v) => setCompany({ ...company, categories: v })} options={meta.categories.map((c) => ({ value: c.id, label: c[lang] || c.uz }))} />
            </Field>
            <div className="row gap">
              <button type="button" className="btn" onClick={() => setKind('')}>{t('back')}</button>
              <button type="submit" className="btn btn--primary grow" disabled={busy}>{t('register')}</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
