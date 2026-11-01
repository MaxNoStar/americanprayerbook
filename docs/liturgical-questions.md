# Liturgical questions for review

Things in the code that look off liturgically. **Nothing here has been
changed** — these are content decisions, not engineering ones, and they need
your judgement. Each gives the location and what it currently does.

The one liturgical bug that *was* fixed is recorded separately: November was
being served Epiphany lessons for a month each year, and the pre-Advent
Sundays the 1928 table ships were unreachable. That was unambiguously a code
defect, and the data proved the intent.

---

## 1. The date is formatted in British style

`src/lib/office/calendar.ts:357` and `src/components/office/KalendarSheet.tsx:29`
both call `toLocaleDateString("en-GB", …)`, so the office reads:

> Saturday, 31 October 2026

In an *American* daily office I would have expected `en-US`:

> Saturday, October 31, 2026

This is a one-word change in two files, but it is displayed text on every
screen, so I have left it alone. Which do you want?

## 2. Every Friday is marked a fast, without exception

`src/lib/office/calendar.ts:311`

```ts
const isFast =
  season === "lent" ||
  weekday === 5 ||
  sameDay(date, ash) ||
  (season === "advent" && (weekday === 3 || weekday === 5));
```

`weekday === 5` is unconditional, so:

- **Christmas Day falling on a Friday is a fast** — confirmed for 2020 and 2026.
- **Every Friday in Eastertide is a fast**, including the Friday in Easter week.

The 1928 Table of Fasts exempts Christmas, the Epiphany, and the Fridays
between Easter and Pentecost.

**Low urgency:** `isFast` is computed but never read anywhere in the app, so
nothing is currently shown to the reader. It is either worth correcting before
something starts using it, or worth deleting.

## 3. The thirty-day Psalter has no February rule

`src/lib/office/lectionary.ts:132`

```ts
const day = date.getDate();
psalms = psalmsFor30Day(day, office);
```

Day 31 is handled (it repeats Day 30). February is not. In a non-leap
February the month ends at 28, so **Days 29 and 30 are never reached** and
Psalms 139–150 go unread that month; in a leap February only Day 30 is
dropped.

The traditional rubric reads the remainder on the 28th. Do you want that, or
to leave it?

## 4. Ash Wednesday and Ascension Day have no proper lessons under the 1928 lectionary

`src/data/lectionary-1928.json` has no `weeks` entry and no `holyDays` entry
for `ash-wednesday`, `ascension` or `good-friday`. The collect is correct on
each of those days — `calendar.ts:286` and `:291` override it — but the
*lessons* fall back to the surrounding week's table:

| Day | Lessons currently read from |
| --- | --- |
| Ash Wednesday | the Quinquagesima week table |
| Ascension Day | the `easter-5` week table |
| Good Friday | the `holy-week` table |

Good Friday is probably fine, since Holy Week has its own table. Ash Wednesday
and Ascension Day are the ones I would check — both have proper lessons in the
1928 book.

Note this only affects the **1928** lectionary setting. Under the 1662
setting, `PROPERS_1662` is keyed by `collectId`, so these days do pick up
their propers.

## 5. The opening versicles are identical for Morning and Evening Prayer

`src/components/office/OfficeView.tsx:190` and `:218` render the same three
versicles in both branches of the Morning/Evening split:

> O Lord, open thou our lips.
> Glory be to the Father…
> Praise ye the Lord.

I could not satisfy myself from the code whether that is correct for the 1928
book or a copy-paste from the Morning Prayer branch, so I have left it exactly
as it was. If it is right, this entry can simply be deleted — but the two
branches could then share one constant instead of repeating the rows.
