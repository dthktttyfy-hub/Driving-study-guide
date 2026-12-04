# Story Mode development

Issue #51 adds the campaign save model and a playable persistence check under Practice → Story Mode. The two library decisions use existing manual-linked questions. Finishing earns the library patch and opens the prairie route. The prairie entry shows its unlock state until its decisions ship. The illustrated map, complete library chapter, powers and later trips are tracked in #52–#57.

## Save model

`Progress.campaign` is optional in the existing version-one backup and IndexedDB record. A missing campaign starts with the first route available. Completed chapter IDs are saved in route order. The current chapter, stable decision ID, last answer and a per-transition token form the checkpoint. A submission, retry or continuation must match the persisted token inside the existing IndexedDB read-write transaction. Each successful transition rotates the token.

Finishing clears the checkpoint and records the chapter in one transaction. Route access and the patch are computed from those same completion IDs. Replaying a trip can change its checkpoint without granting another patch. Story decisions are practice. They leave independent exam, readiness and XP evidence to the established study flows.

Keep released chapter, decision and reward IDs stable. Preserve the order and meaning of released decisions or migrate and validate them when changing a chapter. Define new routes in `src/story/campaign.ts`. Invalid chapter order or checkpoint fields reject the import before the learner is asked to replace progress.

## Route map

Story Mode opens on an illustrated, portrait-first route map. Today links to the same map and shows the current destination, with a direct Resume trip action while a checkpoint is saved. Stops appear in route order: Completed, In progress, Available now or Locked. A locked stop states the exact trip that unlocks it, and the map marks the current stop with `aria-current="step"`.

A stop offers Replay trip when completed, Start trip when available and playable, and Resume trip when its checkpoint exists. The trip screen keeps the existing decision player and adds View route map so a learner can inspect the route without clearing the checkpoint. All landmark art is inline SVG drawn from the app palette, so it renders offline without a network request. The decorative route marker animates only when `prefers-reduced-motion: no-preference`; under `prefers-reduced-motion: reduce` it is static and every stop stays readable.

## Verify locally

Run `npm run check`, `npm test`, `npm run validate`, `npm run build` and `npm run test:browser`. The campaign unit tests cover legacy backups, stale transactions, replay and malformed data. The browser check exports while offline, rejects an invalid import, advances a trip, then restores the exported choice and finishes the route in Chromium and iPhone-profile WebKit.

On an iPhone, use an isolated test installation and export a paused trip to Files. Continue the trip, restore the earlier file while offline, and confirm the saved feedback and continuation reappear.
