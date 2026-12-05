# Story Mode development

Story Mode is the playable campaign under Practice → Story Mode. Issue #51 added the campaign save model and the library route; issue #53 turns the first chapter into a three-to-five-minute neighborhood trip. The library chapter keeps its released IDs — chapter `library-trip`, decision IDs `library-crosswalk`, `library-junction` and `library-backup`, reward `library-route-patch`, and the locked `prairie-highway` route. Chapter order stays library first, prairie second.

## The library trip

Nora, your neighbor, is the recurring passenger. Her library books are due today and the branch closes at six, which gives the trip its destination and time pressure. She has a short first-person line at each stop: she notices the movement between parked cars, the violet car stopped at the same time, and the child behind the car. Her lines only notice the situation; the learner makes the decision.

The chapter is three stops in the printed order, with two different interaction types:

1. `library-crosswalk` — **Maple Street, two blocks from home** — spot the clue. Tap `Person stepping out between the parked cars`, `Empty parked car` or `Tree on the lawn`.
2. `library-junction` — **Second Avenue & Main Street** — predict which vehicle moves first. The text choices are deterministically shuffled from the scene ID; the saved choice is the original option index.
3. `library-backup` — **Library parking lot** — spot the clue. Tap `Child walking behind the car`, `Empty space beside the car` or `Library doors`.

Every choice shows the consequence of that choice, the relevant clue, the concept lesson, a manual citation and a source passage. A wrong choice offers `Try again` on the same stop without advancing. A correct choice offers `Next decision`, or `Finish trip` on the last stop. The three illustrations are original inline SVGs in `src/features/StoryArt.tsx`, use the app's dark palette, and keep their hotspot buttons positioned over the scene. Motion starts only after an answer and respects `prefers-reduced-motion`.

The chapter ends on a debrief checkpoint. The debrief shows the route patch and its illustration, the chapter summary and Nora's closing line, a clue recap for all three locations, and a visible next destination card for `Prairie highway`. `Add route patch` completes the chapter. The learner returns to Story Mode with the reward listed once and the prairie route showing its unlock state.

## Save model

`Progress.campaign` is optional in the existing version-one backup and IndexedDB record. A missing campaign starts with the first route available. Completed chapter IDs are saved in route order. The current chapter, stable decision ID, last answer and a per-transition token form the checkpoint. Checkpoints carry an optional `stage`: new scene checkpoints use `stage: "scene"`; the debrief uses `stage: "debrief"`. A checkpoint without a stage is a legacy scene checkpoint and resumes normally. A debrief checkpoint keeps the last scene's decision ID, has `lastChoice: null`, and belongs to the currently unlocked chapter.

A submission, retry or continuation must match the persisted token inside the existing IndexedDB read-write transaction. `saveStoryChoice` accepts only a scene-stage checkpoint with no answer yet, and rejects debrief checkpoints. `continueStory` on a wrong answer resets the same scene with a fresh token; on a correct answer it advances to the next scene, or enters the debrief after the last scene. Calling it on the debrief checkpoint with the matching token completes the chapter. Each successful transition rotates the token.

Finishing clears the checkpoint and records the chapter in one transaction. The debrief does not award the patch until `Add route patch` completes it, and completion is idempotent across replayed or stale taps. Route access and the patch are computed from the same completion IDs, so replaying a trip cannot grant a second patch or duplicate the completed chapter. Story decisions are practice. They leave independent exam, readiness and XP evidence to the established study flows, and the manual's knowledge-check questions remain reserved for Test.

Keep released chapter, decision and reward IDs stable. Preserve the order and meaning of released decisions or migrate and validate them when changing a chapter. Define new routes in `src/story/chapters.ts`; `src/story/campaign.ts` keeps the transaction API and re-exports the data for compatibility. Invalid chapter order, unknown stage values, impossible completion orders or damaged checkpoint fields reject the import before the learner is asked to replace progress.

## Manual evidence

Every scene carries `evidence` entries with a printed manual page and the exact supporting sentence. The story-chapter test re-reads `src/curriculum/manual-text.json` and checks that each sentence appears on its cited page, that the concept's `pages` include that page, and that every prompt, choice, outcome and clue is non-empty. Every driving explanation must be checkable against its cited manual page:

- p. 61 — pedestrians can walk out between parked or stopped vehicles.
- p. 31 — at an all-way stop, yield to the driver on your right when arriving together.
- p. 30 — check behind the vehicle before backing; children and small objects cannot be seen from the driver's seat.

## Route map

Story Mode opens on an illustrated, portrait-first route map. Today links to the same map and shows the current destination, with a direct Resume trip action while a checkpoint is saved. Stops appear in route order: Completed, In progress, Available now or Locked. A locked stop states the exact trip that unlocks it, and the map marks the current stop with `aria-current="step"`.

A stop offers Replay trip when completed, Start trip when available and playable, and Resume trip when its checkpoint exists. The trip screen keeps the existing decision player and adds View route map so a learner can inspect the route without clearing the checkpoint. All landmark art is inline SVG drawn from the app palette, so it renders offline without a network request. The decorative route marker animates only when `prefers-reduced-motion: no-preference`; under `prefers-reduced-motion: reduce` it is static and every stop stays readable.

## Verify locally

Run `npm run check`, `npm test`, `npm run validate`, `npm run build` and `npm run test:browser`. The campaign unit tests cover legacy backups, stale transactions, replay and malformed data. `tests/story-chapter.test.mjs` adds the three-stop structure, manual evidence, reserved exam questions, correct and wrong paths, debrief completion and mid-scene restore checks. The browser check exports while offline, rejects an invalid import, advances a trip, then restores the exported choice and finishes the route in Chromium and iPhone-profile WebKit.

On an iPhone, use an isolated test installation and export a paused trip to Files. Continue the trip, restore the earlier file while offline, and confirm the saved feedback and continuation reappear.
