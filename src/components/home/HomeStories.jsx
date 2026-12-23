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
import { getStories, createStory, viewStory, deleteStory } from '../services/stories';
import { sendMessage } from '../services/chat';
import '../../styles/homeStories.css';

/*
 * Stories: foydalanuvchilar qo'ygan hikoyalar (24 soat) + ZUMO'ning avtomatik
 * hikoyalari (yangi tovarlar, ustalar, joylar). Hammasi haqiqiy ma'lumot.
 */

const SLIDE_MS = 5000;
const SEEN_KEY = 'zumo_stories_seen_v2';
const SEEN_MAX = 600;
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

// Ko'rilganlar: { at: { [storyId]: ko'rilgan vaqt }, keys: { [slaydKaliti]: vaqt } }
function readSeen() {
  try {
    const v = JSON.parse(localStorage.getItem(SEEN_KEY) || '{}') || {};
    return { at: v.at || {}, keys: v.keys || {} };
  } catch {
    return { at: {}, keys: {} };
  }
}

const slideKey = (sl) => sl.storyId || sl.link || sl.image || '';

// Instagram kabi: halqa faqat haqiqatan yangi narsa qo'shilganda rangli bo'ladi.
// Slayd ko'rilgan (kalit eslab qolingan) yoki oxirgi ko'rishdan oldin yaratilgan bo'lsa — yangi emas.
// Bu ro'yxat tartibi o'zgarsa ham ("siz uchun" saralash) story qayta "yangi" bo'lib qolmasligi uchun.
function isStorySeen(story, seen) {
  const viewedAt = seen.at[story.id];
  if (!viewedAt) return false;
  return story.slides.every((sl) => seen.keys[slideKey(sl)] || (sl.at && sl.at <= viewedAt));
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
  const [seen, setSeen] = useState(readSeen);
  const [open, setOpen] = useState(null);
  const [groups, setGroups] = useState([]);
  const [draft, setDraft] = useState(null); // tanlangan fayl
  const fileRef = useRef(null);

  const loadStories = useCallback(() => {
    if (!user) {
      setGroups([]);
      return;
    }
    getStories()
      .then((res) => setGroups(Array.isArray(res.data?.data) ? res.data.data : []))
      .catch(() => setGroups([]));
  }, [user]);

  useEffect(() => {
    loadStories();
  }, [loadStories]);

  const stories = useMemo(() => {
    const userStories = groups.map((g) => toUserStory(g, myId));
    const list = [...userStories, ...buildAutoStories(content)];
    return list;
  }, [content, groups, myId]);

  const markSeen = useCallback((story) => {
    setSeen((prev) => {
      if (isStorySeen(story, prev)) return prev;
      const now = Date.now();
      const keys = { ...prev.keys };
      story.slides.forEach((sl) => { const k = slideKey(sl); if (k) keys[k] = now; });
      // Xotira o'smasin: eng eski kalitlarni tashlaymiz
      const trimmed = Object.entries(keys).sort((a, b) => b[1] - a[1]).slice(0, SEEN_MAX);
      const next = { at: { ...prev.at, [story.id]: now }, keys: Object.fromEntries(trimmed) };
      try {
        localStorage.setItem(SEEN_KEY, JSON.stringify(next));
      } catch {
        /* xotira to'la */
      }
      return next;
    });
  }, []);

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
            onSeen={markSeen}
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
export function StoryViewer({ stories, startIndex, onSeen, onClose, onGo, onDeleted, onReplied, canView }) {
  const [storyIdx, setStoryIdx] = useState(startIndex);
  const [slideIdx, setSlideIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [duration, setDuration] = useState(SLIDE_MS);
  const [deleting, setDeleting] = useState(false);
  const [reply, setReply] = useState('');
  const [replyFocus, setReplyFocus] = useState(false);
  const [sending, setSending] = useState(false);
  const touch = useRef(null);
  const videoRef = useRef(null);

  const story = stories[storyIdx];
  const slide = story?.slides[slideIdx];

  // Instagram kabi: hikoya ekranda ochilishi bilan "ko'rildi" — yopib chiqsa ham halqa kulrang bo'ladi
  useEffect(() => {
    if (story) onSeen(story);
  }, [story, onSeen]);

  const next = useCallback(() => {
    if (!story) return;
    if (slideIdx < story.slides.length - 1) {
      setSlideIdx((i) => i + 1);
    } else if (storyIdx < stories.length - 1) {
      onSeen(story);
      setStoryIdx((i) => i + 1);
      setSlideIdx(0);
    } else {
      onSeen(story);
      onClose();
    }
  }, [story, slideIdx, storyIdx, stories.length, onSeen, onClose]);

  const prev = useCallback(() => {
    if (slideIdx > 0) setSlideIdx((i) => i - 1);
    else if (storyIdx > 0) {
      setStoryIdx((i) => i - 1);
      setSlideIdx(0);
    }
  }, [slideIdx, storyIdx]);

  // Rasm — 5 soniya; video — o'z davomiyligi (videoning onEnded'i keyingisiga o'tkazadi)
  useEffect(() => {
    setDuration(SLIDE_MS);
  }, [storyIdx, slideIdx]);

  useEffect(() => {
    if (paused || replyFocus || slide?.video) return undefined;
    const id = window.setTimeout(next, SLIDE_MS);
    return () => window.clearTimeout(id);
  }, [next, paused, replyFocus, slide]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (paused || replyFocus) v.pause();
    else v.play()?.catch(() => {
      // iPhone ovozli avtomatik ijroni bloklasa — ovozsiz davom etamiz
      v.muted = true;
      v.play()?.catch(() => {});
    });
  }, [paused, replyFocus, slide]);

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

  const onTouchStart = (e) => {
    if (e.target.closest?.('.story-reply')) return;
    const p = e.touches[0];
    touch.current = { x: p.clientX, y: p.clientY };
    setPaused(true);
  };
  const onTouchEnd = (e) => {
    if (e.target.closest?.('.story-reply')) return;
    setPaused(false);
    const start = touch.current;
    touch.current = null;
    if (!start) return;
    const p = e.changedTouches[0];
    const dy = p.clientY - start.y;
    const dx = p.clientX - start.x;
    if (dy > 80 && Math.abs(dy) > Math.abs(dx)) {
      e.preventDefault();
      onClose();
    }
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
  const media = slide.video || slide.image;

  return (
    <div
      className="story-viewer"
      role="dialog"
      aria-modal="true"
      aria-label={story.label}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      onMouseDown={() => setPaused(true)}
      onMouseUp={() => setPaused(false)}
    >
      {slide.image && <img key={`b-${media}`} className="story-viewer__bg" src={slide.image} alt="" aria-hidden="true" />}
      {slide.video ? (
        <video
          key={media}
          ref={videoRef}
          className="story-viewer__img story-viewer__video"
          src={slide.video}
          autoPlay
          playsInline
          preload="auto"
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration;
            if (Number.isFinite(d) && d > 0) setDuration(Math.min(d, 60) * 1000);
          }}
          onTimeUpdate={(e) => {
            if (e.currentTarget.currentTime >= 60) next();
          }}
          onEnded={next}
          onError={next}
        />
      ) : (
        <img key={media} className="story-viewer__img" src={slide.image} alt="" />
      )}

      <div className="story-viewer__top">
        <div className="story-viewer__bars">
          {story.slides.map((_, i) => (
            <span key={i} className="story-viewer__bar">
              <span
                key={`${storyIdx}-${slideIdx}-${duration}`}
                className={
                  i < slideIdx ? 'is-done' : i === slideIdx ? `is-active${paused ? ' is-paused' : ''}` : ''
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

      <button type="button" className="story-viewer__tap story-viewer__tap--prev" onClick={prev} aria-label={T('Oldingi')} />
      <button type="button" className="story-viewer__tap story-viewer__tap--next" onClick={next} aria-label={T('Keyingi')} />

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
            onMouseDown={(e) => e.stopPropagation()}
            onMouseUp={(e) => e.stopPropagation()}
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
