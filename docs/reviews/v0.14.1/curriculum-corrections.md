# v0.14.1 curriculum corrections (issue #14)

Fixes the nine groups found in the 0.14.0 curriculum audit ([issue #14, comment 7951426263](https://github.com/dthktttyfy-hub/Driving-study-guide/issues/14#issuecomment-7951426263)). It touches curriculum data, picture descriptions, one Story scene and tests. It adds no feature and changes no manual asset.

- **Base:** `main` at `8db154b` (0.14.0). **Candidate version:** 0.14.1 in `package.json` and `package-lock.json`. The curriculum data version in `content.json` stays at 8 (so backups still restore between 0.14.0 and 0.14.1).
- **Manual:** the pinned November 2024 edition, SHA-256 `bd7897cddb86a4956d579c1c3b38664437a8fe3c126815496eae4ab6abc440ea`. The DPS manuals page and testing page still offered this edition on 2026-12-22. All files under `public/manual/` are untouched, and `tests/manual-artwork.test.mjs` still pins their hashes.
- **Law:** read from `sdlegislature.gov` on 2026-12-22.
- **Tests added:** `tests/curriculum-corrections.test.mjs` (17 unit tests) and `tests/browser/curriculum-corrections.spec.ts` (5 browser tests on desktop and iPhone profiles). Every unit test except the p. 68 one fails on the 0.14.0 data.

## How to tell a manual quotation from a law update

The manual is quoted exactly and stays as printed. Where current law differs from the printed manual, the concept keeps the manual's quotation unchanged and adds one separate App explanation with the law's number, a `source` link and an `updated` date (2026-12-22). The answer screen shows it as "App explanation: …" and "Current source checked 2026-12-22: …", next to the quotation and never inside it. Two corrections are law updates: 4 and 5.

## Corrections

| # | Concept (page) | What changed | Source evidence | Test evidence |
|---|---|---|---|---|
| 1 | `occupant-motion` (26, 59) | Key changed from "Moving forward in the collision" to **Being thrown toward the side that was hit**. Wrong options "Staying in place against the seat back" and "Sliding down below the seat". Lesson, recall prompt, picture description and panel 26.1 rewritten. Pages "26,59". The p. 59 passage is cited. **Revision 1 to 2.** | The drawing on p. 26 shows a green car striking the side of a lime-green car, with the occupant and a gray outline moving toward the impact (orange arrows point toward it). p. 59: "If the vehicle is hit from the side, your body will be thrown towards the side that is hit." and "Front air bags will not help in this situation." | `curriculum-corrections.test.mjs` correction 1; `recall-grading.test.mjs` (the recall wording change moved this concept out of the "added in 0.9.0" list); browser: revised question reviewed and scored on its new revision |
| 2 | `steering` (29) | Prompt "Which grip does the manual recommend for ordinary steering control?"; lesson names the 3 and 9 o'clock positions; description and panel 29.1 "A steering wheel, dashboard and gear selector, with no driver." Key unchanged. | The p. 29 photo has no hands on it. The grip comes from the text of p. 29, which is already cited. | correction 2 and 3 test |
| 3 | `seat-position` (25) | Prompt "Which seating posture lets the driver use the pedals and keep good control?"; description and panel 25.1 "A seated, belted driver reaching down to the seat adjustment control." Key unchanged. | The p. 25 photo shows the seat adjuster, not a pedal. | correction 2 and 3 test |
| 4 | `minor-suspension-30-days` (13) | Lesson and all three questions now name the conviction types, covered permits, ages and periods in the statute instead of "a first" or "a second traffic violation". The duplicated felony and Class 1 sentence is gone, and the lesson says a few first violations are exempt. Keyed answers unchanged. **Law update** with source and date. **Revision 3 to 4.** | **SDCL 32-12-15**, for offenses committed before the 16th birthday on an instruction or restricted minor's permit, including the motorcycle permits: 30 days for a first Class 2 misdemeanor traffic conviction, comparable local moving violation, or conviction for violating the permit's conditions; 180 days or the 16th birthday, whichever is longer, for a second of the same kind or any felony or Class 1 misdemeanor traffic conviction. No suspension for a first violation of 32-14-9.1, 32-21-27, 32-25-5, 32-26-20 or 34A-7-7. The manual's p. 13 summary is less specific. | correction 4 test (required and forbidden wording in the lesson and all prompts; manual quotations stay as strings; the law is an `explanation` with source and date) |
| 5 | `sr22-penalty` (14) | Lesson: "up to 30 days in jail, a fine of up to $500, or both; the manual still prints $100". Key unchanged. **Law update** with source and date. | **SDCL 22-6-2**: "Class 2 misdemeanor: thirty days imprisonment in a county jail or five hundred dollars fine, or both." p. 14 prints a $100 fine. | correction 5 test (the $100 quotation is still present) |
| 6 | `crosswalk` (31, 37, 61) | Page label in `content.json` and `coverage.json`; quotations from pp. 31 and 37 added; `hazards.spec.ts` follows the new label and picture description. | p. 37 "You must yield to pedestrians entering or in a crosswalk. Not all crosswalks are marked." p. 31 lists pedestrians among those to yield to. | correction 6 test; `hazards.spec.ts` |
| 7 | `badlands-storm` (Story and Arcade) | Linked to `hydroplaning` instead of `rural-visibility`. Clue "Reduce speed at the first sign of rain. Slippery roads take longer to stop on (p. 50)." The p. 50 "Slippery roads" quotation was added to `hydroplaning`. | p. 50: "Reduce speed at the first sign of rain, snow, sleet, or ice." | correction 7 test; `story-chapter.test.mjs`; `story-collection.spec.ts` |
| 8 | `sight-distance` (51) | The option "The space the driver can see ahead" is replaced by "The space beside the car in the next lane" in the practice and recall questions. Key unchanged. **Revision 2 to 3.** | p. 51 teaches the four-second diagram as following distance. The old option could also be read from the printed label "4 second sight distance". | correction 8 test; browser: revised question no longer offers the old option |
| 9 | 13 picture descriptions (and panels) | See the next table. Panel text in `manual-placements.json` equals the description (it is documentation only and is not shown to learners). | Each picture was opened and read against its description. | correction 9 test: required and forbidden wording for all 14 figures, panel equals description, route order, `validate` (a description must not contain the right answer) |

### Picture descriptions (correction 9)

The 13 audit rows cover 14 figures because `crosswalk` and `stop-line` are two crops of the same p. 37 picture. Corrections 1 to 3 supply three of the rows.

| Figure | Was | Now |
|---|---|---|
| `crosswalk`, `stop-line` (37) | three marked crossings | the middle view is printed UNMARKED CROSSWALK |
| `school-crossing-sign` (33) | diamond | five-sided, fluorescent yellow-green |
| `passing-bicyclist` (61) | car approaching from the opposite direction | car behind the bicyclist, same direction |
| `marking-purpose` (36) | double yellow, dashed on your side, dashed for the other direction, one-way | double solid; solid and dashed with passing permitted when the dashed line is on your side; single dashed with passing permitted; one-way dashed white |
| `do-not-enter-sign` (35) | red square | red circle on a white square with a white bar |
| `route-markers` (36) | interstate, U.S., state, county | Interstate 90, U.S. 14, Hyde 45 County, state 34 (printed order) |
| `deer-scene` (50) | deer standing on the shoulder | deer leaping across the road ahead |
| `motorcycle-blindspot` (62) | two diagrams, one motorcycle | one diagram, a motorcycle in each blind spot |
| `flagger-paddles` (34) | beside an intersection | no intersection |
| `low-clearance-sign` (33) | 12 feet 6 inches above a downward arrow | arrow pointing up above and down below 12'-6" |
| `occupant-motion`, `steering`, `seat-position` | see corrections 1 to 3 | |

### Other fixes found while re-reading the pictures

- `one-way` panel 35.12 said the arrow points left. The picture and the figure description say right.
- `rest-area-sign` panel 36.7 described a symbol. The sign is text only: blue, "REST AREA 1 MILE".
- `flagger-paddles` panel 34.14 repeated the intersection wording and now equals the description.
- The `do-not-enter-sign` lesson no longer says "Stop and back out safely if you have entered by mistake". The manual does not print it.
- The `motorcycle-blindspot` prompt now asks about "the mirror diagram", since the picture is one diagram.
- Arcade: the school crossing sign is five-sided, so the sign-pool comment and `arcade.test.mjs` no longer call every warning sign a diamond.

### Page labels (smaller items)

| Concept | Label | Passage added |
|---|---|---|
| `deer` | 33,50 | p. 33, Warning Signs |
| `slow-triangle` | 36,65 | p. 36, Slow Moving Vehicle |
| `bicycle-gap` | 46,52,62 | p. 52, Space to the Side |
| `truck-blind` | 56,63 | p. 56, Stay out of blind spots |
| `roundabout-exit` | 39,40 | p. 39, Roundabouts |

## Saved progress

Attempts store the revision they were answered under, and every scoring path (readiness, review due, studied, resume, restore) counts only attempts whose revision matches the concept. Three concepts changed what they teach or offer, so only those three were revised.

| Concept | Revision | Effect on a learner's saved data |
|---|---|---|
| `occupant-motion` | 1 to 2 | An old answer is kept in history but is not counted, scheduled for review or graded against the new key. A paused lesson that holds it is replaced with the existing notice, and the learner starts it again. A completed exam keeps its score; its detail shows "This question has since been revised". |
| `sight-distance` | 2 to 3 | Same, because an option was replaced. |
| `minor-suspension-30-days` | 3 to 4 | Same, because the old prompts applied one period to every traffic violation. |
| `steering`, `seat-position`, `crosswalk`, `do-not-enter-sign`, `motorcycle-blindspot`, `sr22-penalty`, `snowplow`, page labels | unchanged | The key index and teaching meaning are unchanged, so by the rule in [curriculum.md](../../curriculum.md) saved answers, reviews and paused lessons stay valid. |

Progress on every other concept, completed sessions, exam scores and rewards are not touched; tests cover this for attempts, completed sessions and paused runs.

## Limits

- **Snowplow rule (200 feet, 35 mph, `snowplow`, p. 67) is the manual's statement, not a confirmed statute.** The manual says "the law requires" it. On 2026-12-22 no such following distance was found in the codified traffic chapters (32-14, 32-15, 32-17, 32-22 to 32-33) or the highway chapters 31-4, 31-5, 31-8, 31-28 and 31-32. The lesson and all three questions now say "the driver's manual", and a test holds that wording. The quotation stays as printed. The keyed answer and revision are unchanged.
- **p. 68 review pictures.** The pictures for `divided-highway-begins` and `sharp-curve-sign` stay linked by placements 68.1 and 68.2. They are not added to the concepts' page labels because the validator allows only printed pages 2 to 67 as labels.
- 16 concepts list a page with no quotation from it (`reaction-stop` p. 51 is the weakest). Not changed.
- State law was read where the manual could be out of date or unclear, not for every sentence.
- The owner waived the iPhone and playtest checks for this release. Hosted CI runs the iPhone 13 WebKit profile as usual.
- Picture renders for the new descriptions are not stored in the repository. To re-check one, render the printed page from the pinned PDF (`scripts/regenerate-manual-placements.py` documents the crop boxes) or open the file in `public/manual/`.

## Older review documents

These milestone reports record what was true at the time and are not rewritten. Where they disagree with this page, this page wins.

- `milestone-11/assessment-audit.md`, `placement-inventory.md` and `source-comparison.md`: the picture descriptions replaced in correction 9 (for example "three marked crossings" and the 26.1 drawing).
- `milestone-14/games-review.md`: the `badlands-storm` row (linked to `rural-visibility`, p. 67) and the crosswalk row.
- `milestone-14/page-by-page-coverage.md`: the `occupant-motion` and `sight-distance` option lists and the old page labels of the relabelled concepts.
- `milestone-10/recall-inventory.md`, `milestone-14/coverage-crosswalk.md`, `evidence-types.md`, `sign-decks.md` and `sign-renders.md` mention the same concepts or pictures. Check any wording there against this page before relying on it.
