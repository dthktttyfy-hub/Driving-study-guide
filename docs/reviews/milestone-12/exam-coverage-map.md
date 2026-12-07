# Practice-exam pool coverage map (v0.10.0)

The full practice exam and the ten section tests draw from one reviewed pool: every concept whose `variant` question is reserved for exam conditions. The pool is fixed content, so the generator cannot invent a question, a figure or a manual citation at run time. The mapping below is enforced by `tests/exam-generator.test.mjs`, which loads the shipped `content.json` and manual evidence, and re-runs the real generator against the real pool.

## Pool by printed section

| Section | Pool questions | Two per full exam | Section test length |
| --- | ---: | ---: | ---: |
| The Driver’s License | 20 | 2 (+ rotating slots) | 10 |
| Be in Shape to Drive | 9 | 2 (+ rotating slots) | 9 |
| Before You Drive | 13 | 2 (+ rotating slots) | 10 |
| Basic Driving | 10 | 2 (+ rotating slots) | 10 |
| Rules of the Road | 23 | 2 (+ rotating slots) | 10 |
| General Driving | 17 | 2 (+ rotating slots) | 10 |
| Safe Driving Tips | 16 | 2 (+ rotating slots) | 10 |
| Emergency Situations and Avoiding Crashes | 12 | 2 (+ rotating slots) | 10 |
| Sharing the Road | 14 | 2 (+ rotating slots) | 10 |
| Special Driving Situations | 7 | 2 (+ rotating slots) | 7 |
| **Total** | **141** | **25** | — |

Every section offers at least two questions, so no content gap was filled for this milestone. The pool is the same reviewed bank behind the fixed forms A–C (75 of the 141 concepts); the remaining 66 concepts keep their instruction, practice and recall items and now also carry a reserved exam scenario.

## Composition rules (issue #115 / #116)

- A full simulation is exactly 25 unique objectives: two from each of the ten printed sections, plus five rotating slots in five distinct sections (the third-least-exposed candidate in the section with the least recent exposure).
- A section test samples `min(10, section pool)` distinct objectives from one section; the question count is shown before starting and on the section card.
- Both tests prefer the least-exposed objectives in a section next, tie-broken by curriculum order, so retakes cycle the pool before repeating a question. A fresh full exam after a submitted attempt is disjoint from the previous one until the pool cycles.
- The generator asserts the pool covers every section and 25 questions; a thin curriculum fails loudly (`The exam pool needs at least …`) instead of composing a short or unbalanced exam.
- `20/25` is the practice pass mark, described in the app as an app design choice; South Dakota confirms 80% for the operator knowledge test ([State FAQ](https://www.sd.gov/kb_view.do?sysparm_article=KB0043747)). The even two-per-section weighting is identified as an app design in the Test copy.

## Scoring, levels and recommendations (issue #117)

| Level | Unrounded fraction |
| --- | --- |
| Explorer | below 60% |
| Building Skills | 60% to below 80% |
| Proficient | 80% to below 100% |
| Master | 100% |

- Levels and thresholds use the exact `score / total` fraction, so a 2/3 section result is Building Skills while the displayed percent still rounds to one decimal.
- Each stored summary records the `levelPolicy` it was scored under; raising a band threshold later must bump the policy so old attempts keep their historical label.
- Recommendations rank sections with mistakes by lowest exact accuracy, then most misses, then printed curriculum order, and cap at three. Each row shows the section’s `correct / asked` sample size and links to `#test/exams/section/<id>`.
- A perfect attempt acknowledges complete accuracy and offers another full exam.

## Durable history and migration (issue #118)

- `submitExam` writes one immutable summary per submission: run id, timestamp, mode, `scope` (`full` / `section`), `section`, the per-section `correct / total` map, the score and the `levelPolicy`. Re-submitting the same run is a no-op, and a paused exam keeps its exact items, section map, figure routing and shuffled choice order because the options are re-derived from the stored run id.
- Fixed forms A–C keep the v0.9.0 completion shape (`form`, `total: 25`) and remain readable; their section breakdown is rebuilt from the saved answers when the summary has no stored counts, and the review says explicitly when a revised question’s historical detail is unavailable.
- `backup.ts` validates both shapes plus legacy data: a completion is either a legacy form, a 25-question `full` summary, or a `section` summary of at most ten questions, with section counts that reconcile to the score. `tests/exam-history.test.mjs` covers the round trip, the v0.9.0 fixture, damaged summaries and a paused run that cannot be reconstructed.
- The Test tab shows a chronological table, latest, personal best and the percentage-point change against the preceding comparable attempt, with filters for full exams, individual sections and legacy forms.

## Evidence

- `tests/exam-generator.test.mjs` — pool structure, manual evidence and page citations, uniqueness, ten-section coverage, five rotating slots, rotation across retakes, small-pool behaviour, explicit failure, level boundaries, rounding, ties and history comparison.
- `tests/exam-history.test.mjs` — summary shape, repeated submit, section counts reconcile, backup round trip, v0.9.0 legacy fixture, damaged-summary rejection, derived legacy breakdown.
- `tests/browser/exam-suite.spec.ts` — Test-tab start, exit/resume offline, 19/25 vs 20/25, immediate retake, section picker and deep links, keyboard start, replacement safeguard, history filters/trend/drill-down, revised-question notice, long history and backup/restore.
- `tests/browser/exam.spec.ts`, `tests/browser/exam-coverage.spec.ts` — the fixed forms A–C keep their save/resume, figure routing and post-submit review.
