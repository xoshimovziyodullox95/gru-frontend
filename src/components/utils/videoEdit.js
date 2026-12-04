// Video montaj sozlamalari: fayl o'zgarmaydi, lentada o'ynalganda qo'llanadi.
// trimEnd = 0 → videoning oxirigacha.
export const FILTERS = [
  { id: 'none', label: 'Asl', css: '' },
  { id: 'warm', label: 'Iliq', css: 'sepia(.25) saturate(1.25) contrast(1.05)' },
  { id: 'cool', label: 'Salqin', css: 'hue-rotate(-12deg) saturate(1.1) brightness(1.03)' },
  { id: 'vivid', label: 'Yorqin', css: 'saturate(1.6) contrast(1.1)' },
  { id: 'bw', label: 'Oq-qora', css: 'grayscale(1) contrast(1.1)' },
  { id: 'vintage', label: 'Vintage', css: 'sepia(.5) contrast(.95) brightness(1.05)' },
  { id: 'fade', label: 'Xira', css: 'contrast(.85) brightness(1.1) saturate(.85)' },
  { id: 'sunny', label: 'Quyosh', css: 'sepia(.2) saturate(1.4) brightness(1.08) contrast(1.05)' },
  { id: 'sunset', label: 'Shafaq', css: 'sepia(.35) hue-rotate(-18deg) saturate(1.5) contrast(1.05)' },
  { id: 'golden', label: 'Oltin', css: 'sepia(.55) saturate(1.6) brightness(1.05)' },
  { id: 'ocean', label: 'Okean', css: 'hue-rotate(15deg) saturate(1.3) brightness(1.02)' },
  { id: 'ice', label: 'Muz', css: 'hue-rotate(-25deg) saturate(.9) brightness(1.1) contrast(1.05)' },
  { id: 'forest', label: 'O‘rmon', css: 'hue-rotate(35deg) saturate(1.25) contrast(1.05)' },
  { id: 'rose', label: 'Atirgul', css: 'sepia(.25) hue-rotate(-35deg) saturate(1.4) brightness(1.05)' },
  { id: 'mint', label: 'Yalpiz', css: 'hue-rotate(60deg) saturate(1.1) brightness(1.08)' },
  { id: 'purple', label: 'Binafsha', css: 'hue-rotate(250deg) saturate(1.3)' },
  { id: 'neon', label: 'Neon', css: 'saturate(2.2) contrast(1.25) brightness(1.05)' },
  { id: 'pop', label: 'Pop', css: 'saturate(1.9) contrast(1.2) hue-rotate(-6deg)' },
  { id: 'drama', label: 'Drama', css: 'contrast(1.4) saturate(.8) brightness(.92)' },
  { id: 'cinema', label: 'Kino', css: 'contrast(1.2) saturate(.85) sepia(.15) brightness(.95)' },
  { id: 'noir', label: 'Noir', css: 'grayscale(1) contrast(1.55) brightness(.9)' },
  { id: 'silver', label: 'Kumush', css: 'grayscale(1) brightness(1.15) contrast(.9)' },
  { id: 'sepia', label: 'Sepiya', css: 'sepia(1)' },
  { id: 'retro', label: 'Retro', css: 'sepia(.4) hue-rotate(-10deg) saturate(1.3) contrast(.9)' },
  { id: 'matte', label: 'Mat', css: 'contrast(.8) saturate(.75) brightness(1.1)' },
  { id: 'soft', label: 'Yumshoq', css: 'contrast(.9) brightness(1.12) saturate(1.1) blur(.4px)' },
  { id: 'crisp', label: 'Aniq', css: 'contrast(1.25) saturate(1.2)' },
  { id: 'dark', label: 'Qorong‘i', css: 'brightness(.78) contrast(1.15)' },
  { id: 'bright', label: 'Yorug‘', css: 'brightness(1.25) contrast(.95)' },
  { id: 'invert', label: 'Negativ', css: 'invert(1)' },
  { id: 'dream', label: 'Orzu', css: 'saturate(1.3) brightness(1.12) contrast(.88) hue-rotate(-8deg)' },
];
export const SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4];
export const TEXT_COLORS = ['#ffffff', '#111111', '#ffd400', '#ff4d4d', '#1B8FEF', '#2ecc71'];
export const MAX_TEXTS = 6;
export const MAX_EXTRA_CLIPS = 5;

export const DEFAULT_ADJUST = { b: 100, c: 100, s: 100 };
export const FX = [
  { id: 'none', label: 'Effektsiz' },
  { id: 'vignette', label: 'Vinyetka' },
  { id: 'glow', label: 'Yaltirash' },
  { id: 'cinema', label: 'Kino chiziq' },
  { id: 'grain', label: 'Donador' },
  { id: 'flash', label: 'Chaqnash' },
  { id: 'pulse', label: 'Urish' },
];
export const FX_IDS = FX.map((f) => f.id);
export const TEXT_ANIMS = [
  { id: 'none', label: 'Yo‘q' },
  { id: 'pop', label: 'Paydo bo‘lish' },
  { id: 'fade', label: 'Xiralanish' },
  { id: 'slide', label: 'Sirpanish' },
  { id: 'bounce', label: 'Sakrash' },
  { id: 'pulse', label: 'Urish' },
  { id: 'shake', label: 'Titrash' },
  { id: 'float', label: 'Suzish' },
  { id: 'spin', label: 'Aylanish' },
  { id: 'glow', label: 'Yonish' },
  { id: 'drop', label: 'Tushish' },
  { id: 'rise', label: 'Ko‘tarilish' },
  { id: 'zoom', label: 'Yaqinlashish' },
  { id: 'flip', label: 'Aylantirish' },
  { id: 'swing', label: 'Tebranish' },
  { id: 'wobble', label: 'Chayqalish' },
  { id: 'rubber', label: 'Cho‘zilish' },
  { id: 'heart', label: 'Yurak urishi' },
  { id: 'tada', label: 'Ta-da' },
  { id: 'blink', label: 'Miltillash' },
  { id: 'flicker', label: 'Neon miltillash' },
  { id: 'rainbow', label: 'Kamalak' },
  { id: 'wave', label: 'To‘lqin' },
  { id: 'jelly', label: 'Jele' },
  { id: 'stretch', label: 'Yoyilish' },
  { id: 'blur', label: 'Tiniqlashish' },
];
export const ANIMS_IN = [
  { id: 'none', label: 'Yo‘q' },
  { id: 'fade', label: 'Paydo bo‘lish xira' },
  { id: 'left', label: 'Chapdan kirish' },
  { id: 'right', label: 'O‘ngdan kirish' },
  { id: 'up', label: 'Pastdan kirish' },
  { id: 'down', label: 'Tepadan kirish' },
  { id: 'zoom', label: 'Yaqindan kirish' },
  { id: 'pop', label: 'Sakrab kirish' },
  { id: 'spin', label: 'Aylanib kirish' },
  { id: 'flip', label: 'Ag‘darilib kirish' },
  { id: 'blur', label: 'Tiniqlanib kirish' },
  { id: 'wipe', label: 'Ochilib kirish' },
  { id: 'drop', label: 'Tushib kirish' },
];
export const ANIMS_OUT = [
  { id: 'none', label: 'Yo‘q' },
  { id: 'fade', label: 'Yo‘qolish xira' },
  { id: 'left', label: 'Chapga chiqish' },
  { id: 'right', label: 'O‘ngga chiqish' },
  { id: 'up', label: 'Yuqoriga chiqish' },
  { id: 'down', label: 'Pastga chiqish' },
  { id: 'zoom', label: 'Kattalashib chiqish' },
  { id: 'shrink', label: 'Kichrayib chiqish' },
  { id: 'spin', label: 'Aylanib chiqish' },
  { id: 'blur', label: 'Xiralashib chiqish' },
  { id: 'wipe', label: 'Yopilib chiqish' },
  { id: 'fall', label: 'Tushib chiqish' },
];
export const IN_IDS = ANIMS_IN.map((a) => a.id);
export const OUT_IDS = ANIMS_OUT.map((a) => a.id);
export const ANIM_IDS = TEXT_ANIMS.map((a) => a.id);
export const STICKERS = [
  '😀','😂','🥰','😎','🤩','😍','🥳','😉','🙌','👏','👍','🙏','💪','🔥','⭐','✨','💥','💯','❤️','💙','💛','💚','🎉','🎁','✅','❗','❓','👉','⬆️','🆕','🔝','💰','💵','📞','📍','📸','🎬','🎵','🛠️','🔧','🔨','🪚','🧱','🏠','🏗️','🚚','🚜','⚡','💧','🌟','🌈','☀️','🍀','🏆','🥇','👑','🚀','⏰','📦','🔑','🧰',
];

export const DEFAULT_EDIT = { trimStart: 0, trimEnd: 0, filter: 'none', speed: 1, muted: false, texts: [], clips: [], music: null, adjust: DEFAULT_ADJUST, fx: 'none', segs: [] };

export const filterCss = (id) => FILTERS.find((f) => f.id === id)?.css || '';

const clampAdj = (n) => (Number.isFinite(Number(n)) ? Math.min(150, Math.max(50, Math.round(Number(n)))) : 100);
export const isDefaultAdjust = (a) => !a || (a.b === 100 && a.c === 100 && a.s === 100);

// Tayyor filtr + qo'lda sozlash (yorqinlik/kontrast/to'yinganlik) — bitta CSS filter qiymati
export function editFilterCss(edit) {
  const parts = [filterCss(edit?.filter)];
  const a = edit?.adjust;
  if (!isDefaultAdjust(a)) parts.push(`brightness(${a.b / 100}) contrast(${a.c / 100}) saturate(${a.s / 100})`);
  return parts.filter(Boolean).join(' ');
}

export const MAX_SEGS = 24;
const num = (v, lo, hi, d) => (Number.isFinite(Number(v)) ? Math.min(hi, Math.max(lo, Number(v))) : d);

// Bitta bo'lak (segment): src 0 — asosiy video, k — qo'shimcha klip k; s/e — manba ichidagi sekundlar (e=0 → oxirigacha)
export const makeSeg = (src, s = 0, e = 0, speed = 1, vol = 1) => ({ src, s, e, speed, vol });
export const segSpeed = (g) => (Number(g?.speed) > 0 ? Number(g.speed) : 1);
// Bo'lakning timeline'dagi (haqiqiy vaqt) davomiyligi; dur — manba davomiyligi (e=0 bo'lsa kerak)
export const segLen = (g, dur = 0) => Math.max(0, ((g.e > 0 ? g.e : dur) - (g.s || 0)) / segSpeed(g));

export function hasEdit(e) {
  return Boolean(e) && (e.trimStart > 0 || e.trimEnd > 0 || (e.filter && e.filter !== 'none')
    || (e.speed && e.speed !== 1) || e.muted || (e.texts && e.texts.length > 0)
    || (e.clips && e.clips.length > 0) || Boolean(e.music) || !isDefaultAdjust(e.adjust) || (e.fx && e.fx !== 'none')
    || (e.segs && (e.segs.length > 1 || e.segs.some((g) => g.src !== 0 || g.s > 0 || g.e > 0 || segSpeed(g) !== 1 || (g.vol ?? 1) !== 1))));
}

const cleanSeg = (g, maxSrc) => ({
  src: Math.round(num(g?.src, 0, maxSrc, 0)),
  s: num(g?.s, 0, 36000, 0),
  e: num(g?.e, 0, 36000, 0),
  speed: num(g?.speed, 0.25, 4, 1),
  vol: num(g?.vol, 0, 1, 1),
});

// Serverdan kelgan (yoki eski postlardagi) qiymatni xavfsiz ko'rinishga keltiradi.
// Natijada doim segs bor: eski postlar (trim + clips + global tezlik) bo'laklarga aylantiriladi.
export function normalizeEdit(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const clips = Array.isArray(raw.clips) ? raw.clips.filter((c) => c && c.url).map((c) => ({ url: c.url, trimStart: Number(c.trimStart) > 0 ? Number(c.trimStart) : 0, trimEnd: Number(c.trimEnd) > 0 ? Number(c.trimEnd) : 0 })) : [];
  const e = {
    trimStart: Number(raw.trimStart) > 0 ? Number(raw.trimStart) : 0,
    trimEnd: Number(raw.trimEnd) > 0 ? Number(raw.trimEnd) : 0,
    filter: FILTERS.some((f) => f.id === raw.filter) ? raw.filter : 'none',
    speed: SPEEDS.includes(Number(raw.speed)) ? Number(raw.speed) : 1,
    muted: Boolean(raw.muted),
    texts: Array.isArray(raw.texts) ? raw.texts.filter((t) => t && t.text) : [],
    clips,
    adjust: raw.adjust ? { b: clampAdj(raw.adjust.b), c: clampAdj(raw.adjust.c), s: clampAdj(raw.adjust.s) } : DEFAULT_ADJUST,
    fx: FX_IDS.includes(raw.fx) ? raw.fx : 'none',
    music: raw.music && raw.music.url ? { url: raw.music.url, volume: Number.isFinite(Number(raw.music.volume)) ? Math.min(1, Math.max(0, Number(raw.music.volume))) : 0.8, start: Number(raw.music.start) > 0 ? Number(raw.music.start) : 0, name: String(raw.music.name || '') } : null,
  };
  if (Array.isArray(raw.segs) && raw.segs.length) {
    e.segs = raw.segs.slice(0, MAX_SEGS).map((g) => cleanSeg(g, clips.length));
  } else {
    e.segs = [makeSeg(0, e.trimStart, e.trimEnd, e.speed), ...clips.map((c, i) => makeSeg(i + 1, c.trimStart, c.trimEnd, e.speed))];
  }
  return hasEdit(e) ? e : null;
}

// Yuborishga tayyor ko'rinish (vaqtlar 0.1 gacha yaxlitlanadi). Klip fayllari alohida yuboriladi — bu yerda faqat soni.
export function serializeEdit(e, clipCount = 0) {
  if (!hasEdit(e)) return '';
  const r = (n) => Math.round(n * 10) / 10;
  return JSON.stringify({
    filter: e.filter, muted: e.muted,
    texts: e.texts.map(({ text, x, y, size, color, bg, anim, animIn, animOut, rot, from, to }) => ({ text, x: r(x), y: r(y), size: r(size), color, bg, rot: rot ? Math.round(rot) : undefined, from: from > 0 ? r(from) : undefined, to: to > 0 ? r(to) : undefined, anim: ANIM_IDS.includes(anim) && anim !== 'none' ? anim : undefined, animIn: IN_IDS.includes(animIn) && animIn !== 'none' ? animIn : undefined, animOut: OUT_IDS.includes(animOut) && animOut !== 'none' ? animOut : undefined })),
    adjust: isDefaultAdjust(e.adjust) ? undefined : { b: clampAdj(e.adjust.b), c: clampAdj(e.adjust.c), s: clampAdj(e.adjust.s) },
    fx: FX_IDS.includes(e.fx) && e.fx !== 'none' ? e.fx : undefined,
    segs: (e.segs || []).slice(0, MAX_SEGS).map((g) => ({ src: g.src, s: r(g.s || 0), e: r(g.e || 0), speed: Math.round(segSpeed(g) * 100) / 100, vol: Math.round((g.vol ?? 1) * 100) / 100 })),
    clipCount,
    music: e.music ? { volume: Math.round(e.music.volume * 100) / 100, start: r(e.music.start || 0), name: e.music.name || '' } : null,
  });
}
