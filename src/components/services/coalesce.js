// Bir vaqtda bir necha joydan chaqirilgan bir xil so'rovni bitta tarmoq so'rovigacha birlashtiradi.
// Natija saqlanmaydi (faqat yo'ldagi so'rov bo'lishiladi), shuning uchun eskirgan ma'lumot ko'rinmaydi.
export function coalesce(fn) {
  let pending = null;
  return (...args) => {
    if (!pending) {
      pending = Promise.resolve(fn(...args)).finally(() => { pending = null; });
    }
    return pending;
  };
}
