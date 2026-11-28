# Story Mode development

Issue #51 adds the campaign save model and a playable persistence check under Practice → Story Mode. The two library decisions use existing manual-linked questions. Finishing earns the library patch and opens the prairie route. The prairie entry shows its unlock state until its decisions ship. The illustrated map, complete library chapter, powers and later trips are tracked in #52–#57.

## Save model

`Progress.campaign` is optional in the existing version-one backup and IndexedDB record. A missing campaign starts with the first route available. Completed chapter IDs are saved in route order. The current chapter, stable decision ID, last answer and a per-transition token form the checkpoint. A submission, retry or continuation must match the persisted token inside the existing IndexedDB read-write transaction. Each successful transition rotates the token.

Finishing clears the checkpoint and records the chapter in one transaction. Route access and the patch are computed from those same completion IDs. Replaying a trip can change its checkpoint without granting another patch. Story decisions are practice. They leave independent exam, readiness and XP evidence to the established study flows.

Keep released chapter, decision and reward IDs stable. Preserve the order and meaning of released decisions or migrate and validate them when changing a chapter. Define new routes in `src/story/campaign.ts`. Invalid chapter order or checkpoint fields reject the import before the learner is asked to replace progress.

## Verify locally

Run `npm run check`, `npm test`, `npm run validate`, `npm run build` and `npm run test:browser`. The campaign unit tests cover legacy backups, stale transactions, replay and malformed data. The browser check exports while offline, rejects an invalid import, advances a trip, then restores the exported choice and finishes the route in Chromium and iPhone-profile WebKit.

On an iPhone, use an isolated test installation and export a paused trip to Files. Continue the trip, restore the earlier file while offline, and confirm the saved feedback and continuation reappear.
