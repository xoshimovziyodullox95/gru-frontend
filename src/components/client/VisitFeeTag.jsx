// Usta taklifida: "Kelish va ko'rik: 50 000 so'm" — mijoz ishni qildirmasa ham to'laydigan summa
import { formatVisitFee, hasVisitFee } from '../utils/visitFee';
import { T } from '../utils/T';
import '../../styles/visitFee.css';

export default function VisitFeeTag({ fee }) {
  if (!hasVisitFee(fee)) return null;
  return (
    <span className="vf-badge rt-row__visit">
      {T('Kelish va ko‘rik')}: {formatVisitFee(fee)}
    </span>
  );
}
