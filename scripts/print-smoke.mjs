/*
 * Print smoke test.
 *
 * Every page should print cleanly on white paper or save as a PDF without
 * menus, dark backgrounds, or split chrome, and the Office print sheet should
 * render multi-office two-column Prayer Book layouts cleanly.
 *
 *   npm run build && npm run serve  (in one terminal)
 *   npm run test:print
 */
import { chromium } from "playwright";

const BASE = process.env.SMOKE_URL ?? "http://localhost:4173";
const STORE = "daily-office-1928";
const failures = [];

function check(name, ok, detail = "") {
  console.log(`${ok ? "  ok  " : "  FAIL"} ${name}${detail ? ` — ${detail}` : ""}`);
  if (!ok) failures.push(name);
}

function parseRgb(color) {
  const match = color.match(/^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/);
  return match ? [Number(match[1]), Number(match[2]), Number(match[3])] : null;
}

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const page = await context.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));

try {
  // ---- a. Office in dark mode with rolled-up header ----
  await page.goto(`${BASE}/office/2026-12-27?o=mp`, { waitUntil: "networkidle" });
  await page.evaluate((key) => {
    const saved = JSON.parse(localStorage.getItem(key) ?? '{"state":{},"version":4}');
    saved.state = { ...(saved.state ?? {}), theme: "dark" };
    saved.version = saved.version ?? 4;
    localStorage.setItem(key, JSON.stringify(saved));
  }, STORE);

  await page.reload({ waitUntil: "networkidle" });
  await page.waitForFunction(
    () => document.documentElement.getAttribute("data-theme") === "dark",
    null,
    { timeout: 10000 },
  );
  check("dark theme is active before printing", true);

  await page.waitForFunction(
    () => {
      const main = document.querySelector("main");
      const psalms = document.querySelector("#psalms");
      const first = document.querySelector("#first-lesson");
      return (
        (main?.innerText.trim().length ?? 0) > 1000 &&
        (psalms?.innerText.trim().length ?? 0) > 100 &&
        (first?.innerText.trim().length ?? 0) > 100
      );
    },
    null,
    { timeout: 15000 },
  );
  const loadedChars = (await page.locator("main").innerText()).trim().length;
  check("Office Psalms and First Lesson loaded", loadedChars > 1000, `${loadedChars} chars`);

  await page.locator('button[aria-label="Hide options"]').click();
  await page.locator('button[aria-label="Show options"]').waitFor({ timeout: 5000 });
  check("Office header rolled up on screen", true);

  // ---- b. Native print media on dark-mode rolled-up Office ----
  await page.emulateMedia({ media: "print" });

  const officeMainCount = await page.locator("main").count();
  check(
    "Office has exactly one <main> in print",
    officeMainCount === 1,
    `count=${officeMainCount}`,
  );

  const navDisplay = await page
    .locator('nav[aria-label="Sections"]')
    .evaluate((el) => getComputedStyle(el).display);
  check("AppNav is hidden in print", navDisplay === "none", navDisplay);

  const headerPosition = await page
    .locator("header")
    .first()
    .evaluate((el) => getComputedStyle(el).position);
  check("Office header is static in print", headerPosition === "static", headerPosition);

  const rootStyle = await page.locator(".paper-bg").evaluate((el) => {
    const s = getComputedStyle(el);
    return {
      paddingLeft: s.paddingLeft,
      backgroundImage: s.backgroundImage,
      backgroundColor: s.backgroundColor,
    };
  });
  check(
    "root wrapper removes left nav padding in print",
    rootStyle.paddingLeft === "0px",
    rootStyle.paddingLeft,
  );
  check(
    "paper background resets to plain white in print",
    rootStyle.backgroundImage === "none" && rootStyle.backgroundColor === "rgb(255, 255, 255)",
    `${rootStyle.backgroundColor}, image=${rootStyle.backgroundImage}`,
  );

  const mainColor = await page
    .locator("main")
    .first()
    .evaluate((el) => getComputedStyle(el).color);
  const mainRgb = parseRgb(mainColor);
  check(
    "main text prints in dark ink even from dark theme",
    mainRgb !== null && mainRgb.every((ch) => ch < 80),
    mainColor,
  );

  const interactive = await page
    .locator("main")
    .first()
    .evaluate((main) => {
      const isHidden = (el) =>
        getComputedStyle(el).display === "none" || el.offsetParent === null;
      const rsvps = [...main.querySelectorAll("button")].filter(
        (btn) => btn.textContent?.trim() === "RSVP",
      );
      const choices = [...main.querySelectorAll('[role="group"]')];
      return {
        rsvpTotal: rsvps.length,
        rsvpVisible: rsvps.filter((el) => !isHidden(el)).length,
        choiceTotal: choices.length,
        choiceVisible: choices.filter((el) => !isHidden(el)).length,
      };
    });
  check(
    "every RSVP launch button is hidden in print",
    interactive.rsvpTotal > 0 && interactive.rsvpVisible === 0,
    `${interactive.rsvpTotal - interactive.rsvpVisible}/${interactive.rsvpTotal} hidden`,
  );
  check(
    "every choice picker is hidden in print",
    interactive.choiceTotal > 0 && interactive.choiceVisible === 0,
    `${interactive.choiceTotal - interactive.choiceVisible}/${interactive.choiceTotal} hidden`,
  );

  const headerText = (await page.locator("header").first().innerText()).trim();
  check(
    "rolled-up Office header preserves the date in print",
    headerText.includes("December 27, 2026"),
    headerText.replace(/\s+/g, " "),
  );

  // ---- c. Custom Office print job: Full day, Two-column, Black & white ----
  await page.emulateMedia({ media: "screen" });
  await page.evaluate(() => {
    window.__printCalled = 0;
    window.print = () => {
      window.__printCalled += 1;
    };
  });

  await page.locator('button[aria-label="Print the office"]').click();
  const dialog = page.locator('[role="dialog"]');
  await dialog.waitFor({ state: "visible", timeout: 5000 });
  await dialog.getByRole("button", { name: "Full day", exact: true }).click();
  await dialog.getByRole("button", { name: "Two-column", exact: true }).click();
  await dialog.getByRole("button", { name: "Black & white", exact: true }).click();
  await dialog.getByTestId("office-print-submit").click();

  await page.waitForFunction(
    () => document.documentElement.dataset.printJob === "active" && window.__printCalled >= 1,
    null,
    { timeout: 15000 },
  );
  check("custom Office print job activates and calls window.print()", true);

  // ---- d. Verify two-column B&W full-day print output and PDF generation ----
  await page.emulateMedia({ media: "print" });

  const printAttrs = await page.evaluate(() => ({
    layout: document.documentElement.dataset.printLayout,
    ink: document.documentElement.dataset.printInk,
  }));
  check(
    "print job sets two-column and black & white attributes",
    printAttrs.layout === "two-column" && printAttrs.ink === "bw",
    `layout=${printAttrs.layout}, ink=${printAttrs.ink}`,
  );

  const printDoc = page.getByTestId("office-print-document");
  const printDocDisplay = await printDoc.evaluate((el) => getComputedStyle(el).display);
  const screenShellDisplay = await page
    .locator(".office-screen-shell")
    .evaluate((el) => getComputedStyle(el).display);
  check(
    "print document shows and screen shell hides during print job",
    printDocDisplay !== "none" && screenShellDisplay === "none",
    `doc=${printDocDisplay}, shell=${screenShellDisplay}`,
  );

  const entryTexts = await printDoc
    .locator(".office-print-entry")
    .evaluateAll((els) => els.map((el) => el.innerText.trim()));
  const totalChars = entryTexts.reduce((sum, text) => sum + text.length, 0);
  const combinedText = entryTexts.join("\n");
  check(
    "full-day print document contains Morning and Evening Prayer",
    entryTexts.length === 2 &&
      entryTexts.every((text) => text.length > 500) &&
      /morning prayer/i.test(combinedText) &&
      /evening prayer/i.test(combinedText) &&
      totalChars > 3000,
    `entries=${entryTexts.length}, ${totalChars} chars`,
  );

  const colCounts = await printDoc
    .locator(".office-print-body")
    .evaluateAll((els) => els.map((el) => getComputedStyle(el).columnCount));
  check(
    "two-column layout sets column-count: 2 on office-print-body",
    colCounts.length === 2 && colCounts.every((c) => c === "2"),
    colCounts.join(", "),
  );

  const rubricColor = await printDoc
    .locator(".rubric")
    .first()
    .evaluate((el) => getComputedStyle(el).color);
  const rubricRgb = parseRgb(rubricColor);
  check(
    "black & white ink prints rubrics in monochrome dark ink",
    rubricRgb !== null &&
      rubricRgb[0] === rubricRgb[1] &&
      rubricRgb[1] === rubricRgb[2] &&
      rubricRgb[0] < 60,
    rubricColor,
  );

  const jobMainCount = await page.locator("main").count();
  check(
    "custom print job preserves single-<main> invariant",
    jobMainCount === 1,
    `count=${jobMainCount}`,
  );

  const pdf = await page.pdf({ format: "Letter" });
  const pdfHeader = pdf.subarray(0, 5).toString("ascii");
  check(
    "page.pdf() generates a non-trivial Letter PDF",
    pdfHeader === "%PDF-" && pdf.length > 10000,
    `${pdfHeader}, ${pdf.length} bytes`,
  );

  await page.evaluate(() => {
    window.dispatchEvent(new Event("afterprint"));
  });
  const cleanedUp = await page
    .waitForFunction(
      () =>
        !document.documentElement.hasAttribute("data-print-job") &&
        document.querySelector('[data-testid="office-print-document"]') === null,
      null,
      { timeout: 5000 },
    )
    .then(() => true)
    .catch(() => false);
  const afterCleanup = await page.evaluate(() => ({
    printJob: document.documentElement.getAttribute("data-print-job"),
    docs: document.querySelectorAll('[data-testid="office-print-document"]').length,
  }));
  check(
    "afterprint clears data-print-job and unmounts print document",
    cleanedUp,
    `data-print-job=${afterCleanup.printJob}, docs=${afterCleanup.docs}`,
  );

  // ---- d2. Multi-day Office print job with Litany on Sun, Wed & Fri ----
  await page.emulateMedia({ media: "screen" });
  const priorPrintCalls = await page.evaluate(() => window.__printCalled);

  await page.locator('button[aria-label="Print the office"]').click();
  await dialog.waitFor({ state: "visible", timeout: 5000 });
  await dialog.getByRole("button", { name: "Multi-day", exact: true }).click();
  await dialog.getByRole("button", { name: "3 days", exact: true }).click();
  await dialog
    .getByRole("group", { name: "Include the Litany" })
    .getByRole("button", { name: "Sun, Wed & Fri", exact: true })
    .click();
  await dialog.getByTestId("office-print-submit").click();

  await page.waitForFunction(
    (prev) =>
      document.documentElement.dataset.printJob === "active" &&
      window.__printCalled > prev &&
      document.querySelector('[data-testid="office-print-document"]') !== null,
    priorPrintCalls,
    { timeout: 20000 },
  );
  check("multi-day Litany print job activates and calls window.print()", true);

  await page.emulateMedia({ media: "print" });

  const multiDayEntries = await printDoc
    .locator(".office-print-entry")
    .evaluateAll((els) =>
      els.map((el) => ({
        text: el.innerText.trim(),
        headings: [...el.querySelectorAll("h3")].map((h) => h.textContent?.trim() ?? ""),
      })),
    );
  check(
    "multi-day 3-day range prints all 6 offices",
    multiDayEntries.length === 6 && multiDayEntries.every((entry) => entry.text.length > 500),
    `entries=${multiDayEntries.length}`,
  );

  const sundayMp = multiDayEntries[0];
  const hasLitanyHeading = sundayMp?.headings.includes("The Litany") ?? false;
  const hasLitanyResponse = sundayMp?.text.includes("Good Lord, deliver us.") ?? false;
  check(
    "Sunday Morning Prayer entry includes The Litany",
    hasLitanyHeading && hasLitanyResponse,
    `litanyHeading=${hasLitanyHeading}, response=${hasLitanyResponse}`,
  );

  const nonLitanyEntries = multiDayEntries.slice(1);
  check(
    "non-Litany entries in multi-day range omit The Litany",
    nonLitanyEntries.length === 5 &&
      nonLitanyEntries.every(
        (entry) =>
          !entry.headings.includes("The Litany") &&
          !entry.text.includes("or General Supplication") &&
          !entry.text.includes("Good Lord, deliver us."),
      ),
    `checked=${nonLitanyEntries.length}`,
  );

  const storedAfterCollects = await page.evaluate((key) => {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw)?.state?.afterCollects ?? null;
  }, STORE);
  check(
    "print Litany option does not mutate saved afterCollects setting",
    storedAfterCollects !== "litany" && storedAfterCollects !== "both",
    `afterCollects=${String(storedAfterCollects)}`,
  );

  await page.evaluate(() => {
    window.dispatchEvent(new Event("afterprint"));
  });
  const multiDayCleanedUp = await page
    .waitForFunction(
      () =>
        !document.documentElement.hasAttribute("data-print-job") &&
        document.querySelector('[data-testid="office-print-document"]') === null,
      null,
      { timeout: 5000 },
    )
    .then(() => true)
    .catch(() => false);
  const afterMultiDayCleanup = await page.evaluate(() => ({
    printJob: document.documentElement.getAttribute("data-print-job"),
    docs: document.querySelectorAll('[data-testid="office-print-document"]').length,
  }));
  check(
    "afterprint clears multi-day Litany print job and unmounts print document",
    multiDayCleanedUp,
    `data-print-job=${afterMultiDayCleanup.printJob}, docs=${afterMultiDayCleanup.docs}`,
  );

  // ---- d3. Occasional Prayers in native print and custom OfficePrintDocument ----
  await page.emulateMedia({ media: "screen" });
  await page.evaluate((key) => {
    const saved = JSON.parse(localStorage.getItem(key) ?? '{"state":{},"version":4}');
    saved.state = {
      ...(saved.state ?? {}),
      prayerBook: "1928",
      afterCollects: "prayers",
    };
    saved.version = saved.version ?? 4;
    localStorage.setItem(key, JSON.stringify(saved));
  }, STORE);

  await page.goto(`${BASE}/office/2026-12-28?o=mp`, { waitUntil: "networkidle" });
  const prayersPicker = page.getByTestId("occasional-picker-prayers");
  const prayersToggle = page.getByTestId("occasional-picker-toggle-prayers");
  await prayersToggle.waitFor({ state: "visible", timeout: 10000 });
  await prayersToggle.click();

  await prayersPicker.getByLabel("For Rain").check();
  const occasionalPrayersSection = page.locator("main #occasional-prayers");
  await occasionalPrayersSection.waitFor({ state: "visible", timeout: 5000 });
  const occasionalScreenHeadings = await occasionalPrayersSection.locator("h3").allTextContents();
  const occasionalScreenText = (await occasionalPrayersSection.innerText()).trim();
  check(
    "checked For Rain occasional prayer appears inside #occasional-prayers",
    occasionalScreenHeadings.some((h) => h.trim() === "For Rain") &&
      occasionalScreenText.includes("moderate rain and showers"),
    `headings=${occasionalScreenHeadings.map((h) => h.trim()).join(", ")}`,
  );

  await page.emulateMedia({ media: "print" });
  const pickerPrintDisplay = await prayersPicker.evaluate((el) => getComputedStyle(el).display);
  const occasionalPrintDisplay = await occasionalPrayersSection.evaluate(
    (el) => getComputedStyle(el).display,
  );
  const occasionalPrintText = (await occasionalPrayersSection.innerText()).trim();
  check(
    "native print hides occasional picker while keeping checked prayer visible",
    pickerPrintDisplay === "none" &&
      occasionalPrintDisplay !== "none" &&
      occasionalPrintText.includes("For Rain") &&
      occasionalPrintText.includes("moderate rain and showers"),
    `picker=${pickerPrintDisplay}, section=${occasionalPrintDisplay}`,
  );

  await page.emulateMedia({ media: "screen" });
  await page.evaluate(() => {
    window.__printCalled = 0;
    window.print = () => {
      window.__printCalled += 1;
    };
  });

  await page.locator('button[aria-label="Print the office"]').click();
  await dialog.waitFor({ state: "visible", timeout: 5000 });
  const occDialogText = (await dialog.innerText()).trim();
  const occSummaryLine =
    occDialogText.split("\n").find((line) => line.includes("1 office")) ??
    occDialogText.replace(/\s+/g, " ").slice(0, 160);
  check(
    "Print sheet summary includes 1 additional prayer",
    occDialogText.includes("1 additional prayer"),
    occSummaryLine.trim(),
  );

  await dialog.getByTestId("office-print-submit").click();
  await page.waitForFunction(
    () =>
      document.documentElement.dataset.printJob === "active" &&
      window.__printCalled >= 1 &&
      document.querySelector(".office-print-document") !== null,
    null,
    { timeout: 15000 },
  );
  check("custom Office print job with occasional prayer activates and calls window.print()", true);

  await page.emulateMedia({ media: "print" });
  const occPrintDoc = page.locator(".office-print-document");
  const occPrintText = (await occPrintDoc.innerText()).trim();
  const occPickerCount = await occPrintDoc.locator('[data-testid^="occasional-picker"]').count();
  const occHasHeading = occPrintText.includes("For Rain");
  const occHasBody = occPrintText.includes("moderate rain and showers");
  check(
    "custom print document includes For Rain prayer and zero occasional pickers",
    occHasHeading && occHasBody && occPickerCount === 0,
    `hasHeading=${occHasHeading}, hasBody=${occHasBody}, pickers=${occPickerCount}`,
  );

  await page.evaluate(() => {
    window.dispatchEvent(new Event("afterprint"));
  });
  const occCleanedUp = await page
    .waitForFunction(
      () =>
        !document.documentElement.hasAttribute("data-print-job") &&
        document.querySelector('[data-testid="office-print-document"]') === null,
      null,
      { timeout: 5000 },
    )
    .then(() => true)
    .catch(() => false);
  const afterOccCleanup = await page.evaluate(() => ({
    printJob: document.documentElement.getAttribute("data-print-job"),
    docs: document.querySelectorAll('[data-testid="office-print-document"]').length,
  }));
  check(
    "afterprint clears occasional-prayer print job and unmounts print document",
    occCleanedUp,
    `data-print-job=${afterOccCleanup.printJob}, docs=${afterOccCleanup.docs}`,
  );

  // ---- e. Additional reading themes still print white with dark ink ----
  for (const theme of ["mint", "midnight"]) {
    await page.emulateMedia({ media: "screen" });
    await page.evaluate(
      ({ key, nextTheme }) => {
        const saved = JSON.parse(localStorage.getItem(key) ?? '{"state":{},"version":4}');
        saved.state = { ...(saved.state ?? {}), theme: nextTheme };
        saved.version = saved.version ?? 4;
        localStorage.setItem(key, JSON.stringify(saved));
      },
      { key: STORE, nextTheme: theme },
    );
    await page.reload({ waitUntil: "networkidle" });
    await page.waitForFunction(
      (expected) => document.documentElement.getAttribute("data-theme") === expected,
      theme,
      { timeout: 10000 },
    );
    await page.waitForSelector("main", { timeout: 10000 });

    await page.emulateMedia({ media: "print" });
    const { backgroundImage, backgroundColor, color } = await page.evaluate(() => {
      const bg = getComputedStyle(document.querySelector(".paper-bg"));
      const ink = getComputedStyle(document.querySelector("main"));
      return {
        backgroundImage: bg.backgroundImage,
        backgroundColor: bg.backgroundColor,
        color: ink.color,
      };
    });
    const inkRgb = parseRgb(color);
    check(
      `${theme} theme prints on white paper with dark ink`,
      backgroundImage === "none" &&
        backgroundColor === "rgb(255, 255, 255)" &&
        inkRgb !== null &&
        inkRgb.every((ch) => ch < 80),
      `${backgroundColor}, image=${backgroundImage}, ink=${color}`,
    );
  }

  // ---- f. Secondary routes under print media ----
  for (const path of ["/bible/gen/1", "/bible/", "/hymnal/1", "/articles", "/guide", "/rosary"]) {
    await page.emulateMedia({ media: "screen" });
    await page.goto(`${BASE}${path}`, { waitUntil: "networkidle" });
    await page.waitForSelector("main", { timeout: 10000 });
    await page.emulateMedia({ media: "print" });

    const count = await page.locator("main").count();
    check(`${path} has exactly one <main> in print`, count === 1, `count=${count}`);

    if (path === "/rosary") {
      const sheet = page.getByTestId("rosary-print-sheet");
      const sheetDisplay = await sheet.evaluate((el) => getComputedStyle(el).display);
      const sheetText = (await sheet.innerText()).trim();
      const dockDisplay = await page
        .locator(".rosary-dock")
        .evaluate((el) => getComputedStyle(el).display);
      check(
        "/rosary shows RosaryPrintSheet with prayer text in print",
        sheetDisplay !== "none" && sheetText.length > 300,
        `display=${sheetDisplay}, ${sheetText.length} chars`,
      );
      check("/rosary hides .rosary-dock in print", dockDisplay === "none", dockDisplay);
    }
  }

  // ---- g. Zero uncaught page errors throughout ----
  check("no uncaught page errors", errors.length === 0, errors.join("; "));
} catch (e) {
  check("print smoke run finished", false, e.message.split("\n")[0]);
} finally {
  await browser.close();
}

console.log();
if (failures.length) {
  console.error(`${failures.length} print check(s) failed: ${failures.join(", ")}`);
  process.exit(1);
}
console.log("all print checks passed");
