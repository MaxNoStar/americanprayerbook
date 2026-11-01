#!/usr/bin/env python3
"""Build bundled public-domain Bible JSON and the 1928 lectionary tables."""
from __future__ import annotations

import html
import json
import re
import sys
import urllib.request
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]

ROOT = Path(REPO)
BIBLE_SRC = Path("/tmp/bibles")
OUT_BIBLE = ROOT / "public" / "bible"
OUT_DATA = ROOT / "src" / "data"
LECT_CACHE = Path("/tmp/lectionary")

SKIP_BOOKS = {"FRT", "GLO"}

USFX_TO_ID = {
    "GEN": "gen", "EXO": "exo", "LEV": "lev", "NUM": "num", "DEU": "deu",
    "JOS": "jos", "JDG": "jdg", "RUT": "rut", "1SA": "1sa", "2SA": "2sa",
    "1KI": "1ki", "2KI": "2ki", "1CH": "1ch", "2CH": "2ch", "EZR": "ezr",
    "NEH": "neh", "EST": "est", "JOB": "job", "PSA": "psa", "PRO": "pro",
    "ECC": "ecc", "SNG": "sng", "ISA": "isa", "JER": "jer", "LAM": "lam",
    "EZK": "ezk", "DAN": "dan", "HOS": "hos", "JOL": "jol", "AMO": "amo",
    "OBA": "oba", "JON": "jon", "MIC": "mic", "NAM": "nam", "HAB": "hab",
    "ZEP": "zep", "HAG": "hag", "ZEC": "zec", "MAL": "mal",
    "TOB": "tob", "JDT": "jdt", "ESG": "esg", "WIS": "wis", "SIR": "sir",
    "BAR": "bar", "LJE": "lje", "S3Y": "s3y", "SUS": "sus", "BEL": "bel",
    "1MA": "1ma", "2MA": "2ma", "1ES": "1es", "MAN": "man", "2ES": "2es",
    "PS2": "ps2", "3MA": "3ma", "4MA": "4ma", "DAG": "dag",
    "MAT": "mat", "MRK": "mrk", "LUK": "luk", "JHN": "jhn", "ACT": "act",
    "ROM": "rom", "1CO": "1co", "2CO": "2co", "GAL": "gal", "EPH": "eph",
    "PHP": "php", "COL": "col", "1TH": "1th", "2TH": "2th", "1TI": "1ti",
    "2TI": "2ti", "TIT": "tit", "PHM": "phm", "HEB": "heb", "JAS": "jas",
    "1PE": "1pe", "2PE": "2pe", "1JN": "1jn", "2JN": "2jn", "3JN": "3jn",
    "JUD": "jud", "REV": "rev",
}

BOOK_NAMES = {
    "gen": "Genesis", "exo": "Exodus", "lev": "Leviticus", "num": "Numbers",
    "deu": "Deuteronomy", "jos": "Joshua", "jdg": "Judges", "rut": "Ruth",
    "1sa": "1 Samuel", "2sa": "2 Samuel", "1ki": "1 Kings", "2ki": "2 Kings",
    "1ch": "1 Chronicles", "2ch": "2 Chronicles", "ezr": "Ezra", "neh": "Nehemiah",
    "est": "Esther", "job": "Job", "psa": "Psalms", "pro": "Proverbs",
    "ecc": "Ecclesiastes", "sng": "Song of Songs", "isa": "Isaiah", "jer": "Jeremiah",
    "lam": "Lamentations", "ezk": "Ezekiel", "dan": "Daniel", "hos": "Hosea",
    "jol": "Joel", "amo": "Amos", "oba": "Obadiah", "jon": "Jonah", "mic": "Micah",
    "nam": "Nahum", "hab": "Habakkuk", "zep": "Zephaniah", "hag": "Haggai",
    "zec": "Zechariah", "mal": "Malachi",
    "tob": "Tobit", "jdt": "Judith", "esg": "Greek Esther", "wis": "Wisdom",
    "sir": "Ecclesiasticus", "bar": "Baruch", "lje": "Letter of Jeremiah",
    "s3y": "Song of the Three", "sus": "Susanna", "bel": "Bel and the Dragon",
    "1ma": "1 Maccabees", "2ma": "2 Maccabees", "1es": "1 Esdras",
    "man": "Prayer of Manasseh", "2es": "2 Esdras", "ps2": "Psalm 151",
    "3ma": "3 Maccabees", "4ma": "4 Maccabees", "dag": "Daniel (Greek)",
    "mat": "Matthew", "mrk": "Mark", "luk": "Luke", "jhn": "John", "act": "Acts",
    "rom": "Romans", "1co": "1 Corinthians", "2co": "2 Corinthians", "gal": "Galatians",
    "eph": "Ephesians", "php": "Philippians", "col": "Colossians",
    "1th": "1 Thessalonians", "2th": "2 Thessalonians", "1ti": "1 Timothy",
    "2ti": "2 Timothy", "tit": "Titus", "phm": "Philemon", "heb": "Hebrews",
    "jas": "James", "1pe": "1 Peter", "2pe": "2 Peter", "1jn": "1 John",
    "2jn": "2 John", "3jn": "3 John", "jud": "Jude", "rev": "Revelation",
}

CANON_ORDER = [
    "gen","exo","lev","num","deu","jos","jdg","rut","1sa","2sa","1ki","2ki",
    "1ch","2ch","ezr","neh","est","job","psa","pro","ecc","sng","isa","jer",
    "lam","ezk","dan","hos","jol","amo","oba","jon","mic","nam","hab","zep",
    "hag","zec","mal",
    "tob","jdt","esg","wis","sir","bar","lje","s3y","sus","bel","1ma","2ma",
    "1es","man","2es","ps2","3ma","4ma","dag",
    "mat","mrk","luk","jhn","act","rom","1co","2co","gal","eph","php","col",
    "1th","2th","1ti","2ti","tit","phm","heb","jas","1pe","2pe","1jn","2jn",
    "3jn","jud","rev",
]


def strip_verse(raw: str) -> str:
    raw = re.sub(r"<f\b[^>]*>[\s\S]*?</f>", "", raw)
    raw = re.sub(r"<note\b[^>]*>[\s\S]*?</note>", "", raw)
    raw = re.sub(r"<ref\b[^>]*>[\s\S]*?</ref>", "", raw)
    raw = re.sub(r"<fig\b[^>]*>[\s\S]*?</fig>", "", raw)
    raw = re.sub(r"<w\b[^>]*>", "", raw)
    raw = raw.replace("</w>", "")
    raw = re.sub(r"</?add\b[^>]*>", "", raw)
    raw = re.sub(r"</?it\b[^>]*>", "", raw)
    raw = re.sub(r"</?bd\b[^>]*>", "", raw)
    raw = re.sub(r"<optional\b[^>]*>[\s\S]*?</optional>", "", raw)
    raw = re.sub(r"<[^>]+>", " ", raw)
    raw = html.unescape(raw)
    raw = raw.replace("\xa0", " ").replace("¶", "").replace("*", "")
    raw = re.sub(r"\s+", " ", raw).strip()
    return raw


def parse_usfx(path: Path) -> dict:
    text = path.read_text(encoding="utf-8", errors="replace")
    books: dict[str, dict] = {}
    for m in re.finditer(r'<book\b[^>]*id="([^"]+)"[^>]*>([\s\S]*?)</book>', text):
        usfx_id, body = m.group(1), m.group(2)
        if usfx_id in SKIP_BOOKS:
            continue
        bid = USFX_TO_ID.get(usfx_id)
        if not bid:
            print("skip unknown book", usfx_id, file=sys.stderr)
            continue
        chapters: dict[str, dict[str, str]] = {}
        current_ch = None
        # Walk chapter and verse markers in order
        for token in re.finditer(
            r'<c\s+id="(\d+)"[^>]*/?>|<v\s+id="(\d+)"[^>]*/>([\s\S]*?)<ve\s*/>',
            body,
        ):
            if token.group(1):
                current_ch = token.group(1)
                chapters.setdefault(current_ch, {})
            else:
                if current_ch is None:
                    current_ch = "1"
                    chapters.setdefault(current_ch, {})
                verse_id = token.group(2)
                verse_text = strip_verse(token.group(3))
                if verse_text:
                    chapters[current_ch][verse_id] = verse_text
        if chapters:
            books[bid] = {
                "id": bid,
                "name": BOOK_NAMES.get(bid, bid),
                "chapters": chapters,
            }
    return books


def write_bible(label: str, books: dict) -> None:
    dest = OUT_BIBLE / label
    dest.mkdir(parents=True, exist_ok=True)
    manifest = []
    for bid in CANON_ORDER:
        book = books.get(bid)
        if not book:
            continue
        (dest / f"{bid}.json").write_text(
            json.dumps(book["chapters"], ensure_ascii=False, separators=(",", ":")),
            encoding="utf-8",
        )
        ch_count = len(book["chapters"])
        v_count = sum(len(v) for v in book["chapters"].values())
        manifest.append({
            "id": bid,
            "name": book["name"],
            "chapters": ch_count,
            "verses": v_count,
            "apocrypha": bid in {
                "tob","jdt","esg","wis","sir","bar","lje","s3y","sus","bel",
                "1ma","2ma","1es","man","2es","ps2","3ma","4ma","dag",
            },
        })
        print(f"  {label}/{bid}: {ch_count} ch, {v_count} vv")
    (dest / "manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8"
    )


# --- 1928 lectionary scrape -------------------------------------------------

WEEK_PAGES = [
    ("3BeforeAdvent.html", "3-before-advent"),
    ("2BeforeAdvent.html", "2-before-advent"),
    ("NextBeforeAdvent.html", "next-before-advent"),
    ("Advent1.html", "advent-1"),
    ("Advent2.html", "advent-2"),
    ("Advent3.html", "advent-3"),
    ("Advent4.html", "advent-4"),
    ("ChristmasHolyInnocents.html", "christmas-week"),
    ("Christmas1.html", "christmas-1"),
    ("Christmas2.html", "christmas-2"),
    ("Epiphany1.html", "epiphany-1"),
    ("Epiphany2.html", "epiphany-2"),
    ("Epiphany3.html", "epiphany-3"),
    ("Epiphany4.html", "epiphany-4"),
    ("Epiphany5.html", "epiphany-5"),
    ("Epiphany6.html", "epiphany-6"),
    ("Septuagesima.html", "septuagesima"),
    ("Sexagesima.html", "sexagesima"),
    ("Quinquagesima.html", "quinquagesima"),
    ("Lent1.html", "lent-1"),
    ("Lent2.html", "lent-2"),
    ("Lent3.html", "lent-3"),
    ("Lent4.html", "lent-4"),
    ("Lent5.html", "lent-5"),
    ("HolyWeek.html", "holy-week"),
    ("Easter.html", "easter"),
    ("Easter1.html", "easter-1"),
    ("Easter2.html", "easter-2"),
    ("Easter3.html", "easter-3"),
    ("Easter4.html", "easter-4"),
    ("Easter5.html", "easter-5"),
    ("SunAfterAscension.html", "ascension-week"),
    ("Whitsuntide.html", "whitsun"),
    ("Trinity.html", "trinity"),
    ("Trinity1.html", "trinity-1"),
    ("Trinity2.html", "trinity-2"),
    ("Trinity3.html", "trinity-3"),
    ("Trinity4.html", "trinity-4"),
    ("Trinity5.html", "trinity-5"),
    ("Trinity6.html", "trinity-6"),
    ("Trinity7.html", "trinity-7"),
    ("Trinity8.html", "trinity-8"),
    ("Trinity9.html", "trinity-9"),
    ("Trinity10.html", "trinity-10"),
    ("Trinity11.html", "trinity-11"),
    ("Trinity12.html", "trinity-12"),
    ("Trinity13.html", "trinity-13"),
    ("Trinity14.html", "trinity-14"),
    ("Trinity15.html", "trinity-15"),
    ("Trinity16.html", "trinity-16"),
    ("Trinity17.html", "trinity-17"),
    ("Trinity18.html", "trinity-18"),
    ("Trinity19.html", "trinity-19"),
    ("Trinity20.html", "trinity-20"),
    ("Trinity21.html", "trinity-21"),
    ("Trinity22.html", "trinity-22"),
    ("Trinity23.html", "trinity-23"),
    ("Trinity24.html", "trinity-24"),
]

FIXED_PAGES = [
    ("FixedJan.html", 1),
    ("FixedFeb.html", 2),
    ("FixedMar.html", 3),
    ("FixedApril.html", 4),
    ("FixedMay.html", 5),
    ("FixedJune.html", 6),
    ("FixedJuly.html", 7),
    ("FixedAugust.html", 8),
    ("FixedSeptember.html", 9),
    ("FixedOctober.html", 10),
    ("FixedNov.html", 11),
    ("FixedDec.html", 12),
]

DAY_KEYS = {
    "sunday": "sun", "first sunday": "sun", "second sunday": "sun",
    "third sunday": "sun", "fourth sunday": "sun", "fifth sunday": "sun",
    "sixth sunday": "sun",
    "monday": "mon", "tuesday": "tue", "wednesday": "wed",
    "thursday": "thu", "friday": "fri", "saturday": "sat",
}

PSALM_RE = re.compile(
    r'(?:Psalter/[^"]+"\s*>)?\s*Ps\.?\s*(\d+)(?:[:.]?\s*(\d+)\s*[-–]\s*(\d+))?',
    re.I,
)
LESSON_RE = re.compile(
    r'(?:The\s+)?(First|Second)\s+Lesson\s*(?:<BR\s*/?>|\s|<[^>]+>)*([^<]+)',
    re.I,
)


def fetch(url: str, dest: Path) -> str:
    dest.parent.mkdir(parents=True, exist_ok=True)
    if dest.exists() and dest.stat().st_size > 500:
        return dest.read_text(encoding="latin-1", errors="replace")
    req = urllib.request.Request(url, headers={"User-Agent": "DailyOfficeBuilder/1.0"})
    with urllib.request.urlopen(req, timeout=30) as resp:
        data = resp.read()
    dest.write_bytes(data)
    return data.decode("latin-1", errors="replace")


def clean_ref(s: str) -> str:
    s = html.unescape(s)
    s = re.sub(r"\s+", " ", s).strip(" \n\t.;")
    s = s.replace(" .", ".")
    return s


def tidy_psalm(label: str) -> str:
    label = clean_ref(label)
    label = re.sub(r"<[^>]+>", "", label)
    # "Ps 50." or "Psalm 50. Beatus..." or "Ps 119:1-32"
    m = re.search(
        r"(?:Ps\.?|Psalm)\s*(\d+)(?:\s*[.:]\s*([IVX]+|[A-Za-z].*))?",
        label,
        re.I,
    )
    if not m:
        m2 = re.search(r"(\d+)(?:\s*:\s*(\d+)\s*[-–]\s*(\d+))?", label)
        if not m2:
            return ""
        if m2.group(2):
            return f"Ps {m2.group(1)}:{m2.group(2)}-{m2.group(3)}"
        return f"Ps {m2.group(1)}"
    num = m.group(1)
    rest = (m.group(2) or "").strip()
    # Psalm 119 portions marked with roman section or verse range
    rng = re.search(r"(\d+)\s*[-–]\s*(\d+)", label)
    if rng:
        return f"Ps {num}:{rng.group(1)}-{rng.group(2)}"
    if rest and re.match(r"I+\.?$|IV\.?$|V\.?$|VI+", rest):
        return f"Ps {num}"  # whole remaining handled by verse ranges elsewhere
    return f"Ps {num}"


def extract_offices(html_text: str) -> list[dict]:
    """Pull ordered MP/EP blocks: each First+Second lesson with preceding psalms."""
    # Positions of psalm links
    psalm_hits = [
        (m.start(), tidy_psalm(m.group(1)))
        for m in re.finditer(r'Psalter/[^"]+"\s*>\s*([^<]+)', html_text, re.I)
    ]
    psalm_hits = [(p, s) for p, s in psalm_hits if s]

    firsts = list(LESSON_RE.finditer(html_text))
    # Pair First with the following Second
    offices = []
    i = 0
    while i < len(firsts):
        m = firsts[i]
        kind = m.group(1).lower()
        ref = clean_ref(m.group(2))
        ref = re.split(r"\s+\d+\s+[A-Z]", ref)[0].strip()
        if kind.startswith("second"):
            # stray second — attach to previous if empty
            if offices and not offices[-1]["second"]:
                offices[-1]["second"] = ref
            i += 1
            continue
        second = ""
        if i + 1 < len(firsts) and firsts[i + 1].group(1).lower().startswith("second"):
            second = clean_ref(firsts[i + 1].group(2))
            second = re.split(r"\s+\d+\s+[A-Z]", second)[0].strip()
            i += 2
        else:
            i += 1
        start = offices[-1]["_pos"] if offices else 0
        end = m.start()
        ps = [s for p, s in psalm_hits if start <= p < end]
        # Dedup adjacent
        dedup: list[str] = []
        for s in ps:
            if not dedup or dedup[-1] != s:
                dedup.append(s)
        offices.append({
            "psalms": dedup,
            "first": ref,
            "second": second,
            "_pos": m.start(),
        })
    for o in offices:
        o.pop("_pos", None)
    return offices


def parse_week_page(html_text: str) -> dict:
    offices = extract_offices(html_text)
    # Pair consecutive offices as MP/EP
    weekday = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"]
    out: dict = {}
    pairs = []
    i = 0
    while i < len(offices):
        mp = offices[i]
        ep = offices[i + 1] if i + 1 < len(offices) else {
            "psalms": [], "first": "", "second": "",
        }
        pairs.append((mp, ep))
        i += 2
    titles = []
    for m in re.finditer(r'COLOR="#ff0000">(.*?)</FONT>', html_text, re.I | re.S):
        title = re.sub(r"<[^>]+>", " ", m.group(1))
        title = re.sub(r"\s+", " ", title).strip()
        tl = title.lower()
        if not title or title in {"+", ")"}:
            continue
        if "evening prayer" in tl or tl.startswith(")"):
            continue
        titles.append(title)
    for idx, (mp, ep) in enumerate(pairs):
        if idx < 7:
            key = weekday[idx]
        else:
            key = f"d{idx}"
        title = titles[idx] if idx < len(titles) else key
        # Prefer weekday names from titles
        for name, k in DAY_KEYS.items():
            if title.lower().startswith(name):
                key = k
                break
        out[key] = {"title": title, "mp": mp, "ep": ep}
    return out


def parse_fixed_page(html_text: str, month: int) -> list[dict]:
    offices = extract_offices(html_text)
    titles = []
    for m in re.finditer(r'COLOR="#ff0000">(.*?)</FONT>', html_text, re.I | re.S):
        title = re.sub(r"<[^>]+>", " ", m.group(1))
        title = re.sub(r"\s+", " ", title).strip()
        tl = title.lower()
        if not title or title in {"+", ")"}:
            continue
        if "evening prayer" in tl or tl.startswith(")"):
            continue
        if tl in {"january","february","march","april","may","june","july",
                  "august","september","october","november","december"}:
            continue
        titles.append(title)
    holy = []
    pairs = []
    i = 0
    while i < len(offices):
        mp = offices[i]
        ep = offices[i + 1] if i + 1 < len(offices) else {
            "psalms": [], "first": "", "second": "",
        }
        pairs.append((mp, ep))
        i += 2
    for idx, (mp, ep) in enumerate(pairs):
        title = titles[idx] if idx < len(titles) else f"Holy Day {idx+1}"
        date_m = re.search(
            r"(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2})",
            title,
            re.I,
        )
        day_n = int(date_m.group(2)) if date_m else None
        if day_n is None:
            m2 = re.search(r"\b(\d{1,2})\b", title)
            if m2:
                n = int(m2.group(1))
                if 1 <= n <= 31:
                    day_n = n
        holy.append({
            "month": month,
            "day": day_n,
            "name": title,
            "mp": mp,
            "ep": ep,
        })
    return holy


def cranmer_1662(chapter_counts: dict[str, int]) -> dict:
    """Civil-year daily lessons: OT once, NT thrice, with Apocrypha."""
    ot_seq = []
    ot_books = [
        "gen","exo","lev","num","deu","jos","jdg","rut","1sa","2sa","1ki","2ki",
        "ezr","neh","est","job","pro","ecc","isa","jer","lam","ezk","dan",
        "hos","jol","amo","oba","jon","mic","nam","hab","zep","hag","zec","mal",
        "tob","jdt","wis","sir","bar","1es","1ma","2ma",
    ]
    for bid in ot_books:
        n = chapter_counts.get(bid, 0)
        for ch in range(1, n + 1):
            # Light Cranmer-style omissions
            if bid == "lev" and ch in {11, 12, 13, 14, 15}:
                continue
            if bid == "ezk" and ch in {10, 40, 41, 42, 43, 44, 45, 46, 47}:
                continue
            ot_seq.append(f"{BOOK_NAMES[bid]} {ch}")

    def cycle(books: list[str]) -> list[str]:
        seq = []
        for bid in books:
            n = chapter_counts.get(bid, 0)
            for ch in range(1, n + 1):
                seq.append(f"{BOOK_NAMES[bid]} {ch}")
        return seq

    mp2 = cycle(["mat", "mrk", "luk", "jhn", "act"])
    ep2 = cycle([
        "rom","1co","2co","gal","eph","php","col","1th","2th",
        "1ti","2ti","tit","phm","heb","jas","1pe","2pe","1jn","2jn","3jn","jud",
    ])

    days = {}
    ot_i = mp_i = ep_i = 0
    for month in range(1, 13):
        import calendar
        n = 31 if month in {1, 3, 5, 7, 8, 10, 12} else 30 if month != 2 else 29
        for day in range(1, n + 1):
            a = ot_seq[ot_i % len(ot_seq)]
            ot_i += 1
            b = ot_seq[ot_i % len(ot_seq)]
            ot_i += 1
            days[f"{month:02d}-{day:02d}"] = {
                "mp": {
                    "psalms": [],
                    "first": a,
                    "second": mp2[mp_i % len(mp2)],
                },
                "ep": {
                    "psalms": [],
                    "first": b,
                    "second": ep2[ep_i % len(ep2)],
                },
            }
            mp_i += 1
            ep_i += 1
    return days


def main() -> None:
    skip_bibles = "--lect-only" in sys.argv
    OUT_BIBLE.mkdir(parents=True, exist_ok=True)
    OUT_DATA.mkdir(parents=True, exist_ok=True)
    LECT_CACHE.mkdir(parents=True, exist_ok=True)

    chapter_counts: dict[str, int] = {}
    if not skip_bibles:
        print("Parsing KJV…")
        kjv = parse_usfx(BIBLE_SRC / "eng-kjv_usfx.xml")
        print("KJV books", len(kjv))
        g11 = kjv["gen"]["chapters"]["1"]["1"]
        print("Gen 1:1 KJV:", g11[:80])
        print("Parsing WEBBE…")
        web = parse_usfx(BIBLE_SRC / "eng-webbe_usfx.xml")
        print("WEB books", len(web))
        print("John 3:16 WEB:", web["jhn"]["chapters"]["3"]["16"][:80])
        print("Tobit 1:1 KJV:", kjv.get("tob", {}).get("chapters", {}).get("1", {}).get("1", "MISSING")[:80])
        write_bible("kjv", kjv)
        write_bible("web", web)
        chapter_counts = {bid: len(kjv[bid]["chapters"]) for bid in kjv}
    else:
        # chapter counts from existing KJV manifest
        man = json.loads((OUT_BIBLE / "kjv" / "manifest.json").read_text())
        chapter_counts = {b["id"]: b["chapters"] for b in man}

    print("Scraping 1928 lectionary…")
    base = "http://www.episcopalnet.org/1928bcp/readings/"
    weeks = {}
    for page, key in WEEK_PAGES:
        html_text = fetch(base + page, LECT_CACHE / page)
        weeks[key] = parse_week_page(html_text)
        n = len(weeks[key])
        print(f"  {key}: {n} days")

    holy_days = []
    for page, month in FIXED_PAGES:
        html_text = fetch(base + page, LECT_CACHE / page)
        items = parse_fixed_page(html_text, month)
        holy_days.extend(items)
        print(f"  fixed {month}: {len(items)}")

    lect_1928 = {"weeks": weeks, "holyDays": holy_days}
    (OUT_DATA / "lectionary-1928.json").write_text(
        json.dumps(lect_1928, ensure_ascii=False, indent=2), encoding="utf-8"
    )

    # Original 1662 Table of Lessons is parsed from the IVP 1662IE PDF
    # by scripts/data/parse-1662-table.py. Do not overwrite it with a
    # sequential substitute.
    lect_path = OUT_DATA / "lectionary-1662.json"
    if lect_path.exists():
        print("1662 table left as-is", lect_path, "days",
              len(json.loads(lect_path.read_text(encoding="utf-8"))))
    else:
        print("WARNING: missing lectionary-1662.json; run parse-1662-table.py")
    print("done")


if __name__ == "__main__":
    main()
