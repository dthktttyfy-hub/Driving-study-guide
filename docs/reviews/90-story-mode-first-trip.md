# PR #90 — v0.5.0: Story Mode first trip

- **Reviewed:** 2026-12-04 by tester
- **Branch:** `v0.5.0-integration` → `main`
- **Incoming head:** `47dd5f26f11c9d37a24bc51d8e33130f8eb6aa75`
- **Release gate:** The incoming head was blocked. This review patch does not authorize merge; the patched head needs passing CI and explicit approval.

## What this PR claims to do

Expose an illustrated route map from Today (#52), make the library chapter a playable neighborhood trip (#53), and add animated road scenes with predict, play, and replay (#54).

## CI evidence

| Check | Where | Result |
|---|---|---|
| CI | [47458308418](https://github.com/dthktttyfy-hub/Driving-study-guide/actions/runs/47458308418), incoming head | Audit, typecheck, unit, validation, and build steps passed; Playwright 162 passed, 14 failed (all in story-map, across Chromium and WebKit). |
| iOS Simulator | [47458308331](https://github.com/dthktttyfy-hub/Driving-study-guide/actions/runs/47458308331), incoming head | Failed: Safari timed out waiting for the old crosswalk answer. |
| `npm run check`, `npm test` | Windows review worktree | Typecheck passed; 84 passed, 0 failed. |
| `npm run validate`, `npm audit --omit=dev --audit-level=high` | Windows review worktree | 187 cited concepts / 508 distinct prompts; no production dependency advisories reported. |
| `npm run build` | Windows review worktree | Built the PWA; Vite warned about a JavaScript chunk over 500 kB. |
| Playwright | Windows, after map fix `7f1a9f6` | 173 passed cleanly, two passed on retry, one repeat failure in the iPhone-profile audio test (no sound source started for ignition). Route map and chapter scenarios passed. |
| iOS Simulator | [47465251412](https://github.com/dthktttyfy-hub/Driving-study-guide/actions/runs/47465251412), map fix `7f1a9f6` | Native iPhone 16 Safari passed. |
| Next road scene after resume | Windows, with the round isolation fix | New regression failed on Chromium before the fix (`instant` instead of `full`), then passed in Chromium and WebKit with the fix. |
| iPhone 16 Safari | Local | Not available on Windows; retest in the GitHub macOS workflow. |

## Findings

- **Blocker — `src/features/story.tsx:91,133` (incoming head).** The integration combined the new chapter implementation with the Today map link but replaced the map component with the chapter cards. Fresh learners never got the illustrated route map, and an active checkpoint forced the trip view regardless of the URL. Restored the map at `#practice/story`, retained chapter details and the three-scene player, and linked start, resume, and replay to `#practice/story/trip`. Both trip and debrief can return to the map without clearing the checkpoint.
- **Major — `scripts/test-ios-safari.mjs:150–182` (incoming head).** The native simulator smoke test exercised the retired two-question trip and never reached progress persistence or route unlock. Updated the smoke flow to reach the map, use the current hotspot labels, and complete the debrief. Updated the Playwright route-map checkpoint case and chapter restore deep link without removing their behavior assertions.
- **Major — `src/study/Challenges.tsx:61`.** The road scene component retained its answered-at-mount state when the learner advanced from a resumed, answered round. The next newly answered scene jumped to its final frame instead of animating. Keyed the player by attempt and round and added a browser regression test.

## Merge plan (on approval)

After the final head passes both workflows, pin the squash merge to that SHA and delete the PR branch. Verify the merge, verify that GitHub closed #52, #53, and #54, and confirm milestone #5 has no open issues or PRs before deleting it. Verify the production deployment from its actual deployment mechanism if available; this review did not deploy anything.
