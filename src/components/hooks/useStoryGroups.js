import { useCallback, useEffect, useRef, useState } from 'react';
import { getStories } from '../services/stories';

const STALE_MS = 60 * 1000;

// Hikoyalar lentasi (o'zim + obunalarim). Ilovaga qaytganda yangilanadi: yangilari chiqadi, 24 soatdan o'tgani ketadi.
export default function useStoryGroups(user) {
  const [groups, setGroups] = useState([]);
  const loadedAt = useRef(0);

  const reload = useCallback(() => {
    if (!user) {
      setGroups([]);
      return;
    }
    loadedAt.current = Date.now();
    getStories()
      .then((res) => setGroups(Array.isArray(res.data?.data) ? res.data.data : []))
      .catch(() => { /* internet uzilsa — ekrandagi hikoyalar qoladi */ });
  }, [user]);

  useEffect(() => {
    reload();
    const onVisible = () => {
      if (!document.hidden && Date.now() - loadedAt.current > STALE_MS) reload();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [reload]);

  return [groups, reload];
}
