# Modularity plan

How the code is divided, where it could be divided better, and the order in
which to do it. Each stage is ticked off here in the commit that lands it.

- [x] Stage 1: one way to load content
- [x] Stage 2: shared UI
- [x] Stage 3: settings declared once
- [x] Stage 4: the office as a document

## Where things stood

This was written at `1e77b94`, before any of the stages. The rules and the
routing were well divided. The views were not yet.

What is good, and stays as it is:

- Dependencies run one way: routes, then components, then `lib/office` and
  `data`. Nothing imports a route, and there are no import cycles.
- Routes are thin, and where you are in the app lives in the URL.
- The rules are small pure functions (`compact-office`, `eves`, `dated-rows`,
  `seasonal`, `hymns`, `scripture`, `rsvp`), commented with their rubrics and
  mostly tested.
- `officeParts()` is the pattern to follow: what the office says is decided in
  one tested place, and the view only draws it.

Where it is weak, most costly first:

1. **The order of service exists only as JSX.** `OfficeView.tsx` is 676 lines,
   and no test reads it. A misplaced collect breaks no test.
2. **Content loading is copied into every view.** There are nine hand-written
   load effects in five view files, with one `.catch` among them, over three
   near-identical fetch-and-cache modules.
3. **Shared UI is copied into each view.** The Settings panel is mounted four
   times and the RSVP reader five. The sticky header, the segmented control and
   the verse list are each written several times, and three hand-built dialogs
   behave differently.
4. **One setting is declared in up to five places.** A key left out of
   `SETTINGS_KEYS` compiles, and is silently never saved.
5. **`resolveOffice` and `hymnFor` have no direct tests**, because their modules
   use imports the test runner cannot resolve.
6. **`liturgicalDay` is one 355-line function.** It is well tested, so dividing
   it would only make it easier to read.

Faults that follow from the above, found by reading the code:

- A homily or confession that cannot be loaded, or whose id is unknown, says
  "Loading…" for ever. A catalogue that cannot be loaded says the same, or is
  empty.
- A lesson or psalm that cannot be loaded leaves a blank in the office, with no
  message. The Bible tab shows one for the same failure.
- A lesson of two books stayed on the page after the day changed, because its
  verses were keyed by chapter and verse alone. The 1662 evening lesson for
  30 April (2 and 3 John) did this. Found while taking the baseline.
- With Settings open over the Bible, the arrow keys still turn the chapter
  behind it.
- Settings is declared modal but does not keep the focus inside it. The Kalendar
  neither takes the focus nor gives it back.
- Settings keeps a reading speed between 100 and 500 words a minute; the reader
  allows 150 to 700. The controls offer only 200 to 500, so this does not show.
  It is noted here and not changed.

## The stages

Behaviour stays the same, except for the faults above. No wording of the
liturgical texts changes.

### Stage 1: one way to load content

- `src/lib/content.ts`: one fetch-and-remember function, used by `bible.ts`,
  `homilies.ts` and `confessions.ts` in place of their own caches. It tells
  "could not be loaded" apart from "not there".
- `src/lib/use-loaded.ts`: one hook, with the states loading, ready and failed,
  in place of the nine effects.
- Every view shows a message when its content cannot be loaded.

### Stage 2: shared UI

- `src/components/ui/`: a side sheet, a segmented control, a page header and a
  verse list.
- The side sheet is built on `@radix-ui/react-dialog`, which is already a
  dependency. Settings and the Kalendar both use it.
- Settings and the RSVP reader are each mounted once, at the root, and opened
  through a small store that is not saved. Both close on navigation.
- `SettingsPanel` is divided into sections.

### Stage 3: settings declared once

- One table in `settings.ts`, checked against the `Settings` type, gives the
  defaults, the saved keys and the sanitizer. A missing key then fails the
  typecheck.
- Saved preferences keep their name, version and meaning.

### Stage 4: the office as a document

- `lectionary.ts` and `data/hymnal.ts` become importable by the tests, and
  `resolveOffice` gets tests of its own.
- The rubrics and versicles written in the view move to `data/liturgy.ts`, word
  for word.
- `lib/office/office-document.ts`: a pure function from the date, the office and
  the settings to a list of blocks. The view draws the blocks.
- Tests read the outline of the office on about ten telling days.

### Not planned

- Dividing `liturgicalDay`. It may follow, guarded by its tests.
- Renaming or regrouping `lib/office` and `data`. Other tools read those paths,
  there are no cycles to break, and nothing would be safer for it.

## How it is checked

Every stage passes `typecheck`, `lint`, `test`, `build` and the offline smoke
test. For stage 4, the rendered text of both offices over a full year and a set
of settings is taken before and after, and must be identical. So must the output
of `liturgicalDay` and `resolveOffice` for 2000 to 2100.
