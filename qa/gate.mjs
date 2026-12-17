// Release gate: 10 scenarios from the order, run in a real Chromium.
// BASE=http://127.0.0.1:8081 node gate.mjs
import { chromium } from "playwright";
import { writeFileSync } from "node:fs";

const base = process.env.BASE || "http://127.0.0.1:8081";
const out = "/home/user/workspace/qa/gate";
const results = [];
const browser = await chromium.launch();

async function scenario(name, fn) {
  const started = Date.now();
  try {
    const note = await fn();
    results.push({ name, ok: true, ms: Date.now() - started, note: note || "" });
    console.log("PASS", name, note || "");
  } catch (error) {
    results.push({ name, ok: false, ms: Date.now() - started, note: String(error?.message || error).split("\n")[0] });
    console.log("FAIL", name, String(error?.message || error).split("\n")[0]);
  }
}

function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

async function newPage(viewport = { width: 390, height: 844 }) {
  const context = await browser.newContext({ viewport, acceptDownloads: true });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("console", (msg) => msg.type() === "error" && !/favicon|Failed to load resource/.test(msg.text()) && errors.push(msg.text()));
  return { context, page, errors };
}

async function idb(page, table) {
  return page.evaluate(
    (name) =>
      new Promise((resolve, reject) => {
        const req = indexedDB.open("hayot-kitobi");
        req.onsuccess = () => {
          const tx = req.result.transaction(name, "readonly");
          const all = tx.objectStore(name).getAll();
          all.onsuccess = () => {
            resolve(all.result);
            req.result.close();
          };
          all.onerror = () => reject(all.error);
        };
        req.onerror = () => reject(req.error);
      }),
    table,
  );
}

async function onboard(page, name = "Bekhruz") {
  await page.goto(base + "/");
  await page.getByRole("button", { name: "Boshlash" }).click();
  await page.getByPlaceholder("Isming").fill(name);
  await page.getByRole("button", { name: "Keyingi" }).click();
  await page.locator('input[type="date"]').fill("2026-01-01");
  await page.getByRole("button", { name: "Keyingi" }).click();
  await page.getByRole("button", { name: "Hozircha shart emas" }).click();
  await page.getByText(new RegExp(`Xayrli \\S+, ${name}`)).waitFor({ timeout: 10000 });
}

const { context, page, errors } = await newPage();
const JOURNAL = "Bugun Samarqandga bordim va Registonni ko'rdim";

await scenario("1. Yangi foydalanuvchi sozlamasi", async () => {
  await onboard(page);
  const meta = await idb(page, "meta");
  const areas = await idb(page, "areas");
  if (!meta.some((row) => row.userName === "Bekhruz")) throw new Error("profil saqlanmadi");
  if (areas.length < 8) throw new Error(`hayot sohalari: ${areas.length}`);
  await page.goto(base + "/compass");
  await page.waitForTimeout(1200);
  if (!(await page.getByText("Sog'liq va jismoniy rivojlanish").count())) throw new Error("Kompasda sohalar ko'rinmadi");
  await page.screenshot({ path: `${out}/1_compass.png`, fullPage: true });
  return `${areas.length} soha yaratildi`;
});

await scenario("2. Maqsad yaratish va vazifalarga bo'lish", async () => {
  await page.goto(base + "/goals");
  await page.locator("header").getByRole("button", { name: "Qo'shish" }).click();
  await page.getByLabel("Maqsad nomi").fill("IELTS 7.5 olish");
  await page.getByLabel("Sababi — nega bu men uchun muhim?").fill("Xorijda o'qish uchun");
  await page.getByRole("button", { name: "Saqlash" }).click();
  await page.waitForTimeout(500);
  await page.getByText("IELTS 7.5 olish").first().click();
  for (const title of ["Writing task 2 mashqi", "Listening test"]) {
    await page.getByLabel("Yangi vazifa").fill(title);
    await page.getByRole("button", { name: "Vazifa qo'shish" }).click();
    await page.waitForTimeout(300);
  }
  const goals = await idb(page, "goals");
  const goal = goals.find((row) => row.title === "IELTS 7.5 olish");
  const tasks = (await idb(page, "tasks")).filter((row) => row.goalId === goal?.id);
  if (!goal || goal.why !== "Xorijda o'qish uchun") throw new Error("maqsad sababi saqlanmadi");
  if (tasks.length !== 2) throw new Error(`bog'langan vazifalar: ${tasks.length}`);
  await page.screenshot({ path: `${out}/2_goal.png`, fullPage: true });
  await page.keyboard.press("Escape");
  return "maqsad + 2 bog'langan vazifa";
});

await scenario("3. Kunlik reja", async () => {
  await page.goto(base + "/plan?tab=day");
  await page.getByLabel("Diqqat markazi").fill("IELTS uchun 2 soat");
  await page.getByLabel("Yangi ustuvor ish").fill("Writing yozish");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(1200);
  const periods = await idb(page, "periods");
  const day = periods.find((row) => row.id === `day:${today()}`);
  if (day?.focus !== "IELTS uchun 2 soat") throw new Error("diqqat markazi saqlanmadi");
  await page.goto(base + "/");
  await page.getByText("IELTS uchun 2 soat").first().waitFor();
  await page.screenshot({ path: `${out}/3_today.png`, fullPage: true });
  return "reja Bugun sahifasida ko'rindi";
});

await scenario("4. Kundalik yozish va qayta ochish", async () => {
  await page.goto(base + "/journal/today");
  await page.getByLabel("Bugungi muhim voqealar").fill(JOURNAL);
  await page.getByLabel("Minnatdorlik").fill("Oilam uchun");
  await page.waitForTimeout(300);
  // Leave immediately: pagehide/unmount flush must persist the text.
  await page.goto(base + "/more");
  await page.reload();
  await page.goto(base + "/journal/today");
  await page.getByLabel("Bugungi muhim voqealar").waitFor();
  const value = await page.getByLabel("Bugungi muhim voqealar").inputValue();
  if (value !== JOURNAL) throw new Error(`qayta ochilganda: "${value}"`);
  await page.waitForTimeout(800);
  const stored = (await idb(page, "days")).find((row) => row.id === today());
  if (stored?.events !== JOURNAL) throw new Error("IndexedDB'da yo'q (faqat qoralamada)");
  await page.screenshot({ path: `${out}/4_journal.png`, fullPage: true });
  return "darhol chiqib ketilganda ham saqlandi";
});

await scenario("5. Odat tarixi", async () => {
  await page.goto(base + "/habits");
  await page.locator("header").getByRole("button", { name: "Qo'shish" }).click();
  await page.getByLabel("Nom").fill("Kitob o'qish");
  await page.getByRole("button", { name: "Saqlash" }).click();
  await page.waitForTimeout(500);
  await page.goto(base + "/");
  await page.getByRole("button", { name: "Kitob o'qish" }).click();
  await page.waitForTimeout(500);
  await page.reload();
  const habit = (await idb(page, "habits")).find((row) => row.name === "Kitob o'qish");
  const logs = (await idb(page, "habitLogs")).filter((row) => row.habitId === habit?.id && row.date === today());
  if (logs.length !== 1) throw new Error("bugungi belgi saqlanmadi");
  await page.goto(base + "/habits");
  await page.getByText("Kitob o'qish").first().click();
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${out}/5_habit.png`, fullPage: true });
  await page.keyboard.press("Escape");
  return "belgi saqlandi, oylik tarix ochildi";
});

await scenario("6. Qidiruv", async () => {
  await page.goto(base + "/");
  await page.locator("header").getByRole("button", { name: "Qidirish" }).click();
  await page.getByLabel("Qidiruv so'zi").fill("registon");
  await page.getByText(/1 ta natija|\d+ ta natija/).waitFor();
  await page.getByRole("dialog").getByRole("button", { name: /Kundalik/ }).first().click();
  await page.waitForURL(/\/journal\//);
  await page.getByRole("dialog").waitFor({ state: "detached" });
  await page.locator("header").getByRole("button", { name: "Qidirish" }).click();
  await page.getByLabel("Qidiruv so'zi").fill("ielts");
  await page.waitForTimeout(400);
  const text = await page.locator("ul").last().innerText();
  if (!/Maqsad/.test(text)) throw new Error("maqsad topilmadi");
  await page.screenshot({ path: `${out}/6_search.png` });
  await page.keyboard.press("Escape");
  return "kundalik va maqsad topildi";
});

let backupPath = "";
await scenario("7. Nusxa olish va tiklash", async () => {
  await page.goto(base + "/settings");
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "JSON nusxa olish" }).click()]);
  backupPath = `${out}/backup.json`;
  await download.saveAs(backupPath);
  const { context: c2, page: p2 } = await newPage();
  await onboard(p2, "Yangi qurilma");
  await p2.goto(base + "/settings");
  await p2.locator('input[type="file"]').setInputFiles(backupPath);
  await p2.getByRole("dialog").getByRole("button", { name: "Tiklash" }).click();
  await p2.waitForTimeout(1500);
  const days = await idb(p2, "days");
  const goals = await idb(p2, "goals");
  if (!days.some((row) => row.events === JOURNAL)) throw new Error("kundalik tiklanmadi");
  if (!goals.some((row) => row.title === "IELTS 7.5 olish")) throw new Error("maqsad tiklanmadi");
  await p2.goto(base + "/settings#protection");
  await p2.getByText("Tiklashdan oldin").first().waitFor({ timeout: 5000 });
  await p2.screenshot({ path: `${out}/7_restore.png`, fullPage: true });
  await c2.close();
  return "boshqa qurilmada fayldan tiklandi, himoya nusxasi yaratildi";
});

await scenario("8. Oflayn ishlash", async () => {
  await page.goto(base + "/");
  await page.waitForTimeout(1500);
  const sw = await page.evaluate(async () => {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg && !navigator.serviceWorker.controller) await new Promise((r) => setTimeout(r, 1500));
    return Boolean(reg);
  });
  if (!sw) throw new Error("service worker ro'yxatdan o'tmagan");
  await page.reload();
  await page.waitForTimeout(1500);
  await context.setOffline(true);
  await page.reload();
  await page.getByText("IELTS uchun 2 soat").first().waitFor({ timeout: 10000 });
  await page.goto(base + "/journal/today");
  await page.getByLabel("Minnatdorlik").fill("Oflayn yozuv");
  await page.waitForTimeout(1200);
  const days = await idb(page, "days");
  await context.setOffline(false);
  if (!days.some((row) => row.gratitude === "Oflayn yozuv")) throw new Error("oflayn yozuv saqlanmadi");
  await page.screenshot({ path: `${out}/8_offline.png`, fullPage: true });
  return "internetsiz ochildi va yozuv saqlandi";
});

await scenario("9. Mobil va kompyuter asosiy oqimlari", async () => {
  const routes = ["/", "/compass", "/plan", "/journal", "/more", "/goals", "/habits", "/calendar", "/memories", "/timeline", "/stats", "/assistant", "/settings", "/decisions", "/knowledge", "/map", "/finance", "/education", "/health", "/projects"];
  const problems = [];
  for (const viewport of [{ width: 360, height: 780 }, { width: 1366, height: 900 }]) {
    await page.setViewportSize(viewport);
    for (const route of routes) {
      await page.goto(base + route);
      await page.waitForTimeout(450);
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      if (wide > 2) problems.push(`${viewport.width}px ${route}: +${wide}px`);
      const notFound = await page.getByText(/Sahifa topilmadi|Not Found/).count();
      if (notFound) problems.push(`${route}: topilmadi`);
    }
    await page.goto(base + "/");
    await page.screenshot({ path: `${out}/9_${viewport.width}.png`, fullPage: false });
  }
  await page.setViewportSize({ width: 1366, height: 900 });
  if (!(await page.getByRole("complementary", { name: "Bo'limlar" }).isVisible())) problems.push("desktop sidebar yo'q");
  await page.setViewportSize({ width: 390, height: 844 });
  if (!(await page.getByRole("navigation", { name: "Asosiy bo'limlar" }).isVisible())) problems.push("mobil panel yo'q");
  if (problems.length) throw new Error(problems.join("; "));
  return `${routes.length} sahifa × 2 o'lcham, gorizontal siljish yo'q`;
});

await scenario("10. Eksport va ma'lumotni o'chirish", async () => {
  await page.goto(base + "/settings#protection");
  await page.getByLabel("Tasdiqlash so'zi").fill("O'CHIR");
  await page.getByRole("button", { name: "Hammasini butunlay o'chirish" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "O'chirish" }).click();
  await page.getByRole("button", { name: "Boshlash" }).waitFor({ timeout: 10000 });
  const days = await idb(page, "days");
  const goals = await idb(page, "goals");
  const keys = await page.evaluate(() => Object.keys(localStorage).filter((key) => key.startsWith("15y")));
  if (days.length || goals.length) throw new Error(`qoldiq: ${days.length} kun, ${goals.length} maqsad`);
  if (keys.length) throw new Error(`localStorage qoldi: ${keys.join(",")}`);
  return "barcha jadval va sozlamalar o'chdi";
});

results.push({ name: "Konsol xatolari", ok: errors.length === 0, ms: 0, note: errors.slice(0, 5).join(" | ") });
writeFileSync(`${out}/results.json`, JSON.stringify({ base, at: new Date().toISOString(), results }, null, 2));
console.log(`\n${results.filter((r) => r.ok).length}/${results.length} passed`);
await browser.close();
