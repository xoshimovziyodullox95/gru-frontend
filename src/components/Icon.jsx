import {
  AlertTriangle, Archive, ArrowDownToLine, Ban, Banknote, Bath, Bell, Building2, Calculator, Camera, Candy, ChartColumn,
  CheckCircle2, ClipboardList, Coffee, Croissant, CreditCard, CupSoda, Droplet, Droplets, Flame, Gift, History,
  House, Inbox, Info, LayoutGrid, Lightbulb, MapPin, Menu, MessageCircle, Milk, Package, Phone, Popcorn, Repeat,
  Search, Settings, Shield, ShoppingCart, Sparkles, SprayCan, Star, Store, Tag, Timer, TrendingDown, Trophy, Truck,
  Undo2, User, Users, Warehouse, Wheat, Soup, ArrowLeft, LocateFixed, Map as MapIcon, ChevronRight, Navigation,
} from 'lucide-react';

const ICONS = {
  home: House,
  grid: LayoutGrid,
  cart: ShoppingCart,
  package: Package,
  orders: ClipboardList,
  user: User,
  chart: ChartColumn,
  card: CreditCard,
  store: Store,
  undo: Undo2,
  tag: Tag,
  warehouse: Warehouse,
  users: Users,
  settings: Settings,
  menu: Menu,
  shield: Shield,
  bell: Bell,
  gift: Gift,
  flame: Flame,
  timer: Timer,
  inbox: Inbox,
  phone: Phone,
  building: Building2,
  star: Star,
  calculator: Calculator,
  truck: Truck,
  sparkles: Sparkles,
  pin: MapPin,
  back: ArrowLeft,
  locate: LocateFixed,
  map: MapIcon,
  next: ChevronRight,
  route: Navigation,
  check: CheckCircle2,
  repeat: Repeat,
  chat: MessageCircle,
  history: History,
  bulb: Lightbulb,
  search: Search,
  ban: Ban,
  info: Info,
  down: TrendingDown,
  alert: AlertTriangle,
  trophy: Trophy,
  cash: Banknote,
  camera: Camera,
  incoming: ArrowDownToLine,
  archive: Archive,
};

/** Ikonka: <I n="truck" /> */
export default function I({ n, size = 16, className = '', ...rest }) {
  const Cmp = ICONS[n] || Package;
  return <Cmp size={size} strokeWidth={2.1} className={`ic ${className}`} aria-hidden="true" {...rest} />;
}

/* Kategoriya: ikonka + o'z rangi */
export const CATEGORY_STYLE = {
  ichimliklar: { icon: CupSoda, color: '#e5484d' },
  suv: { icon: Droplets, color: '#0b9bd8' },
  shirinliklar: { icon: Candy, color: '#d6409f' },
  gazaklar: { icon: Popcorn, color: '#e8890c' },
  non: { icon: Croissant, color: '#b7791f' },
  sut: { icon: Milk, color: '#3b82f6' },
  yog: { icon: Droplet, color: '#c99a06' },
  baqqollik: { icon: Wheat, color: '#a16207' },
  'choy-kofe': { icon: Coffee, color: '#8b5a2b' },
  konserva: { icon: Soup, color: '#ea580c' },
  gigiyena: { icon: Bath, color: '#0891b2' },
  'maishiy-kimyo': { icon: SprayCan, color: '#7c3aed' },
  boshqa: { icon: Package, color: '#64748b' },
};

export function CatIcon({ id, size = 22, tile = 0, radius = 12 }) {
  const style = CATEGORY_STYLE[id] || CATEGORY_STYLE.boshqa;
  const Cmp = style.icon;
  if (!tile) return <Cmp size={size} color={style.color} strokeWidth={2} aria-hidden="true" />;
  return (
    <span className="cat-tile" style={{ width: tile, height: tile, borderRadius: radius, background: `${style.color}17`, color: style.color }}>
      <Cmp size={size} strokeWidth={2} aria-hidden="true" />
    </span>
  );
}
