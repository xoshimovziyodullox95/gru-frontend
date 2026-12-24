// G'ildirak ovozlari — audio faylsiz, Web Audio orqali. Kontekst faqat foydalanuvchi bosganda ochiladi (iOS talabi).
const MUTE_KEY = 'zumo_wheel_muted';
let ctx = null;

export const isWheelMuted = () => {
  try { return localStorage.getItem(MUTE_KEY) === '1'; } catch { return false; }
};
export const setWheelMuted = (muted) => {
  try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch { /* yo'q */ }
};

export function unlockWheelSound() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!ctx) ctx = new AC();
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  } catch { /* ovozsiz davom etadi */ }
}

function tone(freq, delay, duration, volume, type) {
  if (!ctx || ctx.state !== 'running' || isWheelMuted()) return;
  const at = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(at);
  osc.stop(at + duration + 0.02);
}

export const playTick = () => tone(1100, 0, 0.045, 0.16, 'triangle');

// kind: 'coin' | 'part' | 'win'
export function playResult(kind) {
  const notes = {
    coin: [988, 1319],
    part: [659, 784, 1047],
    win: [523, 659, 784, 1047, 784, 1047, 1319],
  }[kind] || [988, 1319];
  notes.forEach((f, i) => tone(f, i * 0.12, i === notes.length - 1 ? 0.5 : 0.2, 0.2, 'triangle'));
}

// SVG'ning haqiqiy burchagini kuzatadi: strelka ostidan har bo'lak chegarasi o'tganda onTick
export function followWheel(el, sliceDeg, onTick) {
  let raf = 0;
  let last = null;
  let lastAt = 0;
  const step = (t) => {
    const m = new DOMMatrixReadOnly(getComputedStyle(el).transform);
    const angle = ((Math.atan2(m.b, m.a) * 180) / Math.PI + 360) % 360;
    const idx = Math.floor(angle / sliceDeg);
    if (last !== null && idx !== last && t - lastAt > 45) { onTick(); lastAt = t; }
    last = idx;
    raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
  return () => cancelAnimationFrame(raf);
}
