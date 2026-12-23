# v0.14.0 Practice Arcade

Record for [milestone 16](https://github.com/dthktttyfy-hub/Driving-study-guide/milestone/16), issues #158 to #167, built from `7727e4e` (v0.13.1) on branch `feat/158-167-practice-arcade`.

## What shipped

A new Practice entry, **Practice Arcade**, under a fourth group, **Just for fun**. It holds five sign games and five road scene games. It is optional, loaded only when opened, and it never writes study progress: points live in the game screen and are gone when you leave.

| Piece | Where |
|---|---|
| Arcade menu (lazy chunk) | `src/arcade/Arcade.tsx`, `src/features/arcade.meta.ts` |
| Game rules, no UI | `src/arcade/logic/*.ts` |
| Game screens | `src/arcade/games/*.tsx`, `src/arcade/shared.tsx` |
| Sign pools and lookalike groups | `src/arcade/sign-pools.ts` |
| Scene deck (12 existing scenes) | `src/arcade/scenes.ts` |

Existing sign meanings and three scene definitions moved to `src/study/` so the arcade and the current activities read the same text. `StoryArt` gained a `plain` option that leaves out the tap targets. No driving text was added: prompts, answers, outcomes, lessons and page citations are the ones already in the app. The two category descriptions paraphrase manual pages 33 and 35. Traveler names in Rescue Rally (Sam, Alex, Jo) are invented labels.

## Acceptance by issue

Unit tests are in `tests/arcade.test.mjs`. Browser tests are in `tests/browser/arcade.spec.ts` and run on desktop Chrome and an iPhone 13 WebKit profile. Each game test starts from Practice with a saved study record, plays to the finish, replays, exits both ways and checks the saved record is identical.

| Issue | Rule checked | Result |
|---|---|---|
| #158 Sign Bingo | Only the matching tile stamps; wrong pick keeps the clue; all 8 lines including both diagonals count once | Pass |
| #159 Odd Sign Out | Three of one category plus one outsider; every outsider slot; category split explained; lookalikes excluded | Pass |
| #160 Sign Detective | 3, 2, 1 stars by hint level, 0 on a miss; intact original shown at reveal | Pass |
| #161 Road Rule Sort | Mistake goes back to the pile; all six filed exactly once | Pass |
| #162 Signal Chain | Lengths 2 to 5; repeated signs; undo, clear, retry; perfect run | Pass |
| #163 Route Builder | Two of three stops in either order; no duplicate scenes; route map and stamps | Pass |
| #164 Prediction Duel | Handover hides prompts; tie, win, rematch with starter swapped; separate scores; each player gets prompts new to them for four matches | Pass |
| #165 Confidence Wager | Stake locks before answers open; double tap; bold loss floors at zero | Pass |
| #166 Rescue Rally | Miss unlocks a clue and re-queues; repeated misses; early stop; exactly three rescues | Pass |
| #167 Beat Your Ghost | Ghost revealed only after each decision; chart and table; tie, win, loss, reset | Pass |

Shared checks, all ten games:

| Check | How | Result |
|---|---|---|
| Fits 320px, controls do not move after input | Browser test measures every control before and after | Pass |
| Reduced motion | No animation left running on any game screen | Pass |
| Offline | Menu, sign images, a scene answer and its manual passage with the network off | Pass |
| Keyboard | Tab, Enter and Space play; focus lands on headings and feedback | Pass on both. WebKit only needed focus on the page before the first Tab |
| No speed rewards | No timers in any game | Pass |
| Study record unchanged | Full stored record compared after each game | Pass |

## Choices worth a second look

- Sign Bingo ends when all nine tiles are stamped; each line is celebrated once on the way.
- Odd Sign Out and Road Rule Sort use two categories only, warning (p. 33) and regulatory (p. 35). The fluorescent school and pedestrian signs are left out of Odd Sign Out because their color sets them apart.
- Sign Detective allows one guess per case.
- Prediction Duel gives each player one round of three prompts with a handover between them.
- Rescue Rally does not show the right answer after a miss, so the retry still means something.
- The Badlands finale scene is left out because its wording refers to an earlier trip.
- The ghost lasts while Beat Your Ghost stays open.

## Unchanged

`git diff 7727e4e -- public/manual src/curriculum` is empty: original artwork, figures, placements, evidence and questions are untouched. Exam, scoring and saved progress code is not modified. The entry bundle is 616.2 kB minified and 181.2 kB gzip, inside the 620 kB and 185 kB budget, with about 4 kB to spare. The arcade chunk is 32.3 kB (10.0 kB gzip) and is precached for offline use.

## Screenshots

Desktop (1280px) and phone (320px) captures are in [renders](renders/).

| Menu | Sign Bingo | Route Builder | Beat Your Ghost |
|---|---|---|---|
| ![Arcade menu on a phone](renders/menu-phone.jpg) | ![Bingo board with stamps](renders/bingo-phone.jpg) | ![Route map with two stops](renders/route-choose-phone.jpg) | ![Ghost result chart and table](renders/ghost-result-phone.jpg) |

## Senior review fixes

The review reproduced each of these on `8645edd` before fixing it. Each has a regression test.

| Found | Fix |
|---|---|
| Sign Detective could deal the answer twice, leaving two identical tiles. It happened in 1,605 of 5,000 simulated games | The three choices are always different signs |
| A double tap on a game, a Next button or a sort bin also acted on the next screen: it filed the next card, answered the next round or locked a stake | The second half of a double tap is dropped when the first half changed what is under the finger |
| The hint, stake, Undo and Clear buttons lost keyboard focus when they switched off | They stay focusable and report as disabled, like the walkthrough controls |
| The second rematch in Prediction Duel gave each player the same three prompts again | The players swap decks, so prompts stay new to each player for four matches |
| The keyboard test was skipped on the iPhone profile | It runs on both profiles |

## Not checked

No real phone or screen reader was used; phone results come from browser emulation.

## Test runs

- **Local checks:** audit, type check, lint, unit tests (253 of 253), content validation, manual placements, build and size pass.
- **Local browser suite:** 428 passed, 2 skipped, 10 iPhone profile tests timed out on a Windows machine at full CPU. All 10 passed when run one at a time.
- **First CI run:** 438 passed, 1 skipped, 1 failed. The failing test (`practice-variation.spec.ts`, memory cards, iPhone) is not part of this change. Its trace shows the request for the page got no response for 30 seconds, so no app code had run. It passed 10 of 10 repeats locally.
