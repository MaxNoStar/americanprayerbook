#!/usr/bin/env python3
"""Parse the 1871 Revised Tables of Lessons (the Calendar in later 1662 books).

Source: public-domain HTML tables at eskimo.com/~lhowell/bcp1662 (1871 calendar).
The Act of Parliament (34 & 35 Vict. c. 37) put these tables in the 1662 book.

The JSON has since been corrected by hand, cell by cell, from the table's own
pattern: that page has typing slips, and this parser mangles a few compound links.
Running this again undoes those corrections. See docs/liturgical-questions.md, item 12.
"""
from __future__ import annotations

import json
import re
from html import unescape
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlparse

REPO = Path(__file__).resolve().parents[2]

MONTHS = [
    "january", "february", "march", "april", "may", "june",
    "july", "august", "september", "october", "november", "december",
]
DAYS_IN_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
SRC = Path("/tmp/lect1871")
OUT = REPO / "src/data/lectionary-1871.json"
KJV = REPO / "public/bible/kjv"

APOC_BOOK = {
    "wisdom": "Wisdom",
    "sirach": "Ecclesiasticus",
    "ecclus": "Ecclesiasticus",
    "tobit": "Tobit",
    "judith": "Judith",
    "baruch": "Baruch",
    "bel": "Bel and the Dragon",
    "susanna": "Susanna",
    "song": "Song of the Three",
    "three": "Song of the Three",
    "1macc": "1 Maccabees",
    "2macc": "2 Maccabees",
    "maccabees": "1 Maccabees",
}

NAME_TO_ID = {
    "genesis": "gen", "exodus": "exo", "leviticus": "lev", "numbers": "num",
    "deuteronomy": "deu", "joshua": "jos", "judges": "jdg", "ruth": "rut",
    "1 samuel": "1sa", "2 samuel": "2sa", "1 kings": "1ki", "2 kings": "2ki",
    "1 chronicles": "1ch", "2 chronicles": "2ch", "ezra": "ezr", "nehemiah": "neh",
    "esther": "est", "job": "job", "psalms": "psa", "proverbs": "pro",
    "ecclesiastes": "ecc", "song of solomon": "sng", "song of songs": "sng",
    "isaiah": "isa", "jeremiah": "jer", "lamentations": "lam", "ezekiel": "ezk",
    "daniel": "dan", "hosea": "hos", "joel": "jol", "amos": "amo", "obadiah": "oba",
    "jonah": "jon", "micah": "mic", "nahum": "nam", "habakkuk": "hab",
    "zephaniah": "zep", "haggai": "hag", "zechariah": "zec", "malachi": "mal",
    "matthew": "mat", "mark": "mrk", "luke": "luk", "john": "jhn", "acts": "act",
    "romans": "rom", "1 corinthians": "1co", "2 corinthians": "2co",
    "galatians": "gal", "ephesians": "eph", "philippians": "php", "colossians": "col",
    "1 thessalonians": "1th", "2 thessalonians": "2th", "1 timothy": "1ti",
    "2 timothy": "2ti", "titus": "tit", "philemon": "phm", "hebrews": "heb",
    "james": "jas", "1 peter": "1pe", "2 peter": "2pe", "1 john": "1jn",
    "2 john": "2jn", "3 john": "3jn", "jude": "jud", "revelation": "rev",
    "tobit": "tob", "judith": "jdt", "wisdom": "wis", "ecclesiasticus": "sir",
    "baruch": "bar", "song of the three": "s3y", "susanna": "sus",
    "bel and the dragon": "bel", "1 maccabees": "1ma", "2 maccabees": "2ma",
}

BOOK_NAMES = [
    "Song of the Three", "Bel and the Dragon", "Song of Solomon", "Song of Songs",
    "1 Chronicles", "2 Chronicles", "1 Corinthians", "2 Corinthians",
    "1 Thessalonians", "2 Thessalonians", "1 Timothy", "2 Timothy",
    "1 Samuel", "2 Samuel", "1 Kings", "2 Kings", "1 Peter", "2 Peter",
    "1 John", "2 John", "3 John", "1 Maccabees", "2 Maccabees",
    "Ecclesiasticus", "Lamentations", "Deuteronomy", "Ecclesiastes",
    "Philippians", "Colossians", "Philemon", "Revelation", "Zephaniah",
    "Habakkuk", "Zechariah", "Malachi", "Matthew", "Genesis", "Exodus",
    "Leviticus", "Numbers", "Joshua", "Judges", "Ruth", "Ezra", "Nehemiah",
    "Esther", "Job", "Psalms", "Proverbs", "Isaiah", "Jeremiah", "Ezekiel",
    "Daniel", "Hosea", "Joel", "Amos", "Obadiah", "Jonah", "Micah", "Nahum",
    "Haggai", "Mark", "Luke", "John", "Acts", "Romans", "Galatians",
    "Ephesians", "Titus", "Hebrews", "James", "Jude", "Wisdom", "Tobit",
    "Judith", "Baruch", "Susanna",
]


def load_lengths() -> dict[str, dict[int, int]]:
    out: dict[str, dict[int, int]] = {}
    for p in KJV.glob("*.json"):
        if p.name == "manifest.json":
            continue
        data = json.loads(p.read_text())
        chs: dict[int, int] = {}
        for ch, verses in data.items():
            try:
                n = int(ch)
            except ValueError:
                continue
            nums = [int(v) for v in verses.keys() if str(v).isdigit()]
            if nums:
                chs[n] = max(nums)
        out[p.stem] = chs
    return out


LENGTHS = load_lengths()


def tidy_book(raw: str) -> str:
    s = re.sub(r"\s+", " ", raw.strip())
    s = re.sub(r"(\d)([A-Za-z])", r"\1 \2", s)
    s = s.replace("Thessalonians", "Thessalonians").replace("Thess ", "Thessalonians ")
    replacements = {
        "1 Thess": "1 Thessalonians",
        "2 Thess": "2 Thessalonians",
        "1 Tim": "1 Timothy",
        "2 Tim": "2 Timothy",
        "1 Cor": "1 Corinthians",
        "2 Cor": "2 Corinthians",
        "1 Pet": "1 Peter",
        "2 Pet": "2 Peter",
        "1 Sam": "1 Samuel",
        "2 Sam": "2 Samuel",
        "1 Kgs": "1 Kings",
        "2 Kgs": "2 Kings",
        "1 Chr": "1 Chronicles",
        "2 Chr": "2 Chronicles",
        "Ecclus.": "Ecclesiasticus",
        "Ecclus": "Ecclesiasticus",
        "Wisd.": "Wisdom",
        "Wisd": "Wisdom",
        "Colos.": "Colossians",
        "Colos": "Colossians",
        "Deut.": "Deuteronomy",
        "Deut": "Deuteronomy",
        "Rev.": "Revelation",
        "Heb.": "Hebrews",
        "Matt.": "Matthew",
        "Matt": "Matthew",
    }
    for a, b in sorted(replacements.items(), key=lambda kv: -len(kv[0])):
        if s.startswith(a) and (len(s) == len(a) or not s[len(a)].isalpha()):
            s = b + s[len(a):]
            break
    return s.strip()


def split_book_spec(ref: str) -> tuple[str, str]:
    s = tidy_book(ref)
    for name in BOOK_NAMES:
        if s.lower().startswith(name.lower()):
            rest = s[len(name):].strip()
            return name, rest
    m = re.match(r"^(.+?)\s+(\d.*)$", s)
    if m:
        return tidy_book(m.group(1)), m.group(2).strip()
    return s, ""


def expand_spec(book: str, spec: str) -> str:
    spec = spec.replace("–", "-").replace("—", "-").replace("−", "-")
    spec = re.sub(r"\s+", "", spec)
    spec = spec.replace("&", "&")
    # Broken biblegateway encoding: 21:17:1-37 means 21:17-37
    m = re.fullmatch(r"(\d+):(\d+):1-(\d+)", spec)
    if m:
        spec = f"{m.group(1)}:{m.group(2)}-{m.group(3)}"
    bid = NAME_TO_ID.get(book.lower())
    def last_verse(ch: int) -> int | None:
        return LENGTHS.get(bid or "", {}).get(ch)

    m = re.fullmatch(r"(\d+):(\d+)-(\d+):999", spec)
    if m:
        last = last_verse(int(m.group(3)))
        spec = f"{m.group(1)}:{m.group(2)}-{m.group(3)}:{last}" if last else f"{m.group(1)}:{m.group(2)}-{m.group(3)}-end"
    m = re.fullmatch(r"(\d+):(\d+)&(\d+)", spec)
    if m:
        last = last_verse(int(m.group(3)))
        spec = f"{m.group(1)}:{m.group(2)}-{m.group(3)}:{last}" if last else f"{m.group(1)}:{m.group(2)}-{m.group(3)}-end"
    if not spec:
        return book
    if re.fullmatch(r"\d+:\d+-\d+:\d+", spec):
        return f"{book} {spec}"
    if re.fullmatch(r"\d+:\d+-\d+", spec):
        return f"{book} {spec}"
    if re.fullmatch(r"\d+-\d+:\d+", spec):
        return f"{book} {spec}"
    if re.fullmatch(r"\d+-\d+", spec):
        return f"{book} {spec}"
    if re.fullmatch(r"\d+", spec):
        return f"{book} {spec}"
    m = re.fullmatch(r"(\d+):(\d+)", spec)
    if m:
        last = last_verse(int(m.group(1)))
        if last and last != int(m.group(2)):
            return f"{book} {m.group(1)}:{m.group(2)}-{last}"
        if last:
            return f"{book} {m.group(1)}:{m.group(2)}"
        return f"{book} {m.group(1)}:{m.group(2)}-end"
    return f"{book} {spec}" if spec else book


def polish(ref: str) -> str:
    book, spec = split_book_spec(ref)
    return expand_spec(book, spec)


def visible_text(td: str) -> str:
    t = re.sub(r"<[^>]+>", " ", td)
    t = unescape(t)
    t = t.replace("\xa0", " ")
    t = re.sub(r"\s+", " ", t).strip()
    return t


def hrefs(td: str) -> list[str]:
    return re.findall(r'HREF\s*=\s*"([^"]+)"', td, flags=re.I)


def from_biblegateway(href: str) -> str | None:
    if "biblegateway" not in href.lower():
        return None
    q = parse_qs(urlparse(href.replace("&", "&")).query)
    raw = q.get("search", [""])[0]
    s = unquote(raw).replace("+", " ").strip()
    s = re.sub(r"\s+", " ", s)
    return s or None


def from_apocrypha(href: str, td: str) -> str | None:
    m = re.search(r"apocrypha/([a-z0-9]+)\.html(?:#([0-9.]+))?", href, re.I)
    if not m:
        return None
    book = APOC_BOOK.get(m.group(1).lower())
    if not book:
        return None
    vis = visible_text(td)
    vis = re.sub(
        r"^(Ecclesiasticus|Ecclus\.?|Wisdom|Wisd\.?|Sirach|Tobit|Judith|Baruch|Bel and the Dragon|Bel|Susanna)\s*",
        "",
        vis,
        flags=re.I,
    )
    vis = vis.strip()
    frag = m.group(2) or ""
    if vis and re.search(r"\d", vis):
        return polish(f"{book} {vis}")
    if frag:
        return polish(f"{book} {frag.replace('.', ':')}")
    return book


def bounds(spec: str):
    spec = spec.replace(" ", "").replace("–", "-")
    if not spec:
        return None
    m = re.fullmatch(r"(\d+):(\d+)-(\d+):(\d+)", spec)
    if m:
        return int(m.group(1)), int(m.group(2)), int(m.group(3)), int(m.group(4))
    m = re.fullmatch(r"(\d+):(\d+)-(\d+)", spec)
    if m:
        c, a, b = int(m.group(1)), int(m.group(2)), int(m.group(3))
        if b < a:
            return "inverted"
        return c, a, c, b
    m = re.fullmatch(r"(\d+)-(\d+):(\d+)", spec)
    if m:
        return int(m.group(1)), 1, int(m.group(2)), int(m.group(3))
    m = re.fullmatch(r"(\d+):(\d+)", spec)
    if m:
        return int(m.group(1)), int(m.group(2)), int(m.group(1)), None
    m = re.fullmatch(r"(\d+)-(\d+)", spec)
    if m:
        return int(m.group(1)), 1, int(m.group(2)), None
    m = re.fullmatch(r"(\d+)", spec)
    if m:
        c = int(m.group(1))
        return c, 1, c, None
    return None


def format_span(book: str, c1: int, v1: int, c2: int, v2: int | None) -> str:
    bid = NAME_TO_ID.get(book.lower())
    last2 = LENGTHS.get(bid or "", {}).get(c2)
    last1 = LENGTHS.get(bid or "", {}).get(c1)
    if v2 is None:
        v2 = last2
        if v2 is None:
            if c1 == c2 and v1 == 1:
                return f"{book} {c1}"
            return f"{book} {c1}:{v1}-end" if c1 == c2 else f"{book} {c1}:{v1}-{c2}-end"
    if c1 == c2:
        if v1 == 1 and last1 and v2 >= last1:
            return f"{book} {c1}"
        if v1 == v2:
            return expand_spec(book, f"{c1}:{v1}")
        return f"{book} {c1}:{v1}-{v2}"
    if v1 == 1 and last2 and v2 >= last2:
        return f"{book} {c1}-{c2}"
    return f"{book} {c1}:{v1}-{c2}:{v2}"


def merge_same_book(book: str, refs: list[str], visible: str) -> str:
    specs = [split_book_spec(r)[1] for r in refs]
    parsed = [bounds(s) for s in specs]
    if any(p == "inverted" or p is None for p in parsed):
        vis = visible.replace("–", "-").replace("&", "-")
        for name in BOOK_NAMES:
            if vis.lower().startswith(name.lower()):
                vis = vis[len(name):].strip()
                break
        vis = re.sub(r"[^0-9:\-]+", "-", vis).strip("-")
        vis = re.sub(r"-{2,}", "-", vis)
        if vis:
            return polish(f"{book} {vis}")
    start = parsed[0]
    end = parsed[-1]
    assert isinstance(start, tuple) and isinstance(end, tuple)
    return format_span(book, start[0], start[1], end[2], end[3])


def lesson_from_td(td: str) -> str:
    links = hrefs(td)
    vis = visible_text(td)
    searches: list[str] = []
    for href in links:
        if "saints.html" in href or "/notes/" in href:
            continue
        bg = from_biblegateway(href)
        if bg:
            searches.append(bg)
            continue
        ap = from_apocrypha(href, td)
        if ap:
            searches.append(ap)
    if not searches:
        if vis and re.search(r"\d", vis):
            return polish(vis)
        return ""
    if len(searches) == 1:
        return polish(searches[0])
    books = [split_book_spec(s)[0] for s in searches]
    if len(set(books)) == 1:
        return merge_same_book(books[0], searches, vis)
    return " & ".join(polish(s) for s in searches)



def parse_month(html: str, month: int) -> dict[int, dict]:
    rows = re.findall(r"<TR\b[^>]*>(.*?)</TR>", html, flags=re.I | re.S)
    out: dict[int, dict] = {}
    for row in rows:
        dm = re.search(r'NAME\s*=\s*"Day(\d+)"', row, flags=re.I)
        if not dm:
            continue
        day = int(dm.group(1))
        tds = re.findall(r"<TD\b[^>]*>(.*?)</TD>", row, flags=re.I | re.S)
        day_idx = next((i for i, td in enumerate(tds) if re.search(r'NAME\s*=\s*"Day\d+"', td, re.I)), None)
        if day_idx is None:
            continue
        lesson_tds = tds[day_idx + 3 : day_idx + 7]
        if len(lesson_tds) < 4:
            raise SystemExit(f"{MONTHS[month-1]} {day}: expected 4 lesson cells, got {len(lesson_tds)}")
        out[day] = {
            "mp": {"psalms": [], "first": lesson_from_td(lesson_tds[0]), "second": lesson_from_td(lesson_tds[1])},
            "ep": {"psalms": [], "first": lesson_from_td(lesson_tds[2]), "second": lesson_from_td(lesson_tds[3])},
        }
    return out


def main() -> None:
    table: dict[str, dict] = {}
    for i, name in enumerate(MONTHS):
        month = i + 1
        html = (SRC / f"{name}.html").read_text(encoding="latin-1")
        days = parse_month(html, month)
        expect = DAYS_IN_MONTH[i]
        missing = [d for d in range(1, expect + 1) if d not in days]
        if missing:
            raise SystemExit(f"{name} missing days {missing}")
        extra = [d for d in days if d < 1 or d > expect]
        if extra:
            raise SystemExit(f"{name} extra days {extra}")
        for day, row in days.items():
            table[f"{month:02d}-{day:02d}"] = row
        print(f"{name:12} days={len(days)}")

    empty = []
    for mmdd, row in table.items():
        for office in ("mp", "ep"):
            for field in ("first", "second"):
                if not row[office][field]:
                    empty.append(f"{mmdd} {office}.{field}")
    if empty:
        print("EMPTY", len(empty))
        for e in empty:
            print(" ", e)
        raise SystemExit("empty lessons")

    OUT.write_text(json.dumps(table, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("wrote", OUT, "days", len(table))

    def show(k: str) -> None:
        r = table[k]
        print(f"  {k}  MP {r['mp']['first']!r} / {r['mp']['second']!r}  EP {r['ep']['first']!r} / {r['ep']['second']!r}")

    for d in ["01-01", "01-02", "01-06", "02-29", "03-01", "03-25", "04-01", "06-04", "07-27", "08-06", "10-16", "10-29", "11-01", "12-25", "12-31"]:
        show(d)


if __name__ == "__main__":
    main()
