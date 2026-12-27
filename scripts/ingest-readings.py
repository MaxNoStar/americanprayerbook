#!/usr/bin/env python3
"""Cut the Readings (public/readings) out of public-domain sources.

    python3 -I scripts/ingest-readings.py <sources-dir>            write all readings (full rebuild)
    python3 -I scripts/ingest-readings.py <sources-dir> --merge --selections FILE
                                                                   ingest FILE only, keep existing JSONs
    python3 -I scripts/ingest-readings.py --remove id1,id2,...     delete reading JSONs & rebuild index
    python3 -I scripts/ingest-readings.py --rebuild-index          rebuild manifest & schedule from disk
    python3 -I scripts/ingest-readings.py <sources-dir> --dump D   write cleaned sources to D
    python3 -I scripts/ingest-readings.py <sources-dir> --proof    list words a scan may have misread
    python3 -I scripts/ingest-readings.py [sources-dir] --only ID  cut and print one reading
    python3 -I scripts/ingest-readings.py [sources-dir] --list     cut every reading, write nothing

--selections PATH reads a single selections file or a directory of *.txt files in place of
scripts/readings/.

<sources-dir> holds one folder per source, named as in SOURCES below (or src["dir"]), with
plain-text files from the Christian Classics Ethereal Library (CCEL) and the Internet Archive.
Local Elizabethan Homilies (source: homilies) are read directly from public/homilies/ and do
not require <sources-dir>. Source files are treated as data: nothing in them is run.

Every reading is described in scripts/readings/*.txt: which source, the phrase it starts with
and the phrase it ends with, any omissions, any corrections of the scanned text, its title,
and which days, eves, lessons, or psalms it serves. The script fails if a phrase is missing
or is found more than once, so a reading can never silently drift to the wrong passage.

It writes public/readings/<id>.json, public/readings/manifest.json, and
src/data/readings-schedule.ts.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
DEFAULT_SELECTIONS = REPO / "scripts" / "readings"
SELECTIONS = DEFAULT_SELECTIONS
HOMILIES_DIR = REPO / "public" / "homilies"
OUT_DIR = REPO / "public" / "readings"
SCHEDULE = REPO / "src" / "data" / "readings-schedule.ts"

NPNF = "Nicene and Post-Nicene Fathers"

# Exact canonical 3-letter book keys matching BOOK_NAMES in src/lib/office/scripture.ts.
BOOK_ORDER: tuple[str, ...] = (
    # Old Testament (39)
    "gen", "exo", "lev", "num", "deu", "jos", "jdg", "rut", "1sa", "2sa",
    "1ki", "2ki", "1ch", "2ch", "ezr", "neh", "est", "job", "psa", "pro",
    "ecc", "sng", "isa", "jer", "lam", "ezk", "dan", "hos", "jol", "amo",
    "oba", "jon", "mic", "nam", "hab", "zep", "hag", "zec", "mal",
    # Apocrypha / Deuterocanonical (19)
    "tob", "jdt", "esg", "wis", "sir", "bar", "lje", "s3y", "sus", "bel",
    "1ma", "2ma", "1es", "man", "2es", "ps2", "3ma", "4ma", "dag",
    # New Testament (27)
    "mat", "mrk", "luk", "jhn", "act", "rom", "1co", "2co", "gal", "eph",
    "php", "col", "1th", "2th", "1ti", "2ti", "tit", "phm", "heb", "jas",
    "1pe", "2pe", "1jn", "2jn", "3jn", "jud", "rev",
)
VALID_BOOKS: frozenset[str] = frozenset(BOOK_ORDER)
BOOK_INDEX: dict[str, int] = {b: i for i, b in enumerate(BOOK_ORDER)}


def npnf(series: int, vol: int, year: int) -> str:
    first = "First" if series == 1 else "Second"
    return f"A Select Library of the {NPNF}, {first} Series, vol. {vol}, ed. Philip Schaff (New York, {year})"


# Each source: how to clean it, and what a reading from it is credited to. A reading may
# override any of these fields in scripts/readings/*.txt (Hubert's book, say, has a different
# Father for every Sunday).
SOURCES: dict[str, dict] = {
    # --- Local in-repo Elizabethan Homilies (1687 CC0) ---
    "homilies": dict(
        kind="local-homily",
        files=[f"1-{n:02d}.json" for n in range(1, 13)] + [f"2-{n:02d}.json" for n in range(1, 22)],
        numbers=False,
        author="The Church of England",
        authorNote="First & Second Books of Homilies",
        work="The Second Book of Homilies",
        translator="",
        edition="Certain Sermons or Homilies Appointed to be Read in Churches (London, 1687)",
        year=1687,
        sourceUrl="https://quod.lib.umich.edu/e/eebo/A32977.0001.001",
    ),
    # --- CCEL Nicene and Post-Nicene Fathers (clean UTF-8) ---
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
    "augustine-1john": dict(
        kind="ccel", dir="augustine-john", files=["npnf107.txt"], numbers=True,
        author="Saint Augustine", authorNote="Bishop of Hippo, 354–430",
        work="Homilies on the First Epistle of St John",
        translator="H. Browne, revised by Joseph H. Myers",
        edition=npnf(1, 7, 1888), year=1888,
        sourceUrl="https://ccel.org/ccel/schaff/npnf107",
    ),
    "chrysostom-statues": dict(
        kind="ccel", files=["npnf109.txt"], numbers=True,
        author="Saint John Chrysostom", authorNote="Archbishop of Constantinople, c. 347–407",
        work="Homilies on the Statues and Select Homilies",
        translator="W. R. W. Stephens, T. P. Brandram, and R. Blackburn",
        edition=npnf(1, 9, 1889), year=1889,
        sourceUrl="https://ccel.org/ccel/schaff/npnf109",
    ),
    "chrysostom-matthew": dict(
        kind="ccel", files=["npnf110.txt"], numbers=True,
        author="Saint John Chrysostom", authorNote="Archbishop of Constantinople, c. 347–407",
        work="Homilies on the Gospel of St Matthew",
        translator="George Prevost, revised by M. B. Riddle",
        edition=npnf(1, 10, 1888), year=1888,
        sourceUrl="https://ccel.org/ccel/schaff/npnf110",
    ),
    "chrysostom-acts-romans": dict(
        kind="ccel", files=["npnf111.txt"], numbers=True,
        author="Saint John Chrysostom", authorNote="Archbishop of Constantinople, c. 347–407",
        work="Homilies on the Acts of the Apostles and the Epistle to the Romans",
        translator="J. Walker, J. Sheppard, H. Browne, and J. B. Morris, revised by George B. Stevens",
        edition=npnf(1, 11, 1889), year=1889,
        sourceUrl="https://ccel.org/ccel/schaff/npnf111",
    ),
    "chrysostom-corinthians": dict(
        kind="ccel", files=["npnf112.txt"], numbers=True,
        author="Saint John Chrysostom", authorNote="Archbishop of Constantinople, c. 347–407",
        work="Homilies on the Epistles of St Paul to the Corinthians",
        translator="the translators of the Oxford Library of the Fathers, revised by Talbot W. Chambers",
        edition=npnf(1, 12, 1889), year=1889,
        sourceUrl="https://ccel.org/ccel/schaff/npnf112",
    ),
    "chrysostom-epistles": dict(
        kind="ccel", files=["npnf113.txt"], numbers=True,
        author="Saint John Chrysostom", authorNote="Archbishop of Constantinople, c. 347–407",
        work="Homilies on Galatians, Ephesians, Philippians, Colossians, Thessalonians, Timothy, Titus, and Philemon",
        translator="the translators of the Oxford Library of the Fathers, revised by Gross Alexander, John A. Broadus, and Philip Schaff",
        edition=npnf(1, 13, 1889), year=1889,
        sourceUrl="https://ccel.org/ccel/schaff/npnf113",
    ),
    "chrysostom-john": dict(
        kind="ccel", files=["npnf114.txt"], numbers=True,
        author="Saint John Chrysostom", authorNote="Archbishop of Constantinople, c. 347–407",
        work="Homilies on the Gospel of St John",
        translator="G. T. Stupart for the Oxford Library of the Fathers",
        edition=npnf(1, 14, 1890), year=1890,
        sourceUrl="https://ccel.org/ccel/schaff/npnf114",
    ),
    "chrysostom-hebrews": dict(
        kind="ccel", dir="chrysostom-john", files=["npnf114.txt"], numbers=True,
        author="Saint John Chrysostom", authorNote="Archbishop of Constantinople, c. 347–407",
        work="Homilies on the Epistle to the Hebrews",
        translator="the translators of the Oxford Library of the Fathers, revised by Frederic Gardiner",
        edition=npnf(1, 14, 1890), year=1890,
        sourceUrl="https://ccel.org/ccel/schaff/npnf114",
    ),
    "athanasius": dict(
        kind="ccel", files=["npnf204.txt"], numbers=True,
        author="Saint Athanasius", authorNote="Archbishop of Alexandria, c. 296–373",
        work="Select Works and Letters",
        translator="Archibald Robertson",
        edition=npnf(2, 4, 1892), year=1892,
        sourceUrl="https://ccel.org/ccel/schaff/npnf204",
    ),
    "gregory-nyssa": dict(
        kind="ccel", files=["npnf205.txt"], numbers=True,
        author="Saint Gregory of Nyssa", authorNote="Bishop of Nyssa, c. 335–395",
        work="Dogmatic Treatises and Select Writings",
        translator="William Moore and Henry Austin Wilson",
        edition=npnf(2, 5, 1893), year=1893,
        sourceUrl="https://ccel.org/ccel/schaff/npnf205",
    ),
    "jerome-letters": dict(
        kind="ccel", files=["npnf206.txt"], numbers=True,
        author="Saint Jerome", authorNote="Priest and Doctor, c. 347–420",
        work="Letters and Select Works",
        translator="W. H. Fremantle, G. Lewis, and W. G. Martley",
        edition=npnf(2, 6, 1893), year=1893,
        sourceUrl="https://ccel.org/ccel/schaff/npnf206",
    ),
    "gregory-nazianzen": dict(
        kind="ccel", files=["npnf207.txt"], numbers=True,
        author="Saint Gregory of Nazianzus", authorNote="Archbishop of Constantinople, c. 329–390",
        work="Orations",
        translator="Charles Gordon Browne and James Edward Swallow",
        edition=npnf(2, 7, 1894), year=1894,
        sourceUrl="https://ccel.org/ccel/schaff/npnf207",
    ),
    "basil": dict(
        kind="ccel", files=["npnf208.txt"], numbers=True,
        author="Saint Basil the Great", authorNote="Archbishop of Caesarea, c. 330–379",
        work="Letters and Select Works",
        translator="Blomfield Jackson",
        edition=npnf(2, 8, 1895), year=1895,
        sourceUrl="https://ccel.org/ccel/schaff/npnf208",
    ),
    "ambrose-works": dict(
        kind="ccel", files=["npnf210.txt"], numbers=True,
        author="Saint Ambrose", authorNote="Bishop of Milan, c. 340–397",
        work="Select Works and Letters",
        translator="H. de Romestin, E. de Romestin, and H. T. F. Duckworth",
        edition=npnf(2, 10, 1896), year=1896,
        sourceUrl="https://ccel.org/ccel/schaff/npnf210",
    ),
    "leo": dict(
        kind="ccel", files=["npnf212.txt"], numbers=True,
        author="Saint Leo the Great", authorNote="Bishop of Rome, 440–461",
        work="Sermons",
        translator="Charles Lett Feltoe",
        edition=npnf(2, 12, 1895), year=1895,
        sourceUrl="https://ccel.org/ccel/schaff/npnf212",
    ),
    "gregory-ephraim": dict(
        kind="ccel", files=["npnf213.txt"], numbers=True,
        author="Saint Ephraim the Syrian", authorNote="Deacon of Edessa, c. 306–373",
        work="Select Works",
        translator="John Gwynn and J. T. S. Stopford",
        edition=npnf(2, 13, 1898), year=1898,
        sourceUrl="https://ccel.org/ccel/schaff/npnf213",
    ),
    # --- CCEL Reformers, Whole-Bible Commentators & Classic Divines ---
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
    "calvin-ot": dict(
        kind="ccel",
        files=[f"calcom{n:02d}.txt" for n in (*range(1, 8), *range(13, 31))],
        numbers=True,
        author="John Calvin", authorNote="Reformer of Geneva, 1509–1564",
        work="Commentaries on the Old Testament",
        translator="John King, Charles William Bingham, William Pringle, and John Owen",
        edition="Calvin Translation Society (Edinburgh, 1847–1855)", year=1855,
        sourceUrl="https://ccel.org/ccel/calvin/calcom01",
    ),
    "calvin-nt": dict(
        kind="ccel",
        files=[f"calcom{n:02d}.txt" for n in range(34, 46)],
        numbers=True,
        author="John Calvin", authorNote="Reformer of Geneva, 1509–1564",
        work="Commentaries on the New Testament",
        translator="William Pringle and others",
        edition="Calvin Translation Society (Edinburgh, 1844–1856)", year=1856,
        sourceUrl="https://ccel.org/ccel/calvin/calcom34",
    ),
    "matthew-henry": dict(
        kind="ccel", files=[f"mhc{n}.txt" for n in range(1, 7)], numbers=True,
        author="Matthew Henry", authorNote="Presbyterian divine, 1662–1714",
        work="Commentary on the Whole Bible",
        translator="",
        edition="An Exposition of the Old and New Testaments (London, 1706–1721)", year=1721,
        sourceUrl="https://ccel.org/ccel/henry/mhc1",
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
    "hooker": dict(
        kind="djvu", files=["worksofthatlearn03hookuoft_djvu.txt"], numbers=True,
        author="Richard Hooker", authorNote="Priest and theologian, 1554–1600",
        work="A Learned Discourse of Justification",
        translator="",
        edition="The Works of That Learned and Judicious Divine Mr. Richard Hooker, arranged by John Keble, 7th ed., vol. 3 (Oxford: Clarendon Press, 1888)",
        year=1888,
        sourceUrl="https://archive.org/details/worksofthatlearn03hookuoft",
    ),
    "taylor": dict(
        kind="ccel", files=["holy_living.txt"], numbers=True,
        author="Jeremy Taylor", authorNote="Bishop of Down and Connor, 1613–1667",
        work="The Rule and Exercises of Holy Living",
        translator="", edition="The Rule and Exercises of Holy Living (London, 1857)", year=1857,
        sourceUrl="https://ccel.org/ccel/taylor/holy_living",
    ),
    "ryle-holiness": dict(
        kind="djvu", files=["HolinessJ.C.Ryle1887_djvu.txt"], numbers=True,
        author="J. C. Ryle", authorNote="Bishop of Liverpool, 1816–1900",
        work="Holiness: Its Nature, Hindrances, Difficulties, and Roots",
        translator="",
        edition="Holiness: Its Nature, Hindrances, Difficulties, and Roots, 3rd enlarged ed. (London: William Hunt and Company, 1887)",
        year=1887,
        sourceUrl="https://archive.org/details/HolinessJ.C.Ryle1887",
    ),
    # --- Internet Archive DJVU (Patristic, Lutheran, Classic Anglican, Tractarian, Apocrypha) ---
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
    "luther-epistles": dict(
        kind="djvu", dir="luther",
        files=[f"precioussacredwr0{n}luth_djvu.txt" for n in range(7, 10)],
        numbers=True,
        author="Martin Luther", authorNote="Reformer, 1483–1546",
        work="Church Postil: Sermons on the Epistles",
        translator="John Nicholas Lenker and others",
        edition="The Precious and Sacred Writings of Martin Luther, ed. J. N. Lenker (Minneapolis, 1908–1909)", year=1909,
        sourceUrl="https://archive.org/details/precioussacredwr07luth",
    ),
    "andrewes": dict(
        kind="djvu", files=[f"ninetysixsermons0{n}andr_djvu.txt" for n in range(1, 4)], numbers=True,
        author="Lancelot Andrewes", authorNote="Bishop of Winchester, 1555–1626",
        work="Ninety-Six Sermons",
        translator="", edition="Library of Anglo-Catholic Theology (Oxford, 1841–1843)", year=1843,
        sourceUrl="https://archive.org/details/ninetysixsermons01andr",
    ),
    "andrewes-more": dict(
        kind="djvu", dir="andrewes",
        files=["worksninetysix04andruoft_djvu.txt", "ninetysixsermons05andr_djvu.txt"],
        numbers=True,
        author="Lancelot Andrewes", authorNote="Bishop of Winchester, 1555–1626",
        work="Ninety-Six Sermons",
        translator="", edition="Library of Anglo-Catholic Theology (Oxford, 1841–1843)", year=1843,
        sourceUrl="https://archive.org/details/worksninetysix04andruoft",
    ),
    "keble-advent": dict(
        kind="djvu", dir="keble", files=["sermonsforchrist0001kebl_djvu.txt"], numbers=False,
        author="John Keble", authorNote="Priest and poet, 1792–1866",
        work="Sermons for the Christian Year: Advent to Christmas Eve",
        translator="", edition="Sermons for the Christian Year (Oxford: James Parker, 1875)", year=1875,
        sourceUrl="https://archive.org/details/sermonsforchrist0001kebl",
    ),
    "keble": dict(
        kind="djvu", files=["sermonsforchrist0002kebl_djvu.txt"], numbers=False,
        author="John Keble", authorNote="Priest and poet, 1792–1866",
        work="Sermons for the Christian Year",
        translator="", edition="Sermons for the Christian Year (Oxford: James Parker, 1875–1880)", year=1880,
        sourceUrl="https://archive.org/details/sermonsforchrist0002kebl",
    ),
    "keble-septuagesima": dict(
        kind="djvu", dir="keble", files=["sermonsforchrist0003kebl_djvu.txt"], numbers=False,
        author="John Keble", authorNote="Priest and poet, 1792–1866",
        work="Sermons for the Christian Year: Septuagesima to Ash-Wednesday",
        translator="", edition="Sermons for the Christian Year (Oxford: James Parker, 1879)", year=1879,
        sourceUrl="https://archive.org/details/sermonsforchrist0003kebl",
    ),
    "keble-lent": dict(
        kind="djvu", dir="keble", files=["sermonsforchrist0004kebl_djvu.txt"], numbers=False,
        author="John Keble", authorNote="Priest and poet, 1792–1866",
        work="Sermons for the Christian Year: Lent to Passiontide",
        translator="", edition="Sermons for the Christian Year (Oxford: James Parker, 1875)", year=1875,
        sourceUrl="https://archive.org/details/sermonsforchrist0004kebl",
    ),
    "keble-holyweek": dict(
        kind="djvu", dir="keble", files=["sermonsforchrist0005kebl_djvu.txt"], numbers=False,
        author="John Keble", authorNote="Priest and poet, 1792–1866",
        work="Sermons for the Christian Year: Holy Week",
        translator="", edition="Sermons for the Christian Year (Oxford: James Parker, 1876)", year=1876,
        sourceUrl="https://archive.org/details/sermonsforchrist0005kebl",
    ),
    "keble-easter": dict(
        kind="djvu", dir="keble", files=["sermonsforchrist0006kebl_djvu.txt"], numbers=False,
        author="John Keble", authorNote="Priest and poet, 1792–1866",
        work="Sermons for the Christian Year: Easter to Ascension Day",
        translator="", edition="Sermons for the Christian Year (Oxford: James Parker, 1876)", year=1876,
        sourceUrl="https://archive.org/details/sermonsforchrist0006kebl",
    ),
    "keble-ascension": dict(
        kind="djvu", dir="keble", files=["sermonsforchrist0007kebl_djvu.txt"], numbers=False,
        author="John Keble", authorNote="Priest and poet, 1792–1866",
        work="Sermons for the Christian Year: Ascension Day to Trinity Sunday",
        translator="", edition="Sermons for the Christian Year (Oxford: James Parker, 1876)", year=1876,
        sourceUrl="https://archive.org/details/sermonsforchrist0007kebl",
    ),
    "keble-saints": dict(
        kind="djvu", dir="keble", files=["sermonsforchrist0008kebl_djvu.txt"], numbers=False,
        author="John Keble", authorNote="Priest and poet, 1792–1866",
        work="Sermons for the Christian Year: Saints' Days",
        translator="", edition="Sermons for the Christian Year (Oxford: James Parker, 1877)", year=1877,
        sourceUrl="https://archive.org/details/sermonsforchrist0008kebl",
    ),
    "keble-trinity": dict(
        kind="djvu", dir="keble",
        files=[f"sermonsforchrist00{n:02d}kebl_djvu.txt" for n in range(9, 12)],
        numbers=False,
        author="John Keble", authorNote="Priest and poet, 1792–1866",
        work="Sermons for the Christian Year: Sundays after Trinity",
        translator="", edition="Sermons for the Christian Year (Oxford: James Parker, 1878–1880)", year=1880,
        sourceUrl="https://archive.org/details/sermonsforchrist0009kebl",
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
    "newman-3": dict(
        kind="djvu", dir="newman", files=["parochialplainse03newmuoft_djvu.txt"], numbers=False,
        author="John Henry Newman", authorNote="Vicar of St Mary's, Oxford, 1801–1890",
        work="Parochial and Plain Sermons, vol. 3",
        translator="", edition="Parochial and Plain Sermons, new edition (London: Rivingtons, 1868)", year=1868,
        sourceUrl="https://archive.org/details/parochialplainse03newmuoft",
    ),
    "newman-4": dict(
        kind="djvu", dir="newman", files=["a1261873smrn04newmuoft_djvu.txt"], numbers=False,
        author="John Henry Newman", authorNote="Vicar of St Mary's, Oxford, 1801–1890",
        work="Parochial and Plain Sermons, vol. 4",
        translator="", edition="Parochial and Plain Sermons, new edition (London: Longmans, 1898)", year=1898,
        sourceUrl="https://archive.org/details/a1261873smrn04newmuoft",
    ),
    "newman-5": dict(
        kind="djvu", dir="newman", files=["parochialplainse05newm_djvu.txt"], numbers=False,
        author="John Henry Newman", authorNote="Vicar of St Mary's, Oxford, 1801–1890",
        work="Parochial and Plain Sermons, vol. 5",
        translator="", edition="Parochial and Plain Sermons, new edition (London: Rivingtons, 1879)", year=1879,
        sourceUrl="https://archive.org/details/parochialplainse05newm",
    ),
    "newman-6": dict(
        kind="djvu", dir="newman", files=["parochialplainse06newm_djvu.txt"], numbers=False,
        author="John Henry Newman", authorNote="Vicar of St Mary's, Oxford, 1801–1890",
        work="Parochial and Plain Sermons, vol. 6",
        translator="", edition="Parochial and Plain Sermons, new edition (London: Rivingtons, 1879)", year=1879,
        sourceUrl="https://archive.org/details/parochialplainse06newm",
    ),
    "newman-7": dict(
        kind="djvu", dir="newman", files=["parochialplainse07newm_djvu.txt"], numbers=False,
        author="John Henry Newman", authorNote="Vicar of St Mary's, Oxford, 1801–1890",
        work="Parochial and Plain Sermons, vol. 7",
        translator="", edition="Parochial and Plain Sermons, new edition (London: Rivingtons, 1881)", year=1881,
        sourceUrl="https://archive.org/details/parochialplainse07newm",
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
    "neale-sackville": dict(
        kind="djvu", dir="neale-sermons",
        files=[f"sermonspreachedi0{n}neal_djvu.txt" for n in range(1, 4)],
        numbers=False,
        author="J. M. Neale", authorNote="Warden of Sackville College, 1818–1866",
        work="Sermons Preached in Sackville College Chapel",
        translator="", edition="Sermons Preached in Sackville College Chapel (London: Joseph Masters, 1871–1878)", year=1878,
        sourceUrl="https://archive.org/details/sermonspreachedi01neal",
    ),
    "williams-ot": dict(
        kind="djvu", files=["charactersofoldt00willuoft_djvu.txt"], numbers=False,
        author="Isaac Williams", authorNote="Priest and Tractarian divine, 1802–1865",
        work="The Characters of the Old Testament",
        translator="", edition="The Characters of the Old Testament, in a Series of Sermons (London: Rivingtons, 1870)", year=1870,
        sourceUrl="https://archive.org/details/charactersofoldt00willuoft",
    ),
    "williams-epistles": dict(
        kind="djvu", files=["sermonsonepistle01will_djvu.txt", "sermonsonepistle02will_djvu.txt"], numbers=False,
        author="Isaac Williams", authorNote="Priest and Tractarian divine, 1802–1865",
        work="Sermons on the Epistles and Gospels",
        translator="", edition="Sermons on the Epistles and Gospels for the Sundays and Holy Days Throughout the Year (London: Rivingtons, 1874)", year=1874,
        sourceUrl="https://archive.org/details/sermonsonepistle01will",
    ),
    "ryle-gospels": dict(
        kind="djvu",
        files=[
            "expositorythough01ryle_djvu.txt",
            "expositorythough00ryleiala_djvu.txt",
            "expositorythough05ryle_djvu.txt",
            "expositorythough06ryle_djvu.txt",
            "expositorythough07ryle_djvu.txt",
        ],
        numbers=True,
        author="J. C. Ryle", authorNote="Bishop of Liverpool, 1816–1900",
        work="Expository Thoughts on the Gospels",
        translator="", edition="Expository Thoughts on the Gospels (New York: Robert Carter & Brothers, 1873–1879)", year=1879,
        sourceUrl="https://archive.org/details/expositorythough01ryle",
    ),
    "arnald-apocrypha": dict(
        kind="djvu", files=["criticalcommenta04patr_djvu.txt"], numbers=True,
        author="Richard Arnald", authorNote="Priest and biblical commentator, 1700–1756",
        work="A Critical Commentary upon the Apocrypha",
        translator="", edition="A Critical Commentary and Paraphrase on the Old and New Testament and the Apocrypha, vol. 4 (London: Bagster, 1809)", year=1809,
        sourceUrl="https://archive.org/details/criticalcommenta04patr",
    ),
    "wace-apocrypha": dict(
        kind="djvu", files=["holybibleaccordi01wace_djvu.txt", "holybibleaccordi02wace_djvu.txt"], numbers=True,
        author="Henry Wace", authorNote="Dean of Canterbury, 1836–1924",
        work="The Speaker's Commentary: Apocrypha",
        translator="", edition="The Holy Bible, with an Explanatory and Critical Commentary: Apocrypha, ed. Henry Wace (London: John Murray, 1888)", year=1888,
        sourceUrl="https://archive.org/details/holybibleaccordi02wace",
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


def words(sources: Path | None) -> set[str]:
    """English words: the system list, plus every word of the proofread CCEL texts."""
    global _WORDS
    if _WORDS is None:
        found: set[str] = set()
        dict_path = Path("/usr/share/dict/words")
        if dict_path.exists():
            found |= {w.strip().lower() for w in dict_path.read_text(encoding="utf-8", errors="ignore").split()}
        if sources is not None:
            seen_paths: set[Path] = set()
            for key, src in SOURCES.items():
                if src["kind"] != "ccel":
                    continue
                base = sources / src.get("dir", key)
                for name in src["files"]:
                    p = base / name
                    if p in seen_paths or not p.exists():
                        continue
                    seen_paths.add(p)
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


def local_homily_text(filename: str, part: int | None = None) -> str:
    """Read an Elizabethan Homily JSON directly from public/homilies/."""
    name = filename if filename.endswith(".json") else f"{filename}.json"
    p = HOMILIES_DIR / name
    if not p.exists():
        raise SystemExit(f"missing local homily file {p}")
    data = json.loads(p.read_text(encoding="utf-8"))
    parts = data.get("parts", [])
    if part is not None:
        matched = [pt for pt in parts if pt.get("n") == part]
        if not matched:
            avail = [pt.get("n") for pt in parts]
            raise SystemExit(f"{name}: no part {part} (available: {avail})")
        parts = matched
    paras = [para.strip() for pt in parts for para in pt.get("paragraphs", []) if para.strip()]
    return "\n\n".join(paras)


_CLEAN_FILE: dict[tuple[str, str, int | None], str] = {}


def cleaned_file(sources: Path | None, key: str, name: str, part: int | None = None) -> str:
    """Clean and cache one source file."""
    cache_key = (key, name, part)
    if cache_key in _CLEAN_FILE:
        return _CLEAN_FILE[cache_key]
    src = SOURCES[key]
    kind = src["kind"]
    if kind == "local-homily":
        text = local_homily_text(name, part)
    else:
        if sources is None:
            raise SystemExit(f"source {key!r} requires a <sources-dir> argument")
        p = sources / src.get("dir", key) / name
        if not p.exists():
            raise SystemExit(f"missing source file {p}")
        raw = p.read_text(encoding="utf-8", errors="replace").replace("\r\n", "\n")
        paras = ccel_paragraphs(raw) if kind == "ccel" else djvu_paragraphs(raw, words(sources))
        text = "\n\n".join(paras)
    for pat, rep in src.get("fixes", []):
        text = re.sub(pat, rep, text)
    _CLEAN_FILE[cache_key] = text
    return text


def cleaned(
    sources: Path | None,
    key: str,
    only_file: str | None = None,
    part: int | None = None,
) -> list[tuple[str, str]]:
    """[(file name, cleaned text with paragraphs joined by blank lines)] for a source."""
    src = SOURCES[key]
    if only_file:
        target = only_file
        if src["kind"] == "local-homily" and not target.endswith(".json"):
            target = f"{target}.json"
        if target not in src["files"]:
            raise SystemExit(f"no file {only_file} in {key}")
        return [(target, cleaned_file(sources, key, target, part))]
    return [(name, cleaned_file(sources, key, name, part)) for name in src["files"]]


# --- selections ---

def _read_selections_file(path: Path) -> list[dict]:
    items: list[dict] = []
    cur: dict | None = None
    label = path.name
    for n, raw in enumerate(path.read_text(encoding="utf-8").split("\n"), 1):
        line = raw.rstrip()
        if not line.strip():
            continue
        if line.lstrip().startswith("#"):
            continue
        m = re.match(r"^([A-Za-z]+):\s?(.*)$", line)
        if not m:
            raise SystemExit(f"{label}:{n}: expected 'field: value', got {line!r}")
        field, value = m.group(1), m.group(2).strip()
        if field == "id":
            cur = {"id": value, "omit": [], "fix": [], "line": n, "origin": label}
            items.append(cur)
            continue
        if cur is None:
            raise SystemExit(f"{label}:{n}: a reading must begin with 'id:'")
        if field in ("omit", "fix"):
            cur[field].append(value)
        elif field in cur:
            raise SystemExit(f"{label}:{n}: {field} given twice for {cur['id']}")
        else:
            cur[field] = value
    return items


def read_selections(path: Path = DEFAULT_SELECTIONS) -> list[dict]:
    if not path.exists():
        raise SystemExit(f"selections path not found: {path}")
    if path.is_dir():
        files = sorted(path.glob("*.txt"))
        if not files:
            raise SystemExit(f"no *.txt selection files found in {path}")
        items = [item for f in files for item in _read_selections_file(f)]
    else:
        items = _read_selections_file(path)
    ids = [i["id"] for i in items]
    dup = {i for i in ids if ids.count(i) > 1}
    if dup:
        raise SystemExit(f"duplicate reading ids: {sorted(dup)}")
    return items


def phrase(anchor: str) -> re.Pattern:
    toks = anchor.split()
    return re.compile(r"\s+".join(re.escape(t) for t in toks))


def cut(sources: Path | None, sel: dict) -> str:
    key = sel["source"]
    if key not in SOURCES:
        raise SystemExit(f"{sel['id']}: unknown source {key}")
    part: int | None = None
    if sel.get("part"):
        if SOURCES[key]["kind"] != "local-homily":
            raise SystemExit(f"{sel['id']}: 'part:' is only supported for local-homily sources")
        try:
            part = int(sel["part"])
        except ValueError:
            raise SystemExit(f"{sel['id']}: bad part number {sel['part']!r}")
    files = cleaned(sources, key, only_file=sel.get("file"), part=part)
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


USE = re.compile(
    r"^(?:(?:gospel|ep|eve):[a-z0-9-]+|lesson:[a-z0-9]{3}(?::\d{1,3}(?::\d{1,3}-\d{1,3})?)?|psalm:\d{1,3}(?::\d{1,3}-\d{1,3})?|slot:(?:0[1-9]|[12]\d|30)-(?:mp|ep))$"
)
TRADITIONS = ("traditional", "anglo-catholic")
VALID_TRADITION_SCOPES = ("both", *TRADITIONS)


def validate_use(reading_id: str, u: str) -> None:
    if not USE.match(u):
        raise SystemExit(f"{reading_id}: bad use {u!r}")
    kind, _, val = u.partition(":")
    if kind == "lesson":
        parts = val.split(":")
        book = parts[0]
        if book not in VALID_BOOKS:
            raise SystemExit(f"{reading_id}: unknown lesson book id {book!r} in {u!r}")
        if len(parts) >= 2 and int(parts[1]) < 1:
            raise SystemExit(f"{reading_id}: invalid chapter in {u!r}")
        if len(parts) == 3:
            a, b = (int(x) for x in parts[2].split("-"))
            if a < 1 or b < a:
                raise SystemExit(f"{reading_id}: invalid verse range in {u!r}")
    elif kind == "psalm":
        n_str, _, rng = val.partition(":")
        n = int(n_str)
        if not (1 <= n <= 150):
            raise SystemExit(f"{reading_id}: psalm number out of 1..150 in {u!r}")
        if rng:
            a, b = (int(x) for x in rng.split("-"))
            if a < 1 or b < a:
                raise SystemExit(f"{reading_id}: invalid psalm verse range in {u!r}")


def word_count(r: dict) -> int:
    return sum(len(p.split()) for part in r["parts"] for p in part["paragraphs"])


THML_INDEX_RE = re.compile(r"\*\s+[A-Za-z'‘’]+:\d+")
SUBJECT_INDEX_RE = re.compile(r"\b[A-Za-z]+,\s*\d+(?:,\s*\d+)*;")


def validate_reading(r: dict, *, strict_length: bool = True) -> None:
    rid = r["id"]
    if r["tradition"] not in VALID_TRADITION_SCOPES:
        raise SystemExit(f"{rid}: bad tradition {r['tradition']!r}")
    if not r.get("uses"):
        raise SystemExit(f"{rid}: no uses")
    for u in r["uses"]:
        validate_use(rid, u)
    for field in ("author", "work", "title", "scripture", "edition", "sourceUrl"):
        if not r.get(field):
            raise SystemExit(f"{rid}: missing required field {field}")
    year = int(r["year"])
    if year <= 0 or year > 1930:
        raise SystemExit(f"{rid}: year {year} exceeds 1930 public-domain cutoff")
    if r["tradition"] in ("both", "anglo-catholic"):
        author_l = r["author"].lower()
        source_l = str(r.get("source", "")).lower()
        if "calvin" in author_l or source_l.startswith("calvin"):
            raise SystemExit(f"{rid}: John Calvin is forbidden in anglo-catholic (tradition={r['tradition']!r})")
    if not r.get("parts") or any(not pt.get("paragraphs") for pt in r["parts"]):
        raise SystemExit(f"{rid}: empty paragraphs")
    full_text = "\n\n".join(p for pt in r["parts"] for p in pt["paragraphs"])
    if m := THML_INDEX_RE.search(full_text):
        raise SystemExit(f"{rid}: contains CCEL ThML index syntax ({m.group(0)!r})")
    if m := SUBJECT_INDEX_RE.search(full_text):
        raise SystemExit(f"{rid}: contains back-of-book subject index syntax ({m.group(0)!r})")
    n = word_count(r)
    if strict_length and not (400 <= n <= 1300):
        raise SystemExit(f"{rid}: {n} words outside required 400..1300 range")


def build(sources: Path | None, sel: dict, *, strict_length: bool = True) -> dict:
    for field in ("source", "start", "end", "title", "uses", "scripture"):
        if not sel.get(field):
            raise SystemExit(f"{sel['id']}: missing {field}")
    if sel["source"] not in SOURCES:
        raise SystemExit(f"{sel['id']}: unknown source {sel['source']!r}")
    src = SOURCES[sel["source"]]
    uses = sel["uses"].split()
    for u in uses:
        validate_use(sel["id"], u)
    tradition = sel.get("tradition", "both")
    if tradition not in VALID_TRADITION_SCOPES:
        raise SystemExit(f"{sel['id']}: bad tradition {tradition!r}")
    paras = finish(cut(sources, sel), src.get("numbers", False))
    credit = {f: sel.get(f, src.get(f, "")) for f in CREDIT_FIELDS}
    credit["year"] = int(credit["year"])
    if not credit["author"]:
        raise SystemExit(f"{sel['id']}: no author")
    r = {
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
    validate_reading(r, strict_length=strict_length)
    return r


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
    ep: dict[str, dict[str, str]] = {t: {} for t in TRADITIONS}
    eve: dict[str, dict[str, str]] = {t: {} for t in TRADITIONS}
    lessons: dict[str, dict[str, list[str]]] = {t: {} for t in TRADITIONS}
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
                elif kind == "ep":
                    if val in ep[t]:
                        raise SystemExit(f"ep {val} ({t}) given to both {ep[t][val]} and {r['id']}")
                    ep[t][val] = r["id"]
                elif kind == "eve":
                    if val in eve[t]:
                        raise SystemExit(f"eve {val} ({t}) given to both {eve[t][val]} and {r['id']}")
                    eve[t][val] = r["id"]
                elif kind == "lesson":
                    lessons[t].setdefault(val, []).append(r["id"])
                elif kind == "psalm":
                    psalms[t].setdefault(val, []).append(r["id"])
                elif kind == "slot":
                    if val in slots[t]:
                        raise SystemExit(f"slot {val} ({t}) given to both {slots[t][val]} and {r['id']}")
                    slots[t][val] = r["id"]

    # Deduplicate and deterministically sort array entries on lessons and psalms.
    for table in (lessons, psalms):
        for t in TRADITIONS:
            for k in table[t]:
                table[t][k] = sorted(set(table[t][k]))

    def obj(d: dict, key=lambda k: k, indent: str = "  ") -> str:
        if not d:
            return "{}"
        rows = []
        for k in sorted(d, key=key):
            v = d[k]
            rows.append(f"{indent}{json.dumps(k)}: {json.dumps(v, ensure_ascii=False)},")
        return "{\n" + "\n".join(rows) + "\n" + indent[:-2] + "}"

    def by_tradition(m: dict[str, dict], key=lambda k: k) -> str:
        blocks = [f"  {json.dumps(t)}: {obj(m[t], key, '    ')}," for t in TRADITIONS]
        return "{\n" + "\n".join(blocks) + "\n}"

    def lesson_key(k: str) -> tuple:
        parts = k.split(":")
        book = BOOK_INDEX.get(parts[0], 999)
        ch = int(parts[1]) if len(parts) >= 2 else 0
        if len(parts) == 3:
            a, b = (int(x) for x in parts[2].split("-"))
        else:
            a, b = 0, 0
        return (book, ch, a, b)

    def psalm_key(k: str) -> tuple:
        n, _, rng = k.partition(":")
        if rng:
            a, b = (int(x) for x in rng.split("-"))
        else:
            a, b = 0, 0
        return (int(n), a, b)

    return (
        "// Generated by scripts/ingest-readings.py from scripts/readings/. Do not edit.\n\n"
        "import type { ReadingTraditionId } from \"../lib/office/types.ts\";\n\n"
        "/** The Reading on the Gospel at Morning Prayer, by tradition and the key of the day's Collect, Epistle and Gospel. */\n"
        f"export const READING_FOR_GOSPEL: Record<ReadingTraditionId, Record<string, string>> = {by_tradition(gospel)};\n\n"
        "/** The Reading for Evening Prayer on a Sunday or Holy Day, by tradition and the day's key. */\n"
        f"export const READING_FOR_EP: Record<ReadingTraditionId, Record<string, string>> = {by_tradition(ep)};\n\n"
        "/** The Reading for Evening Prayer on the Eve of a Principal Feast or Red-Letter Holy Day, by tradition and the feast's key. */\n"
        f"export const READING_FOR_EVE: Record<ReadingTraditionId, Record<string, string>> = {by_tradition(eve)};\n\n"
        "/** Readings paired with a scripture lesson (\"gen:1\", \"isa:9:2-7\", or book-level \"isa\"), by tradition. */\n"
        f"export const READINGS_FOR_LESSON: Record<ReadingTraditionId, Record<string, readonly string[]>> = {by_tradition(lessons, lesson_key)};\n\n"
        "/** Readings on a psalm (\"119:33-72\" for a portion of Psalm 119), by tradition. */\n"
        f"export const READINGS_FOR_PSALM: Record<ReadingTraditionId, Record<string, readonly string[]>> = {by_tradition(psalms, psalm_key)};\n\n"
        "/** The fallback Reading for each office of the thirty-day psalter (\"04-ep\"), by tradition. */\n"
        f"export const READING_FOR_SLOT: Record<ReadingTraditionId, Record<string, string>> = {by_tradition(slots)};\n"
    )


def manifest_entry(r: dict) -> dict:
    return (
        {k: r[k] for k in ("id", "author", "authorNote", "work", "locator", "title", "scripture", "uses", "tradition", "year")}
        | {"words": word_count(r)}
    )


def load_disk_readings() -> list[dict]:
    """Load and validate all public/readings/*.json (excluding manifest.json) in deterministic order."""
    if not OUT_DIR.exists():
        raise SystemExit(f"readings directory not found: {OUT_DIR}")
    by_id: dict[str, dict] = {}
    for p in sorted(OUT_DIR.glob("*.json")):
        if p.name == "manifest.json":
            continue
        r = json.loads(p.read_text(encoding="utf-8"))
        if r.get("id") != p.stem:
            raise SystemExit(f"{p.name}: id {r.get('id')!r} does not match filename stem {p.stem!r}")
        validate_reading(r, strict_length=True)
        by_id[r["id"]] = r

    # Order cleanly: existing selections order first (if available), then remaining ids sorted.
    ordered_ids: list[str] = []
    seen: set[str] = set()
    if DEFAULT_SELECTIONS.exists():
        try:
            for s in read_selections(DEFAULT_SELECTIONS):
                sid = s["id"]
                if sid in by_id and sid not in seen:
                    ordered_ids.append(sid)
                    seen.add(sid)
        except SystemExit:
            pass
    for sid in sorted(by_id):
        if sid not in seen:
            ordered_ids.append(sid)
            seen.add(sid)
    return [by_id[sid] for sid in ordered_ids]


def write_index(readings: list[dict]) -> None:
    """Write public/readings/manifest.json and src/data/readings-schedule.ts from validated readings."""
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    schedule_text = schedule_ts(readings)
    manifest = [manifest_entry(r) for r in readings]
    (OUT_DIR / "manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=1) + "\n", encoding="utf-8"
    )
    SCHEDULE.write_text(schedule_text, encoding="utf-8")


def parse_args(argv: list[str]) -> argparse.Namespace:
    p = argparse.ArgumentParser(
        description="Cut public-domain Readings into public/readings/ and generate readings-schedule.ts.",
    )
    p.add_argument("sources", nargs="?", help="Directory holding downloaded CCEL and IA source folders")
    p.add_argument("--selections", type=Path, default=DEFAULT_SELECTIONS,
                   help="Selections file or directory of *.txt files (default: scripts/readings/)")
    p.add_argument("--merge", action="store_true",
                   help="Write only readings from --selections (or --ids) into public/readings/ and rebuild manifest/schedule from all JSONs on disk")
    p.add_argument("--ids", metavar="ID1,ID2,...",
                   help="Limit --merge, --list, or --proof to comma-separated reading IDs")
    p.add_argument("--remove", metavar="ID1,ID2,...",
                   help="Remove comma-separated reading IDs from public/readings/ and rebuild manifest/schedule")
    p.add_argument("--rebuild-index", action="store_true",
                   help="Regenerate public/readings/manifest.json and src/data/readings-schedule.ts from existing public/readings/*.json")
    p.add_argument("--only", metavar="ID", help="Cut and print one reading without writing")
    p.add_argument("--list", action="store_true", help="Dry-run all readings and print counts without writing")
    p.add_argument("--proof", action="store_true", help="List suspicious OCR tokens across djvu readings")
    p.add_argument("--dump", type=Path, metavar="DIR", help="Write cleaned source texts to DIR")
    return p.parse_args(argv)


def main(argv: list[str] | None = None) -> None:
    args = parse_args(sys.argv[1:] if argv is None else argv)
    sources = Path(args.sources).expanduser().resolve() if args.sources else None

    if args.rebuild_index:
        readings = load_disk_readings()
        write_index(readings)
        print(f"rebuilt manifest and schedule for {len(readings)} readings")
        return

    if args.remove:
        targets = [x.strip() for x in args.remove.split(",") if x.strip()]
        if not targets:
            raise SystemExit("--remove requires at least one reading id")
        missing = [rid for rid in targets if not (OUT_DIR / f"{rid}.json").exists()]
        if missing:
            raise SystemExit(f"cannot remove missing readings: {', '.join(missing)}")
        for rid in targets:
            (OUT_DIR / f"{rid}.json").unlink()
            print(f"removed {rid}")
        readings = load_disk_readings()
        write_index(readings)
        print(f"rebuilt manifest and schedule for {len(readings)} readings")
        return

    if args.dump:
        dest = args.dump
        dumped = 0
        for key, src in SOURCES.items():
            for name in src["files"]:
                if src["kind"] != "local-homily":
                    if sources is None:
                        continue
                    if not (sources / src.get("dir", key) / name).exists():
                        continue
                text = cleaned_file(sources, key, name)
                d = dest / key
                d.mkdir(parents=True, exist_ok=True)
                (d / name).write_text(text + "\n", encoding="utf-8")
                dumped += 1
        print(f"dumped {dumped} files to {dest}")
        return

    selections = read_selections(args.selections)
    if args.ids:
        wanted = [x.strip() for x in args.ids.split(",") if x.strip()]
        by_id = {s["id"]: s for s in selections}
        missing = [rid for rid in wanted if rid not in by_id]
        if missing:
            raise SystemExit(f"--ids: unknown reading ids: {', '.join(missing)}")
        selections = [by_id[rid] for rid in wanted]

    if args.only:
        sel = next((s for s in selections if s["id"] == args.only), None)
        if not sel:
            raise SystemExit(f"no reading {args.only}")
        r = build(sources, sel, strict_length=False)
        n = word_count(r)
        flag = "" if 400 <= n <= 1300 else "  <-- length outside 400..1300"
        print(f"{r['title']}\n{r['author']}, {r['work']} {r['locator']}\n")
        print("\n\n".join(r["parts"][0]["paragraphs"]))
        print(f"\n[{n} words{flag}]")
        if SOURCES[sel["source"]]["kind"] == "djvu":
            print("check:", " ".join(suspicious(r, words(sources))))
        return

    if args.list:
        failed = 0
        for s in selections:
            try:
                r = build(sources, s, strict_length=False)
            except SystemExit as e:
                failed += 1
                print(f"ERROR {e}")
                continue
            n = word_count(r)
            flag = "" if 400 <= n <= 1300 else "  <-- length"
            print(f"{r['id']:32s} {r['tradition']:14s} {n:5d}  {' '.join(r['uses'])}  {r['author']}: {r['title']}{flag}")
        print(f"{len(selections) - failed} readings cut, {failed} failed")
        return

    if args.proof:
        readings = [build(sources, s, strict_length=False) for s in selections]
        vocab = words(sources)
        for s, r in zip(selections, readings):
            if SOURCES[s["source"]]["kind"] != "djvu":
                continue
            odd = suspicious(r, vocab)
            if odd:
                print(f"{r['id']}: {' '.join(odd)}")
        return

    if args.merge:
        batch = [build(sources, s, strict_length=True) for s in selections]
        OUT_DIR.mkdir(parents=True, exist_ok=True)
        for r in batch:
            (OUT_DIR / f"{r['id']}.json").write_text(
                json.dumps(r, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
            )
            print(f"{r['id']:32s} {word_count(r):5d}  {r['author']}: {r['title']}")
        all_readings = load_disk_readings()
        write_index(all_readings)
        print(f"merged {len(batch)} readings; total {len(all_readings)} readings in manifest and schedule")
        return

    # Full rebuild mode (requires sources unless all selections are local-homily).
    if sources is None and any(SOURCES.get(s.get("source", ""), {}).get("kind") != "local-homily" for s in selections):
        raise SystemExit(__doc__)

    readings = [build(sources, s, strict_length=True) for s in selections]
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    # Validate schedule before deleting any stale files on disk.
    schedule_text = schedule_ts(readings)
    keep = {f"{r['id']}.json" for r in readings} | {"manifest.json"}
    for stale in OUT_DIR.glob("*.json"):
        if stale.name not in keep:
            stale.unlink()
    manifest = []
    for r in readings:
        (OUT_DIR / f"{r['id']}.json").write_text(
            json.dumps(r, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
        )
        n = word_count(r)
        manifest.append(manifest_entry(r))
        print(f"{r['id']:32s} {n:5d}  {r['author']}: {r['title']}")
    (OUT_DIR / "manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=1) + "\n", encoding="utf-8"
    )
    SCHEDULE.write_text(schedule_text, encoding="utf-8")
    print("wrote", len(readings), "readings")


if __name__ == "__main__":
    main()
