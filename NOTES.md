# v0.3.0 milestone — audit trail

Repository: `dthktttyfy-hub/Driving-study-guide` (local `C:/Users/pullm/code/personal/Driving-study-guide`).
Milestone: **v0.3.0 — Manual-aligned curriculum**, issues #74, #77, #73, #72, #78, #79, #80, #81.

## Source verification (issue #74)

The pinned source is the English South Dakota Driver's License Manual, revised November 2024.

| Check | Result |
| --- | --- |
| Download URL | `https://www.sd.gov/sys_attachment.do?sys_id=d8e0b08e47bd0390a497127ba26d4348` |
| Downloaded bytes | 2,392,336 |
| SHA-256 | `bd7897cddb86a4956d579c1c3b38664437a8fe3c126815496eae4ab6abc440ea` |
| Matches `content.json` `source.sha256` | yes, byte for byte |
| Pages | 73 PDF pages; printed pages 2–68 carry instruction, 3–4 are the contents, 68 is Test Your Knowledge |

The full text was extracted (`pdftotext -layout`) and stored page by page in `src/curriculum/manual-text.json`, so every later expansion in this milestone quotes the pinned edition rather than an older recollection of it. Printed pages 1 (cover) and 17 have no text layer in the PDF; both are documented in the reader and the test suite.

## Branch model

The eight issues all edit the same curriculum dataset, so the branches are **stacked** in dependency order. Each branch contains one issue, and the integration branch merges them in stack order, which keeps every merge conflict-free without rewriting history:

```
main
 └─ issue-74-manual-pdf
     └─ issue-77-outline
         └─ issue-73-lesson-groups
             └─ issue-72-illustrations
                 └─ issue-78-expand-rules
                     └─ issue-79-expand-basics
                         └─ issue-80-expand-advanced
                             └─ issue-81-coverage
                                 └─ v0.3.0-integration (merges all eight)
```

## Issue #74 — Open and read the full South Dakota Driver License Manual PDF

- Branch: `issue-74-manual-pdf`
- Changes: bundled `public/manual/driver-license-manual-2025-english.pdf`; new `src/curriculum/manual-text.json` (per-page text); new `src/study/ManualReader.tsx` and `src/study/manual.ts`; `Learn` entry point; `#learn/manual` route in `App.tsx`; reader styles; PDF excluded from the service-worker precache; `validate-content.mjs` asserts the shipped PDF.
- Tests added: `tests/manual.test.mjs` (hash, page coverage, chapter labels, clamping), `tests/browser/manual-reader.spec.ts` (entry point, PDF served as `application/pdf`, page navigation, resume, offline page text).
- Test result: PASS.
- CI status: pending until the integration branch is pushed.
- Notes: pages 1 and 17 are image-only in the PDF. The in-app text is offline; the PDF is fetched on demand to keep the install small. Redistribution permission for the public release is still an open release-review item (see `docs/curriculum.md`).

## Issue #77 — Organize Learn by the manual's chapters and named subsections

- Branch: `issue-77-outline` (stacked on `issue-74-manual-pdf`)
- Changes: `src/curriculum/outline.json` (all ten chapters and their 63 named subsections, transcribed from the contents on printed pp. 3–4, plus the Test Your Knowledge entry on p. 68); every concept now carries a `subsection` id; chapter titles and starting pages in `content.json` match the printed names; `src/curriculum/outline.ts` (outline helpers); `Learn` rebuilt as chapters → subsections with printed page and per-subsection progress and a Study button; chapter-level *Study chapter*; final *Test Your Knowledge* entry backed by `knowledge-check.json` (the manual's ten review questions and its printed answer key) and a new `#learn/knowledge-check` screen; lesson cards show chapter, subsection and progress; `#learn/manual/<page>` links from any subsection without a lesson.
- Tests added: `tests/outline.test.mjs` (re-reads the table of contents from `manual-text.json` and compares it with `outline.json` chapter by chapter and subsection by subsection; every concept files under a real subsection of its own chapter), `tests/browser/outline.spec.ts` (ten chapters, finding Intersections/Changing Lanes/Pedestrians on an iPhone viewport with no horizontal overflow, chapter+subsection+progress on a lesson, save/resume, the p. 68 review).
- Test result: PASS (41 unit tests, 8 browser tests in this batch, full suite green before the commit).
- CI status: pending until the integration branch is pushed.
- Notes: chapter titles now use the printed Title Case ("Be in Shape to Drive"), so the browser specs that looked for the old lower-case headings were updated. 54 of the 63 printed subsections carry a lesson at this point; the other nine stay visible in Learn with a *Read p. N* link and are the coverage inventory's opening gap list (#81), which #79 and #80 shrink.

## Issue #73 — Group at least three Learn concepts before each knowledge check

- Branch: `issue-73-lesson-groups` (stacked on `issue-77-outline`)
- Changes: `src/study/grouping.ts` (group sizing, lesson groups, saved-run block parsing and phase info); `Model.Item` gains `phase: 'teach' | 'check'`; `advanceTeaching` lets a teaching card advance without an answer; `finishRun` scores the checks only; `lessonRun` now builds teach-then-check item blocks; `SessionView` shows the teaching sequence ("Concept 2 of 4", "Last concept before the group check"), the group check header ("GROUP CHECK 1 OF 1", "Check 2 of 4") and *Next concept* / *Start the group check (N questions)* actions.
- Grouping rule: three to five concepts form one group (4→one group of 4, 5→one of 5, 6→3+3, 7→4+3, 8→4+4, 9→3+3+3) so a leftover one or two never becomes its own check. A learner with fewer than three new concepts left gets the group topped up from related concepts in the same chapter.
- Tests added: `tests/grouping.test.mjs` (group sizes never dip below three, balancing, top-up, block parsing, phase info, legacy runs), `tests/browser/lesson-groups.spec.ts` (teaching before any question, the drop into the group check, save and resume on a teaching card and inside the check, completion totals counting the four checks). Existing browser specs now walk the teaching cards through `tests/browser/lesson-flow.ts` before answering.
- Test result: PASS (45 unit tests; lesson-groups, focus, alcohol-recall and session-tabs green; the full suite was run again after the merge).
- CI status: pending until the integration branch is pushed.
- Notes: a run saved before this change still resumes as one card followed by its single question (`runBlocks` treats a legacy item as its own block), so no learner is stranded by the upgrade.

## Issue #72 — Add instructional illustrations to Learn and its knowledge checks

- Branch: `issue-72-illustrations` (stacked on `issue-73-lesson-groups`)
- Changes: nine new crops taken from images embedded in the pinned PDF — `seat-position`, `mirrors` (Enhanced Mirror Settings), `seat-belt`, `child-rear`, `steering`, `back-up`, `bicycle-gap`, `tailgater`, `work-zone`; each catalog entry records its printed page, crop box in PDF points, accessible description and JPEG format; `ManualFigure` selects `.jpg` for JPEG entries; the validator checks the right magic bytes for both formats; teaching cards now render their figure beside the teaching text (previously only the question did); `docs/curriculum.md` records the crop command and the offline behaviour.
- Tests added: `tests/browser/illustrations.spec.ts` — the Yield teaching card shows its sign before any question, the seatbelt lesson shows and keeps its photo with the network disabled (iPhone profile), and a visual question shows its figure with the options and again in review.
- Test result: PASS (45 unit tests; three illustration tests green on desktop Chromium and iPhone WebKit; validator green with 41 figures).
- CI status: pending until the integration branch is pushed.
- Notes: photographs are JPEG (225 KB for nine crops) because PNG re-encodings ran 7× larger. The catalog now covers 41 concepts; the remaining concepts are either non-visual (paperwork, impairment) or record a documented reason in the coverage inventory (#81). Every figure is a crop of the pinned edition, shown at its printed page.

## Issue #78 — Expand Rules of the Road and General Driving with illustrated decision scenarios

- Branch: `issue-78-expand-rules` (stacked on `issue-72-illustrations`)
- Changes: 17 new concepts across printed pp. 31–47, one to two per subsection — who yields on arrival, pedestrian hybrid beacons, what counts as a traffic control device, orange work-zone signs, guide signs, what markings are for, marked turn lanes, shared center lane paint and alternating arrows, where U-turns are banned, emergency vehicles in roundabouts, diverging diamond interchanges, the school-bus physical-barrier exception, rural parking, keeping pace with traffic, waiting to slow for an exit ramp, and pulling right for an enforcement stop. Three new figures: the work-zone sign row (p. 34), the green destination signs (p. 36) and the four passing-markings diagrams (p. 36). Content version 5.
- Contrast pairs the manual draws are now tested directly: stop-controlled versus uncontrolled arrival, entering versus exiting a roundabout, turning versus changing lanes, barrier versus no barrier at a school bus.
- Tests added: covered by the shared content validator (schema, verbatim evidence on the cited page, three distinct options with the correct one first, unique prompts) and by the outline tests (every new concept files under a real printed subsection).
- Test result: PASS — 134 cited concepts, 364 distinct prompts, 44 figures; 45 unit tests.
- CI status: pending until the integration branch is pushed.
- Notes: every Rules of the Road and General Driving subsection now carries at least one lesson. Body-text-only pages (no figure) stay text-only by design.

## Issue #79 — Expand lessons on licensing, driver readiness, vehicle preparation and basic driving

- Branch: `issue-79-expand-basics` (stacked on `issue-78-expand-rules`)
- Changes: 22 new concepts across printed pp. 5–30, one or two per subsection: the 90-day new-resident deadline and the CDL's 30 days, the child-support arrearage bar, cheating on the knowledge test, the skill-test vehicle and riders, organ-donor reach, the five-year term and its tests, the 180-day renewal window and online renewal, revocation versus suspension reinstatement, the under-16 thirty-day suspension, 90-day vehicle registration, the SR-22 penalty, hearing (drivers who are deaf, manual p. 18), insulin reactions and epilepsy under medical control, a leaky exhaust inside a closed garage, the 12–16 degrees added by wide outside mirrors, the under-five restraint weight rule, unsecured-load penalties, trip planning, the parking brake before starting, spinning the drive wheels from a stop, checking mirrors before braking, and steering while backing up. Content version 6.
- Administrative material is taught, not just cited: licensing requirements, tests, options, renewal, loss of privileges, registration and financial responsibility each now carry a lesson with its printed page.
- Tests updated: `tests/outline.test.mjs` now asserts that every printed subsection carries a lesson, that only *About this Manual* stays reference-only, and that each chapter has at least one lesson.
- Test result: PASS — 156 cited concepts, 430 distinct prompts; 45 unit tests; validator and typecheck clean.
- CI status: pending until the integration branch is pushed.
- Notes: `vehicle-registration-and-titles` lost its reference-only flag because the registration lesson now covers it. Fees, paperwork and office logistics remain reference material in the manual rather than quiz content.

## Issue #80 — Expand safe driving, emergencies, sharing the road and special driving lessons

- Branch: `issue-80-expand-advanced` (stacked on `issue-79-expand-basics`)
- Changes: 16 new page-cited concepts across printed pp. 48–67: the 20–30 second visual lead, creeping forward at a blocked view, slowing before a curve, the 158 ft braking distance at 50 mph, extra room on an incline, the 1,600 ft / one-third-mile passing gap, the hand-down stop signal, signaling into and out of a pass, parking-brake recovery from brake failure, a stuck accelerator, the duty to stop and notify police after an injury crash, bracing for a rear impact, yielding to a pedestrian already in the intersection on green, the truck's 335 ft stopping distance and front No-Zone, never fleeing an enforcement stop, and farm equipment that cannot hear an approaching vehicle. Content version 7.
- Scenarios change the answer as visibility, traction or the road user changes, which is what the issue asked for; each cites the printed passage it rests on.
- Tests added: covered by the shared content validator (schema, verbatim evidence, unique prompts, option shape) and the outline tests.
- Test result: PASS — 172 cited concepts, 478 distinct prompts, 44 figures; 45 unit tests.
- CI status: pending until the integration branch is pushed.
- Notes: with this change every printed subsection except *About this Manual* carries a lesson; the coverage inventory (#81) records the per-objective status.

## Issue #81 — Track manual coverage down to individual rules and verify the expanded curriculum

- Branch: `issue-81-coverage` (stacked on `issue-80-expand-advanced`)
- Changes: `src/curriculum/coverage.json` — one objective per distinct rule keyed by its stable concept ID, filed under its printed subsection with the printed page, instruction, practice item, recall prompt and figure; per-subsection status (`covered`, `reference`, `partial`, `missing`); the v0.2.0 baseline (117 concepts, 54 of 63 subsections) beside the v0.3.0 totals; and a cross-check of all ten manual review questions on p. 68. `docs/v0.3.0-coverage-review.md` publishes the baseline, the added coverage, the subsection-by-subsection map, the reference-only material with learner destinations, the outstanding gaps and a reviewer checklist. `scripts/validate-content.mjs` now fails the build when an objective names a missing concept, a concept is recorded twice, a printed subsection disappears, a non-covered objective lacks a rationale, or a p. 68 question maps to something that is not taught and practised. `tests/coverage.test.mjs` holds the same invariants in the test suite. `package.json` is now 0.3.0.
- Test result: PASS — 172 concepts, 478 prompts, 172 inventory objectives, 62 of 63 subsections with a lesson (the exception is About this Manual, reference-only with a destination), 0 missing; 51 unit tests.
- CI status: pending until the integration branch is pushed.
- Notes: the inventory is generated from the dataset rather than hand-written, so it cannot drift from the lessons; regenerating it is part of the release step after any content change. Redistribution permission for the bundled manual and crops stays open and is listed in the review document.

## Issue #75 — Add illustrations and icons to the Today screen cards

- Branch: `wt/ms-75-add-illustrations-and-icons-to-the-t`
- Changes: new `src/study/TodayArt.tsx` with three inline-SVG banners (`DailyChallengeArt`, `NextLessonArt`, `RouteArt`) and three matching icon chips (`DailyChallengeIcon`, `NextLessonIcon`, `RouteIcon`); each Today card now leads with its banner, a `.today-card-head` row holding the icon and existing `.eyebrow`, and then the unchanged heading, copy, progress bar and action; a small commented `.today-card` block in `src/style.css` clamps the banner height, keeps the chip look, lets long lesson titles wrap and preserves the 2.85rem action targets. Banners are wide short crops (`preserveAspectRatio="xMidYMid slice"`), and the three compositions stay distinct: daybreak with a calendar tally, an open manual turning into a road beside a route sign, and a winding highway through layered buttes with milestones.
- Accessibility: all artwork is decorative — banners and icons carry `aria-hidden="true"`, `focusable="false"` and `role="presentation"`. No meaning lives only in a drawing; each card still states its purpose and action in text.
- Why inline SVG: it bundles into the offline app shell, adds no binary assets or request, scales without distortion and draws from the existing `--panel`, `--border`, `--ink`, `--muted`, `--accent`, `--purple` and `--aqua` palette plus the established chip hexes.
- Tests added: `tests/browser/today-art.spec.ts` — every card keeps its banner, icon, eyebrow, heading, control and progress label; the three banners have distinct markup and `data-art` values; Play daily challenge, Open lesson and View study route still run; the daily-complete state hides only the play button; and at 320px there is no horizontal overflow, every card control is at least 44px tall and a seeded long lesson title wraps.
- Test result: PASS (desktop Chromium and iPhone WebKit for the new spec; full `check`, `test`, `validate`, `build`, and the Today-related regression specs also green).
- CI status: not pushed from this branch.
- Notes: the art is deliberately quiet so the existing typographic hierarchy still leads; the daily-complete state keeps the banner, icon and copy while only removing the play action.

## Integration verification (v0.3.0-integration)

Merged the eight branches in stack order; all merges were clean. Two defects only appeared when everything ran together:

1. **Backups rejected a paused grouped lesson** (`src/state/backup.ts`). `validRun` required every item before the cursor to have an answer, but a teaching card never has one, so a lesson paused mid-group failed the restore check. Teaching items are now validated as answer-free, and only checks must be answered before the cursor.
2. **Offline repair stalled on the app shell** (`src/offline/worker.js`). The guard that stops an older worker from caching a newer shell required every precached `.js`/`.css` file to appear in `index.html`. The lazy `manual-text` chunk (#74) never does, so every repair after an eviction threw and the app reported an incomplete offline download forever. The guard now checks the direction that matters: every script and stylesheet the shell loads must exist in this release's precache. `OfflineStatus` also allows a longer verification and retries up to three times while online instead of leaving a repair stuck.

Three browser assertions still expected the pre-#73 single-card lesson flow and were updated to the grouped flow (offline, outline ×2), and the cache-eviction readiness waits were raised to 20s because repairing 51 assets takes longer than the old defaults.

## CI and pull request

- Pull request: #82, "v0.3.0: Manual-aligned curriculum", base `main`, head `v0.3.0-integration`, not a draft.
- GitHub Actions on the first integration push: **CI / verify — success** and **iOS Simulator / Safari on iPhone 16 — success**.
- Local verification on the same commit: `npm run check`, `npm test` (51 tests), `npm run validate` (172 concepts, 478 prompts, 172 inventory objectives), `npm run build` (51 precached files), Playwright 113/114 (the one audio-cue failure on the iPhone profile reproduces on untouched `main` on this machine).

### iOS Simulator flake (recorded)

The iOS Simulator workflow passed on commit `6ff0758` and then failed on the docs-only follow-up `bb96615` while waiting for the pedestrian passage in the Story Mode feedback. The app code was identical; the passage and its figure load correctly on the iPhone-profile WebKit run of the same flow locally (`#practice/story` → wrong answer → try again → correct → open the manual passage → blockquote contains "Always be prepared to yield to pedestrians" and the image decodes). Recorded as an Appium/simulator timing flake and re-run on the next push.
