<div align="center">

<img src="public/icon-192.png" width="64" height="64" alt="The parchment cross that is the book's icon">

# The Daily Office

**Morning and Evening Prayer from the 1928 American Book of Common Prayer**

[![License: MIT](https://img.shields.io/badge/license-MIT-8f2d3a)](LICENSE)
[![Version](https://img.shields.io/github/package-json/v/MaxNoStar/americanprayerbook?color=6e6458)](package.json)
[![Deploy](https://github.com/MaxNoStar/americanprayerbook/actions/workflows/deploy.yml/badge.svg)](https://github.com/MaxNoStar/americanprayerbook/actions/workflows/deploy.yml)
[![Works offline](https://img.shields.io/badge/works-offline-3d342a)](#installing)

**[Open the Daily Office](https://maxnostar.github.io/americanprayerbook/)** · **[Read the wiki](https://github.com/MaxNoStar/americanprayerbook/wiki)**

</div>

A book of common prayer for the browser. It opens on the office of the present
hour, with the lessons, psalms and collect of the day already in their places,
and keeps everything it needs on the device, so that it may be prayed without
an internet connection.

Alongside the two offices it carries the Holy Bible with the Apocrypha, the
thirty-day Psalter in the Coverdale text, three tables of lessons, a devotional
kalendar, *The Hymnal, 1916*, a rosary in three forms, the Articles of
Religion, both Books of Homilies, six confessions of the Reformation, and
readings from the Fathers, the Reformers and the English divines.

It is a static site. There is no server, no account, no database and no
analytics; the settings stay in the browser, and nothing is sent anywhere.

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
| **The offices** | Morning and Evening Prayer as the 1928 book orders them, with the Litany, the Penitential Office and a shorter daily form drawn from the 1928 office. |
| **The lessons** | Three tables: the American lectionary in its revision of 1945, Cranmer's table of 1662, and the revised tables of 1871. |
| **The psalms** | The thirty-day Psalter in the Coverdale text, or the psalms of the lectionary, with proper psalms on Sundays and holy days. |
| **The year** | The Church year reckoned for any date, with the red-letter days, the fasts and the Ember Days, and a devotional kalendar of 118 saints' days. |
| **The Bible** | The King James Version and the World English Bible, both with the Apocrypha, by the day's lessons or straight through. |
| **The Hymnal** | *The Hymnal, 1916*: 563 hymns in 80 sections, with a hymn before Benedictus and Magnificat. |
| **The Rosary** | Three forms (Anglican, Pre-Trent and Trent) with the Joyful, Sorrowful, Glorious and Luminous mysteries, prayed with interactive three-dimensional beads or the classic flat layout. |
| **The library** | The Thirty-nine Articles, the 33 Homilies, six confessions of the Reformation, and 212 Readings for the office. |
| **The reader** | Any passage shown one word at a time, in parchment, night or lamplight colors. |
| **Offline** | Every text may be saved on the device and prayed with no connection at all. |
| **Private** | No account, no analytics and no cookie. The settings and prayer lists stay in the browser. |

## Features

### Morning and Evening Prayer

The Office tab opens on the office of the present hour, Morning Prayer or
Evening Prayer, and the arrows turn the day back or forward. Until three in
the morning it opens on the evening's office, so that Evening Prayer said late
is not taken for the next morning's. An office that is open is never changed
while it is being read, even when midnight passes. The arrow beside the gear
rolls up the options at the top of the Office, Bible, Rosary and Articles pages
to leave more room for reading, and each section remembers its own state on this
device.

Each office is set out whole, with the rubrics in red: the Sentences, the
exhortation and Confession, the Venite with its seasonal antiphon, the psalms,
the two lessons, the canticles, the Creed, the suffrages and the collects. Where
the book offers a choice, the choice is made in the office itself: Te Deum or
Benedicite, the Apostles' or the Nicene Creed, the Prayers or the Litany after
the third collect. On a saint's day the collect, lessons and psalms of the feast
are read, and a hymn from 1916 may stand before Benedictus and Magnificat.
Where a saint of the devotional kalendar has a collect of its own from an older
book, it is said: on an ordinary weekday in the place of the Collect of the
Day, and on a Sunday after the Sunday's collect, except on a day of the Blessed
Virgin, whose collect is said first. In Advent, Lent and the octaves, the
collect of the week and the seasonal collect both follow a leading saint's
collect or a weekday red-letter feast. When a red-letter feast falls on an
Ember Day, the Ember collect follows the feast's collect in place of the
week's, followed by any seasonal collect.

<img src="docs/screenshots/canticle-choice.png" width="640" alt="The choice of canticle after the first lesson">

Names and intentions may be kept in two prayer lists, which are said in the
Prayer for all Conditions of Men and the General Thanksgiving. A lay reader's
form, a Marian anthem for the season, and the shorter office are each a single
setting away.

Wiki: [The Daily Office](https://github.com/MaxNoStar/americanprayerbook/wiki/The-Daily-Office) · [The Litany and Other Prayers](https://github.com/MaxNoStar/americanprayerbook/wiki/The-Litany-and-Other-Prayers) · [Prayer Lists](https://github.com/MaxNoStar/americanprayerbook/wiki/Prayer-Lists) · [The Shorter Office](https://github.com/MaxNoStar/americanprayerbook/wiki/The-Shorter-Office)

### Lessons, psalms and propers

The lessons may be read from the American lectionary, which follows the
Christian year in its revision of 1945, or from the 1662 and 1871 tables, which
follow the civil year. The psalms are appointed by the thirty-day cycle or by
the lectionary, and given in the Coverdale Psalter or in the chosen Bible.
Sundays and red-letter days take their propers from the 1928 book or from 1662.

<img src="docs/screenshots/office-psalms.png" width="640" alt="The psalms appointed for the morning, in the Coverdale text">

Wiki: [Lessons, Psalms and Propers](https://github.com/MaxNoStar/americanprayerbook/wiki/Lessons-Psalms-and-Propers)

### The kalendar and the Church year

The date beneath the title opens the kalendar for the month, where any day may
be chosen. The book reckons the year from Easter: Advent, Septuagesima, Lent,
the Sundays after Trinity and the Sundays before Advent, with the fasts, the
Ember Days and the eves of the great feasts. The devotional kalendar adds 118
days of saints of the East and the West, of the old English kalendar, and of
the martyrs of the English Reformation; it never displaces a red-letter feast.
A saint for whom an older book has left a collect has that collect; the others
have the common collect for a saint's day, with the saint's name set into it.

<img src="docs/screenshots/office-header-ember.png" width="640" alt="The heading of Morning Prayer on an Ember Day">

<img src="docs/screenshots/office-proper-collect.png" width="640" alt="The collect of the Conception said first on a weekday in Advent, followed by the week's collect and the Advent collect">

Wiki: [The Kalendar and the Church Year](https://github.com/MaxNoStar/americanprayerbook/wiki/The-Kalendar-and-the-Church-Year)

### The Bible

The Bible tab opens on the four lessons appointed for the day, from whichever
table has been chosen. Any book and chapter may also be opened and read
straight through. The King James Version and the World English Bible both
include the Apocrypha, and the one chosen here is used in the office as well.

Wiki: [The Bible](https://github.com/MaxNoStar/americanprayerbook/wiki/The-Bible)

### The Hymnal

*The Hymnal, 1916*, in full: 563 hymns in 80 sections, with a search by first
line or by name. The hymns appointed for the day's two offices stand at the
top. A red-letter day has hymns of its own, a weekday has hymns for the morning
and the evening, and the evening's hymn is never the one read that morning.
When a saint's own collect is said first, the hymn is chosen for the saint: a
martyr, a pastor, a teacher, a missionary, a virgin, a monk, a confessor, the
Blessed Virgin or the archangels.

Wiki: [The Hymnal](https://github.com/MaxNoStar/americanprayerbook/wiki/The-Hymnal)

### The Rosary

Three forms, each prayed bead by bead. The Anglican rosary has thirty-three
beads, with the Trisagion on the cruciforms and the Jesus Prayer on the weeks.
The Pre-Trent rosary has the older Hail Mary, which ends at the Holy Name. The
Rosary of Trent has the full Hail Mary, the Fatima prayer and Hail, holy Queen.
The beads are shown in three dimensions by default, with separate models for
the Anglican rosary and the five-decade rosary; any bead may be tapped to move
there or dragged on screen, and tapping the lit bead moves on to the next.
Moving from the tenth Hail Mary of a decade to the next large bead passes
through the Glory be and the Fatima prayer on the chain between them, while
choosing any Our Father bead directly begins at that mystery. On a phone, the
beads fill the screen with the prayer set in the middle of the ring when it
fits, or a title that opens the full prayer when it does not; zooming in by
pinching or with the button at the bottom glides the prayer to the top and
follows each bead along the strand. Its color, finish (marble, solid, wood or
pearl) and metal (silver or brass) may be chosen in Settings, or switched to
the classic flat layout. The arrow beside the gear rolls up the form, mystery
and jump controls at the top of the page to leave more room for the beads. The
book remembers your place on this device so that a rosary may be prayed in parts
through the day, and the prayers may be begun again at any point or taken up at
a chosen mystery.

<img src="docs/screenshots/rosary-trent.png" width="640" alt="The Rosary of Trent at the first Glorious mystery">

Wiki: [The Rosary](https://github.com/MaxNoStar/americanprayerbook/wiki/The-Rosary)

### Articles, Homilies, Confessions and Readings

The Articles tab holds the Thirty-nine Articles as printed in 1928, the
two Books of Homilies in the English of 1687, and the Augsburg Confession, the
Scots Confession, the Heidelberg Catechism, the Canons of Dort, and the
Westminster Confession of Faith and Shorter Catechism.

It also holds the Readings: 212 passages from Augustine, Chrysostom, Leo,
Luther, Calvin, Latimer, Andrewes, Keble, Newman, Pusey, Wesley and others.
When the Reading is turned on it follows the Creed: on Sundays and holy days a
homily on the Gospel of the day, chosen in Settings under **Reading tradition**
(**Traditional** or **Anglo-Catholic**), and on other days a commentary on one
of the psalms appointed, where Anglo-Catholic replaces Calvin's psalm
commentaries with the Fathers and High Church divines while sharing the rest.

<img src="docs/screenshots/office-reading.png" width="640" alt="A Reading after the Creed at Morning Prayer">

Wiki: [Articles, Homilies and Confessions](https://github.com/MaxNoStar/americanprayerbook/wiki/Articles-Homilies-and-Confessions) · [Readings for the Office](https://github.com/MaxNoStar/americanprayerbook/wiki/Readings-for-the-Office)

### One word at a time

Every lesson, psalm, Bible chapter, part of a homily and Reading has an RSVP
button, which opens a reader that shows the passage one word at a time, with
the eye held on a single letter. A tap plays or pauses it; the bar may be
dragged, and there are buttons to step a verse at a time. The pace runs from
200 to 500 words a minute, in parchment, night or lamplight colors. A psalm is
read without its Gloria Patri.

<p align="center">
  <img src="docs/screenshots/rsvp-night.png" width="420" alt="The reader in the night colors">
  <img src="docs/screenshots/rsvp-lamp.png" width="420" alt="The reader in lamplight colors">
</p>

Wiki: [One Word at a Time](https://github.com/MaxNoStar/americanprayerbook/wiki/One-Word-at-a-Time)

### Settings and appearance

The settings are opened from the button at the top right of the office. At the
top, under **1928 office defaults**, two buttons (**Lectionary psalter** and
**30-day psalter**) set the 1928 tables and the full office and turn off the
optional additions, leaving the Bible, the Creed, the Litany, the exhortation,
the rubrics, the lay reader and the prayer lists as they were. Below them, the
settings choose the Bible, the table of lessons, the psalm cycle and text, the
propers, the devotional kalendar, the Reading and its tradition; whether the rubrics, the long
exhortation, the Marian anthem and the hymns are shown; the lay reader's form;
the size of the type; a light, dark or automatic theme; the RSVP reader; and
the Rosary display, bead color, bead finish and metal. They are kept in this
browser alone.

<img src="docs/screenshots/settings-office.png" width="640" alt="The Office text settings">

Wiki: [Settings](https://github.com/MaxNoStar/americanprayerbook/wiki/Settings)

### Offline and updates

Once the book has been opened, its prayers, psalter, kalendar and hymnal are
kept on the device. The Bible, the Homilies, the Confessions and the Readings
are kept as they are read, or all at once with **Save everything for offline**,
about 13 MB more. Once a day the book looks for a new version, and asks before
loading it; the settings and the saved texts are kept.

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

Nothing is collected. There is no account, no advertising, no analytics and no
cookie; the settings and the prayer lists are kept in the browser's own storage
and never leave it. The site makes no requests to anyone but its own host.
GitHub Pages, which hosts it, logs visitors' IP addresses for security, as the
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
| `npm run test:update` | Serves a run of builds as GitHub Pages would, and checks that an update keeps the settings and the saved texts |
| `npm run screenshots` | Redraws every picture in `docs/screenshots/` from a served build |

The two smoke tests and the screenshots drive a real browser, which must be
fetched once with `npx playwright install chromium`. `test:offline` and
`screenshots` expect `npm run serve` to be running; `test:update` serves the
build itself.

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
| The Book of Common Prayer, 1928 | Public domain (United States) |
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
| The Readings | Editions published between 1825 and 1909, from the Christian Classics Ethereal Library and the Internet Archive |

`scripts/` holds the pipeline that produced `public/homilies/`,
`public/confessions/`, `public/readings/`, `public/bible/` and the lectionary
tables in `src/data/`. Each script reads its sources from a folder that must be
filled first, as its header explains; `ingest-readings.py` and
`heidelberg_schaff.py` take theirs as an argument. They are kept for
provenance. The generated JSON is committed, so none of them is needed to build
the app.

Wiki: [The Texts and Their Sources](https://github.com/MaxNoStar/americanprayerbook/wiki/The-Texts-and-Their-Sources)

## About this book

This is an independent book of devotion, not an official publication of any
church or denomination. It is offered freely and as is, without warranty of
any kind.

## Credits and license

The code is MIT; see [LICENSE](LICENSE). The liturgical and scriptural texts
are in the public domain, as set out above, and are not covered by it.

The type is EB Garamond and Source Sans 3, under the SIL Open Font License
1.1. The build writes `third-party-licenses.txt` beside the app, with the
notices for the fonts and every bundled library; Settings links to it.
