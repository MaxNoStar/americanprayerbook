/*
 * Update smoke test.
 *
 * Pinned to an iPhone's Home Screen, the book cannot be refreshed, and the
 * only way to update it used to be to reinstall it, which lost every setting.
 * This drives the "Check for a new version" button through two deploys and
 * checks that the reader ends up on the new build with their settings kept,
 * their offline copy whole, and a corrected text replaced. Deploys D and E
 * check the notice that offers a version found without the reader asking:
 * that Later puts it off for good, and that the next version is offered.
 * The first visit is served slowly, as on a phone, to check that saving the
 * book for the first time is not taken for a new version.
 *
 * It serves the build itself, the way GitHub Pages does (max-age=600, ETags,
 * 404.html for unknown paths), so no preview server is needed:
 *
 *   npm run build && npm run test:update
 *
 * Deploys B to E are the built site with one homily changed, and sw.js
 * re-stamped as the build would stamp it. Set UPDATE_SHOTS to a folder to
 * keep screenshots of the Updates section.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { mkdir, readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const DIST = fileURLToPath(new URL("../dist/", import.meta.url));
const SHOTS = process.env.UPDATE_SHOTS;
const STORE = "daily-office-1928";
const failures = [];

function check(name, ok, detail = "") {
  console.log(`${ok ? "  ok  " : "  FAIL"} ${name}${detail ? ` — ${detail}` : ""}`);
  if (!ok) failures.push(name);
}

const hash10 = (data) => createHash("sha256").update(data).digest("hex").slice(0, 10);

// ---- the deploys ----

const swA = readFileSync(join(DIST, "sw.js"), "utf8");
if (!swA.includes('const BASE = "/"')) {
  console.error("Build with the default base first: npm run build");
  process.exit(1);
}
const buildA = swA.match(/const BUILD = "(\w+)"/)[1];
const homilyId = JSON.parse(readFileSync(join(DIST, "homilies/manifest.json"), "utf8"))[0].id;
const homilyPath = `homilies/${homilyId}.json`;
const homilyA = readFileSync(join(DIST, homilyPath), "utf8");

/** The built site with the homily's first paragraph marked, and sw.js re-stamped. */
function deploy(marker, build, date) {
  const homily = JSON.parse(homilyA);
  homily.parts[0].paragraphs[0] = `${marker} ${homily.parts[0].paragraphs[0]}`;
  const body = JSON.stringify(homily);
  const sw = swA
    .replace(`"${homilyPath}":"${hash10(homilyA)}"`, `"${homilyPath}":"${hash10(body)}"`)
    .replace(`const BUILD = "${buildA}"`, `const BUILD = "${build}"`)
    .replace(/const DATE = [^;]*;/, `const DATE = "${date}";`);
  if (!sw.includes(hash10(body))) throw new Error("could not re-stamp the homily in sw.js");
  return { [`/${homilyPath}`]: body, "/sw.js": sw };
}

let overlay = {};
let requests = [];
let down = false;
let gone = false;
/** Milliseconds to hold back every file but the page itself, as a slow connection would. */
let slow = 0;

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".webmanifest": "application/manifest+json",
  ".txt": "text/plain",
};

const server = createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, "http://x").pathname);
  requests.push(path);
  if (slow && path !== "/office") await new Promise((resolve) => setTimeout(resolve, slow));
  if (gone) {
    req.socket.destroy();
    return;
  }
  if (down) {
    res.writeHead(503, { "content-type": "text/plain" }).end("Service Unavailable");
    return;
  }
  let status = 200;
  let body = overlay[path];
  if (body === undefined) {
    const file = normalize(join(DIST, path.endsWith("/") ? `${path}index.html` : path));
    body = file.startsWith(DIST) ? await readFile(file).catch(() => undefined) : undefined;
  }
  if (body === undefined) {
    status = 404;
    body = await readFile(join(DIST, "404.html"));
  }
  const etag = `"${hash10(body)}"`;
  if (status === 200 && req.headers["if-none-match"] === etag) {
    res.writeHead(304, { etag, "cache-control": "max-age=600" }).end();
    return;
  }
  res
    .writeHead(status, {
      "content-type": TYPES[extname(status === 404 ? "x.html" : path)] ?? "text/html; charset=utf-8",
      "cache-control": "max-age=600",
      etag,
    })
    .end(body);
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const BASE = `http://localhost:${server.address().port}`;

const browser = await chromium.launch();
const context = await browser.newContext();
const page = await context.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));

const updates = () =>
  page.locator("section", { has: page.getByText("Updates", { exact: true }) }).last();

async function openSettings() {
  if (await updates().isVisible().catch(() => false)) return;
  await page.getByRole("button", { name: "Settings", exact: true }).first().click();
  await updates().waitFor();
}

async function shot(name) {
  if (!SHOTS) return;
  await mkdir(SHOTS, { recursive: true });
  await updates().scrollIntoViewIfNeeded();
  await updates().screenshot({ path: join(SHOTS, `${name}.png`) });
}

const versionText = () => page.getByTestId("app-version").innerText();
const savedHomily = () =>
  page.evaluate(async (url) => {
    const res = await (await caches.open("daily-office-content-v1")).match(url);
    return res ? (await res.json()).parts[0].paragraphs[0] : null;
  }, `/${homilyPath}`);
const contentRequests = () =>
  [...new Set(requests.filter((p) => /^\/(bible|homilies|confessions|readings)\//.test(p)))];

async function waitForReadyOffline() {
  await page
    .getByText("Ready to pray offline")
    .waitFor({ timeout: 60000 })
    .then(() => true)
    .catch(() => false);
  return page.getByText("Ready to pray offline").isVisible();
}

async function updateTo(label, build) {
  requests = [];
  await openSettings();
  await page.getByRole("button", { name: "Check for a new version" }).click();
  const ready = await page
    .getByText("A new version is ready.")
    .waitFor({ timeout: 30000 })
    .then(() => true)
    .catch(() => false);
  check(`deploy ${label}: the check finds the new version`, ready);
  await shot(`${label}-ready`);

  await Promise.all([
    page.waitForEvent("load", { timeout: 15000 }),
    page.getByRole("button", { name: "Reload with the new version" }).click(),
  ]);
  await openSettings();
  await page.getByTestId("app-version").waitFor();
  const shown = await versionText();
  check(`deploy ${label}: the page now runs it`, shown.includes(build.slice(0, 7)), shown);
}

try {
  // ---- deploy A: first visit, a setting changed, everything saved ----
  // Served slowly, the first worker is still being installed when the page
  // starts to listen, and passes through "waiting" while the page watches.
  slow = 150;
  await page.goto(`${BASE}/office`, { waitUntil: "networkidle" });
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 30000 });
  slow = 0;
  await page.waitForTimeout(2000);
  check(
    "a first visit offers no new version",
    await page.getByRole("dialog", { name: "A new version is ready" }).isHidden(),
  );

  await page.evaluate((key) => {
    const saved = JSON.parse(localStorage.getItem(key) ?? '{"state":{},"version":4}');
    saved.state.officeReading = "both";
    localStorage.setItem(key, JSON.stringify(saved));
  }, STORE);
  await page.reload({ waitUntil: "networkidle" });
  const settingsBefore = await page.evaluate((key) => localStorage.getItem(key), STORE);
  check("a setting is changed before updating", settingsBefore.includes('"officeReading":"both"'));

  await page.evaluate(
    () =>
      new Promise((resolve) => {
        const done = (e) => {
          if (e.data?.type === "OFFLINE_READY") resolve(true);
        };
        navigator.serviceWorker.addEventListener("message", done);
        navigator.serviceWorker.controller.postMessage({ type: "CACHE_CONTENT" });
      }),
  );

  await openSettings();
  await page.getByTestId("app-version").waitFor();
  check("Settings shows the running version", (await versionText()).includes(buildA.slice(0, 7)));
  const release = JSON.parse(readFileSync(fileURLToPath(new URL("../package.json", import.meta.url)), "utf8")).version;
  check(`Settings shows the release number, ${release}`, (await versionText()).startsWith(`Version ${release} of `), await versionText());
  await page.getByRole("button", { name: "Check for a new version" }).click();
  await page.getByText("You have the newest version.").waitFor({ timeout: 15000 });
  check("with nothing new, the check says so", true);
  await shot("A-current");

  // The reader's phone has a copy saved before versions were recorded.
  await page.evaluate(async () => {
    const cache = await caches.open("daily-office-content-v1");
    await cache.delete("/__content-versions__.json");
  });

  // ---- deploy B: the first update, with no record of what is saved ----
  overlay = deploy("[DEPLOY B]", "b0b0b0b0b0b0", "2026-12-06");
  await updateTo("B", "b0b0b0b0b0b0");
  check("deploy B: settings kept", (await page.evaluate((k) => localStorage.getItem(k), STORE)) === settingsBefore);
  check("deploy B: the offline copy is whole again", await waitForReadyOffline());
  check("deploy B: the corrected homily is saved", (await savedHomily())?.startsWith("[DEPLOY B]") ?? false);
  check(
    "deploy B: only the changed text was fetched again",
    JSON.stringify(contentRequests()) === JSON.stringify([`/${homilyPath}`]),
    contentRequests().join(", "),
  );

  // ---- deploy C: an ordinary update, from the recorded versions ----
  overlay = deploy("[DEPLOY C]", "c0c0c0c0c0c0", "2026-12-07");
  await updateTo("C", "c0c0c0c0c0c0");
  check("deploy C: settings kept", (await page.evaluate((k) => localStorage.getItem(k), STORE)) === settingsBefore);
  check("deploy C: the offline copy is whole again", await waitForReadyOffline());
  check("deploy C: the corrected homily is saved", (await savedHomily())?.startsWith("[DEPLOY C]") ?? false);
  check(
    "deploy C: only the changed text was fetched again",
    JSON.stringify(contentRequests()) === JSON.stringify([`/${homilyPath}`]),
    contentRequests().join(", "),
  );

  // ---- offline: still whole, and the check says why it cannot look ----
  // Playwright's offline mode does not reach the service worker, so the site
  // also stops answering at all, as it does when the phone has no connection.
  gone = true;
  await context.setOffline(true);
  await page.reload({ waitUntil: "domcontentloaded" });
  // Reloading a page the worker controls drops Playwright's offline mode, and
  // navigator.onLine reads true again. Set it again, as a phone would report.
  await context.setOffline(false);
  await context.setOffline(true);
  const office = (await page.locator("main").innerText()).trim();
  check("the office opens offline after updating", office.length > 500, `${office.length} chars`);
  await openSettings();
  check("offline, the saved copy is reported whole", await waitForReadyOffline());
  await page.getByRole("button", { name: "Check for a new version" }).click();
  const saysOffline = await page
    .getByText("This device is offline. Try again once it is connected.")
    .waitFor({ timeout: 15000 })
    .then(() => true)
    .catch(() => false);
  check("offline, the check says so", saysOffline);
  await shot("C-offline");

  await page.goto(`${BASE}/homilies/${homilyId}`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("main", { timeout: 10000 });
  const homilyPage = await page.locator("main").innerText();
  check("offline, the corrected homily opens", homilyPage.includes("[DEPLOY C]"));

  // ---- online, but the site does not answer ----
  gone = false;
  await context.setOffline(false);
  await page.goto(`${BASE}/office`, { waitUntil: "domcontentloaded" });
  await openSettings();
  down = true;
  await page.getByRole("button", { name: "Check for a new version" }).click();
  const saysFailed = await page
    .getByText("The site could not be reached. Try again later.")
    .waitFor({ timeout: 15000 })
    .then(() => true)
    .catch(() => false);
  check("when the site does not answer, the check says so", saysFailed);
  await shot("C-failed");
  down = false;

  // ---- back online: nothing newer ----
  await page.getByRole("button", { name: "Check for a new version" }).click();
  await page.getByText("You have the newest version.").waitFor({ timeout: 15000 });
  check("online again, C is the newest version", true);
  await shot("C-current");

  // ---- deploy D: found by the browser's own look, as the book is opened ----
  const notice = () => page.getByRole("dialog", { name: "A new version is ready" });
  const appears = () =>
    notice()
      .waitFor({ timeout: 30000 })
      .then(() => true)
      .catch(() => false);
  const disappears = () =>
    notice()
      .waitFor({ state: "hidden", timeout: 5000 })
      .then(() => true)
      .catch(() => false);
  overlay = deploy("[DEPLOY D]", "d0d0d0d0d0d0", "2026-12-08");
  await page.goto(`${BASE}/office`, { waitUntil: "domcontentloaded" });
  check("deploy D: a notice offers the new version unasked", await appears());
  const words = (await notice().innerText().catch(() => "")).replace(/\s+/g, " ");
  check(
    `deploy D: the notice names version ${release} and its date`,
    words.includes(`Version ${release}, of December 8, 2026, can be loaded now.`),
    words,
  );
  if (SHOTS) await page.screenshot({ path: join(SHOTS, "D-notice.png") });
  await notice().getByRole("button", { name: "Later" }).click();
  check("deploy D: Later puts the notice away", await disappears());
  await openSettings();
  check(
    "deploy D: put off, the new version waits in Settings",
    await page.getByRole("button", { name: "Reload with the new version" }).isVisible(),
  );
  await page.keyboard.press("Escape");
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForTimeout(3000);
  check("deploy D: a version put off is not offered again", await notice().isHidden());

  // ---- deploy E: found by the daily look, a day later ----
  overlay = deploy("[DEPLOY E]", "e0e0e0e0e0e0", "2026-12-09");
  await page.evaluate(() => {
    localStorage.setItem("daily-office-update-checked", String(Date.now() - 25 * 60 * 60 * 1000));
    document.dispatchEvent(new Event("visibilitychange"));
  });
  check("deploy E: a day later, the daily look offers the next version", await appears());
  await Promise.all([
    page.waitForEvent("load", { timeout: 15000 }),
    notice().getByRole("button", { name: "Reload with the new version" }).click(),
  ]);
  await openSettings();
  await page.getByTestId("app-version").waitFor();
  check("deploy E: the notice's reload brings it in", (await versionText()).includes("e0e0e0e"), await versionText());

  check("no uncaught page errors", errors.length === 0, errors.join("; "));
} catch (e) {
  check("the run finished", false, e.message.split("\n")[0]);
} finally {
  await browser.close();
  server.close();
}

console.log();
if (failures.length) {
  console.error(`${failures.length} update check(s) failed: ${failures.join(", ")}`);
  process.exit(1);
}
console.log("all update checks passed");
