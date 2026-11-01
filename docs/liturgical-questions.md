# Liturgical questions

Observations about the liturgical content, raised for review rather than
changed unilaterally. Resolved items keep their reasoning so the decision is
not re-litigated later; open items say exactly what would settle them.

## Sources

Primary texts, all from [justus.anglican.org](https://justus.anglican.org/resources/bcp/1928/BCP_1928.htm),
which hosts the 1928 American Book of Common Prayer as PDFs with an extractable
text layer:

| File | Contains |
|---|---|
| `Calendar&Tables_1928.pdf` | the Calendar, the Table of Feasts, the Table of Fasts, the Tables of Precedence |
| `Lectionary_1928.pdf` | the Table of Proper Psalms and the Table of Lessons in use **1928–1944** |
| `Lectionary_1945.pdf` | the revised lectionary in use **1945–1978** |

The HTML paths under `/1928/` (`Tables.htm`, `Lectionary.htm`, `BCP1928.htm`)
all 404; the contents page links only PDFs. Extract them with
`pdftotext -layout`.

**A warning worth repeating:** web searches on "1928 Book of Common Prayer"
freely mix the **American 1928 BCP** with the **English 1928 Proposed Book**,
which is a different book with different rubrics. Two of the five items below
would have been answered wrongly from secondary sources. Go to the PDFs.

---

## Resolved

### 1. Dates were rendered in British form — *fixed*

`longDate()` and the kalendar month heading both passed `en-GB`, so an American
daily office read "Saturday, 31 October 2026". Both now pass `en-US`:
"Saturday, October 31, 2026".

`src/lib/office/calendar.ts` (`longDate`), `src/components/office/KalendarSheet.tsx`.
Covered by `calendar.test.ts`.

### 2. The Table of Fasts was wrong in four ways — *fixed*

The rubric, from `Calendar&Tables_1928.pdf` (BCP p. l), verbatim:

> **A TABLE OF FASTS.**
> Ash Wednesday — Good Friday
>
> **OTHER DAYS OF FASTING, ON WHICH THE CHURCH REQUIRES SUCH A MEASURE OF
> ABSTINENCE AS IS MORE ESPECIALLY SUITED TO EXTRAORDINARY ACTS AND EXERCISES
> OF DEVOTION.**
>
> I. The Forty Days of Lent.
> II. The Ember Days at the Four Seasons, being the Wednesday, Friday, and
> Saturday after the First Sunday in Lent, the Feast of Pentecost,
> September 14, and December 13.
> III. All the Fridays in the Year, except Christmas Day, and The Epiphany, or
> any Friday which may intervene between these Feasts.
>
> **DAYS OF SOLEMN SUPPLICATION.**
> The three Rogation Days, being the Monday, Tuesday, and Wednesday before Holy
> Thursday, or the Ascension of our Lord.

`isFast` previously read `season === "lent" || weekday === 5 || isAshWednesday
|| (advent && (weekday === 3 || weekday === 5))`. Four corrections:

1. **The Forty Days do not count the Sundays.** Lent is forty days precisely
   because the six Sundays are not fasts. The rule is now the Lenten *weekdays*
   — and it runs through Holy Week to Easter Even, which the old test missed
   because Holy Week is a separate `season` in this codebase.
2. **Advent has no fast of its own in the American book.** The Advent
   Wednesday clause was invented; it is gone. Advent Fridays remain fasts, but
   only under the general Friday rule.
3. **The Friday exception is Christmastide, not Eastertide.** This is the one
   I had backwards in my first write-up. Christmas Day on a Friday is *not* a
   fast, nor is any Friday up to and including the Epiphany — but every Friday
   after Easter *is*. The American book grants no Eastertide relief.
4. **The Ember Days were missing entirely** — all twelve of them.

The Rogation Days are a separate category, Days of Solemn Supplication, and are
**not** fasts. They now set `isRogationDay` instead.

`CalendarInfo` gained `isEmberDay` and `isRogationDay` beside `isFast`. The
whole table is pinned by `src/lib/office/fasts.test.ts`, which quotes the
rubric and tests it clause by clause across six years.

These flags used to be computed and read by nothing. The office header now
shows a small rubric-red line reading **Fast**, **Ember Day** or **Rogation
Day**, and nothing at all on an ordinary day.

### 3. February and the thirty-day psalter — *closed, no change*

In a non-leap February the Day 29 and Day 30 psalms (Pss. 139–150) are never
reached. Reviewed and deliberately left alone: February runs to day 28 or 29
and stops.

### 4. Propers for Ash Wednesday and Ascension Day — *resolved, no content change*

The original question was whether the 1928 lectionary appoints propers for these
two days, since neither appears in the `holyDays` array of
`src/data/lectionary-1928.json`.

**It does, and the app already serves them.** `holyDays` holds only the
twenty-five *immovable* feasts; Ash Wednesday and Ascension Day are movable, so
their propers live in the week tables, exactly as the comment in
`lectionary.ts` describes:

- `weeks["quinquagesima"].wed` is titled **"Ash Wednesday"**
- `weeks["easter-5"].thu` is titled **"Ascension Day"**, preceded by Rogation
  Monday, Tuesday and Wednesday

For the record, the 1928 book's own appointments:

| | Ash Wednesday | Ascension Day |
|---|---|---|
| Proper Psalms (MP; EP) | 6, 32, 38; 102, 130, 143 | 8, 15, 21; 24, 47, 108:1–6 (also 93, 99) |
| MP lessons | Isa. 58; Luke 15 | II Kings 2:1–15; Heb. 4:14–5:10 |
| EP lessons | Isa. 1:2–20; Luke 3:1–22 | Dan. 7:9–14; Luke 24:44–end |

The Table of Proper Psalms is permissive, not obligatory — "The Minister shall,
on the days for which they are appointed, or on the eves thereof, use one or
more of the Proper Psalms".

### 5. The opening versicles — *closed, no change*

Morning and Evening Prayer render the same opening versicles. Verified correct
by the owner.

### 6. The lectionary shipped is the 1945 table, not the 1928 one — *relabelled*

Found while answering item 4, and the more consequential discovery.
`src/data/lectionary-1928.json` is the **1945** American lectionary. The match
is exact and not a coincidence:

| | app data | 1945 table | 1928 table |
|---|---|---|---|
| Ash Wednesday MP | Isa. 58:1-12 / Heb. 12:1-14 | **identical** | Isa. 58 / Luke 15 |
| Ash Wednesday EP | Jonah 3-4 / Luke 15:10-32 | **identical** | Isa. 1:2-20 / Luke 3:1-22 |
| Ascension MP | Isa. 33:5-6,17,20-22 / Heb. 4:14-5:10 | **identical** | II Kings 2:1-15 / Heb. 4:14-5:10 |

This is the right table to ship. The 1928 Prayer Book was reprinted from 1945
onward carrying the revised lectionary, so the 1945 tables are what "the 1928
office" means to nearly everyone praying it. **Decision: keep every text, fix
the label.** Settings now calls the option "American" and says plainly in the
hint that it is the 1945 revision as carried in later 1928 books; the stored id
stays `"1928"` so no saved setting has to migrate. The provenance is recorded
at the import site in `src/lib/office/lectionary.ts`.

### 7. A malformed lesson reference — *fixed*

`weeks["easter-5"].sun.mp.first` read `"Ezekiel 34:25-3"` — an end verse below
its start. Corrected to `"Ezekiel 34:25-31"`. It was the only such defect among
all 1,600 references in the file.

---

## Open

### A. Ember Days when the anchor date is itself a Wednesday

The rubric says the Wednesday, Friday and Saturday **after** September 14 and
December 13. When the 14th or the 13th is itself a Wednesday, the plain reading
pushes the set into the following week — which is what the code does, and what
`fasts.test.ts` pins for 2022 (September 14 is a Wednesday → Ember Days fall on
the 21st, 23rd and 24th) and 2023 (December 13 is a Wednesday → the 20th, 22nd
and 23rd).

Some traditions instead treat the anchor day as satisfying "after" and keep the
Ember Days in that same week. Nothing in the 1928 tables settles it.

**What would settle it:** a printed 1928 BCP, an almanac, or an *ordo* for 2022
or 2023 showing the September or December Ember Days.

### B. Evening Prayer in the Ascension week may be a day out

In the Ascension week the app's **evening** offices look shifted one day early
against the 1945 table:

| | app | 1945 table |
|---|---|---|
| Rogation Wednesday EP | Ps 96, Dan. 7:9-10 13-14, Eph. 4:1-16 | Ps 144, Jer. 14:1-9, 1 John 5:5-15 |
| Ascension Day EP | Ps 15, Micah 4:1-7, … | Ps 96, Dan. 7:9-10 13-14, Eph. 4:1-16 |
| Friday after Ascension EP | — | Ps 15, 108:1-5, Micah 4:1-7, Rom. 8:31 |

So the app's Ascension Day evening carries what 1945 gives the *Friday after*,
and Ascension Day's own evening sits a day earlier on Rogation Wednesday.

It may equally be deliberate: Evening Prayer on the eve of a feast belonging to
that feast is ordinary first-evensong practice, and the 1945 table does print
an "Ascension Eve" row.

**Why this is not being changed on the strength of the research.**
`Lectionary_1945.pdf` prints Morning and Evening in two page columns whose
left/right order flips between spreads — in the Ash Wednesday spread the
morning column is on the left, in the Ascension spread it is on the right — and
`pdftotext` interleaves them. Column position therefore cannot be trusted to
say which office a cell belongs to, and a plausible-looking conclusion here
would be built on an artifact of text extraction rather than on the book.

**What would settle it:** a printed copy, or the page images rather than the
text layer, for the Rogation-to-Ascension spread.
