import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Scissors, Wand2, Type, Volume2, VolumeX, Plus, Trash2, Play, Pause, AlertCircle, Music, SlidersHorizontal, RotateCcw,
  Maximize2, X, Sparkles, ChevronLeft, ChevronRight, Copy, Gauge, SmilePlus, Film,
} from 'lucide-react';
import { T } from '../utils/T';
import useVideoEdit from '../hooks/useVideoEdit';
import VideoTexts from './VideoTexts';
import SegTimeline from './SegTimeline';
import {
  FILTERS, FX, TEXT_ANIMS, ANIMS_IN, ANIMS_OUT, SPEEDS, TEXT_COLORS, STICKERS, MAX_TEXTS, MAX_EXTRA_CLIPS, MAX_SEGS,
  DEFAULT_ADJUST, filterCss, isDefaultAdjust, segLen, segSpeed,
} from '../utils/videoEdit';
import '../../styles/videoEditor.css';

const fmt = (s) => `${Math.floor((s || 0) / 60)}:${String(Math.floor((s || 0) % 60)).padStart(2, '0')}.${Math.floor(((s || 0) % 1) * 10)}`;

// Video montaj oynasi (CapCut uslubi).
// edit.segs — timeline bo'laklari; sources[k] — manba k (0 — asosiy video, k — qo'shimcha klip).
export default function VideoEditor({
  src, duration, edit, onChange, maxSeconds,
  clips, onAddClip, onRemoveClip, music, onPickMusic, onRemoveMusic, canAddClip,
}) {
  const videoRef = useRef(null);
  const stageRef = useRef(null);
  const dragRef = useRef(null);
  const ptrs = useRef(new Map());
  const pinchRef = useRef(null);
  const clipInputRef = useRef(null);
  const musicInputRef = useRef(null);
  const [tab, setTab] = useState('');
  const [sel, setSel] = useState(-1); // tanlangan matn
  const [selSeg, setSelSeg] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [tl, setTl] = useState(0);
  const [full, setFull] = useState(false);
  const [animGroup, setAnimGroup] = useState('in');

  const sources = useMemo(() => [{ url: src, duration }, ...clips.map((c) => ({ url: c.url, duration: c.duration }))], [src, duration, clips]);
  const segs = edit.segs;
  const texts = edit.texts;
  const spd = (g) => segSpeed(g);
  const total = useMemo(() => segs.reduce((sum, g) => sum + segLen(g, sources[g.src]?.duration || 0), 0), [segs, sources]);
  const tooLong = maxSeconds && total > maxSeconds + 0.05;
  const curSeg = segs[Math.min(selSeg, segs.length - 1)];
  const segIdx = Math.min(selSeg, Math.max(0, segs.length - 1));

  const previewEdit = useMemo(() => ({
    ...edit,
    // aniq chegaralar (e=0 → manba oxiri): timeline vaqtiga o'tish to'g'ri ishlashi uchun
    segs: edit.segs.map((g) => ({ ...g, e: g.e > 0 ? g.e : (sources[g.src]?.duration || 0) })),
    clips: clips.map((c) => ({ url: c.url })),
    music: music && edit.music ? { ...edit.music, url: music.url } : null,
  }), [edit, clips, music, sources]);
  const api = useVideoEdit(videoRef, previewEdit, src, { full: true, soundOn: true, onTime: setTl });

  const set = (patch) => onChange({ ...edit, ...patch });
  const setSegs = (next) => set({ segs: next });
  const patchSeg = (i, patch) => setSegs(segs.map((g, k) => (k === i ? { ...g, ...patch } : g)));
  const seekTl = (t) => { setTl(t); api.current.seek(t); };

  const [silent, setSilent] = useState(true);
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return undefined;
    const sync = () => setPlaying(!v.paused);
    const syncMute = () => setSilent(v.muted);
    v.addEventListener('play', sync); v.addEventListener('pause', sync); v.addEventListener('volumechange', syncMute);
    return () => { v.removeEventListener('play', sync); v.removeEventListener('pause', sync); v.removeEventListener('volumechange', syncMute); };
  }, [src]);
  // Ovozni faqat foydalanuvchi bosganda yoqamiz: iPhone avtoplay videoning ovozini kodda yoqsa, videoni to'xtatib qo'yadi
  const wantSound = !edit.muted && !edit.music;
  const enableSound = (v) => {
    if (!v || !wantSound) return;
    v.muted = false;
    setSilent(false);
    if (v.paused) v.play().catch(() => { v.muted = true; setSilent(true); v.play().catch(() => {}); });
  };
  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) { enableSound(v); v.play().catch(() => {}); } else v.pause();
  };

  // ---- Bo'lak amallari ----
  const trimSeg = (i, s, e) => {
    const dur = sources[segs[i].src]?.duration || 0;
    patchSeg(i, { s, e: e >= dur - 0.05 ? 0 : e });
  };
  const splitAtPlayhead = () => {
    // playhead turgan bo'lakni topamiz
    let acc = 0;
    for (let i = 0; i < segs.length; i += 1) {
      const g = segs[i];
      const dur = sources[g.src]?.duration || 0;
      const len = segLen(g, dur);
      if (tl > acc + 0.2 && tl < acc + len - 0.2) {
        if (segs.length >= MAX_SEGS) return;
        const at = Math.round(((g.s || 0) + (tl - acc) * spd(g)) * 10) / 10;
        const a = { ...g, e: at };
        const b = { ...g, s: at };
        setSegs([...segs.slice(0, i), a, b, ...segs.slice(i + 1)]);
        setSelSeg(i + 1);
        return;
      }
      acc += len;
    }
  };
  const deleteSeg = () => {
    if (segs.length <= 1) return;
    setSegs(segs.filter((_, k) => k !== segIdx));
    setSelSeg(Math.max(0, segIdx - 1));
  };
  const duplicateSeg = () => {
    if (segs.length >= MAX_SEGS) return;
    setSegs([...segs.slice(0, segIdx + 1), { ...curSeg }, ...segs.slice(segIdx + 1)]);
    setSelSeg(segIdx + 1);
  };
  const moveSeg = (dir) => {
    const j = segIdx + dir;
    if (j < 0 || j >= segs.length) return;
    const n = [...segs];
    [n[segIdx], n[j]] = [n[j], n[segIdx]];
    setSegs(n);
    setSelSeg(j);
  };

  // ---- Matnlar ----
  const addText = () => {
    if (texts.length >= MAX_TEXTS) return;
    set({ texts: [...texts, { text: T('Matn'), x: 50, y: 50, size: 7, color: '#ffffff', bg: true, from: Math.round(tl * 10) / 10 }] });
    setSel(texts.length);
    setTab('text');
  };
  const addSticker = (emoji) => {
    if (texts.length >= MAX_TEXTS) return;
    set({ texts: [...texts, { text: emoji, x: 50, y: 40, size: 12, color: '#ffffff', bg: false, anim: 'pulse', from: Math.round(tl * 10) / 10 }] });
    setSel(texts.length);
  };
  const patchText = (i, patch) => set({ texts: texts.map((t, k) => (k === i ? { ...t, ...patch } : t)) });
  const removeText = (i) => { set({ texts: texts.filter((_, k) => k !== i) }); setSel(-1); };
  const duplicateText = (i) => {
    if (texts.length >= MAX_TEXTS) return;
    const t = texts[i];
    set({ texts: [...texts, { ...t, x: Math.min(92, t.x + 6), y: Math.min(92, t.y + 6) }] });
    setSel(texts.length);
  };

  const onTextDown = (e, i) => {
    e.stopPropagation();
    dragRef.current = { mode: 'move', i };
    setSel(i);
    setTab('text');
    try { stageRef.current?.setPointerCapture(e.pointerId); } catch { /* */ }
  };
  const onHandleDown = (e, i) => {
    e.stopPropagation();
    const box = stageRef.current?.getBoundingClientRect();
    if (!box || !box.width) return;
    const t = texts[i];
    const cx = box.left + (t.x / 100) * box.width;
    const cy = box.top + (t.y / 100) * box.height;
    dragRef.current = {
      mode: 'handle', i, cx, cy, size: t.size, rot: t.rot || 0,
      dist: Math.hypot(e.clientX - cx, e.clientY - cy) || 1, ang: Math.atan2(e.clientY - cy, e.clientX - cx),
    };
    try { stageRef.current?.setPointerCapture(e.pointerId); } catch { /* */ }
  };
  const onStageDown = (e) => {
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.current.size === 2 && sel >= 0 && texts[sel]) {
      const [p1, p2] = [...ptrs.current.values()];
      pinchRef.current = {
        i: sel, size: texts[sel].size, rot: texts[sel].rot || 0,
        dist: Math.hypot(p2.x - p1.x, p2.y - p1.y) || 1, ang: Math.atan2(p2.y - p1.y, p2.x - p1.x),
      };
      dragRef.current = null;
    }
  };
  const normRot = (r) => Math.round(((r + 540) % 360) - 180);
  const onMove = (e) => {
    if (ptrs.current.has(e.pointerId)) ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const pin = pinchRef.current;
    if (pin && ptrs.current.size >= 2) {
      const [p1, p2] = [...ptrs.current.values()];
      const d = Math.hypot(p2.x - p1.x, p2.y - p1.y) || 1;
      const ang = Math.atan2(p2.y - p1.y, p2.x - p1.x);
      patchText(pin.i, { size: Math.min(14, Math.max(3, pin.size * (d / pin.dist))), rot: normRot(pin.rot + ((ang - pin.ang) * 180) / Math.PI) });
      return;
    }
    const drag = dragRef.current;
    if (!drag) return;
    if (drag.mode === 'handle') {
      const d = Math.hypot(e.clientX - drag.cx, e.clientY - drag.cy) || 1;
      const ang = Math.atan2(e.clientY - drag.cy, e.clientX - drag.cx);
      patchText(drag.i, { size: Math.min(14, Math.max(3, drag.size * (d / drag.dist))), rot: normRot(drag.rot + ((ang - drag.ang) * 180) / Math.PI) });
      return;
    }
    const box = stageRef.current?.getBoundingClientRect();
    if (!box || !box.width) return;
    patchText(drag.i, {
      x: Math.min(96, Math.max(4, ((e.clientX - box.left) / box.width) * 100)),
      y: Math.min(96, Math.max(4, ((e.clientY - box.top) / box.height) * 100)),
    });
  };
  const onUp = (e) => {
    ptrs.current.delete(e.pointerId);
    if (ptrs.current.size < 2) pinchRef.current = null;
    if (!ptrs.current.size) dragRef.current = null;
  };

  const cur = sel >= 0 ? texts[sel] : null;
  const mus = edit.music;
  const adj = edit.adjust || DEFAULT_ADJUST;
  const setAdj = (patch) => set({ adjust: { ...adj, ...patch } });
  const onClipFile = (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onAddClip(f); };
  const onMusicFile = (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onPickMusic(f); };
  const openClipPicker = () => clipInputRef.current?.click();
  const runTool = (id) => {
    if (id === 'split') splitAtPlayhead();
    else if (id === 'left') moveSeg(-1);
    else if (id === 'right') moveSeg(1);
    else if (id === 'dupseg') duplicateSeg();
    else if (id === 'delseg') deleteSeg();
    else if (id === 'addclip') openClipPicker();
  };
  const toggle = (id) => setTab((t) => (t === id ? '' : id));

  const TOOLS = [
    { id: 'split', Icon: Scissors, label: T('Bo‘lish'), seg: true },
    { id: 'speed', Icon: Gauge, label: T('Tezlik'), panel: true, seg: true },
    { id: 'vol', Icon: Volume2, label: T('Ovoz'), panel: true, seg: true },
    { id: 'left', Icon: ChevronLeft, label: T('Oldinga'), seg: true, off: segIdx === 0 },
    { id: 'right', Icon: ChevronRight, label: T('Orqaga'), seg: true, off: segIdx >= segs.length - 1 },
    { id: 'dupseg', Icon: Copy, label: T('Nusxa'), seg: true, off: segs.length >= MAX_SEGS },
    { id: 'delseg', Icon: Trash2, label: T('O‘chirish'), seg: true, off: segs.length <= 1, danger: true },
    { id: 'addclip', Icon: Film, label: T('Klip +'), off: !canAddClip || clips.length >= MAX_EXTRA_CLIPS },
    { id: 'text', Icon: Type, label: T('Matn'), panel: true },
    { id: 'sticker', Icon: SmilePlus, label: T('Stiker'), panel: true },
    { id: 'filter', Icon: Wand2, label: T('Filtr'), panel: true },
    { id: 'fx', Icon: Sparkles, label: T('Effekt'), panel: true },
    { id: 'adjust', Icon: SlidersHorizontal, label: T('Sozlash'), panel: true },
    { id: 'music', Icon: Music, label: T('Musiqa'), panel: true },
  ];

  const srcCountUsed = (k) => segs.some((g) => g.src === k);

  return (
    <div className="ve">
      <div className={`ve-stage ${full ? 'is-full' : ''}`} ref={stageRef} onPointerDown={onStageDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onClick={() => setSel(-1)}>
        <video ref={videoRef} src={`${src}#t=0.1`} muted autoPlay loop playsInline webkit-playsinline="true" preload="auto" disablePictureInPicture />
        <VideoTexts edit={edit} selected={sel} onSelect={setSel} onPointerDown={onTextDown} time={tl} onHandleDown={onHandleDown} onDelete={removeText} onDuplicate={duplicateText} />
        <button type="button" className={`ve-full ${full ? 've-full--close' : ''}`} onClick={(e) => { e.stopPropagation(); setFull((f) => !f); }} aria-label={full ? T('Yopish') : T('To‘liq ekran')}>
          {full ? <X size={18} /> : <Maximize2 size={17} />}
        </button>
        {wantSound && silent && (
          <button type="button" className="ve-sound" onClick={(e) => { e.stopPropagation(); enableSound(videoRef.current); }} aria-label={T('Ovozni yoqish')}>
            <VolumeX size={16} /> <span>{T('Ovozni yoqish')}</span>
          </button>
        )}
        <button type="button" className="ve-play" onClick={(e) => { e.stopPropagation(); togglePlay(); }} aria-label={T('O‘ynatish')}>
          {playing ? <Pause size={18} /> : <Play size={18} />}
        </button>
      </div>

      <div className="ve-seek">
        <button type="button" onClick={togglePlay} aria-label={T('O‘ynatish')}>{playing ? <Pause size={18} /> : <Play size={18} />}</button>
        <span>{fmt(tl)}</span>
        <input type="range" min={0} max={Math.max(0.1, total)} step={0.05} value={Math.min(total, tl)} onChange={(e) => seekTl(Number(e.target.value))} aria-label={T('Joylashuv')} />
        <span className={tooLong ? 'is-bad' : ''}>{fmt(total)}</span>
      </div>
      {tooLong && <p className="ve-len is-bad"><AlertCircle size={15} /> {T('Jami')}: <b>{fmt(total)}</b> / {maxSeconds} {T('soniya')} · {T('Qisqartiring')}</p>}

      <SegTimeline
        segs={segs}
        sources={sources}
        selected={segIdx}
        onSelect={(i) => { setSelSeg(i); setSel(-1); }}
        tl={tl}
        total={total}
        onScrub={seekTl}
        onTrim={trimSeg}
        texts={texts}
        selText={sel}
        onSelectText={(i) => { setSel(i); setTab('text'); }}
        music={Boolean(music && mus)}
        musicName={mus?.name}
      />
      <input ref={clipInputRef} type="file" accept="video/*" hidden onChange={onClipFile} />

      {tab && (
        <div className="ve-panel">
          {tab === 'speed' && curSeg && (
            <>
              <div className="ve-trim__row"><span>{T('Tezlik')}</span><strong>{spd(curSeg)}x</strong></div>
              <div className="ve-chips ve-chips--row" style={{ flexWrap: 'wrap' }}>
                {SPEEDS.map((s) => (
                  <button key={s} type="button" className={`ve-pill ${spd(curSeg) === s ? 'is-active' : ''}`} onClick={() => patchSeg(segIdx, { speed: s })}>{s}x</button>
                ))}
              </div>
              <p className="ve-hint">{T('Tanlangan klip bo‘lagi uchun.')}</p>
            </>
          )}

          {tab === 'vol' && curSeg && (
            <>
              <div className="ve-trim__row"><span>{T('Klip ovozi')}</span><strong>{Math.round((curSeg.vol ?? 1) * 100)}%</strong></div>
              <input type="range" min={0} max={1} step={0.05} value={curSeg.vol ?? 1} onChange={(e) => patchSeg(segIdx, { vol: Number(e.target.value) })} />
              <button type="button" className={`ve-switch ${edit.muted || mus ? 'is-on' : ''}`} disabled={Boolean(mus)} onClick={() => { const next = !edit.muted; set({ muted: next }); if (!next) enableSound(videoRef.current); }}>
                {edit.muted || mus ? <VolumeX size={20} /> : <Volume2 size={20} />}
                <span>{mus ? T('Asl ovoz musiqa bilan almashtirilgan') : edit.muted ? T('Ovoz o‘chirilgan') : T('Asl ovoz yoqilgan')}</span>
              </button>
            </>
          )}

          {tab === 'filter' && (
            <div className="ve-filters-grid">
              {FILTERS.map((f) => (
                <button key={f.id} type="button" className={`ve-filter ${edit.filter === f.id ? 'is-active' : ''}`} onClick={() => set({ filter: f.id })}>
                  <i style={{ filter: filterCss(f.id) }} />
                  <span>{T(f.label)}</span>
                </button>
              ))}
            </div>
          )}

          {tab === 'fx' && (
            <div className="ve-chips ve-chips--row" style={{ flexWrap: 'wrap' }}>
              {FX.map((f) => (
                <button key={f.id} type="button" className={`ve-pill ${(edit.fx || 'none') === f.id ? 'is-active' : ''}`} onClick={() => set({ fx: f.id })}>{T(f.label)}</button>
              ))}
            </div>
          )}

          {tab === 'adjust' && (
            <div className="ve-adjust">
              {[['b', T('Yorqinlik')], ['c', T('Kontrast')], ['s', T('To‘yinganlik')]].map(([k, label]) => (
                <label key={k} className="ve-adjust__row">
                  <span>{label}<b>{adj[k] - 100 > 0 ? '+' : ''}{adj[k] - 100}</b></span>
                  <input type="range" min={50} max={150} step={1} value={adj[k]} onChange={(e) => setAdj({ [k]: Number(e.target.value) })} />
                </label>
              ))}
              <button type="button" className="ve-reset" onClick={() => set({ adjust: DEFAULT_ADJUST })} disabled={isDefaultAdjust(adj)}><RotateCcw size={14} /> {T('Asliga qaytarish')}</button>
            </div>
          )}

          {tab === 'sticker' && (
            <div className="ve-stickers ve-stickers--big" aria-label={T('Stikerlar')}>
              {STICKERS.map((em) => <button key={em} type="button" onClick={() => addSticker(em)} disabled={texts.length >= MAX_TEXTS}>{em}</button>)}
            </div>
          )}

          {tab === 'text' && (
            <>
              <button type="button" className="ve-add" onClick={addText} disabled={texts.length >= MAX_TEXTS}>
                <Plus size={16} /> {T('Matn qo‘shish')}
              </button>
              {cur ? (
                <div className="ve-text-edit">
                  <input value={cur.text} maxLength={60} onChange={(e) => patchText(sel, { text: e.target.value })} placeholder={T('Matn yozing')} />
                  <div className="ve-colors">
                    {TEXT_COLORS.map((c) => (
                      <button key={c} type="button" style={{ background: c }} className={cur.color === c ? 'is-active' : ''} onClick={() => patchText(sel, { color: c })} aria-label={c} />
                    ))}
                    <button type="button" className={`ve-bgtoggle ${cur.bg ? 'is-active' : ''}`} onClick={() => patchText(sel, { bg: !cur.bg })}>{T('Fon')}</button>
                  </div>
                  <div className="ve-range">
                    <div className="ve-trim__row"><span>{T('Ko‘rinish vaqti')}</span><strong>{fmt(cur.from || 0)} – {cur.to > 0 ? fmt(cur.to) : T('oxirigacha')}</strong></div>
                    <input type="range" min={0} max={Math.max(0.5, total)} step={0.1} value={cur.from || 0} onChange={(e) => patchText(sel, { from: Math.min(Number(e.target.value), cur.to > 0 ? cur.to - 0.3 : Infinity) })} aria-label={T('Boshlanishi')} />
                    <input type="range" min={0} max={Math.max(0.5, total)} step={0.1} value={cur.to > 0 ? cur.to : total} onChange={(e) => { const v = Number(e.target.value); patchText(sel, { to: v >= total - 0.05 ? 0 : Math.max(v, (cur.from || 0) + 0.3) }); }} aria-label={T('Tugashi')} />
                  </div>
                  <div className="ve-animtabs" role="tablist">
                    {[['in', T('Kirish')], ['out', T('Chiqish')], ['loop', T('Doimiy')]].map(([id, label]) => (
                      <button key={id} type="button" role="tab" aria-selected={animGroup === id} className={animGroup === id ? 'is-active' : ''} onClick={() => setAnimGroup(id)}>{label}</button>
                    ))}
                  </div>
                  <div className="ve-anims" aria-label={T('Animatsiya')}>
                    {(animGroup === 'in' ? ANIMS_IN : animGroup === 'out' ? ANIMS_OUT : TEXT_ANIMS).map((a) => {
                      const field = animGroup === 'in' ? 'animIn' : animGroup === 'out' ? 'animOut' : 'anim';
                      return (
                        <button key={a.id} type="button" className={`ve-pill ${(cur[field] || 'none') === a.id ? 'is-active' : ''}`} onClick={() => patchText(sel, { [field]: a.id === 'none' ? undefined : a.id })}>{T(a.label)}</button>
                      );
                    })}
                  </div>
                  <div className="ve-trim__row"><span>{T('O‘lcham')}</span><strong>{Math.round(cur.size)}</strong></div>
                  <input type="range" min={3} max={14} step={0.5} value={cur.size} onChange={(e) => patchText(sel, { size: Number(e.target.value) })} />
                  <button type="button" className="ve-del" onClick={() => removeText(sel)}><Trash2 size={15} /> {T('O‘chirish')}</button>
                </div>
              ) : (
                <p className="ve-hint">{texts.length ? T('Matnni tanlang yoki videoda suring.') : T('Videoga matn qo‘shing, so‘ng barmoq bilan suring.')}</p>
              )}
            </>
          )}

          {tab === 'music' && (
            <>
              <input ref={musicInputRef} type="file" accept="audio/*" hidden onChange={onMusicFile} />
              {music && mus ? (
                <div className="ve-music">
                  <div className="ve-music__file">
                    <span className="ve-music__icon"><Music size={18} /></span>
                    <span className="ve-music__name"><strong>{mus.name || T('Musiqa')}</strong><small>{fmt(music.duration)}</small></span>
                    <button type="button" className="ve-icon-btn" onClick={() => musicInputRef.current?.click()} aria-label={T('Almashtirish')}><Plus size={16} /></button>
                    <button type="button" className="ve-icon-btn ve-icon-btn--red" onClick={onRemoveMusic} aria-label={T('O‘chirish')}><Trash2 size={16} /></button>
                  </div>
                  <div className="ve-trim__row"><span>{T('Musiqa balandligi')}</span><strong>{Math.round(mus.volume * 100)}%</strong></div>
                  <input type="range" min={0} max={1} step={0.05} value={mus.volume} onChange={(e) => set({ music: { ...mus, volume: Number(e.target.value) } })} />
                  {music.duration > 2 && (
                    <>
                      <div className="ve-trim__row"><span>{T('Musiqa boshlanishi')}</span><strong>{fmt(mus.start)}</strong></div>
                      <input type="range" min={0} max={Math.max(0, music.duration - 1)} step={0.5} value={mus.start} onChange={(e) => set({ music: { ...mus, start: Number(e.target.value) } })} />
                    </>
                  )}
                  <p className="ve-hint">{T('Musiqa videoning asl ovozini almashtiradi. Ovoz yoqilganda eshitiladi.')}</p>
                </div>
              ) : (
                <>
                  <button type="button" className="ve-add" onClick={() => musicInputRef.current?.click()}>
                    <Music size={16} /> {T('Musiqa tanlash')}
                  </button>
                  <p className="ve-hint">{T('Telefondagi audio fayl (MP3, M4A, WAV, 15 MB gacha). Faqat o‘zingizga tegishli yoki ruxsat berilgan musiqani yuklang.')}</p>
                </>
              )}
            </>
          )}
        </div>
      )}

      {/* Manbalar (qo'shilgan klip fayllari): ishlatilmayotganini o'chirish mumkin */}
      {clips.length > 0 && (
        <div className="ve-sources">
          {clips.map((c, k) => (
            <span key={c.id} className="ve-source">
              <Film size={13} /> {T('Klip')} {k + 1} · {fmt(c.duration)}
              <button type="button" onClick={() => onRemoveClip(c.id)} aria-label={T('O‘chirish')} title={srcCountUsed(k + 1) ? T('Bo‘laklari ham o‘chadi') : ''}><X size={12} /></button>
            </span>
          ))}
        </div>
      )}

      <div className="ve-toolbar" role="toolbar">
        {TOOLS.filter((t) => !t.seg || segs.length > 0).map((t) => (
          <button
            key={t.id}
            type="button"
            disabled={t.off}
            className={`ve-tool ${t.danger ? 'is-danger' : ''} ${t.seg ? 'is-seg' : ''} ${tab === t.id ? 'is-active' : ''}`}
            onClick={() => (t.panel ? toggle(t.id) : runTool(t.id))}
          >
            <t.Icon size={20} /><span>{t.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
