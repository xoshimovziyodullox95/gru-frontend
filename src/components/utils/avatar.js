// Foydalanuvchi rasmi bo'lmasa yoki yuklanmasa — umumiy standart rasm.
export const DEFAULT_AVATAR = '/images/user-default.svg';

export function onAvatarError(event) {
  const img = event.currentTarget;
  if (img.getAttribute('src') !== DEFAULT_AVATAR) img.src = DEFAULT_AVATAR;
}
