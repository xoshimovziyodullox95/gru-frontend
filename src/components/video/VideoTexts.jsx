import { Copy, RotateCw, X } from 'lucide-react';
import { normalizeEdit } from '../utils/videoEdit';
import '../../styles/videoEditor.css';

// Video ustidagi matnlar. Ota element position:relative bo'lishi kerak.
// onPointerDown berilsa (tahrirlash oynasi) matnlar surilib, tanlanadi; tanlanganida burchak tutqichlari chiqadi.
// time (soniya) berilsa — faqat [from, to] oralig'idagi matnlar ko'rinadi.
export default function VideoTexts({
  edit: rawEdit, selected = -1, onSelect, onPointerDown, time, onHandleDown, onDelete, onDuplicate,
}) {
  const edit = rawEdit?.texts ? rawEdit : normalizeEdit(rawEdit);
  const fx = edit?.fx && edit.fx !== 'none' ? edit.fx : '';
  if (!edit?.texts?.length && !fx) return null;
  const editing = Boolean(onSelect);
  return (
    <>
      {fx && <div className={`ve-fx ve-fx--${fx}`} aria-hidden="true" />}
      <div className="ve-texts" aria-hidden={!editing}>
        {(edit.texts || []).map((t, i) => {
          const hasRange = Number(t.to) > 0 || Number(t.from) > 0;
          const hidden = !editing && hasRange && typeof time === 'number'
            && (time < (t.from || 0) || (t.to > 0 && time > t.to));
          if (hidden) return null;
          const dimmed = editing && hasRange && typeof time === 'number'
            && (time < (t.from || 0) || (t.to > 0 && time > t.to));
          const isSel = selected === i && editing;
          // Kirish/chiqish animatsiyalari: ko'rinish oralig'ining boshida va oxirida 0.7 s
          const D = 0.7;
          const timed = typeof time === 'number' && hasRange;
          const inOn = t.animIn && (!timed || (time - (t.from || 0) < D && time >= (t.from || 0)));
          const outOn = t.animOut && timed && t.to > 0 && t.to - time < D && time <= t.to;
          return (
            <span
              key={`${i}-${t.text}-${t.anim || ''}`}
              className={`ve-text ${t.bg ? 've-text--bg' : ''} ${editing ? 've-text--edit' : ''} ${isSel ? 'is-selected' : ''} ${dimmed ? 'is-dim' : ''} ${t.anim && t.anim !== 'none' ? `ve-a--${t.anim}` : ''}`}
              style={{ left: `${t.x}%`, top: `${t.y}%`, color: t.color, '--s': t.size }}
              onPointerDown={onPointerDown ? (e) => onPointerDown(e, i) : undefined}
              onClick={editing ? (e) => { e.stopPropagation(); onSelect(i); } : undefined}
            >
              <span className={`ve-text__io ${inOn ? `ve-in--${t.animIn}` : ''} ${outOn ? `ve-out--${t.animOut}` : ''}`}>
              <span className="ve-text__in" style={t.rot ? { transform: `rotate(${t.rot}deg)` } : undefined}>
                {t.text}
                {isSel && (
                  <>
                    <b className="ve-h ve-h--del" role="button" aria-label="delete" onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); onDelete?.(i); }}><X size={12} /></b>
                    <b className="ve-h ve-h--dup" role="button" aria-label="duplicate" onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); onDuplicate?.(i); }}><Copy size={11} /></b>
                    <b className="ve-h ve-h--rot" role="button" aria-label="resize and rotate" onPointerDown={(e) => onHandleDown?.(e, i)}><RotateCw size={12} /></b>
                  </>
                )}
              </span>
              </span>
            </span>
          );
        })}
      </div>
    </>
  );
}
