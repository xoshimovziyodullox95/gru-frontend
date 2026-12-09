import { DEFAULT_AVATAR, onAvatarError } from '../utils/avatar.js';
import { safeGoBack } from '../utils/navigation.js';
// src/components/pages/ReceivedOrdersPage.jsx
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Banknote, CheckCircle2, CreditCard, Loader2, MapPin, Clock, Phone, Store, Truck, X, MessageCircle } from 'lucide-react';
import { getReceivedOrders, updateOrderStatus, rejectOrder } from '../services/orders';
import '../../styles/myOrders.css';
import OrderAlertTip from '../common/OrderAlertTip';
import { formatPrice } from '../utils/formatPrice';

import { T } from '../utils/T';
const STATUS_FLOW = {
  yangi: { next: 'qabul_qilindi', label: T('Qabul qilish') },
  qabul_qilindi: { next: 'yetkazilmoqda', label: T('Yetkazishni boshlash') },
  yetkazilmoqda: { next: 'yetkazildi', label: T('Yetkazildi deb belgilash') },
  yetkazildi: { next: null, label: null },
  rad_etildi: { next: null, label: null },
  bekor_qilindi: { next: null, label: null },
};

// O'zi olib ketadigan buyurtma: "yetkazish" o'rniga "tayyor" va "topshirildi"
const PICKUP_FLOW = {
  qabul_qilindi: { next: 'yetkazilmoqda', label: T('Tayyor — olib ketishi mumkin') },
  yetkazilmoqda: { next: 'yetkazildi', label: T('Topshirildi deb belgilash') },
};
const PICKUP_LABELS = { yetkazilmoqda: T('Olib ketishga tayyor'), yetkazildi: T('Topshirildi') };
const statusLabel = (o) => (o.deliveryMethod === 'pickup' && PICKUP_LABELS[o.status]) || STATUS_LABELS[o.status];

const CLOSED_STATUSES = ['yetkazildi', 'rad_etildi', 'bekor_qilindi'];

const STATUS_LABELS = {
  yangi: T('Yangi'),
  qabul_qilindi: T('Qabul qilindi'),
  yetkazilmoqda: T('Yetkazilmoqda'),
  yetkazildi: T('Yetkazildi'),
  rad_etildi: T('Rad etildi'),
  bekor_qilindi: T('Xaridor bekor qildi'),
};

export default function ReceivedOrdersPage() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);

  // Muddat tanlash modali uchun state
  const [deliveryModal, setDeliveryModal] = useState(null); // { order }
  const [deliveryValue, setDeliveryValue] = useState('');
  const [deliveryUnit, setDeliveryUnit] = useState('kun');

  useEffect(() => {
    getReceivedOrders()
      .then((res) => setOrders(Array.isArray(res.data) ? res.data : res.data?.orders || []))
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  }, []);

  const handleAdvance = async (order) => {
    const nextStatus = STATUS_FLOW[order.status]?.next;
    if (!nextStatus) return;

    // "Qabul qilish" bosilganda — avval muddat so'raymiz
    if (nextStatus === 'qabul_qilindi') {
      setDeliveryModal({ order });
      setDeliveryValue('');
      setDeliveryUnit('kun');
      return;
    }

    await doAdvance(order, nextStatus, null);
  };

  const doAdvance = async (order, nextStatus, deliveryEstimate) => {
    setUpdatingId(order._id);
    try {
      const res = await updateOrderStatus(order._id, nextStatus, deliveryEstimate);
      const updatedOrder = res.data?.order || res.data;
      setOrders((prev) => prev.map((o) => (o._id === order._id ? updatedOrder : o)));
    } catch (err) {
      alert(err.response?.data?.error || T('Xatolik yuz berdi'));
    } finally {
      setUpdatingId(null);
    }
  };

  const handleReject = async (order) => {
    const reason = window.prompt(T('Rad etish sababi (xaridorga ko‘rinadi):'), T('Tovar qolmagan'));
    if (reason === null) return;
    setUpdatingId(order._id);
    try {
      const res = await rejectOrder(order._id, reason);
      setOrders((prev) => prev.map((o) => (o._id === order._id ? res.data.order : o)));
    } catch (err) {
      alert(err.response?.data?.error || T('Xatolik yuz berdi'));
    } finally {
      setUpdatingId(null);
    }
  };

  const confirmDelivery = async () => {
    if (!deliveryValue || Number(deliveryValue) <= 0) {
      alert(T('Muddatni kiriting'));
      return;
    }
    const order = deliveryModal.order;
    setDeliveryModal(null);
    await doAdvance(order, 'qabul_qilindi', { value: Number(deliveryValue), unit: deliveryUnit });
  };

  if (loading) return <div className="StatusScreen">{T('Yuklanmoqda...')}</div>;

  const active = orders.filter((o) => !CLOSED_STATUSES.includes(o.status));
  const archived = orders.filter((o) => CLOSED_STATUSES.includes(o.status));

  const renderOrderCard = (o, archived = false) => {
    const flow = (o.deliveryMethod === 'pickup' && PICKUP_FLOW[o.status]) || STATUS_FLOW[o.status];
    return (
      <div key={o._id} className={`mo-item ${archived ? 'mo-item-archived' : ''}`}>
        <img
          src={o.image || '/images/zumo-placeholder.svg'}
          alt={o.title}
          className="mo-item-img"
          onError={(e) => { e.target.onerror = null; e.target.src = '/images/zumo-placeholder.svg'; }}
        />
        <div className="mo-item-info">
          <span className="mo-item-title">{o.title}</span>
          <span className="mo-item-meta">{o.quantity} ta &middot; {formatPrice(o.price, o.currency)}</span>

          <div className="mo-buyer-row">
            <img referrerPolicy="no-referrer" onError={onAvatarError} src={o.buyerId?.avatar_url || DEFAULT_AVATAR} alt="" className="mo-buyer-avatar" />
            <span className="mo-item-seller">{o.buyerId?.fullName || o.buyerId?.full_name || T('Mijoz')}</span>
          </div>

          {/* RASMIYLASHTIRISH: qabul usuli, telefon (bosib qo'ng'iroq), to'lov, izoh */}
          <div className="mo-checkout-info">
            <span className={`mo-chip ${o.deliveryMethod === 'pickup' ? 'mo-chip--pickup' : ''}`}>
              {o.deliveryMethod === 'pickup' ? <Store size={12} /> : <Truck size={12} />}
              {o.deliveryMethod === 'pickup' ? T('O‘zi olib ketadi') : T('Yetkazib berish')}
            </span>
            <span className="mo-chip">
              {o.paymentMethod === 'card' ? <CreditCard size={12} /> : <Banknote size={12} />}
              {o.paymentMethod === 'card' ? T('Karta orqali') : T('Naqd')}
            </span>
            {(o.buyerPhone || o.buyerId?.phone) && (
              <a className="mo-chip mo-chip--phone" href={`tel:${o.buyerPhone || o.buyerId.phone}`} onClick={(e) => e.stopPropagation()}>
                <Phone size={12} /> {o.buyerPhone || o.buyerId.phone}
              </a>
            )}
          </div>
          {o.buyerNote && <span className="mo-buyer-note">“{o.buyerNote}”</span>}

          {/* TUMAN */}
          {o.district && (
            <span className="mo-district-badge"><MapPin size={12} /> {o.district}</span>
          )}

          {/* SKLAD HOLATI */}
          {o.stockCheck?.inStock === false && (
            <span className="mo-stock-warning">{T('Ogohlantirish: skladda yetarli emas (bor:')} {o.stockCheck.available})</span>
          )}

          {/* YETKAZISH MUDDATI */}
          {o.deliveryEstimate?.value && (
            <span className="mo-delivery-estimate">
              <Clock size={12} /> {o.deliveryEstimate.value} {o.deliveryEstimate.unit === 'soat' ? 'soatda' : 'kunda'} {T('yetkaziladi')}
            </span>
          )}

          {Number.isFinite(o.buyerLocation?.lat) && Number.isFinite(o.buyerLocation?.lng) && (
            <a
              href={`https://www.google.com/maps?q=${o.buyerLocation.lat},${o.buyerLocation.lng}`}
              target="_blank" rel="noopener noreferrer"
              className="mo-location-link"
            >
              <MapPin size={13} /> {o.buyerLocation.address || T('Xaritada ko\'rish')}
            </a>
          )}

          {!archived && <span className="mo-current-status">{T('Holat:')} {statusLabel(o)}</span>}
          {o.closeReason && <span className="mo-close-reason">{T('Sabab:')} {o.closeReason}</span>}
        </div>

        {!archived ? (
          <div className="mo-item-actions-col">
            <button
              className="mo-chat-btn"
              onClick={() => navigate(`/chat?userId=${o.buyerId?._id}`)}
            >
              <MessageCircle size={14} /> {T('Chat')}
            </button>
            {flow?.next && (
              <button className="mo-advance-btn" disabled={updatingId === o._id} onClick={() => handleAdvance(o)}>
                {updatingId === o._id ? <Loader2 size={14} className="mo-spin" /> : flow.label}
              </button>
            )}
            {o.status === 'yangi' && (
              <button className="mo-reject-btn" disabled={updatingId === o._id} onClick={() => handleReject(o)}>
                {T('Rad etish')}
              </button>
            )}
          </div>
        ) : (
          <span className={`mo-status-badge ${o.status === 'yetkazildi' ? 'mo-tone-done' : 'mo-tone-closed'}`}>
            {o.status === 'yetkazildi' ? <CheckCircle2 size={13} /> : <X size={13} />} {statusLabel(o)}
          </span>
        )}
      </div>
    );
  };

  return (
    <div className="mo-page">
      <button className="BackActionBtn" onClick={() => safeGoBack(navigate)}>
        <ArrowLeft size={16} /> {T('Orqaga')}
      </button>
      <h1 className="mo-title">{T('Kelgan buyurtmalar ({{count}})', { count: active.length })}</h1>
      <OrderAlertTip />

      {active.length === 0 ? (
        <div className="mo-empty">{T('Hozircha yangi buyurtma yo\'q')}</div>
      ) : (
        <div className="mo-list">{active.map((o) => renderOrderCard(o, false))}</div>
      )}

      {archived.length > 0 && (
        <>
          <h3 className="mo-archive-title">{T('Arxiv ({{count}})', { count: archived.length })}</h3>
          <div className="mo-list">{archived.map((o) => renderOrderCard(o, true))}</div>
        </>
      )}

      {/* MUDDAT TANLASH MODALI */}
      {deliveryModal && (
        <div className="mo-modal-overlay" onClick={() => setDeliveryModal(null)}>
          <div className="mo-modal" onClick={(e) => e.stopPropagation()}>
            <div className="mo-modal-header">
              <h3><Clock size={18} /> {T('Yetkazish muddatini tanlang')}</h3>
              <button onClick={() => setDeliveryModal(null)}><X size={18} /></button>
            </div>
            <p className="mo-modal-desc">"{deliveryModal.order.title}{T('" buyurtmasini necha kun/soatda yetkazasiz?')}</p>
            <div className="mo-modal-form">
              <input
                type="number"
                min="1"
                placeholder={T('Son')}
                value={deliveryValue}
                onChange={(e) => setDeliveryValue(e.target.value)}
                autoFocus
              />
              <select value={deliveryUnit} onChange={(e) => setDeliveryUnit(e.target.value)}>
                <option value="kun">{T('kun')}</option>
                <option value="soat">{T('soat')}</option>
              </select>
            </div>
            <button className="mo-modal-confirm" onClick={confirmDelivery}>{T('Tasdiqlash va qabul qilish')}</button>
          </div>
        </div>
      )}
    </div>
  );
}
