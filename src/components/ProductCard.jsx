import { Link } from 'react-router-dom';
import { useApp, useMoney } from '../store';
import { Badge, ProductThumb, Stepper } from './ui';
import I from './Icon';

export function priceFor(product, qty) {
  let price = product.basePrice;
  let best = 0;
  for (const tier of product.priceTiers || []) {
    if (qty >= tier.minQty && tier.minQty >= best) { best = tier.minQty; price = tier.price; }
  }
  return price;
}

export function ProductBadges({ product }) {
  const { t } = useApp();
  return (
    <div className="badges">
      {product.promo?.buyQty > 0 && <Badge color="green"><I n="gift" /> {t('promo_text', { buy: product.promo.buyQty, free: product.promo.freeQty })}</Badge>}
      {product.mode === 'push' && <Badge color="amber"><I n="flame" /> {t('push_badge')}</Badge>}
      {product.mode === 'limited' && product.leftToday !== null && product.leftToday !== undefined && (
        <Badge color={product.leftToday > 0 ? 'violet' : 'red'}><I n="timer" /> {t('left_today', { n: product.leftToday })}</Badge>
      )}
    </div>
  );
}

export default function ProductCard({ product }) {
  const { t, cart, setQty, showToast } = useApp();
  const money = useMoney();
  const inCart = cart[product._id] || 0;
  const minTier = (product.priceTiers || []).reduce((m, x) => Math.min(m, x.price), product.basePrice);
  const step = Math.max(1, product.minQty || 1);

  return (
    <div className="pcard">
      <Link to={`/product/${product._id}`} className="pcard__main">
        <ProductThumb product={product} size={64} />
        <div className="pcard__info">
          <b className="pcard__name">{product.name}</b>
          <small className="muted">{[product.packInfo && `${product.unit}: ${product.packInfo}`, product.company?.name].filter(Boolean).join(' · ')}</small>
          <div className="pcard__price">
            <b>{money(product.basePrice)}</b>
            {minTier < product.basePrice && <small className="green"> → {money(minTier)}</small>}
            <small className="muted"> / {product.unit}</small>
          </div>
          <ProductBadges product={product} />
        </div>
      </Link>
      <div className="pcard__actions">
        {inCart > 0 ? (
          <Stepper value={inCart} min={0} step={1} onChange={(v) => setQty(product._id, v)} />
        ) : (
          <button
            type="button"
            className="btn btn--primary btn--sm"
            disabled={product.mode === 'limited' && product.leftToday === 0}
            onClick={() => { setQty(product._id, step); showToast(t('added')); }}
          >
            + {t('nav_cart')}
          </button>
        )}
      </div>
    </div>
  );
}
