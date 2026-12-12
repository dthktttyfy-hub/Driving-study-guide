# v0.13.0 visual engagement walkthroughs

Working record for milestone 15 ([milestone](https://github.com/dthktttyfy-hub/Driving-study-guide/milestone/15), issues #150, #151, #152), implemented against base `4291ce3` (v0.12.2) on branch `feat/150-152-visual-engagement`. The motion data was reworked and re-measured after the senior engineer's review of the first revision; the review items and their resolutions are at the end of this note.

## What shipped

Two supplemental practice walkthroughs built from the architect's original artwork pack (`sd-intersection-art-v013`), plus an illustrated Practice entry and an optional Learn invite. The walkthroughs follow the printed manual's example and the art guide's motion briefs; they never replace the manual's own figures and never affect grading.

| Piece | Where |
|---|---|
| Motion data (frames, steps, captions) | `src/features/intersection-motion.ts` |
| Concept-to-walkthrough mapping (tiny, eager) | `src/features/intersection-links.ts` |
| Interactive board (lazy chunk) | `src/features/IntersectionArt.tsx` |
| Artwork (original, authored) | `src/assets/intersection/*` |
| Practice reveal after the scored answer | `src/study/Challenges.tsx` (new `Scene.demo` slot) |
| Practice entry illustration | `src/App.tsx` practice row + `intersections.tsx` `art` |
| Learn "See how it works" invite | `src/study/SessionView.tsx` |

Roundabout sequence (single-lane example, learner waits south at (296,331), pickup starts in the ring at (201,229)): wait -> circulating pickup passes the entry counterclockwise -> pickup exits right into the eastbound lane at y=216 -> safe gap, learner enters to the right of the island -> circulates counterclockwise up the east side -> signals right approaching the exit and checks for pedestrians and cyclists -> the whole car is past the north crosswalk and leaves northbound on x=296. 149 frames at 80 ms.

Four-way stop sequence (learner north on x=296 from (296,400) stops at (296,277), pickup west on y=184 from (480,184) stops at (357,184)): both ease to a full stop together -> the pickup on the learner's right crosses first -> the learner waits until the entire pickup has cleared the intersection -> the learner proceeds straight north. 111 frames at 100 ms.

Controls: Play/Pause, Replay, Previous step / Next step with one caption per stage; starts at rest; reduced motion serves the same sequence as still steps with the same captions, a "Back to step 1" control and no autoplay. The last step ends the sequence (Next turns off there), Previous/Next keep keyboard focus at their ends, and a backgrounded tab cannot jump the playback (frame gaps are capped at 250 ms).

### Motion quality (measured on the shipped data)

Poses are spaced by arc length with eased starts and stops. The checks in `tests/intersection-motion.test.mjs` measure the full 36 x 21 rotated footprint (including blends between frames) against the drawn asphalt (ring 65-102, roads 33 units each side of center) and the smoothness of the frame-to-frame motion:

| Data | Worst footprint depth | Speed change per frame | Rotation change per frame | Rotation jerk |
|---|---|---|---|---|
| Roundabout learner (149 frames) | -4.39 (inside) | 0.89 | 8.45 | 5.54 |
| Roundabout pickup (147 frames of motion) | -4.37 | 0.89 | 8.47 | 4.08 |
| Four-way learner (111 frames) | -6.50 | 1.58 | 0 | 0 |
| Four-way pickup (111 frames) | -6.50 | 1.58 | 0 | 0 |
| First revision (v1 snapshot in `tests/fixtures/`) | **+6.16 (outside)** | **23.3 / 30.0 / 17.6 / 19.9** | **14.8 / 18.5** | **14.8 / 23.5** |

Limits enforced: depth <= -1.5, speed change <= 2.2, rotation change <= 12 deg, rotation jerk <= 6.5. The v1 snapshot test asserts the old data violates the same limits, so the checks cannot be quietly weakened.

## Original manual artwork integrity (#152)

Recorded from base `4291ce3` before any change:

| File | Blob at base | SHA-256 (recorded) |
|---|---|---|
| `public/manual/equal-arrival.png` (p. 31 figure) | `1fdfed3d69bf1a874a921c2b19eeb667bf9a91b9` | `2af258b8cdc24ce1e386cdc7acefccd4218ffa1fde13f18d355a677b5860ef49` |
| `public/manual/roundabout-entry.jpg` (pp. 39-40 figure) | `994b3553ebdc358eeadefbe3117be8bcbc152947` | `dc3ce0ca2ee421c6c2e41538a07c57b5bfd2a26420d410f7de563f8aca554ea4` |
| `public/manual/roundabout.png` (sign-less roundabout crop) | `4c3a7a11e317dfbcabcb057c03d4d151858d3b90` | `a4362815154de88fec97d3da7553711adfd50533143f4fa4bab28ef5671b7af7` |
| `public/manual/driver-license-manual-2025-english.pdf` | `0ae1d7446493047ce966d4f20a28c8db627d30e5` | `bd7897cddb86a4956d579c1c3b38664437a8fe3c126815496eae4ab6abc440ea` |
| `src/curriculum/manual-figures.json` | `17f4d484e0601da1740e83ae5cafb4c625d063ab` | - |
| `src/curriculum/manual-placements.json` | `fe0b2c22571486130b6ef467305701e2d51520ae` | - |
| `src/curriculum/manual-evidence.json` | `9fe6d4ffcab4a3fb8ac34443475dff067112ae44` | - |

- The full blob-hash record of all 149 files under `public/manual/` (the PDF, printed figures and page scans) lives in `tests/fixtures/manual-assets.sha256.txt`, generated from the pristine base tree.
- `tests/manual-artwork.test.mjs` fails if any of those files changes, if the file list changes, or if the two scored intersection figures move away from their recorded hashes. The PDF hash is also checked by `scripts/validate-content.mjs` against `content.json`.
- Consumers preserved: the Practice scenes still render the manual figures through the `scene-figure` / `ManualFigure` path (`Challenges.tsx`), the Learn teaching and check cards keep `ConceptFigures` (`SessionView.tsx`, exam review included), and `figure`, `review`, `question`, `placement` metadata plus alt text and printed-page links are untouched. The supplement renders in a separate `demo` slot, after the continue button, and no official asset is cropped, overlaid or animated.
- `git diff --stat 4291ce3 -- public/manual src/curriculum/manual-figures.json src/curriculum/manual-placements.json src/curriculum/manual-evidence.json` is empty.

## Offline and shipped bytes

- Artwork ships as standalone files (SVG inline limit disabled for this artwork in `vite.config.mjs`); the walkthrough code is a lazy chunk. The service worker precaches all dist files, so both walkthroughs, their boards and sprites work after an offline relaunch, including a fresh full navigation while offline and an update from a previously installed release.
- Precache list: 163 files at base -> 169 after (5 artwork files + the walkthrough chunk).
- Added shipped bytes: `prairie-approach.webp` 68.4 kB, `prairie-circle.svg` 7.3 kB, `prairie-crossroads.svg` 4.7 kB, `learner-hatch.svg` 0.7 kB, `other-pickup.svg` 0.7 kB, walkthrough chunk 10.0 kB minified / 4.0 kB gzip. Entry chunk moved 614.0 -> 615.1 kB minified (180.4 -> 180.7 kB gzip); the 620 kB / 185 kB budget still passes.
- The reference storyboard stays out of the shipped cache (review material only, below).

## Evidence

Rendered captures under `docs/reviews/milestone-15/renders/` (regenerable with the capture scripts kept in the workspace `scratch/m15-dev/`):

- `roundabout-contact-phone.png`, `roundabout-contact-desktop.png` - every roundabout stage with its caption at phone and desktop width.
- `fourway-contact-phone.png`, `fourway-contact-desktop.png` - every four-way-stop stage with its caption.
- `roundabout-learner-view-*.png`, `fourway-learner-view-*.png` - the real learner view: prompt, original manual figure, answers, then the walkthrough after the answer.
- `practice-entry-desktop.png` - the illustrated Practice entry.
- `learn-invite-desktop.png` - "See how it works" open on the matching Learn card.
- `scene-storyboard.png` - the architect's keyframe storyboard (reference).

## Tests

- Unit (`tests/intersection-motion.test.mjs`, 8 tests): full-footprint asphalt check including between-frame blends, speed/rotation/jerk limits, the v1-snapshot proof that the limits catch the reviewed data, order of movement (learner waits until the pickup is fully clear), counterclockwise ring geometry, exits, signals, lane discipline, car separation, caption-to-frame agreement, lookup mapping.
- Browser (`tests/browser/intersection-demos.spec.ts`, 16 tests, desktop + iPhone profiles): real UI flow for both scored questions, incorrect-answer path on both scenes, Play through at normal speed, Replay, keyboard stepping with focus retained at the ends, full stored-progress record equality across walkthrough interactions, reduced motion (still steps, back to step 1, motion stops when reduced is switched on mid-play), backgrounded-tab jump cap, a first animation frame that predates the Play tap, 320px layout for both scenes, offline relaunch for both scenes from fresh full navigations with `naturalWidth` checks on board and sprites, the continue button not moving while the chunk and images are delayed, the Learn invite (open, collapse, continue) and its reset between concepts, and an update from a previously installed release with the walkthrough then loading offline.
- Updated `tests/browser/intersections.spec.ts` reduced-motion test for the still-step walkthrough.
- Local suite on the final tree: `check`, `lint`, 225 unit tests, `validate` (273 concepts / 694 prompts), placements 147/147, `build`, `size` all pass; full browser suite results are recorded in the pull request.

## Review items (senior engineer, first revision) and resolutions

| # | Item | Resolution |
|---|---|---|
| 1 | Roundabout step 7 caption vs crosswalk | The signal/pedestrian step stands before the crosswalk (learner y > 50), and the final step stands where the whole car is past it (rear corner 35.3 < 38). Test asserts both. |
| 2 | Jerky exit speeds | Poses are now spaced by arc length with eased starts/stops; worst speed change 0.89 (roundabout) / 1.58 (four-way) vs 17.6-30 before. |
| 3 | Footprint off the asphalt; heading snap | Both exits were re-fitted against the drawn asphalt (numeric search); worst depth is now 4.4-6.5 units inside. Rotation change max 8.5 deg/frame, and jerk is bounded (5.54 worst). |
| 4 | Learner starts while pickup rear corners still in the ring | The learner's start frame is derived from the built frames: it begins only after every pickup corner is outside r=102, plus a 5-frame gap. Test asserts the ordering. |
| 5 | Four-way stop not eased | Both approaches use the same eased profile and reach their stop lines on the same frame, then hold together. |
| 6 | Next enabled doing nothing at the last step | Next is disabled (aria-disabled) at the last step; the last step is a real frame in the sequence. |
| 7 | No restart in reduced motion; toggle keeps playing | Reduced motion shows "Back to step 1", and switching reduced motion on mid-play stops the motion immediately (tested). |
| 8 | Continue button moves when the chunk arrives | The continue button now sits above the walkthrough; the loading placeholder reserves the stage box. Test delays the chunk and the images and asserts the button cannot move. |
| 9 | WalkthroughInvite state carries between concepts | The invite is keyed by concept id; test moves roundabout -> roundabout-exit -> equal-arrival and asserts a closed, fresh invite each time. |
| 10 | 320px Practice row shows neither art nor symbol | The illustrated entry now shrinks to 3.4 rem at <= 355 px; test asserts the art is visible, loaded, and the title is not cut at 320 px. |
| 11 | Description says nothing about watching | Practice description is now "Decide who goes first, then watch how it plays out." (no test used the old text). |
| 12 | Backgrounded tab jumps to the end | Playback accumulates time in capped 250 ms frames; test blocks the main thread for 3 s and asserts the frame counter advances at most 8. |
| 13 | Focus dropped when a control disables | Previous/Next use aria-disabled (never the native attribute) so focus stays; test presses Enter until each end and asserts focus is retained. |
| 14 | Motion tests passed with the defects | The new checks measure the full rotated footprint (with between-frame blends), speed change, rotation change, rotation jerk, whole-pickup clearance before the learner moves, and caption-to-frame agreement; the v1 snapshot fixture proves the old data fails them. |
| 15 | Browser coverage gaps | Added: normal-speed play to the end; incorrect path on both scenes; both scenes at 320 px and desktop; offline relaunch for both scenes from fresh full navigations with loaded board and sprites; update from an installed release then offline walkthrough; full stored-progress record comparison. |

## Limitations

- iPhone results are emulation only; the physical-device production gate (#14) stays open, and the hosted iOS Simulator stays disabled.
- Local Windows runs of the full iPhone-profile suite have a known, pre-existing flakiness in unrelated timing-sensitive flows; the hosted runners are the source of truth. This run: see the PR.
- The neighboring hazard-layout fix (#149) is separate and untouched.

## Final validation by the senior engineer

Watching the replays repeatedly on `2115923` and checking narrow screens turned up five more items. The first four are fixed in the app or its checks; the last is a test fix with the app work tracked separately:

- Play or Replay could drop the learner to "This screen couldn't load" (2 of 16 repeat runs on desktop). The first animation frame's timestamp can predate the tap handler, so playback stepped back to frame -1. The clock now starts at the first frame's own timestamp and never runs backwards. The new browser test shifts every frame timestamp back; it fails on the old code and passes now.
- `tests/manual-artwork.test.mjs` failed on Windows checkouts because the recorded list was split on LF only. The list is now pinned to LF and the test accepts either ending.
- The step counter and button changes sat inside the feedback's live region and could be announced throughout playback. The walkthrough section now opts out; its caption still announces while the walkthrough is still.
- At 355 px and narrower, the Practice entry's title and description were drawn on top of the new picture, because narrow rows drop the icon column while this picture stays visible. The row now keeps a column for the picture, and the 320 px test measures the gap (it failed on the old layout).
- Hosted CI on `d7d01a8` failed one of 380 browser tests: an answer tap was lost because the original manual figure finished loading mid-tap and moved the buttons. `0.12.2` moves by the same 191 px, so this release did not introduce it. The affected tests now wait for the figure before tapping (252 of 252 repeats passed). Learners can still meet the shift on a slow first load; the app fix stays in #149.
