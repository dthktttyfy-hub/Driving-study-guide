# Curriculum source and review

The sole instructional source is the supplied South Dakota Driver’s License Manual, revised November 2024 (the document labeled driver-license-manual-2025-english.pdf in the workspace). The dataset records the official attachment URL and file hash. The current DPS download matches the PDF in the project workspace byte for byte. Page references are printed manual page numbers, which match the PDF page numbers.

The coverage table lives in the dataset. Each concept belongs to one chapter, contains one teaching explanation, and has both a practice question and a separately worded recall prompt. The 75 exam concepts have an additional reserved scenario. A concept cited to page 2 covers the stopped emergency vehicle notice. In each question, the first stored option is the correct answer. The application shuffles its display order. Each practice form uses the variant for its 25 reserved concepts. The current question bank contains 189 concepts and 519 prompts. These are app-authored practice questions.

The three practice forms are balanced so that every objective the manual tests in its printed review (p. 68) is exercised in exam conditions; the mapping and the reasoning live in [the exam coverage map](reviews/milestone-10/exam-coverage-map.md).

Licensing fees, document lists, renewal logistics, transplant donation, commercial and motorcycle licensing details, Office locations, charts intended for administrators, and general research statistics remain reference material. The graduated driver licensing pamphlet is outside the scored source.

## Manual passages and figures

Manual passages are bundled alongside the curriculum and keyed by stable concept ID. A practice prompt, its recall counterpart, an exam variant and activity prompts can share the same passage when they assess the same rule. Manual passages contain the printed words that support the answer, including relevant conditions and exceptions. The page links use the PDF's printed and physical page numbers.

After an answer, **Read the manual passage** opens the quotation, section, page, and edition. Exam reviews reveal these passages after submission. Sign matching and memory reveal sources for matched pairs. The passages and diagrams are included in the offline build.

The figure catalog records each crop's printed page and an accessible visual description. The PNG files contain cropped renderings from the supplied official PDF. A shared figure can point to the same PNG from more than one concept. Images containing annotations that explain the answer appear during teaching and answer review; a figure carrying `"question": true` is also shown beside its question when that question is an application of the figure rather than a lookup of its labels. The options for practice and exam questions appear with unannotated figures and, for the flag, with the application figure. Challenge and lesson scenes now present the manual's own crop for every maneuver the manual illustrates, on first presentation and in review: the four-way stop (p. 31), the roundabout entry (p. 39), the crosswalk markings (p. 37) and the school bus procedure (p. 43). An app-drawn scene remains only where a review of the printed pages found no depiction of the subject, and each remaining scene is listed with the pages checked in [the milestone scene inventory](reviews/milestone-10/scene-inventory.md). The selected text and figures are included as attributed excerpts from the provided source for study and review. Confirm redistribution permissions for a public release.

## Instructional illustrations (issue #72)

A teaching card now shows its figure beside the passage it explains, before any question is asked: the Yield card shows the manual's inverted triangle, and the mirror, seatbelt, child-seat, hand-position, backing, passing and work-zone cards show the manual's own photographs and diagrams. The same figure appears with the group check's question and again in the answer review, where it is captioned with its printed page.

Nine new crops come from embedded images in the pinned PDF. Each catalog entry records the printed page, the crop box in PDF points (`crop`), an accessible description that names what the picture shows without giving the answer away, and a JPEG rendering: photographs stay photographs, so `format: "jpeg"` selects `.jpg` in `ManualFigure` and the validator checks the matching magic bytes. Crops are rendered with PyMuPDF from the pinned file:

```sh
pymupdf page.get_pixmap(clip=Rect(x, y, x + w, y + h), dpi=width / (w / 72)).save(path, jpg_quality=72)
```

The nine additions total 225 KB, against 732 KB for the earlier 29 PNG crops. Figures are part of the offline build, and a browser test loads an illustrated lesson with the network disabled on the iPhone profile.

## Manual placement inventory (issues #109–#113)

Every image the pinned manual prints is tracked in src/curriculum/manual-placements.json: 147 placements, of which 141 are instructional and six are reference only. Each instructional row names the crop, the lesson that teaches it and the scored item that shows the crop before the answer; each reference row records why the picture carries no driving decision. src/curriculum/manual-figures.json keys the figure catalog by figure id and points every crop back at its placement, so a concept can show several figures and a question can select the figure its item is scored on. scripts/verify-manual-placements.mjs recounts the image draws from the PDF bytes in CI, and scripts/regenerate-manual-placements.py re-renders the crops from the pinned file. Every row is classified in [the source-to-question assessment audit](reviews/milestone-11/assessment-audit.md): split panels (the five work-zone signs, the three marking diagrams, the sight-distance diagram, the two large-vehicle pictures, the tractor and buggy signs and the no-left-turn sign) carry their own figure-interpreting items, shared items carry a written equivalent rationale, and existing v0.8.1 items stay untouched so saved progress keeps working. The full reconciliation and the source-vs-app checks live in [the milestone coverage report](reviews/milestone-11/placement-inventory.md) and [the source comparison](reviews/milestone-11/source-comparison.md).

## Reading the full manual (issue #74)

Learn opens with **Read the full manual**, available before any lesson starts. The entry routes to `#learn/manual`, which offers the complete pinned edition three ways: **Open the PDF**, **Download the PDF** (so an iPhone learner can keep it in Files and open it in Books), and the state's own download. The PDF ships in `public/manual/` and the test suite confirms its SHA-256 equals the hash pinned in the curriculum, so the app never presents a different edition than the lessons cite.

The same screen reads the manual inside the app by printed page, using `src/curriculum/manual-text.json`: the extracted text of all 72 printed pages, keyed by printed page number, with the chapter label taken from the table of contents. The pinned PDF has 72 physical pages; an earlier extraction carried a spurious empty 73rd entry, and old `#learn/manual/73` links now resolve to the last real page, 72. Printed pages 1 and 17 carry no text layer in the PDF, and pages 33 and 68 depend on printed figures (the warning-sign list and the Test Your Knowledge signs); for those four pages the reader embeds the original page image above the selectable text, with descriptive alt text. Open the PDF opens at the page being read where the viewer supports destinations.

Leaving a lesson to read the manual does not lose work. The active activity stays in saved progress; the reader offers **Resume your activity** and Today continues to show the paused run. The page-specific citation links in answer feedback are unchanged.

The extracted page text is precached with the rest of the app, so the in-app reader works offline. The PDF itself is deliberately excluded from the precache (`scripts/build-pwa.mjs`) to keep the install small; it opens from the network or the learner's Files copy. The service worker leaves PDF requests to the browser, including the byte-range requests used by PDF viewers. Regenerate the text after a manual update with `pymupdf`/`pdftotext` against the new PDF, then rerun `npm test`, which checks page coverage, chapter labels, and the file hash.

## Updating the manual

Confirm the supplied file hash. Compare the revised manual with the previous edition, keeping stable concept IDs. Update page references and the source edition. Increase a concept’s revision only when its teaching meaning changes. Add new concepts and retain distinct, balanced exam forms. Rerun content validation and review every changed lesson, option, illustration, and scenario against the manual. The structural validator checks mapping and integrity. A release review checks accuracy and remaining coverage gaps against the manual section by section.

## Recall wording review (issue #31)

Reviewed all 113 recall prompts with their three reused practice options for wording and polarity, and verified the changed concepts against the supplied manual. Alcohol’s negative question reversed the yes/no meaning; the corrected prompt and all three shared options now state the impairment claim directly (p. 20). The winter cruise-control recall prompt now asks a direct yes/no question to match its options (p. 67). The other yes/no option sets—medications, motorcycle lane sharing, and shoulder passing—retain the same polarity in practice and recall. No other polarity reversals were found. These wording edits preserve the correct answer index and teaching meaning, so concept revisions and saved progress remain valid.
