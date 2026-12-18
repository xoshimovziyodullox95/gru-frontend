import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { del, get, patch, post } from '../../api';
import { useApp, useMoney } from '../../store';
import { Field, Loader, PageHead, ProductThumb, useAction } from '../../components/ui';
import I from '../../components/Icon';

const EMPTY = {
  name: '', brand: '', category: '', unit: 'blok', packInfo: '', image: '', description: '', basePrice: '',
  priceTiers: [], promo: { buyQty: 0, freeQty: 0, text: '' }, mode: 'normal', dailyLimit: 0, minQty: 1, nasiyaAllowed: true, active: true,
};

/** Rasmni 600px gacha kichraytirib data URL qiladi */
function resizeImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 600 / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function ProductForm() {
  const { id } = useParams();
  const isNew = id === 'new';
  const nav = useNavigate();
  const { t, meta, lang } = useApp();
  const money = useMoney();
  const [p, setP] = useState(isNew ? EMPTY : null);
  const [busy, run] = useAction();

  useEffect(() => {
    if (isNew) return;
    get('/company/products').then((d) => {
      const found = d.products.find((x) => x._id === id);
      setP(found ? { ...EMPTY, ...found, promo: { ...EMPTY.promo, ...found.promo } } : EMPTY);
    });
  }, [id, isNew]);

  if (!p) return <Loader />;
  const set = (k, v) => setP({ ...p, [k]: v });
  const setTier = (i, k, v) => set('priceTiers', p.priceTiers.map((x, j) => (j === i ? { ...x, [k]: v } : x)));

  const save = (e) => {
    e.preventDefault();
    run(async () => {
      const body = {
        ...p,
        basePrice: Number(p.basePrice),
        priceTiers: p.priceTiers.map((x) => ({ minQty: Number(x.minQty), price: Number(x.price) })),
        promo: { ...p.promo, buyQty: Number(p.promo.buyQty), freeQty: Number(p.promo.freeQty) },
      };
      if (isNew) await post('/company/products', body);
      else await patch(`/company/products/${id}`, body);
      nav('/work/products');
    }, t('saved'));
  };

  return (
    <div className="page">
      <PageHead back title={isNew ? t('new_product') : p.name} />
      <form className="form" onSubmit={save}>
        <div className="card form">
          <div className="row gap">
            <ProductThumb product={p} size={80} />
            <label className="btn">
              <I n="camera" /> {t('choose_image')}
              <input type="file" accept="image/*" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (f) set('image', await resizeImage(f)); }} />
            </label>
            {p.image && <button type="button" className="link small" onClick={() => set('image', '')}>{t('delete')}</button>}
          </div>
          <Field label={t('product_name')}><input required value={p.name} onChange={(e) => set('name', e.target.value)} /></Field>
          <div className="grid2">
            <Field label={t('brand')}><input value={p.brand} onChange={(e) => set('brand', e.target.value)} /></Field>
            <Field label={t('category')}>
              <select required value={p.category} onChange={(e) => set('category', e.target.value)}>
                <option value="" disabled>—</option>
                {meta.categories.map((c) => <option key={c.id} value={c.id}>{c[lang] || c.uz}</option>)}
              </select>
            </Field>
            <Field label={t('unit')}>
              <select value={p.unit} onChange={(e) => set('unit', e.target.value)}>
                {meta.units.map((u) => <option key={u} value={u}>{u}</option>)}
              </select>
            </Field>
            <Field label={t('pack_info')}><input value={p.packInfo} onChange={(e) => set('packInfo', e.target.value)} /></Field>
          </div>
          <Field label={t('description')}><textarea rows={2} value={p.description} onChange={(e) => set('description', e.target.value)} /></Field>
        </div>

        <div className="card form">
          <Field label={t('base_price')} hint={p.basePrice ? money(p.basePrice) : ''}>
            <input required inputMode="numeric" value={p.basePrice} onChange={(e) => set('basePrice', e.target.value.replace(/\D/g, ''))} />
          </Field>
          <div className="field__label"><I n="down" /> {t('price_tiers')}</div>
          <small className="muted">{t('tiers_hint')}</small>
          {p.priceTiers.map((x, i) => (
            // eslint-disable-next-line react/no-array-index-key
            <div key={i} className="row gap">
              <input inputMode="numeric" placeholder={t('min_qty_short')} value={x.minQty} onChange={(e) => setTier(i, 'minQty', e.target.value.replace(/\D/g, ''))} />
              <span>→</span>
              <input inputMode="numeric" placeholder={t('unit_price')} value={x.price} onChange={(e) => setTier(i, 'price', e.target.value.replace(/\D/g, ''))} />
              <button type="button" className="icon-btn" onClick={() => set('priceTiers', p.priceTiers.filter((_, j) => j !== i))}>×</button>
            </div>
          ))}
          <button type="button" className="btn btn--sm" onClick={() => set('priceTiers', [...p.priceTiers, { minQty: '', price: '' }])}>+ {t('add_tier')}</button>
        </div>

        <div className="card form">
          <div className="field__label"><I n="gift" /> {t('promo')}</div>
          <div className="grid2">
            <Field label={t('promo_buy')}><input inputMode="numeric" value={p.promo.buyQty} onChange={(e) => set('promo', { ...p.promo, buyQty: e.target.value.replace(/\D/g, '') })} /></Field>
            <Field label={t('promo_free')}><input inputMode="numeric" value={p.promo.freeQty} onChange={(e) => set('promo', { ...p.promo, freeQty: e.target.value.replace(/\D/g, '') })} /></Field>
          </div>
          <Field label={t('promo_label')}><input value={p.promo.text} onChange={(e) => set('promo', { ...p.promo, text: e.target.value })} /></Field>
        </div>

        <div className="card form">
          <Field label={t('mode')}>
            <select value={p.mode} onChange={(e) => set('mode', e.target.value)}>
              {['normal', 'limited', 'push'].map((m) => <option key={m} value={m}>{t(`mode_${m}`)}</option>)}
            </select>
          </Field>
          {p.mode === 'limited' && (
            <Field label={t('daily_limit')}><input inputMode="numeric" value={p.dailyLimit} onChange={(e) => set('dailyLimit', e.target.value.replace(/\D/g, ''))} /></Field>
          )}
          <Field label={t('min_qty')}><input inputMode="numeric" value={p.minQty} onChange={(e) => set('minQty', e.target.value.replace(/\D/g, ''))} /></Field>
          <label className="check"><input type="checkbox" checked={p.nasiyaAllowed} onChange={(e) => set('nasiyaAllowed', e.target.checked)} /> {t('nasiya_allowed')}</label>
          <label className="check"><input type="checkbox" checked={p.active} onChange={(e) => set('active', e.target.checked)} /> {t('active')}</label>
        </div>

        <button type="submit" className="btn btn--primary btn--block" disabled={busy}>{t('save')}</button>
        {!isNew && p.active && (
          <button type="button" className="btn btn--danger btn--block" disabled={busy} onClick={() => run(async () => { await del(`/company/products/${id}`); nav('/work/products'); }, t('saved'))}>{t('delete')}</button>
        )}
      </form>
    </div>
  );
}
