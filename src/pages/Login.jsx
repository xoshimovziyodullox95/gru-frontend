import { useEffect, useState } from 'react';
import { get, post } from '../api';
import { useApp } from '../store';
import { Field } from '../components/ui';
import I from '../components/Icon';
import { AUTH_MODE, normalizePhone, sendCode, signInWithProvider, verifyCode } from '../supabase';

export function LangSwitch() {
  const { lang, setLang } = useApp();
  return (
    <div className="lang">
      {['uz', 'ru', 'en'].map((l) => (
        <button key={l} type="button" className={lang === l ? 'on' : ''} onClick={() => setLang(l)}>{l.toUpperCase()}</button>
      ))}
    </div>
  );
}

const HINT_ICON = { admin: 'shield', owner: 'building', manager: 'calculator', agent: 'truck', shop: 'store', new: 'sparkles' };

/** Haqiqiy kirish: telefon raqam → SMS kod (ZUMO bilan bir xil akkaunt) */
function SmsLogin() {
  const { t, login, showToast } = useApp();
  const [step, setStep] = useState('phone');
  const [phone, setPhone] = useState('+998 ');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (!wait) return undefined;
    const id = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(id);
  }, [wait]);

  const send = async (e) => {
    e?.preventDefault();
    const p = normalizePhone(phone);
    if (!p) return showToast(t('sms_bad_phone'), 'err');
    setBusy(true);
    try {
      await sendCode(p);
      setStep('code');
      setWait(60);
      showToast(t('sms_sent'));
    } catch (err) {
      showToast(err.message || t('error'), 'err');
    } finally { setBusy(false); }
    return undefined;
  };

  const [oauthBusy, setOauthBusy] = useState('');
  const social = async (provider) => {
    setOauthBusy(provider);
    try {
      await signInWithProvider(provider);
    } catch (err) {
      showToast(err.message || t('error'), 'err');
    } finally {
      // veb'da sahifa provayderga o'tib ketadi; ilovada brauzer oynasi ochiladi
      setTimeout(() => setOauthBusy(''), 4000);
    }
  };

  const verify = async (e) => {
    e.preventDefault();
    if (code.replace(/\D/g, '').length < 4) return undefined;
    setBusy(true);
    try {
      const s = await verifyCode(normalizePhone(phone), code.replace(/\D/g, ''));
      login(s.user.id);
    } catch (err) {
      showToast(t('sms_wrong_code'), 'err');
    } finally { setBusy(false); }
    return undefined;
  };

  return (
    <div className="login">
      <div className="login__hero">
        <img src={`${import.meta.env.BASE_URL}logo.jpg`} alt="ZUMO Biznes" />
        <h1>ZUMO Biznes</h1>
        <p>{t('tagline')}</p>
        <LangSwitch />
      </div>
      <div className="login__body">
        {step === 'phone' ? (
          <form className="card form" onSubmit={send}>
            <h3>{t('sms_title')}</h3>
            <small className="muted">{t('sms_sub')}</small>
            <Field label={t('login_phone')}>
              <input value={phone} inputMode="tel" autoComplete="tel" autoFocus onChange={(e) => setPhone(e.target.value)} placeholder="+998 90 123 45 67" />
            </Field>
            <button type="submit" className="btn btn--primary" disabled={busy}>{busy ? <span className="spinner" /> : t('sms_send')}</button>
          </form>
        ) : (
          <form className="card form" onSubmit={verify}>
            <h3>{t('sms_code_title')}</h3>
            <small className="muted">{t('sms_code_sub', { phone: normalizePhone(phone) })}</small>
            <input className="otp" value={code} inputMode="numeric" autoComplete="one-time-code" autoFocus maxLength={6} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} placeholder="••••••" />
            <button type="submit" className="btn btn--primary" disabled={busy || code.length < 4}>{busy ? <span className="spinner" /> : t('sms_verify')}</button>
            <div className="row between small">
              <button type="button" className="link" onClick={() => { setStep('phone'); setCode(''); }}>{t('sms_change')}</button>
              <button type="button" className="link" disabled={wait > 0 || busy} onClick={send}>{wait > 0 ? t('sms_resend_in', { n: wait }) : t('sms_resend')}</button>
            </div>
          </form>
        )}
        {step === 'phone' && (
          <div className="oauth">
            <div className="oauth__or"><span>{t('or')}</span></div>
            <button type="button" className="oauth-btn oauth-btn--google" disabled={!!oauthBusy} onClick={() => social('google')}>
              {oauthBusy === 'google' ? <span className="spinner" /> : (
                <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
              )}
              <span>{t('oauth_google')}</span>
            </button>
            <button type="button" className="oauth-btn oauth-btn--apple" disabled={!!oauthBusy} onClick={() => social('apple')}>
              {oauthBusy === 'apple' ? <span className="spinner" /> : (
                <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.37 12.6c-.02-2.3 1.88-3.4 1.96-3.45-1.07-1.56-2.73-1.78-3.32-1.8-1.41-.14-2.76.83-3.47.83-.72 0-1.82-.81-3-.79-1.54.02-2.96.9-3.75 2.27-1.6 2.78-.41 6.9 1.15 9.15.76 1.1 1.67 2.34 2.86 2.3 1.15-.05 1.58-.74 2.97-.74 1.38 0 1.77.74 2.98.72 1.23-.02 2.01-1.12 2.76-2.23.87-1.28 1.23-2.52 1.25-2.58-.03-.01-2.4-.92-2.42-3.66zM14.1 5.85c.63-.77 1.06-1.83.94-2.9-.91.04-2.02.61-2.67 1.37-.58.67-1.1 1.76-.96 2.8 1.02.08 2.06-.52 2.69-1.27z"/></svg>
              )}
              <span>{t('oauth_apple')}</span>
            </button>
          </div>
        )}
        <div className="steps card">
          <b>{t('how_join')}</b>
          <ol>
            <li>{t('how_1')}</li>
            <li>{t('how_2')}</li>
            <li>{t('how_3')}</li>
          </ol>
        </div>
        <small className="muted center">{t('sms_same_account')}</small>
      </div>
    </div>
  );
}

export default function Login() {
  return AUTH_MODE === 'sms' ? <SmsLogin /> : <DemoLogin />;
}

function DemoLogin() {
  const { t, login, showToast } = useApp();
  const [users, setUsers] = useState([]);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('+998 ');
  const [error, setError] = useState('');

  const load = () => get('/dev/users').then((d) => setUsers(d.users)).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const createUser = async (e) => {
    e.preventDefault();
    const digits = phone.replace(/\D/g, '');
    if (digits.length !== 12) return showToast(t('login_phone'), 'err');
    const { userId } = await post('/dev/users', { name, phone: `+${digits}` });
    return login(userId);
  };

  const reset = async () => {
    await post('/dev/reset');
    showToast('OK');
    load();
  };

  return (
    <div className="login">
      <div className="login__hero">
        <img src={`${import.meta.env.BASE_URL}logo.jpg`} alt="ZUMO Biznes" />
        <h1>ZUMO Biznes</h1>
        <p>{t('tagline')}</p>
        <LangSwitch />
      </div>
      <div className="login__body">
        <div className="alert alert--info">{t('login_note')}</div>
        {error && <div className="alert alert--err">{error}</div>}
        <h3>{t('login_demo')}</h3>
        <div className="user-list">
          {users.map((u) => (
            <button key={u.userId} type="button" className="user-row" onClick={() => login(u.userId)}>
              <span className="user-row__icon"><I n={HINT_ICON[u.hint] || 'user'} size={22} /></span>
              <span className="user-row__text">
                <b>{u.name || u.phone}</b>
                <small>{t(`role_${u.hint}`)} · {u.phone}</small>
              </span>
              <span className="chev">›</span>
            </button>
          ))}
        </div>
        <h3>{t('login_new')}</h3>
        <form className="card form" onSubmit={createUser}>
          <Field label={t('login_name')}><input value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <Field label={t('login_phone')}><input value={phone} inputMode="tel" onChange={(e) => setPhone(e.target.value)} /></Field>
          <button type="submit" className="btn btn--primary">{t('login_continue')}</button>
        </form>
        <button type="button" className="link small" onClick={reset}>{t('reset_demo')}</button>
      </div>
    </div>
  );
}
