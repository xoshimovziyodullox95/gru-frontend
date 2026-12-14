import { useMemo } from 'react';
import '../../styles/newYear.css';

/*
 * Yangi yil bezagi: qor yog'ishi + logoga qalpoqcha.
 * Faqat 1–31 dekabr kunlari ko'rinadi, 1-yanvardan o'zi o'chadi.
 */
export function isNewYearSeason(date = new Date()) {
  return date.getMonth() === 11;
}

const FLAKES = 28;

export default function NewYearDecor() {
  const active = isNewYearSeason();

  const flakes = useMemo(
    () =>
      Array.from({ length: FLAKES }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        size: 4 + Math.random() * 6,
        duration: 9 + Math.random() * 10,
        delay: -Math.random() * 18,
        drift: (Math.random() - 0.5) * 60,
        opacity: 0.45 + Math.random() * 0.45,
      })),
    []
  );

  if (!active) return null;

  return (
    <div className="ny-snow" aria-hidden="true">
      {flakes.map((f) => (
        <span
          key={f.id}
          className="ny-snow__flake"
          style={{
            left: `${f.left}%`,
            width: f.size,
            height: f.size,
            opacity: f.opacity,
            animationDuration: `${f.duration}s`,
            animationDelay: `${f.delay}s`,
            '--ny-drift': `${f.drift}px`,
          }}
        />
      ))}
    </div>
  );
}
