// "Kelish va ko'rik narxi" maydoni — usta ro'yxatdan o'tishda va tahrirlashda.
// value: '' (ko'rsatilmagan), '0' (bepul) yoki raqamlar qatori.
import { T } from '../utils/T';
import '../../styles/visitFee.css';

const pretty = (digits) => (digits ? Number(digits).toLocaleString('ru-RU').replace(/\u00a0/g, ' ') : '');

export default function VisitFeeField({ value, onChange, id = 'visit-fee' }) {
  const digits = String(value ?? '').replace(/\D/g, '');
  const isFree = digits === '0';

  return (
    <div className="vf-field">
      <label htmlFor={id}>{T('Kelish va ko‘rik narxi')}</label>
      <p className="vf-hint">
        {T('Mijoz ishni qildirmasa ham, kelib ko‘rganingiz uchun oladigan summa. Mijoz buni usta chaqirishdan oldin ko‘radi.')}
      </p>
      <div className="vf-row">
        <div className={`vf-input${isFree ? ' is-disabled' : ''}`}>
          <input
            id={id}
            inputMode="numeric"
            autoComplete="off"
            placeholder={T('Masalan: 50 000')}
            value={isFree ? '' : pretty(digits)}
            disabled={isFree}
            onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 9))}
          />
          <span>{T('so‘m')}</span>
        </div>
        <label className="vf-free">
          <input type="checkbox" checked={isFree} onChange={(e) => onChange(e.target.checked ? '0' : '')} />
          {T('Bepul')}
        </label>
      </div>
    </div>
  );
}
