import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { get } from '../../api';
import { useApp } from '../../store';
import ProductCard from '../../components/ProductCard';
import { Empty, ErrorBox, Loader, PageHead, useLoad } from '../../components/ui';
import I from '../../components/Icon';

export default function Catalog() {
  const { t, meta, lang } = useApp();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') || '');
  const filters = {
    q: params.get('q') || '',
    category: params.get('category') || '',
    companyId: params.get('companyId') || '',
    mode: params.get('mode') || '',
    promo: params.get('promo') || '',
  };
  const companies = useLoad(() => get('/companies'), []);
  const { data, loading, error, reload } = useLoad(() => get('/catalog', filters), [params.toString()]);

  const setFilter = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    setParams(next, { replace: true });
  };

  return (
    <div className="page">
      <PageHead title={t('nav_catalog')} />
      <form className="search" onSubmit={(e) => { e.preventDefault(); setFilter('q', q.trim()); }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('search_ph')} />
        <button type="submit" className="btn btn--primary">{t('search')}</button>
      </form>
      <div className="filters">
        <select value={filters.category} onChange={(e) => setFilter('category', e.target.value)}>
          <option value="">{t('categories')}: {t('all')}</option>
          {meta.categories.map((c) => <option key={c.id} value={c.id}>{c[lang] || c.uz}</option>)}
        </select>
        <select value={filters.companyId} onChange={(e) => setFilter('companyId', e.target.value)}>
          <option value="">{t('suppliers')}: {t('all')}</option>
          {(companies.data?.companies || []).map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
        </select>
      </div>
      <div className="chips">
        <button type="button" className={`chip${filters.promo ? ' chip--on' : ''}`} onClick={() => setFilter('promo', filters.promo ? '' : '1')}><I n="gift" /> {t('promos')}</button>
        <button type="button" className={`chip${filters.mode === 'push' ? ' chip--on' : ''}`} onClick={() => setFilter('mode', filters.mode === 'push' ? '' : 'push')}><I n="flame" /> {t('push_products')}</button>
        <button type="button" className={`chip${filters.mode === 'limited' ? ' chip--on' : ''}`} onClick={() => setFilter('mode', filters.mode === 'limited' ? '' : 'limited')}><I n="timer" /> {t('limited_products')}</button>
      </div>
      <ErrorBox error={error} onRetry={reload} />
      {loading ? <Loader /> : (
        data?.products?.length
          ? <div className="list">{data.products.map((p) => <ProductCard key={p._id} product={p} />)}</div>
          : <Empty icon="search" />
      )}
    </div>
  );
}
