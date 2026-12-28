<div align="center">

<img src="public/icon-192.png" width="64" height="64" alt="The parchment cross that is the book's icon">

# The Daily Office

**Morning and Evening Prayer from the 1928 American and 1662 Books of Common Prayer**

[![License: MIT](https://img.shields.io/badge/license-MIT-8f2d3a)](LICENSE)
[![Version](https://img.shields.io/github/package-json/v/MaxNoStar/americanprayerbook?color=6e6458)](package.json)
[![Deploy](https://github.com/MaxNoStar/americanprayerbook/actions/workflows/deploy.yml/badge.svg)](https://github.com/MaxNoStar/americanprayerbook/actions/workflows/deploy.yml)
[![Works offline](https://img.shields.io/badge/works-offline-3d342a)](#installing)

**[Open the Daily Office](https://maxnostar.github.io/americanprayerbook/)** · **[Read the wiki](https://github.com/MaxNoStar/americanprayerbook/wiki)**

</div>

I made this app for all Anglicans, from Reformed to Anglo-Catholic, so you can
pray Morning and Evening Prayer from either the 1928 American or the classic
1662 Book of Common Prayer the way you actually pray. That's why it offers such
a wide range of options: you can stick closely to the 1928 or 1662 rubrics, or
bring in Reformation confessions and Reformed readings on one side, or saints'
days, hymns, Marian anthems, Anglo-Catholic readings, and the Rosary on the
other.

It opens straight to the office for the time of day, with the lessons, psalms,
and collects already in place. Alongside the offices, it carries the full Bible
with the Apocrypha, the 30-day Coverdale Psalter, three lectionaries, a
devotional kalendar, *The Hymnal, 1916*, three forms of the Rosary, the Articles
of Religion, both Books of Homilies, six Reformation confessions, and 1,376
Readings from the Fathers, the Reformers, and the English divines.

Everything runs as a static site right on your device. There's no server, no
account, no database, and no analytics; your settings stay in your browser, and
once saved the whole library works offline.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/office-dark.png">
  <img src="docs/screenshots/office.png" alt="Morning Prayer for the Third Sunday in Advent, with St. Lucy named beneath the day, the opening Sentence and the exhortation">
</picture>

<p align="center">
  <img src="docs/screenshots/office-phone.png" width="240" alt="Morning Prayer on a phone">
  &nbsp;
  <img src="docs/screenshots/office-phone-dark.png" width="240" alt="Morning Prayer on a phone, in the dark theme">
  &nbsp;
  <img src="docs/screenshots/rsvp-phone.png" width="240" alt="The first lesson shown one word at a time, in the night colors">
</p>

<table>
  <tr>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/bible-lessons-dark.png">
        <img src="docs/screenshots/bible-lessons.png" alt="The Bible tab, open on the lessons appointed for the day">
      </picture>
      <br><sub><b>The Bible.</b> The day's lessons, from the table you choose, in the King James or the World English Bible.</sub>
    </td>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/hymnal-dark.png">
        <img src="docs/screenshots/hymnal.png" alt="The Hymnal of 1916, with the morning and evening hymns of the day">
      </picture>
      <br><sub><b>The Hymnal.</b> All 563 hymns of 1916, by section or by first line, with the day's two hymns above.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/rosary-anglican-dark.png">
        <img src="docs/screenshots/rosary-anglican.png" alt="The Anglican rosary at the fourth bead of the first week">
      </picture>
      <br><sub><b>The Rosary.</b> The Anglican rosary of thirty-three beads, and the Pre-Trent and Trent forms, with interactive three-dimensional beads or the classic flat layout.</sub>
    </td>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/kalendar-dark.png">
        <img src="docs/screenshots/kalendar.png" alt="The kalendar for December, open beside the office">
      </picture>
      <br><sub><b>The kalendar.</b> Every day of the month, with its feast or its saint, one tap from the office.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/rsvp-parchment.png" alt="The reader showing one word at a time on parchment">
      <br><sub><b>One word at a time.</b> Any lesson, psalm, chapter, homily or Reading, at 200 to 500 words a minute.</sub>
    </td>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/settings-dark.png">
        <img src="docs/screenshots/settings.png" alt="The settings, open over the office">
      </picture>
      <br><sub><b>Settings.</b> The Bible, the lessons, the psalms and the propers, kept in this browser alone.</sub>
    </td>
  </tr>
</table>

---

## Contents

- [What it does](#what-it-does)
- [Features](#features)
- [Keyboard shortcuts](#keyboard-shortcuts)
- [Installing](#installing)
- [Privacy](#privacy)
- [Building from source](#building-from-source)
- [Project layout](#project-layout)
- [The texts, and where they come from](#the-texts-and-where-they-come-from)
- [About this book](#about-this-book)
- [Credits and license](#credits-and-license)

## What it does

| | |
| --- | --- |
| **The offices** | Morning and Evening Prayer from either the 1928 American or classic 1662 Book of Common Prayer (including the Athanasian Creed on its thirteen feasts and a choice of US civil or historic 1662 Royal prayers), with the Litany and the Penitential Office. |
| **The lessons** | Three tables: the American lectionary in its revision of 1945, Cranmer's table of 1662, and the revised tables of 1871. |
| **The psalms** | The thirty-day Psalter in the Coverdale text, or the psalms of the lectionary, with proper psalms on Sundays and holy days. |
| **The year** | The Church year reckoned for any date, with the red-letter days, the fasts and the Ember Days, and a devotional kalendar of 118 saints' days. |
| **The Bible** | The King James Version and the World English Bible, both with the Apocrypha, by the day's lessons or straight through. |
| **The Hymnal** | *The Hymnal, 1916*: 563 hymns in 80 sections, with a hymn before Benedictus and Magnificat. |
| **The Rosary** | Three forms (Anglican, Pre-Trent and Trent) with the Joyful, Sorrowful, Glorious and Luminous mysteries, prayed with interactive three-dimensional beads or the classic flat layout. |
| **The library** | The Thirty-nine Articles, the 33 Homilies, six confessions of the Reformation, and 1,376 Readings for the office. |
| **The reader** | Any passage shown one word at a time, in parchment, night or lamplight colors. |
| **Printing** | Any page prints cleanly on white paper or saves as a PDF; on the Office page, print one office, a full day, or a multi-day range in standard, compact, or two-column Prayer Book layout. |
| **Offline** | Every text may be saved on the device and prayed with no connection at all. |
| **Private** | No account, no analytics and no cookie. The settings and prayer lists stay in the browser. |

## Features

### Morning and Evening Prayer

The Office tab opens straight to Morning or Evening Prayer for the time of day,
and the arrows let you step back to an office you missed or look ahead to
another day. Until three in the morning it stays on Evening Prayer so late-night
prayers aren't mistaken for the next morning, and an open office never jumps
away while you're praying, even past midnight. Tap the arrow beside the gear on
the Office, Bible, Rosary, or Articles pages to roll up the top controls for more
reading room; each page remembers its state on your device.

Each office is laid out in full with the rubrics in red, and wherever the
Prayer Book offers a choice (Te Deum or Benedicite, the Apostles' or Nicene
Creed, the Prayers or the Litany), you make that choice right in the office
itself. On Sundays, feasts, Ember Days, and saints' days, the right collects,
lessons, psalms, and optional hymns from 1916 fall into place automatically.

You can switch between the **1928 American** and **1662 Classic** offices in
Settings. The 1662 office follows the classic order with its own sentences,
canticles, collects, suffrages, and Litany, appoints the **Athanasian Creed**
(*Quicunque Vult*) at Morning Prayer on its thirteen feasts, and lets you choose
between **US civil** prayers (the President and all in civil authority) and the historic
**1662 Royal** prayers (King Charles and the Royal Family).

<img src="docs/screenshots/canticle-choice.png" width="640" alt="The choice of canticle after the first lesson">

You can keep personal names and intentions in two private prayer lists that
appear inside the Prayer for all Conditions of Men and the General Thanksgiving.
Lay reader form and seasonal Marian anthems are each a single setting away.

Wiki: [The Daily Office](https://github.com/MaxNoStar/americanprayerbook/wiki/The-Daily-Office) · [The Litany and Other Prayers](https://github.com/MaxNoStar/americanprayerbook/wiki/The-Litany-and-Other-Prayers) · [Prayer Lists](https://github.com/MaxNoStar/americanprayerbook/wiki/Prayer-Lists)

### Lessons, psalms and propers

Pair the 1945 American lectionary (following the Church year) or the 1662 and
1871 tables (following the civil calendar) with either the 30-day Psalter or the
lectionary psalms, read in the 1928 Coverdale Psalter or your chosen Bible.
Sundays and red-letter days can use either the 1928 or 1662 propers.

<img src="docs/screenshots/office-psalms.png" width="640" alt="The psalms appointed for the morning, in the Coverdale text">

Wiki: [Lessons, Psalms and Propers](https://github.com/MaxNoStar/americanprayerbook/wiki/Lessons-Psalms-and-Propers)

### The kalendar and the Church year

Tap the date beneath the title to open the monthly kalendar and jump to any day.
The app reckons the full Church year from Easter (including Advent, Lent, Ember
Days, fasts, and eves of great feasts). Turning on the optional devotional
kalendar adds 118 saints from East and West, the old English black-letter days,
and the martyrs and leaders of the English Reformation, with their collects,
without ever displacing a red-letter feast.

<img src="docs/screenshots/office-header-ember.png" width="640" alt="The heading of Morning Prayer on an Ember Day">

<img src="docs/screenshots/office-proper-collect.png" width="640" alt="The collect of the Conception said first on a weekday in Advent, followed by the week's collect and the Advent collect">

Wiki: [The Kalendar and the Church Year](https://github.com/MaxNoStar/americanprayerbook/wiki/The-Kalendar-and-the-Church-Year)

### The Bible

The Bible tab opens to today's four appointed lessons from whichever lectionary
you've chosen, or lets you browse any book and chapter straight through. Both
the King James Version and the World English Bible include the Apocrypha, and
your choice here applies to the office as well.

Wiki: [The Bible](https://github.com/MaxNoStar/americanprayerbook/wiki/The-Bible)

### The Hymnal

*The Hymnal, 1916* in full: 563 hymns in 80 sections, searchable by first line
or title, with today's morning and evening hymns pinned at the top and matched
to the feast, saint, or liturgical season.

Wiki: [The Hymnal](https://github.com/MaxNoStar/americanprayerbook/wiki/The-Hymnal)

### The Rosary

Pray three forms bead by bead: the 33-bead Anglican rosary (Trisagion on the
cruciforms, Jesus Prayer on the weeks), the Pre-Trent rosary with the older Hail
Mary ending at the Holy Name, and the Rosary of Trent with the full Hail Mary,
Fatima prayer, Hail, holy Queen, and prayer to Saint Michael.

By default the beads render in interactive 3D (with dedicated models for the
Anglican and five-decade rosaries): tap or drag your way through each decade,
zoom in on a phone to follow along bead by bead, or jump straight to any
mystery. Your place is saved on your device so you can pray in parts through the
day, and Settings lets you customize the bead color, finish, and metal, or
switch to the classic flat layout.

<img src="docs/screenshots/rosary-trent.png" width="640" alt="The Rosary of Trent at the first Glorious mystery">

Wiki: [The Rosary](https://github.com/MaxNoStar/americanprayerbook/wiki/The-Rosary)

### Articles, Homilies, Confessions and Readings

The Articles tab gathers the Thirty-nine Articles (1928), both Books of Homilies
in the 1687 English text, and six historic Reformation confessions (Augsburg,
Scots, Heidelberg, Dort, and the Westminster Confession and Shorter Catechism).

It also holds 1,376 Readings from Augustine, Chrysostom, Leo, Luther, Calvin,
Latimer, Andrewes, Keble, Newman, Pusey, Wesley, and others. Turn **A Reading**
on in Settings to place a homily for the feast or eve (on Sundays, holy days,
and feast eves) or a commentary on one of the day's lessons or psalms (on
weekdays) after the Creed, choosing between **Traditional** and
**Anglo-Catholic** under **Reading tradition**.

<img src="docs/screenshots/office-reading.png" width="640" alt="A Reading after the Creed at Morning Prayer">

Wiki: [Articles, Homilies and Confessions](https://github.com/MaxNoStar/americanprayerbook/wiki/Articles-Homilies-and-Confessions) · [Readings for the Office](https://github.com/MaxNoStar/americanprayerbook/wiki/Readings-for-the-Office)

### One word at a time

Every lesson, psalm, Bible chapter, homily part, and Reading includes an RSVP
button to read one word at a time at 200 to 500 words a minute, in parchment,
night, or lamplight colors. Tap to play or pause, drag the progress bar, or step
a verse at a time.

<p align="center">
  <img src="docs/screenshots/rsvp-night.png" width="420" alt="The reader in the night colors">
  <img src="docs/screenshots/rsvp-lamp.png" width="420" alt="The reader in lamplight colors">
</p>

Wiki: [One Word at a Time](https://github.com/MaxNoStar/americanprayerbook/wiki/One-Word-at-a-Time)

### Settings and appearance

Open Settings from the gear button at the top right. Because this app is made
for Anglicans across the whole spectrum, from Reformed to Anglo-Catholic, every
optional addition can be turned on or off to match how you pray. At the top,
**Prayer Book** switches between **1928 American** and **1662 Classic** (with
the **Psalm cycle** choice in 1928 mode, and **Table of lessons** plus **State
prayers** between **US Civil** and **Royal (1662)** in 1662 mode), alongside a
strict rubrics button (**Use strict 1928 rubrics** / **Use strict 1662
rubrics**) that sets your Prayer Book's standard tables and the Coverdale
Psalter and turns off optional additions while leaving your Bible, Creed,
Litany, state prayers, exhortation, rubrics, lay reader setting, and prayer
lists untouched. Everything stays in your browser alone.

<img src="docs/screenshots/settings-office.png" width="640" alt="The Prayer Book settings">

Wiki: [Settings](https://github.com/MaxNoStar/americanprayerbook/wiki/Settings)

### Printing and PDF

Every page prints cleanly on white paper without navigation menus, dark
backgrounds, or split headings, and can be saved as a PDF from your browser's
print dialog. Tap the printer icon on the Office page to print the current
office, both Morning and Evening Prayer for the day, or a multi-day range (up
to fourteen days) in standard, compact, or two-column Prayer Book layout, with
red rubrics or in black and white. The Bible, Hymnal, Articles, Guide, and
Rosary each print cleanly as well, with the Rosary laying out a complete
printable prayer sheet.

### Offline and updates

Once you open the app, the offices, psalter, kalendar, and hymnal stay saved on
your device. The Bible, Homilies, Confessions, and Readings save as you read
them, or you can download the whole library at once with **Save everything for
offline** (about 13 MB more). Updates are checked once a day and ask before
reloading, keeping your settings and saved texts intact.

<img src="docs/screenshots/settings-offline.png" width="640" alt="The Offline section of the settings">

Wiki: [Offline and Updates](https://github.com/MaxNoStar/americanprayerbook/wiki/Offline-and-Updates)

## Keyboard shortcuts

| Where | Key | What it does |
| --- | --- | --- |
| The reader | <kbd>Space</kbd> | Play or pause |
| | <kbd>→</kbd> / <kbd>←</kbd> | One word forward or back |
| | <kbd>Page Down</kbd> / <kbd>Page Up</kbd> | The next or the previous verse |
| | <kbd>Home</kbd> | Back to the first word |
| The Bible, browsing | <kbd>→</kbd> / <kbd>←</kbd> | The next or the previous chapter |
| The Rosary | <kbd>→</kbd> or <kbd>Space</kbd> | The next bead |
| | <kbd>←</kbd> | The previous bead |
| | <kbd>Home</kbd> | Back to the beginning |

Wiki: [Keyboard Shortcuts](https://github.com/MaxNoStar/americanprayerbook/wiki/Keyboard-Shortcuts)

## Installing

The book may be kept on the Home Screen, where it opens as an app of its own.

- **iPhone and iPad.** Open the page in Safari itself, not inside another app.
  Tap the Share button, choose **Add to Home Screen**, leave **Open as Web App**
  turned on, and tap **Add**.
- **Android.** Open the page in Chrome, open its menu, and choose **Add to Home
  screen** or **Install app**.
- **A computer.** Chrome and Edge offer to install the site from the address
  bar; Safari on a Mac offers **Add to Dock** in the File menu.

Then open **Settings → Offline** and choose **Save everything for offline**,
so that the whole book is on the device before it is needed. When the book is
revised there is no need to add it again.

Wiki: [Getting Started](https://github.com/MaxNoStar/americanprayerbook/wiki/Getting-Started)

## Privacy

Nothing is collected. There's no account, no advertising, no analytics, and no
cookies; your settings and prayer lists stay in your browser and never leave
your device. The site makes no requests to any external host. GitHub Pages,
which hosts it, logs visitors' IP addresses for security, as the
[GitHub General Privacy Statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement)
explains.

## Building from source

Requires [Node.js](https://nodejs.org) 22.6 or newer.

```bash
npm install
npm run dev
```

For the real thing, a production build served the way it would be hosted:

```bash
npm run build && npm run serve
```

That serves <http://localhost:4173>. Once `npm install` has run, neither
command touches the network again. Opening `dist/index.html` directly will not
work, because browsers block modules, `fetch` and service workers on the
`file://` scheme.

| Command | What it does |
| --- | --- |
| `npm run dev` | The development server, with hot reloading |
| `npm run build` | The production build, in `dist/` |
| `npm run serve` | Serves `dist/` at <http://localhost:4173> |
| `npm run typecheck` | Checks the types with `tsc` |
| `npm run lint` | Lints with ESLint |
| `npm test` | The liturgical logic: the calendar, the lectionaries, the psalter, the office |
| `npm run test:offline` | Visits a served build once, cuts the network, and checks that every tab still renders |
| `npm run test:print` | Emulates print media across the app, tests two-column multi-office PDF output, and checks dark-mode print overrides |
| `npm run test:update` | Serves a run of builds as GitHub Pages would, and checks that an update keeps the settings and the saved texts |
| `npm run screenshots` | Redraws every picture in `docs/screenshots/` from a served build |

The smoke tests and the screenshots drive a real browser, which must be
fetched once with `npx playwright install chromium`. `test:offline`,
`test:print`, and `screenshots` expect `npm run serve` to be running;
`test:update` serves the build itself.

**Hosting.** `npm run build` produces static files that any host will serve.
The build writes `404.html` as a copy of `index.html`, so that a deep link such
as `/office/2026-12-25` survives a refresh, and `.nojekyll` for GitHub Pages. If
the book will not live at the root of a domain, build with the path it will be
served from, and serve it locally with the same variable:

```bash
BASE_PATH=/americanprayerbook/ npm run build
BASE_PATH=/americanprayerbook/ npm run serve
```

Every push is checked by `.github/workflows/ci.yml`, and every push to `main`
is built and deployed to GitHub Pages by `.github/workflows/deploy.yml`.

Wiki: [Building from Source](https://github.com/MaxNoStar/americanprayerbook/wiki/Building-from-Source)

## Project layout

```
index.html              the document shell
src/routes/             one file per URL; navigation lives here
src/components/         the views: office, bible, hymnal, rosary, rsvp, settings, …
src/components/ui/      what the views share: sheets, headers, choices, verses
src/lib/                how content is fetched, and what is open over the page
src/lib/office/         the liturgical engine: calendar, lectionary, psalter, office
src/data/               the texts, as TypeScript modules and JSON
public/bible/           the King James and World English Bibles, and the 1928 Psalter
public/homilies/        the two Books of Homilies
public/confessions/     the six confessions
public/readings/        the Readings, with their manifest
public/sw.js            the service worker (its shell list is injected at build)
scripts/                the content pipeline, the smoke tests and the screenshots
scripts/data/           the parsers for the lectionary tables and the Psalter
docs/                   notes on liturgical questions, and the screenshots
.github/workflows/      the checks on every push, and the deploy to GitHub Pages
```

The liturgical engine is the part worth understanding first, and the part with
tests. `src/lib/office/calendar.ts` reckons the liturgical year, and everything
else hangs off the `weekKey` it produces. `src/lib/office/office-document.ts`
is the order of service: from a date, an office and the settings it gives a
list of blocks, which the view only draws.

## The texts, and where they come from

All of the content is in the public domain in the United States.

| Text | Source |
| --- | --- |
| The Book of Common Prayer, 1928 and 1662 | Public domain (United States) |
| The tables of lessons | The American lectionary in its 1945 revision, and the tables of 1662 and 1871 |
| The Psalter | Coverdale, as printed in the 1928 Prayer Book |
| King James Version | Public domain |
| World English Bible, British Edition | Public domain (eBible.org) |
| The Hymnal, 1916 | Public domain |
| The collects of the devotional kalendar | The English Prayer Book of 1928, the Scottish Prayer Book of 1929, *The Sarum Missal in English*, tr. F. E. Warren (1911), and *The Anglican Missal* (1921) |
| The Books of Homilies | 1687 authorised edition, EEBO-TCP (CC0) |
| The Augsburg Confession | *Triglot Concordia*, St. Louis, 1921 |
| The Heidelberg Catechism | English from Philip Schaff, *The Creeds of Christendom*, vol. III (1877) |
| Scots, Dort, Westminster | Historic English of 1560, 1619 and 1647 |
| The Readings | Plain text extracted from pre-1931 US public-domain editions (1687–1909) via the Christian Classics Ethereal Library and the Internet Archive (never CCEL ThML markup, introductions, or modern editorial notes) |

`scripts/` holds the pipeline that produced `public/homilies/`,
`public/confessions/`, `public/readings/`, `public/bible/` and the lectionary
tables in `src/data/`. Each script reads its sources from a folder that must be
filled first, as its header explains; `ingest-readings.py` and
`heidelberg_schaff.py` take theirs as an argument. They are kept for
provenance. The generated JSON is committed, so none of them is needed to build
the app.

Wiki: [The Texts and Their Sources](https://github.com/MaxNoStar/americanprayerbook/wiki/The-Texts-and-Their-Sources)

## About this book

I built this app so Anglicans across the whole tradition, from Reformed to
Anglo-Catholic, could share one reliable companion to the 1928 and 1662 Books
of Common Prayer. This is an independent book of devotion, not an official
publication of any church or denomination. It is offered freely and as is,
without warranty of any kind.

## Credits and license

The code is MIT; see [LICENSE](LICENSE). The liturgical and scriptural texts
are in the public domain, as set out above, and are not covered by it.

The type is EB Garamond and Source Sans 3, under the SIL Open Font License
1.1. The build writes `third-party-licenses.txt` beside the app, with the
notices for the fonts and every bundled library; Settings links to it.
