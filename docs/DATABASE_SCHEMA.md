# Ma'lumotlar bazasi sxemasi

IndexedDB `hayot-kitobi`, Dexie versiya 3 (`src/lib/life/db.ts`). Turlar: `src/lib/life/types.ts`.

| Jadval | Indekslar | Versiya | Mazmun |
|---|---|---|---|
| tasks | id, done, priority, dueDate, goalId, createdAt, completedAt | 1 | vazifalar |
| habits | id, goalId, archived, createdAt | 1 | odatlar (jadval, eslatma vaqti) |
| habitLogs | id, habitId, date, [habitId+date] | 1 | odat belgilari, id = `<habitId>_<date>` |
| days | id, rating | 1 | kundalik, id = `YYYY-MM-DD` |
| goals | id, level, parentId, status, deadline, createdAt | 1 | maqsadlar daraxti |
| bookChapters | id, year, lastEdited | 1 | yillik kitob boblari |
| timeCapsules | id, openAt, opened, createdAt | 1 | vaqt kapsulalari |
| transactions, wallets | ... | 1 | moliya |
| flashcards | id, deck, dueDate | 1 | SM-2 kartochkalar |
| healthLogs, educationLogs | id, date(, subject) | 1 | sog'liq, ta'lim |
| settings, meta | id | 1 | sozlamalar, PIN xeshi, metama'lumot |
| periods | id, kind, key, updatedAt | 2 | hafta/oy/yil rejasi va sharhi |
| items | id, kind, status, date, createdAt | 2 | to'plamlar (orzular, kitoblar, g'oyalar, odamlar...) |
| areas | id, order, archived | 3 | 8 hayot sohasi |
| compass | id, kind, order | 3 | qadriyat, ustuvorlik, bosqich (kind="phase") |
| decisions | id, date, status, reviewAt, areaId | 3 | qarorlar jurnali |
| events | id, date, kind, recurrence | 3 | kalendar voqealari |
| notes | id, kind, *tags, updatedAt | 3 | bilimlar bazasi |

## Alohida bazalar
- `hayot-kitobi-snapshots` v1: `snapshots: id, createdAt, reason` — reason: daily / restore / reset / manual. Oxirgi 7 tasi saqlanadi, eskisi avtomatik o'chadi.

## localStorage kalitlari
`15y:notify`, `15y:notified`, `15y:lang`, `15y:today-widgets`, `15y:hidden-modules`, `15y:ai-consent`, `15y:last-export`, `15y:draft:<sana>`.
