import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, ChevronRight, Clock, Send, Star, X } from 'lucide-react';
import { T } from '../utils/T';
import { getServiceProviders } from '../services/serviceProviders';
import { getImageUrl } from '../utils/imageUrl';
import { SERVICE_ICONS, POPULAR_SERVICES } from '../utils/serviceImages';
import urgent from '../../assets/svc/urgent.webp';
import '../../styles/serviceCats.css';

const TINT = { santexnik: '#cfe6ff', elektrik: '#ffe9a8', konditsioner: '#c9f0e8', 'maishiy-texnika': '#e2d9ff', 'tamirlash-remont': '#ffd9c4', 'tozalash-klining': '#cdf2d8', 'yuk-tashish': '#ffd6d6', 'mebel-montaj-va-tamirlash': '#d9e2ff', 'qulf-ustasi': '#f8d9ee', elektronika: '#cdeefa', 'bir-soatga-usta': '#cfe6ff', 'kunlik-ishchi-mardikor': '#ffe3b8' };

// info[0] ishlatilmaydi (narx ko'rsatilmaydi); vaqt TAXMINIY
const INFO = {
  santexnik: ['80 000 so‘mdan', '~30 daq', 'Kran, quvur, unitaz, suv oqishi, o‘rnatish'],
  elektrik: ['70 000 so‘mdan', '~30 daq', 'Rozetka, simlar, chiroq, avtomat, o‘rnatish'],
  konditsioner: ['150 000 so‘mdan', '~60 daq', 'O‘rnatish, tozalash, ta’mirlash, gaz quyish'],
  'maishiy-texnika': ['100 000 so‘mdan', '~60 daq', 'Kir yuvish mashinasi, muzlatgich, changyutgich'],
  'tamirlash-remont': ['Kelishuv asosida', 'Ko‘rib chiqiladi', 'Xona ta’miri, bo‘yash, pol, devor'],
  'tozalash-klining': ['120 000 so‘mdan', '~2 soat', 'Uy, ofis, ta’mirdan keyin tozalash'],
  'yuk-tashish': ['150 000 so‘mdan', '~60 daq', 'Mebel, texnika, ko‘chish, yuk tashish'],
  'mebel-montaj-va-tamirlash': ['100 000 so‘mdan', '~90 daq', 'Shkaf, stol, krovat yig‘ish va ta’mirlash'],
  'qulf-ustasi': ['80 000 so‘mdan', '~20 daq', 'Qulf almashtirish, eshik ochish'],
  elektronika: ['70 000 so‘mdan', '~60 daq', 'Kompyuter, telefon, televizor ta’miri'],
  'bir-soatga-usta': ['Soatiga', '~60 daq', 'Mayda ishlar uchun usta: osish, mahkamlash, yig‘ish'],
  'kunlik-ishchi-mardikor': ['Kunbay', '~60 daq', 'Bir kunga ishchi: yuk ko‘tarish, qazish, tozalash, qurilishda yordam'],
};
const QUICK = [
  ['santexnik', 'Kran oqyapti', 'Kran oqyapti, ko‘rib tuzatish kerak'],
  ['elektrik', 'Rozetka ishlamayapti', 'Rozetka ishlamayapti, tekshirish kerak'],
  ['konditsioner', 'Konditsioner sovutmayapti', 'Konditsioner sovutmayapti, tekshirish kerak'],
  ['maishiy-texnika', 'Kir mashina ishlamayapti', 'Kir yuvish mashinasi ishlamayapti'],
  ['kunlik-ishchi-mardikor', 'Mardikor kerak', 'Bir kunga ishchi (mardikor) kerak'],
];

const avgRating = (p) => {
  const r = Array.isArray(p.ratings) ? p.ratings : [];
  return r.length ? r.reduce((a, x) => a + Number(x.value || 0), 0) / r.length : 0;
};

// Xizmat oynasidagi ustalar ro'yxati: e'loni, bahosi, sharhlari — bosilsa usta sahifasi
function SheetProviders({ slug, onSeeAll }) {
  const navigate = useNavigate();
  const [state, setState] = useState({ slug: null, list: [] });
  const loading = state.slug !== slug;
  useEffect(() => {
    let alive = true;
    getServiceProviders({ category: slug, limit: 50 })
      .then((res) => {
        const arr = Array.isArray(res.data) ? res.data : res.data?.providers || [];
        // Eng yaxshilari tepada: baho x sharhlar soni, keyin bajarilgan ishlar
        arr.sort((a, b) => (avgRating(b) * Math.log2(2 + (b.ratings?.length || 0)) + (b.completedJobs || 0) * 0.05)
          - (avgRating(a) * Math.log2(2 + (a.ratings?.length || 0)) + (a.completedJobs || 0) * 0.05));
        if (alive) setState({ slug, list: arr });
      })
      .catch(() => { if (alive) setState({ slug, list: [] }); });
    return () => { alive = false; };
  }, [slug]);

  if (loading) {
    return (
      <div className="svc-pros">
        {[0, 1].map((i) => <div key={i} className="svc-pro svc-pro--skel" />)}
      </div>
    );
  }
  if (!state.list.length) {
    return <p className="svc-pros__empty">{T('Bu yo‘nalishda hozircha usta yo‘q — so‘rov qoldiring, usta paydo bo‘lishi bilan taklif yuboradi.')}</p>;
  }
  return (
    <div className="svc-pros">
      <div className="svc-pros__head">
        <b>{T('Ustalar')} · {state.list.length}</b>
        {state.list.length > 3 && <button type="button" onClick={onSeeAll}>{T('Hammasi')} <ChevronRight size={15} /></button>}
      </div>
      {state.list.slice(0, 3).map((p) => {
        const avg = avgRating(p);
        const count = p.ratings?.length || 0;
        const reviews = p.comments?.length || 0;
        return (
          <button key={p._id} type="button" className="svc-pro" onClick={() => navigate(`/service-provider/${p._id}`)}>
            <img src={getImageUrl(p.image)} alt="" loading="lazy" onError={(e) => { e.currentTarget.src = '/images/zumo-placeholder.svg'; }} />
            <span className="svc-pro__body">
              <b>{p.company ? `${p.name} · ${p.company}` : p.name}</b>
              <small>
                {count ? <><Star size={12} /> {avg.toFixed(1)} ({count})</> : T('Yangi usta')}
                {reviews ? ` · ${T('{{n}} sharh', { n: reviews })}` : ''}
                {p.completedJobs ? ` · ${T('{{n}} ta ish', { n: p.completedJobs })}` : ''}
              </small>
              {p.price_range && <em>{p.price_range}</em>}
            </span>
            <ChevronRight size={18} />
          </button>
        );
      })}
    </div>
  );
}

// "Mutaxassis kerakmi?" 1-qadami: tezkor chiplar, jonli kartalar va xizmat haqida pastki oyna
// Xizmat haqida pastki oyna — ikki yo'l: hamma ustalarga so'rov yoki ustani o'zi tanlash.
// Mashhur kartalar ham, "Barcha xizmatlar" ro'yxati ham shu oynani ochadi.
export function ServiceSheet({ slug, label, onClose, onGo, onSeeAll }) {
  const info = INFO[slug];
  return createPortal(
    <div className="svc-sheet-wrap" onClick={onClose}>
      <div className="svc-sheet" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()} style={{ '--tint': TINT[slug] || '#d9e7ff' }}>
        <button type="button" className="svc-sheet__x" onClick={onClose} aria-label={T('Yopish')}><X size={20} /></button>
        <img src={SERVICE_ICONS[slug] || urgent} alt="" />
        <h3>{label}</h3>
        {info && <p>{T(info[2])}</p>}
        {info && (
          <div className="svc-sheet__meta">
            <span><Clock size={16} /> {T(info[1])}</span>
          </div>
        )}
        {/* 1-yo'l: tezkor — so'rov shu yo'nalishdagi hamma ustalarga boradi, ular narx taklif qiladi */}
        <button type="button" className="svc-sheet__go" onClick={() => onGo(slug)}>
          <Send size={18} /> {T('Hamma ustalarga so‘rov yuborish')} <ArrowRight size={18} />
        </button>
        <p className="svc-sheet__hint">{T('Yoki ustani o‘zingiz tanlang — bahosi va sharhlarini ko‘rib, to‘g‘ridan-to‘g‘ri buyurtma bering:')}</p>
        {/* 2-yo'l: ustani o'zi tanlaydi */}
        <SheetProviders slug={slug} onSeeAll={() => onSeeAll(slug)} />
      </div>
    </div>,
    document.body
  );
}

export default function RequestServiceGrid({ flat, onGo }) {
  const navigate = useNavigate();
  const [sheet, setSheet] = useState(null);
  const label = (slug) => flat.find((c) => c.slug === slug)?.label || slug;
  const has = (slug) => flat.some((c) => c.slug === slug);
  const popular = POPULAR_SERVICES.filter(has);
  if (!popular.length) return null;
  return (
    <section className="svc-req">
      <div className="svc-chips">
        {QUICK.filter(([s]) => has(s)).map(([s, t, d], i) => (
          <button key={t} type="button" style={{ '--i': i }} onClick={() => onGo(s, T(d))}>{T(t)}</button>
        ))}
      </div>

      <h2 className="svc-h">{T('Sizga qanday xizmat kerak?')}</h2>
      <div className="svc-pop">
        {has('bir-soatga-usta') && (
          <button type="button" className="svc-urgent" style={{ '--i': 0 }} onClick={() => setSheet('bir-soatga-usta')}>
            <b>{T('Zudlik bilan usta kerakmi?')}</b>
            <small>{T('Bir soat ichida usta chaqiring')}</small>
            <img src={urgent} alt="" />
          </button>
        )}
        {popular.map((s, i) => (
          <button key={s} type="button" className="svc-card" style={{ '--tint': TINT[s], '--i': i + 1 }} onClick={() => setSheet(s)}>
            <span>{label(s)}</span>
            <img src={SERVICE_ICONS[s]} alt="" loading="lazy" />
          </button>
        ))}
      </div>
      <h2 className="svc-h">{T('Barcha xizmatlar')}</h2>

      {sheet && (
        <ServiceSheet
          slug={sheet}
          label={label(sheet)}
          onClose={() => setSheet(null)}
          onGo={(slug) => { setSheet(null); onGo(slug); }}
          onSeeAll={(slug) => { setSheet(null); navigate(`/marketplace/services/${slug}`); }}
        />
      )}
    </section>
  );
}
