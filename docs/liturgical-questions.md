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
all 404; the contents page links only PDFs. `Propers.pdf` from the same page holds
the Collects, Epistles and Gospels.

Two transcriptions in HTML were used for the review in items 13 to 15, because they can
be compared by machine: [episcopalnet.org/1928bcp](http://www.episcopalnet.org/1928bcp/index.html)
for the Propers, the offices and the Psalter, and the tables page of commonprayer.org as
[archived in 2021](https://web.archive.org/web/20210512012328/http://commonprayer.org/offices/tables.cfm).
Both have typing slips of their own (the second prints "September 13" for the Ember Days).

**Read the page images, not the text layer.** `pdftotext -layout` interleaves the
Morning and Evening columns of the 1945 table wherever their rows are not level,
and that is how the table in item 8 came to be wrong. Morning is on the left of
every spread: the header says so, and the starred lessons, which the rubric gives
to Morning Prayer, never appear on the right. These PDFs are also retypings with
slips of their own (item 8 lists the ones found), so a reading is checked against
its neighbours as well as against the page.

**A warning worth repeating:** web searches on "1928 Book of Common Prayer"
freely mix the **American 1928 BCP** with the **English 1928 Proposed Book**,
which is a different book with different rubrics. Some of the items below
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

### 6. The lectionary shipped is the 1945 table, not the 1928 one — *relabeled*

Found while answering item 4, and the more consequential discovery.
`src/data/lectionary-1928.json` is the **1945** American lectionary. The match
is exact and not a coincidence:

| | app data | 1945 table | 1928 table |
|---|---|---|---|
| Ash Wednesday MP | Isa. 58:1-12 / Heb. 12:1-14 | **identical** | Isa. 58 / Luke 15 |
| Ash Wednesday EP | Jonah 3-4 / Luke 15:10-32 | **identical** | Isa. 1:2-20 / Luke 3:1-22 |

(The table above originally had a third row showing Ascension Day agreeing too.
That row rested on the interleaved text and was the app's slid row; see item 8.)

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

### 8. Rows of the American table had slid across its columns — *fixed*

Found by reading every row of `Lectionary_1945.pdf` by the position of its words on
the page and comparing the result with `src/data/lectionary-1928.json`, then checking
each disagreement against the page image.

The transcription had read Morning and Evening as one stream, so wherever a line
wrapped on one side the two columns came apart, and a row's evening lessons became
the next row's morning. Whole stretches sat half a row out and the last evening of
the week fell off the end; a Saturday with no row fell back to repeating the Sunday.

| | what was wrong |
|---|---|
| The Fifth Sunday after the Epiphany, all week | half a row out |
| The Sixth Sunday after the Epiphany, the Sunday | two sets of lessons run together |
| Septuagesima week | Monday held Tuesday's lessons; no Thursday or Saturday |
| The Second Sunday after Easter, Thursday on | half a row out; Saturday's evening left in a stray row |
| Rogation Monday to the Saturday after Ascension Day | half a row out (this was open question B) |
| The Sixteenth Sunday after Trinity, Wednesday evening on | half a row out; a stray row |
| The Twenty-third Sunday after Trinity, Thursday evening on | half a row out |
| The Third and Second Sundays before Advent | rows missing, the rest displaced; no Saturdays |
| The Third Sunday in Advent, all week | no psalms at all |

And some single cells: Psalms 22:23 for 21:23 on the Third Sunday before Advent;
Ps. 77 for Ps. 7 (Trinity VII Tuesday), Ps. 73 for Ps. 44 (Trinity I Saturday), Ps. 25
and Ps. 66 where there were none (Trinity XXII Tuesday, Trinity XXIV Sunday); psalm
sections and second psalms dropped (69:30-37 in five places, 89:1-19, 119:1-16,
31:1-6, 21:1-6 & 24, 137:1-6 & 138, 141:1-4 & 142); "68 or 27" read as both; **Ecclus.
2:1-11 for Eccles. 2:1-11, 18-23** on Trinity V, reading the wrong book; Luke 3:10-17
for 13:10-17 on Trinity XVII; I Cor. 3:1-7 for 3:1-17; Acts 16:6-16 for 16:6-15; Acts
25:1-27 for 25:13-27; Gen. 22:1-14 for 22:1-14, 19. Among the Fixed Holy Days: St.
Andrew's evening John 11:20-36 for 12:20-36, and St. Matthew's Job 29:12-25 for 28:12
and Psalm 119 whole for 119:1-16.

**Where the PDF itself has slipped, the app keeps the sense of the table:** Ezek. 4:12-20
sits between 14:1-11 and 18:1-4 and is read as 14:12-20; Isa. 10:1-11 sits before 40:12-17
and is read as 40:1-11; Rev. 19:1-46 is 19:1-16; Pet. 1:1-9 on January 11 is I Peter.

What the table still does not do, deliberately left alone: it prints a second set
of lessons for most Sundays, and the app takes the first. That is a feature to add, not
an error in what is there. The Eve rows of the Fixed Holy Days, and the footnotes that
move a few of their lessons in particular seasons, were left out here and are now read
(item 17).

`lectionary.test.ts` now checks that every week has its seven days and every office
its psalms and both lessons, and tests the rubric that "the Old Testament is appointed
for the First Lessons, and the New Testament for the Second Lessons", which a row
that has slid across a column breaks first.

### 9. Christmastide read its dated rows by weekday — *fixed*

From Christmas until the First Sunday after the Epiphany the 1945 table's rows are
dated, "December 29" to "January 12", but the app looked them up as if the table were
weekly, and so it served the row whose position matched the weekday: Tuesday 29 December
2026 read the lessons for January 3, and the rows for January 8 to 12 could never be
reached at all. Now each of those days reads its own row. The Sundays keep their
own, the Holy Days still overlay, and the two notes in the table are followed: "the
Psalms and Lessons for the dated days after the Epiphany are to be used only until
the following Sunday", and "On January 13, read Isa. 60:10".

`src/lib/office/lectionary.ts`, pinned by `lectionary.test.ts` over sixteen years.

### 10. The last Sundays after Trinity took Epiphany collects every year — *fixed*

The Third and Second Sundays before Advent always read the collects for the Sixth
and Fifth Sundays after the Epiphany. The rubric, from `Propers.pdf`, closing the
Twenty-fourth Sunday after Trinity:

> If in any year there be twenty-six Sundays after Trinity, the service for the Sixth
> Sunday after the Epiphany shall be used on the Twenty-fifth Sunday. If there be
> twenty-seven, the service for the Sixth Sunday after the Epiphany shall be used on
> the Twenty-sixth, and the service for the Fifth Sunday after the Epiphany on the
> Twenty-fifth. If there be fewer than twenty-five Sundays, the overplus shall be
> omitted.

So the Epiphany collects are only for filling a shortfall, and the order is the Fifth
and then the Sixth, the reverse of what the code had. In 2026, with exactly
twenty-five Sundays, 8 and 15 November are Trinity XXIII and XXIV. The Sundays are now
named by their number after Trinity too, since that is whose collect they read.

The week's Psalms and Lessons do not change. The 1945 table's "Third Sunday before
Advent" is counted back from Advent and read every year, as the code already did.

`src/lib/office/calendar.ts` (`sundayAfterTrinity`), pinned by `calendar.test.ts` for
every year from 2021 to 2040.

### 11. There was no Second Sunday after Christmas — *fixed*

Sundays from January 2 to 5 were named "The First Sunday after Christmas" and read its
collect, though the Prayer Book gives them their own, printed between the Circumcision
and the Epiphany in `Propers.pdf` and transcribed here from the page image:

> ALMIGHTY God, who hast poured upon us the new light of thine incarnate Word; Grant
> that the same light enkindled in our hearts may shine forth in our lives; through
> Jesus Christ our Lord. *Amen.*

It serves through to the Epiphany. `src/lib/office/calendar.ts`, `src/data/collects.ts`,
pinned by `calendar.test.ts`.

---

### 12. The 1871 table carried its website's typing slips — *fixed*

`lectionary-1871.json` was scraped from the transcription at
[eskimo.com/~lhowell/bcp1662](https://www.eskimo.com/~lhowell/bcp1662/info/calendar.html),
which was typed by hand and has slips of its own, and `parse-1871-table.py` added a
few more by joining two links into one span. Three of them named chapters that do not
exist, so the lesson came up blank: Exodus 115, John 23, Zechariah 38.

That page is the only copy to hand, so these were settled by the table's own
structure, not by a second reading of it. The Second Lessons run through the New
Testament twice a year, Mornings and Evenings changing places at midsummer, so each
reading has a twin; the First Lessons run in order, each ending where the next begins.

| Cells | Was | Now | Evidence |
|---|---|---|---|
| Mornings of 11–23 August | Ezekiel 7 … 36 | Jeremiah 7 … 36 | Jeremiah is being read on the Evenings between them, and Morning takes it up again on the 25th. Ezekiel begins on the 27th |
| 13 Feb EP | Exodus 115:1-22 | Exodus 15:1-22 | 14 Feb begins at 15:22 |
| 18 Oct EP | Zechariah 38:1-15 | Ecclesiasticus 38:1-15 | St. Luke: "Honour a physician." The page has only "38:1-15" |
| 27 Dec MP | John 23:1-36 | John 13:23-36 | St. John: the disciple leaning on Jesus' bosom, at verse 23 |
| 11 Jun MP | John 4:31-54 | Acts 4:31-37 | St. Barnabas is named at Acts 4:36. The page has "4:31" under the column's John |
| 27 Jan EP | Genesis 49:1-17 | Genesis 41:1-17 | 28 Jan begins at 41:17 |
| 12–16 Oct EP | Habakkuk 3, Haggai 2:4, Zechariah 1, Ecclus. 2:10 | Habakkuk 2, Zephaniah 2:4-15, Haggai 1, Haggai 2:10-23 | The Mornings beside them: Zephaniah 1:14–2:4, Zephaniah 3, Haggai 2:1-10 |
| 7 Sep EP, 30 Oct EP | Ezekiel 27:26-21, Wisdom 6:22-7 | Ezekiel 27:26-36, Wisdom 6:22-7:15 | They ran backward, and so read nothing. Wisdom 7:15 opens the next day |
| 15 Feb, 28 Mar, 15 Apr, 12 May, 13 Aug, 14 Oct, 10 Nov | Matthew 25:3, Luke 3:23, Galatians 2:13, 1 Timothy 1:1-17, Romans 11:25, Luke 11:1-29, Hebrews 3:17 | Matthew 25:31, Luke 3:1-23, Galatians 5:13, 1 Timothy 1:1-18, Romans 11:1-25, Luke 11:29, Hebrews 3:7 | Each one's twin in the other half of the year |
| 10 Jun, 17 Jun, 11 Jul, 15 Jul, 18 Jul, 22 Jul, 24 Jul, 4 Aug, 30 Aug | the whole of both chapters | where the lesson actually ends | The page was right ("30 & 31:1", "1 & 3"); the parser was not |

`src/data/lectionary-1871.test.ts` holds the table to that pattern. Running the
parser again undoes all of this. The cells the pattern cannot reach are open item B.

### 13. Holy Days were kept on days that outrank them — *fixed*

A fixed Holy Day was kept wherever its date fell, except on five days the code named. So
St. Andrew displaced Advent Sunday in 2025, and the Annunciation would have displaced
Maundy Thursday in 2027. The Tables of Precedence (BCP p. li), checked against the
transcription archived from commonprayer.org:

> The following Holy Days have precedence of any other Sunday or Holy Day: The Sundays in
> Advent. Christmas Day. The Epiphany. Septuagesima Sunday. Sexagesima Sunday.
> Quinquagesima Sunday. Ash Wednesday. The Sundays in Lent. All the days of Holy Week.
> Easter Day, and the seven following days. Rogation Sunday. The Ascension Day, and the
> Sunday after Ascension Day. Whitsunday, and the six following days. Trinity Sunday.
>
> If any other Holy Day fall on any day noted in the preceding Table, the observance of
> such Holy Day shall be transferred to the first convenient open day.
>
> The following Holy Days have precedence of days not noted in the foregoing Table: [the
> other Holy Days]. On these Holy Days the Collect, Epistle and Gospel for the Feast shall
> be used; but on Sundays the Collect for the Feast shall be followed by the Collect for
> the Sunday.

"The first convenient open day" is read as the next day that is not in the first table and
has no Holy Day of its own. When Easter is April 25, St. Mark and SS. Philip and James are
both displaced and are kept on the Monday and Tuesday after Low Sunday, in that order. The
kalendar sheet shows a Holy Day on the day it is kept, marked "transferred".

`src/lib/office/calendar.ts` (`daysWithPrecedence`, `observedHolyDays`), pinned by
`calendar.test.ts`, which also checks that every Holy Day is kept exactly once in each of
two hundred years.

### 14. Only one Collect was ever said — *fixed*

The office printed a single Collect of the day. The Prayer Book orders more, and the
day now carries them in order as `collects`:

| Rubric (Propers) | What is said |
|---|---|
| Advent I: "to be repeated every day, after the other Collects in Advent, until Christmas Day" | the day's, then Advent I's |
| Christmas, the Epiphany, All Saints: "to be said daily throughout the Octave" | the day's, then the feast's |
| Ash Wednesday: "shall serve for every day after, unto the next Sunday, except upon the Feast of St. Matthias", and "every day in Lent, after the Collect appointed for the day, until Palm Sunday" | Ash Wednesday's alone to Saturday (it had been Quinquagesima's); then the day's and Ash Wednesday's |
| Palm Sunday: "every day, after the Collect appointed for the day, until Good Friday" | Monday, Tuesday and Wednesday before Easter and Maundy Thursday read their own Collect, then Palm Sunday's |
| Good Friday: "The Collects" | all three |
| Easter: "daily throughout Easter Week"; Whitsunday: "daily throughout Whitsun Week" | Monday and Tuesday read their own, then the feast's |
| Ascension Day: "daily throughout the Octave", and "shall serve for every day after, unto the next Sunday, except upon the Feast of St. Philip and St. James" | Friday and Saturday read Ascension Day's (it had been Easter V's) |
| Tables of Precedence: "on Sundays the Collect for the Feast shall be followed by the Collect for the Sunday" | both |

The Collects that were missing are added from the Propers: Monday, Tuesday and Wednesday
before Easter, the second and third of Good Friday, Monday and Tuesday in Easter Week and
in Whitsun Week, the Ember Days, the Rogation Days, and Independence Day.

Two judgments, said here so they can be overruled. **An Ember Day or Rogation Day reads its
own Collect as the Collect of the day**, in place of the Sunday's, because the book appoints
one and the Sunday's serves the week only "where it is not in this Book otherwise ordered".
**A red-letter Holy Day on an Ember Day** keeps the feast's Collect first, as the Tables of
Precedence order, followed by the Ember Collect in place of the week's Sunday Collect and
then any repeating seasonal Collect; that is a judgment made at the user's request, whereas
the printed 1928 rubric gives the feast's Collect only (see item 22). **Independence Day** is
not in the Tables of Precedence, so on a weekday its Collect is the day's and on a Sunday it
follows the Sunday's. Its Lessons are not in the app's table and the week's are read.

### 15. Slips in the text of the office — *fixed*

Every Collect, canticle, versicle, prayer and Sentence in `collects.ts`, `liturgy.ts` and
`litany.ts`, and all 2,508 verses of the Psalter, were compared word for word with the
text at episcopalnet.org/1928bcp, and Morning and Evening Prayer with justus.anglican.org's
`MP.htm` and `EP.htm` as well. The differences that were the app's:

| Where | Was | Now |
|---|---|---|
| Collect of St. John | "illumined by the teaching of" | "illumined by the doctrine of" |
| Collect of the Transfiguration | "white and glistening" | "white and glistering" |
| Benedicite | ended "O Ananias, Azarias, and Misael", with a Gloria Patri | ends "Let us bless the Father, and the Son, and the Holy Ghost", as the American book has it, with none |
| Christ our Passover | "Not with the old leaven" | "Not with old leaven" |
| Rubric before the Lord's Prayer | "with an audible voice; the People kneeling" (1892) | "the People still kneeling, and repeating it with him, both here, and wheresoever else it is used in Divine Service" at Morning, and without the last clause at Evening |
| Rubric after the Absolution | "The People shall answer here, and at the end of all other prayers, Amen." (1892) | not in the 1928 book; removed |
| Thanksgiving Day | the Venite | "Instead of the Venite, the following shall be said or sung": O praise the Lord, from Psalm 147 |
| Psalter, 25 verses | `&#8217;`, `&aelig;`, `&euml;` printed as written | ’, æ, ë |
| Psalms 76, 122, 129 | the Latin title ran into verse 1 | it is the title |
| Psalm 29:4, 40:10, 50:23 | "LORDd"; "the volume of the t is written"; a page footer in the verse | mended |

Where the two sites differ from each other and the app agrees with one, the app is left
alone: "And the Gentiles shall come" (Evening Sentence), "peoples" in the Venite.

### 16. Evening Prayer on the eve of a Feast — *fixed*

The second rubric at the head of the Collects reads: "The Collect appointed for any Sunday
or other Feast may be used at the Evening Service of the day before." The app never used
it, so Saturday evening read the past week's Collect, and the eve of Advent Sunday kept
Trinity-tide's. Evening Prayer now takes the morrow's Collects when the morrow is in the
Table of Feasts (all Sundays, the red-letter days, the Ascension, and Monday and Tuesday in
Easter and Whitsun Weeks) and of greater dignity than the day. Dignity follows the first
Table of Precedence, its Sundays before its weekdays, with Christmas, the Epiphany, Easter,
the Ascension, Whitsunday and Trinity Sunday first; then the red-letter days; then the
Sundays. So Christmas Eve, Easter Even and the eve of Trinity Sunday take the feast's
Collect, and Advent Sunday keeps its own on the eve of St. Andrew. A fast is not a Feast,
so Ash Wednesday has no eve.

Two judgments, said here so they can be overruled. **The rubric says "may"**; the app
always uses it. **An ordinary Sunday that gives way to a Holy Day keeps its own Collect
after the Feast's**, as the Tables of Precedence order when the two fall on one day.

The Marian anthems, the app's own addition, begin as of old at the first Evensong of their
seasons: Alma Redemptoris on the eve of Advent Sunday, its Christmas versicle on Christmas
Eve, Regina caeli at Evening Prayer on Easter Even, Salve Regina on the eve of Trinity
Sunday. Ave Regina still begins the morning after the Purification. The hymn follows the
eve's feast or season. The Friday and Saturday after Ascension Day, which read Ascension
Day's Collect, had been given Easter hymns; they now have the Ascension's.

### 17. The Eves of the Holy Days, and the table's footnotes — *fixed*

The 1945 table opens: "On the following days, and their eves, if any, the Proper Psalms
appointed in the Tables shall be used: Christmas, Epiphany, Purification, Ash Wednesday,
Annunciation, Good Friday, Easter Day, Ascension Day, Whitsunday, Trinity Sunday,
Transfiguration, All Saints, and Thanksgiving Day." Its table of the Fixed Holy Days prints
an Eve row, for Evening Prayer only, above nineteen of them, from St. Andrew to All Saints.
Christmas Eve and Epiphany Eve are rows of the Christian Year's own table ("Christmas Eve"
and "January 5"); St. Stephen, St. John, the Innocents and the Circumcision have none. The
app read none of the nineteen.

**Evening Prayer now reads the Eve** whenever it belongs to the morrow by the rule of item
16 and the table prints an Eve for the morrow: its psalms, its lessons, and its title under
the day's name. So St. Andrew's Eve is read on 29 November except when that is Advent
Sunday, which keeps its own evening; Ash Wednesday keeps its own on the eve of St. Matthias;
and an ordinary Sunday before a Holy Day gives its evening to the Eve, as it gives its
Collect. The Eve's lessons go with the 1928 propers, whichever table supplies the other
days, as a Holy Day's own lessons do; its psalms with the 1928 psalter, or with the
thirty-day psalter when proper psalms are on. Ascension Eve, Whitsun Eve and the eve of
Trinity Sunday needed nothing: they always fall on the weekday the table prints them as.

**Christmas Eve was read only on a Saturday.** The table's Fourth Week in Advent runs
Monday to Friday and then "Christmas Eve", which the app stored as the week's Saturday.
24 December now reads it whatever day it falls on. When it is the Fourth Sunday in Advent
the Sunday keeps its morning, and Christmas Eve has the evening.

**The footnotes** move seven lessons of the Fixed Holy Days in a part of the year, so that
they do not repeat what the Christian Year is reading then:

| Day | Service | Footnote | Read |
|---|---|---|---|
| Purification | Morning | After Septuagesima | Rom. 8:14-21 |
| St. Paul | Eve | After Septuagesima | Acts 22:1-21 |
| Annunciation | Morning | After Easter | 1 John 4:7-14 |
| St. Barnabas | Morning | In the week of Trinity I | Luke 14:25-35 |
| St. Barnabas | Evening | After Trinity III | Rom. 10:1-15 |
| St. John Baptist | Eve | In the week after Trinity | Matt. 21:23-27 |
| St. Peter | Morning | Before Trinity III | Acts 3 |

Judgments, said so they can be overruled. "After Septuagesima" and "after Trinity III"
include the Sunday itself; "before Trinity III" ends on the Saturday before it. "The week
of Trinity I" is that Sunday and the six days after it; "the week after Trinity" is the six
days after Trinity Sunday. The table's "Luke 14:25" is read to the end of the chapter. The
Annunciation is after Easter only when Holy Week or Easter Week has moved it there. The
footnotes are kept on the day the feast is actually kept, so a moved feast reads the
footnote of the day it moved to.

### 18. Saying the office without a Priest — *added*

The Declaration of Absolution is "to be made by the Priest alone", and "The Lord be with
you" before the Prayers is a Priest's salutation. The app printed both for everyone. A new
setting, **Said by a lay reader**, off by default, follows the custom of lay readers where
the 1928 book is silent:

- In place of the Absolution, the Collect for the Twenty-first Sunday after Trinity,
  "Grant, we beseech thee, merciful Lord, to thy faithful people pardon and peace", which
  asks for pardon and pronounces none. It is said kneeling.
- In place of "The Lord be with you. *And with thy spirit.*", the versicle "O Lord, hear
  our prayer. *And let our cry come unto thee.*"

Neither is printed in the 1928 book, so the rubric over the Collect is the app's own, in
the app's own voice: "When no Priest is present, this Collect is said in place of the
Absolution, all kneeling." The 1928 rubrics around them are unchanged.

### 19. The 1662 propers passed over seven weekdays — *fixed*

The Table of Proper Lessons of 1662 names seven weekdays between Palm Sunday and Trinity
besides Good Friday and the Ascension. The app took the 1662 propers only on Sundays, Holy
Days, Ash Wednesday, Good Friday, Ascension Day and Thanksgiving, so every year these read
the daily course. Two of them were written in the table and never used; five were not in it.

| Day | Morning | Evening |
|---|---|---|
| Wednesday before Easter | Hosea 13; John 11:45-57 | Hosea 14; *in course* |
| Thursday before Easter | Daniel 9; John 13 | Jer. 31; *in course* |
| Easter Even | Zech. 9; Luke 23:50-56 | Exod. 13; Heb. 4 |
| Monday in Easter Week | Exod. 16; Matt. 28 | Exod. 17; Acts 3 |
| Tuesday in Easter Week | Exod. 20; Luke 24:1-12 | Exod. 32; 1 Cor. 15 |
| Monday in Whitsun Week | Gen. 11:1-9; 1 Cor. 12 | Num. 11:16-29; 1 Cor. 14:1-25 |
| Tuesday in Whitsun Week | 1 Sam. 19:18-24; 1 Thess. 5:12-23 | Deut. 30; 1 John 4:1-13 |

The table gives the end of a lesson as "to ver. 30", which the older books print as the
words the next passage begins with, so the verse named is not read; the rest of the table
was already entered so. The lessons are from a
[transcription of the 1662 table](https://andrews.edu/~toews/classes/sources/modern/Thirty%20Nine%20Articles/info/1662_day.html),
compared with Keeling's *Liturgiae Britannicae*, which prints the books from 1549 to 1662
[side by side](https://archive.org/details/liturgiaebritann00chur).

They are read with the 1662 propers, whichever table supplies the other days, as the rest of
the 1662 propers are. 1662 names no lessons for the Monday and Tuesday before Easter, nor
for the later weekdays of Easter and Whitsun Weeks, and those keep the course.

`src/data/propers-1662.ts` (`PROPER_WEEKDAYS_1662`), pinned by `resolve-office.test.ts`.

### 20. Days on which the 1662 table had no lesson — *fixed*

The daily table of 1662 leaves the lesson out on the date of a Holy Day that has its own:
25 March has no first lesson, and 11 June neither. The course skips the date, so nothing in
it belongs there. When the Holy Day gave way to a Sunday or a greater day (item 13), the
lesson was simply wanting. Between 2000 and 2100 that was 134 offices on 69 days with the
1662 propers, and 296 offices on 148 days with the 1928 propers, which give the 1662 table
no Sunday lessons of their own. Item 19 alone left 94 offices on 49 days of the first.

**The gap is now filled with the 1662 lesson of the Holy Day whose date it is**, at the same
office and in the same place. Only a wanting lesson is filled: whatever the Sunday, the
greater day or the course gives is kept. It is the same with either set of propers, since it
is the table of 1662 that is being completed.

1662 has no rule for it: its book moves no Holy Days, and does not say which of two gives
way. Wheatly, *A Rational Illustration of the Book of Common Prayer* (first published 1710), chapter V,
[knew the gap](https://archive.org/details/rationalillustra00whearich). He says that
ministers who kept the Sunday were "forced to use the second lesson for such holy-day,
there being a gap in the column", and that for the Annunciation in Passion Week, St. Mark
in Easter Week or St. Barnabas in Whitsun Week there was no agreed practice, and the bishop
should be asked. The 1871 table, which prints the Holy Days' own lessons on their dates, has
always been read here in this way.

Judgments, said so they can be overruled. With the 1662 propers the lesson is read again on
the day the feast is moved to, as Ecclesiasticus 2 is on 25 March and 8 April 2024. The
alternative considered was to read on the empty date the course that the moved feast
displaces, which repeats nothing and may be some two weeks out of its order. The second lesson
of 1 May at Evening Prayer (Jude) and of other Holy Days that keep one in the course is
untouched.

`src/lib/office/lectionary.ts` (`fillGap1662`), pinned by `resolve-office.test.ts`, which
reads every office from 2000 to 2100.

### 21. Proper collects for the saints of the devotional kalendar — *added*

Until now every saint of the devotional kalendar had the same text: the 1928 collect "A
Saint's Day", with the saint's name set into its blank, said after the Collect of the Day in
a section of its own. **A saint for whom an older book has left a collect now has it**, and
where it is said depends on the day:

| The day | Where the saint's collect is said | The hymn |
|---|---|---|
| No proper collect | After the Collect of the Day, as before | As before |
| An ordinary weekday | First, in the place of the Collect of the Day; the collects of the season (Advent, Christmas, Lent and the rest) follow it | Of the saint's theme |
| A Sunday | After the Sunday's collect or collects | Of the day or the season |
| A Sunday that is a day of the Blessed Virgin | First; the Sunday's collect and the collects of the season follow it | Of the Blessed Virgin |

A weekday that has a collect of its own is kept as a Sunday is: Ash Wednesday, the days of
Holy Week, the Monday and Tuesday in Easter Week and in Whitsun Week, Ascension Day, the
Ember and Rogation Days, Independence Day, Thanksgiving Day, and a red-letter Holy Day,
whether on its own date or moved. So is Evening Prayer on the eve of a Sunday or a feast,
when the morrow's Collect is said. On a day the kalendar shares between saints, where the
collect names only one of them, that collect is said by the rule above and the common
collect follows it, naming the others. The Second Sunday in Advent may fall on 8 December:
the Conception is then said first, as on any other Sunday.

**Which text.** For each day the books were searched in this order, and only books printed
before 1931 are used:

1. The Anglican books: the Prayer Book of 1549, the English Prayer Book of 1928, and the
   Scottish Prayer Book of 1929.
2. For a saint of the old English kalendar, the Sarum Missal, in the translation of F. E.
   Warren (1911).
3. For a saint added to the Western kalendar after the Middle Ages, and for a few older ones
   whom Sarum does not keep, the Anglican Missal (1921), whose English is that of the Roman
   Missal.

Its "by the prayers" or "by the merits" is kept as printed, as the Marian anthems already
are. No text is newly translated. The words are the book's own; only these things are
changed, so that each collect is printed as the others in this book are: the first word is
set in capitals, a space before a colon or a semicolon is closed up, and where the book gives
only the first words of the ending ("Through etc.", "Who livest etc."), or none, the ending is
written out in full.

Ninety of the 117 days have a collect of their own:

| The book | The days |
|---|---|
| The Scottish Book of Common Prayer (Cambridge, 1929) | The Visitation, the Falling Asleep, the Nativity and the Conception of the Blessed Virgin Mary; St. John before the Latin Gate; the Beheading of St. John Baptist; Patrick, Columba and Ninian |
| The English Prayer Book of 1928 | Mary Magdalene |
| The Sarum Missal in English, tr. Warren (London, 1911) | Hilary, Prisca, Wulfstan, Fabian, Agnes, Vincent, Brigid, Blasius, Agatha, Scholastica, Valentine, David, Chad, Perpetua, Gregory the Great, Edward the Martyr, Cuthbert, Benedict, Gabriel, Richard, Ambrose, Alphege, George, Dunstan, Aldhelm, Augustine of Canterbury, Nicomede, Boniface, Basil, Alban, the Translation of Edward, the Commemoration of St. Paul, the Translation of Martin, Swithun, Margaret, Anne, Pantaleon, Oswald, Laurence, Augustine of Hippo, Giles, Lambert, Jerome, Remigius, Faith, Denys, Edward the Confessor, Etheldreda, Raphael, Crispin and Crispinian, Leonard, Martin, Britius, Machutus, Hugh, Edmund, Cecilia, Clement, Catherine, Barbara, Nicholas, Lucy, Thomas of Canterbury, and Silvester |
| The Anglican Missal (London, 1921) | John Chrysostom, Thomas Aquinas, Francis de Sales, the Forty Martyrs of Sebaste, Joseph, Catherine of Siena, Monnica, Bede, Anthony of Padua, Irenaeus, Ignatius Loyola, Francis of Assisi, Teresa of Avila, the Entry of the Blessed Virgin Mary into the Temple, Francis Xavier, and John of the Cross |

Notes on the sources:

- **The Scottish book of 1929** is read in a scan of its first printing. A transcription
  found online follows a later printing, which adds a collect for the Falling Asleep; that
  collect is not in the book of 1929 and is not used. The book of 1929 appoints its collect
  for the Nativity of the Blessed Virgin "also for use on August 15 and December 8", and so it
  is said on all three days. It asks for purity and humility, and teaches nothing of the
  manner of her conception or of her death, which fits the names the kalendar gives those
  days. Its one collect for Kentigern, Patrick, Columba and Ninian reads "in this our land [or
  in these islands]"; this book says "in these islands", and sets in the saint's name. For
  St. John before the Latin Gate it appoints the Collect of St. John's Day, 27 December.
- **The English book of 1928** is used for Mary Magdalene. The Prayer Book of 1549 also has a
  collect for her day, but it is passed over, because it could not be printed here without
  being respelt. A set of collects for the lesser feasts that some transcriptions print as an
  appendix to the book of 1928 comes from the drafts of that book, not from the book as it was
  printed, and is not used.
- **The Sarum Missal** keeps some saints on another day, or only as a memory, and its collect
  is used on the kalendar's day: Alban (22 June in Sarum), Pantaleon (a memory on 28 July) and
  Hilary (a memory in the octave of the Epiphany). The collects for Gabriel, Raphael and
  Barbara are those of their votive Masses. The collect for Fabian names Sebastian with him,
  as Sarum keeps them together. The collect for Raphael names him only as "the blessed
  archangel" who guided Tobias. The collect for Richard is printed with no ending, and the
  usual one is supplied.
- **The Anglican Missal** keeps the Forty Martyrs on 10 March, a day after this kalendar.

The other 27 days keep the common collect:

- **The Reformers and the martyrs of the Reformation** (John Rogers, Laurence Saunders, John
  Hooper and Rowland Taylor, Martin Luther, Robert Ferrar, Hugh Latimer and Nicholas Ridley):
  no book before 1931 gives them a collect.
- **The saints of the East** (Seraphim of Sarov, Gregory the Theologian, the Three Hierarchs,
  the Finding of the Head of the Forerunner, Mark of Athens, Constantine and Helen): their
  own books have troparia, not collects, and no Western book was found that has them.
- **Uriel**: no book has him.
- **Only a common collect** (Lucian, Polycarp, Anselm, Athanasius, Martha, Clare, Bernard,
  and Ignatius of Antioch): the books give only the common collect of a martyr, a doctor or a
  virgin, which says no more than this book's own.
- **Another saint, or another rite.** For Antony the Great, Sarum has only a votive Mass
  against a disease; for Leo the Great, a collect of Leo II; for Cyprian, a collect of
  Cyprian of Antioch.
- **Not found** in any of these books: Aidan, Theodore of Tarsus, and Alfred and Demetrius.

On a shared day where the collect names only one saint, the others (Anskar, Thomas Cranmer,
John Calvin, John Frith, Elijah, William Tyndale, Hilda, and Clement of Alexandria) are
named in the common collect that follows it.

**The hymns** come from the Hymnal of 1916, the one book the app holds. Each saint with a
proper collect is given a theme (martyrs; bishops, priests and deacons; teachers of the
faith; those who carried the Gospel to a people; virgins and holy women; abbots, monks and
friars; other confessors, kings among them; the Blessed Virgin; the archangels), and each
theme a few hymns from the book's own sections, read for their words. Three days take the
hymns of a feast the book has a section for: St. John before the Latin Gate takes St. John's
hymn with those of the teachers; the Commemoration of St. Paul, the hymns of his Conversion;
and the Beheading of St. John Baptist, his hymn with those of the martyrs. No hymn of more
than nine verses is used, and a theme hymn with an Alleluia is passed over from Septuagesima
until Easter, as the companion hymns for All Saints already are. When the saint's collect follows the day's, the hymn is the
day's or the season's, even for an archangel.

Judgments, said so they can be overruled. A weekday in the week after Ash Wednesday or
Ascension Day, and in the octave of Christmas, is an ordinary weekday here: the season's
collect it would say is said after the saint's. The theme given to each saint, and the
hymns given to each theme, are this book's choice and none of the sources'.

`src/data/proper-collects.ts` holds the texts, their sources and their themes;
`src/lib/office/proper-saint.ts` (`collectsAt`, `properLeads`) decides where the collect is
said, and `src/lib/office/hymns.ts` the hymn. They are pinned by `proper-saint.test.ts`,
`proper-collects.test.ts` and `hymns.test.ts`.

### 22. The collect of the week on proper-saint and red-letter weekdays — *changed*

The printed 1928 Tables of Precedence (BCP p. li, quoted in item 13) say:

> On these Holy Days the Collect, Epistle and Gospel for the Feast shall be used; but on
> Sundays the Collect for the Feast shall be followed by the Collect for the Sunday.

On a weekday, therefore, the printed 1928 rubric gives a red-letter Holy Day its own Collect
only, followed by any repeating seasonal or octave collect ordered in the Propers (such as
Advent I, Ash Wednesday, or Christmas Day). It does not add the Collect of the Sunday of the
week on a weekday. The app's earlier order on weekday red-letter feasts followed the printed
book and was not an error. The devotional kalendar is this book's own addition (item 21), so
the 1928 rubrics do not govern it; under item 21, a saint's proper collect that stood first
on an ordinary weekday replaced the Collect of the Day and was followed only by the repeating
seasonal collects.

**Judgment, said here so it can be overruled.** Whenever a repeating seasonal or octave
collect is ordered (`seasonalCollects` non-empty), both a leading proper collect of the
devotional kalendar and a weekday red-letter feast are now followed by the week's Sunday
Collect and then the repeating seasonal or octave collect, before the Collects for Peace and
for Grace (or Aid). That keeps the Sunday Collect of the week (such as Advent II–IV or Lent
I–V) in the office throughout the seasons and octaves that carry a repeating collect. On
weekday red-letter Holy Days in Advent II–IV and Lent I–V (St. Thomas, St. Matthias, and the
Annunciation when kept on a weekday in those weeks), this is a deliberate departure from the
printed 1928 rubric.

**A red-letter Holy Day on an Ember Day** follows a further judgment made at the user's
request. The printed 1928 Tables of Precedence (p. li) give a weekday feast its own Collect
only (followed by any repeating seasonal collect). By this judgment, when a red-letter Holy
Day falls on an Ember Day, the feast's Collect still stands first, followed by the Ember
Collect in the place the week's Sunday Collect would otherwise hold, and then any seasonal
collect, whether or not a repeating seasonal collect is in force. Thus Friday 21 December
2029 (St. Thomas) reads `thomas`, `ember`, `advent-1`; Saturday 24 February 2029 (St.
Matthias) reads `matthias`, `ember`, `ash-wednesday`; and Friday 21 September 2029 (St.
Matthew) reads `matthew`, `ember`.

| Season or octave | Weekday order (before Peace and Grace/Aid) |
|---|---|
| Advent I | Feast/saint → Advent I |
| Advent II–IV | Feast/saint → Advent II–IV → Advent I |
| Octave of Christmas (Dec 26–Jan 1) | Feast/saint → Christmas Day (Christmas I shares the exact wording of Christmas Day, so it is not repeated) |
| Octave of the Epiphany (Jan 7–13) | Before Epiphany I: saint → Epiphany. After Epiphany I (for example St. Hilary, Jan 13): saint → Epiphany I → Epiphany |
| Thu–Sat after Ash Wednesday | Feast/saint → Ash Wednesday (Ash Wednesday's collect serves unto Lent I, never Quinquagesima) |
| Lent I–V | Feast/saint → Lent I–V → Ash Wednesday |
| Easter Week (Wed–Sat) and Whitsun Week (Thu) | Saint → Easter Day / Whitsunday |
| Fri–Sat after Ascension Day | Feast/saint → Ascension Day (Ascension's collect serves unto the Sunday after, never Easter V) |
| Octave of Ascension, Mon–Thu after Ascension Sunday | Saint → Sunday after Ascension → Ascension Day |
| Octave of All Saints (Nov 2–8) | Saint → Sunday after Trinity → All Saints |
| Red-letter Holy Day on an Ember Day | Feast → Ember (→ seasonal collect, if in Advent or Lent) |
| Ordinary weeks with no repeating seasonal collect (Jan 2–5, Epiphany II–VI after Jan 13, Pre-Lent, Easter I–V before Ascension, Fri–Sat after Ascension Octave, ordinary Trinity) | Unchanged (feast or saint alone on a weekday, except a feast on an Ember Day above) |

Evening Prayer on the eve of a weekday red-letter feast in these seasons, or of a feast that
falls on an Ember Day (for example Thursday 20 December 2029 for St. Thomas, or Friday 20
September 2030 for St. Matthew), inherits the feast's collects in the same order. Ordinary
Ember Days without a red-letter feast keep their own Collect followed by the seasonal
collect, as in item 14; Ember Saturday's Evening Prayer keeps the Sunday's Collect, and
Ember Days keep the season's hymns.

`src/lib/office/calendar.ts`, `src/lib/office/proper-saint.ts`, pinned by `calendar.test.ts`,
`proper-saint.test.ts` and `office-document.test.ts` (and mirrored in `macApp/`).

### 23. The 1928 office defaults buttons in Settings — *added*

Settings now opens with **1928 office defaults**, offering two buttons, **Lectionary psalter**
and **30-day psalter**, for praying Morning and Evening Prayer as the 1928 book orders it,
without the app's optional additions. Both psalter cycles belong to the 1928 book: the 1945
Table of Lessons appoints psalms for each day of the Christian year, while the Psalter itself
keeps the thirty-day monthly course, which the rubrics still allow.

**What either button sets, and why:**

| Setting | Value set | Reason |
|---|---|---|
| Daily lessons (`lectionary`) | `"1928"` (American) | The 1945 American table carried in later printings of the 1928 book (item 6), rather than 1662 or 1871. |
| Psalm cycle (`psalter`) | `"1928"` or `"30day"` | The cycle named on the button chosen. |
| Psalm text (`psalmText`) | `"bcp1928"` (1928 Prayer Book) | The Coverdale Psalter as printed in 1928, rather than the chosen Bible translation. |
| Sundays & holy days (`propers`) | `"1928"` | The 1928 proper lessons for Sundays, red-letter Holy Days, and their eves, rather than 1662. |
| Proper psalms (`useProperPsalms`) | `true` | Directed by the 1945 table on the named greater days and their eves (item 17), and provided for the thirty-day course in the 1928 Table of Proper Psalms (item 4). |
| Devotional kalendar (`devotionalKalendar`) | `false` | The 117-day devotional kalendar is this app's own addition (item 21); the 1928 book appoints only the red-letter Holy Days. |
| Hymns (`hymns`) | `false` | The 1928 Morning and Evening Prayer rubrics do not appoint an office hymn before *Benedictus* or *Magnificat*. |
| Marian anthems (`marianAnthems`) | `false` | The seasonal Marian anthems after the third collect are this app's own addition (item 16), not printed in 1928. |
| A Reading (`officeReading`) | `"off"` | The patristic, Reformation, or Anglican reading after the Creed is this app's own addition, not printed in 1928. |

**What both buttons leave as they were, and why:**

- **Choices the 1928 book itself allows in the office:** the Creed (`creed`, since the 1928
  rubric allows either the Apostles' Creed or the Nicene Creed), what follows the third
  Collect (`afterCollects`, since the 1928 rubric permits the Litany, the Penitential Office,
  or both in place of the closing Prayers), and the full exhortation before the Confession
  (`extraPrayers`, since the 1928 book prints both *"Dearly beloved brethren"* and *"Let us
  humbly confess our sins unto Almighty God"*). The buttons do not override choices the 1928
  rubrics leave to the reader.
- **Bible, lay reader, and prayer lists:** the Bible translation (`translation`, since the
  1928 book does not print the text of the lessons), **Said by a lay reader** (`layReader`,
  so a lay person who does not pronounce the priestly Absolution is not silently switched back
  to it; see item 18), and the reader's intercessions and thanksgivings (`intercessions`,
  `thanksgivings`, which fill the bracketed spaces printed in the 1928 prayers).
- **Display, reading, rosary, and device settings:** showing or hiding rubrics (`showRubrics`), the
  reading tradition (`readingTradition`, which takes effect only if A Reading is turned back on),
  appearance (`theme`), text size (`fontSize`), RSVP speed and colors (`rsvpWpm`, `rsvpTheme`),
  the Rosary display and bead appearance (`rosaryView`, `rosaryColor`, `rosaryFinish`,
  `rosaryMetal`), and on the Mac the morning and evening reminders.

These buttons change only the preferences in Settings; the calendar and collect rules recorded
in items 13 to 17 and item 22 apply as resolved above.

`src/lib/office/settings.ts` (`rubric1928Preset`, `matchesRubric1928`) and
`src/components/settings/PrayerBookSection.tsx` (previously `RubricPresets.tsx`), pinned by
`settings.test.ts` and `settings-store.test.ts` (and mirrored in `macApp/` `Preferences.swift`
and `SettingsView.swift`). *(The shorter office formerly reset here was removed; see item 29.)*

### 24. Reading traditions for the Reading after the Creed — *added*

The optional Reading after the Creed is this book's own addition, not printed in the 1928
Prayer Book (item 23). Settings now offers **Reading tradition** inside the **A Reading**
card whenever A Reading is turned on, with two choices: **Traditional** (the default) and
**Anglo-Catholic**.

**Judgment, said here so it can be overruled.** At the user's request, the two traditions
distinguish the Gospel homilies read on Sundays and holy days, and Anglo-Catholic also
replaces John Calvin's fifteen weekday psalm commentaries with the Fathers and High Church
divines while sharing the rest of the weekday psalter commentaries:

- **Shared across both traditions (96 Readings):** 45 weekday psalm commentaries (Augustine,
  George Horne, and J. M. Neale and R. F. Littledale) and 51 Gospel homilies (50 from the
  Church Fathers and Lancelot Andrewes on the Epiphany).
- **Traditional (58 additional Readings, 154 active):** pairs the shared Fathers with the
  Reformers and classic High Church divines (John Calvin, Martin Luther, John Wesley, and
  Hugh Latimer) on the remaining 43 Sundays and holy days (including six Calvin and Luther
  homilies for the Sunday after Christmas, the Circumcision, the First and Fourth Sundays
  after the Epiphany, Maundy Thursday, and Easter Tuesday), and keeps John Calvin's fifteen
  weekday psalm commentaries (Psalms 8, 18, 25, 46, 51, 63, 73, 78, 86, 94, 104, 107, 115,
  130, and 139).
- **Anglo-Catholic (58 additional Readings, 154 active):** pairs the shared Fathers with
  patristic homilies (Saint John Chrysostom, Saint Gregory the Great, Saint Augustine,
  Saint Ambrose, Saint Jerome, Saint Bede the Venerable, and Saint Hilary of Poitiers) and
  Caroline and Oxford divines (Lancelot Andrewes, John Keble, John Henry Newman, Edward
  Bouverie Pusey, and J. M. Neale), including all seven red-letter feasts that previously had
  Reformer or Wesley homilies (St. Stephen, Conversion of St. Paul, the Annunciation, St.
  John Baptist, St. Bartholomew, St. Matthew, and All Saints), and replaces all fifteen of
  Calvin's weekday psalm commentaries with commentaries and psalm sermons by Saint Augustine
  (Psalms 8, 18, 63, 86, 94, 130), J. M. Neale and R. F. Littledale (Psalms 46, 73, 115),
  Edward Bouverie Pusey (Psalms 25, 51), George Horne (Psalms 107, 139), Lancelot Andrewes
  (Psalm 78), and John Henry Newman (Psalm 104). No writing of John Calvin appears in the
  Anglo-Catholic schedule or filtered Readings library.

Every text is in the public domain in the United States, drawn from editions published
between 1825 and 1909. The new sources added to `scripts/ingest-readings.py` are John Henry
Newman, *Parochial and Plain Sermons*, vol. 2 (London, 1868); John Keble, *Sermons for the
Christian Year*, vols. 5 and 8 (Oxford, 1876–1877); Edward Bouverie Pusey, *Parochial
Sermons*, vols. 2 and 3 (Oxford, 1878–1886) and *Parochial and Cathedral Sermons* (Oxford,
1882); and J. M. Neale, *Sermons Preached in Sackville College Chapel*, vol. 4 (London,
1882). The **1928 office defaults** buttons turn A Reading off and leave `readingTradition`
unchanged.

`scripts/ingest-readings.py`, `scripts/readings/selections.txt`, `src/lib/office/readings.ts`,
`src/lib/office/settings.ts`, `src/components/settings/LessonSettings.tsx`, and
`src/components/articles/ReadingsView.tsx`, pinned by `readings.test.ts`, `settings.test.ts`,
`settings-store.test.ts`, and `office-document.test.ts` (and mirrored in `macApp/`).

*(See item 28 for the expansion to Morning & Evening feast pairs, feast eves, weekday Scripture
lesson commentaries, expanded psalter coverage, and zero-repeat annual scheduling.)*

### 25. The shorter office redesigned — *removed; see item 29*

The 1928 American Book of Common Prayer prints rubrics that allow Morning and Evening Prayer to
be shortened at four points:

- **One psalm** (*The Use of the Psalter*, p. vii):

  > The Minister shall, on the days for which they are appointed, or on the eves thereof, use
  > one or more of the Proper Psalms, as set forth in the Table of Proper Psalms. But NOTE,
  > That on other days, instead of reading from the Psalter as divided for Daily Morning and
  > Evening Prayer, he may read one or more of the Psalms for the Day, or one or more of the
  > Psalms from the Selections set forth by this Church. And NOTE further, That in the case of
  > a Psalm which is divided into sections, the Minister may use a section or sections of such
  > Psalm.

- **Passing from the Sentences directly to the Opening Versicles, with the Lord's Prayer
  deferred to the Prayers after the Creed** (Morning Prayer, p. 5; Evening Prayer, p. 21):

  > *Morning Prayer (p. 5):* On any day, save a Day of Fasting or Abstinence, or on any day
  > when the Litany or Holy Communion is immediately to follow, the Minister may, at his
  > discretion, pass at once from the Sentences to the Lord’s Prayer, first pronouncing, *The
  > Lord be with you... Let us pray.* And Note, that when the Confession and Absolution are
  > omitted, the Minister may, after the Sentences, pass to the Versicles, *O Lord, open thou
  > our lips*, etc., in which case the Lord’s Prayer shall be said with the other prayers,
  > immediately after *The Lord be with you*, etc., and before the Versicles and Responses
  > which follow, or, in the Litany, as there appointed.

  > *Evening Prayer (p. 21):* But he may, at his discretion, pass at once from the Sentences
  > to the Lord’s Prayer, first pronouncing, *The Lord be with you... Let us pray.* And NOTE,
  > that when the Confession and Absolution are omitted, the Minister may, after the
  > Sentences, pass to the Versicles, *O Lord, open thou our lips*, etc., in which case the
  > Lord’s Prayer shall be said with the other prayers, immediately after *The Lord be with
  > you*, etc., and before the Versicles and Responses which follow.

- **Omitting one Lesson at Evening Prayer** (Evening Prayer, p. 26):

  > But, NOTE, That the Minister, at his discretion, may omit one of the Lessons in Evening
  > Prayer, the Lesson read being followed by one of the Evening Canticles.

- **Ending after the Collects** (Morning Prayer, p. 17; Evening Prayer, p. 31):

  > *Morning Prayer (p. 17):* The Minister may here end the Morning Prayer with such general
  > intercessions taken out of this Book, as he shall think fit, or with the Grace.

  > *Evening Prayer (p. 31):* The Minister may here end the Evening Prayer with such Prayer,
  > or Prayers, taken out of this Book, as he shall think fit.

**What the shorter office now does.** Both Morning and Evening Prayer pass from the opening
Sentence directly to the Opening Versicles (`PASS_TO_VERSICLES_RUBRIC`), omitting the
Exhortation, Confession and Absolution on all days (including fast-day mornings) and deferring
the Lord's Prayer to the Prayers after the Creed, under the 1928 rubric *"Here, if it hath not
already been said, shall follow the Lord’s Prayer."* Morning Prayer keeps the *Venite* without
its seasonal antiphon (or *Christ our Passover* on Easter Day, *O praise the Lord* on
Thanksgiving Day, and omitted on Ash Wednesday and Good Friday). Both offices read the first
appointed psalm (a Psalm 119 section counts as one psalm; *Gloria in excelsis* is omitted at
Evening Prayer), then one Lesson (defaulting to the First Lesson at Morning Prayer and the
Second Lesson at Evening Prayer, with a choice in the office between First Lesson and Second
Lesson; Evening Prayer prints `OMIT_LESSON_RUBRIC_EP` above it) followed by one short Canticle:
*Benedictus es, Domine* (default), *Jubilate Deo* or *Benedictus* at Morning Prayer, and *Nunc
dimittis* (default), *Magnificat* or *Bonum est* at Evening Prayer. After the Creed come the
salutation (priest or lay reader), *Let us pray*, the deferred Lord's Prayer, the two Morning
Prayer suffrages at both offices, the Collect of the Day (including eve and seasonal collects),
and the office's own fixed collect (**A Collect for Grace** at Morning Prayer and **A Collect
for Aid against Perils** at Evening Prayer) before `END_OFFICE_RUBRIC` and the Grace. The
optional Reading after the Creed, the devotional kalendar's collect, the hymns and the Marian
anthem are all omitted in the shorter office. **Before the Grace** (`compactClose`) now
defaults to `"grace"` (**Nothing**), migrating older saved settings (store version 3 and
earlier) to `"grace"` at version 4 while keeping **Reflection** and **Reflection & prayers**
available in Settings.

**Judgment, said here so it can be overruled.** The earlier shorter office stated that Morning
and Evening Prayer were shortened "only as the 1928 rubrics allow", even though it omitted the
fixed collects and shortened the Evening Prayer suffrages. This redesign makes the shorter
office genuinely brief for daily use and states plainly where it follows the 1928 rubrics and
where it abridges them:

- *Allowed by the 1928 rubrics:* passing from the Sentences to the Opening Versicles with the
  Lord's Prayer deferred to the Prayers after the Creed (pp. 5, 21), reading one psalm (p. vii),
  omitting one Lesson at Evening Prayer with one Evening Canticle (p. 26), and ending the office
  after the Collects (pp. 17, 31).
- *Abridgments of this book:* omitting the Confession and Absolution on fast-day mornings
  (Morning Prayer p. 5 excepts a Day of Fasting or Abstinence), omitting one Lesson and one
  Canticle at Morning Prayer (the single-lesson rubric is printed only at Evening Prayer, p. 26),
  omitting **A Collect for Peace** while retaining **A Collect for Grace** at Morning Prayer and
  **A Collect for Aid against Perils** at Evening Prayer, and saying the two Morning Prayer
  suffrages in place of the six Evening Prayer suffrages. Omitting the Reading, the devotional
  kalendar's collect, the hymns and the Marian anthem drops additions of this book rather than
  parts of the 1928 office.

`src/data/liturgy.ts`, `src/lib/office/blocks.ts`, `src/lib/office/compact-office.ts`,
`src/lib/office/office-document.ts`, `src/lib/office/settings.ts`, and
`src/components/settings/OfficeSettings.tsx`, pinned by `compact-office.test.ts`,
`office-document.test.ts`, `morning-prayer.test.ts`, `settings.test.ts`, and
`settings-store.test.ts` (and mirrored in `macApp/`).

### 26. Two 1871 holy-day lessons settled from the Act of 1871 — *fixed*

Previously Open Item B. Checked against the Schedule to the Prayer Book (Tables of Lessons)
Act 1871 (`34 & 35 Vict. c. 37`), which settles all three rows:

- **The Circumcision, 1 January, Morning First Lesson:** `Genesis 17:9-27` (was `Genesis
  17:19-27` in the online transcription).
- **St. Thomas, 21 December, Morning Second Lesson:** `John 20:19-24` (was `John 19:1-24`).
- **29 February:** `Matthew 7` (Morning Second Lesson) and `Romans 12` (Evening Second Lesson)
  are statutory in the Schedule to `34 & 35 Vict. c. 37` and are kept as printed.

`src/data/lectionary-1871.json`, pinned by `src/data/lectionary-1871.test.ts` and
`src/lib/office/office-1662.test.ts`.

### 27. The 1662 Book of Common Prayer Daily Office — *added*

The app now offers **1662 Classic** alongside **1928 American** under **Prayer Book** in
Settings (`settings.prayerBook`, defaulting to `"1928"` so existing users see no change).
All 1662 office texts, rubrics, collects, and Litany petitions are drawn from the historic
1662 Book of Common Prayer (the Sealed Book, checked against `churchofengland.org` and
`justus.anglican.org`), paired with the public-domain 1789/1928 American BCP civil prayers
where selected.

Key liturgical rules and judgments for the 1662 Daily Office, recorded here so each can be
reviewed or revised deliberately:

- **Order of Morning and Evening Prayer.** Both offices open with one of the eleven shared
  penitential Sentences, the full Exhortation (never shortened), the General Confession, the
  Absolution followed by the post-Absolution *Amen* rubric (or the lay reader's Collect for
  pardon without that rubric), the Lord's Prayer with doxology, and the two-part Preces
  (kneeling *O Lord, open thou our lips* and *O God, make speed to save us*, then standing
  *Gloria Patri* and *Praise ye the Lord*). Morning Prayer says the full eleven-verse
  *Venite* (no seasonal antiphons; kept on Ash Wednesday and Good Friday; replaced by the
  eight-verse *Easter Anthems* on Easter Day; omitted on the 19th day of the month when
  Psalm 95 is read in the 30-day ordinary course, though still said when Proper Psalms replace
  the ordinary course on that date). Evening Prayer omits *Gloria in excelsis* after the
  Psalms. The Canticles follow 1662 exactly: *Te Deum* (no *Gloria Patri*) or *Benedicite*
  (ending *"O Ananias, Azarias, and Misael"*, with *Gloria Patri*); *Benedictus* or *Jubilate
  Deo* (with *Benedictus* automatically excluded on St. John Baptist's Day and whenever Luke
  1:68–79 is appointed in the Second Lesson); *Magnificat* or *Cantate Domino* (automatically
  excluded on the 19th when Psalm 98 is read in the ordinary course); and *Nunc dimittis* or
  *Deus misereatur* (automatically excluded on the 12th when Psalm 67 is read in the ordinary
  course). After the Creed follow the Salutation, the Lesser Litany, the second Lord's Prayer
  without doxology, all six Suffrages at both offices, the three Collects, the Anthem rubric,
  the closing prayers (the historic Five Prayers in Royal mode, or the US civil-authority prayers
  in US Civil mode) or (at Morning Prayer only) the 1662 Litany, *2 Cor. xiii.* (The Grace),
  and the 1662 ending line.
- **The Creed of Saint Athanasius (*Quicunque Vult*).** Appointed at Morning Prayer on its
  thirteen feasts—nine fixed feasts (Christmas Day, Epiphany, St. Matthias, St. John Baptist,
  St. James, St. Bartholomew, St. Matthew, SS. Simon and Jude, and St. Andrew) plus Easter
  Day, Ascension Day, Whitsunday, and Trinity Sunday—with all 42 pointed verses followed by
  *Gloria Patri*. Defaults to the Athanasian Creed on those mornings with an inline toggle to
  the Apostles' Creed (`choices.creed1662`); never appointed at Evening Prayer or on the
  weekdays following Easter, Ascension, Whitsunday, Trinity, Christmas, or Epiphany. The
  Nicene Creed is not offered in the 1662 Daily Office.
- **Collects, concurrence without transfer, and 24 fixed Red-Letter days.** Eighty-four
  authentic 1662 Collects live in `src/data/collects-1662.ts` (including *"The Twenty-fifth
  Sunday after Trinity"* for *Stir-up*, and historic 1662 wording throughout). The
  Transfiguration (a Black-Letter day in 1662), Independence Day, and Thanksgiving Day are
  omitted. Because the 1662 book has no Table of Transference, fixed feasts remain on their
  calendar dates: Christmas through the Epiphany (Dec 25–Jan 6) are kept even on a Sunday,
  while the remaining eighteen fixed Holy Days yield without transfer when concurring with any
  Sunday, Ash Wednesday, Holy Week through Easter Tuesday, Ascension Day, or Monday and
  Tuesday in Whitsun Week. The Collect of the Circumcision serves January 2–5 (including the
  Second Sunday after Christmas, whose proper lessons *Isaiah 41* / *43* are still kept).
  Monday through Thursday before Easter use Palm Sunday's Collect; Easter Monday and Tuesday
  use Easter Day's; Whitsun Monday and Tuesday use Whitsunday's. Repeating seasonal collects
  follow the 1662 rubrics strictly: Advent I until Christmas Eve, Christmas Day December 26–31
  only (not Circumcision), and Ash Wednesday throughout Lent through Easter Even—with no
  Epiphany, Ascension, All Saints, Easter Week, or Whitsun Week octave repeats.
- **Table of Vigils, Fasts, and Days of Abstinence, and Eve Collects.** In 1662 mode, `isFast`
  marks the Forty Days of Lent (excluding Sundays), the twelve Ember Days, the three Rogation
  Days (fasts in 1662, unlike 1928), the sixteen Evens or Vigils (shifting a Monday feast's
  vigil to Saturday rather than Sunday, per the 1662 rubric), and all Fridays of the year
  except Christmas Day alone (so Fridays between December 26 and January 6 fast in 1662).
  Evening Prayer takes the morrow's Collect only for Sundays and the sixteen feasts that have
  a Vigil or Eve (not St. Michael, and not the Epiphany). *(Revised in item 30: all twenty-four
  kept Red-Letter Feasts now take First Evensong / Eve Collects in 1662, while the sixteen-feast
  Table of Vigils continues to govern fasting Vigils alone, excluding suppressed feasts and
  Easter Week.)*
- **State prayers (US Civil vs. Historic 1662 Royal).** Controlled by `settings.statePrayers`,
  defaulting to `"us"` (public-domain 1789/1928 American BCP prayers for the President and all in
  Civil Authority—plus Christian Rulers & Magistrates in the Litany—with *"O Lord, save the
  State."*). Following both the 1662 Sealed Book (where *A Prayer for the High Court of
  Parliament* sits only in *Prayers and Thanksgivings* *"to be read during their Session"*) and
  the 1789/1928 American BCP (where *A Prayer for Congress* sits only in *Prayers and
  Thanksgivings* *"To be used during their session"*), session-only legislative prayers are
  omitted from fixed Morning and Evening Prayer. Because US Civil mode replaces the two Royal
  prayers (King and Royal Family) with the single prayer for the President and all in Civil
  Authority, the rubric before the closing prayers omits the numeral (*"Then these Prayers
  following are to be read here..."*), while choosing **Royal (1662)** restores the authentic
  1662 Sealed Book Restoration prayers (King CHARLES, Queen Catherine, Mary the Queen-Mother,
  James Duke of York, and the Lords of the Council, with *"O Lord, save the King."*) and the
  verbatim *"Then these five Prayers following..."* rubric. The historic 1662 Restoration names
  are used verbatim rather than substituting a modern sovereign, keeping the text strictly
  public-domain and true to the 1662 book.
- **Ember Week prayers and Ash Wednesday Commination.** Because the 1662 book provides no
  Ember or Rogation Collect of the Day, Ember Days keep the week's Sunday Collect and add both
  Ember Week prayers from *Prayers and Thanksgivings upon several occasions* in the closing
  prayers. On Ash Wednesday Morning Prayer (whether with the Prayers or the Litany), the
  office displays the Commination rubric note; the 1928 Penitential Office is omitted in 1662,
  and stored 1928 `afterCollects` values (`"penitential"` → `"prayers"`, `"both"` → `"litany"`)
  and 1928-only canticle selections (`"benedictus-es"`, `"bonum"`, `"benedic"`) coerce cleanly
  without mutating saved 1928 preferences.
- **Coverdale Psalter sharing note.** To avoid duplicating 150 psalms in the offline bundle,
  1662 mode shares the bundled Coverdale Psalter (`public/bible/bcp1928/psa.json`). One
  known textual difference is recorded here openly: the American 1928 Psalter omits the three
  Septuagint/Vulgate verses of **Psalm 14:5–7** (*"Their throat is an open sepulchre..."*)
  that stand in the 1662 Coverdale Psalter, alongside minor American spellings (`show` for
  `shew`, `peoples` for `people`).
- **1662 Propers and 1871 pairing fixes.** Corrected All Saints 1662 MP Second Lesson to
  `Hebrews 11:33-12:6`, added 1662 proper lessons for the Twenty-fifth (`Proverbs 15` / `16`)
  and Twenty-sixth (`Proverbs 17` / `19`) Sundays after Trinity (indexing Trinity Sundays by
  actual Sunday number after Trinity, with the rare Twenty-seventh Sunday—such as 2035—using
  `epiphany-6`, `Isaiah 65` / `66`), kept 1871 Fixed Holy Day lessons intact when `lectionary:
  "1871"` is paired with `propers: "1662"` (while still applying 1662 Proper Psalms and Sunday
  or movable propers), and suppressed 1928 Eve lesson/psalm overlays under `propers: "1662"`.
- **Short Exhortation scope.** The brief invitation before the Confession (`extraPrayers:
  false`) remains 1928-only: 1662 mode always says the full Exhortation while leaving saved
  1928 preferences untouched. Optional additions (devotional kalendar, 1916 Hymnal, Marian
  anthems, A Reading after the Creed, lay reader adaptation, and personal prayer lists) remain
  available, and the strict rubrics action (**Use strict 1662 rubrics**) restores the 1662
  tables and Coverdale Psalter and turns off optional additions. *(The shorter office formerly
  kept 1928-only was later removed altogether; see item 29.)*

`src/data/liturgy-1662.ts`, `src/data/litany-1662.ts`, `src/data/collects-1662.ts`,
`src/data/collects.ts`, `src/data/propers-1662.ts`, `src/lib/office/calendar.ts`,
`src/lib/office/lectionary.ts`, `src/lib/office/proper-saint.ts`,
`src/lib/office/after-collects.ts`, `src/lib/office/office-1662.ts`,
`src/lib/office/office-document.ts`, `src/lib/office/settings.ts`, and
`src/components/settings/PrayerBookSection.tsx`, pinned by `office-1662.test.ts`,
`after-collects.test.ts`, `settings.test.ts`, `settings-store.test.ts`, and
`resolve-office.test.ts`.

### 28. Optional Office Readings — Feast Morning & Evening Pairs, Eves, Scripture Lessons & Annual Zero-Repeat Scheduling — *changed*

The optional Reading after the Creed (item 24) has been expanded from a 212-reading Gospel and
60-psalm set into an annual zero-repeat library covering Morning and Evening Prayer on Sundays
and Holy Days, Principal and Red-Letter Feast Eves, weekday Scripture lessons, and an expanded
Psalter across both the 1928 and 1662 offices and all three lectionaries (American 1945, 1662,
and 1871).

- **Why feast Evening Prayer previously fell back to unread psalms.** Previously,
  `READING_FOR_GOSPEL` held only one homily per day per tradition, and `officeReading()` locked
  it to `gospelOffice = setting === "ep" ? "ep" : "mp"`. Whenever `officeReading === "both"`,
  Evening Prayer on Christmas Day, Easter Day, Sundays, and every Holy Day bypassed the feast
  reading and entered the psalm scan. Because `READINGS_FOR_PSALM` indexed only 60 psalms or
  Psalm 119 sections (one per 30-day slot), any office whose proper or lectionary psalms fell
  outside those 60 keys—including Christmas Day EP (Psalm 45), Christmas Eve EP (Psalm 85),
  Good Friday EP (Psalms 69 and 88), Easter Day EP (Psalms 98 and 114), Ascension Day EP
  (Psalms 24 and 47), 10 of 25 1928 Fixed Holy Days EP, and 8 of 19 Fixed Holy Day Eves—silently
  fell back to `READING_FOR_SLOT["DD-ep"]`, serving a commentary on a 30-day psalter psalm that
  was never read in that office (such as Psalm 119:73–104 on Christmas Day EP).
- **1662 reading-key fixes (zero duplicate keys across 2000–2100).** Under 1662 rubrics, the
  Second Sunday after Christmas uses the Collect of the Circumcision, so `gospelKey()`
  previously mapped both January 1 and a January 2–5 Sunday to `"circumcision"` (colliding in 9
  of 15 years). `gospelKey()` now keys `day.isSunday && day.weekKey === "christmas-2"` as
  `"christmas-2"`, and restores the eight 1662 proper weekdays (`holy-monday` through
  `maundy-thursday`, `easter-monday` and `easter-tuesday`, and `whit-monday` and `whit-tuesday`)
  from `weekKey` and weekday without changing 1662 collect or eve rules. Across every civil year
  from 2000 to 2100, neither the 1928 nor the 1662 calendar produces a duplicate reading key.
- **Feast Morning & Evening pairs and 26 Principal & Red-Letter Eves.** Every Sunday and Holy
  Day (`PROPERS_1928`, 94 keys) carries a Morning Prayer reading (`gospel:<key>`) and a distinct
  Evening Prayer reading (`ep:<key>`). Dedicated Eve readings (`eve:<key>`) cover all **26**
  Principal Feasts and Red-Letter Holy Days that ever trigger `eveOf(date, prayerBook)`—100% of
  the **26** eves in the 1928 calendar (the six Principal Feasts plus 20 Fixed Holy Days,
  including the Eve of the Circumcision on December 31) and 100% of the **19** eves in the 1662
  calendar (the 16 Vigil feasts plus Trinity Sunday, and Circumcision or Epiphany when kept on a
  Sunday; expanded to **25** eves in 1662—all twenty-six minus the Transfiguration—in item 30).
  Ordinary Saturday eves of plain Sundays return `null` from `eveKey()` so ordinary
  Saturday Evening Prayer draws from the weekday pool. When a Principal or Red-Letter Eve lands
  on a Proper Day (such as Easter Even → Easter Day, Advent IV → Christmas, or an ordinary Sunday
  before a Holy Day), Morning Prayer keeps the day's own reading and Evening Prayer takes the
  morrow's Eve reading (matching `officeCollects` and `hymnFor`), never repeating tomorrow's
  Morning or Evening reading.
- **Lesson-first + appointed-Psalm annual zero-repeat solver.** `scripts/ingest-readings.py` and
  `src/data/readings-schedule.ts` extend the schedule with `READING_FOR_EP`, `READING_FOR_EVE`,
  and `READINGS_FOR_LESSON` (indexed by book, chapter, or verse range and matched by `VerseRef`
  overlap via `parseLesson()`), alongside expanded `READINGS_FOR_PSALM` covering missing proper
  and lectionary psalms. `solveYearReadings()` solves all 730–732 offices of a civil year once
  per `(year, prayerBook, lectionary, propers, psalter, useProperPsalms, readingTradition)` in a
  deterministic two-pass schedule (so switching `officeReading` between `"both"`, `"mp"`, and
  `"ep"` projects from the same year plan without reshuffling):
  1. **Pass 1** locks all Proper MP (`gospel:`), Feast Eve (`eve:`), and Proper EP (`ep:`)
     readings into the year's used set.
  2. **Pass 2** builds ordered candidate lists for each remaining weekday office—exact pericope
     or chapter overlap on the Second and First Lessons first, then book-level lesson matches,
     then appointed Psalm matches—and assigns them by Most-Restricted-Variable (MRV) ordering
     with a bounded DFS augmenting-path repair step, guaranteeing **zero repeated readings across
     all 730–732 offices of the year** under the American (1945), 1662, and 1871 lectionaries.
  Each office reading carries a pure liturgical `connection` line (for example, *For Christmas
  Day · Evening*, *For the Eve of Christmas*, *On the Second Lesson · Titus 3:4–8*, or *On Psalm
  45*) alongside `why: "gospel" | "ep" | "eve" | "lesson" | "psalm"`.
- **Tier 1 off-topic replacements and ~60%/40% tradition curation.** Replaced off-topic and
  seasonally mismatched readings from the original 212-reading set—including `newman-psalm-104`
  (a Michaelmas sermon on angels previously firing on Whitsunday EP), `andrewes-easter-4` (a
  Whitsunday sermon firing three weeks before Pentecost), `calvin-maundy-thursday` (commenting
  on Luke 23:34 from the Crucifixion rather than the Last Supper) and `newman-maundy-thursday`,
  `wesley-trinity` (*The New Birth*), `wesley-all-saints`, `luther-stephen`, `calvin-paul`, and
  `chrysostom-luke` (a Matthew homily filed for St. Luke). The expanded ~1,150-reading library
  keeps roughly 60% shared readings (`both`) and 40% tradition-specific readings split between
  **Traditional** and **Anglo-Catholic**, enforcing all existing invariants: every text from a
  public-domain edition or translation published on or before 1930, 400–1,300 words per reading,
  and zero writings of John Calvin in the Anglo-Catholic schedule or filtered Readings library.

`scripts/ingest-readings.py`, `scripts/readings/`, `src/data/readings-schedule.ts`,
`src/lib/office/blocks.ts`, `src/lib/office/readings.ts`, `src/lib/office/office-document.ts`,
`src/lib/office/office-1662.ts`, `src/components/office/OfficeBlocks.tsx`,
`src/components/office/OfficeReading.tsx`, `src/components/articles/ReadingsView.tsx`,
`src/components/settings/LessonSettings.tsx`, and `src/data/guide.ts`, pinned by
`readings.test.ts`, `office-document.test.ts`, `office-1662.test.ts`, and `guide.test.ts`.

### 29. The shorter office removed — *removed*

The shorter-office mode (`compactOffice` and `compactClose`, introduced earlier and redesigned
in item 25) has been removed. Both the 1928 American and 1662 Classic offices now always render
the full order of Morning and Evening Prayer.

- **What was removed.** Deleted `src/lib/office/compact-office.ts` (relocating `namesPhrase()`
  into `src/lib/office/after-collects.ts`), `compactOffice` and `compactClose` from `Settings`
  and `SPEC` (keeping `useOfficeStore` at `version: 4`, where `sanitizeSettings()` drops both
  unknown keys cleanly on rehydration for returning v1–v4 users without error), the four
  `compact*` ephemeral choices and unused `direction` block variant from `blocks.ts`, the four
  shorter-office constants (`PASS_TO_VERSICLES_RUBRIC`, `OMIT_LESSON_RUBRIC_EP`,
  `END_OFFICE_RUBRIC`, `REFLECTION`) from `src/data/liturgy.ts`, and the Settings UI control.
- **What remains in the full 1928 office.** The optional brief invitation before the Confession
  (`SHORT_EXHORTATION`, controlled by `extraPrayers` in 1928 mode) and all 11 canticles remain
  intact. Items 23, 25, and 27 retain their historical reasoning and cross-reference this
  removal.
- **Companion `macApp/` parity.** The external macOS companion app (referenced in items 23 and
  25) should mirror this removal by dropping `compactOffice`, `compactClose`, `OfficeParts`,
  and their `UserDefaults` keys, along with removing `PRAYER_CONGRESS` from 1662 US Civil
  Morning and Evening Prayer (item 27).

`src/data/liturgy.ts`, `src/lib/office/types.ts`, `src/lib/office/blocks.ts`,
`src/lib/office/settings.ts`, `src/lib/office/after-collects.ts`,
`src/lib/office/office-document.ts`, `src/lib/office/office-1662.ts`,
`src/components/office/OfficeBlocks.tsx`, and `src/data/guide.ts`, pinned by
`settings.test.ts`, `settings-store.test.ts`, `office-document.test.ts`, `office-1662.test.ts`,
`after-collects.test.ts`, and `guide.test.ts`.

### 30. Feast Eves in 1662 and 1928 — *fixed*

A full audit of Evening Prayer on Feast Eves across both the 1662 Sealed Book and the American
1928 Book of Common Prayer uncovered eight concrete defects and two rubrical questions, all now
resolved together.

- **All 24 kept Red-Letter Feasts take First Evensong in 1662; fasting Vigils remain the 16
  Table-of-Vigils feasts.** The 1662 rubric at the head of *The Collects, Epistles, and Gospels*
  orders *"that the Collect appointed for every Sunday, or for any Holy-day that hath a Vigil or
  Eve, shall be said at the Evening Service next before."* Following the classic liturgical
  reading of John Henry Blunt (*The Annotated Book of Common Prayer*), Vernon Staley (*The
  Liturgical Year*), Percy Dearmer (*The Parson’s Handbook*), *Directorium Anglicanum*, and the
  1879 Convocation of Canterbury (*Convocation Prayer Book*, 1880), the words *"Vigil or Eve"*
  distinguish a fasted **Vigil** (the sixteen feasts listed in *A Table of the Vigils, Fasts,
  and Days of Abstinence*) from an unfasted **Eve** or First Evensong (kept for every Red-Letter
  Feast, while fast days such as Ash Wednesday and Good Friday have neither). For December 31 in
  particular, St. Stephen’s 1662 rubric directs that the Christmas Collect *"shall be said
  continually unto New-year’s Eve"*, stopping the Christmas repeat before December 31 Evening
  Prayer so Circumcision Eve says `["circumcision"]` alone (unlike 1928, where Christmas Day
  repeats through the Octave, `["circumcision", "christmas"]`).
  - `eveOf(date, "1662")` now uses `isFeast(tomorrow)` just as 1928 does, enabling First
    Evensong Collects, Eve header subtitles, hymns, and Eve readings for all 24 kept 1662
    Red-Letter Feasts plus Sundays and Ascension Day (including the eight non-vigil fixed feasts:
    Circumcision, Epiphany, Conversion of St. Paul, St. Mark, SS. Philip and James, St. Barnabas,
    St. Michael and All Angels, and St. Luke), expanding 1662 Eve readings from 19 to **25** keys
    (all 26 Eve keys minus the Transfiguration, which remains a Black-Letter day in 1662).
  - Fasting Vigils (`isFast`) remain strictly the 16 feasts of the 1662 Table of Vigils, and
    `fixedVigils1662()` / `isVigil1662()` now skip any feast that yields in 1662 and never mark a
    Vigil fast inside Easter Week—fixing Easter Monday March 24, 2008 (before a yielded
    Annunciation on Easter Tuesday) and Saturday October 31, 2026 (before a yielded Sunday All
    Saints). When a kept Vigil feast falls on a Monday, the fast still shifts to Saturday while
    the Eve Collect remains on Sunday Evening Prayer (*"at the Evening Service next before"*).
- **Saturday Red-Letter Holy Day Evening Prayer and consecutive Christmas Octave feasts.** Under
  both the 1662 Sunday Eve rubric and standard Anglican concurrence (1879 Convocation, Blunt,
  Staley), when a non-Principal Red-Letter Holy Day falls on a Saturday before an ordinary Sunday
  (for example Saturday July 25, 2026, St. James before Trinity VIII), Evening Prayer keeps
  Second Evensong of the Feast (`eve: null`) and commemorates tomorrow’s Sunday Collect after the
  feast’s (`["james", "trinity-8"]`, inserted before any repeating seasonal collect)—while
  suppressing duplicate verbatim Christmas text on Saturday December 28 Holy Innocents
  (`["innocents", "christmas"]`). Consecutive equal-rank Christmas Octave feasts (December
  25→26→27→28) and Easter/Whitsun Monday→Tuesday continue to keep today’s Second Evensong,
  matching the American 1928 p. 90 permissive rubric (*"may"*), the 1945 Lectionary (which prints
  no Eve rows for St. Stephen, St. John, or Holy Innocents), and `readings.ts`.
- **1928 and 1662 Sunday and Eve collect fixes.** Fixed three collect bugs in `calendar.ts`:
  1. Eliminated duplicate `["christmas", "christmas"]` on Sunday Christmas Day and Christmas Eve
     (e.g. 2022, 2033) and `["epiphany", "epiphany"]` on Sunday Epiphany and Epiphany Eve (e.g.
     2030) in 1928.
  2. Eliminated duplicate verbatim Christmas Collect text (`christmas-1` appended after
     `christmas`) on Sunday December 31 Evening Prayer in 1928 (now `["circumcision",
     "christmas"]`, while 1662 keeps `["circumcision", "christmas-1"]` because 1662 has no
     Christmas repeat on Circumcision).
  3. Omitted the ordinary Sunday Collect after Principal Feast Epiphany (`dignity 6`, American
     1928 Tables of Precedence, p. li) on Sunday January 5 Evening Prayer, so both 1928 and 1662
     say `["epiphany"]` alone.
- **`prayerBook` alignment, movable Principal Feast Eve proper psalms, and `heading.eve`.**
  - `hymnFor()` (`src/data/hymnal.ts`) and `eveOffice()` (`src/lib/office/eves.ts`) now accept
    `prayerBook` and pass it to `eveOf(date, prayerBook)` (wired through `office-1662.ts`,
    `HymnalView.tsx`, and `lectionary.ts`), ensuring 1662 mode never sings Transfiguration or
    suppressed-feast Eve hymns and never overlays 1928-only Eve lessons when `propers: "1928"` is
    paired with `prayerBook: "1662"`.
  - Under `propers: "1928"` with default `psalter: "30day"` and `useProperPsalms: true`, the four
    movable Principal Feast Eves (Easter Even, Ascension Eve, Whitsun Eve, and Trinity Eve) now
    load their 1945 Table proper psalms (Ps. 27; Ps. 99; Pss. 46, 133; Pss. 111, 113) instead of
    falling back to the thirty-day psalter, correcting the earlier note in item 17.
  - `officeDocument().heading.eve` now falls back to `eveTitle(eveOf(date, settings.prayerBook),
    day)` at Evening Prayer, showing canonical Eve subtitles (such as *"Christmas Eve"*, *"Eve of
    the Circumcision"*, *"Epiphany Eve"*, *"Ascension Eve"*, *"Whitsun Eve"*, *"Trinity Eve"*,
    *"Eve of St. Michael and All Angels"*, and *"Eve of All Saints"*) in both 1662 and 1928,
    while remaining `null` on Easter Even (already titled *"Easter Even"*) and on plain Saturday
    eves of ordinary Sundays.

`src/lib/office/calendar.ts`, `src/lib/office/eves.ts`, `src/lib/office/lectionary.ts`,
`src/lib/office/office-document.ts`, `src/lib/office/office-1662.ts`, `src/data/hymnal.ts`, and
`src/components/hymnal/HymnalView.tsx`, pinned by `calendar.test.ts`, `eves.test.ts`,
`resolve-office.test.ts`, `office-document.test.ts`, `office-1662.test.ts`,
`proper-saint.test.ts`, `hymns.test.ts`, and `readings.test.ts`.

### 31. Liturgical colors for the 1928 and 1662 calendars — *fixed*

Neither the 1662 Sealed Book nor the American 1928 Book of Common Prayer prints a binding color
table, so liturgical colors in Anglican use rest on traditional Western and Anglican *ordo*
customs built around each book’s seasons, octaves, feasts, and fasts. Auditing
`LiturgicalDay["color"]` in `src/lib/office/calendar.ts` before exposing liturgical colors in
the kalendar date picker and office header uncovered eight concrete inaccuracies, all now fixed
for both **1928 American** and **1662 Classic** modes.

- **Defects fixed in `calendar.ts`.**
  1. **Advent III weekdays and December Ember Days:** previously colored `rose` across all seven
     days of Advent Week 3 (`n === 3`), painting every December Ember Day `rose`. Restricted to
     Gaudete Sunday alone (`isSunday && n === 3`).
  2. **Laetare Sunday (Lent IV):** previously `violet`, asymmetric with Gaudete Sunday. Now
     `rose` on Lent IV Sunday alone (`isSunday && n === 4`), with Monday–Saturday staying
     `violet`.
  3. **Epiphany Octave:** previously used `date < first` for both books, producing anywhere from
     one to seven white days depending on January 6’s weekday. In **1928** (which orders an
     explicit eight-day Epiphany Octave in the Propers), **January 6–13 inclusive** are now
     `white` (including the First Sunday after the Epiphany), turning `green` on January 14; in
     **1662** (which has no Epiphany Octave rubric), `white` continues until the First Sunday
     after the Epiphany (`date < first`), then turns `green`.
  4. **Monday–Saturday after Trinity Sunday:** previously painted `white` for the whole week of
     Trinity Sunday (`w === 0`). Neither Prayer Book appoints an Octave of Trinity, so only
     Trinity Sunday itself (`w === 0 && isSunday`) is `white`, and Monday–Saturday after Trinity
     are `green`.
  5. **Ember Days and Rogation Days:** previously ignored in color resolution, leaving September
     Ember Days `green` and Rogation Days `white`. Non-Whitsun Ember Days (Lent, September,
     December) and all three Rogation Days are now `violet` unless superseded by a kept
     Red-Letter Holy Day (such as St. Matthias, St. Matthew, St. Thomas, or SS. Philip and
     James, which remain `red`); **Whitsun Ember Days** remain `red` inside the Pentecost
     Octave.
  6. **All Saints’ Octave (November 2–8):** previously `green` in both books. In **1928** (which
     appoints an explicit eight-day Octave of All Saints), weekdays November 2–8 are now `white`,
     while a Sunday after Trinity falling within November 2–8 stays `green` because the Sunday
     Collect leads. In **1662** (no All Saints’ Octave), November 2–8 remain `green`, and All
     Saints’ Day itself yields to Trinity `green` when November 1 falls on a Sunday.
  7. **Independence Day (July 4) in 1928:** weekday July 4 previously kept Trinity `green` even
     though its own Collect leads; it is now `white` in 1928, while Sunday July 4 keeps Trinity
     `green` because the Sunday leads, and 1662 omits July 4 (`green`).
  8. **Maundy Thursday and 1662 Whitsun Eve:** Maundy Thursday is now `white` in both books
     (commemorating the Institution of the Eucharist), and Whitsun Eve is `violet` in **1662**
     (as a fasting Vigil in the 1662 Table of Vigils, unless superseded by St. Barnabas on June
     11) while staying Ascensiontide `white` in **1928**. An unreachable `sameDay(date,
     ascension)` branch inside the Sunday-after-Ascension block was also removed.

- **Color precedence and book comparison.** `liturgicalDay(input, prayerBook)` evaluates
  `LiturgicalDay["color"]` in strict precedence order:
  1. Thanksgiving Day (1928 only) → `white`
  2. Kept Red-Letter Holy Day (`observeHoly && holy`) → the feast’s own color (`white` for
     feasts of our Lord, the Blessed Virgin, St. John the Evangelist, Conversion of St. Paul,
     Nativity of St. John Baptist, St. Michael and All Angels, and All Saints; `red` for
     apostles, evangelists, and martyrs; transferred weekday in 1928; omitted Transfiguration
     and yielded feasts in 1662 fall through)
  3. Good Friday → `black`
  4. Maundy Thursday → `white`
  5. Weekday Independence Day (1928 only) → `white` (Sunday July 4 falls through to Trinity
     `green`)
  6. Non-Whitsun Ember Days and Rogation Days → `violet` (Whitsun Ember Days stay `red`)
  7. 1928 Octaves → Epiphany Octave (`Jan 6–13`) `white`; All Saints’ Octave weekdays
     (`Nov 2–8`, non-Sunday) `white`
  8. 1662 Whitsun Eve → `violet` (1928 stays Ascensiontide `white`)
  9. Seasonal base → Advent `violet` (Gaudete Sunday `rose`), Christmastide `white`, Epiphany
     (`date < first` `white`, else `green` in 1662; `green` from Jan 14 in 1928), Pre-Lent
     `violet`, Lent `violet` (Laetare Sunday `rose`), Holy Week Palm Sunday / Mon–Wed / Easter
     Even `violet`, Eastertide & Ascensiontide `white`, Whitsun Week `red`, Trinity Sunday
     `white`, and Mon–Sat after Trinity through the Sunday next before Advent `green`.

- **Judgments, said here so they can be overruled.**
  - *Western Anglican six-color sequence for both books.* Both 1928 and 1662 use the classic
    six-color Western Anglican sequence (`white`, `red`, `violet`, `green`, `rose`, `black`),
    rather than reconstructing a separate Old English / Sarum sequence for 1662.
  - *Holy Week.* Palm Sunday, Monday–Wednesday before Easter, and Easter Even keep classic
    pre-1955 Western `violet`; Maundy Thursday takes `white` (standard 1928 *Living Church
    Annual* / altar-guild custom rather than office-only `violet`); Good Friday takes `black`.
  - *Rose Sundays.* Both Gaudete (Advent III) and Laetare (Lent IV) Sundays keep `rose` on the
    Sunday alone.
  - *Monday–Saturday after Trinity Sunday and Holy Innocents.* Weekdays after Trinity Sunday
    take `green` (matching standard 1928 *ordo* tables rather than the minority custom of
    keeping `white` all week). The Holy Innocents (December 28) is `red` on both Sundays and
    weekdays (standard American 1928 and English usage rather than pre-1960 Roman weekday
    `violet`).
  - *1662 Vigils.* Whitsun Eve takes `violet` in 1662; other 1662 fasting Vigils falling in
    green seasons keep the seasonal color because the 1662 book appoints no proper Vigil
    service.
  - *Civil-day color and optional devotional kalendar.* Both the kalendar picker and
    `OfficeHeading.color` display the civil day’s Prayer Book color (`liturgicalDay(date,
    prayerBook).color`), without shifting to tomorrow’s Eve color on calendar cells or
    overriding Prayer Book seasonal colors for optional black-letter commemorations.

`src/lib/office/calendar.ts`, `src/lib/office/kalendar-grid.ts`, and
`src/lib/office/office-document.ts`, pinned by `calendar.test.ts`, `kalendar-grid.test.ts`,
`office-document.test.ts`, and `print-plan.test.ts`.

### 32. The Litany in printed booklets and on 1662 Ember Days — *added & fixed*

Adding a print-time option to include the Litany on Sundays, Wednesdays, and Fridays across
multi-day booklets exposed a 1662 Ember Day bug in the closing prayers and called for clear
book-specific scheduling rules for both **1928 American** and **1662 Classic** offices.

- **1662 Ember Week prayers on Litany mornings (bug fix).** `afterCollects1662()` previously
  emitted `EMBER_PRAYERS_1662` only inside `prayers1662()`, silently dropping both Ember Week
  prayers on eight of the twelve Ember Days each year (Ember Wednesdays and Fridays whenever
  the Litany was said at Morning Prayer). Following the 1662 Sealed Book heading over *Prayers
  and Thanksgivings upon several occasions* (*“To be used before the two final Prayers of the
  Litany, or of Morning and Evening Prayer”*), `emberPrayers1662()` now emits
  `RUBRICS_1662.emberWeeks` and both `EMBER_PRAYERS_1662` after the Litany and immediately
  before *A Prayer of St. Chrysostom* and *2 Cor. xiii.* on Ember Wednesdays and Fridays in
  both screen and print use (updating item 27).
- **Print-only Litany scheduling for Sundays, Wednesdays, and Fridays (1928 & 1662).** The
  Office print sheet now provides a print-job `includeLitany` toggle that places the Litany
  inline on each eligible Sunday, Wednesday, and Friday office without mutating saved
  `settings.afterCollects`:
  - **1662 Classic:** Strictly Morning Prayer on Sundays, Wednesdays, and Fridays (*“to be sung
    or said after Morning Prayer upon Sundays, Wednesdays, and Fridays”*, Sealed Book); never
    Evening Prayer (including Evening-only print ranges), with no Principal Feast exclusions,
    while respecting `statePrayers` (`us` or `royal`), Ember Week prayers on Ember Wednesdays
    and Fridays, and the Ash Wednesday Commination rubric.
  - **1928 American:** Morning Prayer on Sundays, Wednesdays, and Fridays when printing Both or
    Morning (avoiding twice-daily repetition), and permitted at Evening Prayer on Sundays,
    Wednesdays, and Fridays when printing Evening-only (per 1928 BCP p. 54, *“To be used after
    the Third Collect at Morning or Evening Prayer”*).
  - **Multi-day isolation vs. single-office fidelity:** Multi-day and Full-day booklets never
    leak a saved screen `litany`, `penitential`, or `both` setting onto non-Litany days or
    Evening Prayer—leaving the print toggle off always prints standard closing prayers across
    every office in a multi-office booklet. Single-office Current printing preserves on-screen
    choices (such as the Ash Wednesday Penitential Office or a manual weekday Litany), while
    turning the print toggle off on a Sunday, Wednesday, or Friday switches a saved `litany` or
    `both` back to standard closing prayers (keeping `penitential` intact).
- **Print typography and pagination.** The closing Litany rubrics (`LITANY_END_RUBRIC` and
  `LITANY_1662_END_RUBRIC`) now mark `closing: true` on the `rubric` block so `<Rubric>`
  attaches `print-keep-prev` rather than `print-keep-next`, preventing the closing line from
  stranding at the top of a page or column; `@media print` also tightens Litany petition
  spacing, indents responses, and scales headings cleanly in compact and two-column layouts.

- **Judgments, said here so they can be overruled.**
  - *Inline printing on each Litany day.* The Litany prints inline in each eligible office
    rather than once in a separate appendix, so every office in a printed booklet stands
    complete on the page.
  - *Morning Prayer for 1928 Both ranges.* Because the 1928 rubric allows the Litany *“at
    Morning or Evening Prayer”*, a multi-office booklet covering both offices prints it at
    Morning Prayer alone rather than repeating it twice in one day, while Evening-only ranges
    may include it at Evening Prayer on Sundays, Wednesdays, and Fridays.
  - *General Thanksgiving and prayer lists on Litany offices.* Both books continue to omit *A
    Prayer for all Conditions of Men* and *A General Thanksgiving* (and personal prayer lists)
    when the Litany is said, matching on-screen behavior.

`src/lib/office/after-collects.ts`, `src/lib/office/blocks.ts`, `src/lib/office/print-plan.ts`,
`src/components/office/OfficePrintSheet.tsx`, `src/components/office/OfficeBlocks.tsx`,
`src/components/office/Rubric.tsx`, `src/styles.css`, and `src/data/guide.ts`, pinned by
`after-collects.test.ts`, `office-1662.test.ts`, `print-plan.test.ts`, `guide.test.ts`, and
`scripts/print-smoke.mjs`.

### 33. Occasional Prayers and Thanksgivings in the 1928 and 1662 Daily Offices — *added*

Readers praying Morning or Evening Prayer in either the **1928 American** or **1662 Classic**
office can now select seasonal and occasional prayers and thanksgivings directly on the office
page, without adding any persistent option to Settings.

- **Primary sources and inventories.**
  - **1928 American (`OCCASIONAL_1928`, 46 entries):** Transcribed verbatim from the American
    1928 Book of Common Prayer *Prayers and Thanksgivings* (pp. 35–53, verified against the
    Updike 1930 Standard Book PDFs and `Prayers.htm` at `justus.anglican.org`, cross-checked
    with `episcopalnet.org/1928bcp/Prayers.html` — strictly not the English 1928 Proposed Book).
    Omits *A Bidding Prayer* (pp. 47–49, a preaching bidding ending in its own Lord’s Prayer)
    and *Family Prayer: Additional Prayers* (pp. 594–599), giving **33 prayer headings / 36
    individual prayer texts** and **10 thanksgivings** (46 entries total). Historic bracketed
    blanks, optional clauses, and rubrics (`[N.]`, `[especially those who are condemned to die]`,
    `(or of his way)`, and the congregation rubric after *Meetings of Convention*) are preserved
    verbatim.
  - **1662 Classic (`OCCASIONAL_1662_ROYAL` and `OCCASIONAL_1662_US`, 17 entries each):**
    Transcribed verbatim from the 1662 Sealed Book *Prayers and Thanksgivings, upon several
    occasions* (verified against `churchofengland.org` and `justus.anglican.org/resources/bcp/1662/`),
    excluding *A Collect or Prayer for all Conditions of men* and *A General Thanksgiving*
    because both already stand permanently in the closing prayers of Morning and Evening Prayer.
    That leaves **8 prayer headings / 10 prayer texts** and **6 thanksgiving headings / 7
    thanksgiving texts** (17 entries total).
- **1662 state-prayer alignment and Ember Week deduplication.**
  - Consistent with item 27, `occasionalCatalog("1662", statePrayers)` serves
    `OCCASIONAL_1662_ROYAL` when `statePrayers: "royal"` (offering *A Prayer for the High Court
    of Parliament*, rubric *“to be read during their Session.”*) and `OCCASIONAL_1662_US` when
    `statePrayers: "us"`, swapping *Parliament* in-place for the historic 1789/1928 *A Prayer for
    Congress* (rubric *“To be used during their Session.”*).
  - On 1662 Ember Days (`isEmberDay`, the Ember Wednesdays, Fridays, and Saturdays), both Ember
    Week prayers (`L1662.EMBER_PRAYERS_1662`) are already auto-emitted in the closing prayers
    (items 27 and 32). Their two catalog entries (`autoTag: "ember-1662"`) are marked
    `Included today` and disabled on those days so they cannot be doubled, while remaining
    manually selectable on the Sunday, Monday, Tuesday, and Thursday of Ember Weeks (per the 1662
    rubric *“In the Ember Weeks, to be said every day”*).
- **`Or this` alternatives and canonical Prayer Book order.** Every `Or this` alternative is
  exposed as its own checkable option (`(I)` / `(II)` with an opening-phrase hint — in 1928:
  *For Missions*, *For those who are to be admitted into Holy Orders*, and *For Fruitful
  Seasons*; in 1662: *In the time of Dearth and Famine*, *In the Ember Weeks*, and *For
  Deliverance from the Plague, or other common Sickness*) so a reader may choose one text without
  inserting both. Checked prayers and thanksgivings always render in **canonical Prayer Book
  order** regardless of click order, so in 1662 *A Prayer that may be said after any of the
  former* (*“O God, whose nature and property is ever to have mercy and to forgive...”*)
  naturally falls after Rain, Fair Weather, Dearth and Famine, War and Tumults, Plague, and Ember
  Weeks and before Parliament/Congress and *A Collect or Prayer for all Conditions of men*.
- **Rubrical placement and Litany / Penitential exclusion.**
  - In **Prayers** mode (1928 Morning and Evening Prayer with `afterCollects: "prayers"`, 1662
    Evening Prayer, and 1662 Morning Prayer with `afterCollects: "prayers"`), checked Prayers
    stand immediately after *A Prayer for the Clergy and People* (and after the automatic 1662
    Ember Week prayers on 1662 Ember Days) and before *A Prayer for all Conditions of Men* (*A
    Collect or Prayer for all Conditions of men* in 1662), matching 1928 p. 35 (*“To be used
    before the Prayer for all Conditions of Men...”*) and the 1662 section heading; checked
    Thanksgivings stand immediately after *A General Thanksgiving* and before *A Prayer of St.
    Chrysostom*, matching 1928 p. 50 (*“To be used after the General Thanksgiving...”*) and the
    1662 heading.
  - **Judgment, said here so it can be overruled.** Although the 1928 rubrics (pp. 35, 50, 59)
    and the 1662 heading permit occasional prayers to be appended after the Litany (and in 1928,
    before the final blessing of the Penitential Office), when **The Litany**, the 1928
    **Penitential Office**, or **Both** is active (`afterCollects !== "prayers"`), both
    occasional pickers and any checked occasional prayers or thanksgivings are omitted at the
    user’s request so the Litany or Penitential Office stands cleanly in place of the closing
    prayers. On 1662 Ember Wednesdays and Fridays with the Litany, the automatic Ember Week
    prayers restored in item 32 remain in place.
- **Ephemeral per-office state and printing.** Selections live solely in memory in
  `src/lib/ui-store.ts` (`occasionalBySlot`), keyed per Prayer Book, date, and office
  (`` `${prayerBook}:${dateIso}:${office}` `` via `occasionalSlotKey()`), adding zero Settings
  fields and zero `localStorage` keys: selections persist across tab switches for that office
  during a session, start fresh on other dates or offices, and clear on reload. Two quiet,
  collapsed-by-default collapsible boxes (**Additional Prayers** and **Additional Thanksgivings**, emitted via the
  26th `Block` variant `occasional-picker` in `blocks.ts`) sit directly above their inserted
  sections (`#occasional-prayers` and `#occasional-thanksgivings`) and are hidden in both native
  browser print (`print:hidden`) and custom `OfficePrintDocument` output (`printMode === true`).
  `buildPrintDocuments()` passes each slot’s own selections into `officeDocument()` so Current,
  Full-day, and Multi-day booklets include checked prayers only on the specific day and office
  where they were chosen (and omit them whenever a print-time Litany replaces Prayers), while
  `OfficePrintSheet` summarizes the active count via `countPrintOccasional()`.

`src/data/occasional-prayers.ts`, `src/lib/office/blocks.ts`, `src/lib/office/after-collects.ts`,
`src/lib/office/office-document.ts`, `src/lib/office/office-1662.ts`,
`src/lib/office/print-plan.ts`, `src/lib/ui-store.ts`,
`src/components/office/OccasionalPicker.tsx`, `src/components/office/OfficeBlocks.tsx`,
`src/components/office/OfficeView.tsx`, `src/components/office/OfficePrintSheet.tsx`, and
`src/data/guide.ts`, pinned by `occasional-prayers.test.ts`, `after-collects.test.ts`,
`office-document.test.ts`, `office-1662.test.ts`, `print-plan.test.ts`, `guide.test.ts`, and
`scripts/print-smoke.mjs`.

## Open

### A. Ember Days when the anchor date is itself a Wednesday

The rubric says the Wednesday, Friday and Saturday **after** September 14 and
December 13. When the 14th or the 13th is itself a Wednesday, the plain reading
pushes the set into the following week — which is what the code does, and what
`fasts.test.ts` pins for 2022 (September 14 is a Wednesday → Ember Days fall on
the 21st, 23rd and 24th) and 2023 (December 13 is a Wednesday → the 20th, 22nd
and 23rd).

Some traditions instead treat the anchor day as satisfying "after" and keep the
Ember Days in that same week. Nothing in the 1928 tables settles it. The older Western
reckoning agrees with the code: the Ember Wednesday is the Wednesday *after* Holy Cross
Day and after St. Lucy, so a 14th or 13th that is itself a Wednesday puts them a week on.

**What would settle it:** a printed 1928 BCP, an almanac, or an *ordo* for 2022
or 2023 showing the September or December Ember Days.
