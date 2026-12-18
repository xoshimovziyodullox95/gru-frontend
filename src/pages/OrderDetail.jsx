import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { get, post } from '../api';
import { useApp, useDate, useMoney } from '../store';
import {
  Badge, ErrorBox, Field, Loader, Modal, OrderStatus, PageHead, Phone, ProductThumb, useAction, useLoad,
} from '../components/ui';
import I from '../components/Icon';
import { MiniMap, directionsUrl } from '../components/MapPicker';

function AcceptModal({ order, onClose, onDone }) {
  const { t } = useApp();
  const [when, setWhen] = useState('today');
  const [date, setDate] = useState('');
  const [note, setNote] = useState('');
  const [busy, run] = useAction();
  const submit = () => run(async () => {
    await post(`/work/orders/${order._id}/accept`, { when: when === 'date' ? undefined : when, date: when === 'date' ? date : undefined, note });
    onDone();
  }, t('saved'));
  return (
    <Modal title={t('accept_title')} onClose={onClose} footer={<button type="button" className="btn btn--primary btn--block" disabled={busy || (when === 'date' && !date)} onClick={submit}>{t('accept')}</button>}>
      <div className="pay-options">
        {['today', 'tomorrow', 'date'].map((w) => (
          <label key={w} className={`pay-opt${when === w ? ' on' : ''}`}>
            <input type="radio" checked={when === w} onChange={() => setWhen(w)} />{w === 'date' ? t('pick_date') : t(w)}
          </label>
        ))}
      </div>
      {when === 'date' && <input type="date" value={date} min={new Date().toISOString().slice(0, 10)} onChange={(e) => setDate(e.target.value)} />}
      <Field label={t('agent_note')}><textarea rows={2} placeholder={t('accept_ph')} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
    </Modal>
  );
}

function RejectModal({ order, onClose, onDone }) {
  const { t } = useApp();
  const [reason, setReason] = useState('');
  const [busy, run] = useAction();
  return (
    <Modal title={t('reject')} onClose={onClose} footer={(
      <button type="button" className="btn btn--danger btn--block" disabled={busy || !reason.trim()} onClick={() => run(async () => { await post(`/work/orders/${order._id}/reject`, { reason }); onDone(); }, t('saved'))}>{t('reject')}</button>
    )}>
      <Field label={t('reject_reason')}><textarea rows={3} placeholder={t('reject_ph')} value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
    </Modal>
  );
}

function ReturnModal({ order, onClose, onDone }) {
  const { t } = useApp();
  const [reason, setReason] = useState('defect');
  const [comment, setComment] = useState('');
  const [qty, setQty] = useState({});
  const [busy, run] = useAction();
  const items = Object.entries(qty).filter(([, q]) => q > 0).map(([productId, q]) => ({ productId, qty: q }));
  return (
    <Modal title={t('return_request')} onClose={onClose} footer={(
      <button type="button" className="btn btn--primary btn--block" disabled={busy || !items.length} onClick={() => run(async () => { await post('/returns', { orderId: order._id, reason, comment, items }); onDone(); }, t('return_sent'))}>{t('send')}</button>
    )}>
      <Field label={t('return_reason')}>
        <select value={reason} onChange={(e) => setReason(e.target.value)}>
          {['defect', 'expired', 'extra', 'other'].map((r) => <option key={r} value={r}>{t(`r_${r}`)}</option>)}
        </select>
      </Field>
      <div className="field__label">{t('return_qty_hint')}</div>
      {order.items.map((i) => (
        <div key={String(i.productId)} className="row between gap ret-line">
          <span className="grow small">{i.name} <span className="muted">({i.qty + (i.freeQty || 0) - (i.returnedQty || 0)} {i.unit})</span></span>
          <input className="qty-input" inputMode="numeric" value={qty[i.productId] || ''} placeholder="0" onChange={(e) => setQty({ ...qty, [i.productId]: Number(e.target.value.replace(/\D/g, '')) || 0 })} />
        </div>
      ))}
      <Field label={t('comment')}><textarea rows={2} value={comment} onChange={(e) => setComment(e.target.value)} /></Field>
    </Modal>
  );
}

export default function OrderDetail() {
  const { id } = useParams();
  const { t, me, setQty, showToast } = useApp();
  const money = useMoney();
  const date = useDate();
  const { data, loading, error, reload } = useLoad(() => get(`/orders/${id}`), [id]);
  const [modal, setModal] = useState('');
  const [text, setText] = useState('');
  const [busy, run] = useAction();

  if (loading && !data) return <Loader />;
  if (error) return <div className="page"><PageHead back title="" /><ErrorBox error={error} onRetry={reload} /></div>;
  const { order, side, returns, debt } = data;
  const shop = order.shopId;
  const company = order.companyId;
  const isWork = side === 'company';
  const myOrder = !order.agentId || order.agentId === me.account.userId || me.role !== 'agent';
  const free = order.items.reduce((s, i) => s + (i.freeQty || 0), 0);

  const act = (fn, ok) => run(async () => { await fn(); reload(); }, ok || t('saved'));
  const done = () => { setModal(''); reload(); };

  const repeat = () => {
    order.items.forEach((i) => setQty(String(i.productId), i.qty));
    showToast(t('added'));
  };

  return (
    <div className="page">
      <PageHead back title={t('order_n', { n: order.number })} right={<OrderStatus status={order.status} short />} />

      <div className="card">
        {isWork ? (
          <>
            <div className="row between"><b><I n="store" /> {shop.name}</b><Phone phone={shop.phone} /></div>
            <div className="small muted"><I n="pin" /> {shop.district}, {shop.address}{shop.landmark ? ` (${shop.landmark})` : ''}</div>
            {shop.location?.lat && (
              <div className="order-map">
                <MiniMap location={shop.location} height={130} />
                <a className="btn btn--primary btn--block" href={directionsUrl(shop.location)} target="_blank" rel="noreferrer"><I n="route" /> {t('map_route')}</a>
              </div>
            )}
          </>
        ) : (
          <div className="row between"><b><I n="building" /> {company.name}</b><Phone phone={company.phone} /></div>
        )}
        <div className="kv small"><span>{t('payment')}</span><span>{t(`pay_${order.paymentMethod}`)} {order.paymentMethod !== 'nasiya' && order.status === 'delivered' && (order.paid ? <Badge color="green">{t('paid')}</Badge> : <Badge color="amber">{t('not_paid')}</Badge>)}</span></div>
        <div className="kv small"><span>{t('estimated')}</span><span>{order.estimatedDays === 0 ? t('today') : t('in_days', { n: order.estimatedDays })}</span></div>
        {order.deliveryDate && <div className="kv small"><span>{t('delivery_date')}</span><b className="blue">{date(order.deliveryDate)}</b></div>}
        {order.agentName && <div className="kv small"><span>{t('agent')}</span><span>{order.agentName}</span></div>}
        {order.agentNote && <div className="kv small"><span>{t('agent_note')}</span><span>{order.agentNote}</span></div>}
        {order.shopNote && <div className="kv small"><span>{isWork ? t('shop_note') : t('your_note')}</span><span>{order.shopNote}</span></div>}
        {order.rejectReason && <div className="alert alert--err small">{t('reject_reason')}: {order.rejectReason}</div>}
      </div>

      <div className="card">
        <h4>{t('items')}</h4>
        {order.items.map((i) => (
          <div key={String(i.productId)} className="cart-item">
            <ProductThumb product={i} size={40} />
            <div className="grow">
              <b className="small">{i.name}</b>
              <div className="small muted">{money(i.unitPrice)} × {i.qty} {i.unit}{i.freeQty ? <span className="green"> + {i.freeQty} <I n="gift" /></span> : null}{i.returnedQty ? <span className="red"> (<I n="undo" /> {i.returnedQty})</span> : null}</div>
            </div>
            <b className="small">{money(i.total)}</b>
          </div>
        ))}
        <div className="totals">
          {order.discount > 0 && <div className="kv green small"><span>{t('discount')}</span><b>−{money(order.discount)}</b></div>}
          {free > 0 && <div className="kv green small"><span>{t('free_items')}</span><b>{free} {t('pcs')}</b></div>}
          <div className="kv total"><span>{t('total')}</span><b>{money(order.total)}</b></div>
        </div>
      </div>

      {debt && (
        <div className={`card ${debt.status === 'open' ? 'card--warn' : ''}`}>
          <h4><I n="card" /> {t('pay_nasiya')} — {debt.status === 'open' ? t('debt_open') : t('debt_closed')}</h4>
          <div className="small">{t('debt_due', { d: date(debt.dueDate) })}</div>
          <div className="small">{t('debt_paid', { sum: money(debt.paidAmount) })}</div>
          <b>{t('debt_left', { sum: money(debt.amount - debt.paidAmount - debt.returnedAmount) })}</b>
        </div>
      )}

      {/* Amallar */}
      <div className="actions">
        {isWork && order.status === 'new' && (
          <>
            <button type="button" className="btn btn--primary grow" onClick={() => setModal('accept')}><I n="check" /> {t('accept')}</button>
            <button type="button" className="btn btn--danger" onClick={() => setModal('reject')}>{t('reject')}</button>
          </>
        )}
        {isWork && myOrder && order.status === 'accepted' && (
          <>
            <button type="button" className="btn grow" disabled={busy} onClick={() => act(() => post(`/work/orders/${order._id}/status`, { status: 'on_way' }))}><I n="truck" /> {t('mark_on_way')}</button>
            <button type="button" className="btn btn--danger" onClick={() => setModal('reject')}>{t('reject')}</button>
          </>
        )}
        {isWork && myOrder && ['accepted', 'on_way'].includes(order.status) && (
          order.paymentMethod === 'nasiya' ? (
            <button type="button" className="btn btn--primary btn--block" disabled={busy} onClick={() => act(() => post(`/work/orders/${order._id}/status`, { status: 'delivered' }))}><I n="package" /> {t('mark_delivered')}</button>
          ) : (
            <>
              <button type="button" className="btn btn--primary grow" disabled={busy} onClick={() => act(() => post(`/work/orders/${order._id}/status`, { status: 'delivered', paid: true }))}><I n="cash" /> {t('delivered_paid')}</button>
              <button type="button" className="btn" disabled={busy} onClick={() => act(() => post(`/work/orders/${order._id}/status`, { status: 'delivered' }))}>{t('mark_delivered')}</button>
            </>
          )
        )}
        {isWork && myOrder && order.status === 'delivered' && order.paymentMethod !== 'nasiya' && !order.paid && (
          <button type="button" className="btn btn--primary btn--block" disabled={busy} onClick={() => act(() => post(`/work/orders/${order._id}/paid`))}><I n="cash" /> {t('mark_paid')}</button>
        )}
        {!isWork && order.status === 'new' && (
          <button type="button" className="btn btn--danger btn--block" disabled={busy} onClick={() => window.confirm(t('cancel_confirm')) && act(() => post(`/orders/${order._id}/cancel`))}>{t('cancel_order')}</button>
        )}
        {!isWork && order.status === 'delivered' && (
          <button type="button" className="btn grow" onClick={() => setModal('return')}><I n="undo" /> {t('return_request')}</button>
        )}
        {!isWork && ['delivered', 'rejected', 'cancelled'].includes(order.status) && (
          <button type="button" className="btn grow" onClick={repeat}><I n="repeat" /> {t('repeat_order')}</button>
        )}
      </div>

      {returns?.length > 0 && (
        <div className="card">
          <h4><I n="undo" /> {t('returns_title')}</h4>
          {returns.map((r) => (
            <div key={r._id} className="small ret-row">
              <div className="row between"><span>{t(`r_${r.reason}`)}</span><Badge color={r.status === 'accepted' ? 'green' : r.status === 'rejected' ? 'red' : 'amber'}>{t(`r_${r.status}`)}</Badge></div>
              <div className="muted">{r.items.map((i) => `${i.name} × ${i.qty}`).join(', ')}{r.amount ? ` · ${money(r.amount)}` : ''}</div>
            </div>
          ))}
        </div>
      )}

      <div className="card chat">
        <h4><I n="chat" /> {t('chat')}</h4>
        {order.messages.map((m, idx) => (
          // eslint-disable-next-line react/no-array-index-key
          <div key={idx} className={`msg ${m.side === side ? 'msg--me' : ''}`}>
            <small className="muted">{m.fromName} · {date(m.at, true)}</small>
            <div>{m.text}</div>
          </div>
        ))}
        <form className="row gap" onSubmit={(e) => { e.preventDefault(); if (text.trim()) act(async () => { await post(`/orders/${order._id}/messages`, { text }); setText(''); }, ' '); }}>
          <input className="grow" value={text} placeholder={t('chat_ph')} onChange={(e) => setText(e.target.value)} />
          <button type="submit" className="btn btn--primary" disabled={busy || !text.trim()}>{t('send')}</button>
        </form>
      </div>

      <div className="card">
        <h4><I n="history" /> {t('history')}</h4>
        {order.history.map((h, idx) => (
          // eslint-disable-next-line react/no-array-index-key
          <div key={idx} className="kv small"><span>{t(`st_${h.status}`)}{h.note ? ` — ${h.note}` : ''}</span><span className="muted">{date(h.at, true)}</span></div>
        ))}
      </div>

      {modal === 'accept' && <AcceptModal order={order} onClose={() => setModal('')} onDone={done} />}
      {modal === 'reject' && <RejectModal order={order} onClose={() => setModal('')} onDone={done} />}
      {modal === 'return' && <ReturnModal order={order} onClose={() => setModal('')} onDone={done} />}
    </div>
  );
}
