/*
 * The pictures in the README and the wiki.
 *
 * Every picture is drawn on a fixed date with fixed settings, so that a second
 * run draws the same book. They are written to docs/screenshots/. Run it
 * against the built site, served:
 *
 *   npm run build && npm run serve &
 *   npm run screenshots              # every picture
 *   npm run screenshots -- rosary    # only those whose names contain "rosary"
 *
 * It needs a browser the first time: `npx playwright install chromium`.
 */
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const BASE = process.env.SHOTS_URL ?? "http://localhost:4173";
const OUT = fileURLToPath(new URL("../docs/screenshots/", import.meta.url));
const ONLY = process.argv[2] ?? "";

const DESKTOP = { width: 1280, height: 800 };
const PHONE = { width: 390, height: 844 };

/** The Third Sunday in Advent, which is also St. Lucy's day: two psalms, a hymn, a saint. */
const ADVENT = "/office/2026-12-13?o=mp";

/** Intentions for the prayer lists: never a name. */
const PRAYERS = ["all who travel", "those who are sick"];
const THANKS = ["a safe return home"];

const browser = await chromium.launch();
await mkdir(OUT, { recursive: true });
let drawn = 0;

/**
 * A page with the guide already seen, the update notice already looked for,
 * and the given settings over the defaults.
 */
async function open(path, { viewport = DESKTOP, dark = false, settings = {}, phone = false } = {}) {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 2,
    colorScheme: dark ? "dark" : "light",
    isMobile: phone,
    hasTouch: phone,
  });
  await context.addInitScript((state) => {
    localStorage.setItem("daily-office-1928", JSON.stringify({ state, version: 4 }));
    localStorage.setItem("daily-office-update-checked", String(Date.now()));
  }, { seenGuide: true, ...settings });
  const page = await context.newPage();
  await page.goto(BASE + path, { waitUntil: "networkidle" });
  // Draw the book as a returning reader sees it: with its offline worker
  // installed and running, and nothing about it to announce.
  await page.waitForFunction(async () => {
    const registration = await navigator.serviceWorker?.getRegistration();
    return !registration || (registration.active && !registration.installing && !registration.waiting);
  });
  await page.reload({ waitUntil: "networkidle" });
  await settle(page);
  return page;
}

async function settle(page) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(400);
}

function file(name) {
  drawn++;
  console.log(`  ${name}.png`);
  return `${OUT}${name}.png`;
}

/** What the window shows. */
async function view(page, name) {
  if (await page.getByText("A new version is ready").first().isVisible()) throw new Error(`${name}: the update notice is showing`);
  await page.screenshot({ path: file(name) });
}

/**
 * A band of the office column, from the top of one thing to the top of
 * another (or to a height), taken from the whole page so that nothing need be
 * scrolled. The column is the page's <main>.
 */
async function band(page, name, from, { to, height, above = 12, below = 0, column = page.locator("main") } = {}) {
  await page.evaluate(() => window.scrollTo(0, 0));
  const col = await column.boundingBox();
  const lines = await textLines(page);
  // Never begin halfway through a line: step down past it.
  let top = Math.max(0, (await from.boundingBox()).y - above);
  const cut = lines.find(([a, b]) => a < top && top < b);
  if (cut) top = cut[1] + 6;
  const bottom = to ? (await to.boundingBox()).y - 8 + below : between(lines, top, top + height);
  await page.screenshot({
    path: file(name),
    fullPage: true,
    clip: { x: col.x, y: top, width: col.width, height: bottom - top },
  });
}

/** The vertical extent of every line of text, button and rule in the column, merged where they touch. */
async function textLines(page) {
  return page.evaluate(() => {
    const spans = [];
    const walk = document.createTreeWalker(document.querySelector("main"), NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    for (let node = walk.nextNode(); node; node = walk.nextNode()) {
      if (!node.textContent.trim()) continue;
      range.selectNodeContents(node);
      for (const r of range.getClientRects()) if (r.height > 0) spans.push([r.top, r.bottom]);
    }
    for (const el of document.querySelectorAll("main button, main svg, main hr")) {
      const r = el.getBoundingClientRect();
      if (r.height > 0) spans.push([r.top, r.bottom]);
    }
    spans.sort((a, b) => a[0] - b[0]);
    const merged = [];
    for (const [a, b] of spans) {
      const last = merged.at(-1);
      if (last && a <= last[1]) last[1] = Math.max(last[1], b);
      else merged.push([a, b]);
    }
    return merged;
  });
}

/**
 * Where to end a band of about the given height so that it does not cut
 * through a line of text: in the last space between paragraphs above the
 * mark, or failing that between two lines.
 */
function between(lines, top, mark) {
  const gaps = [];
  for (let i = 1; i < lines.length; i++) gaps.push([lines[i - 1][1], lines[i][0]]);
  const fits = gaps.filter(([a, b]) => a > top + (mark - top) * 0.6 && a + Math.min(18, (b - a) / 2) <= mark);
  const wide = fits.filter(([a, b]) => b - a >= 12);
  const [a, b] = (wide.length ? wide : fits).at(-1) ?? [mark, mark];
  return a + Math.min(18, (b - a) / 2);
}

async function close(page) {
  await page.context().close();
}

const shots = [];
function shot(names, draw) {
  shots.push({ names: [].concat(names), draw });
}

// ---- The office ----

shot(["office", "office-dark"], async () => {
  for (const dark of [false, true]) {
    const page = await open(ADVENT, { dark });
    await view(page, dark ? "office-dark" : "office");
    await close(page);
  }
});

shot(["office-phone", "office-phone-dark"], async () => {
  for (const dark of [false, true]) {
    const page = await open(ADVENT, { viewport: PHONE, phone: true, dark });
    await view(page, dark ? "office-phone-dark" : "office-phone");
    await close(page);
  }
});

shot(["office-header-saint", "office-header-ember", "office-header-eve"], async () => {
  for (const [name, path] of [
    ["office-header-saint", ADVENT],
    ["office-header-ember", "/office/2026-12-16?o=mp"],
    ["office-header-eve", "/office/2026-12-24?o=ep"],
  ]) {
    const page = await open(path);
    // The header across the width of the office column only.
    const head = await page.locator("header.sticky").first().boundingBox();
    const col = await page.locator("main").boundingBox();
    await page.screenshot({ path: file(name), clip: { x: col.x, y: head.y, width: col.width, height: head.height } });
    await close(page);
  }
});

shot(["venite-antiphon", "office-psalms", "office-lesson", "canticle-choice", "office-hymn", "creed-choice",
  "office-reading", "office-saint", "marian-anthem", "after-collects", "office-intercessions"], async () => {
  const page = await open(ADVENT, {
    settings: { marianAnthems: true, officeReading: "mp", intercessions: PRAYERS, thanksgivings: THANKS },
  });
  const main = page.locator("main");
  const rubric = (text) => main.locator("p.rubric", { hasText: text }).first();
  const h3 = (text) => main.locator("h3", { hasText: text }).first();
  const button = (text) => main.getByRole("button", { name: text, exact: true }).first();

  await band(page, "venite-antiphon", rubric("On the Sundays in Advent"), { height: 440 });
  await band(page, "office-psalms", main.locator("#psalms"), { height: 470 });
  await band(page, "office-lesson", main.locator("#first-lesson"), { height: 400 });
  await band(page, "canticle-choice", button("Te Deum"), { height: 420, above: 20 });
  await band(page, "office-hymn", main.locator("section[id^=hymn-]").first(), { height: 560 });
  await band(page, "creed-choice", rubric("Then shall be said the Apostles"), { height: 380 });
  await band(page, "office-reading", main.locator("#reading"), { height: 560 });
  await band(page, "office-saint", main.locator("#saint"), { to: h3("A Collect for Peace") });
  await band(page, "marian-anthem", main.locator("#marian-anthem"), { to: rubric("After the third Collect") });
  await band(page, "after-collects", rubric("After the third Collect"), { to: h3("A Prayer for the Clergy") });
  await band(page, "office-intercessions", h3("A Prayer for all Conditions of Men"), { to: h3("A Prayer of St. Chrysostom") });
  await close(page);
});

shot("office-proper-collect", async () => {
  // A weekday in Advent whose saint has a collect of its own (the Conception, 8 December):
  // it is said first, followed by the week's collect (Advent II) and Advent I.
  const page = await open("/office/2026-12-08?o=mp");
  const main = page.locator("main");
  await band(page, "office-proper-collect", main.locator("#prayers"), {
    to: main.locator("h3", { hasText: "A Collect for Peace" }).first(),
  });
  await close(page);
});

shot("office-psalm-buttons", async () => {
  // Two psalms, each with its own reader.
  const page = await open(ADVENT);
  const main = page.locator("main");
  const second = main.locator("#psalms h4").nth(1);
  await band(page, "office-psalm-buttons", second, { height: 330, above: 120 });
  await close(page);
});

shot("office-litany", async () => {
  const page = await open("/office/2027-02-10?o=mp", { settings: { afterCollects: "litany" } });
  const main = page.locator("main");
  await band(page, "office-litany", main.locator("p.rubric", { hasText: "After the third Collect" }).first(), {
    height: 720,
  });
  await close(page);
});

shot("office-short", async () => {
  const page = await open("/office/2026-12-14?o=mp", { settings: { compactOffice: true } });
  await band(page, "office-short", page.locator("main"), { height: 900, above: 0 });
  await close(page);
});

shot("office-short-ep", async () => {
  // Ember Wednesday evening has a five-verse Second Lesson (Matthew 28:16-20), so the
  // one-lesson rubric, the lesson switcher, the lesson itself and Nunc dimittis fit in one band.
  const page = await open("/office/2026-12-16?o=ep", { settings: { compactOffice: true } });
  const main = page.locator("main");
  await band(page, "office-short-ep", main.locator("p.rubric", { hasText: "may omit one of the Lessons" }).first(), {
    to: main.locator("p.rubric", { hasText: "Then shall be said the Apostles" }).first(),
  });
  await close(page);
});

shot("office-easter", async () => {
  const page = await open("/office/2027-03-28?o=mp");
  await view(page, "office-easter");
  await close(page);
});

// ---- The kalendar ----

shot(["kalendar", "kalendar-dark"], async () => {
  for (const dark of [false, true]) {
    const page = await open(ADVENT, { dark });
    await page.getByRole("button", { name: /open the kalendar/ }).click();
    await page.getByRole("dialog").waitFor();
    await settle(page);
    await view(page, dark ? "kalendar-dark" : "kalendar");
    await close(page);
  }
});

// ---- The Bible ----

shot(["bible-lessons", "bible-lessons-dark"], async () => {
  for (const dark of [false, true]) {
    const page = await open("/bible?date=2026-12-13", { dark });
    await view(page, dark ? "bible-lessons-dark" : "bible-lessons");
    await close(page);
  }
});

shot("bible-browse", async () => {
  const page = await open("/bible/psa/23");
  await view(page, "bible-browse");
  await close(page);
});

// ---- The Hymnal ----

shot(["hymnal", "hymnal-dark"], async () => {
  for (const dark of [false, true]) {
    const page = await open("/hymnal", { dark });
    await view(page, dark ? "hymnal-dark" : "hymnal");
    await close(page);
  }
});

shot("hymn", async () => {
  const page = await open("/hymnal/63");
  await view(page, "hymn");
  await close(page);
});

// ---- The Rosary ----

shot(["rosary-anglican", "rosary-anglican-dark", "rosary-pre-trent", "rosary-trent"], async () => {
  // Each is moved on into its first week or decade, so that the beads are lit.
  for (const [name, path, dark, beads] of [
    ["rosary-anglican", "/rosary?form=anglican", false, 7],
    ["rosary-anglican-dark", "/rosary?form=anglican", true, 7],
    ["rosary-pre-trent", "/rosary?form=five-decade&set=joyful", false, 11],
    ["rosary-trent", "/rosary?form=trent&set=glorious", false, 11],
  ]) {
    const page = await open(path, { dark });
    await page.locator("canvas").waitFor({ timeout: 5000 }).catch(() => {});
    for (let i = 0; i < beads; i++) await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(800);
    await view(page, name);
    await close(page);
  }
});

// ---- Articles, Homilies, Confessions and Readings ----

shot(["articles", "homily", "confession", "reading"], async () => {
  for (const [name, path] of [
    ["articles", "/articles"],
    ["homily", "/homilies/1-03"],
    ["confession", "/confessions/heidelberg"],
    ["reading", "/readings/augustine-psalm-23"],
  ]) {
    const page = await open(path);
    await view(page, name);
    await close(page);
  }
});

shot("guide", async () => {
  const page = await open("/guide");
  await view(page, "guide");
  await close(page);
});

// ---- One word at a time ----

shot(["rsvp-parchment", "rsvp-night", "rsvp-lamp", "rsvp-phone"], async () => {
  for (const [name, theme, phone] of [
    ["rsvp-parchment", "parchment", false],
    ["rsvp-night", "night", false],
    ["rsvp-lamp", "lamp", false],
    ["rsvp-phone", "night", true],
  ]) {
    const page = await open(ADVENT, {
      settings: { rsvpTheme: theme },
      ...(phone ? { viewport: PHONE, phone: true } : {}),
    });
    await page.locator("#first-lesson").getByRole("button", { name: /RSVP/ }).first().click();
    await page.getByRole("dialog").waitFor();
    await settle(page);
    for (let i = 0; i < 7; i++) await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(300);
    await view(page, name);
    await close(page);
  }
});

// ---- Settings ----

shot(["settings", "settings-dark"], async () => {
  for (const dark of [false, true]) {
    const page = await open(ADVENT, { dark });
    await page.getByRole("button", { name: "Settings" }).first().click();
    await page.getByRole("dialog").waitFor();
    await settle(page);
    await view(page, dark ? "settings-dark" : "settings");
    await close(page);
  }
});

shot(["settings-lessons", "settings-optional", "settings-office", "settings-prayer-lists", "settings-appearance",
  "settings-offline", "settings-updates"], async () => {
  // A window tall enough that the whole panel shows without scrolling it.
  const page = await open(ADVENT, {
    viewport: { width: 1280, height: 4800 },
    settings: { officeReading: "both", intercessions: PRAYERS, thanksgivings: THANKS },
  });
  await page.getByRole("button", { name: "Settings" }).first().click();
  const sheet = page.getByRole("dialog");
  await sheet.waitFor();
  await settle(page);
  const row = (label) => sheet.locator("p.font-medium", { hasText: new RegExp(`^${label}$`) }).first();
  const kicker = (label) => sheet.locator("p.kicker", { hasText: new RegExp(`^${label}$`) }).first();
  const optional = sheet.locator("p", { hasText: /^Optional$/ }).first();
  const strip = async (name, from, to, { above = 18, end = 18 } = {}) => {
    const box = await sheet.boundingBox();
    const top = (await from.boundingBox()).y - above;
    const bottom = (await to.boundingBox()).y - end;
    await page.screenshot({ path: file(name), clip: { x: box.x, y: top, width: box.width, height: bottom - top } });
  };
  await strip("settings-lessons", row("Bible"), optional, { above: 14, end: 44 });
  await strip("settings-optional", optional, row("Office text"), { above: 32 });
  await strip("settings-office", row("Office text"), row("Prayer lists"));
  await strip("settings-prayer-lists", row("Prayer lists"), row("Appearance"));
  await strip("settings-appearance", row("Appearance"), sheet.locator("p.mt-6.text-xs").first());
  await strip("settings-offline", kicker("Offline"), kicker("Updates"));
  await strip("settings-updates", kicker("Updates"), sheet.getByRole("link", { name: "Open the first-time guide" }));
  await close(page);
});

// ----

const chosen = shots.filter((s) => s.names.some((n) => n.includes(ONLY)));
console.log(`Drawing into ${OUT}`);
try {
  for (const s of chosen) await s.draw();
} finally {
  await browser.close();
}
console.log(`${drawn} pictures.`);
