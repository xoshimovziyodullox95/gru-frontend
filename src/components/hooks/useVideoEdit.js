import { useEffect, useRef } from 'react';
import { editFilterCss, normalizeEdit, segSpeed } from '../utils/videoEdit';
import { getImageUrl } from '../utils/imageUrl';

// Mavjud <video> elementiga montaj (timeline) sozlamalarini qo'llaydi:
// filtr, bo'laklar ketma-ketligi (har birining kesishi, tezligi, ovozi), musiqa, ovozsiz.
// opts.full = true (katta pleyerlar, tahrirlash oynasi): barcha bo'laklar va musiqa; aks holda faqat asosiy videodan birinchi bo'lak.
// opts.soundOn — pleyerning "ovoz yoqilgan" holati (musiqa shunga bog'liq).
// opts.onTime(t) — timeline vaqti (soniya), taxminan 12 marta/s.
// Qaytaradi: { current: { seek(t) } } — timeline vaqtiga o'tish (faqat full, bo'laklar e>0 bo'lganda aniq).
export default function useVideoEdit(ref, rawEdit, dep, opts = {}) {
  // Matnlar hook'ga kerak emas (ular alohida chiziladi) — matn o'zgarganda video qayta boshlanmasin
  const key = rawEdit ? JSON.stringify({ ...rawEdit, texts: undefined }) : '';
  const soundRef = useRef(opts.soundOn);
  useEffect(() => { soundRef.current = opts.soundOn; }, [opts.soundOn]);
  const full = Boolean(opts.full);
  const syncRef = useRef(null);
  const timeRef = useRef(opts.onTime);
  useEffect(() => { timeRef.current = opts.onTime; }, [opts.onTime]);
  const wantTime = Boolean(opts.onTime);
  const apiRef = useRef({ seek: () => {} });

  useEffect(() => { syncRef.current?.(); }, [opts.soundOn]);

  useEffect(() => {
    const v = ref.current;
    const edit = normalizeEdit(rawEdit);
    if (!v || !edit) return undefined;

    const css = editFilterCss(edit);
    if (css) v.style.filter = css;

    const mainAttr = v.getAttribute('src');
    const sources = [mainAttr, ...edit.clips.map((c) => getImageUrl(c.url))];
    let segments = edit.segs.filter((g) => sources[g.src]);
    if (!full) segments = [segments.find((g) => g.src === 0) || segments[0]];
    if (!segments.length || !segments[0]) segments = [{ src: 0, s: 0, e: 0, speed: 1, vol: 1 }];
    const multi = segments.length > 1;
    const music = full && edit.music ? edit.music : null;
    // Musiqa bo'lsa asl ovoz o'chiriladi; aks holda faqat "ovoz o'chirilgan" tanlansa
    const forceMute = edit.muted || Boolean(music);
    const wasLoop = v.loop;

    let idx = 0;
    let elapsedBefore = 0; // oldingi bo'laklarning real vaqt bo'yicha davomiyligi
    let swapping = false;
    let raf = 0;
    let frame = 0;

    const seg = () => segments[idx];
    const urlOf = (g) => sources[g.src] || mainAttr;
    const applyRate = () => { try { v.playbackRate = segSpeed(seg()); } catch { /* ba'zi WebView'lar */ } };
    const applyVol = () => { try { v.volume = Math.min(1, Math.max(0, seg().vol ?? 1)); } catch { /* iOS: volume o'zgarmaydi */ } };
    const seekTo = (t) => { try { v.currentTime = t; } catch { /* hali tayyor emas */ } };
    const segEnd = () => (seg().e > 0 ? seg().e : (Number.isFinite(v.duration) ? v.duration : 0));
    const segLenReal = (g, endGuess) => Math.max(0, (endGuess - (g.s || 0)) / segSpeed(g));

    // ---- Musiqa ----
    let audio = null;
    if (music) {
      audio = new Audio(getImageUrl(music.url));
      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = music.volume;
    }
    const musicWanted = () => Boolean(audio) && !v.paused && soundRef.current !== false;
    const tlTime = () => elapsedBefore + Math.max(0, v.currentTime - (seg().s || 0)) / segSpeed(seg());
    const syncMusic = (force) => {
      if (!audio) return;
      if (!musicWanted()) { if (!audio.paused) audio.pause(); return; }
      const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
      let target = music.start + tlTime();
      if (dur) target %= dur;
      if (force || Math.abs(audio.currentTime - target) > 0.6) { try { audio.currentTime = target; } catch { /* hali tayyor emas */ } }
      if (audio.paused) audio.play().catch(() => { /* gesture talab qilinadi */ });
    };

    // ---- Bo'lak almashtirish ----
    const enter = (keepPlaying) => {
      applyRate();
      applyVol();
      if (keepPlaying) v.play().catch(() => {});
    };
    const goTo = (n, atTime, keepPlaying = true) => {
      idx = ((n % segments.length) + segments.length) % segments.length;
      const sg = seg();
      const url = urlOf(sg);
      const target = atTime ?? sg.s ?? 0;
      if (v.getAttribute('src') === url) {
        // bir xil manba: uzluksiz bo'lsa (split) qayta qidirmaymiz
        if (Math.abs(v.currentTime - target) > 0.25) seekTo(target);
        enter(keepPlaying);
        return;
      }
      swapping = true;
      const onReady = () => {
        v.removeEventListener('loadedmetadata', onReady);
        seekTo(target);
        swapping = false;
        enter(keepPlaying);
      };
      v.addEventListener('loadedmetadata', onReady);
      v.setAttribute('src', url);
      v.load();
    };
    const next = () => {
      const sg = seg();
      elapsedBefore += segLenReal(sg, segEnd() || sg.s);
      if (idx === segments.length - 1) elapsedBefore = 0;
      goTo(idx + 1);
    };

    // Timeline vaqtiga o'tish (tahrirlash oynasi)
    apiRef.current = {
      seek: (t) => {
        let acc = 0;
        for (let i = 0; i < segments.length; i += 1) {
          const g = segments[i];
          const len = segLenReal(g, g.e > 0 ? g.e : (g.s || 0));
          if (t < acc + len || i === segments.length - 1) {
            elapsedBefore = acc;
            const within = Math.max(0, Math.min(len, t - acc));
            goTo(i, (g.s || 0) + within * segSpeed(g), !v.paused);
            syncMusic(true);
            return;
          }
          acc += len;
        }
      },
    };

    const onMeta = () => {
      applyRate();
      applyVol();
      if (!swapping && seg().s > 0 && v.currentTime < seg().s - 0.15) seekTo(seg().s);
    };
    const onPlay = () => { applyRate(); applyVol(); onMeta(); syncMusic(true); };
    const onPause = () => { syncMusic(); };
    const onVolume = () => { if (forceMute && !v.muted) v.muted = true; };
    const onEnded = () => {
      if (swapping) return;
      if (multi) next();
      else if (seg().s > 0) { seekTo(seg().s); v.play().catch(() => {}); }
    };

    const emitTime = () => { if (timeRef.current) timeRef.current(tlTime()); };
    const tick = () => {
      frame += 1;
      if (!swapping) {
        const end = segEnd();
        const sg = seg();
        if (end && v.currentTime >= end - 0.04 && !v.paused) {
          if (multi) next();
          else if (v.loop || wasLoop) { seekTo(sg.s || 0); if (audio) syncMusic(true); }
          else if (sg.e > 0) { v.pause(); seekTo(sg.e); }
        } else if (sg.s > 0 && v.currentTime < sg.s - 0.15) {
          seekTo(sg.s);
        }
        if (audio && frame % 20 === 0) syncMusic();
        if (frame % 5 === 0) emitTime();
      }
      raf = requestAnimationFrame(tick);
    };
    const first = segments[0];
    const needsLoop = first.e > 0 || first.s > 0 || multi || Boolean(audio) || wantTime || segSpeed(first) !== 1;
    const startLoop = () => { cancelAnimationFrame(raf); if (needsLoop) raf = requestAnimationFrame(tick); };
    const stopLoop = () => { cancelAnimationFrame(raf); };

    if (multi) v.loop = false; // ketma-ketlikni o'zimiz aylantiramiz
    if (forceMute) v.muted = true;
    else if (opts.unmute && soundRef.current !== false && v.muted) {
      // Muharrir: asl ovoz yoqilgan bo'lsa, <video muted> (avtoplay uchun) ni qaytadan yoqamiz.
      // Brauzer ovozli ijroni bloklasa, jim holatda davom etamiz.
      v.muted = false;
      if (!v.paused) {
        const p = v.play();
        if (p && p.catch) p.catch(() => { v.muted = true; v.play().catch(() => {}); });
      }
    }
    // birinchi bo'lak boshqa manba bo'lsa (tartib almashgan) — o'shandan boshlaymiz
    if (urlOf(first) !== v.getAttribute('src')) goTo(0, undefined, !v.paused);
    v.addEventListener('loadedmetadata', onMeta);
    v.addEventListener('play', onPlay);
    v.addEventListener('playing', startLoop);
    v.addEventListener('pause', onPause);
    v.addEventListener('pause', stopLoop);
    v.addEventListener('volumechange', onVolume);
    v.addEventListener('ended', onEnded);
    if (v.readyState >= 1) onMeta();
    if (!v.paused) { startLoop(); syncMusic(true); }
    syncRef.current = () => syncMusic(true);

    return () => {
      syncRef.current = null;
      apiRef.current = { seek: () => {} };
      stopLoop();
      swapping = false;
      v.style.filter = '';
      v.removeEventListener('loadedmetadata', onMeta);
      v.removeEventListener('play', onPlay);
      v.removeEventListener('playing', startLoop);
      v.removeEventListener('pause', onPause);
      v.removeEventListener('pause', stopLoop);
      v.removeEventListener('volumechange', onVolume);
      v.removeEventListener('ended', onEnded);
      if (audio) { audio.pause(); audio.removeAttribute('src'); audio.load(); }
      if (mainAttr && v.getAttribute('src') !== mainAttr) { v.setAttribute('src', mainAttr); v.load(); }
      v.loop = wasLoop;
      try { v.playbackRate = 1; v.volume = 1; } catch { /* */ }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref, key, dep, full, wantTime]);

  return apiRef;
}
