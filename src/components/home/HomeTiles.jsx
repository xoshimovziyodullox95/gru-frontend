import { useNavigate } from 'react-router-dom';
import { ShoppingBag, Building2, Bot, PlusCircle, ClipboardList, UserRound } from 'lucide-react';
import { T } from '../utils/T';
import plumber from '../../assets/svc/plumber.webp';
import '../../styles/homeTiles.css';

// Yandex Go uslubida: har bir yo'nalish uchun alohida katta tugma, o'z sahifasiga olib boradi
const TILES = [
  { to: '/request', title: 'Xizmatlar', sub: 'Usta chaqirish', img: plumber, tint: '#cfe6ff', wide: true },
  { to: '/marketplace', title: 'Marketplace', sub: 'Tovarlar', Icon: ShoppingBag, tint: '#cdf2d8' },
  { to: '/marketplace/all?type=location', title: 'Joylar', sub: 'Ijara', Icon: Building2, tint: '#ffe9a8' },
  { to: '/ai-assistant', title: 'Zumik AI', sub: 'Yordamchi', Icon: Bot, tint: '#e2d9ff' },
  { to: '/add-listing', title: 'E’lon', sub: 'Bepul joylash', Icon: PlusCircle, tint: '#ffd9c4' },
  { to: '/my-orders', title: 'Buyurtmalar', sub: 'Holat va tarix', Icon: ClipboardList, tint: '#cdeefa' },
  { to: '/profile', title: 'Profil', sub: 'Sozlamalar', Icon: UserRound, tint: '#f8d9ee' },
];

export default function HomeTiles() {
  const navigate = useNavigate();
  return (
    <div className="ht-grid">
      {TILES.map(({ to, title, sub, img, Icon, tint, wide }) => (
        <button key={to} type="button" className={`ht-tile ${wide ? 'ht-tile--wide' : ''}`} style={{ '--tint': tint }} onClick={() => navigate(to)}>
          <strong>{T(title)}</strong>
          <small>{T(sub)}</small>
          {img ? <img src={img} alt="" /> : <span className="ht-ico"><Icon size={34} strokeWidth={1.8} /></span>}
        </button>
      ))}
    </div>
  );
}
