# ZUMO Biznes

Do'kon ↔ diler (agent) ulgurji buyurtma ilovasi. 3 til: uz / ru / en.

## Local ishga tushirish
`start-local.cmd` ni ikki marta bosing — yoki qo'lda:

```
cd ../midnight-premium-backend && node biz/devServer.js   # API: http://localhost:5055/api/biz
cd ../zumo-biznes && npx vite --port 5180                 # Ilova: http://localhost:5180
```

Local rejimda o'z MongoDB'si ishlaydi (`midnight-premium-backend/biz/.devdata`), prod bazaga tegmaydi.
Kirish ekranida demo akkauntlar: admin, diler egasi, menejer, agentlar, do'konlar.
"Demo ma'lumotlarni qayta tiklash" — hammasini boshlang'ich holatga qaytaradi.

## Tuzilishi
- Server: `midnight-premium-backend/biz/` — `models.js`, `pricing.js`, `router.js` (`/api/biz`), `meta.js`, `seed.js`, `devServer.js`
- Ilova: `src/pages/shop/*` (do'kon), `src/pages/work/*` (diler/agent), `src/pages/Admin.jsx`

## Prod'ga chiqarishdan oldin
- `server.js` ga `app.use('/api/biz', auth, require('./biz/router'))` (Supabase SMS kirish)
- Ilovada demo kirish o'rniga SMS kirish
- Capacitor (Android/iOS) va do'kon sahifalari
