// Fon (yashirin) tabda so'rov yubormaydigan setInterval. clearInterval bilan to'xtatiladi.
export function pollEvery(fn, ms) {
  return setInterval(() => {
    if (typeof document !== 'undefined' && document.hidden) return;
    fn();
  }, ms);
}
