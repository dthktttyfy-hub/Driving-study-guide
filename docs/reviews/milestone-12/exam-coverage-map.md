# Practice-exam pool coverage map (v0.10.0)

The full practice exam and the ten section tests draw from one reviewed pool covering all 267 curriculum objectives. It uses a reserved scenario when available, with six source-backed practice questions preferred for assessing their figures. The other 126 practice questions cover objectives without a reserved scenario. The generator tests check the mapping against the shipped curriculum, placement inventory and figure catalog.

## Pool by printed section

| Section | Objectives | Reserved variant | Practice item | Section test length |
| --- | ---: | ---: | ---: | ---: |
| The Driver’s License | 21 | 20 | 1 | 10 |
| Be in Shape to Drive | 13 | 9 | 4 | 10 |
| Before You Drive | 21 | 13 | 8 | 10 |
| Basic Driving | 11 | 10 | 1 | 10 |
| Rules of the Road | 89 | 18 | 71 | 10 |
| General Driving | 36 | 17 | 19 | 10 |
| Safe Driving Tips | 22 | 16 | 6 | 10 |
| Emergency Situations and Avoiding Crashes | 15 | 12 | 3 | 10 |
| Sharing the Road | 28 | 14 | 14 | 10 |
| Special Driving Situations | 11 | 6 | 5 | 10 |
| **Total** | **267** | **135** | **132** | — |

The fixed forms A–C continue to use their original 75 reserved scenarios. The rotating pool uses the visual practice items for the crossroad, railroad advance warning, divided-highway begins, chevron, guide signs and headlight distance. Each section has enough objectives to fill a ten-question section test.

## Composition rules (issue #115 / #116)

- A full simulation is exactly 25 unique objectives: two from each of the ten printed sections, plus five rotating slots in five distinct sections (the third-least-exposed candidate in the section with the least recent exposure).
- A section test samples `min(10, section pool)` distinct objectives from one section; the question count is shown before starting and on the section card.
- Both tests prefer the least-exposed objectives within each section, with ties broken by curriculum order. Smaller sections can repeat questions while larger sections still have unseen objectives.
- Starting with no exam history, all 267 objectives appear across 31 full attempts. Rules of the Road has the largest pool, with 89 objectives and at most three slots per full exam. A section test cycles its own pool in nine attempts or fewer.
- The generator asserts the pool covers every section and 25 questions; a thin curriculum fails loudly (`The exam pool needs at least …`) instead of composing a short or unbalanced exam.
- `20/25` is the practice pass mark, described in the app as an app design choice; South Dakota confirms 80% for the operator knowledge test ([State FAQ](https://www.sd.gov/kb_view.do?sysparm_article=KB0043747)). The even two-per-section weighting is identified as an app design in the Test copy.

## Figure routing

Of the 141 instructional placements in `manual-placements.json`, 138 have a renderable figure in the rotating exam. Placement 31.2 remains beside its practice item. The rotating exam assesses the same four-way-stop objective with the vertical diagram from 31.3. The exact page 68 layouts for 68.1 and 68.2 remain in the scored **Test Your Knowledge** review. The rotating exam assesses divided-highway and chevron recognition using the corresponding page 33 sign figures. Tests check these three exceptions and confirm that the downhill-parking figure appears beside the scored question and in the answer review.

## Scoring, levels and recommendations (issue #117)

| Level | Unrounded fraction |
| --- | --- |
| Explorer | below 60% |
| Building Skills | 60% to below 80% |
| Proficient | 80% to below 100% |
| Master | 100% |

- Levels and thresholds use the exact `score / total` fraction, so a 2/3 section result is Building Skills while the displayed percent still rounds to one decimal.
- Each stored summary records the `levelPolicy` it was scored under; raising a band threshold later must bump the policy so old attempts keep their historical label.
- Recommendations rank sections with mistakes by lowest exact accuracy, then most misses, then printed curriculum order, and cap at three. Each row shows the section’s `correct / asked` sample size and links to `#test/exams/section/<id>`. The results screen opens its own section’s recommendation even when the hash already points there, where a hashchange would never fire.
- A perfect attempt acknowledges complete accuracy and offers another full exam.

## Durable history and migration (issue #118)

- `submitExam` writes one immutable summary per submission: run id, timestamp, mode, `scope` (`full` / `section`), `section`, the per-section `correct / total` map, the score and the `levelPolicy`. Re-submitting the same run is a no-op, and a paused exam keeps its exact items, item kinds, section map, figure routing and shuffled choice order because the options are re-derived from the stored run id.
- The results and history resolve the scored item by the stored `kind`, so a practice-scored objective reviews the practice question and its figure, not a variant it never had.
- Fixed forms A–C keep the v0.9.0 completion shape (`form`, `total: 25`, variant items) and remain readable; their section breakdown is rebuilt from the saved answers when the summary has no stored counts, and the review says explicitly when a revised question’s historical detail is unavailable.
- `backup.ts` validates both shapes plus legacy data: a completion is either a legacy form, a 25-question `full` summary, or a `section` summary of at most ten questions, with section counts that reconcile to the score. Exam attempts and generated runs accept the reserved variant or the practice item; fixed-form runs stay variant-only. `tests/exam-history.test.mjs` covers the round trip, mixed practice/variant runs, the v0.9.0 fixture with partial history, damaged summaries, out-of-range answers and a paused run that cannot be reconstructed.
- The Test tab history contains only scored exam attempts; lesson, quiz and game completions never appear. It shows a chronological table, latest, personal best and the percentage-point change against the preceding comparable attempt — the same scope, the same section for a section test, or the same form for a legacy form — with filters for full exams, individual sections and legacy forms. A save with no earlier comparable attempt reads “First attempt” instead of comparing across scopes, and the chart widens its viewBox so a long history never clips the last bars.

## Evidence

- `tests/exam-generator.test.mjs` — the 267-objective map by section and kind, manual evidence and page citations, figure routing and equivalents, a scored figure-interpretation item, uniqueness, ten-section coverage, five rotating slots, rotation, the 31-attempt full-pool cycle, small-pool behaviour, explicit failure, level boundaries, rounding, recommendation ties and same-scope history comparison.
- `tests/exam-history.test.mjs` — summary shape, repeated submit, section counts reconcile, mixed practice/variant runs through submit and backup, v0.9.0 legacy partial history, damaged-summary and wrong-kind rejection, derived legacy breakdown.
- `tests/browser/exam-suite.spec.ts` — Test-tab start, exit/resume offline, 19/25 vs 20/25, immediate retake, section picker and deep links, keyboard start, replacement safeguard, same-section recommendation from the same hash, a scored practice figure in the question and review, history filters/trend/drill-down (lesson and game completions excluded), a failed save that keeps the finished attempt and succeeds on retry, offline legacy history, revised-question notice, a 30-attempt chart whose last bar stays inside the viewBox, and backup/restore.
- `tests/browser/exam.spec.ts`, `tests/browser/exam-coverage.spec.ts` — the fixed forms A–C keep their save/resume, figure routing and post-submit review.
