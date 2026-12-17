# Joylashtirish

- Platforma: Vercel, loyiha `15yillik`, production: https://15yillik.vercel.app
- Build: `vite build` → `.vercel/output` (Nitro `vercel` preset). `vercel.json`: `installCommand: npm install --omit=dev`.
- Muhit o'zgaruvchilari: `KV_REST_API_URL`, `KV_REST_API_TOKEN` (Upstash), AI uchun Vercel OIDC (avtomatik).
- Qo'lda joylashtirish: `vercel deploy --prod --yes`.
- Kod: GitHub `main` branch.

## Tekshiruv ro'yxati
1. `npx tsc --noEmit`, `npx vitest run`, `npx eslint src tests`
2. `npx vite build && npx vite preview --port 8081` → `BASE=http://127.0.0.1:8081 node qa/gate.mjs`
3. Deploydan keyin: `curl -I` bilan sarlavhalar, `/manifest.webmanifest`, `/sw.js`; gate'ni production URL bilan ishga tushirish.

## Qaytarish
Vercel dashboard → Deployments → oldingi deploy → "Promote to Production". SW versiyasi (`15y-v3`) o'zgarganda eski kesh tozalanadi.
