import assert from "node:assert/strict";
import { test } from "node:test";
import { liturgicalDay } from "./calendar.ts";
import {
  buildMonthGrid,
  buildYearOverview,
  dayTitleForKalendar,
  LITURGICAL_COLORS,
  liturgicalColorLabel,
  liturgicalColorsFor,
  MONTH_ABBR,
  MONTH_NAMES,
  notableDaysInMonth,
  notableMonthLabel,
  observanceForDay,
  YEAR_MAX,
  YEAR_MIN,
} from "./kalendar-grid.ts";

const on = (y: number, m: number, d: number) => new Date(y, m - 1, d);

test("liturgical color keys, bounds, and labels cover all six colors for 1928 and 1662", () => {
  assert.equal(YEAR_MIN, 1900);
  assert.equal(YEAR_MAX, 2100);
  const expectedIds = ["white", "red", "violet", "green", "rose", "black"];
  const colors1928 = liturgicalColorsFor("1928");
  const colors1662 = liturgicalColorsFor("1662");

  assert.equal(liturgicalColorsFor(), LITURGICAL_COLORS);
  assert.equal(colors1928, LITURGICAL_COLORS);
  assert.notEqual(colors1662, LITURGICAL_COLORS);

  for (const palette of [LITURGICAL_COLORS, colors1928, colors1662]) {
    assert.deepEqual(palette.map((c) => c.id), expectedIds);
    for (const entry of palette) {
      assert.equal(liturgicalColorLabel(entry.id), entry.label);
      assert.ok(entry.meaning.length > 0);
      assert.doesNotMatch(entry.label, /ordinary time/i);
      assert.doesNotMatch(entry.meaning, /ordinary time/i);
    }
  }

  const violet1928 = colors1928.find((c) => c.id === "violet")!;
  const violet1662 = colors1662.find((c) => c.id === "violet")!;
  assert.doesNotMatch(violet1928.meaning, /Whitsun Eve/);
  assert.match(violet1662.meaning, /Whitsun Eve/);

  for (const id of ["white", "red", "green", "rose", "black"] as const) {
    assert.deepEqual(colors1662.find((c) => c.id === id), colors1928.find((c) => c.id === id));
  }
});

test("MONTH_NAMES, MONTH_ABBR, and notableMonthLabel cover all twelve months", () => {
  assert.deepEqual([...MONTH_NAMES], [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ]);

  const expectedAbbr = [
    "Jan.",
    "Feb.",
    "Mar.",
    "Apr.",
    "May",
    "June",
    "July",
    "Aug.",
    "Sept.",
    "Oct.",
    "Nov.",
    "Dec.",
  ];
  assert.deepEqual([...MONTH_ABBR], expectedAbbr);

  for (let month = 0; month < 12; month += 1) {
    assert.equal(notableMonthLabel(month), expectedAbbr[month]);
  }
  assert.equal(notableMonthLabel(11), "Dec.");
  assert.equal(notableMonthLabel(4), "May");
  assert.equal(notableMonthLabel(5), "June");
  assert.equal(notableMonthLabel(6), "July");
  for (const month of [4, 5, 6]) {
    assert.equal(notableMonthLabel(month).endsWith("."), false);
  }
  assert.equal(notableMonthLabel(-1), "");
  assert.equal(notableMonthLabel(12), "");
});

test("buildMonthGrid produces 35 or 42 Sunday-first cells across leap, non-leap, and 6-row months", () => {
  // Leap February 2024 (starts Thu, 29 days -> 35 cells: Jan 28..Mar 2).
  const feb2024 = buildMonthGrid({
    year: 2024,
    month: 1,
    selectedIso: "2024-02-29",
    todayIso: "2024-02-14",
    prayerBook: "1928",
    showDevotional: true,
  });
  assert.equal(feb2024.length, 35);
  assert.equal(feb2024[0]!.iso, "2024-01-28");
  assert.equal(feb2024[0]!.date.getDay(), 0);
  assert.equal(feb2024[0]!.inMonth, false);
  assert.equal(feb2024[feb2024.length - 1]!.iso, "2024-03-02");
  assert.equal(feb2024[feb2024.length - 1]!.date.getDay(), 6);
  const inMonth2024 = feb2024.filter((c) => c.inMonth);
  assert.equal(inMonth2024.length, 29);
  assert.equal(inMonth2024[28]!.iso, "2024-02-29");
  assert.equal(inMonth2024[28]!.isSelected, true);
  assert.equal(inMonth2024[13]!.isToday, true);

  // Non-leap February 2026 starting on Sunday (28 days -> padded to 35 cells: Feb 1..Mar 7).
  const feb2026 = buildMonthGrid({
    year: 2026,
    month: 1,
    selectedIso: "2026-02-01",
    todayIso: "2026-02-01",
    prayerBook: "1928",
    showDevotional: false,
  });
  assert.equal(feb2026.length, 35);
  assert.equal(feb2026[0]!.iso, "2026-02-01");
  assert.equal(feb2026[0]!.inMonth, true);
  assert.equal(feb2026.filter((c) => c.inMonth).length, 28);
  assert.equal(feb2026[34]!.iso, "2026-03-07");
  assert.equal(feb2026[34]!.inMonth, false);

  // 6-row month: August 2026 (starts Sat, 31 days -> 42 cells: Jul 26..Sep 5).
  const aug2026 = buildMonthGrid({
    year: 2026,
    month: 7,
    selectedIso: "2026-08-06",
    todayIso: "2026-08-01",
    prayerBook: "1928",
    showDevotional: false,
  });
  assert.equal(aug2026.length, 42);
  assert.equal(aug2026[0]!.iso, "2026-07-26");
  assert.equal(aug2026[41]!.iso, "2026-09-05");
  const transfig = aug2026.find((c) => c.iso === "2026-08-06")!;
  assert.equal(transfig.isRedLetter, true);
  assert.equal(transfig.liturgical.color, "white");
  assert.equal(transfig.title, "The Transfiguration");

  // Year boundary: January 2027 (starts Fri, 31 days -> 42 cells: Dec 27, 2026..Feb 6, 2027).
  const jan2027 = buildMonthGrid({
    year: 2027,
    month: 0,
    selectedIso: "2027-01-06",
    todayIso: "2027-01-06",
    prayerBook: "1928",
    showDevotional: false,
  });
  assert.equal(jan2027.length, 42);
  assert.equal(jan2027[0]!.iso, "2026-12-27");
  assert.equal(jan2027[0]!.inMonth, false);
  assert.equal(jan2027[41]!.iso, "2027-02-06");
  assert.equal(jan2027[41]!.inMonth, false);
});

test("buildMonthGrid hides devotional saints when showDevotional is false and names ordinary Sundays", () => {
  const withoutDevotion = buildMonthGrid({
    year: 2026,
    month: 10, // November
    selectedIso: "2026-11-08",
    todayIso: "2026-11-01",
    prayerBook: "1928",
    showDevotional: false,
  });
  assert.ok(withoutDevotion.every((c) => c.devotion === null));
  // Ordinary Sunday (Nov 8, 2026) carries its Sunday title, never "Feria" or a weekday label.
  const sunNov8 = withoutDevotion.find((c) => c.iso === "2026-11-08")!;
  assert.equal(sunNov8.title, "The Twenty-third Sunday after Trinity");
  assert.equal(sunNov8.isRedLetter, false);

  const withDevotion = buildMonthGrid({
    year: 2026,
    month: 10,
    selectedIso: "2026-11-08",
    todayIso: "2026-11-01",
    prayerBook: "1928",
    showDevotional: true,
  });
  const martin = withDevotion.find((c) => c.iso === "2026-11-11")!;
  assert.equal(martin.devotion?.name, "Martin, Bishop");
});

test("buildYearOverview covers 365/366 days and reflects 1928 vs 1662 liturgical color differences", () => {
  const y2026 = buildYearOverview({
    year: 2026,
    selectedIso: "2026-08-06",
    todayIso: "2026-11-01",
    prayerBook: "1928",
  });
  assert.equal(y2026.length, 12);
  assert.equal(y2026[0]!.name, "January");
  assert.equal(y2026[0]!.shortName, "Jan");
  assert.equal(y2026[11]!.name, "December");
  assert.equal(y2026[11]!.shortName, "Dec");
  assert.equal(
    y2026.reduce((sum, m) => sum + m.days.length, 0),
    365,
  );
  // Feb 2026 starts on Sunday -> leadingBlanks === 0.
  assert.equal(y2026[1]!.leadingBlanks, 0);
  // Aug 2026 starts on Saturday -> leadingBlanks === 6.
  assert.equal(y2026[7]!.leadingBlanks, 6);

  const y2024 = buildYearOverview({
    year: 2024,
    selectedIso: "2024-02-29",
    todayIso: "2024-02-29",
    prayerBook: "1928",
  });
  assert.equal(
    y2024.reduce((sum, m) => sum + m.days.length, 0),
    366,
  );

  // Compare 1928 vs 1662 colors across 2026 (Jul 4, Transfiguration, Sunday All Saints & Octave, Thanksgiving).
  const y2026Classic = buildYearOverview({
    year: 2026,
    selectedIso: "2026-08-06",
    todayIso: "2026-11-01",
    prayerBook: "1662",
  });
  const dayIn = (ov: typeof y2026, month: number, day: number) => ov[month]!.days[day - 1]!;
  // July 4, 2026 (Sat): white in 1928, green in 1662.
  assert.equal(dayIn(y2026, 6, 4).color, "white");
  assert.equal(dayIn(y2026Classic, 6, 4).color, "green");
  // Aug 6, 2026 (Transfiguration): white/red-letter in 1928, green/non-red-letter in 1662.
  assert.equal(dayIn(y2026, 7, 6).color, "white");
  assert.equal(dayIn(y2026, 7, 6).isRedLetter, true);
  assert.equal(dayIn(y2026, 7, 6).isSelected, true);
  assert.equal(dayIn(y2026Classic, 7, 6).color, "green");
  assert.equal(dayIn(y2026Classic, 7, 6).isRedLetter, false);
  // Nov 1, 2026 (Sunday All Saints): white in 1928, green in 1662.
  assert.equal(dayIn(y2026, 10, 1).color, "white");
  assert.equal(dayIn(y2026, 10, 1).isToday, true);
  assert.equal(dayIn(y2026Classic, 10, 1).color, "green");
  // Nov 2, 2026 (All Saints Octave Mon): white in 1928, green in 1662.
  assert.equal(dayIn(y2026, 10, 2).color, "white");
  assert.equal(dayIn(y2026Classic, 10, 2).color, "green");
  // Nov 26, 2026 (Thanksgiving): white in 1928, green in 1662.
  assert.equal(dayIn(y2026, 10, 26).color, "white");
  assert.equal(dayIn(y2026Classic, 10, 26).color, "green");
});

test("dayTitleForKalendar and observanceForDay name feasts, special days, and seasonal ferias cleanly", () => {
  // Named days across both books.
  assert.equal(dayTitleForKalendar(liturgicalDay(on(2026, 11, 29))), "The First Sunday in Advent");
  assert.equal(dayTitleForKalendar(liturgicalDay(on(2026, 11, 30))), "St. Andrew the Apostle");
  assert.equal(dayTitleForKalendar(liturgicalDay(on(2027, 2, 10))), "Ash Wednesday");
  assert.equal(dayTitleForKalendar(liturgicalDay(on(2027, 3, 22))), "Monday before Easter");
  assert.equal(dayTitleForKalendar(liturgicalDay(on(2027, 3, 25))), "Maundy Thursday");
  assert.equal(dayTitleForKalendar(liturgicalDay(on(2027, 3, 26))), "Good Friday");
  assert.equal(dayTitleForKalendar(liturgicalDay(on(2027, 3, 27))), "Easter Even");
  assert.equal(dayTitleForKalendar(liturgicalDay(on(2027, 3, 29))), "Monday in Easter Week");
  assert.equal(dayTitleForKalendar(liturgicalDay(on(2027, 3, 30))), "Tuesday in Easter Week");
  assert.equal(dayTitleForKalendar(liturgicalDay(on(2027, 5, 6))), "Ascension Day");
  assert.equal(dayTitleForKalendar(liturgicalDay(on(2027, 5, 17))), "Monday in Whitsun Week");
  assert.equal(dayTitleForKalendar(liturgicalDay(on(2027, 5, 18))), "Tuesday in Whitsun Week");
  assert.equal(dayTitleForKalendar(liturgicalDay(on(2026, 11, 26))), "Thanksgiving Day");
  assert.equal(dayTitleForKalendar(liturgicalDay(on(2026, 7, 4))), "Independence Day");
  assert.equal(
    dayTitleForKalendar(liturgicalDay(on(2027, 7, 4))),
    "The Sixth Sunday after Trinity",
  );
  // 1662 Holy Week and Easter/Whitsun Mon–Tue still keep their proper titles.
  assert.equal(dayTitleForKalendar(liturgicalDay(on(2027, 3, 25), "1662")), "Maundy Thursday");
  assert.equal(dayTitleForKalendar(liturgicalDay(on(2027, 3, 29), "1662")), "Monday in Easter Week");
  assert.equal(dayTitleForKalendar(liturgicalDay(on(2026, 7, 4), "1662")), "Weekday after Trinity");

  // Seasonal ferias across all non-Holy-Week seasons.
  assert.equal(dayTitleForKalendar(liturgicalDay(on(2026, 12, 2))), "Weekday in Advent");
  assert.equal(dayTitleForKalendar(liturgicalDay(on(2026, 12, 30))), "Weekday in Christmastide");
  assert.equal(dayTitleForKalendar(liturgicalDay(on(2027, 1, 14))), "Weekday after the Epiphany");
  assert.equal(dayTitleForKalendar(liturgicalDay(on(2027, 1, 26))), "Weekday in Pre-Lent");
  assert.equal(dayTitleForKalendar(liturgicalDay(on(2027, 2, 11))), "Weekday in Lent");
  assert.equal(dayTitleForKalendar(liturgicalDay(on(2027, 3, 31))), "Weekday in Eastertide");
  assert.equal(dayTitleForKalendar(liturgicalDay(on(2027, 5, 7))), "Weekday in Eastertide");
  assert.equal(dayTitleForKalendar(liturgicalDay(on(2027, 5, 20))), "Weekday in Whitsun Week");
  assert.equal(dayTitleForKalendar(liturgicalDay(on(2026, 6, 2))), "Weekday after Trinity");

  // Observance priority: Ember Day > Rogation Day > Fast > null.
  assert.equal(observanceForDay(liturgicalDay(on(2027, 2, 17))), "Ember Day");
  assert.equal(observanceForDay(liturgicalDay(on(2027, 5, 3))), "Rogation Day");
  assert.equal(observanceForDay(liturgicalDay(on(2027, 5, 3), "1662")), "Rogation Day");
  assert.equal(observanceForDay(liturgicalDay(on(2027, 2, 10))), "Fast");
  assert.equal(observanceForDay(liturgicalDay(on(2026, 12, 2))), null);
});

test("notableDaysInMonth filters accurately by Prayer Book and showDevotional flag", () => {
  // November 2026 without devotional saints: 1928 includes Thanksgiving (26), 1662 omits it.
  const nov1928 = notableDaysInMonth({
    year: 2026,
    month: 10,
    selectedIso: "2026-11-01",
    todayIso: "2026-11-01",
    prayerBook: "1928",
    showDevotional: false,
  });
  assert.deepEqual(
    nov1928.map((c) => c.day),
    [1, 8, 15, 22, 26, 29, 30],
  );

  const nov1662 = notableDaysInMonth({
    year: 2026,
    month: 10,
    selectedIso: "2026-11-01",
    todayIso: "2026-11-01",
    prayerBook: "1662",
    showDevotional: false,
  });
  assert.deepEqual(
    nov1662.map((c) => c.day),
    [1, 8, 15, 22, 29, 30],
  );

  // Turning showDevotional on adds the November devotional saints.
  const novDev = notableDaysInMonth({
    year: 2026,
    month: 10,
    selectedIso: "2026-11-01",
    todayIso: "2026-11-01",
    prayerBook: "1928",
    showDevotional: true,
  });
  assert.deepEqual(
    novDev.map((c) => c.day),
    [1, 6, 8, 11, 13, 15, 17, 20, 21, 22, 23, 25, 26, 29, 30],
  );

  // May 2027 without devotional saints: Philip & James, Sundays, Rogation (3–5), Ascension (6), Whit Mon–Tue (17–18), Whit Ember (19, 21, 22).
  const may2027 = notableDaysInMonth({
    year: 2027,
    month: 4,
    selectedIso: "2027-05-06",
    todayIso: "2027-05-06",
    prayerBook: "1928",
    showDevotional: false,
  });
  assert.deepEqual(
    may2027.map((c) => c.day),
    [1, 2, 3, 4, 5, 6, 9, 16, 17, 18, 19, 21, 22, 23, 30],
  );

  // March 2027 without devotional saints: Lent IV & V, all 7 days of Holy Week, Easter Day & Mon–Tue (excludes Wed Mar 31).
  const mar2027 = notableDaysInMonth({
    year: 2027,
    month: 2,
    selectedIso: "2027-03-28",
    todayIso: "2027-03-28",
    prayerBook: "1928",
    showDevotional: false,
  });
  assert.deepEqual(
    mar2027.map((c) => c.day),
    [7, 14, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30],
  );
});
