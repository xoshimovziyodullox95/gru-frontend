import { useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, Clock, X } from 'lucide-react';
import { T } from '../utils/T';
import { SERVICE_ICONS, POPULAR_SERVICES } from '../utils/serviceImages';
import urgent from '../../assets/svc/urgent.webp';
import '../../styles/serviceCats.css';

const TINT = { santexnik: '#cfe6ff', elektrik: '#ffe9a8', konditsioner: '#c9f0e8', 'maishiy-texnika': '#e2d9ff', 'tamirlash-remont': '#ffd9c4', 'tozalash-klining': '#cdf2d8', 'yuk-tashish': '#ffd6d6', 'mebel-montaj-va-tamirlash': '#d9e2ff', 'qulf-ustasi': '#f8d9ee', elektronika: '#cdeefa', 'bir-soatga-usta': '#cfe6ff' };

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
};
const QUICK = [
  ['santexnik', 'Kran oqyapti', 'Kran oqyapti, ko‘rib tuzatish kerak'],
  ['elektrik', 'Rozetka ishlamayapti', 'Rozetka ishlamayapti, tekshirish kerak'],
  ['konditsioner', 'Konditsioner sovutmayapti', 'Konditsioner sovutmayapti, tekshirish kerak'],
  ['maishiy-texnika', 'Kir mashina ishlamayapti', 'Kir yuvish mashinasi ishlamayapti'],
];

// "Mutaxassis kerakmi?" 1-qadami: tezkor chiplar, jonli kartalar va xizmat haqida pastki oyna
export default function RequestServiceGrid({ flat, onGo }) {
  const [sheet, setSheet] = useState(null);
  const label = (slug) => flat.find((c) => c.slug === slug)?.label || slug;
  const has = (slug) => flat.some((c) => c.slug === slug);
  const popular = POPULAR_SERVICES.filter(has);
  if (!popular.length) return null;
  const info = sheet && INFO[sheet];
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

      {sheet && createPortal(
        <div className="svc-sheet-wrap" onClick={() => setSheet(null)}>
          <div className="svc-sheet" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()} style={{ '--tint': TINT[sheet] }}>
            <button type="button" className="svc-sheet__x" onClick={() => setSheet(null)} aria-label={T('Yopish')}><X size={20} /></button>
            <img src={SERVICE_ICONS[sheet] || urgent} alt="" />
            <h3>{label(sheet)}</h3>
            <p>{T(info[2])}</p>
            <div className="svc-sheet__meta">
              <span><Clock size={16} /> {T(info[1])}</span>
            </div>
            <button type="button" className="svc-sheet__go" onClick={() => { const s = sheet; setSheet(null); onGo(s); }}>
              {T('Davom etish')} <ArrowRight size={18} />
            </button>
          </div>
        </div>,
        document.body
      )}
    </section>
  );
}
