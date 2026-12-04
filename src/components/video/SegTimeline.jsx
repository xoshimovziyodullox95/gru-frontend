import { useEffect, useRef } from 'react';
import { Music } from 'lucide-react';
import { useThumbs, THUMB_COUNT } from '../hooks/useThumbs';
import { segSpeed } from '../utils/videoEdit';

const PPS = 44; // piksel / soniya
const MIN_SRC = 0.4; // bo'lakning manba ichidagi minimal uzunligi (soniya)

function Block({ seg, src, duration, width, selected, onSelect, onTrim, scrollRef }) {
  const thumbs = useThumbs(src, duration);
  const dragRef = useRef(null);
  const speed = segSpeed(seg);
  const end = seg.e > 0 ? seg.e : duration;
  const cells = Math.max(1, Math.round(width / 46));

  const down = (which, e) => {
    e.stopPropagation();
    dragRef.current = { which, x: e.clientX, s: seg.s || 0, e: end };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* */ }
  };
  const move = (e) => {
    const d = dragRef.current;
    if (!d) return;
    const dt = ((e.clientX - d.x) / PPS) * speed; // manba sekundlarida
    if (d.which === 'l') {
      const s = Math.min(Math.max(0, d.s + dt), d.e - MIN_SRC);
      onTrim(Math.round(s * 10) / 10, seg.e);
    } else {
      const eN = Math.max(Math.min(duration, d.e + dt), d.s + MIN_SRC);
      onTrim(seg.s || 0, Math.round(eN * 10) / 10);
    }
    scrollRef?.current?.focus?.({ preventScroll: true });
  };
  const up = () => { dragRef.current = null; };

  return (
    <div
      className={`ve-seg ${selected ? 'is-selected' : ''}`}
      style={{ width }}
      onPointerDown={(e) => { if (!dragRef.current) onSelect(e); }}
      role="button"
      tabIndex={0}
      aria-label="clip"
    >
      <div className="ve-seg__frames" aria-hidden="true">
        {Array.from({ length: cells }, (_, i) => {
          const srcT = (seg.s || 0) + ((i + 0.5) / cells) * Math.max(0.1, end - (seg.s || 0));
          const th = thumbs.length ? thumbs[Math.min(THUMB_COUNT - 1, Math.max(0, Math.floor((srcT / (duration || 1)) * thumbs.length)))] : null;
          return th ? <img key={i} src={th} alt="" draggable={false} /> : <i key={i} />;
        })}
      </div>
      {speed !== 1 && <span className="ve-seg__badge">{speed}x</span>}
      {(seg.vol ?? 1) < 1 && <span className="ve-seg__badge ve-seg__badge--v">{Math.round((seg.vol ?? 1) * 100)}%</span>}
      {selected && (
        <>
          <button type="button" className="ve-seg__h ve-seg__h--l" onPointerDown={(e) => down('l', e)} onPointerMove={move} onPointerUp={up} onPointerCancel={up} aria-label="start" />
          <button type="button" className="ve-seg__h ve-seg__h--r" onPointerDown={(e) => down('r', e)} onPointerMove={move} onPointerUp={up} onPointerCancel={up} aria-label="end" />
        </>
      )}
    </div>
  );
}

// CapCut uslubidagi timeline: bo'laklar qatori, matn qatori, musiqa qatori va ijro chizig'i.
export default function SegTimeline({
  segs, sources, selected, onSelect, tl, total, onScrub, onTrim,
  texts, selText, onSelectText, music, musicName,
}) {
  const scrollRef = useRef(null);
  const draggingRef = useRef(false);
  const widthOf = (g) => {
    const dur = sources[g.src]?.duration || 0;
    return Math.max(34, (((g.e > 0 ? g.e : dur) - (g.s || 0)) / segSpeed(g)) * PPS);
  };
  const widths = segs.map(widthOf);
  const trackW = Math.max(widths.reduce((a, b) => a + b, 0), 40);

  // ijro chizig'i ko'rinib turishi uchun skroll
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || draggingRef.current) return;
    const x = tl * PPS + 16;
    if (x < el.scrollLeft + 24 || x > el.scrollLeft + el.clientWidth - 24) el.scrollLeft = Math.max(0, x - el.clientWidth / 2);
  }, [tl]);

  const timeAt = (clientX) => {
    const el = scrollRef.current;
    const box = el.getBoundingClientRect();
    const x = clientX - box.left + el.scrollLeft - 16;
    return Math.min(total, Math.max(0, x / PPS));
  };
  const rulerDown = (e) => {
    draggingRef.current = true;
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* */ }
    onScrub(timeAt(e.clientX));
  };
  const rulerMove = (e) => { if (draggingRef.current) onScrub(timeAt(e.clientX)); };
  const rulerUp = () => { draggingRef.current = false; };

  const ticks = [];
  for (let t = 0; t <= Math.ceil(total); t += 1) ticks.push(t);

  return (
    <div className="ve-tl2" ref={scrollRef}>
      <div className="ve-tl2__inner" style={{ width: trackW + 32 }}>
        <div className="ve-ruler" onPointerDown={rulerDown} onPointerMove={rulerMove} onPointerUp={rulerUp} onPointerCancel={rulerUp}>
          {ticks.map((t) => (
            <span key={t} className={t % 5 === 0 ? 'is-major' : ''} style={{ left: 16 + t * PPS }}>{t % 5 === 0 ? `${t}s` : ''}</span>
          ))}
        </div>
        <div className="ve-segs" style={{ paddingLeft: 16 }}>
          {segs.map((g, i) => (
            <Block
              key={`${i}-${g.src}`}
              seg={g}
              src={sources[g.src]?.url}
              duration={sources[g.src]?.duration || 0}
              width={widths[i]}
              selected={selected === i}
              onSelect={() => onSelect(i)}
              onTrim={(s, e) => onTrim(i, s, e)}
              scrollRef={scrollRef}
            />
          ))}
        </div>
        {texts.length > 0 && (
          <div className="ve-tracks" style={{ height: texts.length * 26 + 4 }}>
            {texts.map((t, i) => {
              const from = t.from || 0;
              const to = t.to > 0 ? t.to : total;
              return (
                <button
                  key={i}
                  type="button"
                  className={`ve-tbar ${selText === i ? 'is-selected' : ''}`}
                  style={{ left: 16 + from * PPS, top: i * 26, width: Math.max(24, (to - from) * PPS) }}
                  onClick={() => onSelectText(i)}
                >
                  {t.text}
                </button>
              );
            })}
          </div>
        )}
        {music && (
          <div className="ve-tracks ve-tracks--music">
            <div className="ve-mbar" style={{ left: 16, width: Math.max(60, total * PPS) }}><Music size={13} /> {musicName || 'music'}</div>
          </div>
        )}
        <div className="ve-playhead" style={{ left: 16 + tl * PPS }} />
      </div>
    </div>
  );
}
