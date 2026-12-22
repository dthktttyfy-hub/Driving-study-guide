# Story Mode development

Story Mode is the playable campaign under Practice → Story Mode. Issue #51 added the campaign save model and the library route; issue #53 turned the first chapter into a three-to-five-minute neighborhood trip; milestone v0.6.0 added the prairie and Badlands trips, the driver skills and the field kit. The library chapter keeps its released IDs — chapter `library-trip`, decision IDs `library-crosswalk`, `library-junction` and `library-backup`, reward `library-route-patch` — and the chapter order stays library, prairie, badlands. The v0.6.0 content keeps released IDs too: chapters `prairie-highway` and `badlands-weather`; decisions `prairie-deer`, `prairie-pass`, `prairie-gravel`, `badlands-storm`, `badlands-fog`, `badlands-wet` and `badlands-finale`; rewards `observation-notebook` and `badlands-weather-patch`.

## The library trip

Nora, your neighbor, is the recurring passenger. Her library books are due today and the branch closes at six, which gives the trip its destination and time pressure. She has a short first-person line at each stop: she notices the movement between parked cars, the violet car stopped at the same time, and the child behind the car. Her lines only notice the situation; the learner makes the decision.

The chapter is three stops in the printed order, with two different interaction types:

1. `library-crosswalk` — **Maple Street, two blocks from home** — spot the clue. Tap `Person stepping out between the parked cars`, `Empty parked car` or `Tree on the lawn`.
2. `library-junction` — **Second Avenue & Main Street** — predict which vehicle moves first. The text choices are deterministically shuffled from the scene ID; the saved choice is the original option index.
3. `library-backup` — **Library parking lot** — spot the clue. Tap `Child walking behind the car`, `Empty space beside the car` or `Library doors`.

Every choice shows the consequence of that choice, the relevant clue, the concept lesson, a manual citation and a source passage. A wrong choice offers `Try again` on the same stop without advancing. A correct choice offers `Next decision`, or `Finish trip` on the last stop. The three illustrations are original inline SVGs in `src/features/StoryArt.tsx`, use the app's dark palette, and keep their hotspot buttons positioned over the scene. Motion starts only after an answer and respects `prefers-reduced-motion`.

The chapter ends on a debrief checkpoint. The debrief shows the route patch and its illustration, the chapter summary and Nora's closing line, a clue recap for all three locations, and a visible next destination card. `Add route patch` completes the chapter, plays the first-award reveal, and returns the learner to Story Mode with the reward in the field kit and the prairie route showing its unlock state.

## The prairie highway trip

The prairie chapter follows the library trip: Nora is collecting a shelf at the lake place before dark. Its three stops are:

1. `prairie-deer` — **Prairie highway, west of the river** — spot the clue at dusk. Deer are most active at dawn and dusk, and the learner scans the shoulder and watches for more than one (p. 50).
2. `prairie-pass` — **Two-lane highway near the grain elevator** — predict when a pass is safe. A pass at 55 mph needs about 10 seconds and over 1,600 feet, and hills and curves hide oncoming traffic (p. 53).
3. `prairie-gravel` — **Gravel road to the lake place** — spot the clue where the pavement ends. Gravel reduces traction, so the learner slows down and adds following distance (p. 67).

Completing it awards the observation notebook.

## The Badlands weather finale

The Badlands chapter is the multi-scene finale and brings earlier clues back: it has four stops, two spots and two predictions.

1. `badlands-storm` — **Badlands overlook road** — spot the rain crossing the road before the pavement turns slick; reduce speed at the first sign of rain, because slippery roads take longer to stop on (p. 50). Its explanation and source come from the same p. 50 passage as the wet-switchbacks scene.
2. `badlands-fog` — **Fog bank below the pass** — predict the lights; in fog, rain or snow, low beams keep the road readable while high beams reflect (p. 66).
3. `badlands-wet` — **Wet switchbacks below the wall** — spot the standing water; hydroplaning starts when tires ride up on pooled water, so the learner slows before it (p. 50).
4. `badlands-finale` — **Badlands night road, past the wall** — the finale: oncoming headlights glare across a wet windshield in deer country. The learner slows, looks toward the right edge of the lane (p. 66), and keeps scanning the shoulder for the deer clue from the prairie trip.

Each chapter carries a distinctive landmark, a collectible and a map layer; the route map art gains the prairie windmill and the Badlands butte wall and storm as chapters complete. Completing a chapter opens the next story destination, and each underlying exercise stays independently playable from Learn and Practice.

## Driver skills

Driver skills are Story Mode abilities earned in the standalone study flows. Each ability names a level and the concepts it builds on; the route map shows progress toward it (`Level 2 · you are level 2 · 2 of 3 concepts mastered`), and an earned ability offers an immediate trial with its own demo.

- **Hazard Scan** (level 2, concepts `crosswalk`, `back-up`, `scan`) — on a spot scene, reveals the observation cues one at a time, each with its hotspot label. Under `prefers-reduced-motion: reduce`, every cue appears at once. The cue sequence is announced in a live region.
- **Replay Coach** (level 3, concepts `equal-arrival`, `following`, `slick-space`) — after an answer, compares the chosen path with the safest path for the same decision.

Using an ability writes one assist entry in `campaign.collection.assists` and marks the ability tried. Assisted decisions show `Assisted · <ability>` in the feedback and in the debrief recap. Assists never write attempts, completions, run state or rewards, so hints cannot inflate readiness or exam evidence. Baseline explanations, accessibility controls and standalone activities stay available to everyone.

## Field kit and notebook

The field kit is the companion collection: one collectible per chapter with original art, its source (`Earned on the trip to the library.`) and its effect. Earned patches can be equipped on the route map; the equipped patch is stored as `campaign.collection.equippedPatch` and can be unequipped. The observation notebook is a tool: on any mission after it is earned, `Open notebook` lists the clues from completed chapters and the scenes already passed in the trip being played.

The first award gets a short skippable reveal. `Add route patch` grants the item in the same transaction that completes the chapter, then shows the reveal with a `Skip reveal` action; the reduced-motion equivalent shows the art settled with no animation. Skipping the reveal never changes the grant, and completing or replaying a chapter cannot award a second copy. The kit is display-only on Progress and never feeds exam scoring.

## Save model

`Progress.campaign` is optional in the existing version-one backup and IndexedDB record. A missing campaign starts with the first route available. Completed chapter IDs are saved in route order. The current chapter, stable decision ID, last answer and a per-transition token form the checkpoint. Checkpoints carry an optional `stage`: new scene checkpoints use `stage: "scene"`; the debrief uses `stage: "debrief"`. A checkpoint without a stage is a legacy scene checkpoint and resumes normally. A debrief checkpoint keeps the last scene's decision ID, has `lastChoice: null`, and belongs to the currently unlocked chapter.

The optional `campaign.collection` holds the abilities tried, the assisted decisions and the equipped patch. Every field is validated on import: skills must be known IDs without duplicates, an assist must name a real scene that supports that ability in a chapter the learner has reached, and an equipped patch must be a patch reward from a completed chapter. A backup without a collection restores as before.

A submission, retry or continuation must match the persisted token inside the existing IndexedDB read-write transaction. `saveStoryChoice` accepts only a scene-stage checkpoint with no answer yet, and rejects debrief checkpoints. `continueStory` on a wrong answer resets the same scene with a fresh token; on a correct answer it advances to the next scene, or enters the debrief after the last scene. Calling it on the debrief checkpoint with the matching token completes the chapter. Each successful transition rotates the token. `useSkill` and `trySkill` only record an earned ability and never rotate the checkpoint token.

Finishing clears the checkpoint and records the chapter in one transaction. The debrief does not award the reward until `Add route patch` completes it, and completion is idempotent across replayed or stale taps. Route access and the reward are computed from the same completion IDs, so replaying a trip cannot grant a second patch or duplicate the completed chapter. Story decisions are practice. They leave independent exam, readiness and XP evidence to the established study flows, and the manual's knowledge-check questions remain reserved for Test.

Keep released chapter, decision and reward IDs stable. Preserve the order and meaning of released decisions or migrate and validate them when changing a chapter. Define new routes in `src/story/chapters.ts`; `src/story/campaign.ts` keeps the transaction API and re-exports the data for compatibility. Invalid chapter order, unknown stage values, impossible completion orders, damaged checkpoint fields or impossible collection state reject the import before the learner is asked to replace progress.

## Manual evidence

Every scene carries `evidence` entries with a printed manual page and the exact supporting sentence. The story-chapter test re-reads `src/curriculum/manual-text.json` and checks that each sentence appears on its cited page, that the concept's `pages` include that page, and that every prompt, choice, outcome and clue is non-empty. Every driving explanation must be checkable against its cited manual page:

- p. 61 — pedestrians can walk out between parked or stopped vehicles.
- p. 31 — at an all-way stop, yield to the driver on your right when arriving together.
- p. 30 — check behind the vehicle before backing; children and small objects cannot be seen from the driver's seat.
- p. 50 — deer are most active at dusk and dawn; scan the sides of the road; reduce speed at the first sign of rain; hydroplaning starts on pooled water.
- p. 53 — a pass at 55 mph needs about 10 seconds and one-third of a mile of sight distance.
- p. 66 — in fog, rain or snow use low beams; look toward the right side of the road at oncoming high beams.
- p. 67 — gravel reduces traction and the road edge may drop away; reduce speed and increase following distance.

## Route map

Story Mode opens on an illustrated, portrait-first route map. Today links to the same map and shows the current destination, with a direct Resume trip action while a checkpoint is saved. Stops appear in route order: Completed, In progress, Available now or Locked. A locked stop states the exact trip that unlocks it, and the map marks the current stop with `aria-current="step"`.

The map art carries a stage (`library`, `prairie`, `badlands`, `finished`) that follows the completed chapters, so the route visibly changes as the learner travels. A stop offers Replay trip when completed, Start trip when available and playable, and Resume trip when its checkpoint exists. The trip screen keeps the existing decision player and adds View route map so a learner can inspect the route without clearing the checkpoint. All landmark art is inline SVG drawn from the app palette, so it renders offline without a network request. The decorative route marker animates only when `prefers-reduced-motion: no-preference`; under `prefers-reduced-motion: reduce` it is static and every stop stays readable.

## Verify locally

Run `npm run check`, `npm test`, `npm run validate`, `npm run build` and `npm run test:browser`. The campaign unit tests cover legacy backups, stale transactions, replay and malformed data. `tests/story-chapter.test.mjs` adds the chapter structure, manual evidence, reserved exam questions, correct and wrong paths, debrief completion, replay rewards and mid-scene restore checks for every chapter. `tests/story-skills.test.mjs` covers ability unlock boundaries, repeated claims, assisted retries, reduced-motion behavior and backup restore; `tests/story-collection.test.mjs` covers earn, equip, notebook clues and impossible kit state. The browser checks cover the map, the three trips, Hazard Scan and Replay Coach, the first-award reveal (including reduced motion), equipping through an offline relaunch and a Files restore, and the notebook on a later trip in Chromium and iPhone-profile WebKit.

On an iPhone, use an isolated test installation and export a paused trip to Files. Continue the trip, restore the earlier file while offline, and confirm the saved feedback and continuation reappear.
