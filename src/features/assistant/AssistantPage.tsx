import { Link } from "@tanstack/react-router";
import { useLiveQuery } from "dexie-react-hooks";
import { addDays, format } from "date-fns";
import { AlertTriangle, CheckCircle2, Info, Lock, Send, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { Header } from "@/components/layout/Header";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Input";
import { cn } from "@/lib/cn";
import { AI_CATEGORIES, buildContext, loadConsent, saveConsent, type AiConsent } from "@/lib/life/aiContext";
import { db, uid } from "@/lib/life/db";
import { computeInsights, reflectionQuestions, type Insight } from "@/lib/life/insights";
import { useUi } from "@/stores/useUi";

type Mode = "chat" | "goal" | "breakdown" | "day" | "week" | "summary" | "journal" | "reflect" | "priorities";

const ACTIONS: { mode: Mode; label: string; prompt: string }[] = [
  { mode: "day", label: "Bugungi reja", prompt: "Bugun uchun real kun rejasini tuzib ber." },
  { mode: "week", label: "Haftalik reja", prompt: "Kelasi hafta uchun reja tuz." },
  { mode: "priorities", label: "Ustuvorliklar", prompt: "Hozirgi ishlarimni ustuvorlik bo'yicha ajratib ber." },
  { mode: "summary", label: "Oy xulosasi", prompt: "So'nggi davr bo'yicha xulosa yoz." },
  { mode: "journal", label: "Kundalik tahlili", prompt: "Kundalik yozuvlarimni tahlil qil." },
  { mode: "reflect", label: "Mulohaza savollari", prompt: "Menga mulohaza savollari ber." },
  { mode: "goal", label: "Maqsadni aniqlash", prompt: "" },
];

interface Turn {
  role: "user" | "assistant";
  content: string;
}

interface Step {
  title: string;
  days: number;
  keep: boolean;
}

export function AssistantPage() {
  const showToast = useUi((state) => state.showToast);
  const [insights, setInsights] = useState<Insight[] | null>(null);
  const [consent, setConsent] = useState<AiConsent | null>(null);
  const [available, setAvailable] = useState<boolean | null>(null);
  const [mode, setMode] = useState<Mode>("chat");
  const [input, setInput] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [goalId, setGoalId] = useState("");
  const [steps, setSteps] = useState<Step[] | null>(null);
  const goals = useLiveQuery(() => db.goals.filter((goal) => goal.status === "active").toArray(), [], []);

  useEffect(() => {
    setConsent(loadConsent());
    void computeInsights().then(setInsights);
    fetch("/api/assistant")
      .then((res) => res.json() as Promise<{ available?: boolean }>)
      .then((data) => setAvailable(Boolean(data.available)))
      .catch(() => setAvailable(false));
  }, []);

  function updateConsent(next: AiConsent) {
    setConsent(next);
    saveConsent(next);
    setPreview(null);
  }

  async function prepare(nextMode: Mode, prompt: string) {
    if (!consent) return;
    setMode(nextMode);
    setInput(prompt);
    setError(null);
    setPreview(await buildContext(consent.cats));
  }

  async function send() {
    if (!consent?.enabled || preview === null) return;
    if (!navigator.onLine) {
      setError("Internet yo'q. Mahalliy maslahatlar yuqorida ishlaydi.");
      return;
    }
    const message = mode === "breakdown" ? `Maqsad: ${goals?.find((goal) => goal.id === goalId)?.title ?? input}` : input.trim();
    if (!message) return;
    setBusy(true);
    setError(null);
    setSteps(null);
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ mode, message, context: preview, history: mode === "chat" ? turns : [] }),
      });
      const data = (await res.json()) as { text?: string; error?: string };
      if (!res.ok || !data.text) throw new Error(data.error ?? "AI javob bermadi");
      if (mode === "breakdown") {
        const parsed = parseSteps(data.text);
        if (!parsed.length) throw new Error("AI qadamlarni tushunarli formatda qaytarmadi. Qayta urinib ko'r.");
        setSteps(parsed);
      } else {
        setTurns((list) => [...list, { role: "user", content: message }, { role: "assistant", content: data.text! }]);
      }
      setInput("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "AI xizmatiga ulanib bo'lmadi");
    } finally {
      setBusy(false);
    }
  }

  async function acceptSteps() {
    if (!steps || !goalId) return;
    const chosen = steps.filter((step) => step.keep);
    const now = Date.now();
    await db.tasks.bulkAdd(
      chosen.map((step, index) => ({
        id: uid(),
        title: step.title,
        note: "AI taklifi asosida",
        done: false,
        priority: 2 as const,
        dueDate: format(addDays(new Date(), step.days), "yyyy-MM-dd"),
        goalId,
        createdAt: now + index,
        completedAt: null,
        subtasks: [],
      })),
    );
    setSteps(null);
    showToast(`${chosen.length} ta vazifa qo'shildi`);
  }

  const anyCat = consent ? Object.values(consent.cats).some(Boolean) : false;

  return (
    <div>
      <Header title="Hayot yordamchisi" back />
      <div className="grid gap-5 px-4 pb-8">
        <section className="grid gap-2">
          <h2 className="font-serif text-2xl">Bugungi kuzatuvlar</h2>
          <p className="text-xs text-dim">Qurilmangda, internetsiz va faqat o'z yozuvlaring asosida hisoblanadi.</p>
          {insights === null && <p className="text-sm text-dim">Hisoblanmoqda…</p>}
          {insights && insights.length === 0 && (
            <p className="rounded-btn border border-line bg-surface p-3 text-sm">Hozircha diqqat talab qiladigan narsa yo'q. Yuklama, maqsadlar va odatlar muvozanatda.</p>
          )}
          <ul className="grid gap-2">
            {(insights ?? []).map((item) => {
              const Icon = item.tone === "warn" ? AlertTriangle : item.tone === "good" ? CheckCircle2 : Info;
              const body = (
                <>
                  <Icon className={cn("mt-0.5 size-4 shrink-0", item.tone === "warn" ? "text-danger" : "text-gold")} />
                  <span className="min-w-0">
                    <span className="block text-sm font-medium">{item.title}</span>
                    <span className="block text-sm text-dim">{item.text}</span>
                  </span>
                </>
              );
              return (
                <li key={item.id}>
                  {item.to ? (
                    <Link to={item.to} className="flex gap-3 rounded-btn border border-line bg-surface p-3">
                      {body}
                    </Link>
                  ) : (
                    <div className="flex gap-3 rounded-btn border border-line bg-surface p-3">{body}</div>
                  )}
                </li>
              );
            })}
          </ul>
          <details className="rounded-btn border border-line bg-surface p-3">
            <summary className="cursor-pointer text-sm text-gold">Bugungi mulohaza savollari</summary>
            <ul className="mt-2 grid gap-1 text-sm">
              {reflectionQuestions().map((question) => (
                <li key={question}>· {question}</li>
              ))}
            </ul>
          </details>
        </section>

        <section className="grid gap-3 rounded-card border border-line bg-surface p-4">
          <div className="flex items-start gap-3">
            <Sparkles className="mt-1 size-5 shrink-0 text-gold" />
            <div>
              <h2 className="font-serif text-2xl">AI yordamchi</h2>
              <p className="text-sm text-dim">
                Faqat sen tanlagan ma'lumot, sen ko'rib chiqqandan keyin yuboriladi. AI yozuvlaringni o'zi o'zgartirmaydi yoki o'chirmaydi.
              </p>
            </div>
          </div>
          {available === false && (
            <p className="rounded-btn border border-line p-3 text-sm text-dim">AI xizmati hozir mavjud emas. Mahalliy kuzatuvlar ishlashda davom etadi.</p>
          )}
          {consent && (
            <>
              <label className="flex min-h-11 items-center justify-between gap-3">
                <span className="text-sm">AI yordamchisidan foydalanish</span>
                <input
                  type="checkbox"
                  checked={consent.enabled}
                  onChange={(event) => updateConsent({ ...consent, enabled: event.target.checked })}
                  className="size-5 accent-[var(--gold)]"
                />
              </label>
              {consent.enabled && (
                <div className="grid gap-1">
                  <p className="text-xs text-dim">AI ko'rishi mumkin bo'lgan ma'lumotlar:</p>
                  {AI_CATEGORIES.map((cat) => (
                    <label key={cat.id} className="flex min-h-11 items-center justify-between gap-3 border-b border-line/60 last:border-0">
                      <span className="text-sm">
                        {cat.label}
                        {cat.sensitive && <Lock className="ml-1 inline size-3 text-gold" aria-label="maxfiy" />}
                        <span className="block text-xs text-dim">{cat.hint}</span>
                      </span>
                      <input
                        type="checkbox"
                        checked={consent.cats[cat.id]}
                        onChange={(event) => updateConsent({ ...consent, cats: { ...consent.cats, [cat.id]: event.target.checked } })}
                        className="size-5 accent-[var(--gold)]"
                      />
                    </label>
                  ))}
                  {!anyCat && <p className="text-xs text-dim">Hech narsa tanlanmagan — AI faqat savolingni ko'radi.</p>}
                </div>
              )}
            </>
          )}
        </section>

        {consent?.enabled && (
          <section className="grid gap-3">
            <div className="flex flex-wrap gap-2">
              {ACTIONS.map((action) => (
                <button
                  key={action.mode}
                  type="button"
                  onClick={() => void prepare(action.mode, action.prompt)}
                  className={cn("min-h-10 rounded-full border px-3 text-sm", mode === action.mode ? "border-gold bg-gold text-ink" : "border-line text-dim")}
                >
                  {action.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => void prepare("breakdown", "")}
                className={cn("min-h-10 rounded-full border px-3 text-sm", mode === "breakdown" ? "border-gold bg-gold text-ink" : "border-line text-dim")}
              >
                Maqsadni bo'laklash
              </button>
            </div>

            {mode === "breakdown" ? (
              <Select label="Qaysi maqsad?" value={goalId} onChange={(event) => setGoalId(event.target.value)}>
                <option value="">Tanla</option>
                {(goals ?? []).map((goal) => (
                  <option key={goal.id} value={goal.id}>
                    {goal.title}
                  </option>
                ))}
              </Select>
            ) : (
              <textarea
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onFocus={() => preview === null && void prepare(mode, input)}
                placeholder={mode === "goal" ? "Maqsadingni o'z so'zlaring bilan yoz" : "Savolingni yoz"}
                aria-label="Yordamchiga xabar"
                className="min-h-24 rounded-card border border-line bg-surface-2 p-3 outline-none focus:border-gold"
              />
            )}

            {preview !== null && (
              <details className="rounded-btn border border-line bg-surface p-3">
                <summary className="cursor-pointer text-sm">
                  Yuboriladigan ma'lumot ({preview.length} belgi) — ko'rib chiqish
                </summary>
                <pre className="mt-2 max-h-64 overflow-auto text-xs whitespace-pre-wrap text-dim">{preview}</pre>
              </details>
            )}

            <Button
              full
              disabled={busy || available === false || preview === null || (mode === "breakdown" ? !goalId : !input.trim())}
              onClick={() => void send()}
            >
              <Send className="size-4" />
              {busy ? "Javob kutilmoqda…" : "Ko'rib chiqdim, yuborish"}
            </Button>
            {error && <p className="rounded-btn border border-danger/40 p-3 text-sm text-danger">{error}</p>}

            {steps && (
              <div className="grid gap-2 rounded-card border border-gold/40 bg-surface p-4">
                <p className="text-sm font-medium">AI taklif qilgan qadamlar — kerakmasini olib tashla:</p>
                {steps.map((step, index) => (
                  <label key={`${step.title}-${index}`} className="flex min-h-11 items-center gap-3 text-sm">
                    <input
                      type="checkbox"
                      checked={step.keep}
                      onChange={(event) => setSteps(steps.map((row, rowIndex) => (rowIndex === index ? { ...row, keep: event.target.checked } : row)))}
                      className="size-5 accent-[var(--gold)]"
                    />
                    <span className="min-w-0 flex-1">{step.title}</span>
                    <span className="text-xs text-dim">{step.days} kun</span>
                  </label>
                ))}
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="ghost" onClick={() => setSteps(null)}>
                    Bekor qilish
                  </Button>
                  <Button disabled={!steps.some((step) => step.keep)} onClick={() => void acceptSteps()}>
                    Vazifa qilib qo'shish
                  </Button>
                </div>
              </div>
            )}

            {turns.length > 0 && (
              <div className="grid gap-3">
                {turns.map((turn, index) => (
                  <div
                    key={index}
                    className={cn(
                      "rounded-card p-3 text-sm whitespace-pre-line",
                      turn.role === "user" ? "ml-8 bg-gold/15" : "mr-4 border border-line bg-surface",
                    )}
                  >
                    {turn.content}
                  </div>
                ))}
                <p className="text-xs text-dim">AI xato qilishi mumkin. Muhim qarorlarni o'zing tekshir.</p>
                <button type="button" onClick={() => setTurns([])} className="min-h-10 text-sm text-dim">
                  Suhbatni tozalash
                </button>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}

function parseSteps(text: string): Step[] {
  const match = /\{[\s\S]*\}/.exec(text);
  if (!match) return [];
  try {
    const data = JSON.parse(match[0]) as { steps?: { title?: unknown; days?: unknown }[] };
    return (data.steps ?? [])
      .filter((step) => typeof step.title === "string" && step.title.trim())
      .slice(0, 10)
      .map((step) => ({
        title: String(step.title).trim().slice(0, 140),
        days: Math.min(365, Math.max(1, Math.round(Number(step.days) || 7))),
        keep: true,
      }));
  } catch {
    return [];
  }
}
