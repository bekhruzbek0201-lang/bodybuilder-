# 15 Yil — Hayot Kitobi

15 yillik shaxsiy hayot platformasi: har kun, hafta, oy va yilni reja asosida bosib o'tish, har bir kunni yozib qoldirish va yillar o'tib uni qayta eslash.

## Asosiy bo'limlar

- **Bugun** — 15 yillik hisoblagich, bugungi reja va diqqat, uchta asosiy ish, odatlar, "shu kuni" xotirasi, kunni yopish.
- **Reja** — Kun / Hafta / Oy / Yil: diqqat markazi, ustuvor ishlar, avtomatik natijalar (vazifa, odat %, yozilgan kunlar, o'rtacha baho, o'qish, xarajat), taqvim, maqsadlar va davr sharhi (yaxshi / qiyin / saboq / baho).
- **Kundalik** — har bir kun beti: baho, kayfiyat, minnatdorlik, o'rgangan narsa, erkin yozuv, rasmlar + **avtomatik kun xulosasi**.
- **Xotiralar** — "N yil oldin shu kuni", bir hafta/oy/100 kun/yarim yil oldin, tasodifiy kun, eng yaxshi va rasmli kunlar tasmasi.
- Maqsadlar daraxti (15 yil → yil → chorak → oy → hafta → kun), odatlar, vazifalar, moliya, ta'lim, salomatlik, statistika, hayot kitobi va vaqt kapsulalari, hayot xaritasi.
- Orzular, Kitoblar, G'oyalar, Yutuqlar, Odamlar, Qoidalar, Portfel, Seyf.

## Ma'lumot xavfsizligi

- Asosiy ma'lumot brauzerning IndexedDB xotirasida (internetsiz ham ishlaydi, PWA).
- Shifrlangan bulut nusxa (v2): kalit so'zdan PBKDF2-SHA256 (310k) bilan id, yozish tokeni va AES-GCM 256 kalit qurilmada hosil qilinadi; server faqat shifrlangan blokni saqlaydi, oxirgi 3 versiya.
- Avtomatik himoya nusxalari (kunlik, tiklash va tozalashdan oldin), JSON eksport, PIN qulf (PBKDF2) va avtomatik qulflanish.
- Batafsil: [docs/SECURITY.md](docs/SECURITY.md).

## Hujjatlar

[PRD](docs/PRD.md) · [Arxitektura](docs/ARCHITECTURE.md) · [Ma'lumotlar bazasi](docs/DATABASE_SCHEMA.md) · [Migratsiya](docs/MIGRATION.md) · [API](docs/API.md) · [Xavfsizlik](docs/SECURITY.md) · [Qo'llanma](docs/USER_GUIDE.md) · [Joylashtirish](docs/DEPLOYMENT.md) · [QA hisobot](docs/QA_REPORT.md)

## Sinovlar

```bash
npx tsc --noEmit && npx vitest run && npx eslint src tests
node qa/gate.mjs   # BASE=<url>, Playwright release gate
```

## Ishga tushirish

```bash
npm install
npm run dev
```

Muhit o'zgaruvchilari (Vercel'da Upstash integratsiyasi qo'yadi): `KV_REST_API_URL`, `KV_REST_API_TOKEN`.

## Joylashtirish

Vercel (TanStack Start + Nitro `vercel` preset). `main` branch'ga push — production.
