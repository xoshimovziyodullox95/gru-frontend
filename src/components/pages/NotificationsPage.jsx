import { onAvatarError } from '../utils/avatar.js';
import { safeGoBack } from '../utils/navigation.js';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Bell, Heart, MessageCircle as CommentIcon, ShoppingBag, CheckCheck, Send, Wrench, BadgeDollarSign, CircleCheck, CircleX, Star, UserPlus } from 'lucide-react';
import { formatPrice } from '../utils/formatPrice';
import { serviceLabel } from '../utils/i18nHelpers';
import { getNotifications, markOneRead, markAllRead } from '../services/notifications';
import '../../styles/notificationsPage.css';

import EmptyState from '../common/EmptyState';
import { T } from '../utils/T';
// ============================================================
// Bitta notification qatori
// ============================================================
function NotificationRow({ notif, onClick, t }) {
  const fromName = notif.fromUserId?.fullName || t('notifications.user');
  const avatarUrl = notif.fromUserId?.avatar_url ||
    '/images/user-default.svg';

  let icon = <Bell size={16} />;
  let text = t('notifications.newNotification');

  if (notif.type === 'like') {
    icon = <Heart size={16} color="#ff3040" />;
    text = t('notifications.liked');
  } else if (notif.type === 'comment') {
    icon = <CommentIcon size={16} color="#0A5BD8" />;
    const commentText = notif.commentText || '';
    text = t('notifications.commented') + (commentText ? `: "${commentText}"` : '');
  } else if (notif.type === 'follow') {
    icon = <UserPlus size={16} color="#1573FF" />;
    text = T('sizga obuna bo‘ldi');
  } else if (notif.type === 'reply') {
    icon = <CommentIcon size={16} color="#0A5BD8" />;
    const replyText = notif.replyText || '';
    text = t('notifications.replied') + (replyText ? `: "${replyText}"` : '');
  } else if (notif.type === 'order') {
    icon = <ShoppingBag size={16} color="#0A5BD8" />;
    const qty = notif.orderInfo?.quantity;
    const title = notif.orderInfo?.title || '';
    let orderText = t('notifications.ordered');
    if (title) {
      orderText += `: ${title}`;
      if (qty && qty > 0) {
        orderText += t('notifications.orderDetails', { quantity: qty });
      }
    } else if (qty && qty > 0) {
      orderText += t('notifications.orderDetails', { quantity: qty });
    }
    text = orderText;
  } else if (notif.itemType === 'servicerequest') {
    // Mutaxassis chaqirish oqimi: backend aniq matn yozadi, bu yerda faqat sarlavha va ikonka
    const title = notif.orderInfo?.title ? serviceLabel(notif.orderInfo.title) : '';
    const price = notif.orderInfo?.price;
    if (notif.type === 'service_request') {
      icon = <Wrench size={16} color="#ff8a2a" />;
      text = `${T('yangi buyurtma berdi')}${title ? ` · ${title}` : ''}${notif.commentText ? `: “${notif.commentText}”` : ''}`;
    } else if (notif.type === 'new_offer') {
      icon = <BadgeDollarSign size={16} color="#00a884" />;
      text = price ? `${formatPrice(price)} ${T('taklif qildi')}` : T('taklif yubordi');
    } else if (notif.type === 'offer_accepted') {
      icon = <CircleCheck size={16} color="#00c853" />;
      text = T('taklifingizni qabul qildi — manzilga yo‘l oling');
    } else if (notif.type === 'offer_declined') {
      icon = <CircleX size={16} color="#8a97ab" />;
      text = T('boshqa mutaxassisni tanladi');
    } else if (notif.type === 'request_declined') {
      icon = <CircleX size={16} color="#ff5c7a" />;
      text = notif.commentText || T('buyurtmani qabul qila olmadi');
    } else if (notif.type === 'request_review') {
      icon = <Star size={16} color="#fbbf24" />;
      text = notif.commentText;
    } else {
      icon = <Wrench size={16} color="#1573FF" />;
      text = notif.commentText || t('notifications.newNotification');
    }
  } else if (notif.type === 'ad_broadcast') {
    icon = <Send size={16} color="#00a884" />;
    text = notif.broadcastInfo?.caption || notif.commentText || T('Yangi reklama yubordi');
  }

  return (
    <div
      className={`notif-row ${notif.read ? 'notif-row--read' : 'notif-row--unread'}`}
      onClick={() => onClick(notif)}
    >
      <img referrerPolicy="no-referrer" onError={onAvatarError} src={avatarUrl} alt={fromName} className="notif-row-avatar" />
      <div className="notif-row-icon">{icon}</div>
      <div className="notif-row-content">
        <p>
          <strong>{fromName}</strong> {text}
        </p>
        <span className="notif-row-time">
          {new Date(notif.createdAt).toLocaleString()}
        </span>
        {notif.type === 'ad_broadcast' && notif.broadcastInfo?.mediaUrl && (notif.broadcastInfo.isVideo
          ? <video src={notif.broadcastInfo.mediaUrl} controls preload="metadata" style={{ width: 'min(100%, 360px)', maxHeight: 220, borderRadius: 10, marginTop: 8 }} />
          : <img src={notif.broadcastInfo.mediaUrl} alt={T('Reklama')} loading="lazy" style={{ width: 'min(100%, 360px)', maxHeight: 220, objectFit: 'cover', borderRadius: 10, marginTop: 8 }} />)}
      </div>
      {!notif.read && <span className="notif-row-dot" />}
    </div>
  );
}

// ============================================================
// Asosiy sahifa
// ============================================================
export default function NotificationsPage() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [notifs, setNotifs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getNotifications()
      .then((res) => setNotifs(res.data))
      .catch(() => setNotifs([]))
      .finally(() => setLoading(false));
  }, []);

  const handleClick = async (notif) => {
    try {
      await markOneRead(notif._id);
      setNotifs((prev) => prev.map((n) => (n._id === notif._id ? { ...n, read: true } : n)));
    } catch {
      // o'qilgan deb belgilash muvaffaqiyatsiz bo'lsa ham navigatsiyani to'xtatmaymiz
    }

    if (notif.type === 'order' && notif.itemType === 'bank_service') {
      navigate(notif.orderInfo?.status ? '/my-orders?tab=bank' : '/bank-dashboard');
    } else if (notif.type === 'order') {
      // Holat xabari xaridorga keladi, yangi buyurtma xabari sotuvchiga
      navigate(notif.orderInfo?.status ? '/my-orders' : '/received-orders');
    } else if (notif.itemType === 'servicerequest') {
      // audience: kimga yozilgan; eski yozuvlarda faqat "new_offer" mijozga kelardi
      const forClient = notif.audience ? notif.audience === 'client' : notif.type === 'new_offer';
      navigate(forClient ? `/requests/${notif.itemId}` : `/provider-requests/${notif.itemId}`);
    } else if (notif.itemType === 'location') {
      navigate(`/location/${notif.itemId}`);
    } else if (notif.itemType === 'equipment') {
      navigate(`/equipment/${notif.itemId}`);
    } else if (notif.itemType === 'serviceprovider') {
      navigate(`/service-provider/${notif.itemId}`);
    } else if (notif.itemType === 'post') {
      navigate(`/posts/${notif.itemId}`);
    } else if (notif.itemType === 'user') {
      navigate(`/profile/${notif.itemId}`);
    } else if (notif.itemType === 'broadcast_ad') {
      navigate(notif.fromUserId?._id ? `/profile/${notif.fromUserId._id}` : '/business-directions');
    } else {
      navigate('/notifications');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllRead();
      setNotifs((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch {
      // Saqlash muvaffaqiyatsiz bo'lsa, ro'yxatdagi holatni o'zgartirmaymiz.
    }
  };

  return (
    <div className="notifications-page">
      <div className="notifications-header">
        <button className="notif-back-btn" onClick={() => safeGoBack(navigate)}>
          <ArrowLeft size={20} />
        </button>
        <h1>{t('notifications.title')}</h1>
        {notifs.some((n) => !n.read) && (
          <button className="notif-mark-all-btn" onClick={handleMarkAllRead}>
            <CheckCheck size={16} /> {t('notifications.markAllRead')}
          </button>
        )}
      </div>

      {loading ? (
        <div className="notifications-loading"><span className="loader" /></div>
      ) : notifs.length === 0 ? (
        <EmptyState
          icon={Bell}
          title={t('notifications.empty')}
          text={T('Buyurtma, xabar, layk va obunalar haqidagi xabarlar shu yerda paydo bo‘ladi.')}
          actionLabel={T('Bozorga o‘tish')}
          onAction={() => navigate('/marketplace')}
        />
      ) : (
        <div className="notifications-list">
          {notifs.map((notif) => (
            <NotificationRow key={notif._id} notif={notif} onClick={handleClick} t={t} />
          ))}
        </div>
      )}
    </div>
  );
}
