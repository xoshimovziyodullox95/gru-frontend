import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { get } from '../../api';
import { useApp, useMoney } from '../../store';
import { priceFor, ProductBadges } from '../../components/ProductCard';
import { ErrorBox, Loader, PageHead, ProductThumb, Stepper, useLoad } from '../../components/ui';
import I from '../../components/Icon';

function deliveryDays(company, qty) {
  const rules = [...(company?.deliveryRules || [])].sort((a, b) => b.minQty - a.minQty);
  const rule = rules.find((r) => qty >= r.minQty);
  return rule ? rule.days : (rules.length ? rules[rules.length - 1].days : 2);
}

export default function ProductPage() {
  const { id } = useParams();
  const nav = useNavigate();
  const { t, cart, setQty, showToast, catLabel } = useApp();
  const money = useMoney();
  const { data, loading, error } = useLoad(() => get(`/catalog/${id}`), [id]);
  const product = data?.product;
  const [qty, setLocalQty] = useState(1);

  useEffect(() => {
    if (product) setLocalQty(cart[product._id] || Math.max(1, product.minQty || 1));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product?._id]);

  if (loading) return <Loader />;
  if (error) return <div className="page"><PageHead back title="" /><ErrorBox error={error} /></div>;

  const unit = priceFor(product, qty);
  const free = product.promo?.buyQty && qty >= product.promo.buyQty ? Math.floor(qty / product.promo.buyQty) * product.promo.freeQty : 0;
  const tiers = [...(product.priceTiers || [])].sort((a, b) => a.minQty - b.minQty);
  const next = tiers.find((x) => x.minQty > qty);
  const days = deliveryDays(product.company, qty);
  const inCart = cart[product._id] || 0;
  const tooMany = product.mode === 'limited' && product.leftToday !== null && qty > product.leftToday;

  return (
    <div className="page">
      <PageHead back title={product.name} />
      <div className="card product-hero">
        <ProductThumb product={product} size={120} />
        <div>
          <h2>{product.name}</h2>
          <div className="muted">{[product.brand, catLabel(product.category)].filter(Boolean).join(' · ')}</div>
          {product.packInfo && <div className="muted">{product.unit}: {product.packInfo}</div>}
          <div className="muted"><I n="building" /> {product.company?.name}</div>
          <ProductBadges product={product} />
        </div>
      </div>
      {product.description && <p className="card">{product.description}</p>}

      <div className="card">
        <div className="kv"><span>{t('unit_price')}</span><b>{money(product.basePrice)} <small className="muted">{t('per_unit', { unit: product.unit })}</small></b></div>
        {tiers.length > 0 && (
          <>
            <h4><I n="down" /> {t('price_tiers')}</h4>
            <table className="tiers">
              <tbody>
                {tiers.map((x) => (
                  <tr key={x.minQty} className={qty >= x.minQty && unit === x.price ? 'on' : ''}>
                    <td>{t('from_qty', { n: x.minQty, unit: product.unit })}</td>
                    <td><b>{money(x.price)}</b></td>
                    <td className="green">−{money(product.basePrice - x.price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
        {product.promo?.buyQty > 0 && (
          <div className="alert alert--ok"><I n="gift" /> {product.promo.text || t('promo_text', { buy: product.promo.buyQty, free: product.promo.freeQty })}</div>
        )}
        <div className="kv"><span><I n="truck" /> {t('delivery')}</span><b>{days === 0 ? t('delivery_today') : t('delivery_in', { n: days })}</b></div>
        {product.stock !== null && product.stock !== undefined && (
          <div className="kv"><span><I n="warehouse" /></span><span className={product.stock > 0 ? '' : 'red'}>{product.stock > 0 ? t('in_stock', { n: product.stock }) : t('out_of_stock')}</span></div>
        )}
        {product.minQty > 1 && <div className="kv"><span><I n="alert" /></span><span>{t('min_qty_product', { n: product.minQty, unit: product.unit })}</span></div>}
        <div className="kv"><span><I n="card" /></span><span>{product.nasiyaAllowed ? t('nasiya_ok') : t('nasiya_no')}</span></div>
      </div>

      <div className="card buy-box">
        <div className="row between">
          <span>{t('qty')} ({product.unit})</span>
          <Stepper value={qty} min={1} onChange={setLocalQty} />
        </div>
        <div className="kv"><span>{t('unit_price')}</span><b>{money(unit)}</b></div>
        {free > 0 && <div className="kv green"><span>{t('free_items')}</span><b>{t('free_added', { n: free })}</b></div>}
        <div className="kv total"><span>{t('total')}</span><b>{money(unit * qty)}</b></div>
        {next && <div className="hint"><I n="bulb" /> {t('next_tier', { n: next.minQty - qty, price: money(next.price) })}</div>}
        {tooMany && <div className="alert alert--err">{t('left_today', { n: product.leftToday })}</div>}
        {inCart > 0 && <small className="muted">{t('in_cart', { n: inCart })}</small>}
        <button
          type="button"
          className="btn btn--primary btn--block"
          disabled={tooMany || qty < (product.minQty || 1)}
          onClick={() => { setQty(product._id, qty); showToast(t('added')); nav(-1); }}
        >
          {inCart ? t('update_cart') : t('add_to_cart')}
        </button>
      </div>
    </div>
  );
}
