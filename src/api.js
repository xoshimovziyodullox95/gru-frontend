// ZUMO Biznes API mijozi. Local: demo foydalanuvchi "x-dev-user"; prod: Supabase token.
import { AUTH_MODE, accessToken } from './supabase';
const BASE = import.meta.env.VITE_BIZ_API || '/api/biz';

export const session = {
  get user() { return localStorage.getItem('zb_user') || ''; },
  set user(v) { if (v) localStorage.setItem('zb_user', v); else localStorage.removeItem('zb_user'); },
  get company() { return localStorage.getItem('zb_company') || ''; },
  set company(v) { if (v) localStorage.setItem('zb_company', v); else localStorage.removeItem('zb_company'); },
};

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

export async function api(path, { method = 'GET', body, query } = {}) {
  const url = new URL(BASE + path, window.location.origin);
  Object.entries(query || {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, v);
  });
  const headers = { 'Content-Type': 'application/json' };
  if (AUTH_MODE === 'sms') {
    const token = await accessToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  } else if (session.user) headers['x-dev-user'] = session.user;
  if (session.company) headers['x-biz-company'] = session.company;
  const res = await fetch(url, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error || `Xatolik (${res.status})`, res.status, data);
  return data;
}

export const get = (path, query) => api(path, { query });
export const post = (path, body) => api(path, { method: 'POST', body });
export const patch = (path, body) => api(path, { method: 'PATCH', body });
export const del = (path) => api(path, { method: 'DELETE' });
