import { T } from '../utils/T';
import { SERVICE_ICONS, POPULAR_SERVICES } from '../utils/serviceImages';
import urgent from '../../assets/svc/urgent.webp';
import '../../styles/serviceCats.css';

// "Mutaxassis kerakmi?" 1-qadami: Profi24 uslubidagi mashhur xizmatlar kartalari (3D ikonkalar)
const TINT = { santexnik: '#cfe6ff', elektrik: '#ffe9a8', konditsioner: '#c9f0e8', 'maishiy-texnika': '#e2d9ff', 'tamirlash-remont': '#ffd9c4', 'tozalash-klining': '#cdf2d8', 'yuk-tashish': '#ffd6d6', 'mebel-montaj-va-tamirlash': '#d9e2ff', 'qulf-ustasi': '#f8d9ee', elektronika: '#cdeefa' };

export default function RequestServiceGrid({ flat, category, onPick }) {
  const label = (slug) => flat.find((c) => c.slug === slug)?.label || slug;
  const has = (slug) => flat.some((c) => c.slug === slug);
  const popular = POPULAR_SERVICES.filter(has);
  if (!popular.length) return null;
  return (
    <section className="svc-req">
      <h2 className="svc-h">{T('Sizga qanday xizmat kerak?')}</h2>
      <div className="svc-pop">
        {has('bir-soatga-usta') && (
          <button type="button" className={`svc-urgent ${category === 'bir-soatga-usta' ? 'is-on' : ''}`} onClick={() => onPick('bir-soatga-usta')}>
            <b>{T('Zudlik bilan usta kerakmi?')}</b>
            <small>{T('Bir soat ichida usta chaqiring')}</small>
            <img src={urgent} alt="" />
          </button>
        )}
        {popular.map((s) => (
          <button key={s} type="button" className={`svc-card ${category === s ? 'is-on' : ''}`} style={{ '--tint': TINT[s] }} onClick={() => onPick(s)}>
            <span>{label(s)}</span>
            <img src={SERVICE_ICONS[s]} alt="" loading="lazy" />
          </button>
        ))}
      </div>
      <h2 className="svc-h">{T('Barcha xizmatlar')}</h2>
    </section>
  );
}
