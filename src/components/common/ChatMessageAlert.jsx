/* Yangi chat xabari: ovoz ("tiling-ling") + toast — HAMMA sahifada ishlaydi.
   Avval Navbar ichida edi, Navbar yashirilgan sahifalarda (/home, /profile,
   /notifications ...) xabar kelganda hech narsa chalinmasdi. */
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { getSocket, registerSocketUser } from '../services/socket';
import { playDing, isChatMuted } from '../services/chatSound';
import { DEFAULT_AVATAR } from '../utils/avatar.js';
import { T } from '../utils/T';

export default function ChatMessageAlert() {
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) return undefined;
    const userId = String(user.id || user._id || '');
    if (!userId) return undefined;
    registerSocketUser(userId);
    const s = getSocket();

    const onReceive = (msg) => {
      // Chat sahifasida bo'lsak — ChatPage o'zi ovoz/toast ko'rsatadi
      if (window.location.pathname.startsWith('/chat')) return;

      const fromId = msg.from?._id?.toString() || msg.from?.toString();
      const senderName = msg.senderName || T('Yangi xabar');
      const senderAvatar = msg.senderAvatar || '/images/zumo-placeholder.svg';

      let bodyText = msg.message || T('Yangi xabar');
      if (msg.mediaType === 'image') bodyText = T('📷 Rasm yuborildi');
      else if (msg.mediaType === 'video') bodyText = T('🎥 Video yuborildi');
      else if (bodyText.startsWith('LOC::')) bodyText = '📍 Joylashuv';
      else if (bodyText.length > 80) bodyText = bodyText.slice(0, 80) + '...';

      if (!isChatMuted()) playDing();

      toast(
        (tt) => (
          <div
            onClick={() => {
              navigate(`/chat?userId=${fromId}`);
              toast.dismiss(tt.id);
            }}
            style={{
              cursor: 'pointer',
              display: 'flex',
              gap: 10,
              alignItems: 'center',
            }}
          >
            <img referrerPolicy="no-referrer"
              src={senderAvatar}
              alt=""
              style={{
                width: 36,
                height: 36,
                borderRadius: '50%',
                objectFit: 'cover',
              }}
              onError={(e) => {
                e.currentTarget.src = DEFAULT_AVATAR;
              }}
            />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 700, fontSize: 13.5 }}>{senderName}</div>
              <div
                style={{
                  fontSize: 12.5,
                  opacity: 0.85,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  maxWidth: 220,
                }}
              >
                {bodyText}
              </div>
            </div>
          </div>
        ),
        { icon: '💬', duration: 4500, position: 'top-right' }
      );

      // Brauzer push (faqat tab yashirin bo'lsa)
      if (
        'Notification' in window &&
        Notification.permission === 'granted' &&
        document.hidden
      ) {
        const showFallbackNotification = async () => {
          try {
            const registration = await navigator.serviceWorker?.getRegistration?.();
            const subscription = await registration?.pushManager?.getSubscription?.();
            // Push obunasi bo‘lsa, serverning har bir xabar uchun yuborgan
            // Web Push’i ko‘rsatiladi; ikkinchi native alert chiqarmaymiz.
            if (subscription) return;
            const notification = new Notification(senderName, {
              body: bodyText,
              icon: senderAvatar,
              tag: `chat-${msg._id || fromId}`,
            });
            notification.onclick = () => {
              window.focus();
              navigate(`/chat?userId=${fromId}`);
              notification.close();
            };
          } catch (notificationError) {
            console.warn('Chat notification ko‘rsatilmadi:', notificationError.message);
          }
        };
        showFallbackNotification();
      }
    };

    s.on('receive_message', onReceive);
    return () => s.off('receive_message', onReceive);
  }, [user, navigate]);

  return null;
}
