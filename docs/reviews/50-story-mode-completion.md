# Story Mode epic completion audit (#50)

Verified on `main` at the v0.8.0 merge (`3cb6963`). Every acceptance criterion in #50 is carried by the closed feature issues #51–#57; this audit maps each one to its implementation and its regression tests on the current app, and records the two coverage gaps this audit closed plus the remaining human gate.

## Player experience

| Acceptance | Implementation | Test evidence |
| --- | --- | --- |
| A second way to study: travel, read a road scene, decide, see the consequence, earn a skill or object | `src/story/chapters.ts` (three chapters, ten decisions), `src/features/story.tsx`, `src/story/campaign.ts`, `src/story/collection.ts`, `src/story/skills.ts` | `tests/campaign.test.mjs`, `tests/story-chapter.test.mjs`, `tests/story-collection.test.mjs`, `tests/story-skills.test.mjs`, `tests/browser/campaign.spec.ts`, `tests/browser/story-collection.spec.ts`, `tests/browser/story-skills.spec.ts` |
| Today keeps XP, levels and badges | `src/study/rewards.ts`, `src/features/progress.tsx` | `tests/rewards.test.mjs`, `tests/browser/rewards.spec.ts` |
| Learn keeps the manual sections as lessons | `src/study/Screens.tsx`, `src/curriculum/outline.json` | `tests/outline.test.mjs`, `tests/browser/outline.spec.ts` |
| Today, Learn, Practice and Test stay directly accessible from a fresh install | `src/App.tsx`, the story entry on Today | `tests/browser/navigation.spec.ts`, `tests/browser/today-art.spec.ts`, `tests/browser/story-map.spec.ts` ("Story Mode opens the map before the first mission from a fresh install") |

## First playable chapter

| Acceptance | Implementation | Test evidence |
| --- | --- | --- |
| Neighborhood-to-library trip with a recurring passenger and a reason | `library-trip` chapter, Nora | `tests/story-chapter.test.mjs` (passenger, destination, reward), `tests/browser/campaign.spec.ts` |
| Spot the crosswalk, predict the junction order, explain the clue | `library-crosswalk`, `library-junction`, `library-backup`; clue text on every outcome | `tests/browser/campaign.spec.ts` (both choice paths and retry), `tests/browser/story-map.spec.ts` |
| Earn a route patch and unlock a new trip | completion transaction, field kit, route map unlock state | `tests/story-collection.test.mjs`, `tests/browser/story-collection.spec.ts` (one-time grant through offline relaunch and Files restore), `tests/browser/story-map.spec.ts` ("a completed library trip shows Completed, Replay trip and the unlocked prairie stop") |
| Return to standalone study without coaching | every chapter's concepts remain independently playable | `tests/story-chapter.test.mjs` ("every scene concept is independently playable from the curriculum"), `tests/story-skills.test.mjs` ("assisted decisions never write attempts, completions, run state or rewards") |
| Short iPhone playtest with the learner | physical device session | **Open:** tracked with the iPhone release checks in #14; not verifiable from this Windows checkout |

## Delivery

| Acceptance | Implementation | Test evidence |
| --- | --- | --- |
| Linked issues and focused PRs | #51–#57 each delivered by its own PR and recorded in the NOTES.md audit trails | Git history and the NOTES.md audit trails |
| Complete chapter offline | precached story art and map layers | `tests/browser/story-map.spec.ts` ("the route map and landmark art render offline") |
| Complete chapter after reload | checkpoint stage and decision resume | `tests/browser/campaign.spec.ts`, `tests/browser/story-map.spec.ts` (checkpoint through reload and lesson detour) |
| Complete chapter after restoring a Files backup | `campaign` backup round trip | `tests/campaign.test.mjs`, `tests/story-collection.test.mjs` (backup round trip), `tests/browser/story-collection.spec.ts` ("keeps it through an offline relaunch and a restore") |
| Manual citations intact | every scene and debrief clue cites its printed page | `tests/story-chapter.test.mjs` ("every story explanation has non-empty copy and is grounded on its cited manual page"), `tests/coverage.test.mjs` |
| Independent readiness evidence intact | assists never inflate study or exam evidence | `tests/story-skills.test.mjs`, `tests/readiness.test.mjs` |

## Coverage added by this audit

Feature issue #52 promises that a learner "can leave mid-trip for any lesson, game or exam and return to their stop". Only the lesson detour had a browser test. This audit adds two regression tests in `tests/browser/story-map.spec.ts`:

- `a checkpoint survives a game detour and both activities resume` — leave the library trip for the Hazard hunt, finish a round, resume the trip at the saved decision, and confirm the game kept its own checkpoint.
- `a checkpoint survives an exam detour and both activities resume` — leave for practice form A, save it with one answer, resume the trip at the saved decision, and confirm the paused exam is still resumable with its selected answer.

Both pass on desktop Chromium and iPhone WebKit.

## Supersessions the reviewer should note

- #54 delivered the standalone predict/play/replay exercise with app-drawn animated junction and hazard scenes. Issue #102 (milestone 10, reviewed against the manual) replaced those scenes — in the guided lesson checks and in the standalone activity — with the manual's own printed figures, and retired the animation module, because the manual depicts the same maneuvers. Story Mode's own scene art, post-answer motion and reduced-motion handling are unchanged.
- The epic body still shows stale checkboxes for #52–#57 even though all seven sub-issues are closed; no code work is implied.

## Remaining gate

The only #50 acceptance not verifiable in this environment is the short physical-iPhone playtest (describe the driving clue, discover the next mission, return to standalone study without coaching). It belongs with the device checks in #14. Recommendation: close #50 and milestone v0.6.0 once that device session is recorded; no implementation gaps were found on v0.8.0.
