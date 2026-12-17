import { createFileRoute } from "@tanstack/react-router";
import { clientIp, json, rateLimit } from "@/lib/server/redis";

/**
 * AI Life Assistant proxy → Vercel AI Gateway.
 * The browser sends only the context the user explicitly allowed and previewed.
 * Nothing is stored server-side.
 */

const GATEWAY = "https://ai-gateway.vercel.sh/v1/chat/completions";
const MODELS = ["google/gemini-3-flash", "google/gemini-2.5-flash"];
const MAX_CONTEXT = 24_000;
const MAX_MESSAGE = 4_000;

const SYSTEM = `Sen "15 yil — Hayot kitobi" ilovasidagi shaxsiy hayot yordamchisisan. Faqat o'zbek tilida (lotin yozuvida) javob ber.
Qoidalar:
- Faqat foydalanuvchi bergan ma'lumotlarga tayan. Ma'lumot bo'lmasa, buni ochiq ayt; hech qachon fakt, raqam yoki voqea to'qima.
- Hukm qilma, uyaltirma, bosim o'tkazma. Mehribon, aniq va qisqa bo'l.
- Tibbiy, huquqiy yoki moliyaviy professional maslahat berma; kerak bo'lsa mutaxassisga murojaat qilishni tavsiya et.
- Sen foydalanuvchining yozuvlarini o'zgartira olmaysan — faqat taklif berasan, qaror foydalanuvchida.
- Javoblarni qisqa paragraflar va ro'yxatlar bilan yoz; markdown sarlavhalarsiz.`;

const MODE: Record<string, string> = {
  chat: "Foydalanuvchining savoliga javob ber.",
  goal: "Foydalanuvchiga maqsadini aniq, o'lchanadigan va muddatli qilib qayta ifodalashga yordam ber. 1-2 variant taklif qil.",
  breakdown:
    'Berilgan maqsadni 3-8 ta aniq, bajariladigan qadamga bo\'l. FAQAT JSON qaytar: {"steps":[{"title":"...","days":7}]}. days — boshlanishdan necha kun ichida bajarish (1-365).',
  day: "Berilgan ma'lumotlar asosida bugun uchun real kun rejasini tuz: 1 asosiy maqsad, eng muhim 3 ish, vaqt bloklari, dam olish. Haddan tashqari yuklama bo'lsa ogohlantir.",
  week: "Berilgan ma'lumotlar asosida kelasi hafta uchun real reja tuz: haftalik fokus, 3-5 ustuvorlik, kunlar bo'yicha taqsimot.",
  summary: "Berilgan davr ma'lumotlari asosida xulosa yoz: nima bo'ldi, nima bajarildi, nima bajarilmadi, qanday saboqlar, keyingi davr uchun 3 ta ustuvorlik. Faqat berilgan ma'lumotdan foydalan.",
  journal: "Kundalik yozuvlarini tahlil qil: takrorlanuvchi mavzular, kayfiyat omillari, minnatdorlik naqshlari. Ehtiyotkor bo'l, tashxis qo'yma.",
  reflect: "Foydalanuvchiga chuqur o'ylash uchun 5 ta mulohaza savoli ber, uning ma'lumotlariga mos.",
  priorities: "Ustuvorliklarni aniqlashga yordam ber: muhim/shoshilinch bo'yicha ajrat, nimadan voz kechish mumkinligini ayt.",
};

function oidc(request: Request): string | null {
  return request.headers.get("x-vercel-oidc-token") || process.env.VERCEL_OIDC_TOKEN || process.env.AI_GATEWAY_API_KEY || null;
}

export const Route = createFileRoute("/api/assistant")({
  server: {
    handlers: {
      GET: async ({ request }) => json({ available: Boolean(oidc(request)) }),
      POST: async ({ request }) => {
        if (!(await rateLimit("ai", clientIp(request), 40, 3600))) {
          return json({ error: "Juda ko'p so'rov. Bir soatdan keyin qayta urin.", unavailable: true }, 429);
        }
        const token = oidc(request);
        if (!token) return json({ error: "AI xizmati hozir sozlanmagan.", unavailable: true }, 503);
        let body: { mode?: unknown; message?: unknown; context?: unknown; history?: unknown };
        try {
          body = await request.json();
        } catch {
          return json({ error: "So'rov noto'g'ri" }, 400);
        }
        const mode = typeof body.mode === "string" && MODE[body.mode] ? body.mode : "chat";
        const message = typeof body.message === "string" ? body.message.slice(0, MAX_MESSAGE) : "";
        const context = typeof body.context === "string" ? body.context.slice(0, MAX_CONTEXT) : "";
        const history = Array.isArray(body.history)
          ? body.history
              .filter(
                (row): row is { role: "user" | "assistant"; content: string } =>
                  Boolean(row) && typeof row === "object" && (row.role === "user" || row.role === "assistant") && typeof row.content === "string",
              )
              .slice(-8)
              .map((row) => ({ role: row.role, content: row.content.slice(0, MAX_MESSAGE) }))
          : [];
        const messages = [
          { role: "system", content: `${SYSTEM}\n\nVazifa: ${MODE[mode]}` },
          ...(context ? [{ role: "user", content: `Foydalanuvchi ruxsat bergan ma'lumotlar:\n${context}` }] : []),
          ...history,
          { role: "user", content: message || "Boshla." },
        ];
        let lastError = "AI javob bermadi";
        for (const model of MODELS) {
          try {
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), 45_000);
            const res = await fetch(GATEWAY, {
              method: "POST",
              signal: controller.signal,
              headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
              body: JSON.stringify({ model, messages, temperature: 0.4, max_tokens: 1400 }),
            });
            clearTimeout(timer);
            if (!res.ok) {
              lastError = `AI xizmati xatosi (${res.status})`;
              continue;
            }
            const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
            const text = data.choices?.[0]?.message?.content?.trim();
            if (!text) {
              lastError = "AI bo'sh javob qaytardi";
              continue;
            }
            return json({ text, model });
          } catch (error) {
            lastError = error instanceof Error && error.name === "AbortError" ? "AI javobi juda kechikdi" : "AI xizmatiga ulanib bo'lmadi";
          }
        }
        return json({ error: lastError, unavailable: true }, 502);
      },
    },
  },
});
