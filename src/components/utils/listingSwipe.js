// E'londan e'longa surib o'tish: o'ngdan chapga — keyingisi, chapdan o'ngga — oldingisi.
// Tartib foydalanuvchi e'lonni bosgan ro'yxatdan (qator/karusel/natijalar) olinadi.

const LISTING = /^\/(service-provider|equipment|location)\/[^/]+$/;
const EDGE_PX = 28;          // chetlar tizimning "orqaga" imo-ishorasi uchun
const NO_SWIPE = 'input, textarea, select, video, iframe, [role="dialog"], .leaflet-container, .maplibregl-map, .ymaps';
const lists = new Map();     // e'lon manzili → u ochilgan ro'yxat

export const isListingPath = (path) => LISTING.test(path);

const listingLink = (el) => {
  const a = el?.closest?.('a[href]');
  return a && a.origin === window.location.origin && isListingPath(a.pathname) ? a : null;
};

// Bosilgan karta atrofidagi eng yaqin ro'yxat (kamida 2 ta har xil e'lon bor bo'lgan blok)
function collect(link) {
  for (let box = link.parentElement; box && box !== document.body; box = box.parentElement) {
    const seen = new Map();
    box.querySelectorAll('a[href]').forEach((a) => {
      if (!listingLink(a) || seen.has(a.pathname)) return;
      const img = a.querySelector('img');
      seen.set(a.pathname, {
        path: a.pathname,
        title: (a.querySelector('h2, h3, h4, .uc-title')?.textContent || img?.alt || '').trim(),
        image: img?.currentSrc || img?.src || '',
      });
    });
    if (seen.size > 1) return [...seen.values()];
  }
  return null;
}

if (typeof document !== 'undefined') {
  document.addEventListener('click', (e) => {
    const link = listingLink(e.target);
    const list = link && collect(link);
    if (list) lists.set(link.pathname, list);
  }, true);
}

export function getNeighbor(path, step) {
  const list = lists.get(path);
  const i = list ? list.findIndex((x) => x.path === path) : -1;
  return (i >= 0 && list[i + step]) || null;
}

// Barmoq ostida gorizontal suriladigan narsa (rasm galereyasi, karusel) bo'lsa — avval o'sha suriladi
function innerScrolls(target, root, dx) {
  for (let el = target; el && el !== root; el = el.parentElement) {
    const cs = getComputedStyle(el);
    if (cs.position === 'fixed') return true;
    if (el.scrollWidth > el.clientWidth + 4 && /auto|scroll/.test(cs.overflowX)) {
      if (dx < 0 ? el.scrollLeft + el.clientWidth < el.scrollWidth - 2 : el.scrollLeft > 2) return true;
    }
  }
  return false;
}

function buildPeek(item) {
  const box = document.createElement('div');
  box.className = 'mkt-peek';
  box.setAttribute('aria-hidden', 'true');
  if (item.image) {
    const img = document.createElement('img');
    img.src = item.image;
    img.alt = '';
    box.appendChild(img);
  }
  const title = document.createElement('strong');
  title.textContent = item.title;
  box.appendChild(title);
  return box;
}

/** root — e'lon sahifasining aylanadigan bloki. go(item) — yangi e'lonni ochadi. Tozalash funksiyasini qaytaradi. */
export function attachListingSwipe(root, path, go) {
  let start = null;
  let dx = 0;
  let item = null;
  let step = 0;
  let peek = null;
  let locked = false;

  const place = (x, animate) => {
    const t = animate ? 'transform 0.22s cubic-bezier(0.22, 0.8, 0.3, 1)' : 'none';
    root.style.transition = t;
    root.style.transform = x ? `translate3d(${x}px, 0, 0)` : '';
    if (peek) {
      peek.style.transition = t;
      peek.style.transform = `translate3d(${x + step * root.clientWidth}px, 0, 0)`;
    }
  };
  const setSide = (next) => {
    if (next === step) return;
    peek?.remove();
    peek = null;
    step = next;
    item = getNeighbor(path, step);
    if (item) {
      peek = buildPeek(item);
      root.parentElement.appendChild(peek);
    }
  };
  const cleanup = () => {
    peek?.remove();
    peek = null;
    item = null;
    step = 0;
    root.style.transition = '';
    root.style.transform = '';
  };

  const onStart = (e) => {
    if (locked) return;
    if (e.touches.length !== 1) { if (start?.on) { cleanup(); } start = null; return; }
    const { clientX: x, clientY: y } = e.touches[0];
    if (x < EDGE_PX || x > window.innerWidth - EDGE_PX || (window.visualViewport?.scale || 1) > 1.01 || e.target.closest?.(NO_SWIPE)) return;
    start = { x, y, at: e.timeStamp, target: e.target, on: false };
    dx = 0;
  };
  const onMove = (e) => {
    if (!start || locked) return;
    const mx = e.touches[0].clientX - start.x;
    const my = e.touches[0].clientY - start.y;
    if (!start.on) {
      if (Math.abs(mx) < 10 && Math.abs(my) < 10) return;
      if (Math.abs(mx) < Math.abs(my) * 1.3 || innerScrolls(start.target, root, mx) || !e.cancelable) { start = null; return; }
      start.on = true;
    }
    if (e.cancelable) e.preventDefault();
    setSide(mx < 0 ? 1 : -1);
    dx = item ? mx : mx * 0.2; // qo'shni e'lon yo'q — rezinadek ozgina suriladi
    place(dx, false);
  };
  const onEnd = (e) => {
    const s = start;
    start = null;
    if (!s?.on || locked) return;
    const speed = Math.abs(dx) / Math.max(1, e.timeStamp - s.at);
    const open = e.type === 'touchend' && item && (Math.abs(dx) > root.clientWidth * 0.28 || (Math.abs(dx) > 45 && speed > 0.45));
    locked = true;
    place(open ? -step * root.clientWidth : 0, true);
    window.setTimeout(() => {
      locked = false;
      if (!open || !root.isConnected) { cleanup(); return; }
      const next = item;
      const cover = peek;
      peek = null; // yangi sahifa yuklanguncha ustida turadi
      lists.set(next.path, lists.get(path));
      go(next);
      hideWhenReady(cover);
    }, 230);
  };

  root.addEventListener('touchstart', onStart, { passive: true });
  root.addEventListener('touchmove', onMove, { passive: false });
  root.addEventListener('touchend', onEnd, { passive: true });
  root.addEventListener('touchcancel', onEnd, { passive: true });
  return () => {
    root.removeEventListener('touchstart', onStart);
    root.removeEventListener('touchmove', onMove);
    root.removeEventListener('touchend', onEnd);
    root.removeEventListener('touchcancel', onEnd);
    peek?.remove();
  };
}

// Yangi e'lon ma'lumoti chizilgach (yoki 1,5 soniyadan keyin) ko'rinish pardasi silliq yo'qoladi
function hideWhenReady(cover) {
  const until = Date.now() + 1500;
  const check = () => {
    const page = document.querySelector('.mkt-content');
    const loading = !page?.childElementCount || page.querySelector('.StatusScreen:not(.Error), .page-loader');
    if (loading && Date.now() < until) { window.setTimeout(check, 50); return; }
    cover.style.transition = 'opacity 0.16s ease';
    cover.style.opacity = '0';
    window.setTimeout(() => cover.remove(), 180);
  };
  window.setTimeout(check, 50);
}
