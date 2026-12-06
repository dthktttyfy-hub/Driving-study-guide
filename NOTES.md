# Manual accuracy and exam preparation milestone — audit trail

Repository: `dthktttyfy-hub/Driving-study-guide`. Milestone: **Manual accuracy and exam preparation**, issues #100, #101, #102, #103, #104, #105, #106.

Branch `milestone/manual-accuracy-exam-prep` from `origin/main` (`368a78b`), one commit per issue, an independent checkout from the concurrent PR #99 worktree.

## Issue #100 — Fix due-review questions that graded answers to a different question

- Changes: `src/curriculum/recall.json` now supports explicit recall choices (a prompt and its own options) beside the existing shared-practice option form; `src/curriculum/resolve.ts` holds the resolver and shuffle conventions so unit tests can exercise them without JSON imports, and `src/curriculum/index.ts` delegates to it. The full 187-item audit gave explicit choices to 23 recalls (three named in the issue plus brake-feet, combine-trips, enforcement-pull-off, ahead-window, curve-entry, pass-gap, stop-hand-signal, pass-signal, brake-failure, stuck-accelerator, rear-impact and the multipart pairs) and reworded 13 stems to test precisely what their options state. Child-support, insulin, exhaust, load-secure, pre-entry-back and parking-brake-start now present both parts of their multipart rule; every multipart disposition is recorded in `docs/reviews/milestone-10/recall-inventory.md`. 21 concepts changed a keyed fact and carry revision 2 so a learner relearns an incorrectly credited rule.
- Tests added/updated: `tests/recall-grading.test.mjs` (page 5/31/43/50 fixtures resolved through the real resolver and 24 shuffle seeds, the remaining audited keys, revision policy, all-187 shape) and `tests/browser/recall-grading.spec.ts` (a seeded due item answers, reloads and keeps credit; the 15-foot road width cannot be answered as visibility; a paused run at the old revision is replaced with the revised curriculum).
- Test result: PASS — 8 unit tests, 6 browser tests on desktop Chromium and iPhone WebKit; validator and typecheck clean.

## Issue #101 — Teach the full response after damaging an unattended vehicle

- Changes: the `parked-crash` lesson now teaches the whole p. 60 sequence under the manual's own heading (try the owner, contact the nearest law enforcement agency, leave a note with name, address, phone, driver licence number, plate number, date, time and damage, then wait for law enforcement) and keeps the manual's must/should distinction. Practice keys reporting plus the note while a note-only answer is a distractor; a new variant keys the wait step; the recall checks the required note contents. `manual-evidence.json` cites both p. 60 passages; the coverage objective records two passages; the concept revision is 2.
- Tests added: `tests/parked-crash.test.mjs` (note-only never scores, every note detail, wait instruction, both passages) and `tests/browser/parked-crash.spec.ts` (due review correct and note-only paths, feedback cites p. 60).
- Test result: PASS — 4 unit tests, 4 browser tests.

## Issue #102 — Use the manual's figures throughout intersection, bus and hazard practice

- Changes: the four-way stop, roundabout entry, crosswalk and school-bus scenes now present the manual's own crop on first presentation and in review. A new unlabeled `roundabout-entry.jpg` crop (p. 39) excludes the printed rule boxes; the annotated figures carry a `question` flag so they show beside their application question. The app-drawn animated junction and hazard scenes were retired with `src/study/RoadScene.tsx`, `road-scene.ts` and their tests. The turn-left and hydroplaning scenes stay app-drawn because pp. 32/38 and 50/51 carry no depiction of those maneuvers; `docs/reviews/milestone-10/scene-inventory.md` records every scene, the pages checked and the remaining documented absences, and `figure-comparison.png` puts each printed crop beside its bundled asset.
- Tests updated: `tests/browser/intersections.spec.ts`, `hazards.spec.ts` and `road-scenes.spec.ts` now assert the figure asset before answering, offline availability at phone width, keyboard and touch decisions, reduced motion and post-review citations; SVG-path tests were replaced with decision tests. `activity-resume`, `focus` and `practice-variation` follow the new choice text.
- Test result: PASS — 22 browser tests on both projects; validator and typecheck clean.

## Issue #103 — Correct the in-app manual page count and restore missing visual context

- Changes: `manual-text.json` no longer carries the spurious empty 73rd page; `manualWindow.pageCount` is 72 and the reader derives its pager from the inventory. Out-of-range links (`#learn/manual/73`, `999`) canonicalize to the last real page in the address bar; Open the PDF now carries the current page destination. Pages 1, 17, 33 and 68 embed the original printed page above the selectable text because the first two have no text layer and the last two depend on printed figures; each has descriptive alt text naming the three question-4 sign choices and the question-5 chevron in printed order.
- Tests updated/added: `tests/manual.test.mjs` counts the PDF's `/Type /Page` objects independently and checks the four page crops; `tests/browser/manual-reader.spec.ts` covers 1–72, the canonicalization, and offline phone-width p. 33/68.
- Test result: PASS — 6 unit tests, 10 browser tests.

## Issue #104 — Explain the printed review answers and practice the signs it tests

- Changes: every question in `knowledge-check.json` gained a short explanation grounded in its teaching passage (question 4 contrasts where the divider begins and ends and distinguishes the lane-ends sign; question 5 explains the chevron; question 10 combines the printed answer with following and poor-visibility conditions). The explanation renders after a response and never before. The sign arcade now includes the divided-highway-begins and sharp-curve signs with their same-category distractors, using the manual's own crops, and its matching board drills the same pairs.
- Tests added: `tests/knowledge-check.test.mjs` (all ten answers against the printed key, explanations, visual crops in order) and `tests/browser/knowledge-check.spec.ts` (disclosure timing, correct/incorrect paths, high-beam rule, sign recognition and matching with keyboard, touch and phone width).
- Test result: PASS — 4 unit tests, 10 browser tests.

## Issue #105 — Fill restricted-permit and school-bus gaps with paired driving scenarios

- Changes: two new concepts, `restricted-hours` (6 a.m.–10 p.m. permission; parent or legal guardian beside the driver overnight) and `restricted-direct-route` (the most-direct-route school, church, work and farm exceptions), with practice, variant, recall, p. 8 evidence and coverage objectives. `permit-wait` now explains the 80% requirement on both driver-education portions. `school-bus` teaches both stop triggers and the proceed condition, with practice keying the red-light-only trigger and a variant keying the painted-centerline case; `school-bus-barrier` keeps the physical-barrier exception and the same-direction stop, and both lessons cross-reference each other. Revisions bumped to 2 for `permit-wait`, `school-bus` and `school-bus-barrier`; `docs/reviews/milestone-10/permit-bus-comparison.md` compares pp. 8 and 43 with the lesson text.
- Tests added: `tests/restricted-permit.test.mjs` (four permit scenarios, both bus stop triggers, same-direction/barrier/painted-line cases, revisions, pages) and `tests/browser/restricted-permit.spec.ts` (due review and a stale paused run).
- Test result: PASS — 9 unit tests, 4 browser tests.

## Issue #106 — Exercise the manual's final-review objectives across practice exam forms

- Changes: the five p. 68 objectives that no form assessed (center-lines, divided-highway-begins, sharp-curve-sign, regulatory-signs, midblock-pedestrian) now have scenario variants and form places; the five concepts they replaced remain taught and practised. All ten printed-review objectives map to exam items across forms A–C, recorded in `docs/reviews/milestone-10/exam-coverag

- Tests added: `tests/exam-coverage.test.mjs` (mapping, independent keys and pages, 25-item disjoint forms, chapter balance, no answer-revealing prompt or label) and `tests/browser/exam-coverage.spec.ts` (a visual item through shuffle, pause/resume and the post-submit review; a form-B visual item; a paused pre-rebalance exam resume).
- Test result: PASS — 4 unit tests, 6 browser tests.

## Local verification

| Command | Result |
| --- | --- |
| `npm audit --omit=dev --audit-level=high` | PASS — no production advisories |
| `npm run check` | PASS |
| `npm test` | PASS — 136 unit tests |
| `npm run validate` | PASS — 189 cited concepts, 519 distinct prompts, 3 disjoint 25-item forms, 189 inventory objectives |
| `npm run build` | PASS — offline release, 68 precached files |
| `PLAYWRIGHT_PREBUILT=1 npx playwright test` | 221 passed; the one iPhone-profile audio cue failure comes from this Windows WebKit build having no Web Audio API, and the CI run exercises the audio suite on Linux WebKit |

## CI and pull request

- Pull request: #107, "Manual accuracy and exam preparation (#100-#106)", base `main`, head `milestone/manual-accuracy-exam-prep`.
- PR #99 merged while this milestone was in progress; the branch merged `main` (`0c3675c`) to stay mergeable, resolving the manual-reader page-link logic and updating the merged page-count tests to the 72-page PDF.
- GitHub Actions on head `0c3675c`: **CI / verify — success** (47612269862) and **iOS Simulator / Safari on iPhone 16 — success** (47612269935).
- Version 0.7.0 (from the merged main) is unchanged in this handoff; merge and release remain with the reviewer.

# Study navigation and continuity milestone — audit trail

Repository: `dthktttyfy-hub/Driving-study-guide` (local `C:/Users/pullm/code/personal/Driving-study-guide`).
Milestone: **Study navigation and continuity** (GitHub milestone 9), issues #93–#98, all reviewed against `main` at `368a78b`. Work branch: `milestone/study-navigation-continuity`, from `origin/main`.

## Issue #93 — Make Learn a browsable chapter outline on phones

- Changes: `src/study/Screens.tsx` renders the ten printed chapters as native `<details>` disclosures in printed order. The closed `<summary>` carries the chapter number, title, printed page range and `progress / total answered correctly`; opening it reveals `Study chapter` and the subsection rows with their Study and reference-page actions. `#learn/chapter/<section id>` is the stable direct link: opening a chapter pushes it, a direct link expands and focuses the chapter heading, and returning from a subsection reopens the chapter from the URL. The manual and the manual’s review links moved into the outline header; the old manual/review panels were removed.
- Tests: `tests/browser/outline.spec.ts` rewritten (ten summaries in printed order, closed by default, touch and keyboard opening, focus, direct link, reference row plus Back, return from a subsection, partially studied counts, review from the header). `alcohol-recall.spec.ts`, `illustrations.spec.ts` and `story-map.spec.ts` open chapters through the new outline.
- Result: PASS in Chromium and iPhone-profile WebKit.

## Issue #94 — Show which activity Today will start or resume

- Changes: the Today hero in `src/study/Screens.tsx` shows a small eyebrow (`PAUSED ACTIVITY`, `REVIEW DUE` or `NEXT LESSON`), the selected activity title and the existing action button together, using the existing resume → due review → next lesson order and the existing labels (`Resume activity`, `Review due`, `Start studying`).
- Tests: `tests/browser/navigation.spec.ts` covers a fresh profile (title and action visible together at 390 × 844, action opens the named lesson), a due review, a valid paused run (same run ID and cursor after Resume) and an outdated run (next lesson plus the curriculum-changed notice).
- Result: PASS in Chromium and iPhone-profile WebKit.

## Issue #95 — Group Practice activities by what the learner wants to do

- Changes: `src/App.tsx` exports `practiceGroups` (Recall and review, Read the road, Take a trip) and the Practice branch renders compact single-link rows with each activity’s existing title and description. All seven practice features appear exactly once; other sections keep their grids.
- Tests: `tests/browser/navigation.spec.ts` checks group membership and order, the full activity set, every destination plus Back, a direct activity URL, 320px and desktop widths (no overflow, descriptions wrap, focus outline, last row above the bottom navigation).
- Result: PASS in Chromium and iPhone-profile WebKit.

## Issue #96 — Resume a paused exam directly from its form card

- Changes: `Tools` gains an optional `resume` callback, passed from `App.tsx`; `src/features/exams.tsx` marks the matching form card `In progress`, prints `Form <x> · Question <n> of 25 · <k> answered` from the exam model, and makes `Resume form <x>` its primary action. The old “Resume from Today” notice is gone. Other forms keep `Start form <x>`, and the existing replacement confirmation still guards starting another form.
- Tests: `tests/browser/exam.spec.ts` covers a fresh profile, pausing form B (saved position, one-tap resume, same run ID/cursor/answers, no explanations before submission), completion, a stale revision (never resumable) and starting a different form with the confirmation.
- Result: PASS in Chromium and iPhone-profile WebKit.

## Issue #97 — Link each recommended practice area to its chapter

- Changes: `src/study/ReadinessPanel.tsx` renders each of the three existing priorities as a link to `#learn/chapter/<section id>` with a short status line. Readiness calculations are untouched; the list is absent when every section passes.
- Tests: `tests/browser/readiness-links.spec.ts` seeds mixed chapter scores, follows every recommendation (expanded chapter, focused heading, study actions available), checks Back to Progress and a direct chapter URL, verifies a paused run survives following a recommendation, and checks the absent list when every section passes.
- Result: PASS in Chromium and iPhone-profile WebKit.

## Issue #98 — Keep the manual’s page link in sync as the learner reads

- Changes: `src/study/ManualReader.tsx` canonicalizes the URL to `#learn/manual/<printed page>` with `history.replaceState`, so previous/next/selector changes keep the selector, article label, page indicator and URL together while Back returns to the screen that opened the reader. Initial and deep-linked pages are clamped to the printed bounds, and an invalid page link snaps back to the page on screen.
- Tests: `tests/browser/manual-reader.spec.ts` covers the 12 → 13 reproduction with reload and a copied link, previous and selector jumps, first/last disabled controls, invalid and out-of-range links, Back after several page turns, keyboard paging focus, and the offline reload (page 35 after reload, not page 1).
- Result: PASS in Chromium and iPhone-profile WebKit.

## Verification

| Command | Result |
| --- | --- |
| `npm run check` | PASS |
| `npm test` | PASS — 111 tests |
| `npm run validate` | PASS — 187 cited concepts, 508 distinct prompts, 3 forms, 187 objectives |
| `npm run build` | PASS — offline release, 63 precached files |
| `npm run test:browser` | 237 passed, 1 failed — the known iPhone-profile audio cue failure that reproduces on untouched `main` on this machine. One earlier run lost a paused-run assertion to the app’s one-time service-worker reload during an IndexedDB read; the test helpers now retry across that reload. |
| iOS Simulator | Runs in the GitHub macOS workflow on the pull request |

## Review evidence

- `docs/reviews/study-navigation/before-learn.jpg` / `after-learn.jpg`, `before-practice.jpg` / `after-practice.jpg`, `before-today-hero.jpg` / `after-today-hero.jpg`, `before-test-paused.jpg` / `after-test-paused.jpg` (captured at 390 × 844; the “before” set was captured from `main` in a clean worktree, the “after” set from this branch).
- `before-manual-reader.jpg` / `after-manual-reader.jpg` show the reader screen; the visible change for #98 is the URL, which the manual-reader tests assert.

## PR and CI

- Pull request: #99, "Study navigation and continuity (#93-#98)", base `main`, head `milestone/study-navigation-continuity`, draft while CI ran.
- GitHub Actions on head `2b4be2a`: **CI / verify — success** ([47602189837](https://github.com/dthktttyfy-hub/Driving-study-guide/actions/runs/47602189837)) and **iOS Simulator / Safari on iPhone 16 — success** ([47602189859](https://github.com/dthktttyfy-hub/Driving-study-guide/actions/runs/47602189859)).

# v0.6.0 milestone — audit trail

Repository: `dthktttyfy-hub/Driving-study-guide` (local `C:/Users/pullm/code/personal/Driving-study-guide`).
Milestone: **v0.6.0 — Story Mode progression**, issues #50, #55, #56, #57.

## Branch model

One branch, `milestone/v0.6.0`, from `origin/main` (`2d0195b`), with one commit per issue:

| Issue | Commit | Subject |
| --- | --- | --- |
| #57 | `854b250` | Add the prairie and Badlands trips with a multi-scene weather finale |
| #55 | `95b9e9f` | Earn driver skills that change how a story scene can be read |
| #56 | `54f806a` | Collect route patches and open the field kit on the road |

## Issue #57 — Unlock progressively harder trips and a multi-scene chapter finale

- Changes: `src/story/chapters.ts` gains the prairie chapter (`prairie-highway`; deer at dusk, a safe passing gap, gravel-road traction) and the four-scene Badlands chapter (`badlands-weather`; storm front, fog, standing water and a night-glare finale that combines the deer clue with the weather decisions). Each chapter has a destination, a passenger reason, a collectible and a debrief. `src/story/map.ts` covers three stops, states the learner-facing unlock rule for each locked stop and derives a map stage (`library`, `prairie`, `badlands`) from the completed chapters. `src/story/StoryArt.tsx` adds the Badlands landmark and stage layers; `src/features/StoryArt.tsx` adds seven scene drawings with accessible labels and hotspot positions; `src/features/story.tsx` renders the third stop and the new destinations.
- Tests added/updated: `tests/story-chapter.test.mjs` (three chapters, per-scene manual evidence on its cited page, reserved knowledge-check prompts, every scene concept playable from the curriculum, in-order completion and replay rewards, finale clue combination), `tests/story-map.test.mjs` (three stops, unlock conditions, stage transitions), `tests/campaign.test.mjs` (badlands checkpoint and finale backup round trip, impossible completion orders), browser `story-map.spec.ts` and `campaign.spec.ts`.
- Test result: PASS (91 unit tests at this commit; validator and typecheck clean).
- CI status: pending until the milestone branch is pushed.

## Issue #55 — Earn driver skills that unlock new ways to inspect a scene

- Changes: `src/story/skills.ts` defines Hazard Scan (level 2; concepts `crosswalk`, `back-up`, `scan`) and Replay Coach (level 3; concepts `equal-arrival`, `following`, `slick-space`), the mastery rule (first, unassisted, non-diagnostic correct answers) and the supported encounters (Hazard Scan on spot scenes, Replay Coach after any answer). `src/story/campaign.ts` adds `campaign.collection.tried` and `.assists` with `trySkill`, `useSkill` and `assistedSkills`; using an ability records one assist and the trial in one write and never writes attempts, completions, run state or rewards. `src/features/story.tsx` shows progress toward each ability, an immediate trial on unlock, the Hazard Scan cue sequence (timed; all cues at once under reduced motion, announced in a live region), the Replay Coach path comparison and the `Assisted` marker in the feedback and the debrief recap.
- Tests added: `tests/story-skills.test.mjs` (unlock boundary before and after level 2 and level 3, retries and diagnostic answers never master, repeated claims, assisted retries, debrief refusal, evidence untouched, backup round trip, impossible collection state) and browser `story-skills.spec.ts` (scan on a scene, assist marker, no XP change, trial from the map, Replay Coach comparison, reduced-motion scan).
- Test result: PASS (101 unit tests at this commit; Playwright story-skills 10/10).
- CI status: pending until the milestone branch is pushed.

## Issue #56 — Collect route patches and equip useful items in a driver's field kit

- Changes: `src/story/collection.ts` derives one collectible per chapter with original art key, source, effect and unlock text, plus the notebook clue list (completed chapters and the scenes already passed in the trip being played). `src/story/campaign.ts` adds `equippedPatch` with `equipPatch` and strict import validation. `src/features/FieldKit.tsx` renders the kit (equip on the route map; display-only on Progress). The first award shows a short skippable reveal after `Add route patch` with a reduced-motion equivalent; the grant happens in the completion transaction, so a skipped reveal still grants the item once and replays cannot duplicate it. The observation notebook opens from a mission. `src/features/StoryArt.tsx` gains the Badlands patch variant and the notebook art.
- Tests added: `tests/story-collection.test.mjs` (kit contents, earn/equip rules, notebook clues, backup round trip, impossible kit state) and browser `story-collection.spec.ts` (first-award reveal with and without reduced motion, equip through an offline relaunch and a Files restore, notebook on a later trip); `campaign.spec.ts` and `scripts/test-ios-safari.mjs` updated for the reveal.
- Test result: PASS (109 unit tests; Playwright story-collection 8/8 after the offline-relaunch wait was moved to first load).
- CI status: pending until the milestone branch is pushed.

## Local verification

| Command | Result |
| --- | --- |
| `npm run check` | PASS |
| `npm test` | PASS — 109 tests |
| `npm run validate` | PASS — 187 cited concepts, 508 distinct prompts, 3 disjoint 25-item forms, 187 inventory objectives |
| `npm run build` | PASS — offline release, 63 precached files |
| `npm run test:browser` | PASS except the known iPhone-profile audio cue failure, which reproduces on untouched `main` on this machine (same as the v0.5.0 review note) |
| iOS Simulator | Not available on Windows; the updated smoke script runs in the GitHub macOS workflow |

## CI and pull request

- Pull request: #92, "v0.6.0: Story Mode progression", base `main`, head `milestone/v0.6.0`, draft while CI ran.
- GitHub Actions on head `4df8c43`: **CI / verify — success** ([47552811757](https://github.com/dthktttyfy-hub/Driving-study-guide/actions/runs/47552811757)) and **iOS Simulator / Safari on iPhone 16 — success** ([47552811805](https://github.com/dthktttyfy-hub/Driving-study-guide/actions/runs/47552811805)).
- The first CI run failed in the browser step: a seeded story spec navigated by a same-document hash change right after a reload, and on the slower CI runner the hash change could outrun the app's `hashchange` listener, leaving the page on Today. The three story specs now seed and then load their route as a full document navigation; the rerun passed. This was a test-harness race, not a product defect.
- Local verification on the same head: `npm ci`, `npm audit --omit=dev --audit-level=high`, `npm run check`, `npm test` (109 tests), `npm run validate`, `npm run build`, `npm run test:browser` (197 passed; the one iPhone-profile audio cue failure reproduces on untouched `main` on this machine).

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

## Integration verification (v0.3.0-integration)

Merged the eight branches in stack order; all merges were clean. Two defects only appeared when everything ran together:

1. **Backups rejected a paused grouped lesson** (`src/state/backup.ts`). `validRun` required every item before the cursor to have an answer, but a teaching card never has one, so a lesson paused mid-group failed the restore check. Teaching items are now validated as answer-free, and only checks must be answered before the cursor.
2. **Offline repair stalled on the app shell** (`src/offline/worker.js`). The guard that stops an older worker from caching a newer shell required every precached `.js`/`.css` file to appear in `index.html`. The lazy `manual-text` chunk (#74) never does, so every repair after an eviction threw and the app reported an incomplete offline download forever. The guard now checks the direction that matters: every script and stylesheet the shell loads must exist in this release's precache. `OfflineStatus` also allows a longer verification and retries up to three times while online instead of leaving a repair stuck.

Three browser assertions still expected the pre-#73 single-card lesson flow and were updated to the grouped flow (offline, outline ×2), and the cache-eviction readiness waits were raised to 20s because repairing 51 assets takes longer than the old defaults.

## CI and pull request

- Pull request: #82, "v0.3.0: Manual-aligned curriculum", base `main`, head `v0.3.0-integration`, not a draft.
- GitHub Actions on the first integration push: **CI / verify — success** and **iOS Simulator / Safari on iPhone 16 — success**.
- Local verification on the same commit: `npm run check`, `npm test` (51 tests), `npm run validate` (172 concepts, 478 prompts, 172 inventory objectives), `npm run build` (51 precached files), Playwright 113/114 (the one audio-cue failure on the iPhone profile reproduces on untouched `main` on this machine).

### iOS Simulator flake — root-caused and fixed in #89

The workflow failed twice on 2026-12-04, on two unrelated branches in one batch, at different waits: `Start the group check (4 questions)` on #87 and `Always be prepared to yield to pedestrians` on #88. Both were the harness, proven from the run artifacts rather than inferred:

- **#87** — the captured simulator screenshot shows the lesson on *Concept 3 of 4* with a **Next concept** button, one concept behind. `appium.log` shows the tap posted to element `:wdc:1796354475634`, then the *same* element id tapped again 30 ms later and answered `200` in 6 ms. Appium reports success for a tap on a node React already replaced, so the tap was silently lost. `button()` retried only on a thrown `stale element reference`, never on a no-op that returns success.
- **#88** — the screenshot shows the app correct. The disclosure wait opened `<details>` once and returned true; `ManualSource` renders the excerpts *inside* that `<details>`, and content in a closed `<details>` is not rendered, so `innerText` stayed empty for the full 30 s poll after a re-render closed it again.

Both are now verified instead of assumed: `tapUntil()` re-taps until a monotonic post-condition appears, and `inDisclosure()` re-opens the `<details>` on every poll. #89 merged with CI and iOS Simulator green, then #87 and #88 were rebased onto it and both went green and merged. Do not treat an iOS Simulator failure as flake without reading `safari.png` and `appium.log` from the `ios-safari-simulator` artifact first — both failures here were diagnosable in under a minute from those two files.
