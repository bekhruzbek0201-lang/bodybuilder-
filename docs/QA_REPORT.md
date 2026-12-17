# QA hisobot — 2026-12-18

## Natija
| Tekshiruv | Natija |
|---|---|
| TypeScript (`tsc --noEmit`) | 0 xato |
| Unit testlar (Vitest) | 20/20 (mantiq, kriptografiya, v1→v3 migratsiya, nusxa aylanishi, himoya nusxasi, qoralama tiklash, analitika) |
| ESLint | 0 xato, 9 ogohlantirish (react-refresh only-export-components) |
| Build (`vite build`, Vercel) | muvaffaqiyatli |
| Release gate — lokal preview | 11/11 |
| Release gate — https://15yillik.vercel.app | 11/11 |

## Release gate (Playwright, Chromium, `qa/gate.mjs`)
| # | Stsenariy | Natija |
|---|---|---|
| 1 | Yangi foydalanuvchi sozlamasi | PASS — 8 soha yaratildi |
| 2 | Maqsad → vazifalarga bo'lish | PASS — maqsad + 2 bog'langan vazifa |
| 3 | Kunlik reja | PASS — Bugun sahifasida ko'rindi |
| 4 | Kundalik yozish va qayta ochish | PASS — darhol chiqib ketilganda ham saqlandi |
| 5 | Odat tarixi | PASS — belgi saqlandi, oylik tarix |
| 6 | Qidiruv | PASS — kundalik va maqsad topildi |
| 7 | Nusxa olish va tiklash | PASS — boshqa brauzer profilida fayldan tiklandi, "tiklashdan oldin" himoya nusxasi yaratildi |
| 8 | Oflayn | PASS — internetsiz ochildi va yozuv saqlandi |
| 9 | Mobil (360px) va kompyuter (1280px) | PASS — 20 sahifa × 2 o'lcham, gorizontal siljish yo'q |
| 10 | Eksport va to'liq o'chirish | PASS — barcha jadval va sozlamalar o'chdi |
| + | Konsol xatolari | PASS |

## Server API (jonli, curl)
| Sinov | Kutilgan | Natija |
|---|---|---|
| PUT /api/vault (yangi) | 200 | 200 |
| PUT ikkinchi marta | 200, history=1 | 200, history=1 |
| PUT begona kalit bilan | 403 | 403 |
| GET eski versiya | eski ma'lumot | to'g'ri |
| DELETE begona kalit | 403 | 403 |
| DELETE egasi | 200, keyin exists=false | to'g'ri |
| Noto'g'ri format id | 400 | 400 |
| GET /api/assistant | `{available}` | `{"available":true}` |
| POST /api/assistant | javob | **502 — AI Gateway 403 qaytardi** (pastga qarang) |
| Xavfsizlik sarlavhalari | HTML va API da | bor |

Sinov paytida topilgan va tuzatilgan xatolar:
- GET /api/vault javobida `authHash` (yozish tokenining sha-256 xeshi) qaytardi. Xesh qaytarib bo'lmaydi va token 256 bit, lekin baribir olib tashlandi.
- Tiklashdan keyin himoya nusxalari ro'yxati yangilanmasdi — endi har saqlashda yangilanadi.
- Kundalikdan 400 ms ichida chiqilsa matn yo'qolardi — sinxron qoralama + tiklash qo'shildi.
- 360px kenglikda kundalik gorizontal siljirdi — tuzatildi.

## Ma'lum cheklovlar
1. AI yordamchi: Vercel AI Gateway bu jamoa uchun 403 qaytarmoqda (odatda AI Gateway kreditlari yoki to'lov kartasi yoqilmaganida). Ilova xatoni ochiq ko'rsatadi, soxta javob bermaydi. Vercel dashboard → AI Gateway'ni yoqish kerak.
2. Bildirishnomalar faqat ilova ochiq yoki fonda bo'lganda ishlaydi (push-server yo'q).
3. Inglizcha tarjima qisman (asosiy navigatsiya va sozlamalar).
4. Statik fayllar (JS/CSS) Vercel CDN sarlavhalarini oladi, funksiya xavfsizlik sarlavhalarini emas.
5. IndexedDB qurilmada shifrlanmagan; PIN — ekran qulfi.
6. Sinovlar Chromium'da o'tkazildi; Safari/iOS qo'lda tekshirilmagan.
