# v0.3.0 milestone — audit trail

Repository: `dthktttyfy-hub/Driving-study-guide` (local `C:/Users/pullm/code/personal/Driving-study-guide`).
Milestone: **v0.3.0 — Manual-aligned curriculum**, issues #74, #77, #73, #72, #78, #79, #80, #81.

## Source verification (issue #74)

The pinned source is the English South Dakota Driver's License Manual, revised November 2024.

| Check | Result |
| --- | --- |
| Download URL | `https://www.sd.gov/sys_attachment.do?sys_id=d8e0b08e47bd0390a497127ba26d4348` |
| Downloaded bytes | 2,392,336 |
| SHA-256 | `bd7897cddb86a4956d579c1c3b38664437a8fe3c126815496eae4ab6abc440ea` |
| Matches `content.json` `source.sha256` | yes, byte for byte |
| Pages | 73 PDF pages; printed pages 2–68 carry instruction, 3–4 are the contents, 68 is Test Your Knowledge |

The full text was extracted (`pdftotext -layout`) and stored page by page in `src/curriculum/manual-text.json`, so every later expansion in this milestone quotes the pinned edition rather than an older recollection of it. Printed pages 1 (cover) and 17 have no text layer in the PDF; both are documented in the reader and the test suite.

## Branch model

The eight issues all edit the same curriculum dataset, so the branches are **stacked** in dependency order. Each branch contains one issue, and the integration branch merges them in stack order, which keeps every merge conflict-free without rewriting history:

```
main
 └─ issue-74-manual-pdf
     └─ issue-77-outline
         └─ issue-73-lesson-groups
             └─ issue-72-illustrations
                 └─ issue-78-expand-rules
                     └─ issue-79-expand-basics
                         └─ issue-80-expand-advanced
                             └─ issue-81-coverage
                                 └─ v0.3.0-integration (merges all eight)
```

## Issue #74 — Open and read the full South Dakota Driver License Manual PDF

- Branch: `issue-74-manual-pdf`
- Changes: bundled `public/manual/driver-license-manual-2025-english.pdf`; new `src/curriculum/manual-text.json` (per-page text); new `src/study/ManualReader.tsx` and `src/study/manual.ts`; `Learn` entry point; `#learn/manual` route in `App.tsx`; reader styles; PDF excluded from the service-worker precache; `validate-content.mjs` asserts the shipped PDF.
- Tests added: `tests/manual.test.mjs` (hash, page coverage, chapter labels, clamping), `tests/browser/manual-reader.spec.ts` (entry point, PDF served as `application/pdf`, page navigation, resume, offline page text).
- Test result: PASS.
- CI status: pending until the integration branch is pushed.
- Notes: pages 1 and 17 are image-only in the PDF. The in-app text is offline; the PDF is fetched on demand to keep the install small. Redistribution permission for the public release is still an open release-review item (see `docs/curriculum.md`).
