#!/usr/bin/env python3
"""Parse the original 1662 Table of Lessons from the IVP 1662IE PDF."""
from __future__ import annotations

import json
import re
from pathlib import Path

from pypdf import PdfReader

REPO = Path(__file__).resolve().parents[2]

PDF = Path("/tmp/lect/1662.pdf")
OUT = REPO / "src/data/lectionary-1662.json"

MONTHS = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
]
DAYS_IN_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]

# Longest abbreviations first. Single-chapter books are whole-book only.
MULTI_BOOKS: list[tuple[str, str]] = [
    ("1 Thess", "1 Thessalonians"),
    ("2 Thess", "2 Thessalonians"),
    ("1 Tim", "1 Timothy"),
    ("2 Tim", "2 Timothy"),
    ("1 Pet", "1 Peter"),
    ("2 Pet", "2 Peter"),
    ("1 Cor", "1 Corinthians"),
    ("2 Cor", "2 Corinthians"),
    ("1 Sam", "1 Samuel"),
    ("2 Sam", "2 Samuel"),
    ("1 Kgs", "1 Kings"),
    ("2 Kgs", "2 Kings"),
    ("1 John", "1 John"),
    ("Exod", "Exodus"),
    ("Deut", "Deuteronomy"),
    ("Josh", "Joshua"),
    ("Judg", "Judges"),
    ("Ruth", "Ruth"),
    ("Ezra", "Ezra"),
    ("Neh", "Nehemiah"),
    ("Esth", "Esther"),
    ("Prov", "Proverbs"),
    ("Eccl", "Ecclesiastes"),
    ("Ezek", "Ezekiel"),
    ("Joel", "Joel"),
    ("Amos", "Amos"),
    ("Jonah", "Jonah"),
    ("Zeph", "Zephaniah"),
    ("Zech", "Zechariah"),
    ("Mal", "Malachi"),
    ("Tob", "Tobit"),
    ("Jdt", "Judith"),
    ("Wis", "Wisdom"),
    ("Sir", "Ecclesiasticus"),
    ("Bar", "Baruch"),
    ("Matt", "Matthew"),
    ("Mark", "Mark"),
    ("Luke", "Luke"),
    ("John", "John"),
    ("Acts", "Acts"),
    ("Rom", "Romans"),
    ("Gal", "Galatians"),
    ("Eph", "Ephesians"),
    ("Phil", "Philippians"),
    ("Col", "Colossians"),
    ("Titus", "Titus"),
    ("Heb", "Hebrews"),
    ("Jas", "James"),
    ("Rev", "Revelation"),
    ("Gen", "Genesis"),
    ("Lev", "Leviticus"),
    ("Num", "Numbers"),
    ("Isa", "Isaiah"),
    ("Jer", "Jeremiah"),
    ("Lam", "Lamentations"),
    ("Dan", "Daniel"),
    ("Hos", "Hosea"),
    ("Mic", "Micah"),
    ("Nah", "Nahum"),
    ("Hab", "Habakkuk"),
    ("Hag", "Haggai"),
    ("Job", "Job"),
]

WHOLE_BOOKS: list[tuple[str, str]] = [
    ("2 & 3 John", "2 John 1 & 3 John 1"),
    ("2 John", "2 John"),
    ("3 John", "3 John"),
    ("Obad", "Obadiah"),
    ("Phlm", "Philemon"),
    ("Jude", "Jude"),
    ("Bel", "Bel and the Dragon"),
    ("Sus", "Susanna"),
]


def book_alt(pairs: list[tuple[str, str]]) -> str:
    alts = []
    for abbr, _ in pairs:
        alts.append(re.escape(abbr).replace(r"\ ", r"\s+") + r"\.?")
    return "(?:" + "|".join(alts) + ")"


MULTI_RE = book_alt(MULTI_BOOKS)
WHOLE_RE = book_alt(WHOLE_BOOKS)
# Em dash = appointed proper (blank in the daily table). En dash = chapter range.
SPEC_RE = r"(?:—)|(?:\d+:\d+(?:\s*-\s*\d+)?)|(?:\d+\s*[–-]\s*\d+)|(?:\d+)"
DASH_RE = re.compile(r"—$")
BOOK_SPEC_RE = re.compile(rf"(?:^|\s)({MULTI_RE})\s+({SPEC_RE})$", re.I)
WHOLE_END_RE = re.compile(rf"(?:^|\s)({WHOLE_RE})$", re.I)
SPEC_END_RE = re.compile(rf"(?:^|\s)?({SPEC_RE})$")

ABBR_TO_NAME = {a.lower().rstrip("."): n for a, n in MULTI_BOOKS}
ABBR_TO_NAME.update({a.lower().rstrip("."): n for a, n in WHOLE_BOOKS})


def norm_abbr(raw: str) -> str:
    s = re.sub(r"\s+", " ", raw.strip()).rstrip(".").lower()
    s = s.replace(".", "")
    return s


def name_for(abbr: str) -> str:
    key = norm_abbr(abbr)
    # try direct, then collapse inner spaces for "1 john"
    if key in ABBR_TO_NAME:
        return ABBR_TO_NAME[key]
    key2 = re.sub(r"\s+", " ", key)
    if key2 in ABBR_TO_NAME:
        return ABBR_TO_NAME[key2]
    # 1thess etc. not needed
    for a, n in MULTI_BOOKS + WHOLE_BOOKS:
        if norm_abbr(a) == key or norm_abbr(a).replace(" ", "") == key.replace(" ", ""):
            return n
    raise KeyError(abbr)


def norm_spec(spec: str) -> str:
    spec = spec.strip()
    if spec == "—":
        return ""
    spec = spec.replace("–", "-").replace("−", "-")
    spec = re.sub(r"\s+", "", spec)
    return spec


def match_lesson(text: str) -> tuple[str, str | None, str] | None:
    """Return (kind, book_or_none, spec_or_whole) and consume from the right.

    kind: 'dash' | 'book-spec' | 'whole' | 'spec'
    """
    s = text.rstrip()
    if not s:
        return None
    m = DASH_RE.search(s)
    if m:
        return ("dash", None, "—")
    m = BOOK_SPEC_RE.search(s)
    if m:
        return ("book-spec", m.group(1), m.group(2))
    m = WHOLE_END_RE.search(s)
    if m:
        return ("whole", m.group(1), "")
    m = SPEC_END_RE.search(s)
    if m and m.group(1):
        return ("spec", None, m.group(1))
    return None


def consume(text: str, matched: re.Match | str, kind: str, book: str | None, spec: str) -> str:
    s = text.rstrip()
    if kind == "dash":
        return DASH_RE.sub("", s).rstrip()
    if kind == "book-spec":
        return BOOK_SPEC_RE.sub("", s).rstrip()
    if kind == "whole":
        return WHOLE_END_RE.sub("", s).rstrip()
    if kind == "spec":
        return SPEC_END_RE.sub("", s).rstrip()
    return s


def parse_two_lessons(rest: str) -> tuple[tuple, tuple]:
    nt = match_lesson(rest)
    if nt is None:
        raise ValueError(f"no NT lesson in: {rest!r}")
    rest2 = consume(rest, "", nt[0], nt[1], nt[2])
    ot = match_lesson(rest2)
    if ot is None:
        raise ValueError(f"no OT lesson in: {rest!r} (after NT {nt}, left {rest2!r})")
    return ot, nt


def expand(token: tuple, current: str | None) -> tuple[str, str | None]:
    kind, book, spec = token
    if kind == "dash":
        return "", current
    if kind == "whole":
        name = name_for(book or "")
        # 2 & 3 John stored as a combined lesson string already
        if name == "2 John 1 & 3 John 1":
            return name, "3 John"
        return name, name
    if kind == "book-spec":
        name = name_for(book or "")
        sp = norm_spec(spec)
        if not sp:
            return name, name
        return f"{name} {sp}", name
    # spec only
    sp = norm_spec(spec)
    if not sp:
        return "", current
    if not current:
        raise ValueError(f"spec {spec!r} with no current book")
    return f"{current} {sp}", current


DAY_LETTER = re.compile(r"^(\d{1,2})\s+([A-Ga-g])\s+(.*)$")
DAY_BARE = re.compile(r"^(\d{1,2})\s+(.*)$")


def parse_page(text: str) -> tuple[int, str, dict[int, tuple]]:
    compact = re.sub(r"\s+", "", text).upper()
    if "EVENSONG" in compact:
        office = "ep"
    elif "MATTINS" in compact:
        office = "mp"
    else:
        raise ValueError("cannot detect office")

    mh = re.search(
        r"(January|February|March|April|May|June|July|August|September|October|November|December)\s+hath",
        text,
        re.I,
    )
    if not mh:
        raise ValueError("cannot detect month")
    month = MONTHS.index(mh.group(1).title()) + 1

    days: dict[int, tuple] = {}
    for raw in text.splitlines():
        line = raw.strip()
        if not line:
            continue
        m = DAY_LETTER.match(line)
        if not m:
            m2 = DAY_BARE.match(line)
            if not m2:
                continue
            day = int(m2.group(1))
            if day != 29 or month != 2:
                continue
            rest = m2.group(2)
        else:
            day = int(m.group(1))
            rest = m.group(3)
        if day < 1 or day > 31:
            continue
        try:
            ot, nt = parse_two_lessons(rest)
        except ValueError as e:
            raise ValueError(f"{MONTHS[month-1]} {day} {office}: {e}") from e
        days[day] = (ot, nt)
    return month, office, days


def main() -> None:
    reader = PdfReader(str(PDF))
    raw_pages: list[tuple[int, str, dict[int, tuple]]] = []
    for i, page in enumerate(reader.pages):
        text = page.extract_text() or ""
        compact = re.sub(r"\s+", "", text).upper()
        if "HATH" not in compact or ("MATTINS" not in compact and "EVENSONG" not in compact):
            continue
        parsed = parse_page(text)
        raw_pages.append(parsed)
        print(f"page {i+1}: {MONTHS[parsed[0]-1]} {parsed[1]} days={sorted(parsed[2])}")

    # Collect by office then expand in calendar order
    by: dict[tuple[int, int, str], tuple] = {}
    for month, office, days in raw_pages:
        for day, pair in days.items():
            by[(month, day, office)] = pair

    table: dict[str, dict] = {}
    for office in ("mp", "ep"):
        current_ot: str | None = None
        current_nt: str | None = None
        for month in range(1, 13):
            for day in range(1, DAYS_IN_MONTH[month - 1] + 1):
                key = (month, day, office)
                if key not in by:
                    if month == 2 and day == 29:
                        continue
                    raise SystemExit(f"missing {month:02d}-{day:02d} {office}")
                ot_tok, nt_tok = by[key]
                first, current_ot = expand(ot_tok, current_ot)
                second, current_nt = expand(nt_tok, current_nt)
                mmdd = f"{month:02d}-{day:02d}"
                slot = table.setdefault(mmdd, {
                    "mp": {"psalms": [], "first": "", "second": ""},
                    "ep": {"psalms": [], "first": "", "second": ""},
                })
                slot[office]["first"] = first
                slot[office]["second"] = second

    OUT.write_text(json.dumps(table, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("wrote", OUT, "days", len(table))

    def show(mmdd: str) -> None:
        row = table[mmdd]
        print(
            f"  {mmdd}  MP {row['mp']['first']!r} / {row['mp']['second']!r}"
            f"  EP {row['ep']['first']!r} / {row['ep']['second']!r}"
        )

    print("spot checks:")
    for d in ["01-01", "01-02", "01-06", "01-25", "02-02", "02-24", "02-28", "02-29",
              "03-25", "04-25", "04-30", "05-01", "06-11", "06-24", "07-25",
              "08-06", "08-24", "08-26", "08-27", "08-28", "08-29", "08-31",
              "09-01", "09-07", "09-21", "09-29", "10-18", "11-01", "11-22",
              "11-23", "11-30", "12-21", "12-24", "12-25", "12-28", "12-31"]:
        show(d)


if __name__ == "__main__":
    main()
