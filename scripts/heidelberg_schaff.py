#!/usr/bin/env python3
"""Build public/confessions/heidelberg.json from Philip Schaff's English.

The Heidelberg Catechism as printed, German and English side by side, in
Philip Schaff's *The Creeds of Christendom*, vol. III, first published in
1877, and in the public domain. CCEL keeps the fourth edition online:

    https://ccel.org/ccel/schaff/creeds3/creeds3.iv.vi.html

Save that page and pass its path:

    python3 -I scripts/heidelberg_schaff.py /path/to/creeds3.iv.vi.html

Each printed page is a two-column table, German left and English right, one
row to a block of text. Only the right-hand column is read. A row on the same
page is a new line (the Creed and the Commandments are set a clause to a row);
a page break inside a sentence is joined with a space. Schaff's footnote
markers are dropped.
"""

from __future__ import annotations

import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
OUT = REPO / "public/confessions"

# The book prints Questions 1 and 2 before the First Part. They stay with it,
# as they always have here, so the catechism keeps its three parts.
PARTS = [
    (1, "Of Man’s Misery", 1, 11),
    (2, "Of Man’s Redemption", 12, 85),
    (3, "Of Thankfulness", 86, 129),
]


class Cells(HTMLParser):
    """Every table row's cells, with the page (table) each row is on."""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.rows: list[tuple[int, list[str]]] = []
        self.table = 0
        self.cells: list[str] | None = None
        self.text: list[str] | None = None
        self.skip = 0  # inside a footnote marker

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        a = dict(attrs)
        if self.skip:
            self.skip += tag not in ("br", "img")
            return
        classes = (a.get("class") or "").split()
        if {"Note", "NoteRef", "mnote"} & set(classes):
            self.skip = 1  # a footnote marker, or the footnote CCEL sets beside it
        elif tag == "table":
            self.table += 1
        elif tag == "tr":
            self.cells = []
        elif tag == "td" and self.cells is not None:
            self.text = []
        elif tag == "br" and self.text is not None:
            self.text.append("\n")

    def handle_endtag(self, tag: str) -> None:
        if self.skip:
            if tag not in ("br", "img"):
                self.skip -= 1
            return
        if tag == "td" and self.cells is not None and self.text is not None:
            self.cells.append("".join(self.text))
            self.text = None
        elif tag == "tr" and self.cells is not None:
            self.rows.append((self.table, self.cells))
            self.cells = None

    def handle_data(self, data: str) -> None:
        if not self.skip and self.text is not None:
            self.text.append(data)


# Slips in CCEL's transcription, each checked against the German beside it.
FIXES = {
    "Matt 22:": "Matt. 22:",  # Q. 4, CCEL's link text for the reference
    "commandmen;": "commandment;",  # Q. 4
    "from, thence": "from thence",  # Q. 23, the Creed
    "Christi ascension": "Christ’s ascension",  # Q. 49, Christi Himmelfahrt
    "God sp strictly": "God so strictly",  # Q. 115, so scharf
    "have eo earthly": "have no earthly",  # Q. 121, nichts Irdisches
}
# Letters misread throughout: "thon" for "thou" (Q. 53, 57, 75, 92), "ns" for
# "us" (Q. 18, 106), "arid" for "and" (Q. 101).
MISREAD = [(re.compile(r"\bthon\b"), "thou"), (re.compile(r"\bns\b"), "us"), (re.compile(r"\barid\b"), "and")]


def clean(s: str) -> str:
    s = s.replace(" ", " ")
    s = re.sub(r"[ \t\r\f\v]+", " ", s)
    s = re.sub(r" *\n *", "\n", s)
    s = s.replace("'", "’")
    s = re.sub(r"(^|[\s(—])\"", r"\1“", s)
    s = s.replace('"', "”")
    for wrong, right in FIXES.items():
        s = s.replace(wrong, right)
    for pattern, right in MISREAD:
        s = pattern.sub(right, s)
    return s.strip()


def english(path: Path) -> list[tuple[int, str]]:
    parser = Cells()
    parser.feed(path.read_text(encoding="utf-8"))
    out = []
    for table, cells in parser.rows:
        if len(cells) == 2:
            text = clean(cells[1])
            if text:
                out.append((table, text))
    return out


def parse(path: Path) -> dict[int, tuple[str, str]]:
    """Question number -> (question, answer)."""
    qa: dict[int, tuple[list[str], list[str]]] = {}
    current: list[str] | None = None
    last_table = -1
    n = 0
    for table, text in english(path):
        # Question 80 came in with the second edition, and Schaff sets it in
        # parentheses, "(Question 80. … )". One label is printed "Question33.".
        m = re.fullmatch(r"\(?Question ?(\d+)\.", text)
        if m:
            n = int(m.group(1))
            qa[n] = ([], [])
            current = qa[n][0]
        elif text == "Answer." and n:
            current = qa[n][1]
        elif current is not None and re.fullmatch(r"[A-Z]+ COMMANDMENT\.", text):
            # Question 92 sets each commandment under its own heading.
            current.append("\n" + text.title())
        elif re.fullmatch(r"[—–-]+", text) or text.isupper():
            current = None  # a rule, or a part heading in capitals
        elif current is not None:
            if current and table == last_table:
                current.append("\n")
            elif current:
                current.append("" if current[-1].endswith("\n") else " ")
            current.append(text)
        last_table = table
    out = {k: ("".join(q).strip(), "".join(a).strip()) for k, (q, a) in qa.items()}
    # Question 80 is printed in parentheses; its opening one went with the label.
    q80, a80 = out[80]
    out[80] = (q80, a80.removesuffix(")"))
    return out


def build(path: Path) -> dict:
    qa = parse(path)
    body = "\n".join(q + "\n" + a for q, a in qa.values())
    stale = [wrong for wrong in FIXES if wrong in body]
    if stale:
        raise SystemExit(f"fixes left unapplied: {stale}")
    missing = [k for k in range(1, 130) if k not in qa or not all(qa[k])]
    if missing or len(qa) != 129:
        raise SystemExit(f"expected 129 questions with answers; missing or empty: {missing}")
    parts = []
    for n, title, lo, hi in PARTS:
        paras = [f"Q. {k}. {qa[k][0]}\n\nA. {qa[k][1]}" for k in range(lo, hi + 1)]
        parts.append({"n": n, "title": title, "paragraphs": paras})
    return {
        "id": "heidelberg",
        "title": "The Heidelberg Catechism",
        "year": 1563,
        "kicker": "Reformed · 1563",
        "blurb": "Written for the Palatinate, in one hundred and twenty-nine questions in three parts: misery, redemption and thankfulness. The English is that of Schaff’s Creeds of Christendom, and is in the public domain.",
        "source": "English from Philip Schaff, The Creeds of Christendom, vol. III (1877). Public domain.",
        "parts": parts,
    }


def main() -> None:
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    doc = build(Path(sys.argv[1]))
    (OUT / "heidelberg.json").write_text(json.dumps(doc, ensure_ascii=False, separators=(",", ":")))
    manifest_path = OUT / "manifest.json"
    manifest = json.loads(manifest_path.read_text())
    for entry in manifest:
        if entry["id"] == "heidelberg":
            entry["blurb"] = doc["blurb"]
            paras = [p for part in doc["parts"] for p in part["paragraphs"]]
            entry["parts"] = len(doc["parts"])
            entry["paragraphs"] = len(paras)
            entry["words"] = sum(len(p.split()) for p in paras)
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2))
    print(f"heidelberg: {len(paras)} questions, {sum(len(p.split()) for p in paras)} words")


if __name__ == "__main__":
    main()
