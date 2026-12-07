# Practice-exam pool coverage map (v0.10.0)

The full practice exam and the ten section tests draw from one reviewed pool that covers every curriculum objective: all 267 concepts, each scored by its reserved `variant` scenario when it has one, and otherwise by its source-backed `practice` question. No objective is excluded, so there is no equivalent or reference-only exclusion to document. The mapping below is machine-checked by `tests/exam-generator.test.mjs`, which loads the shipped `content.json`, the placement inventory and the figure catalog, rebuilds the pool with the same `buildPool` helper the app uses, and re-runs the real generator against the real pool.

## Pool by printed section

| Section | Objectives | Reserved variant | Practice item | Section test length |
| --- | ---: | ---: | ---: | ---: |
| The Driver’s License | 21 | 20 | 1 | 10 |
| Be in Shape to Drive | 13 | 9 | 4 | 10 |
| Before You Drive | 21 | 13 | 8 | 10 |
| Basic Driving | 11 | 10 | 1 | 10 |
| Rules of the Road | 89 | 23 | 66 | 10 |
| General Driving | 36 | 17 | 19 | 10 |
| Safe Driving Tips | 22 | 16 | 6 | 10 |
| Emergency Situations and Avoiding Crashes | 15 | 12 | 3 | 10 |
| Sharing the Road | 28 | 14 | 14 | 10 |
| Special Driving Situations | 11 | 7 | 4 | 10 |
| **Total** | **267** | **141** | **126** | — |

The 141 reserved variants are the original bank behind fixed forms A–C; the other 126 objectives were previously taught and practised but never examined. Every section now fills a ten-question section test, so no section falls back to a shorter test.

## Composition rules (issue #115 / #116)

- A full simulation is exactly 25 unique objectives: two from each of the ten printed sections, plus five rotating slots in five distinct sections (the third-least-exposed candidate in the section with the least recent exposure).
- A section test samples `min(10, section pool)` distinct objectives from one section; the question count is shown before starting and on the section card.
- Both tests prefer the least-exposed objectives in a section next, tie-broken by curriculum order, so retakes cycle the pool before repeating a question. A fresh full exam after a submitted attempt is disjoint from the previous one until the pool cycles.
- The whole 267-objective pool appears in a full exam within 31 attempts. Dense sections set the pace (Rules of the Road offers 89 objectives at up to three slots per exam); section tests cycle a section in 9 attempts or fewer.
- The generator asserts the pool covers every section and 25 questions; a thin curriculum fails loudly (`The exam pool needs at least …`) instead of composing a short or unbalanced exam.
- `20/25` is the practice pass mark, described in the app as an app design choice; South Dakota confirms 80% for the operator knowledge test ([State FAQ](https://www.sd.gov/kb_view.do?sysparm_article=KB0043747)). The even two-per-section weighting is identified as an app design in the Test copy.

## Figure routing

Every one of the 141 instructional placements in `manual-placements.json` is routed through the item that scores it. 140 placements are shown by the exact exam item the placement names (practice or variant). The single audited equivalent is placement 31.2, the `equal-arrival` practice panel: the exam scores that objective with its reserved variant (figure `four-way-vertical`, placement 31.3), and the practice panel stays beside the lesson's practice item. The unit test asserts that exception list is exactly `['31.2']`, that the practice figure still resolves for the practice item, and that the variant figure resolves for the exam item. A dedicated test also proves a scored practice objective (`downhill-parking`) routes an unannotated figure with `question: true` beside the question, and the browser suite verifies the same figure appears in the live question and in the post-submit review.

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

- `tests/exam-generator.test.mjs` — the 267-objective map by section and kind, manual evidence and page citations, all 141 placements routed with the single audited equivalent, a scored figure-interpretation item, uniqueness, ten-section coverage, five rotating slots, rotation, the 31-attempt full-pool cycle, small-pool behaviour, explicit failure, level boundaries, rounding, recommendation ties and same-scope history comparison.
- `tests/exam-history.test.mjs` — summary shape, repeated submit, section counts reconcile, mixed practice/variant runs through submit and backup, v0.9.0 legacy partial history, damaged-summary and wrong-kind rejection, derived legacy breakdown.
- `tests/browser/exam-suite.spec.ts` — Test-tab start, exit/resume offline, 19/25 vs 20/25, immediate retake, section picker and deep links, keyboard start, replacement safeguard, same-section recommendation from the same hash, a scored practice figure in the question and review, history filters/trend/drill-down (lesson and game completions excluded), a failed save that keeps the finished attempt and succeeds on retry, offline legacy history, revised-question notice, a 30-attempt chart whose last bar stays inside the viewBox, and backup/restore.
- `tests/browser/exam.spec.ts`, `tests/browser/exam-coverage.spec.ts` — the fixed forms A–C keep their save/resume, figure routing and post-submit review.
