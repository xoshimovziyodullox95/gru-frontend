// Ustaning kelish va ko'rik (konsultatsiya) narxi.
// Backend: visit_fee — null (ko'rsatilmagan), 0 (bepul) yoki so'mdagi summa.
import { T } from './T';

export function hasVisitFee(fee) {
  return fee !== null && fee !== undefined && fee !== '' && Number.isFinite(Number(fee));
}

// "50 000 so'm" / "Bepul" / '' (ko'rsatilmagan)
export function formatVisitFee(fee) {
  if (!hasVisitFee(fee)) return '';
  const n = Number(fee);
  if (n === 0) return T('Bepul');
  return `${n.toLocaleString('ru-RU').replace(/\u00a0/g, ' ')} ${T('so‘m')}`;
}

// Forma qiymati (matn) → backendga yuboriladigan qiymat
export function visitFeeToPayload(value) {
  const digits = String(value ?? '').replace(/\D/g, '');
  return digits === '' ? null : Number(digits);
}
