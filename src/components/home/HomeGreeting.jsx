import { useEffect, useState } from 'react';
import { Sun, CloudSun, Sunset, Moon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { T } from '../utils/T';

function partOfDay(hour) {
  if (hour >= 5 && hour < 12) return { text: 'Xayrli tong', Icon: Sun, tone: 'morning' };
  if (hour >= 12 && hour < 17) return { text: 'Xayrli kun', Icon: CloudSun, tone: 'day' };
  if (hour >= 17 && hour < 22) return { text: 'Xayrli kech', Icon: Sunset, tone: 'evening' };
  return { text: 'Xayrli tun', Icon: Moon, tone: 'night' };
}

function firstName(user) {
  const meta = user?.user_metadata || {};
  const raw = meta.full_name || meta.name || meta.fullName || '';
  const name = String(raw).trim().split(/\s+/)[0];
  // "Sotuvchi ••1234" kabi joy egalari nomlarini ko'rsatmaymiz
  if (!name || /•|\d/.test(name)) return '';
  return name.length > 18 ? `${name.slice(0, 18)}…` : name;
}

export default function HomeGreeting() {
  const { user } = useAuth();
  const [hour, setHour] = useState(() => new Date().getHours());

  useEffect(() => {
    const id = window.setInterval(() => setHour(new Date().getHours()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const { text, Icon, tone } = partOfDay(hour);
  const name = firstName(user);

  return (
    <div className="home-greeting">
      <span className={`home-greeting__icon home-greeting__icon--${tone}`} aria-hidden="true">
        <Icon size={22} strokeWidth={2.2} />
      </span>
      <div className="home-greeting__text">
        <p className="home-greeting__hello">
          {T(text)}{name ? `, ${name}` : ''}
        </p>
        <p className="home-greeting__ask">{T('Bugun nima kerak?')}</p>
      </div>
    </div>
  );
}
