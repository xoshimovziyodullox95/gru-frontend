import { createPortal } from 'react-dom';
﻿// Video joylash — YouTube Studio / Instagram kabi qadamma-qadam:
// 1) video tanlash  2) muqova kadri  3) sarlavha va tavsif  4) ko'rib chiqish va joylash
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle, ArrowLeft, Check, CheckCircle2, Film, ImageIcon, Play, RotateCcw, Send, UploadCloud, X,
} from 'lucide-react';

import { createVideoPost } from '../services/videos';
import VideoEditor from '../video/VideoEditor';
import { DEFAULT_EDIT, MAX_EXTRA_CLIPS, hasEdit, serializeEdit, makeSeg, segLen } from '../utils/videoEdit';
import { safeGoBack } from '../utils/navigation.js';
import { T } from '../utils/T';
import '../../styles/addVideoSteps.css';

// Server (routes/posts.js) bilan bir xil cheklovlar
const MAX_VIDEO_SIZE = 150 * 1024 * 1024;
const MAX_VIDEO_SECONDS = 90;
const MAX_TITLE = 80;
const MAX_DESCRIPTION = 500;
const FRAME_COUNT = 8;
const MAX_AUDIO_SIZE = 15 * 1024 * 1024;
const MAX_TOTAL_SIZE = 220 * 1024 * 1024; // serverdagi umumiy chegara bilan bir xil

// iPhone ba'zan fayl turini bo'sh beradi — kengaytma bo'yicha ham tekshiramiz
const isVideoFile = (f) => f.type?.startsWith('video/') || /\.(mov|mp4|m4v|webm|3gp)$/i.test(f.name || '');

// iPhone (WKWebView) turi bo'sh yoki noto'g'ri blob'dagi videoni o'ynamaydi (qora ekran, chizilgan ▶).
// Kengaytmaga qarab to'g'ri MIME turini qo'yib, faylni qayta o'raymiz.
const VIDEO_TYPES = { mov: 'video/quicktime', qt: 'video/quicktime', mp4: 'video/mp4', m4v: 'video/mp4', webm: 'video/webm', '3gp': 'video/3gpp' };
function withVideoType(f) {
  if (f.type?.startsWith('video/')) return f;
  if (f.type && f.type !== 'application/octet-stream') return f; // rasm, pdf va h.k. — tekshiruv rad etadi
  const ext = (f.name || '').split('.').pop().toLowerCase();
  const type = VIDEO_TYPES[ext] || 'video/mp4';
  const name = VIDEO_TYPES[ext] ? f.name : `${f.name || 'video'}.mp4`;
  try { return new File([f], name, { type, lastModified: f.lastModified }); } catch { return f; }
}

// Fayl davomiyligini (soniya) aniqlaydi; aniqlab bo'lmasa 0
function readDuration(url, tag) {
  return new Promise((resolve) => {
    const el = document.createElement(tag);
    const done = (d) => { clearTimeout(timer); el.removeAttribute('src'); el.load(); resolve(Number.isFinite(d) ? d : 0); };
    const timer = setTimeout(() => done(0), 8000);
    el.preload = 'metadata';
    el.muted = true;
    el.addEventListener('loadedmetadata', () => done(el.duration), { once: true });
    el.addEventListener('error', () => done(0), { once: true });
    el.src = url;
  });
}

const STEPS = [
  { id: 'video', label: () => T('Video') },
  { id: 'edit', label: () => T('Montaj') },
  { id: 'cover', label: () => T('Muqova') },
  { id: 'details', label: () => T('Ma’lumot') },
  { id: 'publish', label: () => T('Joylash') },
];

// 1x1 shaffof GIF: Android WebView video yuklanguncha kulrang fon va katta "▶" chizmasin
const TRANSPARENT_POSTER = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

const formatSize = (bytes) => `${(bytes / (1024 * 1024)).toFixed(bytes >= 10 * 1024 * 1024 ? 0 : 1)} MB`;
const formatTime = (s) => `${Math.floor((s || 0) / 60)}:${String(Math.floor((s || 0) % 60)).padStart(2, '0')}`;

// Videoning joriy kadrini rasmga aylantiradi (muqova). Uzun tomoni 720px gacha.
function grabFrame(video) {
  const w = video.videoWidth;
  const h = video.videoHeight;
  if (!w || !h) return '';
  const scale = Math.min(1, 720 / Math.max(w, h));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
  try { return canvas.toDataURL('image/jpeg', 0.8); } catch { return ''; }
}

export default function AddVideoPostForm() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [step, setStep] = useState(0);
  const [file, setFile] = useState(null);
  const [meta, setMeta] = useState({ duration: 0, width: 0, height: 0 });
  const [cover, setCover] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [frames, setFrames] = useState([]);
  const [coverT, setCoverT] = useState(null);
  const [edit, setEdit] = useState(DEFAULT_EDIT);
  const [clips, setClips] = useState([]); // qo'shimcha klip(lar): { id, file, url, duration }
  const [music, setMusic] = useState(null); // { file, url, duration }
  const [framesLoading, setFramesLoading] = useState(false);

  const previewUrl = useMemo(() => (file ? URL.createObjectURL(file) : ''), [file]);
  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl); }, [previewUrl]);
  const extraUrlsRef = useRef([]);
  useEffect(() => { extraUrlsRef.current = [...clips.map((c) => c.url), music?.url].filter(Boolean); }, [clips, music]);
  useEffect(() => () => { extraUrlsRef.current.forEach((u) => URL.revokeObjectURL(u)); }, []);

  // Telefonning "orqaga" tugmasi: oldingi qadamga; yuklanayotganda sahifadan chiqarmaydi
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape' || uploading || done || step === 0) return;
      setError('');
      setStep((s) => s - 1);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [uploading, done, step]);

  // Kesilgan uzunlik (montajdan keyingi) cheklovdan oshmasligi kerak
  const viewEdit = useMemo(() => (edit.segs.length ? edit : { ...edit, segs: [makeSeg(0)] }), [edit]);
  const srcDur = (k) => (k === 0 ? meta.duration : clips[k - 1]?.duration || 0);
  const effLen = viewEdit.segs.reduce((sum, g) => sum + segLen(g, srcDur(g.src)), 0);
  const mainSeg = viewEdit.segs.find((g) => g.src === 0) || viewEdit.segs[0];
  const mainFrom = mainSeg.src === 0 ? mainSeg.s || 0 : 0;
  const mainTo = mainSeg.src === 0 && mainSeg.e > 0 ? mainSeg.e : meta.duration;
  const tooLong = meta.duration > 0 && effLen > MAX_VIDEO_SECONDS + 0.5;
  const isPortrait = meta.height > meta.width;
  // iPhone davomiylik/kadrni video o'ynatilmaguncha bermasligi mumkin — bu holda ham davom etish mumkin
  // (server hajm va formatni o'zi tekshiradi; muqova ixtiyoriy)
  const canNext = [
    Boolean(file),
    !tooLong,
    !framesLoading || Boolean(cover),
    true,
    true,
  ][step];

  const pickFile = () => !uploading && fileInputRef.current?.click();

  const onFile = (e) => {
    const raw = e.target.files?.[0];
    e.target.value = '';
    if (!raw) return;
    const f = withVideoType(raw);
    if (!isVideoFile(f)) return setError(T('Faqat video fayl yuklash mumkin'));
    if (f.size > MAX_VIDEO_SIZE) return setError(T('Video hajmi 150 MB dan oshmasligi kerak'));
    setError('');
    setMeta({ duration: 0, width: 0, height: 0 });
    setCover('');
    setCoverT(null);
    setFrames([]);
    clearExtras();
    setEdit(DEFAULT_EDIT);
    setFile(f);
  };

  const clearExtras = () => {
    clips.forEach((c) => URL.revokeObjectURL(c.url));
    if (music) URL.revokeObjectURL(music.url);
    setClips([]);
    setMusic(null);
  };

  const totalBytes = (file?.size || 0) + clips.reduce((n, c) => n + c.file.size, 0) + (music?.file.size || 0);

  const addClip = async (rawClip) => {
    const f = withVideoType(rawClip);
    if (!isVideoFile(f)) return setError(T('Faqat video fayl yuklash mumkin'));
    if (f.size > MAX_VIDEO_SIZE) return setError(T('Video hajmi 150 MB dan oshmasligi kerak'));
    if (clips.length >= MAX_EXTRA_CLIPS) return setError(T('Eng ko‘pi bilan {{n}} ta klip qo‘shish mumkin', { n: MAX_EXTRA_CLIPS + 1 }));
    if (totalBytes + f.size > MAX_TOTAL_SIZE) return setError(T('Fayllar hajmi juda katta. Kichikroq klip tanlang.'));
    setError('');
    const url = URL.createObjectURL(f);
    const duration = await readDuration(url, 'video');
    if (!duration) { URL.revokeObjectURL(url); return setError(T('Klipni o‘qib bo‘lmadi. Boshqa video tanlang.')); }
    setClips((prev) => [...prev, { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, file: f, url, duration }]);
    setEdit((e) => ({ ...e, segs: [...(e.segs.length ? e.segs : [makeSeg(0)]), makeSeg(clips.length + 1)] }));
  };
  const removeClip = (id) => {
    const i = clips.findIndex((c) => c.id === id);
    if (i < 0) return;
    URL.revokeObjectURL(clips[i].url);
    setClips((prev) => prev.filter((c) => c.id !== id));
    const k = i + 1;
    setEdit((e) => {
      const rest = e.segs.filter((g) => g.src !== k).map((g) => (g.src > k ? { ...g, src: g.src - 1 } : g));
      return { ...e, segs: rest.length ? rest : [makeSeg(0)] };
    });
  };
  const pickMusic = async (f) => {
    if (!f.type?.startsWith('audio/')) return setError(T('Faqat audio fayl (MP3, M4A, WAV) tanlang'));
    if (f.size > MAX_AUDIO_SIZE) return setError(T('Musiqa hajmi 15 MB dan oshmasligi kerak'));
    if (totalBytes - (music?.file.size || 0) + f.size > MAX_TOTAL_SIZE) return setError(T('Fayllar hajmi juda katta.'));
    setError('');
    const url = URL.createObjectURL(f);
    const duration = await readDuration(url, 'audio');
    if (!duration) { URL.revokeObjectURL(url); return setError(T('Musiqani o‘qib bo‘lmadi. Boshqa fayl tanlang.')); }
    if (music) URL.revokeObjectURL(music.url);
    setMusic({ file: f, url, duration });
    setEdit((e) => ({ ...e, music: { volume: e.music?.volume ?? 0.8, start: 0, name: f.name.replace(/\.[^.]+$/, '').slice(0, 60) } }));
  };
  const removeMusic = () => {
    if (music) URL.revokeObjectURL(music.url);
    setMusic(null);
    setEdit((e) => ({ ...e, music: null }));
  };

  const onMeta = (e) => {
    const v = e.currentTarget;
    setMeta({ duration: v.duration || 0, width: v.videoWidth || 0, height: v.videoHeight || 0 });
  };

  // Muqova bosqichi (Instagram kabi): yashirin videodan bir nechta kadr olinadi, foydalanuvchi bittasini tanlaydi.
  // Ko'rinib turgan <video>ni surish Android WebView'da seek'da osilib qolardi — yashirin element barqaror ishlaydi.
  useEffect(() => {
    if (step !== 2 || !previewUrl || frames.length >= FRAME_COUNT) return undefined;
    let cancelled = false;
    const v = document.createElement('video');
    Object.assign(v, { muted: true, playsInline: true, preload: 'auto', src: previewUrl });
    v.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:0;pointer-events:none';
    document.body.appendChild(v);
    const once = (ev) => new Promise((res) => {
      const timer = setTimeout(() => res(false), 5000);
      v.addEventListener(ev, () => { clearTimeout(timer); res(true); }, { once: true });
    });
    (async () => {
      setFramesLoading(true);
      v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', ''); v.setAttribute('muted', '');
      v.load();
      // iPhone: muted inline play() dekoderni uyg'otadi, aks holda loadeddata kelmaydi
      v.play().then(() => v.pause()).catch(() => {});
      if (!(await once('loadeddata'))) { setFramesLoading(false); return; }
      const dur = meta.duration || (Number.isFinite(v.duration) ? v.duration : 0);
      if (!dur) { setFramesLoading(false); return; }
      if (!meta.duration) setMeta({ duration: dur, width: v.videoWidth || 0, height: v.videoHeight || 0 });
      const out = [];
      for (let i = 0; i < FRAME_COUNT && !cancelled; i += 1) {
        const from = mainFrom;
        const to = mainTo > 0 ? mainTo : dur;
        const t = Math.min(dur - 0.05, from + ((i + 0.5) / FRAME_COUNT) * (to - from));
        v.currentTime = t;
        if (!(await once('seeked'))) break;
        // seeked'dan keyin kadr ekranga chizilishini kutamiz — aks holda oldingi kadr qayta olinadi
        await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
        const shot = grabFrame(v);
        if (!shot || cancelled) continue;
        out.push({ t, shot });
        setFrames([...out]);
        if (out.length === 1 && !cover) { setCover(shot); setCoverT(t); }
      }
      if (cancelled) return;
      setFramesLoading(false);
    })();
    return () => { cancelled = true; v.removeAttribute('src'); v.load(); v.remove(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, previewUrl, meta.duration]);

  const goNext = () => {
    if (!canNext) return;
    setError('');
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };
  const goBack = () => {
    if (uploading) return;
    if (step === 0 || done) safeGoBack(navigate);
    else setStep((s) => s - 1);
  };

  const publish = async () => {
    if (!file || uploading) return;
    setUploading(true);
    setProgress(0);
    setError('');
    try {
      const fd = new FormData();
      fd.append('title', title.trim() || 'Video');
      fd.append('description', description.trim());
      if (cover) fd.append('thumbnail', cover);
      fd.append('video', file);
      if (hasEdit(viewEdit)) {
        fd.append('edit', serializeEdit(viewEdit, clips.length));
        clips.forEach((c) => fd.append('clips', c.file));
        if (music && edit.music) fd.append('music', music.file);
      }
      await createVideoPost(fd, (ev) => {
        if (ev.total) setProgress(Math.min(99, Math.round((ev.loaded * 100) / ev.total)));
      });
      setProgress(100);
      setDone(true);
    } catch (err) {
      setError(err?.response?.data?.error || T('Video yuklashda xatolik yuz berdi. Internetni tekshirib, qayta urinib ko‘ring.'));
    } finally {
      setUploading(false);
    }
  };

  const restart = () => {
    setFile(null);
    setFrames([]);
    setCover('');
    setTitle('');
    setDescription('');
    clearExtras();
    setEdit(DEFAULT_EDIT);
    setProgress(0);
    setDone(false);
    setStep(0);
  };

  // Portal + to'liq ekran: ilovaning yuqori paneli va pastki menyusi sarlavhani (orqaga/Keyingi) yopib qo'ymasin
  return createPortal(
    <main className="avs-page" data-back-handler={uploading || (step > 0 && !done) ? '' : undefined}>
      <header className="avs-head">
        <button type="button" className="avs-icon-btn" onClick={goBack} disabled={uploading} aria-label={T('Orqaga')}>
          {step === 0 || done ? <X size={22} /> : <ArrowLeft size={22} />}
        </button>
        <strong>{done ? T('Tayyor') : T('Yangi video')}</strong>
        {!done && step < 4 ? (
          <button type="button" className="avs-next" onClick={goNext} disabled={!canNext}>{T('Keyingi')}</button>
        ) : <span className="avs-head__spacer" />}
      </header>

      {!done && (
        <ol className="avs-steps">
          {STEPS.map((s, i) => (
            <li key={s.id} className={i < step ? 'is-done' : i === step ? 'is-active' : ''}>
              <span className="avs-steps__dot">{i < step ? <Check size={13} strokeWidth={3} /> : i + 1}</span>
              <span className="avs-steps__label">{s.label()}</span>
            </li>
          ))}
        </ol>
      )}

      <input ref={fileInputRef} type="file" accept="video/*" hidden onChange={onFile} />

      <section className="avs-body">
        {/* ---------- 1. Video tanlash ---------- */}
        {step === 0 && !done && (
          !file ? (
            <button type="button" className="avs-drop" onClick={pickFile}>
              <span className="avs-drop__icon"><UploadCloud size={36} strokeWidth={1.7} /></span>
              <strong>{T('Video tanlang')}</strong>
              <span>{T('Galereyadan video tanlash uchun bosing')}</span>
              <small>{T('MP4, WebM, MOV · 150 MB gacha · 90 soniyagacha')}</small>
            </button>
          ) : (
            <>
              <div className="avs-player">
                <video src={`${previewUrl}#t=0.1`} poster={TRANSPARENT_POSTER} controls playsInline webkit-playsinline="true"
                  muted autoPlay loop preload="auto" disablePictureInPicture onLoadedMetadata={onMeta} />
              </div>
              <div className="avs-file">
                <span className="avs-file__icon"><Film size={18} /></span>
                <span className="avs-file__info">
                  <strong>{file.name}</strong>
                  <small>{formatSize(file.size)}{meta.duration > 0 && ` · ${formatTime(meta.duration)}`}</small>
                </span>
                <button type="button" className="avs-chip" onClick={pickFile}><RotateCcw size={14} /> {T('Almashtirish')}</button>
              </div>
              {meta.width > 0 && !isPortrait && (
                <p className="avs-tip"><AlertCircle size={16} /> {T('Tik (9:16) video lentada chiroyliroq ko‘rinadi.')}</p>
              )}
            </>
          )
        )}

        {/* ---------- 2. Montaj ---------- */}
        {step === 1 && !done && file && (
          <VideoEditor
            src={previewUrl}
            duration={meta.duration}
            edit={viewEdit}
            maxSeconds={MAX_VIDEO_SECONDS}
            clips={clips}
            music={music}
            canAddClip={Boolean(meta.duration)}
            onAddClip={addClip}
            onRemoveClip={removeClip}
            onPickMusic={pickMusic}
            onRemoveMusic={removeMusic}
            onChange={(next) => {
              if (JSON.stringify(next.segs) !== JSON.stringify(viewEdit.segs)) {
                // Kesish o'zgardi: muqova kadrlari yangidan olinadi
                setFrames([]); setCover(''); setCoverT(null);
              }
              setEdit(next);
            }}
          />
        )}

        {/* ---------- 2. Muqova ---------- */}
        {step === 2 && !done && (
          <>
            <p className="avs-lead">{T('Lentada va profilingizda ko‘rinadigan kadrni tanlang.')}</p>
            <div className="avs-player avs-player--cover">
              {cover ? <img src={cover} alt="" /> : <span className="avs-spinner" />}
            </div>
            {framesLoading && <p className="avs-lead avs-lead--center">{T('Kadrlar tayyorlanmoqda…')}</p>}
            {!framesLoading && frames.length === 0 && (
              <p className="avs-lead avs-lead--center">{T('Muqova videoning birinchi kadridan olinadi. “Keyingi”ni bosing.')}</p>
            )}
            {frames.length > 0 && (
              <div className="avs-strip" role="listbox" aria-label={T('Muqova kadri')}>
                {frames.map((f) => (
                  <button
                    key={f.t}
                    type="button"
                    role="option"
                    aria-selected={coverT === f.t}
                    className={coverT === f.t ? 'is-active' : ''}
                    onClick={() => { setCover(f.shot); setCoverT(f.t); }}
                  >
                    <img src={f.shot} alt="" />
                    <span>{formatTime(f.t)}</span>
                  </button>
                ))}
              </div>
            )}
          </>
        )}

        {/* ---------- 3. Ma'lumot ---------- */}
        {step === 3 && !done && (
          <>
            <div className="avs-details-head">
              {cover ? <img src={cover} alt="" /> : <span className="avs-details-head__ph"><ImageIcon size={22} /></span>}
              <p>{T('Qisqa va aniq sarlavha videongizni ko‘proq odamga ko‘rsatadi.')}</p>
            </div>
            <label className="avs-field">
              <span>{T('Sarlavha')}<small>{title.length}/{MAX_TITLE}</small></span>
              <input value={title} maxLength={MAX_TITLE} onChange={(e) => setTitle(e.target.value)} placeholder={T('Masalan: Oshxona mebelini o‘rnatish')} />
            </label>
            <label className="avs-field">
              <span>{T('Tavsif')}<small>{description.length}/{MAX_DESCRIPTION}</small></span>
              <textarea rows={5} value={description} maxLength={MAX_DESCRIPTION} onChange={(e) => setDescription(e.target.value)} placeholder={T('Nima ko‘rsatilgan, narxi, manzil, bog‘lanish...')} />
            </label>
          </>
        )}

        {/* ---------- 4. Ko'rib chiqish va joylash ---------- */}
        {step === 4 && !done && (
          <>
            <div className="avs-review">
              <div className="avs-review__cover">
                {cover ? <img src={cover} alt="" /> : <video src={`${previewUrl}#t=${mainFrom + 0.5}`} muted playsInline />}
                <span className="avs-review__badge"><Play size={11} fill="currentColor" /> {formatTime(meta.duration)}</span>
              </div>
              <div className="avs-review__info">
                <strong>{title.trim() || T('Sarlavhasiz video')}</strong>
                {description.trim() && <p>{description.trim()}</p>}
                <small>{formatSize(file.size)} · {isPortrait ? T('Tik video') : T('Yotiq video')}</small>
              </div>
            </div>

            {uploading && (
              <div className="avs-progress">
                <div className="avs-progress__row"><span>{progress >= 99 ? T('Server videoni tayyorlamoqda…') : T('Yuklanmoqda… ilovadan chiqmang')}</span><strong>{progress}%</strong></div>
                <div className="avs-progress__track"><div style={{ width: `${progress}%` }} /></div>
              </div>
            )}

            <button type="button" className="avs-publish" onClick={publish} disabled={uploading}>
              {uploading ? <span className="avs-spinner" /> : <Send size={18} />}
              {uploading ? T('Joylanmoqda…') : T('Joylash')}
            </button>
          </>
        )}

        {/* ---------- Tayyor ---------- */}
        {done && (
          <div className="avs-done">
            <span className="avs-done__icon"><CheckCircle2 size={44} /></span>
            <strong>{T('Videongiz joylandi!')}</strong>
            <p>{T('U endi lentada va profilingizdagi «Videolar» bo‘limida ko‘rinadi.')}</p>
            <button type="button" className="avs-publish" onClick={() => navigate('/profile?tab=videos', { replace: true })}>{T('Profilda ko‘rish')}</button>
            <button type="button" className="avs-secondary" onClick={restart}>{T('Yana video qo‘shish')}</button>
          </div>
        )}

        {error && <p className="avs-error" role="alert"><AlertCircle size={16} /> {error}</p>}
      </section>
    </main>,
    document.body
  );
}
