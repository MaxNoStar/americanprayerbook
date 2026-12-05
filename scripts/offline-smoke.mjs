/*
 * Offline smoke test.
 *
 * The point of this app is that it can be prayed with no connection, so that
 * claim is tested rather than assumed. It visits the built site exactly ONCE,
 * then goes offline and checks that the office, a deep link and the saved
 * scripture all still render.
 *
 *   npm run build && npm run test:offline
 */
import { chromium } from "playwright";

const BASE = process.env.SMOKE_URL ?? "http://localhost:4173";
const failures = [];

function check(name, ok, detail = "") {
  console.log(`${ok ? "  ok  " : "  FAIL"} ${name}${detail ? ` — ${detail}` : ""}`);
  if (!ok) failures.push(name);
}

const browser = await chromium.launch();
const context = await browser.newContext();
const page = await context.newPage();

try {
  // ---- one visit, online ----
  await page.goto(`${BASE}/office`, { waitUntil: "networkidle" });
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, {
    timeout: 15000,
  });
  check("service worker takes control on the first visit", true);

  const onlineText = (await page.locator("main").innerText()).trim();
  check("office renders online", onlineText.length > 500, `${onlineText.length} chars`);

  // Save the scripture, as the reader would from Settings.
  await page.evaluate(() => navigator.serviceWorker.controller.postMessage({ type: "CACHE_CONTENT" }));
  await page.waitForFunction(
    () =>
      new Promise((resolve) => {
        const done = (e) => {
          if (e.data?.type === "OFFLINE_READY") {
            navigator.serviceWorker.removeEventListener("message", done);
            resolve(true);
          }
        };
        navigator.serviceWorker.addEventListener("message", done);
        navigator.serviceWorker.controller.postMessage({ type: "CACHE_CONTENT" });
      }),
    null,
    { timeout: 180000 },
  );
  check("scripture, homilies, confessions and readings saved", true);

  // ---- cut the network ----
  await context.setOffline(true);

  await page.reload({ waitUntil: "domcontentloaded" });
  const offlineText = (await page.locator("main").innerText()).trim();
  check("office renders offline after reload", offlineText.length > 500, `${offlineText.length} chars`);

  // A cold deep link is the hard case: nothing but the navigation fallback.
  await page.goto(`${BASE}/office/2026-11-08?o=ep`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("main", { timeout: 10000 });
  const deep = await page.locator("main").innerText();
  check("deep link opens offline", deep.includes("EVENING PRAYER") || deep.length > 500);

  const heading = await page.locator("h1").first().innerText();
  // 2026 has twenty-five Sundays after Trinity, so by the rubric 8 November is
  // Trinity XXIII, not "the Third Sunday before Advent". The regression this
  // guards is November falling back to the Epiphany season.
  check(
    "November resolves to the Sundays after Trinity offline",
    heading.includes("Twenty-third Sunday after Trinity") && !heading.includes("Epiphany"),
    heading,
  );

  // Scripture out of the content cache.
  await page.goto(`${BASE}/bible/gen/1`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("main", { timeout: 10000 });
  const gen = await page.locator("main").innerText();
  check("Bible chapter reads offline", gen.includes("In the beginning"), gen.slice(0, 60));

  for (const path of ["/hymnal", "/rosary", "/articles", "/homilies", "/readings", "/guide"]) {
    await page.goto(`${BASE}${path}`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("main", { timeout: 10000 });
    const text = (await page.locator("main").innerText()).trim();
    check(`${path} renders offline`, text.length > 200, `${text.length} chars`);
  }

  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.reload({ waitUntil: "domcontentloaded" });
  check("no uncaught page errors offline", errors.length === 0, errors.join("; "));
} finally {
  await browser.close();
}

console.log();
if (failures.length) {
  console.error(`${failures.length} offline check(s) failed: ${failures.join(", ")}`);
  process.exit(1);
}
console.log("all offline checks passed");
