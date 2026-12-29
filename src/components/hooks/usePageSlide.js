// Marketplace ichida sahifadan sahifaga o'tish: tepa va pastki menyu joyida turadi, faqat kontent suriladi.
// Ochilganda yangi sahifa o'ngdan kiradi, yopilganda eskisi o'ngga chiqib ketadi.
import { useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import { attachListingSwipe, isListingPath } from '../utils/listingSwipe';

const TABS = ['/marketplace', '/cart', '/marketplace/profile'];
const TIMING = { duration: 280, easing: 'cubic-bezier(0.25, 0.8, 0.3, 1)', fill: 'both' };

export default function usePageSlide(stageRef, pageRef) {
  const location = useLocation();
  const navType = useNavigationType();
  const navigate = useNavigate();
  const { pathname } = location;
  const last = useRef(null);
  const scrolls = useRef(new Map()); // eski sahifa DOM'dan olinganda scroll joylari yo'qoladi — eslab turamiz

  const now = useRef({});
  useLayoutEffect(() => { now.current = { navType, swiped: Boolean(location.state?.swiped), navigate }; });

  useLayoutEffect(() => {
    const page = pageRef.current;
    const prev = last.current;
    const saved = scrolls.current;
    const idx = window.history.state?.idx ?? 0;
    last.current = { page, idx, pathname };
    if (!prev || prev.page === page) return undefined;
    scrolls.current = new Map();

    const { swiped, navType: type } = now.current;
    const still = swiped
      || (TABS.includes(prev.pathname) && TABS.includes(pathname))
      || !page.animate
      || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still) return undefined;

    const back = idx < prev.idx || (idx === prev.idx && type === 'REPLACE');
    const old = prev.page; // React uni olib tashlagan, lekin ko'rinishi butun — chiqish animatsiyasi uchun qaytaramiz
    const stage = stageRef.current;
    stage.querySelectorAll('.mkt-page--old').forEach((el) => el.remove());
    old.classList.add('mkt-page--old');
    old.setAttribute('aria-hidden', 'true');
    old.inert = true;
    old.style.transform = '';
    stage.appendChild(old); // yangisidan keyin: querySelector('.mkt-content') doim tirik sahifani topadi
    saved.forEach(([left, top], el) => {
      if (!old.contains(el)) return;
      el.style.scrollBehavior = 'auto';
      el.scrollLeft = left;
      el.scrollTop = top;
    });

    const [top, under] = back ? [old, page] : [page, old];
    top.classList.add('mkt-page--top');
    under.classList.add('mkt-page--under');
    const at = (x) => ({ transform: x ? `translate3d(${x}%, 0, 0)` : 'none' });
    const anims = [
      top.animate(back ? [at(0), at(100)] : [at(100), at(0)], TIMING),
      under.animate(back ? [at(-24), at(0)] : [at(0), at(-24)], TIMING),
    ];
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      old.remove();
      anims.forEach((a) => a.cancel());
      page.classList.remove('mkt-page--top', 'mkt-page--under');
    };
    anims[0].onfinish = finish;
    const guard = window.setTimeout(finish, TIMING.duration + 150);
    return () => { window.clearTimeout(guard); finish(); };
  }, [pathname, pageRef, stageRef]);

  useLayoutEffect(() => {
    if (!isListingPath(pathname)) return undefined;
    return attachListingSwipe(pageRef.current, pathname, (item) => {
      // replace: "orqaga" bosilganda oldingi e'lonlarga emas, ro'yxatga qaytadi
      now.current.navigate(item.path, { replace: true, state: { swiped: true } });
    });
  }, [pathname, pageRef]);

  return (e) => { scrolls.current.set(e.target, [e.target.scrollLeft, e.target.scrollTop]); };
}
