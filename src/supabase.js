// Haqiqiy kirish: ZUMO bilan bir xil Supabase loyihasi (telefon + SMS kod).
import { createClient } from '@supabase/supabase-js';

export const AUTH_MODE = import.meta.env.VITE_AUTH || 'dev'; // 'dev' — demo akkauntlar, 'sms' — haqiqiy
const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = AUTH_MODE === 'sms' && url && key
  ? createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'zb-auth' } })
  : null;

export async function accessToken() {
  if (!supabase) return '';
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token || '';
}

/** +998 90 123 45 67 → +998901234567 */
export function normalizePhone(v) {
  const d = String(v || '').replace(/\D/g, '');
  if (d.length === 9) return `+998${d}`;
  if (d.length === 12 && d.startsWith('998')) return `+${d}`;
  return '';
}

export async function sendCode(phone) {
  const { error } = await supabase.auth.signInWithOtp({
    phone,
    options: { shouldCreateUser: true, data: { auth_method: 'phone_otp', app: 'zumo-biznes' } },
  });
  if (error) throw error;
}

export async function verifyCode(phone, token) {
  const { data, error } = await supabase.auth.verifyOtp({ phone, token, type: 'sms' });
  if (error) throw error;
  return data.session;
}

/** Rasm yo'li: telefon ilovasida serverdan olinadi */
const ASSET_BASE = import.meta.env.VITE_ASSET_BASE || '';
export const asset = (src) => (src && src.startsWith('/biznes/') ? ASSET_BASE + src : src);

/* ---------- Google / Apple orqali kirish (ZUMO bilan bir xil akkaunt) ----------
   Veb: provayderdan keyin /biznes/ ga qaytadi, supabase-js sessiyani URL'dan o'zi oladi.
   Telefon ilovasi: Chrome Custom Tab'da ochiladi va uz.zumo.biznes://auth/callback orqali qaytadi.
   Supabase → Authentication → URL Configuration → Redirect URLs ro'yxatida ikkalasi ham bo'lishi shart. */
export const NATIVE_AUTH_REDIRECT = 'uz.zumo.biznes://auth/callback';
const isNative = () => !!window.Capacitor?.isNativePlatform?.();
export const webAuthRedirect = () => `${window.location.origin}${import.meta.env.BASE_URL}`;

export async function signInWithProvider(provider) {
  if (!isNative()) {
    const { error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo: webAuthRedirect() } });
    if (error) throw error;
    return;
  }
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: { redirectTo: NATIVE_AUTH_REDIRECT, skipBrowserRedirect: true },
  });
  if (error) throw error;
  const { Browser } = await import('@capacitor/browser');
  await Browser.open({ url: data.url, presentationStyle: 'popover' });
}

/** Ilovaga deep link bilan qaytilganda sessiyani o'rnatadi */
export async function completeNativeAuth(url) {
  if (!url?.startsWith(NATIVE_AUTH_REDIRECT)) return false;
  const { Browser } = await import('@capacitor/browser');
  Browser.close().catch(() => {});
  const parsed = new URL(url);
  const params = new URLSearchParams(parsed.hash.replace(/^#/, ''));
  parsed.searchParams.forEach((v, k) => params.set(k, v));
  const code = params.get('code');
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) throw error;
    return true;
  }
  const at = params.get('access_token');
  const rt = params.get('refresh_token');
  if (at && rt) {
    const { error } = await supabase.auth.setSession({ access_token: at, refresh_token: rt });
    if (error) throw error;
    return true;
  }
  throw new Error(params.get('error_description') || 'cancelled');
}
