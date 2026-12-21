// Usta narxi yordamchilari (PriceField.jsx va formalar uchun).
// Server tomonidagi utils/priceRange.js bilan bir xil ko'rinish.
import { T } from './T';

export const EMPTY_PRICE = { min: '', max: '', currency: 'UZS', unit: 'job', negotiable: false };

export const PRICE_UNITS = [
  ['job', 'ish uchun'],
  ['hour', 'soatiga'],
  ['day', 'kuniga'],
  ['m2', 'm² uchun'],
  ['m', 'metr uchun'],
  ['piece', 'dona uchun'],
];

export const pretty = (digits) => (digits ? Number(digits).toLocaleString('ru-RU').replace(/\u00a0/g, ' ') : '');
export const onlyDigits = (v) => String(v ?? '').replace(/\D/g, '').slice(0, 12);

/* Serverdagi utils/priceRange.js bilan bir xil ko'rinish (oldindan ko'rish uchun) */
export function composePrice({ min, max, currency, unit, negotiable }) {
  const lo = Number(onlyDigits(min)) || 0;
  const hi = Number(onlyDigits(max)) || 0;
  if (!lo && !hi) return negotiable ? T('Kelishiladi') : '';
  const usd = currency === 'USD';
  const money = (n) => (usd ? `$${pretty(n)}` : `${pretty(n)} ${T('so‘m')}`);
  let text;
  if (lo && hi && hi > lo) text = usd ? `$${pretty(lo)} – $${pretty(hi)}` : `${pretty(lo)} – ${pretty(hi)} ${T('so‘m')}`;
  else if (lo) text = negotiable ? `${money(lo)} ${T('dan')}` : money(lo);
  else text = `${money(hi)} ${T('gacha')}`;
  const unitLabel = PRICE_UNITS.find(([key]) => key === unit && key !== 'job');
  if (unitLabel) text += ` (${T(unitLabel[1])})`;
  if (negotiable && lo) text += `, ${T('kelishiladi')}`;
  return text;
}

/* Serverga yuboriladigan maydonlar */
export function pricePayload(value) {
  const v = { ...EMPTY_PRICE, ...value };
  return {
    price_min: onlyDigits(v.min) ? Number(onlyDigits(v.min)) : null,
    price_max: onlyDigits(v.max) ? Number(onlyDigits(v.max)) : null,
    price_currency: v.currency,
    price_unit: v.unit,
    price_negotiable: Boolean(v.negotiable),
    price_range: composePrice(v),
  };
}

/* Serverdan kelgan usta ma'lumotidan maydon qiymati */
export function priceFromProvider(p = {}) {
  return {
    min: p.price_min ? String(p.price_min) : '',
    max: p.price_max ? String(p.price_max) : '',
    currency: p.price_currency === 'USD' ? 'USD' : 'UZS',
    unit: p.price_unit || 'job',
    negotiable: Boolean(p.price_negotiable),
  };
}
