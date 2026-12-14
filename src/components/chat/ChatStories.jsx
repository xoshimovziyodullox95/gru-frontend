import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { T } from '../utils/T';
import { useAuth } from '../context/AuthContext';
import { useMyMongoId } from '../hooks/useMyMongoId';
import { getStories } from '../services/stories';
import { StoryViewer, StoryComposer, toUserStory } from '../home/HomeStories.jsx';
import '../../styles/homeStories.css';
import '../../styles/chatStories.css';

/*
 * Chat sahifasidagi hikoyalar (Telegram uslubida):
 *  - ro'yxat tepasida doiralar qatori (o'zimniki + obuna bo'lganlar)
 *  - iPhone'da ro'yxat pastga aylantirilsa, doiralar sarlavha yonidagi
 *    kichik avatarlar to'plamiga yig'iladi (--story-p: 0 → 1)
 *  - hikoyaga javob yozilsa, xabar o'sha odam bilan chatga tushadi
 */

const SEEN_KEY = 'zumo_stories_seen_v1';
const MAX_FILE_MB = 100;

function readSeen() {
  try {
    return JSON.parse(localStorage.getItem(SEEN_KEY) || '{}') || {};
  } catch {
    return {};
  }
}

export function useStoryFeed() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const myId = useMyMongoId();
  const [groups, setGroups] = useState([]);
  const [seen, setSeen] = useState(readSeen);
  const [open, setOpen] = useState(null);
  const [draft, setDraft] = useState(null);
  const fileRef = useRef(null);

  const reload = useCallback(() => {
    if (!user) return setGroups([]);
    getStories()
      .then((res) => setGroups(Array.isArray(res.data?.data) ? res.data.data : []))
      .catch(() => setGroups([]));
  }, [user]);

  useEffect(() => { reload(); }, [reload]);

  const stories = useMemo(
    () => groups
      .map((g) => toUserStory(g, myId))
      .map((s) => ({ ...s, version: s.slides.map((x) => x.storyId).join('|') })),
    [groups, myId]
  );

  const ordered = useMemo(() => {
    const own = stories.filter((s) => s.own);
    const rest = stories
      .filter((s) => !s.own)
      .sort((a, b) => Number(seen[a.id] === a.version) - Number(seen[b.id] === b.version));
    return [...own, ...rest];
  }, [stories, seen]);

  const markSeen = useCallback((story) => {
    setSeen((prev) => {
      if (prev[story.id] === story.version) return prev;
      const next = { ...prev, [story.id]: story.version };
      try { localStorage.setItem(SEEN_KEY, JSON.stringify(next)); } catch { /* xotira to'la */ }
      return next;
    });
  }, []);

  const pickFile = () => {
    if (!user) return navigate('/login');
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

  const isSeen = (s) => !s.own && seen[s.id] === s.version;

  return {
    user, ordered, isSeen, markSeen, reload, open, setOpen, draft, setDraft, fileRef, pickFile, onFile, navigate,
    ownStory: ordered.find((s) => s.own),
  };
}

const coverOf = (s) => s.avatar || s.slides[0]?.image || '/images/user-default.svg';

/** Ro'yxat tepasidagi doiralar qatori */
export function StoryRow({ feed }) {
  const { ordered, ownStory, isSeen, setOpen, pickFile } = feed;
  return (
    <div className="chat-stories" role="list">
      <div className="chat-stories__track">
        {!ownStory && (
          <button type="button" role="listitem" className="chat-story chat-story--add" onClick={pickFile}>
            <span className="chat-story__ring is-seen">
              <span className="chat-story__add"><Plus size={24} strokeWidth={2.6} /></span>
            </span>
            <span className="chat-story__label">{T('Mening hikoyam')}</span>
          </button>
        )}
        {ordered.map((s, index) => (
          <div key={s.id} role="listitem" className="chat-story">
            <button type="button" className="chat-story__btn" onClick={() => setOpen({ index })}>
              <span className={`chat-story__ring${isSeen(s) ? ' is-seen' : ''}`}>
                <img src={coverOf(s)} alt="" loading="lazy" decoding="async" />
              </span>
              <span className="chat-story__label">{s.own ? T('Mening hikoyam') : s.label}</span>
            </button>
            {s.own && (
              <button type="button" className="chat-story__plus" onClick={pickFile} aria-label={T('Hikoya qo‘shish')}>
                <Plus size={13} strokeWidth={3} />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Sarlavha yonidagi yig'ilgan avatarlar (faqat iPhone'da ko'rinadi) */
export function StoryStack({ feed }) {
  const { ordered, isSeen, setOpen } = feed;
  const others = ordered.filter((s) => !s.own);
  const list = (others.length ? others : ordered).slice(0, 3);
  if (!list.length) return null;
  const startIndex = ordered.indexOf(list[0]);
  return (
    <button
      type="button"
      className="chat-story-stack"
      onClick={() => setOpen({ index: Math.max(0, startIndex) })}
      aria-label={T('Hikoyalar')}
    >
      {list.map((s, i) => (
        <span key={s.id} className={`chat-story-stack__item${isSeen(s) ? ' is-seen' : ''}`} style={{ zIndex: 3 - i }}>
          <img src={coverOf(s)} alt="" />
        </span>
      ))}
    </button>
  );
}

/** Ko'rish oynasi + yangi hikoya oynasi + fayl tanlash */
export function StoryLayer({ feed }) {
  const { user, ordered, markSeen, reload, open, setOpen, draft, setDraft, fileRef, onFile, navigate } = feed;
  return (
    <>
      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm"
        hidden
        onChange={onFile}
      />
      {draft && createPortal(
        <StoryComposer
          file={draft}
          onClose={() => setDraft(null)}
          onDone={() => { setDraft(null); reload(); }}
        />,
        document.body
      )}
      {open && createPortal(
        <StoryViewer
          stories={ordered}
          startIndex={open.index}
          onSeen={markSeen}
          onClose={() => setOpen(null)}
          onGo={(link) => { setOpen(null); navigate(link); }}
          onDeleted={() => { setOpen(null); reload(); }}
          onReplied={(userId) => { setOpen(null); navigate(`/chat?userId=${userId}`); }}
          canView={Boolean(user)}
        />,
        document.body
      )}
    </>
  );
}
