# Migratsiya rejasi

## Qoidalar
1. Har bir yangi Dexie versiyasi faqat jadval yoki indeks **qo'shadi**. Foydalanuvchi jadvali hech qachon o'chirilmaydi.
2. Maydon o'zgarishi kerak bo'lsa — `.upgrade()` ichida eski qiymat saqlanib, yangisi qo'shiladi; o'qishda standart qiymat beriladi.
3. Har bir migratsiya `tests/data.test.ts` da sinovdan o'tadi (v1 bazasi yaratiladi → v3 ochiladi → eski yozuvlar butunligi tekshiriladi).
4. Eski ma'lumot migratsiya sinovidan o'tmaguncha o'chirilmaydi.

## Bajarilgan migratsiyalar
| Versiya | O'zgarish | Ma'lumotga ta'sir |
|---|---|---|
| 1 → 2 | `periods`, `items` qo'shildi | yo'q |
| 2 → 3 | `areas`, `compass`, `decisions`, `events`, `notes` qo'shildi | yo'q; yangi maydonlar ixtiyoriy |

## Zaxira fayl formati
JSON: `{ app: "15-yil-hayot-kitobi", version: 2, exportedAt, ... }`. Import v1 va v2 fayllarni qabul qiladi — mavjud bo'lmagan jadvallar bo'sh qoladi. Import/tiklashdan oldin joriy holat "restore" himoya nusxasiga saqlanadi.

## Bulut vault v1 → v2
v1 vaultlar (yozish tokenisiz) o'qish uchun ochiq qoladi; foydalanuvchi keyingi saqlashda avtomatik v2 ga o'tadi.

## Qaytarish
Sozlamalar → Ma'lumot himoyasi → istalgan himoya nusxasini tiklash.
