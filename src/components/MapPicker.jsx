// Xaritadan manzil belgilash: markazdagi pin, "Mening joylashuvim", manzil va tumanni avtomatik aniqlash.
// Xarita: OpenStreetMap (Leaflet). Manzil nomi: Nominatim (sekundiga 1 so'rovdan oshmaydi — faqat xarita to'xtaganda).
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useApp } from '../store';
import I from './Icon';

export const TASHKENT = { lat: 41.3111, lng: 69.2797 };

// Tumanlar markazi (taxminiy) — tuman tanlanganda xarita shu yerdan boshlanadi
export const DISTRICT_CENTERS = {
  Bektemir: [41.209, 69.334],
  Chilonzor: [41.275, 69.204],
  Mirobod: [41.287, 69.282],
  'Mirzo Ulug‘bek': [41.338, 69.335],
  Olmazor: [41.348, 69.215],
  Sergeli: [41.227, 69.223],
  Shayxontohur: [41.321, 69.234],
  Uchtepa: [41.296, 69.17],
  Yakkasaroy: [41.288, 69.252],
  Yangihayot: [41.205, 69.18],
  Yashnobod: [41.3, 69.345],
  Yunusobod: [41.365, 69.285],
};

const fold = (s) => String(s || '').toLowerCase()
  .replace(/[‘’ʻʼ'`]/g, '')
  .replace(/[ё]/g, 'е');

// Nominatim javobidan bizning tuman nomini topish (uz/ru/en variantlar)
const ALIASES = {
  Bektemir: ['bektemir', 'бектемир'],
  Chilonzor: ['chilonzor', 'chilanzar', 'чиланзар', 'чилонзор'],
  Mirobod: ['mirobod', 'mirabad', 'мирабад', 'миробод'],
  'Mirzo Ulug‘bek': ['mirzo ulug', 'mirzo-ulug', 'mirzo ulugbek', 'мирзо-улугбек', 'мирзо улугбек'],
  Olmazor: ['olmazor', 'almazar', 'алмазар', 'олмазор'],
  Sergeli: ['sergeli', 'сергели'],
  Shayxontohur: ['shayxontohur', 'shaykhantakhur', 'shayhontohur', 'шайхантахур', 'шайхонтохур'],
  Uchtepa: ['uchtepa', 'uchtepin', 'учтепа', 'учтепин'],
  Yakkasaroy: ['yakkasaroy', 'yakkasaray', 'яккасарай', 'яккасарой'],
  Yangihayot: ['yangihayot', 'янгихаёт', 'янгихает'],
  Yashnobod: ['yashnobod', 'yashnabad', 'яшнабад', 'яшнобод'],
  Yunusobod: ['yunusobod', 'yunusabad', 'юнусабад', 'юнусобод'],
};
export function guessDistrict(addr) {
  const hay = fold([addr?.city_district, addr?.suburb, addr?.county, addr?.state_district, addr?.borough].filter(Boolean).join(' | '));
  for (const [name, keys] of Object.entries(ALIASES)) {
    if (keys.some((k) => hay.includes(k))) return name;
  }
  return '';
}

function shortAddress(a) {
  if (!a) return '';
  const street = [a.road || a.pedestrian || a.residential || a.neighbourhood || a.quarter, a.house_number].filter(Boolean).join(', ');
  return street || a.neighbourhood || a.suburb || '';
}

async function reverse(lat, lng, lang) {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&addressdetails=1&lat=${lat}&lon=${lng}&accept-language=${lang === 'ru' ? 'ru' : 'uz,ru'}`;
  const r = await fetch(url);
  if (!r.ok) throw new Error('geo');
  const j = await r.json();
  return { address: shortAddress(j.address), district: guessDistrict(j.address), full: j.display_name || '' };
}

const pinIcon = L.divIcon({
  className: 'map-pin-static',
  html: '<div class="map-pin"><span></span></div>',
  iconSize: [36, 46],
  iconAnchor: [18, 44],
});

// Faqat ko'rish uchun kichik xarita (buyurtma, profil)
export function MiniMap({ location, height = 140 }) {
  const box = useRef(null);
  useEffect(() => {
    if (!location?.lat || !box.current) return undefined;
    const map = L.map(box.current, { zoomControl: false, attributionControl: false, dragging: false, scrollWheelZoom: false, doubleClickZoom: false, touchZoom: false, keyboard: false })
      .setView([location.lat, location.lng], 16);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(map);
    L.marker([location.lat, location.lng], { icon: pinIcon }).addTo(map);
    return () => map.remove();
  }, [location?.lat, location?.lng]);
  if (!location?.lat) return null;
  return <div ref={box} className="minimap" style={{ height }} />;
}

export function directionsUrl(loc) {
  return `https://yandex.uz/maps/?rtext=~${loc.lat},${loc.lng}&rtt=auto`;
}

export default function MapPicker({ value, district, onClose, onPick }) {
  const { t, lang } = useApp();
  const box = useRef(null);
  const mapRef = useRef(null);
  const timer = useRef(null);
  const [moving, setMoving] = useState(false);
  const [info, setInfo] = useState({ address: '', district: '', full: '' });
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [geoErr, setGeoErr] = useState('');

  const lookup = (c) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      setLoading(true);
      try { setInfo(await reverse(c.lat, c.lng, lang)); } catch { setInfo((p) => ({ ...p, full: '' })); }
      setLoading(false);
    }, 700);
  };

  useEffect(() => {
    const start = value?.lat ? [value.lat, value.lng] : (DISTRICT_CENTERS[district] || [TASHKENT.lat, TASHKENT.lng]);
    const map = L.map(box.current, { zoomControl: false, attributionControl: true }).setView(start, value?.lat ? 17 : 15);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap',
    }).addTo(map);
    map.on('movestart', () => setMoving(true));
    map.on('moveend', () => { setMoving(false); lookup(map.getCenter()); });
    mapRef.current = map;
    lookup(map.getCenter());
    setTimeout(() => map.invalidateSize(), 250);
    if (!value?.lat) locate(true);
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => { clearTimeout(timer.current); window.removeEventListener('keydown', onKey); map.remove(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function locate(silent) {
    if (!navigator.geolocation) { if (!silent) setGeoErr(t('geo_unsupported')); return; }
    setLocating(true); setGeoErr('');
    navigator.geolocation.getCurrentPosition(
      (p) => { setLocating(false); mapRef.current?.flyTo([p.coords.latitude, p.coords.longitude], 17, { duration: 0.8 }); },
      () => { setLocating(false); if (!silent) setGeoErr(t('geo_denied')); },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  }

  const zoom = (d) => mapRef.current?.setZoom(mapRef.current.getZoom() + d);
  const confirm = () => {
    const c = mapRef.current.getCenter();
    onPick({ location: { lat: +c.lat.toFixed(6), lng: +c.lng.toFixed(6) }, address: info.address, district: info.district });
  };

  return createPortal(
    <div className="mapsheet" role="dialog" aria-modal="true">
      <div ref={box} className="mapsheet__map" />
      <div className={`mapsheet__pin ${moving ? 'is-up' : ''}`}><div className="map-pin"><span /></div><i /></div>

      <div className="mapsheet__top">
        <button type="button" className="map-btn" onClick={onClose} aria-label="close"><I n="back" /></button>
        <div className="mapsheet__title">{t('map_pick_title')}</div>
      </div>

      <div className="mapsheet__tools">
        <button type="button" className="map-btn" onClick={() => zoom(1)} aria-label="+">+</button>
        <button type="button" className="map-btn" onClick={() => zoom(-1)} aria-label="-">−</button>
        <button type="button" className={`map-btn map-btn--accent ${locating ? 'is-busy' : ''}`} onClick={() => locate(false)} aria-label={t('my_location')}><I n="locate" /></button>
      </div>

      <div className="mapsheet__card">
        <div className="small muted">{t('map_hint')}</div>
        <div className={`mapsheet__addr ${loading || moving ? 'is-loading' : ''}`}>
          <I n="pin" />
          <div>
            <b>{info.address || (loading || moving ? t('map_finding') : t('map_no_address'))}</b>
            {info.district && <div className="small"><span className="badge badge--blue">{info.district}</span></div>}
          </div>
        </div>
        {geoErr && <div className="small red">{geoErr}</div>}
        <button type="button" className="btn btn--primary btn--block" disabled={moving} onClick={confirm}><I n="check" /> {t('map_confirm')}</button>
      </div>
    </div>,
    document.body,
  );
}

// Formalar uchun: "Xaritada belgilash" maydoni
export function LocationField({ shop, setShop }) {
  const { t } = useApp();
  const [open, setOpen] = useState(false);
  const has = !!shop.location?.lat;
  return (
    <>
      <button type="button" className={`locfield ${has ? 'is-set' : ''}`} onClick={() => setOpen(true)}>
        {has ? <MiniMap location={shop.location} height={110} /> : <div className="locfield__empty"><I n="map" /></div>}
        <div className="locfield__row">
          <I n="pin" />
          <span className="grow">{has ? t('map_change') : t('map_pick')}</span>
          {has ? <span className="badge badge--green"><I n="check" /> {t('map_set')}</span> : <I n="next" />}
        </div>
      </button>
      {open && (
        <MapPicker
          value={shop.location}
          district={shop.district}
          onClose={() => setOpen(false)}
          onPick={(r) => {
            setShop((s) => ({
              ...s,
              location: r.location,
              address: r.address || s.address,
              district: r.district || s.district,
            }));
            setOpen(false);
          }}
        />
      )}
    </>
  );
}
