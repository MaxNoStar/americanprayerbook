#!/usr/bin/env python3
"""Parse EEBO-TCP A32977 (1687 Homilies, CC0) into public/homilies JSON."""

from __future__ import annotations

import json
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]

NS = "{http://www.tei-c.org/ns/1.0}"

BOOK1_TITLES = [
    "A Fruitful Exhortation to the Reading of Holy Scripture",
    "Of the Misery of All Mankind",
    "Of the Salvation of All Mankind",
    "Of the True and Lively Faith",
    "Of Good Works",
    "Of Christian Love and Charity",
    "Against Swearing and Perjury",
    "Of Falling from God",
    "Against the Fear of Death",
    "Of Good Order and Obedience",
    "Against Whoredom and Uncleanness",
    "Against Contention and Brawling",
]

BOOK2_TITLES = [
    "Of the Right Use of the Church",
    "Against Peril of Idolatry",
    "Of Repairing and Keeping Clean of Churches",
    "Of Good Works: First of Fasting",
    "Against Gluttony and Drunkenness",
    "Against Excess of Apparel",
    "Of Prayer",
    "Of the Place and Time of Prayer",
    "Of Common Prayer and Sacraments",
    "Of the Reverend Estimation of God's Word",
    "Of Alms-doing",
    "Of the Nativity of Christ",
    "Of the Passion of Christ",
    "Of the Resurrection of Christ",
    "Of the Worthy Receiving of the Sacrament",
    "Of the Gifts of the Holy Ghost",
    "For the Rogation-days",
    "Of the State of Matrimony",
    "Against Idleness",
    "Of Repentance",
    "Against Disobedience and Wilful Rebellion",
]

ORDINALS = {
    1: "The First Part",
    2: "The Second Part",
    3: "The Third Part",
    4: "The Fourth Part",
    5: "The Fifth Part",
    6: "The Sixth Part",
    7: "The Seventh Part",
}


def local(tag: str) -> str:
    return tag.split("}")[-1] if tag else ""


def clean_text(s: str) -> str:
    s = s.replace("\u017f", "s")  # long s
    s = s.replace("\u01b2", "U")  # Ʋ
    s = s.replace("\u0131", "i")
    s = s.replace("\u00ad", "")  # soft hyphen
    s = s.replace("\u204e", ".")
    s = s.replace("\u25aa", ".")
    s = s.replace("\u25ab", ".")
    s = re.sub(r"[ \t]+\n", "\n", s)
    s = re.sub(r"\s+", " ", s)
    s = s.replace(" .", ".").replace(" ,", ",").replace(" ;", ";")
    s = s.replace(" :", ":").replace(" ?", "?").replace(" !", "!")
    s = re.sub(r"\s+([)”’'])", r"\1", s)
    s = re.sub(r"([“‘(])\s+", r"\1", s)
    return s.strip()


def text_of(el: ET.Element) -> str:
    chunks: list[str] = []

    def walk(node: ET.Element) -> None:
        tag = local(node.tag)
        if tag == "note":
            return
        if tag in {"pb", "gap"}:
            chunks.append(" ")
            return
        if tag == "g":
            ref = node.get("ref") or ""
            if ref in {"char:EOLhyphen", "char:EOLunhyphen"}:
                pass
            elif ref == "char:punc":
                inner = "".join(node.itertext())
                chunks.append(inner if inner.strip() else ".")
            else:
                chunks.append("".join(node.itertext()))
            return
        if node.text:
            chunks.append(node.text)
        for child in list(node):
            walk(child)
            if child.tail:
                chunks.append(child.tail)

    walk(el)
    return clean_text("".join(chunks))


def head_of(el: ET.Element) -> str:
    head = el.find(f"{NS}head")
    return text_of(head) if head is not None else ""


def paragraphs_of(el: ET.Element) -> list[str]:
    out: list[str] = []
    for child in list(el):
        tag = local(child.tag)
        kind = child.get("type")
        if tag == "p":
            t = text_of(child)
            if t:
                out.append(t)
        elif tag == "div" and kind == "prayer":
            title = head_of(child)
            if title:
                out.append(title)
            out.extend(paragraphs_of(child))
        elif tag in {"head", "pb", "trailer", "note"}:
            continue
    return out


def parts_of(el: ET.Element) -> list[dict]:
    nested = [c for c in list(el) if local(c.tag) == "div" and c.get("type") == "part"]
    extras = [
        c
        for c in list(el)
        if local(c.tag) == "div" and c.get("type") in {"prayer", "exhortation"}
    ]
    if nested:
        parts = []
        for i, part in enumerate(nested, 1):
            n = int(part.get("n") or i)
            paras = paragraphs_of(part)
            if not paras:
                continue
            parts.append({"n": n, "title": ORDINALS.get(n, f"Part {n}"), "paragraphs": paras})
        for extra in extras:
            paras = paragraphs_of(extra)
            title = head_of(extra) or ("A Prayer" if extra.get("type") == "prayer" else "An Exhortation")
            if paras:
                parts.append({"n": len(parts) + 1, "title": tidy_title(title), "paragraphs": paras})
        return parts
    paras = paragraphs_of(el)
    return [{"n": 1, "title": "The First Part", "paragraphs": paras}] if paras else []


def tidy_title(s: str) -> str:
    s = clean_text(s)
    s = re.sub(r"\s+", " ", s).strip(" .")
    s = s.replace("GOOD-FRIDAY", "Good Friday").replace("EASTER-DAY", "Easter Day")
    if s.lower().startswith("the prayer"):
        return "A Prayer"
    if "thanksgiving" in s.lower() and "rebellion" in s.lower():
        return "A Thanksgiving for the Suppression of the Last Rebellion"
    if "perambulation" in s.lower() or (s.lower().startswith("an exhortation") and "rogation" in s.lower()):
        return "An Exhortation for Rogation Week"
    return s


def extract_raw(path: Path) -> tuple[list[dict], dict | None]:
    root = ET.parse(path).getroot()
    homilies = root.findall(f".//{NS}div[@type='homily']")
    raw = []
    for h in homilies:
        raw.append({"fullTitle": head_of(h), "parts": parts_of(h)})
    exhortation = None
    for d in root.findall(f".//{NS}div[@type='exhortation']"):
        paras = paragraphs_of(d)
        if paras:
            exhortation = {
                "n": 0,
                "title": "An Exhortation for Rogation Week",
                "paragraphs": paras,
            }
            break
    return raw, exhortation


def build_library(raw: list[dict], exhortation: dict | None) -> list[dict]:
    if len(raw) != 34:
        raise SystemExit(f"expected 34 homily divs, got {len(raw)}")

    book1 = []
    for i, item in enumerate(raw[:12], 1):
        book1.append(pack(1, i, BOOK1_TITLES[i - 1], item["fullTitle"], item["parts"]))

    # TCP prints the Good Friday homily as two successive "homilies". Merge them.
    passion_parts = []
    for item in (raw[24], raw[25]):
        for part in item["parts"]:
            passion_parts.append(
                {
                    "n": len(passion_parts) + 1,
                    "title": ORDINALS[len(passion_parts) + 1],
                    "paragraphs": part["paragraphs"],
                }
            )

    book2_src = raw[12:24] + [{"fullTitle": raw[24]["fullTitle"], "parts": passion_parts}] + raw[26:]
    if len(book2_src) != 21:
        raise SystemExit(f"expected 21 second-book homilies, got {len(book2_src)}")

    book2 = []
    for i, item in enumerate(book2_src, 1):
        parts = item["parts"]
        if i == 17 and exhortation:
            parts = parts + [{**exhortation, "n": len(parts) + 1}]
        book2.append(pack(2, i, BOOK2_TITLES[i - 1], item["fullTitle"], parts))
    return book1 + book2


def pack(book: int, n: int, title: str, full_title: str, parts: list[dict]) -> dict:
    cleaned = []
    for i, part in enumerate(parts, 1):
        paras = [p for p in part.get("paragraphs", []) if p]
        if not paras:
            continue
        cleaned.append(
            {
                "n": i,
                "title": part.get("title") or ORDINALS.get(i, f"Part {i}"),
                "paragraphs": paras,
            }
        )
    if not cleaned:
        raise SystemExit(f"homily {book}-{n} has no paragraphs")
    return {
        "id": f"{book}-{n:02d}",
        "book": book,
        "n": n,
        "title": title,
        "fullTitle": tidy_title(full_title) or title,
        "parts": cleaned,
    }


def main() -> None:
    src = Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/homilies/A32977.xml")
    out_dir = Path(sys.argv[2] if len(sys.argv) > 2 else "public/homilies")
    out_dir.mkdir(parents=True, exist_ok=True)
    library = build_library(*extract_raw(src))
    catalog = []
    for h in library:
        dest = out_dir / f"{h['id']}.json"
        dest.write_text(json.dumps(h, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        words = sum(len(p.split()) for part in h["parts"] for p in part["paragraphs"])
        catalog.append(
            {
                "id": h["id"],
                "book": h["book"],
                "n": h["n"],
                "title": h["title"],
                "parts": len(h["parts"]),
                "paragraphs": sum(len(part["paragraphs"]) for part in h["parts"]),
                "words": words,
            }
        )
        print(f"{h['id']}  parts={len(h['parts']):2d}  paras={catalog[-1]['paragraphs']:3d}  words={words:5d}  {h['title']}")
    (out_dir / "manifest.json").write_text(
        json.dumps(catalog, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print("wrote", len(library), "homilies to", out_dir)


if __name__ == "__main__":
    main()
