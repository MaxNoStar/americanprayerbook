#!/usr/bin/env python3
"""Parse the 1928 American BCP Coverdale Psalter from justus.anglican.org HTML."""

from __future__ import annotations

import json
import re
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]

SRC = Path("/tmp/psalter")
OUT = REPO / "public/bible/bcp1928/psa.json"
URLS = [
    "http://justus.anglican.org/resources/bcp/1928/Psalms1.htm",
    "http://justus.anglican.org/resources/bcp/1928/Psalms2.htm",
    "http://justus.anglican.org/resources/bcp/1928/Psalms3.htm",
]

PSALM_SPLIT = re.compile(r"Psalm\s+(\d+)\.", re.I)
LATIN = re.compile(
    r"^(?:[IVX]+\.\s+)?[A-Z][a-z][A-Za-z ,]*[.?!]\s+"
)
SECTION_119 = re.compile(
    r"(?:Psalm\s+119\.\s*)?[IVX]+\.\s+[A-Z][a-z][A-Za-z ,]*[.?!]\s+"
)
VERSE_NUM = re.compile(r"(?:^|\s)(\d+)\s+(?=[A-Z*“\"'(])")
NOISE = re.compile(
    r"(The End of the Psalter.*)|(Go to Psalms.*)|(Return to the U\. S\..*)|"
    r"(Web author:.*)|(Morning Prayer\.?)|(Evening Prayer\.?)|"
    r"(The (First|Second|Third|Fourth|Fifth|Sixth|Seventh|Eighth|Ninth|Tenth|"
    r"Eleventh|Twelfth|Thirteenth|Fourteenth|Fifteenth|Sixteenth|Seventeenth|"
    r"Eighteenth|Nineteenth|Twentieth|Twenty-first|Twenty-second|Twenty-third|"
    r"Twenty-fourth|Twenty-fifth|Twenty-sixth|Twenty-seventh|Twenty-eighth|"
    r"Twenty-ninth|Thirtieth) Day\.?)|"
    r"(BOOK\s+[IVX]+\.?)",
    re.I | re.S,
)


def html_to_text(raw: str) -> str:
    raw = re.sub(r'<td[^>]*width="200"[^>]*>.*?</td>', "", raw, flags=re.S | re.I)
    raw = re.sub(r'<font color="#999999".*?</font>', "", raw, flags=re.S | re.I)
    raw = re.sub(r"<sup>.*?</sup>", "", raw, flags=re.S | re.I)
    raw = re.sub(r"<br\s*/?>", "\n", raw, flags=re.I)
    raw = re.sub(r"</p>", "\n", raw, flags=re.I)
    raw = re.sub(r"<[^>]+>", "", raw)
    raw = raw.replace("&nbsp;", " ").replace("&", "&").replace("<", "<").replace(">", ">")
    raw = raw.replace("\x0c", " ")
    raw = re.sub(r"[ \t]+", " ", raw)
    raw = re.sub(r" *\n *", "\n", raw)
    return raw


def clean_verse(text: str) -> str:
    text = re.sub(r"\s+", " ", text).strip(" \t\n;*")
    text = text.replace(" *", " *")
    text = re.sub(r"\s+\*", " *", text)
    text = re.sub(r"\*\s+", "* ", text)
    return text.strip()


def parse_verses(body: str, psalm: int) -> tuple[str, dict[str, str]]:
    body = re.sub(r"\s+", " ", body).strip()
    body = NOISE.sub(" ", body)
    body = re.sub(r"\s+", " ", body).strip()

    title = ""
    tm = re.match(r"((?:[IVX]+\.\s+)?[A-Z][a-z][A-Za-z ,]*[.?!])\s+", body)
    if tm:
        title = tm.group(1).replace("I. ", "")
        title = re.sub(r"^[IVX]+\.\s+", "", title).strip()
        body = body[tm.end() :]

    if psalm == 119:
        starts = list(range(9, 177, 8))
        i = [0]

        def inject(_m: re.Match[str]) -> str:
            n = starts[i[0]]
            i[0] += 1
            return f" {n} "

        body = re.sub(r"[IVX]+\.\s+[A-Z][a-z][A-Za-z ,]*[.?!]\s+", inject, body)
        body = re.sub(r"\s+", " ", body).strip()

    verses: dict[int, str] = {}
    matches = list(VERSE_NUM.finditer(body))
    if not matches:
        if body:
            verses[1] = clean_verse(body)
        return title, {str(k): v for k, v in verses.items()}

    first_n = int(matches[0].group(1))
    if matches[0].start() > 0:
        lead = clean_verse(body[: matches[0].start()])
        if lead:
            verses[1 if first_n != 1 else 1] = lead
            if first_n == 1:
                # numbered verse 1 after a latin leftover
                pass

    for i, m in enumerate(matches):
        n = int(m.group(1))
        end = matches[i + 1].start() if i + 1 < len(matches) else len(body)
        verses[n] = clean_verse(body[m.end() : end])

    if 1 not in verses and matches and matches[0].start() > 0:
        verses[1] = clean_verse(body[: matches[0].start()])

    return title, {str(k): verses[k] for k in sorted(verses)}


def parse_file(path: Path) -> dict[int, tuple[str, dict[str, str]]]:
    text = html_to_text(path.read_text(errors="replace"))
    parts = PSALM_SPLIT.split(text)
    out: dict[int, tuple[str, dict[str, str]]] = {}
    # parts: [preamble, num, body, num, body, ...]
    for i in range(1, len(parts), 2):
        n = int(parts[i])
        body = parts[i + 1] if i + 1 < len(parts) else ""
        # stop at next file nav
        body = re.split(r"Psalms\s+1-50", body)[0]
        title, verses = parse_verses(body, n)
        if n in out:
            # Psalm 119 is one heading; extra splits should not happen
            prev_title, prev = out[n]
            merged = dict(prev)
            merged.update(verses)
            out[n] = (prev_title or title, merged)
        else:
            out[n] = (title, verses)
    return out


def main() -> None:
    import urllib.request

    SRC.mkdir(parents=True, exist_ok=True)
    names = ("p1.htm", "p2.htm", "p3.htm")
    for name, url in zip(names, URLS):
        dest = SRC / name
        if not dest.exists() or dest.stat().st_size < 1000:
            urllib.request.urlretrieve(url, dest)

    psalms: dict[int, tuple[str, dict[str, str]]] = {}
    for name in ("p1.htm", "p2.htm", "p3.htm"):
        psalms.update(parse_file(SRC / name))

    payload: dict[str, dict[str, str]] = {}
    titles: dict[str, str] = {}
    for n in range(1, 151):
        if n not in psalms:
            raise SystemExit(f"missing Psalm {n}")
        title, verses = psalms[n]
        if not verses:
            raise SystemExit(f"Psalm {n} has no verses")
        empty = [k for k, v in verses.items() if len(v) < 8]
        if empty:
            raise SystemExit(f"Psalm {n} short verses {empty}: {verses}")
        payload[str(n)] = verses
        if title:
            titles[str(n)] = title

    payload["_titles"] = titles
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(payload, ensure_ascii=False, indent=None, separators=(",", ":")))
    counts = {n: len(payload[str(n)]) for n in range(1, 151)}
    print("psalms", len(counts), "verses", sum(counts.values()))
    print("ps1", counts[1], payload["1"]["1"][:70])
    print("ps23", counts[23], payload["23"]["1"][:70])
    print("ps51", counts[51], payload["51"].get("1", "")[:70])
    print("ps119", counts[119])
    print("ps150", counts[150], payload["150"].get("6", "")[:70])
    leak = []
    for n, vs in payload.items():
        if n.startswith("_"):
            continue
        blob = " ".join(vs.values())
        if "until 1928" in blob.lower() or "web author" in blob.lower() or "Go to Psalms" in blob:
            leak.append(n)
    print("leaks", leak)


if __name__ == "__main__":
    main()
