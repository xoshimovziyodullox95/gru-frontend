// Usta narxi: dan / gacha + so'm yoki $ + birlik. Avval erkin matn edi va
// "700 15000" kabi yozuvlardan so'mmi, dollarmi bilib bo'lmasdi.
// value: { min, max, currency: 'UZS'|'USD', unit, negotiable }
import { T } from '../utils/T';
import { EMPTY_PRICE, PRICE_UNITS, composePrice, onlyDigits, pretty } from '../utils/price';
import '../../styles/priceField.css';

export default function PriceField({ value, onChange, id = 'price', legacyText = '' }) {
  const v = { ...EMPTY_PRICE, ...value };
  const set = (patch) => onChange({ ...v, ...patch });
  const preview = composePrice(v);
  const cur = v.currency === 'USD' ? '$' : T('so‘m');

  return (
    <div className="pf-field">
      <label htmlFor={`${id}-min`}>{T('Xizmat narxi')}</label>

      <div className="pf-currency" role="radiogroup" aria-label={T('Valyuta')}>
        {[['UZS', T('So‘m')], ['USD', T('Dollar ($)')]].map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="radio"
            aria-checked={v.currency === key}
            className={v.currency === key ? 'is-active' : ''}
            onClick={() => set({ currency: key })}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="pf-row">
        <div className="pf-input">
          <input
            id={`${id}-min`}
            inputMode="numeric"
            autoComplete="off"
            placeholder={T('dan')}
            value={pretty(onlyDigits(v.min))}
            onChange={(e) => set({ min: onlyDigits(e.target.value) })}
          />
          <span>{cur}</span>
        </div>
        <span className="pf-dash">–</span>
        <div className="pf-input">
          <input
            id={`${id}-max`}
            inputMode="numeric"
            autoComplete="off"
            placeholder={T('gacha')}
            value={pretty(onlyDigits(v.max))}
            onChange={(e) => set({ max: onlyDigits(e.target.value) })}
          />
          <span>{cur}</span>
        </div>
      </div>

      <div className="pf-row pf-row--meta">
        <select
          aria-label={T('Narx nima uchun')}
          value={v.unit}
          onChange={(e) => set({ unit: e.target.value })}
        >
          {PRICE_UNITS.map(([key, label]) => (
            <option key={key} value={key}>{T(label)}</option>
          ))}
        </select>
        <label className="pf-check">
          <input type="checkbox" checked={v.negotiable} onChange={(e) => set({ negotiable: e.target.checked })} />
          {T('Kelishiladi')}
        </label>
      </div>

      {preview ? (
        <p className="pf-preview">
          {T('Mijozlar ko‘radi:')} <strong>{preview}</strong>
        </p>
      ) : legacyText ? (
        <p className="pf-preview pf-preview--old">
          {T('Hozirgi narx:')} <strong>{legacyText}</strong>. {T('Valyutasi aniq bo‘lishi uchun qaytadan kiriting.')}
        </p>
      ) : null}
    </div>
  );
}
