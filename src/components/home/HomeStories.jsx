import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { X, ArrowRight, Plus, Eye, Trash2, Loader2, Send, Heart, MapPin } from 'lucide-react';
import { getImageUrl } from '../utils/imageUrl';
import { formatPrice, formatListingPrice } from '../utils/formatPrice';
import { T } from '../utils/T';
import { isNewYearSeason } from '../common/NewYearDecor.jsx';
import { useAuth } from '../context/AuthContext';
import { useMyMongoId } from '../hooks/useMyMongoId';
import { createStory, viewStory, deleteStory } from '../services/stories';
import useStoryGroups from '../hooks/useStoryGroups';
import useEscapeClose from '../hooks/useEscapeClose';
import { firstUnseenSlide, isStorySeen, markSlideShown, markStorySeen, readSeen, useStorySeen } from './storySeen';
import { sendMessage } from '../services/chat';
import '../../styles/homeStories.css';

/*
 * Stories: foydalanuvchilar qo'ygan hikoyalar (24 soat) + ZUMO'ning avtomatik
 * hikoyalari (yangi tovarlar, ustalar, joylar). Hammasi haqiqiy ma'lumot.
 */

const SLIDE_MS = 5000;
const VIDEO_MAX_S = 60;
const HOLD_MS = 250; // bundan uzoq bosish — pauza, qisqasi — keyingisiga o'tish
const MAX_FILE_MB = 100;

function firstImage(item) {
  const list = [
    ...(Array.isArray(item?.images) ? item.images : []),
    item?.image,
    item?.thumbnail,
    item?.coverImage,
    ...(Array.isArray(item?.media) ? item.media : []),
  ];
  return list.find(
    (u) => typeof u === 'string' && u && !/\.(mp4|mov|webm|m3u8|avi|mkv)(\?|$)/i.test(u)
  );
}

function newest(items, n) {
  return [...(items || [])]
    .filter((x) => (x?._id || x?.id) && firstImage(x))
    .sort((a, b) => Date.parse(b?.createdAt || 0) - Date.parse(a?.createdAt || 0))
    .slice(0, n);
}

// Joylashuv (Instagram'dagi kabi ism ostida)
function placeOf(x) {
  const loc = x?.location;
  const parts = [
    x?.attributes?.region, x?.region, x?.city, x?.district,
    typeof loc === 'string' ? loc : loc?.address || loc?.city || loc?.region,
    x?.address,
  ].filter((v) => typeof v === 'string' && v.trim());
  return parts[0] ? parts[0].trim().slice(0, 60) : '';
}

function timeAgo(date) {
  const min = Math.max(1, Math.round((Date.now() - Date.parse(date)) / 60000));
  if (min < 60) return `${min} ${T('daqiqa oldin')}`;
  return `${Math.round(min / 60)} ${T('soat oldin')}`;
}

function buildAutoStories(content) {
  const list = [];

  if (isNewYearSeason()) {
    list.push({
      id: 'newyear',
      label: T('Yangi yil'),
      slides: [
        { image: '/images/banners/newyear.webp', title: T('Sovg‘alarni ZUMO’dan toping'), text: T('Yaqinlaringizni xursand qiling'), link: '/marketplace/all', cta: T('Tanlash') },
      ],
    });
  }

  const sources = [
    { id: 'new-items', key: 'equipment', label: T('Yangi tovarlar'), title: (x) => x.title || x.name, text: (x) => formatListingPrice(x) || '', link: (id) => `/equipment/${id}`, cta: T('Ko‘rish') },
    { id: 'masters', key: 'services', label: T('Ustalar'), title: (x) => x.name || x.title, text: (x) => x.price_range || '', link: (id) => `/service-provider/${id}`, cta: T('Bog‘lanish') },
    { id: 'places', key: 'locations', label: T('Joylar'), title: (x) => x.title || x.name, text: (x) => formatPrice(x.price, x.currency) || '', link: (id) => `/location/${id}`, cta: T('Ko‘rish') },
  ];
  sources.forEach((src) => {
    const items = newest(content?.[src.key], 8);
    if (!items.length) return;
    list.push({
      id: src.id,
      label: src.label,
      slides: items.map((x) => ({
        image: getImageUrl(firstImage(x)),
        at: Date.parse(x.createdAt) || 0,
        place: placeOf(x),
        title: src.title(x),
        text: src.text(x),
        link: src.link(x._id || x.id),
        cta: src.cta,
      })),
    });
  });

  list.push({
    id: 'zumo',
    label: 'ZUMO',
    slides: [
      { image: '/images/banners/seller.webp', title: T('Tovaringiz bormi?'), text: T('ZUMO’da bepul joylang va soting'), link: '/add-equipment', cta: T('E’lon berish') },
      { image: '/images/banners/provider.webp', title: T('Hunaringiz bormi?'), text: T('Usta bo‘ling — mijozlar sizni topsin'), link: '/become-provider', cta: T('Usta bo‘lish') },
      { image: '/images/banners/services.webp', title: T('Usta kerakmi?'), text: T('Ishonchli ustani tez toping'), link: '/marketplace/services', cta: T('Usta topish') },
    ],
  });

  return list;
}

export function toUserStory(group, myId) {
  const own = Boolean(myId) && group.userId === myId;
  return {
    id: `u-${group.userId}`,
    userId: group.userId,
    own,
    label: own ? T('Siz') : String(group.name || 'ZUMO').split(/\s+/)[0],
    name: group.name,
    avatar: group.avatar ? getImageUrl(group.avatar) : '',
    slides: group.items.map((it) => ({
      storyId: it.id,
      image: it.isVideo ? '' : getImageUrl(it.mediaUrl),
      video: it.isVideo ? getImageUrl(it.mediaUrl) : '',
      at: Date.parse(it.createdAt) || 0,
      title: it.caption || '',
      text: timeAgo(it.createdAt),
      link: it.link || '',
      cta: it.link ? T('Ko‘rish') : '',
      views: it.views,
    })),
  };
}

export default function HomeStories({ content }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const myId = useMyMongoId();
  const seen = useStorySeen();
  const [open, setOpen] = useState(null);
  const [groups, loadStories] = useStoryGroups(user);
  const [draft, setDraft] = useState(null); // tanlangan fayl
  const fileRef = useRef(null);

  const stories = useMemo(() => {
    const userStories = groups.map((g) => toUserStory(g, myId));
    const list = [...userStories, ...buildAutoStories(content)];
    return list;
  }, [content, groups, myId]);

  // O'zimniki birinchi, keyin ko'rilmaganlar
  const ordered = useMemo(() => {
    const own = stories.filter((s) => s.own);
    const rest = stories
      .filter((s) => !s.own)
      .sort((a, b) => Number(isStorySeen(a, seen)) - Number(isStorySeen(b, seen)));
    return [...own, ...rest];
  }, [stories, seen]);

  const ownStory = ordered.find((s) => s.own);

  const pickFile = () => {
    if (!user) {
      navigate('/login');
      return;
    }
    fileRef.current?.click();
  };

  const onFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > MAX_FILE_MB * 1024 * 1024) {
      window.alert(T('Fayl 100 MB dan katta'));
      return;
    }
    setDraft(file);
  };

  return (
    <>
      <div className="home-stories" role="list">
        {/* O'z hikoyasini qo'shish */}
        {!ownStory && (
          <button type="button" role="listitem" className="home-story home-story--add" onClick={pickFile}>
            <span className="home-story__ring">
              <span className="home-story__add-avatar">
                <Plus size={26} strokeWidth={2.6} />
              </span>
            </span>
            <span className="home-story__label">{T('Hikoya qo‘shish')}</span>
          </button>
        )}

        {ordered.map((s, index) => {
          const isSeen = isStorySeen(s, seen);
          const cover = s.avatar || s.slides[0].image || '/images/user-default.svg';
          return (
            <div key={s.id} role="listitem" className={`home-story${isSeen ? ' is-seen' : ''}`}>
              <button type="button" className="home-story__btn" onClick={() => setOpen({ index })}>
                <span className="home-story__ring">
                  {cover ? <img src={cover} alt="" loading="lazy" decoding="async" /> : null}
                </span>
                <span className="home-story__label">{s.label}</span>
              </button>
              {s.own && (
                <button type="button" className="home-story__plus" onClick={pickFile} aria-label={T('Hikoya qo‘shish')}>
                  <Plus size={14} strokeWidth={3} />
                </button>
              )}
            </div>
          );
        })}
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm"
        hidden
        onChange={onFile}
      />

      {draft &&
        createPortal(
          <StoryComposer
            file={draft}
            onClose={() => setDraft(null)}
            onDone={() => {
              setDraft(null);
              loadStories();
            }}
          />,
          document.body
        )}

      {open &&
        createPortal(
          <StoryViewer
            stories={ordered}
            startIndex={open.index}
            onClose={() => setOpen(null)}
            onGo={(link) => {
              setOpen(null);
              navigate(link);
            }}
            onDeleted={() => {
              setOpen(null);
              loadStories();
            }}
            onReplied={(userId) => {
              setOpen(null);
              navigate(`/chat?userId=${userId}`);
            }}
            canView={Boolean(user)}
          />,
          document.body
        )}
    </>
  );
}

/* ------------------------------------------------------------
   Yangi hikoya: oldindan ko'rish + izoh + joylash
   ------------------------------------------------------------ */
export function StoryComposer({ file, onClose, onDone }) {
  const [caption, setCaption] = useState('');
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState('');
  const isVideo = file.type.startsWith('video/') || /\.(mov|mp4|webm)$/i.test(file.name);
  const [url, setUrl] = useState('');
  const abortRef = useRef(null);
  useEscapeClose(true, onClose);

  useEffect(() => {
    const u = URL.createObjectURL(file);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);
  useEffect(() => () => abortRef.current?.abort(), []);

  const submit = async () => {
    setError('');
    setProgress(0);
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      await createStory(file, { caption: caption.trim(), onProgress: setProgress, signal: controller.signal });
      onDone();
    } catch (err) {
      if (controller.signal.aborted) return;
      setProgress(null);
      setError(err?.response?.data?.error || T('Hikoya saqlanmadi, qayta urinib ko‘ring'));
    }
  };

  const busy = progress !== null;

  return (
    <div className="story-viewer story-composer" role="dialog" aria-modal="true">
      {!url ? null : isVideo ? (
        <video className="story-viewer__img" src={url} autoPlay muted loop playsInline />
      ) : (
        <img className="story-viewer__img" src={url} alt="" />
      )}

      <div className="story-viewer__top">
        <div className="story-viewer__head">
          <strong>{T('Yangi hikoya')}</strong>
          <button type="button" className="story-viewer__close" onClick={onClose} aria-label={T('Yopish')}>
            <X size={24} />
          </button>
        </div>
      </div>

      <div className="story-viewer__bottom">
        <input
          className="story-composer__caption"
          type="text"
          value={caption}
          maxLength={200}
          placeholder={T('Izoh yozing (ixtiyoriy)')}
          onChange={(e) => setCaption(e.target.value)}
          disabled={busy}
        />
        {error && <p className="story-composer__error">{error}</p>}
        <button type="button" className="story-viewer__cta" onClick={submit} disabled={busy}>
          {busy ? (
            <>
              <Loader2 size={18} className="story-composer__spin" /> {progress < 100 ? `${progress}%` : T('Saqlanmoqda…')}
            </>
          ) : (
            <>
              {T('Joylash')} <ArrowRight size={16} strokeWidth={2.6} />
            </>
          )}
        </button>
        <p className="story-composer__hint">{T('Hikoya 24 soatdan keyin o‘zi o‘chadi')}</p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------
   To'liq ekranli ko'rish
   ------------------------------------------------------------ */
export function StoryViewer({ stories: latest, startIndex, onClose, onGo, onDeleted, onReplied, canView }) {
  // Ro'yxat ochilgan paytdagi holida qotiriladi: tashqarida ko'rilganlar oxiriga suriladi,
  // shusiz oyna ochiq turganda boshqa odamning hikoyasiga sakrab ketardi
  const [stories] = useState(latest);
  const [startSeen] = useState(readSeen);
  const [pos, setPos] = useState(() => ({ story: startIndex, slide: firstUnseenSlide(latest[startIndex], startSeen) }));
  const { story: storyIdx, slide: slideIdx } = pos;
  const [held, setHeld] = useState(false);
  const [hidden, setHidden] = useState(false); // ilova fonga o'tgan
  const [media, setMedia] = useState({ key: '', status: 'loading', ms: SLIDE_MS });
  const [deleting, setDeleting] = useState(false);
  const [reply, setReply] = useState('');
  const [replyFocus, setReplyFocus] = useState(false);
  const [sending, setSending] = useState(false);
  const press = useRef(null);
  const skipClick = useRef(false);
  const elapsed = useRef(0);
  const videoRef = useRef(null);

  const story = stories[storyIdx];
  const slide = story?.slides[slideIdx];
  const posKey = `${storyIdx}-${slideIdx}`;
  // loading — yuklanmoqda, ready — ko'rinib turibdi, failed — ochilmadi
  const { status, ms: duration } = media.key === posKey ? media : { status: 'loading', ms: SLIDE_MS };
  const setStatus = (next, ms) => setMedia((m) => ({
    key: posKey, status: next, ms: ms || (m.key === posKey ? m.ms : SLIDE_MS),
  }));
  const paused = held || hidden || replyFocus || sending || deleting;
  const running = !paused && status !== 'loading';

  // Instagram kabi: hikoya ekranda ochilishi bilan "ko'rildi" — yopib chiqsa ham halqa kulrang bo'ladi
  useEffect(() => {
    if (story) markStorySeen(story);
  }, [story]);
  useEffect(() => {
    if (slide && status === 'ready') markSlideShown(slide);
  }, [slide, status]);

  const goStory = useCallback((index) => {
    if (index >= stories.length) return onClose();
    if (index < 0) return undefined;
    setReply('');
    return setPos({ story: index, slide: firstUnseenSlide(stories[index], startSeen) });
  }, [stories, startSeen, onClose]);

  const next = useCallback(() => {
    if (slideIdx < story.slides.length - 1) setPos({ story: storyIdx, slide: slideIdx + 1 });
    else goStory(storyIdx + 1);
  }, [story, slideIdx, storyIdx, goStory]);

  const prev = useCallback(() => {
    if (slideIdx > 0) setPos({ story: storyIdx, slide: slideIdx - 1 });
    else goStory(storyIdx - 1);
  }, [slideIdx, storyIdx, goStory]);

  // Rasm (yoki ochilmagan media) — 5 soniya. Pauzadan keyin qolgan joyidan davom etadi, yuklanguncha sanalmaydi.
  // Video o'zi tugaganda o'tadi (onEnded)
  useEffect(() => {
    elapsed.current = 0;
  }, [posKey]);
  useEffect(() => {
    if (!running || (slide?.video && status !== 'failed')) return undefined;
    const from = performance.now();
    const id = window.setTimeout(next, Math.max(0, SLIDE_MS - elapsed.current));
    return () => {
      window.clearTimeout(id);
      elapsed.current += performance.now() - from;
    };
  }, [next, running, slide, status]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (paused) v.pause();
    else v.play()?.catch((err) => {
      // iPhone ovozli avtomatik ijroni bloklasa — ovozsiz davom etamiz (pauza sabab uzilgani bunga kirmaydi)
      if (err?.name !== 'NotAllowedError') return;
      v.muted = true;
      v.play()?.catch(() => {});
    });
  }, [paused, posKey]);

  // Keyingi rasm oldindan yuklanadi — o'tganda qora ekran bo'lmaydi
  useEffect(() => {
    const following = story?.slides[slideIdx + 1] || stories[storyIdx + 1]?.slides[0];
    if (following?.image) new Image().src = following.image;
  }, [stories, story, storyIdx, slideIdx]);

  useEffect(() => {
    const onVisibility = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  // Server'da "ko'rildi" (o'zgalarning hikoyasi)
  useEffect(() => {
    if (canView && slide?.storyId && !story?.own) viewStory(slide.storyId);
  }, [canView, slide, story]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') next();
      if (e.key === 'ArrowLeft') prev();
    };
    window.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [next, prev, onClose]);

  if (!story || !slide) return null;

  const canReply = Boolean(canView && onReplied && !story.own && story.userId && slide.storyId);

  // Hikoyaga javob — xabar shu odam bilan chatga yuboriladi
  const sendReply = async (text) => {
    const msg = String(text || '').trim();
    if (!msg || sending) return;
    setSending(true);
    try {
      const quote = slide.title ? ` «${slide.title.slice(0, 60)}»` : '';
      await sendMessage({ to: story.userId, message: `${T('Hikoyangizga javob')}${quote}:\n${msg}` });
      setReply('');
      onReplied(story.userId);
    } catch {
      setSending(false);
      window.alert(T('Xabar yuborilmadi'));
    }
  };

  // Barmoq: bosib turish — pauza, pastga — yopish, chapga/o'ngga — keyingi/oldingi odam, qisqa bosish — slayd
  const onPointerDown = (e) => {
    skipClick.current = false;
    if (!e.isPrimary || e.target.closest?.('.story-reply')) return;
    press.current = { x: e.clientX, y: e.clientY, at: performance.now() };
    setHeld(true);
  };
  const onPointerEnd = (e) => {
    const start = press.current;
    if (!start || !e.isPrimary) return;
    press.current = null;
    setHeld(false);
    if (e.type !== 'pointerup') return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    const moved = Math.max(Math.abs(dx), Math.abs(dy));
    // Bosib turib qo'yib yuborilganda yoki surilganda tugma bosilgan hisoblanmasin
    skipClick.current = moved > 12 || performance.now() - start.at > HOLD_MS;
    if (dy > 80 && dy > Math.abs(dx)) onClose();
    else if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) goStory(storyIdx + (dx < 0 ? 1 : -1));
  };
  const onTap = (go) => () => {
    if (skipClick.current) skipClick.current = false;
    else go();
  };

  const remove = async () => {
    if (!slide.storyId || deleting) return;
    if (!window.confirm(T('Hikoyani o‘chirasizmi?'))) return;
    setDeleting(true);
    try {
      await deleteStory(slide.storyId);
      onDeleted();
    } catch {
      setDeleting(false);
    }
  };

  const avatar = story.avatar || story.slides[0].image || '/images/user-default.svg';

  return (
    <div
      className="story-viewer"
      role="dialog"
      aria-modal="true"
      aria-label={story.label}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onPointerLeave={onPointerEnd}
      onContextMenu={(e) => { if (!e.target.closest?.('.story-reply')) e.preventDefault(); }}
    >
      {slide.image && <img key={`b-${posKey}`} className="story-viewer__bg" src={slide.image} alt="" aria-hidden="true" />}
      {slide.video ? (
        <video
          key={posKey}
          ref={videoRef}
          className="story-viewer__img story-viewer__video"
          src={slide.video}
          autoPlay
          playsInline
          preload="auto"
          onPlaying={(e) => {
            const d = e.currentTarget.duration;
            setStatus('ready', Number.isFinite(d) && d > 0 ? Math.min(d, VIDEO_MAX_S) * 1000 : VIDEO_MAX_S * 1000);
          }}
          onWaiting={() => setStatus('loading')}
          onTimeUpdate={(e) => {
            if (e.currentTarget.currentTime >= VIDEO_MAX_S) next();
          }}
          onEnded={next}
          // Katta video serverda 1–2 daqiqa tayyorlanadi: hozirgina qo'yilgan bo'lsa shuni aytamiz
          onError={() => setMedia({ key: posKey, status: 'failed', ms: SLIDE_MS, preparing: Date.now() - (slide.at || 0) < 10 * 60 * 1000 })}
        />
      ) : (
        <img
          key={posKey}
          className="story-viewer__img"
          src={slide.image}
          alt=""
          draggable={false}
          onLoad={() => setStatus('ready')}
          onError={() => setStatus('failed')}
        />
      )}
      {status === 'loading' && <Loader2 size={34} className="story-viewer__wait story-composer__spin" />}
      {status === 'failed' && (
        <p className="story-viewer__failed">
          {media.preparing ? T('Video tayyorlanmoqda, 1–2 daqiqadan keyin qayta oching') : T('Yuklanmadi. Internetni tekshiring')}
        </p>
      )}

      <div className="story-viewer__top">
        <div className="story-viewer__bars">
          {story.slides.map((_, i) => (
            <span key={i} className="story-viewer__bar">
              <span
                key={`${posKey}-${duration}`}
                className={
                  i < slideIdx ? 'is-done' : i === slideIdx ? `is-active${running ? '' : ' is-paused'}` : ''
                }
                style={i === slideIdx ? { animationDuration: `${duration}ms` } : undefined}
              />
            </span>
          ))}
        </div>
        <div className="story-viewer__head">
          <span className="story-viewer__avatar">
            <img src={avatar} alt="" />
          </span>
          <span className="story-viewer__who">
            <strong>
              {story.own ? T('Sizning hikoyangiz') : story.name || story.label}
              {slide.storyId && <small className="story-viewer__time">{slide.text}</small>}
            </strong>
            {slide.place && (
              <small className="story-viewer__place"><MapPin size={12} strokeWidth={2.4} /> {slide.place}</small>
            )}
          </span>
          <button type="button" className="story-viewer__close" onClick={onClose} aria-label={T('Yopish')}>
            <X size={24} />
          </button>
        </div>
      </div>

      <button type="button" className="story-viewer__tap story-viewer__tap--prev" onClick={onTap(prev)} aria-label={T('Oldingi')} />
      <button type="button" className="story-viewer__tap story-viewer__tap--next" onClick={onTap(next)} aria-label={T('Keyingi')} />

      <div className="story-viewer__bottom">
        {slide.title && <h3>{slide.title}</h3>}
        {!slide.storyId && slide.text && <p>{slide.text}</p>}
        {slide.link && slide.cta && (
          <button type="button" className="story-viewer__cta" onClick={() => onGo(slide.link)}>
            {slide.cta} <ArrowRight size={16} strokeWidth={2.6} />
          </button>
        )}
        {canReply && (
          <form
            className="story-reply"
            onSubmit={(e) => { e.preventDefault(); sendReply(reply); }}
          >
            <input
              type="text"
              value={reply}
              maxLength={1000}
              placeholder={T('Javob yozish…')}
              onChange={(e) => setReply(e.target.value)}
              onFocus={() => setReplyFocus(true)}
              onBlur={() => setReplyFocus(false)}
              disabled={sending}
              enterKeyHint="send"
            />
            {reply.trim() ? (
              <button type="submit" className="story-reply__btn story-reply__btn--send" disabled={sending} aria-label={T('Yuborish')}>
                {sending ? <Loader2 size={20} className="story-composer__spin" /> : <Send size={20} />}
              </button>
            ) : (
              <button type="button" className="story-reply__btn" disabled={sending} onClick={() => sendReply('❤️')} aria-label={T('Yoqdi')}>
                <Heart size={24} />
              </button>
            )}
          </form>
        )}
        {story.own && slide.storyId && (
          <div className="story-viewer__owner">
            <span>
              <Eye size={16} /> {slide.views || 0} {T('ko‘rish')}
            </span>
            <button type="button" onClick={remove} disabled={deleting}>
              <Trash2 size={16} /> {T('O‘chirish')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
