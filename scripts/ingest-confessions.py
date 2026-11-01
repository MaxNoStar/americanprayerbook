#!/usr/bin/env python3
"""Build public/confessions JSON from public-domain Reformation texts.

Augsburg: Triglotta 1921 (Bente/Dau) via Project Wittenberg.
Scots, Heidelberg, Dort, Westminster Confession and Shorter Catechism:
historic English, Public Domain, structured copies used as a conversion aid.
"""

from __future__ import annotations

import html
import json
import re
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]

ROOT = REPO / "public/confessions"
CREEDS = Path("/tmp/creeds")
AUGS = Path("/tmp/augs")


def tidy(text: str) -> str:
    text = html.unescape(text)
    text = text.replace("\xa0", " ").replace("\u2014", "—").replace("\u2013", "–")
    text = re.sub(r"\s+", " ", text)
    return text.strip()


def parse_augsburg_page(path: Path) -> tuple[str, list[str]]:
    raw = path.read_text(errors="replace")
    m = re.search(r"<b><center>(.*?)</center></b>", raw, re.S)
    title = tidy(re.sub(r"<[^>]+>", " ", m.group(1) if m else path.stem))
    title = re.sub(r"_+", "", title).strip(" .")
    body = raw.split("</b>", 1)[-1]
    body = re.split(r"This text was converted", body, maxsplit=1)[0]
    paras: list[str] = []
    for p in re.findall(r"<p[^>]*>(.*?)</p>", body, re.S | re.I):
        t = tidy(re.sub(r"<[^>]+>", " ", p))
        if not t:
            continue
        low = t.lower()
        if low.startswith("[cf."):
            continue
        if "previous page" in low or "next page" in low:
            continue
        if "project wittenberg" in low:
            continue
        paras.append(t)
    return title, paras


def augsburg() -> dict:
    parts = []
    n = 0
    for i in range(0, 30):
        path = AUGS / f"augs-{i:03d}.html"
        title, paras = parse_augsburg_page(path)
        if not paras:
            continue
        title = re.sub(r"^(Article [IVXLCDM]+) (?=[A-Z])", r"\1. ", title)
        n += 1
        parts.append({"n": n, "title": title, "paragraphs": paras})
    return {
        "id": "augsburg",
        "title": "The Augsburg Confession",
        "year": 1530,
        "kicker": "Lutheran · 1530",
        "blurb": "Presented to Charles V at the Diet of Augsburg. English from the 1921 Triglotta (Bente and Dau), public domain.",
        "source": "Triglot Concordia, St. Louis, 1921 (Bente/Dau).",
        "parts": parts,
    }


def load_creed(name: str) -> dict:
    return json.loads((CREEDS / name).read_text())


def scots() -> dict:
    data = load_creed("scots_confession.json")["Data"]
    parts = []
    for i, art in enumerate(data, 1):
        title = f"Chapter {i}. {art['Title'].strip()}"
        parts.append({"n": i, "title": title, "paragraphs": [tidy(art["Content"])]})
    return {
        "id": "scots",
        "title": "The Scots Confession",
        "year": 1560,
        "kicker": "Church of Scotland · 1560",
        "blurb": "The confession of the Scottish Reformation, written chiefly by John Knox and five other Johns.",
        "source": "Scots Confession, 1560. Public domain.",
        "parts": parts,
    }


def qa_para(n: int, question: str, answer: str) -> str:
    return f"Q. {n}. {tidy(question)}\n\nA. {tidy(answer)}"


def heidelberg() -> dict:
    data = load_creed("heidelberg_catechism.json")["Data"]
    by_n = {int(item["Number"]): item for item in data}
    groups = [
        (1, "Of Man’s Misery", 1, 11),
        (2, "Of Man’s Deliverance", 12, 85),
        (3, "Of Thankfulness", 86, 129),
    ]
    parts = []
    for n, title, lo, hi in groups:
        paras = []
        for qn in range(lo, hi + 1):
            item = by_n[qn]
            paras.append(qa_para(qn, item["Question"], item["Answer"]))
        parts.append({"n": n, "title": title, "paragraphs": paras})
    return {
        "id": "heidelberg",
        "title": "The Heidelberg Catechism",
        "year": 1563,
        "kicker": "Reformed · 1563",
        "blurb": "Written for the Palatinate. One hundred twenty-nine questions in three parts: misery, deliverance, and thankfulness.",
        "source": "Heidelberg Catechism, 1563. Public domain.",
        "parts": parts,
    }


def dort() -> dict:
    data = load_creed("canons_of_dort.json")["Data"]
    heads = [
        "Head I. Of Divine Predestination",
        "Head II. Of the Death of Christ, and the Redemption of Men thereby",
        "Heads III & IV. Of the Corruption of Man, his Conversion to God, and the Manner thereof",
        "Head V. Of the Perseverance of the Saints",
    ]
    parts = []
    for i, ch in enumerate(data):
        paras: list[str] = []
        saw_r = False
        for sec in ch["Sections"]:
            label = str(sec["Section"])
            content = tidy(sec["Content"])
            if label.startswith("R"):
                if not saw_r:
                    paras.append("Rejection of Errors")
                    saw_r = True
                paras.append(f"Paragraph {label[1:]}. {content}")
            else:
                num = label[1:] if label[:1] in "A" else label
                paras.append(f"Article {num}. {content}")
        parts.append({"n": i + 1, "title": heads[i], "paragraphs": paras})
    return {
        "id": "dort",
        "title": "The Canons of Dort",
        "year": 1619,
        "kicker": "Dutch Reformed · 1619",
        "blurb": "The five heads of doctrine of the Synod of Dort, with the rejection of errors under each head.",
        "source": "Canons of the Synod of Dort, 1619. Public domain.",
        "parts": parts,
    }


def westminster() -> dict:
    data = load_creed("westminster_confession_of_faith.json")["Data"]
    parts = []
    for ch in data:
        n = int(ch["Chapter"])
        paras = []
        for sec in ch["Sections"]:
            sn = sec.get("Section") or ""
            content = tidy(sec["Content"])
            if str(sn):
                paras.append(f"{sn}. {content}")
            else:
                paras.append(content)
        parts.append({"n": n, "title": f"Chapter {n}. {ch['Title'].strip()}", "paragraphs": paras})
    return {
        "id": "westminster",
        "title": "The Westminster Confession of Faith",
        "year": 1647,
        "kicker": "Westminster Assembly · 1647",
        "blurb": "Thirty-three chapters advised by the Assembly of Divines at Westminster, in the original English of 1647.",
        "source": "Humble Advice of the Assembly of Divines, 1647. Public domain.",
        "parts": parts,
    }


def westminster_shorter() -> dict:
    data = load_creed("westminster_shorter_catechism.json")["Data"]
    by_n = {int(item["Number"]): item for item in data}
    groups = [
        (1, "What Man is to believe concerning God", 1, 38),
        (2, "The Duty which God requires of Man", 39, 84),
        (3, "The Means of Grace, and Prayer", 85, 107),
    ]
    parts = []
    for n, title, lo, hi in groups:
        paras = []
        for qn in range(lo, hi + 1):
            item = by_n[qn]
            paras.append(qa_para(qn, item["Question"], item["Answer"]))
        parts.append({"n": n, "title": title, "paragraphs": paras})
    return {
        "id": "westminster-shorter",
        "title": "The Westminster Shorter Catechism",
        "year": 1647,
        "kicker": "Westminster Assembly · 1647",
        "blurb": "One hundred seven questions, from “What is the chief end of man?” through the Lord’s Prayer.",
        "source": "Shorter Catechism of the Westminster Assembly, 1647. Public domain.",
        "parts": parts,
    }


def meta_of(doc: dict) -> dict:
    paras = sum(len(p["paragraphs"]) for p in doc["parts"])
    words = sum(len(" ".join(p["paragraphs"]).split()) for p in doc["parts"])
    return {
        "id": doc["id"],
        "title": doc["title"],
        "year": doc["year"],
        "kicker": doc["kicker"],
        "blurb": doc["blurb"],
        "parts": len(doc["parts"]),
        "paragraphs": paras,
        "words": words,
    }


def main() -> None:
    ROOT.mkdir(parents=True, exist_ok=True)
    docs = [
        augsburg(),
        scots(),
        heidelberg(),
        dort(),
        westminster(),
        westminster_shorter(),
    ]
    manifest = []
    for doc in docs:
        out = {k: doc[k] for k in ("id", "title", "year", "kicker", "blurb", "source", "parts")}
        (ROOT / f"{doc['id']}.json").write_text(
            json.dumps(out, ensure_ascii=False, separators=(",", ":")),
            encoding="utf-8",
        )
        m = meta_of(doc)
        manifest.append(m)
        start = doc["parts"][0]["paragraphs"][0][:90]
        print(f"{doc['id']:22} parts={m['parts']:3} paras={m['paragraphs']:4} words={m['words']:6} {start!r}")
    (ROOT / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
