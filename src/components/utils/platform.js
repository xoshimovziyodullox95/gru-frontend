import { Capacitor } from '@capacitor/core';

// iPhone ilovasi: Apple raqamli xizmatni (Premium) faqat o'z to'lovi orqali sotishga ruxsat beradi,
// shuning uchun Uzum orqali sotib olish tugmalari bu yerda ko'rsatilmaydi.
export const IS_IOS_APP = Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'ios';

// Pullik obuna hozircha yopiq — tayyor bo'lganda true qilinadi (CSS: index.css'dagi premium bloki ham olib tashlanadi)
export const PREMIUM_ENABLED = false;
