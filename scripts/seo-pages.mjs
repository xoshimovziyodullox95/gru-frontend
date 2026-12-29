// Saytga (faqat web) qidiruv uchun tayyor HTML sahifalar va sitemap.xml yozadi:
//   /xizmatlar/<slug>/ (o'zbekcha), /ru/uslugi/<slug>/ (ruscha). Matnlar: scripts/seo-data.mjs
import fs from 'node:fs';
import path from 'node:path';
import { SERVICES } from './seo-data.mjs';

const SITE = 'https://zumo.net.uz';
const PLAY = 'https://play.google.com/store/apps/details?id=uz.zumo.marketplace';
const IOS = 'https://apps.apple.com/app/id6839094395';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const BASE = { uz: '/xizmatlar/', ru: '/ru/uslugi/' };

const UI = {
  uz: {
    place: 'Toshkent va O‘zbekiston', home: 'Bosh sahifa', all: 'Barcha xizmatlar', works: 'Qanday ishlar qilinadi',
    tips: 'Buyurtma berishdan oldin', how: 'ZUMO’da qanday topiladi', faq: 'Savol-javob', others: 'Boshqa xizmatlar',
    cta: 'Ustalarni ko‘rish', app: 'Ilovani yuklab oling', other: 'Русский',
    steps: ['Xizmatni tanlang va ustalar e’lonlarini ko‘ring.', 'Narx va tavsiflarni solishtiring. Narx ko‘rsatilmagan bo‘lsa, usta bilan kelishasiz.', 'Ustaga yozing, qo‘ng‘iroq qiling yoki so‘rov qoldiring.'],
    priceQ: 'Xizmat narxi qancha?', priceA: 'Narxni har bir usta o‘zi belgilaydi. U ish hajmi, material va manzilga bog‘liq, shuning uchun boshlashdan oldin yakuniy narxni kelishib oling.',
    indexTitle: 'Ustalar va xizmatlar — Toshkent va O‘zbekiston | ZUMO', indexH1: 'Ustalar va xizmatlar',
    indexDesc: 'ZUMO’da santexnik, elektrik, konditsioner ustasi, kafelchi, bo‘yoqchi va boshqa ustalarni toping. Narxni solishtiring, usta bilan to‘g‘ridan-to‘g‘ri kelishing.',
  },
  ru: {
    place: 'Ташкент и Узбекистан', home: 'Главная', all: 'Все услуги', works: 'Какие работы выполняют',
    tips: 'Перед заказом', how: 'Как найти мастера в ZUMO', faq: 'Вопросы и ответы', others: 'Другие услуги',
    cta: 'Смотреть мастеров', app: 'Скачайте приложение', other: 'O‘zbekcha',
    steps: ['Выберите услугу и посмотрите объявления мастеров.', 'Сравните цены и описания. Если цена не указана, вы договариваетесь с мастером.', 'Напишите мастеру, позвоните или оставьте заявку.'],
    priceQ: 'Сколько стоит услуга?', priceA: 'Цену назначает сам мастер. Она зависит от объёма, материалов и адреса, поэтому согласуйте итоговую сумму до начала работы.',
    indexTitle: 'Мастера и услуги — Ташкент и Узбекистан | ZUMO', indexH1: 'Мастера и услуги',
    indexDesc: 'Найдите в ZUMO сантехника, электрика, мастера по кондиционерам, плиточника, маляра и других специалистов. Сравните цены и договоритесь напрямую.',
  },
};

const CSS = `*{box-sizing:border-box}body{margin:0;font:16px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#16213a;background:#f5f7fc}a{color:#0050cc}header,main,footer{max-width:760px;margin:0 auto;padding:16px}header{display:flex;align-items:center;gap:10px}header img{width:40px;height:40px;border-radius:10px}header a{text-decoration:none;font-weight:700}header .lang{margin-left:auto;font-weight:500}h1{font-size:30px;line-height:1.2;margin:8px 0}h2{font-size:20px;margin:28px 0 8px}.place{color:#5b6885;margin:0}.btn{display:inline-block;background:#0050cc;color:#fff;text-decoration:none;font-weight:700;padding:13px 22px;border-radius:12px;margin:10px 0}ul,ol{padding-left:22px;margin:0}li{margin:5px 0}.links{display:flex;flex-wrap:wrap;gap:8px;padding:0;list-style:none}.links a{display:block;background:#fff;border:1px solid #dbe2f0;border-radius:10px;padding:8px 14px;text-decoration:none}h3{font-size:16px;margin:14px 0 2px}p{margin:6px 0}footer{color:#5b6885;font-size:14px;padding-bottom:40px}`;

function page({ lang, url, altUrl, title, desc, body, ld }) {
  const [uz, ru] = lang === 'uz' ? [url, altUrl] : [altUrl, url];
  const t = UI[lang];
  return `<!doctype html>
<html lang="${lang}"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}${url}">
<link rel="alternate" hreflang="uz" href="${SITE}${uz}"><link rel="alternate" hreflang="ru" href="${SITE}${ru}"><link rel="alternate" hreflang="x-default" href="${SITE}${uz}">
<link rel="icon" href="/favicon.ico" sizes="any"><link rel="icon" type="image/png" sizes="48x48" href="/favicon-48.png"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta property="og:type" content="website"><meta property="og:site_name" content="ZUMO"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${SITE}${url}"><meta property="og:image" content="${SITE}/image.png">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
<style>${CSS}</style></head><body>
<header><a href="/"><img src="/icon-192.png" alt="ZUMO" width="40" height="40"></a><a href="/">ZUMO</a><a class="lang" href="${altUrl}" hreflang="${lang === 'uz' ? 'ru' : 'uz'}">${t.other}</a></header>
<main>${body}
<h2>${t.app}</h2><ul class="links"><li><a href="${PLAY}">Google Play</a></li><li><a href="${IOS}">App Store</a></li></ul></main>
<footer><a href="/">${t.home}</a> · <a href="${BASE[lang]}">${t.all}</a> · zumo.net.uz</footer>
</body></html>
`;
}

const list = (items, tag = 'ul') => `<${tag}>${items.map((i) => `<li>${esc(i)}</li>`).join('')}</${tag}>`;
const links = (lang, skip) => `<ul class="links">${SERVICES.filter((s) => s.slug !== skip)
  .map((s) => `<li><a href="${BASE[lang]}${s.slug}/">${esc(s[lang][0])}</a></li>`).join('')}</ul>`;
const crumbs = (lang, items) => ({ '@type': 'BreadcrumbList', itemListElement: items.map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + url })) });

export function writeSeoPages(outDir) {
  const urls = [];
  const write = (url, html) => {
    const dir = path.join(outDir, url);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), html);
    urls.push(url);
  };

  for (const lang of ['uz', 'ru']) {
    const t = UI[lang];
    const alt = lang === 'uz' ? 'ru' : 'uz';
    write(BASE[lang], page({
      lang, url: BASE[lang], altUrl: BASE[alt], title: t.indexTitle, desc: t.indexDesc,
      ld: { '@context': 'https://schema.org', '@graph': [crumbs(lang, [['ZUMO', '/'], [t.indexH1, BASE[lang]]])] },
      body: `<h1>${esc(t.indexH1)}</h1><p class="place">${esc(t.place)}</p><p>${esc(t.indexDesc)}</p>${links(lang)}<a class="btn" href="/marketplace/services">${esc(t.cta)}</a><h2>${esc(t.how)}</h2>${list(t.steps, 'ol')}`,
    }));

    for (const s of SERVICES) {
      const [name, h1, intro, works, tips, q, a] = s[lang];
      const url = `${BASE[lang]}${s.slug}/`;
      write(url, page({
        lang, url, altUrl: `${BASE[alt]}${s.slug}/`, title: `${h1} — ${t.place} | ZUMO`, desc: intro,
        ld: { '@context': 'https://schema.org', '@graph': [
          crumbs(lang, [['ZUMO', '/'], [t.indexH1, BASE[lang]], [name, url]]),
          { '@type': 'Service', name: h1, serviceType: name, description: intro, areaServed: { '@type': 'Country', name: 'Uzbekistan' }, provider: { '@type': 'Organization', name: 'ZUMO', url: `${SITE}/` } },
        ] },
        body: `<h1>${esc(h1)}</h1><p class="place">${esc(t.place)}</p><p>${esc(intro)}</p><a class="btn" href="/marketplace/services/${s.slug}">${esc(t.cta)}</a>
<h2>${esc(t.works)}</h2>${list(works)}<h2>${esc(t.how)}</h2>${list(t.steps, 'ol')}<h2>${esc(t.tips)}</h2>${list(tips)}
<h2>${esc(t.faq)}</h2><h3>${esc(q)}</h3><p>${esc(a)}</p><h3>${esc(t.priceQ)}</h3><p>${esc(t.priceA)}</p>
<h2>${esc(t.others)}</h2>${links(lang, s.slug)}`,
      }));
    }
  }

  const all = ['/', '/marketplace', '/marketplace/services', ...urls];
  fs.writeFileSync(path.join(outDir, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${all.map((u) => `<url><loc>${SITE}${u}</loc></url>`).join('\n')}\n</urlset>\n`);
  return all.length;
}
