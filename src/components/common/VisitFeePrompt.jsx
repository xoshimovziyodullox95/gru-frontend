// Usta ilovaga kirganda: "kelish va ko'rik narxi" yozilmagan bo'lsa — so'raydi.
// Oldindan import qilingan ustalar SMS bilan kirganda profili ochiladi, lekin narx bo'sh bo'ladi.
// "Keyinroq" — 1 kunga yashiriladi.
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getServiceProviders, updateServiceProvider } from '../services/serviceProviders';
import VisitFeeField from '../forms/VisitFeeField';
import { visitFeeToPayload } from '../utils/visitFee';
import ZumoBot from './ZumoBot.jsx';
import { T } from '../utils/T';
import '../../styles/priceNotice.css';

const SNOOZE_KEY = 'zumo_visitfee_snooze';
const SNOOZE_MS = 24 * 60 * 60 * 1000;
// Bu sahifalarda chiqmasin (kirish, ro'yxatdan o'tish, tahrirlash)
const SKIP = /^\/(login|register|auth|become-provider|edit\/service|onboarding)/;

export default function VisitFeePrompt() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [providers, setProviders] = useState([]);
  const [value, setValue] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const userId = user?._id || user?.id;

  useEffect(() => {
    if (!userId) return undefined;
    try {
      if (Date.now() - Number(localStorage.getItem(`${SNOOZE_KEY}_${userId}`) || 0) < SNOOZE_MS) return undefined;
    } catch { /* yo'q */ }
    let alive = true;
    getServiceProviders({ userId, limit: 20 })
      .then((res) => {
        const list = Array.isArray(res.data) ? res.data : res.data?.providers || res.data?.items || [];
        const missing = list.filter((p) => String(p.userId?._id || p.userId) === String(userId)
          && (p.visit_fee === null || p.visit_fee === undefined));
        if (alive) setProviders(missing);
      })
      .catch(() => {});
    return () => { alive = false; };
  }, [userId]);

  if (!providers.length || SKIP.test(pathname)) return null;

  const later = () => {
    try { localStorage.setItem(`${SNOOZE_KEY}_${userId}`, String(Date.now())); } catch { /* yo'q */ }
    setProviders([]);
  };

  const save = async () => {
    const fee = visitFeeToPayload(value);
    if (fee === null) {
      setError(T('Summani yozing yoki «Bepul» ni belgilang'));
      return;
    }
    setSaving(true);
    setError('');
    try {
      await Promise.all(providers.map((p) => updateServiceProvider(p._id, { visit_fee: fee })));
      setProviders([]);
    } catch {
      setError(T('Saqlab bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring.'));
    } finally {
      setSaving(false);
    }
  };

  return createPortal(
    <div className="pn-wrap">
      <div className="pn" role="dialog" aria-modal="true" aria-labelledby="vfp-title">
        <div className="pn__bot"><ZumoBot size={84} emotion="happy" /></div>
        <h3 id="vfp-title">{T('Kelish narxingizni yozing')}</h3>
        <p className="pn__text">
          {T('Mijoz sizni chaqirib, narxni eshitgach ishdan voz kechsa ham, kelganingiz uchun shu summani oladi. Mijoz uni chaqirishdan oldin ko‘radi — tortishuv bo‘lmaydi.')}
        </p>
        <div className="pn__form">
          <VisitFeeField id="vfp-fee" value={value} onChange={(v) => { setValue(v); setError(''); }} />
          {error && <p className="pn__err">{error}</p>}
        </div>
        <button type="button" className="pn__ok" onClick={save} disabled={saving}>
          {saving ? T('Saqlanmoqda...') : T('Saqlash')}
        </button>
        <button type="button" className="pn__back" onClick={later}>{T('Keyinroq')}</button>
      </div>
    </div>,
    document.body,
  );
}
