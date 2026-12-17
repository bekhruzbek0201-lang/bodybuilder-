# API

Barcha javoblar JSON, `Cache-Control: no-store`.

## /api/vault — shifrlangan bulut nusxa (v2)
Mijoz kalit so'zdan PBKDF2-SHA256 (310 000 iteratsiya) bilan 768 bit hosil qiladi: `id` (ochiq), `writeToken` (server faqat sha-256 xeshini saqlaydi), AES-GCM-256 kalit.

| Metod | Parametr | Tavsif |
|---|---|---|
| GET | `?id=<id>[&version=<updatedAt>]` | shifrlangan blok va meta; oxirgi 3 versiya |
| PUT | body `{ id, auth, iv, data, cipherHash }` | saqlash; `auth` mos kelmasa **403**, xesh mos kelmasa 422; ~900 KB bo'laklarda |
| DELETE | body `{ id, auth }` | vaultni (barcha versiyalar bilan) butunlay o'chirish |

Cheklovlar: o'qish 120/10 daq, yozish 30/10 daq (IP bo'yicha) → 429. Redis kalitlari: `15y:vault:<id>:meta`, `15y:vault:<id>:<updatedAt>:<n>`.

## /api/assistant — AI yordamchi
| Metod | Tavsif |
|---|---|
| GET | `{ available: boolean }` — AI Gateway ulanganmi |
| POST | `{ mode, message, context }` → `{ text }`; rejimlar: chat, goal, breakdown, day, week, summary, journal, reflect, priorities |

Cheklov: 40 so'rov/soat. Kontekst ≤ 24 000, xabar ≤ 4 000 belgi. Server hech narsa saqlamaydi. Gateway mavjud bo'lmasa xato ochiq ko'rsatiladi.
