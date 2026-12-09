// Avatar: rasm bo'lmasa yoki yuklanmasa — standart foydalanuvchi rasmi
import { useState } from 'react';
import { getImageUrl } from '../utils/imageUrl';
import { DEFAULT_AVATAR } from '../utils/avatar';

export default function Avatar({ src, name, className }) {
  const [failed, setFailed] = useState(false);
  const url = src && !failed ? getImageUrl(src) : DEFAULT_AVATAR;
  return <img className={className} src={url} alt={name || ''} referrerPolicy="no-referrer" onError={() => setFailed(true)} />;
}
