import { useMemo, useState } from 'react';
import { get, post } from '../../api';
import { useApp, useDate } from '../../store';
import { Badge, Field, Loader, Modal, PageHead, ProductThumb, useAction, useLoad } from '../../components/ui';
import I from '../../components/Icon';

const LOW = 10; // shundan kam bo'lsa "kam qoldi"

/** Ombor: kirim (zavoddan) → markaziy ombor → tumanlarga taqsimlash → sotuvda avtomatik ayriladi */
export default function Stock() {
  const { t, me } = useApp();
  const date = useDate();
  const manage = me.role === 'owner' || me.role === 'manager';
  const myDistricts = me.role === 'agent' ? (me.memberships.find((m) => m.company._id === me.company?._id)?.districts || []) : null;
  const { data, loading, reload } = useLoad(async () => {
    const [products, stock] = await Promise.all([get('/company/products'), get('/company/stock')]);
    return { products: products.products.filter((p) => p.active), moves: stock.moves };
  }, []);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');
  const [inFor, setInFor] = useState(null);
  const [distFor, setDistFor] = useState(null);
  const [showHelp, setShowHelp] = useState(() => !localStorage.getItem('zb_stock_help'));

  const districts = useMemo(() => {
    const all = me.company?.districts?.length ? me.company.districts : [];
    return myDistricts ? all.filter((d) => myDistricts.includes(d)) : all;
  }, [me, myDistricts]);

  if (loading && !data) return <Loader />;

  const rows = data.products.map((p) => {
    const central = p.stock?._central || 0;
    const inDistricts = districts.reduce((s, d) => s + Math.max(0, p.stock?.[d] || 0), 0);
    const empty = districts.filter((d) => (p.stock?.[d] || 0) <= 0);
    return { p, central, inDistricts, total: central + inDistricts, empty };
  });
  const totals = rows.reduce((a, r) => ({ central: a.central + r.central, districts: a.districts + r.inDistricts }), { central: 0, districts: 0 });
  const lowCount = rows.filter((r) => r.total < LOW || r.empty.length).length;
  const shown = rows
    .filter((r) => !q || r.p.name.toLowerCase().includes(q.toLowerCase()))
    .filter((r) => (filter === 'low' ? r.total < LOW || r.empty.length : true))
    .sort((a, b) => a.total - b.total);

  const closeHelp = () => { localStorage.setItem('zb_stock_help', '1'); setShowHelp(false); };

  return (
    <div className="page">
      <PageHead title={t('stock_title')} right={<button type="button" className="icon-btn" onClick={() => setShowHelp(true)} aria-label="help"><I n="info" size={18} /></button>} />

      {showHelp && (
        <div className="card stock-help">
          <div className="row between"><b>{t('stock_how')}</b><button type="button" className="link small" onClick={closeHelp}>{t('got_it')}</button></div>
          <div className="stock-flow">
            <div><span className="flow-n">1</span><b>{t('stock_step1')}</b><small>{t('stock_step1_sub')}</small></div>
            <div><span className="flow-n">2</span><b>{t('stock_step2')}</b><small>{t('stock_step2_sub')}</small></div>
            <div><span className="flow-n">3</span><b>{t('stock_step3')}</b><small>{t('stock_step3_sub')}</small></div>
          </div>
          <small className="muted">{t('stock_who')}</small>
        </div>
      )}

      <div className="stats">
        <div className="stat stat--blue"><span className="stat__icon"><I n="warehouse" size={18} /></span><small>{t('central')}</small><b>{totals.central}</b></div>
        <div className="stat"><span className="stat__icon"><I n="truck" size={18} /></span><small>{t('in_districts')}</small><b>{totals.districts}</b></div>
        <button type="button" className={`stat ${lowCount ? 'stat--red' : 'stat--green'}`} style={{ textAlign: 'left', font: 'inherit', cursor: 'pointer' }} onClick={() => setFilter(filter === 'low' ? 'all' : 'low')}>
          <span className="stat__icon"><I n="alert" size={18} /></span><small>{t('low_stock')}</small><b>{lowCount}</b>
        </button>
      </div>

      <div className="filters">
        <input placeholder={t('search')} value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="chips">
        <button type="button" className={`chip${filter === 'all' ? ' chip--on' : ''}`} onClick={() => setFilter('all')}>{t('tab_all')} ({rows.length})</button>
        <button type="button" className={`chip${filter === 'low' ? ' chip--on' : ''}`} onClick={() => setFilter('low')}><I n="alert" size={14} /> {t('low_stock')} ({lowCount})</button>
      </div>

      <div className="list">
        {shown.map(({ p, central, total, empty }) => (
          <div key={p._id} className={`card stock-card${total < LOW ? ' card--warn' : ''}`}>
            <div className="row gap">
              <ProductThumb product={p} size={52} />
              <div className="grow">
                <b>{p.name}</b>
                <div className="small muted">{p.unit}{p.packInfo ? ` · ${p.packInfo}` : ''}</div>
              </div>
              <div className="stock-total"><b>{total}</b><small>{t('total_short')}</small></div>
            </div>
            <div className="stock-chips">
              <span className="stock-chip stock-chip--central"><I n="warehouse" size={13} /> {t('central')}: <b>{central}</b></span>
              {districts.map((d) => {
                const n = p.stock?.[d] || 0;
                return <span key={d} className={`stock-chip${n <= 0 ? ' stock-chip--empty' : n < LOW ? ' stock-chip--low' : ''}`}>{d}: <b>{n}</b></span>;
              })}
            </div>
            {empty.length > 0 && <div className="small red"><I n="alert" size={13} /> {t('empty_in', { d: empty.join(', ') })}</div>}
            {manage && (
              <div className="row gap">
                <button type="button" className="btn btn--sm grow" onClick={() => setInFor(p)}><I n="incoming" size={15} /> {t('stock_in')}</button>
                <button type="button" className="btn btn--sm btn--primary grow" disabled={!central} onClick={() => setDistFor(p)}><I n="truck" size={15} /> {t('stock_distribute')}</button>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="card">
        <h4><I n="history" /> {t('moves')}</h4>
        {!data.moves.length && <small className="muted">{t('empty')}</small>}
        {data.moves.slice(0, 15).map((m) => (
          <div key={m._id} className="move">
            <span className={`move__icon move__icon--${m.type}`}><I n={m.type === 'in' ? 'incoming' : m.type === 'distribute' ? 'truck' : m.type === 'sale' ? 'cart' : m.type === 'return' ? 'undo' : 'settings'} size={15} /></span>
            <div className="grow">
              <div className="small"><b>{t(`mv_${m.type}`)}</b> · {m.productId?.name}{m.toDistrict ? ` → ${m.toDistrict}` : ''}{m.fromDistrict ? ` (${m.fromDistrict})` : ''}</div>
              <div className="small muted">{m.by ? `${m.by.name}${m.by.role ? ` (${t(`role_${m.by.role}`)})` : ''} · ` : ''}{date(m.createdAt, true)}{m.note ? ` · ${m.note}` : ''}</div>
            </div>
            <b className={m.type === 'sale' ? 'red' : 'green'}>{m.type === 'sale' ? '−' : '+'}{Math.abs(m.qty)}</b>
          </div>
        ))}
      </div>

      {inFor && <InModal product={inFor} onClose={() => setInFor(null)} onDone={() => { setInFor(null); reload(); }} />}
      {distFor && <DistModal product={distFor} districts={districts} onClose={() => setDistFor(null)} onDone={() => { setDistFor(null); reload(); }} />}
    </div>
  );
}

function InModal({ product, onClose, onDone }) {
  const { t } = useApp();
  const [qty, setQty] = useState('');
  const [note, setNote] = useState('');
  const [busy, run] = useAction();
  const submit = () => run(async () => { await post('/company/stock/in', { productId: product._id, qty: Number(qty), note }); onDone(); }, t('saved'));
  return (
    <Modal title={t('stock_in')} onClose={onClose} footer={<button type="button" className="btn btn--primary btn--block" disabled={busy || !Number(qty)} onClick={submit}>{t('save')} {qty ? `(+${qty})` : ''}</button>}>
      <div className="row gap"><ProductThumb product={product} size={48} /><b>{product.name}</b></div>
      <div className="alert alert--info small"><I n="info" /><div>{t('stock_in_hint')}</div></div>
      <Field label={`${t('qty')} (${product.unit})`}><input autoFocus inputMode="numeric" value={qty} onChange={(e) => setQty(e.target.value.replace(/\D/g, ''))} placeholder="100" /></Field>
      <Field label={t('comment')}><input value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('stock_in_note_ph')} /></Field>
    </Modal>
  );
}

function DistModal({ product, districts, onClose, onDone }) {
  const { t } = useApp();
  const [parts, setParts] = useState({});
  const [busy, run] = useAction();
  const central = product.stock?._central || 0;
  const sum = Object.values(parts).reduce((s, n) => s + (Number(n) || 0), 0);
  const evenly = () => {
    const each = Math.floor(central / Math.max(1, districts.length));
    setParts(Object.fromEntries(districts.map((d) => [d, String(each)])));
  };
  const submit = () => run(async () => {
    await post('/company/stock/distribute', { productId: product._id, parts: Object.entries(parts).filter(([, n]) => Number(n) > 0).map(([district, qty]) => ({ district, qty: Number(qty) })) });
    onDone();
  }, t('saved'));
  return (
    <Modal title={t('stock_distribute')} onClose={onClose} footer={<button type="button" className="btn btn--primary btn--block" disabled={busy || !sum || sum > central} onClick={submit}>{t('confirm')} ({sum})</button>}>
      <div className="row gap"><ProductThumb product={product} size={48} /><div><b>{product.name}</b><div className="small muted">{t('central')}: <b>{central}</b> → <b className={sum > central ? 'red' : ''}>{central - sum}</b></div></div></div>
      <button type="button" className="link small" onClick={evenly}>{t('split_evenly')}</button>
      {districts.map((d) => (
        <div key={d} className="row between gap">
          <span className="small">{d} <Badge color="gray">{product.stock?.[d] || 0}</Badge></span>
          <input className="qty-input" inputMode="numeric" placeholder="0" value={parts[d] || ''} onChange={(e) => setParts({ ...parts, [d]: e.target.value.replace(/\D/g, '') })} />
        </div>
      ))}
    </Modal>
  );
}
