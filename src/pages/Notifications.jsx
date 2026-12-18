import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get, post } from '../api';
import { useApp, useDate } from '../store';
import { NotifIcon, useNotifText } from '../components/Push';
import { Empty, Loader, PageHead, useLoad } from '../components/ui';

export default function Notifications() {
  const { t, refresh, mode } = useApp();
  const date = useDate();
  const text = useNotifText();
  const nav = useNavigate();
  const { data, loading } = useLoad(() => get('/notifications'), []);

  useEffect(() => {
    if (data?.notifications?.some((n) => !n.read)) post('/notifications/read').then(refresh).catch(() => {});
  }, [data, refresh]);

  const open = (n) => {
    if (!n.link) return;
    // Do'kon rejimida /work havolalari ochilmaydi va aksincha
    if (n.link.startsWith('/work') && mode !== 'work') return;
    nav(n.link);
  };

  if (loading) return <Loader />;
  return (
    <div className="page">
      <PageHead back title={t('notifications')} />
      {!data?.notifications?.length ? <Empty icon="bell" /> : (
        <div className="list">
          {data.notifications.map((n) => (
            <button key={n._id} type="button" className={`card notif${n.read ? '' : ' notif--new'}`} onClick={() => open(n)}>
              <NotifIcon n={n} size={36} />
              <span className="notif__body">
                <span>{text(n)}</span>
                <small className="muted">{date(n.createdAt, true)}</small>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
