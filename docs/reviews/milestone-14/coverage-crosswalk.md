# Milestone 14 curriculum crosswalk (issues #135–#142)

Audited release: v0.11.0, `main` at `59fd829`. Source: the pinned South Dakota
Driver’s License Manual, Revised November 2024 (`driver-license-manual-2025-english.pdf`,
SHA-256 `bd7897cddb86a4956d579c1c3b38664437a8fe3c126815496eae4ab6abc440ea`),
byte-identical to the DPS download. Every printed page, 1–72, and all ten
instructional chapters were read, including front matter p. 2 and the printed
review p. 68. Current-law checks use the South Dakota Codified Laws and DPS
knowledge articles, dated in the app beside the printed passage.

## Method

- **Source to app.** Each distinct, actionable objective the manual prints was
  mapped to the lesson, scored item(s) and any game that carries it.
- **App to source.** Each shipped lesson, question, option set, feedback line and
  game decision was traced back to a printed page and, where the edition is
  incomplete or contradicted, to a current primary source.
- **Adjudication.** Every entry is *directly supported*, *corrected*, a *source
  conflict with a dated resolution*, or *reference-only with a rationale*.
- **Evidence types.** Manual passages are typed: a plain string is a printed
  quotation and is checked against **the page its passage cites**; a
  `transcription` is sign or figure lettering that is not in the PDF text layer;
  an `explanation` is an app-authored summary. `src/curriculum/manual-source.txt`
  carries one marker per printed page and is regenerated from the pinned PDF by
  `scripts/extract-manual-text.py`; both the PDF hash and the derivative hash are
  enforced. Counts and the disposition of the pre-fix scan are in
  [evidence-types.md](evidence-types.md).

## Baseline versus final coverage

| Measure | Baseline (v0.11.0) | Final (v0.12.0) |
| --- | --- | --- |
| Concepts / objectives | 267 | 273 |
| Distinct prompts | 675 | 694 |
| Printed subsections with a lesson | 62 of 63 | 62 of 63 |
| Printed subsections reference-only | 1 | 1 |
| Figure catalog entries | 143 | 144 |
| Evidence excerpts | 464 untyped | 464 quotations verified on their cited page, 6 transcriptions, 4 explanations |

The reverse direction is what the audit added: objectives that existed as a
printed rule but had no scored decision.

## Confirmed starting gaps and disposition

| Page(s) | Gap | Disposition |
| --- | --- | --- |
| 14 | Accumulated-points thresholds and rolling windows | **Corrected/added**: new objective `points-thresholds` keys 15 in 12 months and 22 in 24 months (SDCL 32-12-49.2). |
| 20 | Meaning of implied consent | **Added**: new objective `implied-consent` teaches advance consent to a lawfully requested BAC test and the refusal consequence. |
| 46, 62 | Bicycle clearance assessed only above 35 mph | **Corrected**: `bicycle-gap` now tests exactly 35 mph (3 ft) and the higher-speed case (6 ft), and teaches the permitted partial crossing. |
| 50, 54 | Flooded road versus a puddle | **Added/corrected**: new objective `flooded-road`; the puddle/`hydroplaning` and badlands-wet game outcomes no longer promise grip. |
| 57–58 | Engine power loss versus stuck accelerator and brake failure | **Added**: new objective `engine-power-loss` keys the undisputed recovery (steady braking, restart, raise hood and call for help). The manual’s engine-off-first order is not presented as universal. |
| 67 | Postponing travel and closed roads | **Added**: new objective `postpone-travel` teaches staying home and the closed-road warning. |

## Corrected scoring and content (issues #135–#138, #141)

- **School buses (#135).** `school-bus`, `school-bus-barrier` and the new
  `school-bus-amber` apply SDCL 32-32-6 as amended in 2025: same-direction
  traffic always stops for red lights; oncoming traffic is released **only** on
  a highway with two or more lanes of travel in each direction. A physical
  barrier, median or painted centerline does not release oncoming traffic, and
  a center turn lane is not a travel lane. The stopped vehicle stays at least
  15 feet from the bus, and amber lights mean 15 mph or less on roads with
  fewer than two lanes each way (and for same-direction traffic on 2+ lanes).
  Five graded cases are scored: same-direction red; opposite-direction red on
  an ordinary two-lane road (the barrier case); opposite-direction red on a
  four-lane undivided road; the center-turn-lane road; and amber at 15 mph.
  The barrier recall now asks for the lane-count rule. Emergency vehicles use
  SDCL 32-31-6 (audible **or** visual signal, stop clear of intersections) and
  SDCL 32-31-6.1 (stopped or shoulder vehicles, 300 feet, amber/yellow/blue,
  low-posted-speed case).
- **Licensing (#136).** `permit-adult` separates daytime supervision from the
  parent/guardian requirement at night (SDCL 32-12-11). `restricted-passengers`
  adds the one-passenger limit after six months (SDCL 32-12-12.5).
  `renewal-five-year-term` keys the knowledge test at 31 or more days expired
  (SDCL 32-12-42). `revocation-reinstatement-tests` keys the published
  $75–$225 DPS range. `minor-suspension-30-days` names a *first* conviction.
- **Signs (#137).** The added-lane crop joins from the left; the one-way arrow
  points right; the p. 35 no-parking sign carries the words NO PARKING and is a
  separate crop from the p. 43 slashed P; the rest-area sign reads REST AREA
  1 MILE; one speed sign shows a maximum and a minimum; the flagger paddles are
  octagonal, SLOW left and STOP right; Fines Double keys speeding while workers
  are present (SDCL 32-25-19.1); the four-second diagram keys following distance,
  not the look-ahead.
- **Scored scenarios (#138).** Recall prompts that reused practice options now
  carry their own responsive option set (incline-gap, blocked-view-creep,
  under-five-restraint, yield-first-arrival, u-turn-limits, work-zone-orange,
  signal-distance). The U-turn 500-foot limit is scoped to an undivided highway
  at a curve or grade crest, with the divided-highway crossover exception.
  The hybrid-beacon practice names a steady red and its variant a steady yellow,
  so the keyed action matches the displayed phase. Knowledge-check Q1 keeps
  the printed wording and key and drops the invented “first”.
- **Games (#141).** `badlands-wet` and the Hazard Hunt water hotspot distinguish
  a shallow puddle from a flooded roadway; `library-junction` establishes the
  third car’s arrival time; `library-backup` rewards the pre-entry check (p. 30);
  the Intersection Decisions stem asks the decision instead of naming it.
- **Follow-up wording (#144).** The `school-bus` evidence card keeps the
  printed p. 43 quotation and its own dated SDCL 32-32-6 clarification now
  states the lane-count rule: drivers approaching the stopped bus from behind
  stop when its red lights are flashing, oncoming traffic is excused only on a
  highway with two or more lanes of travel in each direction, and a physical
  barrier alone does not create the exception (plus the 15-foot distance and
  the turn-lane exclusion). The `added-lane-sign`
  recall prompt describes a new travel lane beginning on the left and
  continuing beside your lane (p. 33) instead of saying it "joins"; the key,
  distractors, artwork, IDs and concept revision are unchanged. Rendered views:
  [added-lane recall](renders/issue-144-added-lane-recall.png) (iPhone) and
  [school-bus evidence card](renders/issue-144-school-bus-card.png) (desktop).
  **Qualification (#146).** The same-direction duty now names the red signal in
  the same sentence ("must stop when its red lights are flashing") so the card
  cannot be read as an unconditional stop, which the amber case scores
  differently.

## Source conflicts and dated resolutions

| Conflict | Resolution |
| --- | --- |
| Printed manual: reinstatement fee $50–$225 (p. 12) | Current DPS fee schedule is **$75–$225**; the app shows the printed passage and a dated DPS source. |
| Printed manual: “expired” license needs a knowledge test (p. 12) | SDCL 32-12-42 and DPS set the threshold at **31 or more days**; the app keys that boundary and shows the statute. |
| Printed manual: school-bus stop turns only on a “physical barrier” (p. 43) | SDCL 32-32-6 (as amended in 2025) releases oncoming traffic **only** on a highway with two or more lanes each direction; no barrier exception exists. The app keeps the printed p. 43 quotation with a dated statutory clarification and keys the lane count. |
| Printed manual: engine-off-first for a stuck accelerator / power failure (p. 58) | Other official driver guidance orders the steps differently. The app keeps the printed passage but scores the undisputed objective (steady braking, restart, raise hood and call for help). |
| Printed manual: four-second “sight distance” label (p. 51) | The surrounding text defines a **following distance**; the app keys following distance and keeps the 20-to-30-second look-ahead separate. |

## Reference-only material (specific reason)

Licensing fees and logistics, document lists, transplant-donation details,
commercial and motorcycle licensing, office locations, administrator charts and
general statistics stay reference-only: they carry no driving decision the exam
scores. The one reference-only printed subsection is “About this Manual” (p. 5).
The printed review p. 68 keeps its original wording and its ten printed keys; the
app cross-checks each question against a taught concept without rewriting it.

## Detailed evidence documents

The tables the review requires live beside this summary:

- [page-by-page-coverage.md](page-by-page-coverage.md) — every printed page to
  its objectives, lessons, scored items and games, plus the reverse mapping
  from each item to its source page and passages (#142).
- [scored-items.md](scored-items.md) — each corrected item's key, every
  distractor's fault, page and affected modes (#138, plus #135–#136 scoring).
- [games-review.md](games-review.md) — per-scene and per-pair game decisions
  with page, cue, expected action and outcomes (#141).
- [sign-decks.md](sign-decks.md) — the recognition decks, matching, flashcards
  and memory pairs with their keyed actions (#137, #141).
- [evidence-types.md](evidence-types.md) — counts by evidence type, the
  checked text derivative and hashes, and the disposition of all 22 flagged
  entries (#139).
- [manual-render-checks.md](manual-render-checks.md) — problematic printed
  pages and how each was verified against its render (#140).
- [sign-renders.md](sign-renders.md) — crop-versus-print composites for every
  corrected sign (#137).
- `renders/` — the rendered page and composite images referenced above.

## Known limitations and follow-ups

- The p. 6 document lists and the p. 13 registration chart are now presented as
  accessible tables; other two-column printed pages were reviewed and left as
  flowing text where the reading order is unambiguous.
- `src/curriculum/manual-source.txt` is regenerated by
  `scripts/extract-manual-text.py` (PyMuPDF, one marker per printed page). The
  pinned PDF hash (`content.json#source.sha256`) and the derivative hash
  (`content.json#source.textSha256`) are asserted by the validator and the
  evidence tests before any quotation is trusted, and every quotation is
  checked against the page its own passage cites.
- The hosted iOS Simulator stays disabled per the owner; physical-iPhone
  production checks remain in issue #14.
