# The Daily Office

Morning and Evening Prayer from the **1928 American Book of Common Prayer**,
as a web app that works with no internet connection.

Alongside the office it carries the 1662, 1871 and 1928 lectionaries, the
thirty-day Psalter in the Coverdale text, the kalendar, a rosary in four
forms, *The Hymnal 1916*, the Thirty-Nine Articles, both Books of Homilies,
the Reformation confessions, and a one-word-at-a-time reader for long
passages.

It is a static site. There is no server, no account, no database and no
analytics — your preferences stay in your own browser, and nothing is sent
anywhere.

---

## Running it

Requires [Node.js](https://nodejs.org) 22 or newer.

```bash
npm install
```

Then, for development with hot reloading:

```bash
npm run dev
```

For the real thing — a production build, served the way it would be hosted:

```bash
npm run build && npm run serve
```

That serves <http://localhost:4173>. Once `npm install` has run once, neither
command touches the network again.

**Opening `dist/index.html` directly will not work.** Browsers block ES
modules, `fetch` and service workers on the `file://` scheme, so the app needs
to be served over http — which is all `npm run serve` does.

If you have the built `dist/` folder but no Node, anything that serves a
directory will do:

```bash
cd dist && python3 -m http.server 4173
```

## Using it without an internet connection

The app is built to be prayed offline, but the content has to reach the device
once first.

1. Open it over **https**, or from **localhost**. A service worker needs a
   secure context; plain `http://` on a LAN address does not qualify.
2. Open **Settings → Offline** and choose **Save everything for offline**.
   The prayers, psalter, kalendar and hymnal are already there; this fetches
   the three Bible translations, the Homilies and the Confessions, about
   12 MB. It shows progress and says when it is done.
3. Disconnect. Everything keeps working, including deep links and the Bible.

On a phone, add it to the Home Screen first and it behaves as an app.

**Serving it to a phone from a laptop** on the same network works for reading:

```bash
npm run build && npm run serve -- --host
```

The phone can then open `http://<your-laptop-ip>:4173`. Note that because
that is not a secure context there is no service worker, so it cannot be
*installed* for offline use this way — it works only while the laptop is
serving. To install it on a phone you need an https URL; a locally trusted
certificate (for example with [mkcert](https://github.com/FiloSottile/mkcert))
is the usual way to do that on a home network.

## Checks

```bash
npm run typecheck     # tsc
npm run lint          # eslint
npm test              # the liturgical logic: calendar, lectionary, psalter, …
npm run test:offline  # builds nothing; drives a real browser (see below)
```

`npm run test:offline` is the one that matters most. It serves the built site,
visits it **once**, cuts the network, and then checks that the office, a cold
deep link, scripture from the cache and every tab still render. Run it against
a running `npm run serve`:

```bash
npm run build
npm run serve &
npm run test:offline
```

It needs a browser the first time: `npx playwright install chromium`.

## Hosting it

`npm run build` produces a `dist/` folder of static files. Any static host
will serve it — GitHub Pages, Cloudflare Pages, Netlify, or a folder on a web
server.

Two things the build already handles:

- **`404.html`** is written as a copy of `index.html`, so a deep link such as
  `/office/2026-11-08` survives a hard refresh on hosts that have no SPA
  rewrite rule. `.nojekyll` is written for GitHub Pages.
- **Sub-paths.** If the app will not live at the root of a domain, build with
  the path it will be served from:

  ```bash
  BASE_PATH=/american-daily-office/ npm run build
  ```

  Asset URLs, the router, the manifest and the service worker all follow it.
  When serving such a build locally, set the same variable, or `vite preview`
  will serve `dist/` at the root and the assets will 404:

  ```bash
  BASE_PATH=/american-daily-office/ npm run serve
  ```

## The texts, and where they come from

All of the content is in the public domain in the United States.

| Text | Source |
| --- | --- |
| The Book of Common Prayer, 1928 | Public domain (United States) |
| Lectionaries, 1662 / 1871 / 1928 | Public domain |
| The Psalter | Coverdale, as printed in the 1928 Prayer Book |
| King James Version | Public domain |
| World English Bible | Public domain (eBible.org) |
| The Hymnal 1916 | Public domain |
| The Books of Homilies | 1687 authorised edition, EEBO-TCP (CC0) |
| The Augsburg Confession | *Triglot Concordia*, St. Louis, 1921 |
| The Heidelberg Catechism | English from Philip Schaff, *The Creeds of Christendom*, vol. III (1877) |
| Scots, Dort, Westminster | Historic English of 1560, 1619 and 1647 |

`scripts/*.py` is the pipeline that produced `public/homilies/`,
`public/confessions/`, `public/bible/bcp1928/` and the lectionary tables in
`src/data/`. The scripts resolve paths from the repository root, so they run
from a clone with no arguments, except where a source page must be saved
first (`scripts/heidelberg_schaff.py` takes the path to Schaff's page on CCEL).
They are kept for provenance — the generated JSON is committed, so you do not
need to run them to build the app.

## Layout

```
index.html              the document shell
src/routes/             one file per URL; navigation lives here
src/components/         views, presentational — they take where-you-are as props
src/components/ui/      what the views share: sheets, headers, toggles, verses
src/lib/                how content is fetched, and what is open over the page
src/lib/office/         the liturgical engine: calendar, lectionary, psalter
src/data/               the texts, as TypeScript modules and JSON
public/                 the Bible, homilies and confessions, fetched at runtime
public/sw.js            the service worker (its shell list is injected at build)
scripts/                the content pipeline, and the offline smoke test
```

The liturgical engine is the part worth understanding first, and the part with
tests. `src/lib/office/calendar.ts` reckons the liturgical year — Easter,
Advent, Septuagesima, the Sundays after Trinity and the pre-Advent Sundays —
and everything else hangs off the `weekKey` it produces.
`src/lib/office/office-document.ts` is the order of service: from a date, an
office and the settings it gives a list of blocks, which the view only draws.

## Privacy

Nothing is collected. There is no account, no advertising, no analytics and no
cookie; settings are kept in the browser's own storage and never leave it. The
site makes no requests to anyone but its own host. GitHub Pages, which hosts
it, logs visitors' IP addresses for security, as the
[GitHub General Privacy Statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement)
explains.

## About this book

This is an independent book of devotion, not an official publication of any
church or denomination. It is offered freely and as is, without warranty of
any kind.

## Licence

The code is MIT; see [LICENSE](LICENSE). The liturgical and scriptural texts
are in the public domain, as set out above, and are not covered by it.

The type is EB Garamond and Source Sans 3, under the SIL Open Font License
1.1. The build writes `third-party-licenses.txt` beside the app, with the
notices for the fonts and every bundled library; Settings links to it.
