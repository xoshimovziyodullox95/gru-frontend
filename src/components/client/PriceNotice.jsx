// So'rov yuborishdan oldin: ilovadagi narx taxminiy, aniq narxni usta joyida ko'rib aytadi.
// Mijoz muammoning hajmini o'zi bilmasligi mumkin — keyin "narx boshqa chiqdi" deb norozi bo'lmasin.
import { createPortal } from 'react-dom';
import { Wrench, Eye, MessageCircleQuestion, Car } from 'lucide-react';
import { formatVisitFee, hasVisitFee } from '../utils/visitFee';
import ZumoBot from '../common/ZumoBot.jsx';
import { T } from '../utils/T';
import '../../styles/priceNotice.css';

export default function PriceNotice({ onClose, onConfirm, targeted = false, visitFee = null }) {
  // Kelish/ko'rik narxi: aniq ustaga — uning summasi; hammaga — umumiy eslatma
  let visitText;
  if (targeted && hasVisitFee(visitFee)) {
    visitText = Number(visitFee) === 0
      ? T('Bu usta kelib ko‘rishni bepul qiladi.')
      : T('Usta kelib ko‘rgani uchun {{fee}} oladi — ishni qildirmasangiz ham shu summani to‘laysiz.', { fee: formatVisitFee(visitFee) });
  } else {
    visitText = T('Ko‘p ustalar kelib ko‘rgani uchun alohida haq oladi — ishni qildirmasangiz ham. Bu summa usta profilida va taklifida ko‘rsatiladi.');
  }

  return createPortal(
    <div className="pn-wrap" onClick={onClose}>
      <div className="pn" role="dialog" aria-modal="true" aria-labelledby="pn-title" onClick={(e) => e.stopPropagation()}>
        <div className="pn__bot"><ZumoBot size={84} emotion="happy" /></div>
        <h3 id="pn-title">{T('Narx haqida muhim')}</h3>
        <ul className="pn__list">
          <li>
            <span className="pn__ic"><MessageCircleQuestion size={18} /></span>
            <span>{T('Ilovada ko‘rsatilgan narx — taxminiy. U ish turiga qarab o‘rtacha hisoblangan.')}</span>
          </li>
          <li>
            <span className="pn__ic"><Eye size={18} /></span>
            <span>{T('Aniq narxni usta kelib, muammoni o‘z ko‘zi bilan ko‘rgandan keyin aytadi.')}</span>
          </li>
          <li>
            <span className="pn__ic"><Wrench size={18} /></span>
            <span>{T('Ba’zan muammo kutilganidan kattaroq chiqadi — buni oldindan bilish qiyin. Usta yangi narxni ilovada taklif qiladi, siz rozi bo‘lsangizgina ish davom etadi.')}</span>
          </li>
          <li>
            <span className="pn__ic"><Car size={18} /></span>
            <span>{visitText}</span>
          </li>
        </ul>
        <button type="button" className="pn__ok" onClick={onConfirm || onClose}>
          {onConfirm ? T('Tushunarli, yuborish') : T('Tushunarli')}
        </button>
        {onConfirm && (
          <button type="button" className="pn__back" onClick={onClose}>{T('Ortga')}</button>
        )}
      </div>
    </div>,
    document.body,
  );
}
