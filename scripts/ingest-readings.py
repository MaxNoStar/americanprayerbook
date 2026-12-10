#!/usr/bin/env python3
"""Cut the Readings (public/readings) out of public-domain sources.

    python3 -I scripts/ingest-readings.py <sources-dir>            write the readings
    python3 -I scripts/ingest-readings.py <sources-dir> --dump D   write each cleaned source to D
    python3 -I scripts/ingest-readings.py <sources-dir> --proof    list words a scan may have misread
    python3 -I scripts/ingest-readings.py <sources-dir> --only ID  cut and print one reading
    python3 -I scripts/ingest-readings.py <sources-dir> --list     cut every reading, write nothing

--selections FILE reads another selections file (for drafting a batch) in place of
scripts/readings/selections.txt.

<sources-dir> holds one folder per source, named as in SOURCES below, with the plain-text
files from the Christian Classics Ethereal Library (CCEL) and the Internet Archive. They are
treated as data: nothing in them is run.

Every reading is described in scripts/readings/selections.txt: which source, the phrase it
starts with and the phrase it ends with, any omissions, any corrections of the scanned text,
its title, and which days it serves. The script fails if a phrase is missing or is found more
than once, so a reading can never silently drift to the wrong passage.

It writes public/readings/<id>.json, public/readings/manifest.json and
src/data/readings-schedule.ts.
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
SELECTIONS = REPO / "scripts" / "readings" / "selections.txt"
OUT_DIR = REPO / "public" / "readings"
SCHEDULE = REPO / "src" / "data" / "readings-schedule.ts"

NPNF = "Nicene and Post-Nicene Fathers"


def npnf(series: int, vol: int, year: int) -> str:
    first = "First" if series == 1 else "Second"
    return f"A Select Library of the {NPNF}, {first} Series, vol. {vol}, ed. Philip Schaff (New York, {year})"


# Each source: how to clean it, and what a reading from it is credited to. A reading may
# override any of these fields in selections.txt (Hubert's book, say, has a different
# Father for every Sunday).
SOURCES: dict[str, dict] = {
    "augustine-psalms": dict(
        kind="ccel", files=["npnf108.txt"], numbers=True,
        author="Saint Augustine", authorNote="Bishop of Hippo, 354–430",
        work="Expositions on the Book of Psalms",
        translator="the translators of the Oxford Library of the Fathers, condensed by A. Cleveland Coxe",
        edition=npnf(1, 8, 1888), year=1888,
        sourceUrl="https://ccel.org/ccel/schaff/npnf108",
    ),
    "augustine-sermons": dict(
        kind="ccel", files=["npnf106.txt"], numbers=True,
        author="Saint Augustine", authorNote="Bishop of Hippo, 354–430",
        work="Sermons on Selected Lessons of the New Testament",
        translator="R. G. MacMullen",
        edition=npnf(1, 6, 1888), year=1888,
        sourceUrl="https://ccel.org/ccel/schaff/npnf106",
    ),
    "augustine-john": dict(
        kind="ccel", files=["npnf107.txt"], numbers=True,
        author="Saint Augustine", authorNote="Bishop of Hippo, 354–430",
        work="Tractates on the Gospel of St John",
        translator="John Gibb and James Innes",
        edition=npnf(1, 7, 1888), year=1888,
        sourceUrl="https://ccel.org/ccel/schaff/npnf107",
    ),
    "chrysostom-matthew": dict(
        kind="ccel", files=["npnf110.txt"], numbers=True,
        author="Saint John Chrysostom", authorNote="Archbishop of Constantinople, c. 347–407",
        work="Homilies on the Gospel of St Matthew",
        translator="George Prevost, revised by M. B. Riddle",
        edition=npnf(1, 10, 1888), year=1888,
        sourceUrl="https://ccel.org/ccel/schaff/npnf110",
    ),
    "chrysostom-john": dict(
        kind="ccel", files=["npnf114.txt"], numbers=True,
        author="Saint John Chrysostom", authorNote="Archbishop of Constantinople, c. 347–407",
        work="Homilies on the Gospel of St John",
        translator="G. T. Stupart for the Oxford Library of the Fathers",
        edition=npnf(1, 14, 1890), year=1890,
        sourceUrl="https://ccel.org/ccel/schaff/npnf114",
    ),
    "gregory-nazianzen": dict(
        kind="ccel", files=["npnf207.txt"], numbers=True,
        author="Saint Gregory of Nazianzus", authorNote="Archbishop of Constantinople, c. 329–390",
        work="Orations",
        translator="Charles Gordon Browne and James Edward Swallow",
        edition=npnf(2, 7, 1894), year=1894,
        sourceUrl="https://ccel.org/ccel/schaff/npnf207",
    ),
    "leo": dict(
        kind="ccel", files=["npnf212.txt"], numbers=True,
        author="Saint Leo the Great", authorNote="Bishop of Rome, 440–461",
        work="Sermons",
        translator="Charles Lett Feltoe",
        edition=npnf(2, 12, 1895), year=1895,
        sourceUrl="https://ccel.org/ccel/schaff/npnf212",
    ),
    "calvin-psalms": dict(
        kind="ccel", files=[f"calcom{n:02d}.txt" for n in range(8, 13)], numbers=True,
        author="John Calvin", authorNote="Reformer of Geneva, 1509–1564",
        work="Commentary on the Book of Psalms",
        translator="James Anderson",
        edition="Calvin Translation Society (Edinburgh, 1845–1849)", year=1849,
        sourceUrl="https://ccel.org/ccel/calvin/calcom08",
    ),
    "calvin-harmony": dict(
        kind="ccel", files=[f"calcom{n:02d}.txt" for n in range(31, 34)], numbers=True,
        author="John Calvin", authorNote="Reformer of Geneva, 1509–1564",
        work="Commentary on a Harmony of the Evangelists",
        translator="William Pringle",
        edition="Calvin Translation Society (Edinburgh, 1845–1846)", year=1846,
        sourceUrl="https://ccel.org/ccel/calvin/calcom31",
    ),
    "wesley": dict(
        kind="ccel", files=["sermons.txt"], numbers=True,
        author="John Wesley", authorNote="Priest, 1703–1791",
        work="Sermons on Several Occasions",
        translator="", edition="Sermons on Several Occasions, ed. Thomas Jackson (London, 1872)", year=1872,
        sourceUrl="https://ccel.org/ccel/wesley/sermons",
    ),
    "latimer": dict(
        kind="ccel", files=["sermons.txt"], numbers=False,
        author="Hugh Latimer", authorNote="Bishop of Worcester, martyr, c. 1487–1555",
        work="Sermons",
        translator="", edition="Sermons by Hugh Latimer, Everyman's Library (London, 1906)", year=1906,
        sourceUrl="https://ccel.org/ccel/latimer/sermons",
    ),
    "hubert": dict(
        kind="djvu", files=["sundaysandfestiv00hubeuoft_djvu.txt"], numbers=True,
        author="", authorNote="",
        work="Homilies on the Gospels",
        translator="D. G. Hubert",
        edition="D. G. Hubert, Sundays and Festivals with the Fathers of the Church (London, 1901)", year=1901,
        sourceUrl="https://archive.org/details/sundaysandfestiv00hubeuoft",
    ),
    "luther": dict(
        kind="djvu", files=[f"precioussacredwr{n}luth_djvu.txt" for n in range(10, 15)], numbers=True,
        author="Martin Luther", authorNote="Reformer, 1483–1546",
        work="Church Postil: Sermons on the Gospels",
        translator="John Nicholas Lenker and others",
        edition="The Precious and Sacred Writings of Martin Luther, ed. J. N. Lenker (Minneapolis, 1904–1909)", year=1909,
        sourceUrl="https://archive.org/details/precioussacredwr10luth",
    ),
    "andrewes": dict(
        kind="djvu", files=[f"ninetysixsermons0{n}andr_djvu.txt" for n in range(1, 4)], numbers=True,
        author="Lancelot Andrewes", authorNote="Bishop of Winchester, 1555–1626",
        work="Ninety-Six Sermons",
        translator="", edition="Library of Anglo-Catholic Theology (Oxford, 1841–1843)", year=1843,
        sourceUrl="https://archive.org/details/ninetysixsermons01andr",
    ),
    "keble": dict(
        kind="djvu", files=["sermonsforchrist0002kebl_djvu.txt"], numbers=False,
        author="John Keble", authorNote="Priest and poet, 1792–1866",
        work="Sermons for the Christian Year",
        translator="", edition="Sermons for the Christian Year (Oxford: James Parker, 1875–1880)", year=1880,
        sourceUrl="https://archive.org/details/sermonsforchrist0002kebl",
    ),
    "keble-holyweek": dict(
        kind="djvu", dir="keble", files=["sermonsforchrist0005kebl_djvu.txt"], numbers=False,
        author="John Keble", authorNote="Priest and poet, 1792–1866",
        work="Sermons for the Christian Year: Holy Week",
        translator="", edition="Sermons for the Christian Year (Oxford: James Parker, 1876)", year=1876,
        sourceUrl="https://archive.org/details/sermonsforchrist0005kebl",
    ),
    "keble-saints": dict(
        kind="djvu", dir="keble", files=["sermonsforchrist0008kebl_djvu.txt"], numbers=False,
        author="John Keble", authorNote="Priest and poet, 1792–1866",
        work="Sermons for the Christian Year: Saints' Days",
        translator="", edition="Sermons for the Christian Year (Oxford: James Parker, 1877)", year=1877,
        sourceUrl="https://archive.org/details/sermonsforchrist0008kebl",
    ),
    "newman": dict(
        kind="djvu", files=["parochialandp01newmuoft_djvu.txt"], numbers=False,
        author="John Henry Newman", authorNote="Vicar of St Mary's, Oxford, 1801–1890",
        work="Parochial and Plain Sermons, vol. 1",
        translator="", edition="Parochial and Plain Sermons, new edition (London: Rivingtons, 1869)", year=1869,
        sourceUrl="https://archive.org/details/parochialandp01newmuoft",
    ),
    "newman-2": dict(
        kind="djvu", dir="newman", files=["parochialandp02newmuoft_djvu.txt"], numbers=False,
        author="John Henry Newman", authorNote="Vicar of St Mary's, Oxford, 1801–1890",
        work="Parochial and Plain Sermons, vol. 2",
        translator="", edition="Parochial and Plain Sermons, new edition (London: Rivingtons, 1868)", year=1868,
        sourceUrl="https://archive.org/details/parochialandp02newmuoft",
    ),
    "pusey": dict(
        kind="djvu",
        files=[f"a60539620{n}puseuoft_djvu.txt" for n in range(1, 4)],
        numbers=False,
        author="Edward Bouverie Pusey", authorNote="Regius Professor of Hebrew, Oxford, 1800–1882",
        work="Parochial Sermons",
        translator="", edition="Parochial Sermons (Oxford: James Parker, 1868–1886)", year=1886,
        sourceUrl="https://archive.org/details/a605396201puseuoft",
    ),
    "pusey-cathedral": dict(
        kind="djvu", dir="pusey", files=["a605392800puseuoft_djvu.txt"], numbers=False,
        author="Edward Bouverie Pusey", authorNote="Regius Professor of Hebrew, Oxford, 1800–1882",
        work="Parochial and Cathedral Sermons",
        translator="", edition="Parochial and Cathedral Sermons (London: Parker, 1882)", year=1882,
        sourceUrl="https://archive.org/details/a605392800puseuoft",
    ),
    "neale-sermons": dict(
        kind="djvu", files=["sermonspreachedi04neal_djvu.txt"], numbers=False,
        author="J. M. Neale", authorNote="Warden of Sackville College, 1818–1866",
        work="Sermons Preached in Sackville College Chapel, vol. 4",
        translator="", edition="Sermons Preached in Sackville College Chapel, 4th ed. (London: Joseph Masters, 1882)", year=1882,
        sourceUrl="https://archive.org/details/sermonspreachedi04neal",
    ),
    "horne": dict(
        kind="djvu", files=[f"commentaryonbook0{n}horn_djvu.txt" for n in range(1, 4)], numbers=True,
        author="George Horne", authorNote="Bishop of Norwich, 1730–1792",
        work="A Commentary on the Book of Psalms",
        translator="", edition="A Commentary on the Book of Psalms (Glasgow: Collins, 1825)", year=1825,
        sourceUrl="https://archive.org/details/commentaryonbook01horn",
    ),
    "neale": dict(
        kind="djvu", files=[f"commentaryonpsal0{n}nealuoft_djvu.txt" for n in range(1, 5)], numbers=True,
        author="J. M. Neale and R. F. Littledale", authorNote="Priests, 1818–1866 and 1833–1890",
        work="A Commentary on the Psalms from Primitive and Mediaeval Writers",
        translator="", edition="A Commentary on the Psalms (London: Joseph Masters, 1869–1874)", year=1874,
        sourceUrl="https://archive.org/details/commentaryonpsal01nealuoft",
        fixes=[(r"\bLoed\b", "Lord"), (r"\bLOED\b", "LORD")],
    ),
}

CREDIT_FIELDS = ["author", "authorNote", "work", "translator", "edition", "year", "sourceUrl"]


# --- words, for joining words broken at the end of a line and for proofreading scans ---

_WORDS: set[str] | None = None


def words(sources: Path) -> set[str]:
    """English words: the system list, plus every word of the proofread CCEL texts."""
    global _WORDS
    if _WORDS is None:
        found: set[str] = set()
        dict_path = Path("/usr/share/dict/words")
        if dict_path.exists():
            found |= {w.strip().lower() for w in dict_path.read_text(encoding="utf-8", errors="ignore").split()}
        for key, src in SOURCES.items():
            if src["kind"] != "ccel":
                continue
            for name in src["files"]:
                p = sources / key / name
                if p.exists():
                    found |= {w.lower() for w in re.findall(r"[A-Za-z]+", p.read_text(encoding="utf-8", errors="ignore"))}
        _WORDS = found
    return _WORDS


def is_word(w: str, vocab: set[str]) -> bool:
    w = w.lower().strip("'’")
    if not w:
        return True
    if w in vocab:
        return True
    for suffix in ("s", "es", "ed", "d", "ing", "eth", "th", "est", "st", "ly", "'s", "’s"):
        if w.endswith(suffix) and w[: -len(suffix)] in vocab:
            return True
    return False


# --- cleaning ---

def ccel_paragraphs(text: str) -> list[str]:
    """CCEL plain text: indented paragraphs between blank lines; footnotes after rules."""
    out: list[str] = []
    block: list[str] = []

    def flush() -> None:
        if not block:
            return
        s = ""
        for line in block:
            line = line.strip()
            if s.endswith("-") and not s.endswith("--") and re.search(r"[A-Za-z]-$", s):
                s += line  # a compound broken after its hyphen
            elif s.endswith("--"):
                s += line
            else:
                s = f"{s} {line}" if s else line
        block.clear()
        if re.match(r"^\[\d+\]", s):  # a footnote
            return
        if re.fullmatch(r"(?:(?:Psalm|Matthew|Mark|Luke|John) \d+:\d+(?:-\d+)?(?:; )?)+", s.strip()):
            return  # Calvin's heading for the verses that follow

        s = re.sub(r"\s*\[\d+\]", "", s)  # footnote markers
        s = re.sub(r"\s*\[[^\[\]]{0,400}?--\s*[A-Z]\.\]", "", s)  # editors' bracketed notes
        s = re.sub(r"\s+", " ", s).strip()
        if s:
            out.append(s)

    for line in text.split("\n"):
        if not line.strip() or re.match(r"^\s*_{10,}\s*$", line):
            flush()
            continue
        block.append(line)
    flush()
    return out


TERMINAL = tuple('.!?:;"”’)')


def djvu_paragraphs(text: str, vocab: set[str]) -> list[str]:
    """Internet Archive OCR: pages are a running head between blank lines; words broken
    across lines with a hyphen; paragraphs separated by one blank line."""
    lines = [re.sub(r" {2,}", " ", l.rstrip()) for l in text.split("\n")]
    blocks: list[tuple[int, list[str]]] = []  # (blank lines before, lines)
    blanks = 0
    cur: list[str] = []
    for line in lines:
        if not line.strip():
            if cur:
                blocks.append((blanks, cur))
                cur = []
                blanks = 0
            blanks += 1
            continue
        cur.append(line.strip())
    if cur:
        blocks.append((blanks, cur))

    def running_head(i: int) -> bool:
        before, ls = blocks[i]
        if len(ls) != 1:
            return False
        s = ls[0]
        if len(s) > 80:
            return False
        if re.fullmatch(r"[\divxlcIVXLC.,'’\s*•]{1,8}", s):
            return True  # a page number alone
        if before < 2:
            return False
        letters = [c for c in s if c.isalpha()]
        upper = sum(c.isupper() for c in letters)
        has_num = re.search(r"(^\s*\d{1,4}\b)|(\b\d{1,4}\s*$)", s) is not None
        return has_num or (letters and upper / len(letters) > 0.6)

    # A page that ends on a full line runs on into the next; one that ends on a short
    # line ended its paragraph there.
    lengths = sorted(len(l) for _, ls in blocks if len(ls) > 3 for l in ls)
    full = lengths[len(lengths) * 3 // 4] if lengths else 60

    paras: list[str] = []
    last_line = 0
    page_break = False
    for i, (before, ls) in enumerate(blocks):
        if running_head(i):
            page_break = True
            continue
        s = join_lines(ls, vocab)
        if paras and page_break:
            prev = paras[-1]
            runs_on = (
                not prev.endswith(TERMINAL)
                or re.match(r"^[a-z]", s) is not None
                or (last_line >= 0.85 * full and not re.match(r"^(\d{1,3}|[IVXL]{1,6})\.\s", s))
            )
            if runs_on:
                paras[-1] = join_lines([prev, s], vocab)
                page_break = False
                last_line = len(ls[-1])
                continue
        page_break = False
        paras.append(s)
        last_line = len(ls[-1])
    return [tidy_ocr(p) for p in paras if p.strip()]


def join_lines(ls: list[str], vocab: set[str]) -> str:
    s = ""
    for line in ls:
        line = line.strip()
        if not s:
            s = line
            continue
        m = re.search(r"([A-Za-z]+)-$", s)
        if m and not s.endswith("--"):
            head = m.group(1)
            tail_m = re.match(r"([A-Za-z]+)", line)
            tail = tail_m.group(1) if tail_m else ""
            if tail and is_word(head + tail, vocab) and not (is_word(head, vocab) and is_word(tail, vocab) and not is_word(head + tail, vocab)):
                s = s[:-1] + line  # a word broken at the line's end
            else:
                s = s + line  # a compound: keep its hyphen
        else:
            s = f"{s} {line}"
    return s


def tidy_ocr(s: str) -> str:
    s = s.replace("''", '"').replace(",,", '"').replace("``", '"')
    s = re.sub(r"\s+([;:,.!?])", r"\1", s)
    s = re.sub(r"\s+", " ", s)
    return s.strip()


_CLEAN: dict[str, list[tuple[str, str]]] = {}


def cleaned(sources: Path, key: str) -> list[tuple[str, str]]:
    """[(file name, cleaned text with paragraphs joined by blank lines)] for a source."""
    if key in _CLEAN:
        return _CLEAN[key]
    src = SOURCES[key]
    out = []
    for name in src["files"]:
        p = sources / src.get("dir", key) / name
        if not p.exists():
            raise SystemExit(f"missing source file {p}")
        raw = p.read_text(encoding="utf-8", errors="replace").replace("\r\n", "\n")
        paras = ccel_paragraphs(raw) if src["kind"] == "ccel" else djvu_paragraphs(raw, words(sources))
        text = "\n\n".join(paras)
        for pat, rep in src.get("fixes", []):
            text = re.sub(pat, rep, text)
        out.append((name, text))
    _CLEAN[key] = out
    return out


# --- selections ---

def read_selections(path: Path = SELECTIONS) -> list[dict]:
    items: list[dict] = []
    cur: dict | None = None
    for n, raw in enumerate(path.read_text(encoding="utf-8").split("\n"), 1):
        line = raw.rstrip()
        if not line.strip():
            continue
        if line.lstrip().startswith("#"):
            continue
        m = re.match(r"^([A-Za-z]+):\s?(.*)$", line)
        if not m:
            raise SystemExit(f"selections.txt:{n}: expected 'field: value', got {line!r}")
        field, value = m.group(1), m.group(2).strip()
        if field == "id":
            cur = {"id": value, "omit": [], "fix": [], "line": n}
            items.append(cur)
            continue
        if cur is None:
            raise SystemExit(f"selections.txt:{n}: a reading must begin with 'id:'")
        if field in ("omit", "fix"):
            cur[field].append(value)
        elif field in cur:
            raise SystemExit(f"selections.txt:{n}: {field} given twice for {cur['id']}")
        else:
            cur[field] = value
    ids = [i["id"] for i in items]
    dup = {i for i in ids if ids.count(i) > 1}
    if dup:
        raise SystemExit(f"duplicate reading ids: {sorted(dup)}")
    return items


def phrase(anchor: str) -> re.Pattern:
    toks = anchor.split()
    return re.compile(r"\s+".join(re.escape(t) for t in toks))


def cut(sources: Path, sel: dict) -> str:
    key = sel["source"]
    if key not in SOURCES:
        raise SystemExit(f"{sel['id']}: unknown source {key}")
    files = cleaned(sources, key)
    if sel.get("file"):
        files = [f for f in files if f[0] == sel["file"]]
        if not files:
            raise SystemExit(f"{sel['id']}: no file {sel['file']} in {key}")
    start = phrase(sel["start"])
    hits = [(name, m) for name, text in files for m in start.finditer(text)]
    occurrence = int(sel.get("occurrence", "0") or 0)
    if occurrence:
        if len(hits) < occurrence:
            raise SystemExit(f"{sel['id']}: start phrase found {len(hits)} times, wanted occurrence {occurrence}")
        hits = [hits[occurrence - 1]]
    if len(hits) != 1:
        raise SystemExit(f"{sel['id']}: start phrase found {len(hits)} times: {sel['start']!r}")
    name, m = hits[0]
    text = dict(files)[name]
    end = phrase(sel["end"]).search(text, m.end())
    if not end or end.end() - m.start() > 20000:
        raise SystemExit(f"{sel['id']}: end phrase not found within reach: {sel['end']!r}")
    passage = text[m.start() : end.end()]

    for om in sel["omit"]:
        if " ... " not in om:
            raise SystemExit(f"{sel['id']}: omit needs 'from ... to': {om!r}")
        a, b = om.split(" ... ", 1)
        ma = phrase(a).search(passage)
        if not ma:
            raise SystemExit(f"{sel['id']}: omission start not found: {a!r}")
        mb = phrase(b).search(passage, ma.end())
        if not mb:
            raise SystemExit(f"{sel['id']}: omission end not found: {b!r}")
        whole = (ma.start() == 0 or passage[: ma.start()].endswith("\n\n")) and (
            mb.end() == len(passage) or passage[mb.end() :].startswith("\n\n")
        )
        if whole:
            passage = passage[: ma.start()] + passage[mb.end() :].lstrip("\n")
        else:
            passage = passage[: ma.start()].rstrip() + " … " + passage[mb.end() :].lstrip(" ")
        passage = passage.strip()

    for fx in sel["fix"]:
        # "wrong => right"; right may be empty (to delete stray text), and ¶ stands for a
        # paragraph break, so a scan's false break can be joined ("ends ¶ begins => ends begins").
        if "=>" not in fx:
            raise SystemExit(f"{sel['id']}: fix needs 'wrong => right': {fx!r}")
        wrong, right = (re.sub(r"\s*¶\s*", "\n\n", s.strip()) for s in fx.split("=>", 1))
        if not wrong:
            raise SystemExit(f"{sel['id']}: fix has nothing to replace: {fx!r}")
        if wrong not in passage:
            raise SystemExit(f"{sel['id']}: fix target not found: {wrong!r}")
        passage = passage.replace(wrong, right)
    return passage


def finish(passage: str, numbers: bool) -> list[str]:
    paras = []
    for p in passage.split("\n\n"):
        p = re.sub(r"\s+", " ", p).strip()
        # A note marker taken out leaves its space behind: "Kingdom [959]," → "Kingdom ,".
        p = re.sub(r"(?<=\w)\s+(?=[,;:!?]|\.(?!\s*\.))", "", p)
        if numbers:
            # The verse or section number a paragraph opens with, after its quotation mark if any.
            p = re.sub(r"^([\"“‘']?)\s*(?:\d{1,3}|[IVXL]{1,6})\.\s+(?=\S)", r"\1", p)
            # A verse number the scan printed without its point: "3 I am weary" (not "I am").
            p = re.sub(r"^([\"“‘']?)\s*\d{1,3}\s+(?=[A-Z\"“‘'])", r"\1", p)
        # The edition's own elision: "loved....For" → "loved. … For"; "Lord.” ...This" → "Lord.” … This".
        p = re.sub(r"\s*\.{4}\s*", ". … ", p)
        p = re.sub(r" {2,}", " ", re.sub(r"(?<!\.)\s*\.{3}(?!\.)\s*", " … ", p)).strip()
        # Inside a reference's parentheses: "( c. xiv. 8 )" → "(c. xiv. 8)"; "(Deut. 18:19; )" → "(Deut. 18:19)".
        p = re.sub(r"\(\s+", "(", p)
        p = re.sub(r"[;,]?\s+\)", ")", p)
        p = p.replace("--", "—")
        p = re.sub(r"\s*—\s*", "—", p)
        p = curl(p)
        # A scan leaves a space after an opening quotation mark: “ soul, → “soul,
        p = re.sub(r"([“‘])\s+", r"\1", p)
        if p:
            paras.append(p)
    return paras


def curl(s: str) -> str:
    """Typewriter quotes to printer's quotes."""
    s = re.sub(r'(^|[\s(\[—‘])"', r"\1“", s)
    s = s.replace('"', "”")
    s = re.sub(r"(^|[\s(\[—“])'", r"\1‘", s)
    s = s.replace("'", "’")
    return s


USE = re.compile(r"^(gospel:[a-z0-9-]+|psalm:\d{1,3}(?::\d{1,3}-\d{1,3})?|slot:(?:0[1-9]|[12]\d|30)-(?:mp|ep))$")
TRADITIONS = ("traditional", "anglo-catholic")
VALID_TRADITION_SCOPES = ("both", *TRADITIONS)


def build(sources: Path, sel: dict) -> dict:
    for field in ("source", "start", "end", "title", "uses", "scripture"):
        if not sel.get(field):
            raise SystemExit(f"{sel['id']}: missing {field}")
    src = SOURCES[sel["source"]]
    uses = sel["uses"].split()
    for u in uses:
        if not USE.match(u):
            raise SystemExit(f"{sel['id']}: bad use {u!r}")
    tradition = sel.get("tradition", "both")
    if tradition not in VALID_TRADITION_SCOPES:
        raise SystemExit(f"{sel['id']}: bad tradition {tradition!r}")
    paras = finish(cut(sources, sel), src.get("numbers", False))
    credit = {f: sel.get(f, src.get(f, "")) for f in CREDIT_FIELDS}
    credit["year"] = int(credit["year"])
    if not credit["author"]:
        raise SystemExit(f"{sel['id']}: no author")
    return {
        "id": sel["id"],
        **{k: curl(credit[k]) for k in ("author", "authorNote", "work")},
        "locator": curl(sel.get("locator", "")),
        "title": curl(sel["title"]),
        "scripture": sel["scripture"],
        "uses": uses,
        "tradition": tradition,
        **{k: credit[k] for k in ("translator", "edition", "year", "sourceUrl")},
        "source": sel["source"],
        "parts": [{"n": 1, "title": curl(sel["title"]), "paragraphs": paras}],
    }


def word_count(r: dict) -> int:
    return sum(len(p.split()) for part in r["parts"] for p in part["paragraphs"])


def suspicious(r: dict, vocab: set[str]) -> list[str]:
    odd = []
    for part in r["parts"]:
        for p in part["paragraphs"]:
            for tok in re.findall(r"[^\s—“”‘’\"(),.;:!?\[\]…]+", p):
                core = tok.strip("'’-")
                if not core or re.fullmatch(r"[\d,:\-–]+", core):
                    continue
                if re.search(r"[^A-Za-z'’-]", core) or not all(is_word(w, vocab) for w in core.split("-") if w):
                    odd.append(tok)
    return odd


def schedule_ts(readings: list[dict]) -> str:
    gospel: dict[str, dict[str, str]] = {t: {} for t in TRADITIONS}
    psalms: dict[str, dict[str, list[str]]] = {t: {} for t in TRADITIONS}
    slots: dict[str, dict[str, str]] = {t: {} for t in TRADITIONS}
    for r in readings:
        targets = TRADITIONS if r["tradition"] == "both" else (r["tradition"],)
        for t in targets:
            for u in r["uses"]:
                kind, _, val = u.partition(":")
                if kind == "gospel":
                    if val in gospel[t]:
                        raise SystemExit(f"gospel {val} ({t}) given to both {gospel[t][val]} and {r['id']}")
                    gospel[t][val] = r["id"]
                elif kind == "psalm":
                    psalms[t].setdefault(val, []).append(r["id"])
                elif kind == "slot":
                    if val in slots[t]:
                        raise SystemExit(f"slot {val} ({t}) given to both {slots[t][val]} and {r['id']}")
                    slots[t][val] = r["id"]

    def obj(d: dict, key=lambda k: k, indent: str = "  ") -> str:
        rows = []
        for k in sorted(d, key=key):
            v = d[k]
            rows.append(f"{indent}{json.dumps(k)}: {json.dumps(v, ensure_ascii=False)},")
        return "{\n" + "\n".join(rows) + "\n" + indent[:-2] + "}"

    def by_tradition(m: dict[str, dict], key=lambda k: k) -> str:
        blocks = [f"  {json.dumps(t)}: {obj(m[t], key, '    ')}," for t in TRADITIONS]
        return "{\n" + "\n".join(blocks) + "\n}"

    def psalm_key(k: str) -> tuple:
        n, _, rng = k.partition(":")
        return (int(n), int(rng.split("-")[0]) if rng else 0)

    return (
        "// Generated by scripts/ingest-readings.py from scripts/readings/selections.txt. Do not edit.\n\n"
        "import type { ReadingTraditionId } from \"../lib/office/types\";\n\n"
        "/** The Reading on the Gospel, by tradition and the key of the day's Collect, Epistle and Gospel. */\n"
        f"export const READING_FOR_GOSPEL: Record<ReadingTraditionId, Record<string, string>> = {by_tradition(gospel)};\n\n"
        "/** Readings on a psalm (\"119:33-72\" for a portion of Psalm 119), by tradition, in the order they rotate by month. */\n"
        f"export const READINGS_FOR_PSALM: Record<ReadingTraditionId, Record<string, string[]>> = {by_tradition(psalms, psalm_key)};\n\n"
        "/** The Reading for each office of the thirty-day psalter (\"04-ep\"), by tradition, when no appointed psalm has one. */\n"
        f"export const READING_FOR_SLOT: Record<ReadingTraditionId, Record<string, string>> = {by_tradition(slots)};\n"
    )


def main() -> None:
    args = sys.argv[1:]
    if not args:
        raise SystemExit(__doc__)
    sources = Path(args[0]).expanduser().resolve()

    if "--dump" in args:
        dest = Path(args[args.index("--dump") + 1])
        for key in SOURCES:
            for name, text in cleaned(sources, key):
                d = dest / key
                d.mkdir(parents=True, exist_ok=True)
                (d / name).write_text(text + "\n", encoding="utf-8")
        print("dumped", len(SOURCES), "sources to", dest)
        return

    path = Path(args[args.index("--selections") + 1]) if "--selections" in args else SELECTIONS
    selections = read_selections(path)
    if "--only" in args:
        want = args[args.index("--only") + 1]
        sel = next((s for s in selections if s["id"] == want), None)
        if not sel:
            raise SystemExit(f"no reading {want}")
        r = build(sources, sel)
        print(f"{r['title']}\n{r['author']}, {r['work']} {r['locator']}\n")
        print("\n\n".join(r["parts"][0]["paragraphs"]))
        print(f"\n[{word_count(r)} words]")
        if SOURCES[sel["source"]]["kind"] == "djvu":
            print("check:", " ".join(suspicious(r, words(sources))))
        return

    if "--list" in args:
        failed = 0
        for s in selections:
            try:
                r = build(sources, s)
            except SystemExit as e:
                failed += 1
                print(f"ERROR {e}")
                continue
            n = word_count(r)
            flag = "" if 400 <= n <= 1300 else "  <-- length"
            print(f"{r['id']:32s} {r['tradition']:14s} {n:5d}  {' '.join(r['uses'])}  {r['author']}: {r['title']}{flag}")
        print(f"{len(selections) - failed} readings cut, {failed} failed")
        return

    readings = [build(sources, s) for s in selections]

    if "--proof" in args:
        vocab = words(sources)
        for s, r in zip(selections, readings):
            if SOURCES[s["source"]]["kind"] != "djvu":
                continue
            odd = suspicious(r, vocab)
            if odd:
                print(f"{r['id']}: {' '.join(odd)}")
        return

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    keep = {f"{r['id']}.json" for r in readings} | {"manifest.json"}
    for stale in OUT_DIR.glob("*.json"):
        if stale.name not in keep:
            stale.unlink()
    manifest = []
    for r in readings:
        (OUT_DIR / f"{r['id']}.json").write_text(json.dumps(r, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        n = word_count(r)
        manifest.append(
            {k: r[k] for k in ("id", "author", "authorNote", "work", "locator", "title", "scripture", "uses", "tradition", "year")}
            | {"words": n}
        )
        print(f"{r['id']:28s} {n:5d}  {r['author']}: {r['title']}")
    (OUT_DIR / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    SCHEDULE.write_text(schedule_ts(readings), encoding="utf-8")
    print("wrote", len(readings), "readings")


if __name__ == "__main__":
    main()
