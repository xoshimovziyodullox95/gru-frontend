import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import './components/utils/i18n'; // 🔥 to'g'ri yo'l bilan tuzatildi
import { setupNativeShell, restoreLastRoute } from './components/utils/capacitorShell';
import { installPinchZoom } from './components/utils/pinchZoom';
import './styles/newYear.css';

// Yangi yil bezagi (logolarga qalpoqcha) — faqat dekabrda, 1-yanvardan o'zi o'chadi
if (new Date().getMonth() === 11) document.documentElement.classList.add('is-new-year');
// Faqat lokal: ?ios=1 → iPhone (Liquid Glass) ko'rinishi, ?ios=0 → o'chirish
if (import.meta.env.DEV) {
  const q = new URLSearchParams(location.search).get('ios');
  if (q === '1') localStorage.setItem('zumo_ios_preview', '1');
  if (q === '0') localStorage.removeItem('zumo_ios_preview');
  if (localStorage.getItem('zumo_ios_preview')) document.documentElement.classList.add('is-ios-app');
}

// Ilova yangilanganda ochiq turgan oyna eski fayl nomini so'raydi ("Failed to fetch dynamically imported module"):
// sahifani bir marta qayta yuklaymiz (10 soniya ichida takrorlanmaydi — internet yo'q bo'lsa aylanib qolmasin).
window.addEventListener('vite:preloadError', (event) => {
  try {
    const last = Number(sessionStorage.getItem('zumo_chunk_reload') || 0);
    if (Date.now() - last < 10000) return;
    sessionStorage.setItem('zumo_chunk_reload', String(Date.now()));
  } catch { return; }
  event.preventDefault();
  window.location.reload();
});

installPinchZoom();

restoreLastRoute();

window.__ZUMO_STARTED = true;
try { sessionStorage.removeItem('zumo_boot_retry'); } catch { /* yo'q */ }
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Android/iPhone ilovasi ichida: orqaga tugmasi, status bar, splash
setupNativeShell();
