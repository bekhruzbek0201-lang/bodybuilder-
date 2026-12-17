# Arxitektura

## Stek
TanStack Start 1.168 (React 19, fayl asosidagi routing) + Nitro (`vercel` preset), Tailwind v4, Zustand, Dexie 4 (IndexedDB), date-fns, lucide.

## Qatlamlar
```
Brauzer
 ├─ UI: src/routes/* → src/features/<modul>/*
 ├─ Mantiq: src/lib/life/* (analytics, streaks, period, calendar, memories, notify, backup, snapshots, drafts, crypto, cloud, aiContext)
 ├─ Ma'lumot: IndexedDB "hayot-kitobi" v3 (asosiy), "hayot-kitobi-snapshots" (himoya nusxalari), localStorage "15y:*" (sozlamalar, qoralamalar)
 └─ Service worker public/sw.js (oflayn)
Server (Vercel Functions, Nitro)
 ├─ /api/vault      — shifrlangan nusxa (Upstash Redis)
 ├─ /api/assistant  — Vercel AI Gateway proksi (OIDC)
 └─ server/middleware/00-app.ts — xavfsizlik sarlavhalari, manifest
```

## Asosiy tamoyillar
- **Local-first**: barcha yozuvlar avval qurilmada saqlanadi; tarmoq kerak emas.
- **Server ma'lumotni ko'rmaydi**: bulutga faqat AES-GCM shifrlangan blok boradi.
- **Additiv migratsiya**: Dexie versiyalari faqat jadval qo'shadi.
- **Qaytariladigan amallar**: tiklash, tozalash, import oldidan avtomatik himoya nusxasi.

## Ilova hayot sikli (App.tsx)
1. SW ro'yxatdan o'tkaziladi (faqat production).
2. PIN bo'lsa — qulf ekrani; 5 daqiqa yashirin yoki 10 daqiqa harakatsizlikdan keyin avtomatik qulf.
3. Ochilgach: `navigator.storage.persist()`, qoralamalarni tiklash, kunlik himoya nusxasi, bildirishnoma rejalashtiruvchi.

## Navigatsiya
`src/lib/nav.ts` — mobil pastki panel (Bugun/Kompas/Reja/Kundalik/Yana) va kompyuterda chap yon panel (8 tizim guruhi).
