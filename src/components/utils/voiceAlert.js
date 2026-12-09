// Ilova ochiq bo'lganda ustaga yangi buyurtma haqida ovozli xabar (qurilmaning o'z TTS'i).
// Push bildirishnoma asosiy; bu qo'shimcha. localStorage 'zumo_voice_alerts' = 'false' bo'lsa o'chiq.
const ENABLED_KEY = 'zumo_voice_alerts';

export const isVoiceAlertEnabled = () => {
  try { return localStorage.getItem(ENABLED_KEY) !== 'false'; } catch { return true; }
};

export const setVoiceAlertEnabled = (on) => {
  try { localStorage.setItem(ENABLED_KEY, on ? 'true' : 'false'); } catch { /* ignore */ }
};

const pickVoice = (lang) => {
  const voices = window.speechSynthesis.getVoices?.() || [];
  return voices.find((v) => v.lang?.toLowerCase().replace('_', '-').startsWith(lang)) || null;
};

export function speakNewOrder(category) {
  try {
    if (!isVoiceAlertEnabled() || typeof window === 'undefined' || !window.speechSynthesis) return;
    const uz = pickVoice('uz');
    const ru = pickVoice('ru');
    const name = String(category || '').slice(0, 60);
    let text; let lang; let voice;
    if (uz) { text = name ? `Yangi buyurtma. ${name}` : 'Yangi buyurtma'; lang = 'uz-UZ'; voice = uz; }
    else if (ru) { text = name ? `Новый заказ. ${name}` : 'Новый заказ'; lang = 'ru-RU'; voice = ru; }
    else { text = 'Yangi buyurtma'; lang = 'uz-UZ'; voice = null; }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    if (voice) u.voice = voice;
    u.rate = 1;
    u.volume = 1;
    window.speechSynthesis.speak(u);
  } catch { /* TTS yo'q yoki bloklangan — jim qolamiz */ }
}
