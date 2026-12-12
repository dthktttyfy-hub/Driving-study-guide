# Manual render checks (issue #140)

## What was verified

Every printed page (1–72) was read against `src/curriculum/manual-text.json`, the
pinned PDF and the rendered reader. The pages whose extracted reading order
could change a rule were rebuilt as structured data and verified cell by cell
against page renders (PyMuPDF, shipped reads in `renders/`):

| Page | Printed structure | Problem found at baseline | Verification |
| ---: | --- | --- | --- |
| 6 | Two-column document lists (identity, SSN, address) | Extraction interleaved the columns, so a document could appear under the wrong heading | Rebuilt as paired tables; verified against `renders/page-06.png`; `tests/manual-tables.test.mjs` locks the column pairs. |
| 13 | Registration chart, three month/initial column pairs | Extraction joined months and initials ambiguously | Rebuilt as a four-column table, each printed pair on its own row (January A,B · February C,D,E · March F,G,J · May H,I,O · June K,L · July M,N · August P,Q,R · September S · November T–Z); verified against `renders/page-13.png`. |
| 14 | Periods of suspension and conviction-to-points table | The value column drifted one row: First carried 6 months and the later row lost its duration | Rebuilt as two tables: First 60 days, Second 6 months, Subsequent 1 year; and the nine points rows 10, 8, 6, 6, 4, 4, 4, 3, 2; verified against `renders/page-14.png`. A fixture shifts the column and fails, even though every original word is still present. |
| 14 | "Points are assessed as follows:" lead-in | The line duplicated the table caption in the reader | The standalone line was removed; the table caption is the single printed lead-in. |
| 68 | Printed review, ten questions with option figures and the printed key | Must stay owned by the printed page | Questions and keys preserved verbatim; the coverage cross-check keeps each question tied to a taught concept; `tests/knowledge-check.test.mjs` pins the ten keys. |
| 31–36 | Image-only sign and traffic-device pages | Lettering is not in the PDF text layer | Crops stay beside their placements; image-only lettering is a labelled transcription (see `evidence-types.md`); page renders kept for the sign comparisons (`sign-renders.md`). |
| 50, 53, 61 | Flooded-road, passing and crosswalk passages used by games | No reading-order problem; used to verify Story clues | Clues quote the printed pages; rows in `games-review.md`. |

The remaining pages were reviewed and left as flowing text where the reading
order is unambiguous; only text that carries a rule, a table relationship or a
question stays structured. The reader emits the tables as accessible HTML
(`thead`/`tbody`, scope-marked headers) so a screen reader receives the same
label-value pairs as sighted readers, and the reader tests cover keyboard
order, deep links and offline reopening.

## Evidence

- `renders/page-06.png`, `renders/page-13.png`, `renders/page-14.png`,
  `renders/page-31.png`, `renders/page-33.png`, `renders/page-35.png`,
  `renders/page-36.png`, `renders/page-68.png` — rendered at 1.5× from the
  pinned PDF for this review.
- `tests/manual-tables.test.mjs` — pairs every p. 14 suspension and points row,
  the p. 13 chart and the p. 6 columns; fails on a row shift.
- `tests/manual.test.mjs`, reader tests — page structure and reading flow.
