import { useState } from 'react';
import { Link } from 'react-router-dom';
import { get, post } from '../../api';
import { useApp, useMoney } from '../../store';
import { Badge, Empty, ErrorBox, Loader, Modal, PageHead, ProductThumb, useAction, useLoad } from '../../components/ui';
import I from '../../components/Icon';

export default function Products() {
  const { t, me, catLabel } = useApp();
  const money = useMoney();
  const [q, setQ] = useState('');
  const [picker, setPicker] = useState(false);
  const { data, loading, error, reload } = useLoad(() => get('/company/products'), []);
  const manage = me.role !== 'agent';
  const list = (data?.products || []).filter((p) => !q || p.name.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="page">
      <PageHead title={t('products_title')} right={manage && <Link to="/work/products/new" className="btn btn--sm">+ {t('new_product')}</Link>} />
      {manage && (
        <button type="button" className="card template-cta" onClick={() => setPicker(true)}>
          <span className="icon-circle"><I n="sparkles" size={20} /></span>
          <span className="grow"><b>{t('tpl_title')}</b><small className="muted block">{t('tpl_sub')}</small></span>
          <span className="chev">›</span>
        </button>
      )}
      {picker && <TemplatePicker existing={data?.products || []} onClose={() => setPicker(false)} onDone={() => { setPicker(false); reload(); }} />}
      <div className="filters"><input placeholder={t('search')} value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <ErrorBox error={error} onRetry={reload} />
      {loading ? <Loader /> : !list.length ? <Empty icon="tag" text={t('no_company_products')} /> : (
        <div className="list">
          {list.map((p) => (
            <Link key={p._id} to={manage ? `/work/products/${p._id}` : '#'} className={`card pcard__main ${p.active ? '' : 'faded'}`}>
              <ProductThumb product={p} size={56} />
              <div className="grow">
                <b>{p.name}</b>
                <div className="small muted">{catLabel(p.category)} · {p.unit}{p.packInfo ? ` (${p.packInfo})` : ''}</div>
                <div className="small"><b>{money(p.basePrice)}</b>{p.priceTiers?.length ? ` · ${p.priceTiers.map((x) => `${x.minQty}+ → ${money(x.price)}`).join(', ')}` : ''}</div>
                <div className="badges">
                  {!p.active && <Badge>{t('hidden')}</Badge>}
                  {p.mode === 'limited' && <Badge color="violet"><I n="timer" /> {p.soldToday}/{p.dailyLimit}</Badge>}
                  {p.mode === 'push' && <Badge color="amber"><I n="flame" /> {t('push_badge')}</Badge>}
                  {p.promo?.buyQty > 0 && <Badge color="green"><I n="gift" /> {p.promo.buyQty}+{p.promo.freeQty}</Badge>}
                  <Badge color={p.stockTotal > 0 ? 'blue' : 'red'}><I n="warehouse" /> {t('stock_total', { n: p.stockTotal })}</Badge>
                  {p.soldToday > 0 && p.mode !== 'limited' && <Badge>{t('sold_today', { n: p.soldToday })}</Badge>}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

/** Tayyor katalog: haqiqiy mahsulotlar rasmi va razmerlari bilan — faqat narx kiritiladi */
function TemplatePicker({ existing, onClose, onDone }) {
  const { t, meta, catLabel } = useApp();
  const money = useMoney();
  const [sel, setSel] = useState({});
  const [qtys, setQtys] = useState({});
  const [open, setOpen] = useState({});
  const [cat, setCat] = useState('');
  const [q, setQ] = useState('');
  const [busy, run] = useAction();
  const have = new Set(existing.map((p) => p.name.toLowerCase()));
  const all = meta.templates || [];
  const cats = [...new Set(all.map((x) => x.category))];
  const needle = q.trim().toLowerCase();
  const list = all.filter((x) => (!cat || x.category === cat) && (!needle || `${x.name} ${x.brand}`.toLowerCase().includes(needle)));
  const families = [];
  for (const x of list) {
    const fam = x.family || x.name;
    let f = families.find((y) => y.name === fam);
    if (!f) { f = { name: fam, items: [] }; families.push(f); }
    f.items.push(x);
  }
  const chosen = Object.entries(sel).filter(([, v]) => Number(v) > 0);
  const save = () => run(async () => {
    for (const [key, price] of chosen) {
      const tpl = all.find((x) => x.key === key);
      const { product } = await post('/company/products', { ...tpl, key: undefined, family: undefined, size: undefined, basePrice: Number(price) });
      if (Number(qtys[key]) > 0) await post('/company/stock/in', { productId: product._id, qty: Number(qtys[key]), note: t('tpl_initial') });
    }
    onDone();
  }, t('saved'));
  return (
    <Modal title={t('tpl_title')} onClose={onClose} footer={<button type="button" className="btn btn--primary btn--block" disabled={busy || !chosen.length} onClick={save}>{t('tpl_add', { n: chosen.length })}</button>}>
      <div className="alert alert--info small"><I n="info" /><div>{t('tpl_hint')}</div></div>
      <input className="tpl-search" placeholder={t('search')} value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="tpl-cats">
        <button type="button" className={`chip ${!cat ? 'chip--on' : ''}`} onClick={() => setCat('')}>{t('all')}</button>
        {cats.map((c) => <button key={c} type="button" className={`chip ${cat === c ? 'chip--on' : ''}`} onClick={() => setCat(c)}>{catLabel(c)}</button>)}
      </div>
      {!families.length && <small className="muted">{t('nothing_found')}</small>}
      {families.map((f) => {
        const cur = f.items.find((x) => x.key === open[f.name]) || f.items[0];
        const picked = f.items.filter((x) => Number(sel[x.key]) > 0).length;
        const added = have.has(cur.name.toLowerCase());
        return (
          <div key={f.name} className={`tpl-fam${picked ? ' tpl-row--on' : ''}`}>
            <div className="tpl-fam__head">
              <ProductThumb product={cur} size={64} />
              <div className="grow">
                <b>{f.name}</b>{picked > 0 && <span className="badge badge--green" style={{ marginLeft: 6 }}>{picked}</span>}
                <div className="small muted">{catLabel(cur.category)}</div>
                {f.items.length > 1 && (
                  <div className="tpl-sizes">
                    {f.items.map((x) => (
                      <button key={x.key} type="button" onClick={() => setOpen({ ...open, [f.name]: x.key })}
                        className={`size-chip${x.key === cur.key ? ' is-cur' : ''}${Number(sel[x.key]) > 0 ? ' is-picked' : ''}${have.has(x.name.toLowerCase()) ? ' is-have' : ''}`}>
                        {x.size || x.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div className="tpl-fam__body">
              <div className="small"><b>{cur.name}</b> · {cur.unit}{cur.packInfo ? ` (${cur.packInfo})` : ''}</div>
              {added ? <small className="muted"><I n="check" /> {t('tpl_have')}</small> : (
                <>
                  <div className="tpl-inputs">
                    <input inputMode="numeric" placeholder={t('tpl_price')} value={sel[cur.key] || ''} onChange={(e) => setSel({ ...sel, [cur.key]: e.target.value.replace(/\D/g, '') })} />
                    <input inputMode="numeric" placeholder={t('tpl_qty')} value={qtys[cur.key] || ''} onChange={(e) => setQtys({ ...qtys, [cur.key]: e.target.value.replace(/\D/g, '') })} />
                  </div>
                  {Number(sel[cur.key]) > 0 && <small className="green">{money(sel[cur.key])} / {cur.unit}</small>}
                </>
              )}
            </div>
          </div>
        );
      })}
    </Modal>
  );
}
