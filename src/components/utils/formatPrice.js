// src/utils/formatPrice.js
import i18n from './i18n';
import { currentLocale } from './i18nHelpers';
import { T } from './T';

// opts.negotiable — e'lonchi narx yozmay "Kelishiladi"ni belgilagan (narx 0 bo'lsa "Tekin" emas)
export function formatPrice(price, currency, opts = {}) {
  if (price === undefined || price === null || price === '') return null;

  if (Number(price) === 0 && opts.negotiable) return T('Narx kelishiladi');

  // Narxi 0 — "Otdam darom" e'lonlari
  if (price === 0) return T('Tekin');

  // Agar currency mavjud bo'lmasa, default UZS
  const cur = currency || 'UZS';
  const formatted = typeof price === 'number' ? price.toLocaleString(currentLocale()) : price;

  return cur === 'UZS' ? `${formatted} ${i18n.t('common.sum', 'so‘m')}` : `$${formatted}`;
}

// E'lon (equipment) obyektidan narx matni: "Kelishiladi" belgisini hisobga oladi
export function formatListingPrice(item) {
  if (!item) return null;
  return formatPrice(item.price, item.currency, { negotiable: Boolean(item.attributes?.negotiable) });
}
