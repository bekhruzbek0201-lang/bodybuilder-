# Xavfsizlik

## Tahdid modeli
Asosiy xavflar: qurilma yo'qolishi, begona odamning ochiq ekranni ko'rishi, server sizishi, xato tugma bilan ma'lumot yo'qotish.

## Choralar
| Xavf | Chora | Tekshiruv |
|---|---|---|
| Ekran ochiq qoldi | PIN qulf, 5 daq yashirin / 10 daq harakatsizlikda avtomatik qulf | qo'lda |
| PIN xeshi o'g'irlansa | PBKDF2-SHA256 + tuz (v2), eski SHA xeshlari kirishda yangilanadi | tests/crypto.test.ts |
| Server sizishi | bulutga faqat AES-GCM shifrlangan blok; server kalitni bilmaydi | tests/crypto.test.ts, jonli PUT/GET |
| Begona vaultni bosib yozish | v2 yozish tokeni; server faqat sha-256 saqlaydi; noto'g'ri token → 403 | jonli sinov |
| Suiste'mol | IP bo'yicha rate limit (vault, AI) | kod |
| Tasodifiy o'chirish | tozalash/tiklash/import oldidan himoya nusxasi; to'liq o'chirish uchun "O'CHIR" yozish + tasdiq | gate 7, 10 |
| AI ga ma'lumot sizishi | toifa bo'yicha rozilik, yuborishdan oldin ko'rib chiqish, sezgir toifalar belgilangan | qo'lda |
| Clickjacking, MIME | X-Frame-Options SAMEORIGIN, nosniff, Referrer-Policy, Permissions-Policy, HSTS, COOP | curl |

## Cheklovlar (ochiq aytilgan)
- Statik fayllar (JS/CSS) Vercel CDN orqali beriladi va funksiya sarlavhalarini olmaydi.
- IndexedDB shifrlanmagan: qurilmaga to'liq kirish bo'lsa, ma'lumot o'qilishi mumkin. PIN — ekran qulfi, shifrlash emas.
- Kalit so'z unutilsa, bulut nusxasini tiklab bo'lmaydi.
- Hech qanday tizim ma'lumot yo'qolmasligiga 100% kafolat bermaydi; muntazam JSON eksport tavsiya etiladi (ilova 7 kundan keyin eslatadi).
