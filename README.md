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
- **Shifrlangan bulutli nusxa**: kalit so'zdan PBKDF2 (210k) bilan AES-GCM 256 kalit qurilmada hosil qilinadi. Serverga faqat shifrlangan ma'lumot va kalit so'z xeshidan olingan id boradi (`/api/vault`, Upstash Redis). Avto-saqlash har 6 soatda va ilovadan chiqqanda.
- JSON fayl nusxa va PIN qulf.

## Ishga tushirish

```bash
npm install
npm run dev
```

Muhit o'zgaruvchilari (Vercel'da Upstash integratsiyasi qo'yadi): `KV_REST_API_URL`, `KV_REST_API_TOKEN`.

## Joylashtirish

Vercel (TanStack Start + Nitro `vercel` preset). `main` branch'ga push — production.
