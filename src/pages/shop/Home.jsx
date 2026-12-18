import { Link, useNavigate } from 'react-router-dom';
import { get } from '../../api';
import { useApp, useMoney } from '../../store';
import ProductCard from '../../components/ProductCard';
import { Loader, useLoad } from '../../components/ui';
import I, { CatIcon } from '../../components/Icon';

export function DebtBanner({ status }) {
  const { t } = useApp();
  const money = useMoney();
  if (!status || status.total <= 0) return null;
  const blockedKey = status.mode === 'overdue' ? 'debt_blocked_overdue' : status.mode === 'company' ? 'debt_blocked_company' : 'debt_blocked_banner';
  return (
    <Link to="/debts" className={`alert ${status.blocked ? 'alert--err' : 'alert--warn'} alert--link`}>
      <div>
        <b><I n="card" /> {t('debt_banner', { sum: money(status.total) })}</b>
        {status.blocked && <div>{t(blockedKey)}</div>}
      </div>
      <span className="chev">›</span>
    </Link>
  );
}

export default function ShopHome() {
  const { t, me, meta, lang } = useApp();
  const nav = useNavigate();
  const { data, loading } = useLoad(async () => {
    const [catalog, companies, debts] = await Promise.all([get('/catalog'), get('/companies'), get('/debts/my')]);
    return { products: catalog.products, companies: companies.companies, debt: debts.status };
  }, []);

  if (loading && !data) return <Loader />;
  const products = data?.products || [];
  const push = products.filter((p) => p.mode === 'push');
  const promo = products.filter((p) => p.promo?.buyQty > 0 && p.mode !== 'push');
  const usedCats = new Set(products.map((p) => p.category));

  return (
    <div className="page">
      <div className="hello">
        <h2>{t('hello', { name: me.account.name || me.shop.name })}</h2>
        <small className="muted"><I n="pin" /> {t('your_district', { d: me.shop.district })}</small>
      </div>
      <form className="search" onSubmit={(e) => { e.preventDefault(); nav(`/catalog?q=${encodeURIComponent(e.target.q.value)}`); }}>
        <input name="q" placeholder={t('search_ph')} />
        <button type="submit" className="btn btn--primary">{t('search')}</button>
      </form>
      <DebtBanner status={data?.debt} />

      <div className="cat-grid">
        {meta.categories.filter((c) => usedCats.has(c.id)).map((c) => (
          <Link key={c.id} to={`/catalog?category=${c.id}`} className="cat">
            <CatIcon id={c.id} tile={46} size={24} radius={14} />
            <small>{c[lang] || c.uz}</small>
          </Link>
        ))}
      </div>

      {push.length > 0 && (
        <section>
          <div className="section-head"><h3><I n="flame" /> {t('push_products')}</h3><Link to="/catalog?mode=push">{t('see_all')}</Link></div>
          <div className="list">{push.slice(0, 4).map((p) => <ProductCard key={p._id} product={p} />)}</div>
        </section>
      )}
      {promo.length > 0 && (
        <section>
          <div className="section-head"><h3><I n="gift" /> {t('promos')}</h3><Link to="/catalog?promo=1">{t('see_all')}</Link></div>
          <div className="list">{promo.slice(0, 4).map((p) => <ProductCard key={p._id} product={p} />)}</div>
        </section>
      )}

      <section>
        <div className="section-head"><h3><I n="building" /> {t('suppliers_in_district')}</h3></div>
        <div className="list">
          {(data?.companies || []).map((c) => (
            <Link key={c._id} to={`/catalog?companyId=${c._id}`} className="card company-row">
              <div className="avatar">{c.name[0]}</div>
              <div className="grow">
                <b>{c.name}</b>
                {c.paused && <div><span className="badge badge--amber"><I n="timer" size={13} /> {t('paused_badge')}{c.pauseNote ? ` · ${c.pauseNote}` : ''}</span></div>}
                <small className="muted block">{c.about}</small>
                <small className="muted">{t('products_count', { n: c.productCount })}</small>
              </div>
              <span className="chev">›</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
