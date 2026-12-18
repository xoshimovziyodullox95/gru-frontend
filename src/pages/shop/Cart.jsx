import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { post } from '../../api';
import { useApp, useMoney } from '../../store';
import { Empty, Loader, PageHead, ProductThumb, Stepper, useAction } from '../../components/ui';
import { DebtBanner } from './Home';
import I from '../../components/Icon';

export function problemText(t, money, p) {
  switch (p.code) {
    case 'min_qty': return t('p_min_qty', p);
    case 'min_amount': return t('p_min_amount', { need: money(p.need), have: money(p.have) });
    case 'product_min': return t('p_product_min', p);
    case 'daily_limit': return t('p_daily_limit', p);
    case 'company_inactive': return t('p_company_inactive');
    case 'company_paused': return t('problem_company_paused', { company: p.company || '', note: p.note ? `: ${p.note}` : '' });
    case 'district': return t('p_district');
    default: return p.code;
  }
}

function CompanyGroup({ group, onSent }) {
  const { t, setQty, clearCart, showToast } = useApp();
  const money = useMoney();
  const nav = useNavigate();
  const [payment, setPayment] = useState('cash');
  const [note, setNote] = useState('');
  const [busy, run] = useAction();
  const nasiyaOk = group.nasiyaAllowed && group.total <= group.credit.available;
  const free = group.items.reduce((s, i) => s + i.freeQty, 0);
  const disabled = group.blocked || group.problems.length > 0 || (payment === 'nasiya' && !nasiyaOk);

  const send = () => run(async () => {
    try {
      const { order } = await post('/orders', {
        companyId: group.company._id,
        lines: group.items.map((i) => ({ productId: i.productId, qty: i.qty })),
        paymentMethod: payment,
        note,
      });
      clearCart(group.items.map((i) => String(i.productId)));
      showToast(t('order_sent'));
      onSent();
      nav(`/orders/${order._id}`);
    } catch (error) {
      if (error.data?.code === 'credit_limit') error.message = t('e_credit_limit', { sum: money(error.data.available) });
      if (error.data?.code === 'debt_blocked') error.message = t('e_debt_blocked');
      throw error;
    }
  });

  return (
    <div className="card cart-group">
      <div className="cart-group__head">
        <div className="avatar">{group.company.name[0]}</div>
        <b className="grow">{group.company.name}</b>
        <span className="badge badge--blue"><I n="truck" /> {group.estimatedDays === 0 ? t('today') : t('in_days', { n: group.estimatedDays })}</span>
      </div>
      {group.items.map((i) => (
        <div key={String(i.productId)} className="cart-item">
          <ProductThumb product={i} size={44} />
          <div className="grow">
            <Link to={`/product/${i.productId}`}><b>{i.name}</b></Link>
            <div className="small">
              {money(i.unitPrice)} × {i.qty} {i.unit}
              {i.unitPrice < i.basePrice && <span className="green"> (−{money(i.basePrice - i.unitPrice)})</span>}
            </div>
            {i.freeQty > 0 && <div className="small green"><I n="gift" /> {t('free_added', { n: i.freeQty })}</div>}
            {i.hint && <div className="small hint"><I n="bulb" /> {t('next_tier', { n: i.hint.addQty, price: money(i.hint.price) })}</div>}
          </div>
          <div className="cart-item__right">
            <Stepper value={i.qty} min={0} onChange={(v) => setQty(String(i.productId), v)} />
            <b>{money(i.total)}</b>
          </div>
        </div>
      ))}
      <div className="totals">
        {group.discount > 0 && <div className="kv"><span>{t('subtotal')}</span><s className="muted">{money(group.subtotal)}</s></div>}
        {group.discount > 0 && <div className="kv green"><span>{t('discount')}</span><b>−{money(group.discount)}</b></div>}
        {free > 0 && <div className="kv green"><span>{t('free_items')}</span><b>{free} {t('pcs')}</b></div>}
        <div className="kv total"><span>{t('total')}</span><b>{money(group.total)}</b></div>
        {(group.minOrder.minQty > 1 || group.minOrder.minAmount > 0) && (
          <div className="kv small muted">
            <span>{t('min_order')}</span>
            <span>{[group.minOrder.minQty > 1 && t('min_order_qty', { n: group.minOrder.minQty }), group.minOrder.minAmount > 0 && t('min_order_amount', { sum: money(group.minOrder.minAmount) })].filter(Boolean).join(', ')}</span>
          </div>
        )}
      </div>
      {group.problems.map((p) => <div key={p.code + (p.name || '')} className="alert alert--err small">{problemText(t, money, p)}</div>)}
      {group.blocked && <div className="alert alert--err small">{t('e_debt_blocked')} — <Link to="/debts">{t('pay_debt')}</Link></div>}

      <div className="field__label">{t('payment')}</div>
      <div className="pay-options">
        {['cash', 'transfer', 'nasiya'].map((m) => (
          <label key={m} className={`pay-opt${payment === m ? ' on' : ''}${m === 'nasiya' && !nasiyaOk ? ' off' : ''}`}>
            <input type="radio" name={`pay-${group.company._id}`} checked={payment === m} disabled={m === 'nasiya' && !nasiyaOk} onChange={() => setPayment(m)} />
            {t(`pay_${m}`)}
          </label>
        ))}
      </div>
      {group.company.nasiya?.enabled && (
        <small className={`muted block ${payment === 'nasiya' && !nasiyaOk ? 'red' : ''}`}>
          {group.nasiyaAllowed
            ? t('credit_available', { a: money(group.credit.available), l: money(group.credit.limit) })
            : t('nasiya_no')}
        </small>
      )}
      <textarea rows={2} placeholder={t('note_ph')} value={note} onChange={(e) => setNote(e.target.value)} />
      <button type="button" className="btn btn--primary btn--block" disabled={disabled || busy} onClick={send}>
        {t('send_order')} · {money(group.total)}
      </button>
    </div>
  );
}

export default function Cart() {
  const { t, cart } = useApp();
  const [data, setData] = useState(null);
  const [tick, setTick] = useState(0);
  const key = JSON.stringify(cart);

  useEffect(() => {
    const lines = Object.entries(cart).map(([productId, qty]) => ({ productId, qty }));
    if (!lines.length) { setData({ groups: [] }); return; }
    let alive = true;
    post('/cart/quote', { lines }).then((d) => alive && setData(d)).catch(() => alive && setData({ groups: [] }));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, tick]);

  if (!data) return <Loader />;
  return (
    <div className="page">
      <PageHead title={t('nav_cart')} />
      <DebtBanner status={data.debt} />
      {!data.groups.length ? (
        <Empty icon="cart" text={t('cart_empty')}>
          <small className="muted">{t('cart_empty_sub')}</small>
          <Link to="/catalog" className="btn btn--primary">{t('go_catalog')}</Link>
        </Empty>
      ) : data.groups.map((g) => <CompanyGroup key={g.company._id} group={g} onSent={() => setTick((x) => x + 1)} />)}
    </div>
  );
}
