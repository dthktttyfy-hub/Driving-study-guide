# Curriculum source and review

The sole instructional source is the supplied South Dakota Driver’s License Manual, revised November 2024 (the document labeled driver-license-manual-2025-english.pdf in the workspace). The dataset records the official attachment URL and file hash. The current DPS download matches the PDF in the project workspace byte for byte. Page references are printed manual page numbers, which match the PDF page numbers.

The coverage table lives in the dataset. Each concept belongs to one chapter, contains one teaching explanation, and has both a practice question and a separately worded recall prompt. The 75 exam concepts have an additional reserved scenario. A concept cited to page 2 covers the stopped emergency vehicle notice. In each question, the first stored option is the correct answer. The application shuffles its display order. Each practice form uses the variant for its 25 reserved concepts. The current question bank contains 117 concepts and 313 prompts. These are app-authored practice questions.

Licensing fees, document lists, renewal logistics, transplant donation, commercial and motorcycle licensing details, Office locations, charts intended for administrators, and general research statistics remain reference material. The graduated driver licensing pamphlet is outside the scored source.

## Manual passages and figures

Manual passages are bundled alongside the curriculum and keyed by stable concept ID. A practice prompt, its recall counterpart, an exam variant and activity prompts can share the same passage when they assess the same rule. Manual passages contain the printed words that support the answer, including relevant conditions and exceptions. The page links use the PDF's printed and physical page numbers.

After an answer, **Read the manual passage** opens the quotation, section, page, and edition. Exam reviews reveal these passages after submission. Sign matching and memory reveal sources for matched pairs. The passages and diagrams are included in the offline build.

The figure catalog records each crop's printed page and an accessible visual description. The PNG files contain cropped renderings from the supplied official PDF. A shared figure can point to the same PNG from more than one concept. Images containing annotations that explain the answer appear only in review. Animated and hotspot activities retain their interactive scenario and show the corresponding source figure in the answer review when the manual supplies one. The selected text and figures are included as attributed excerpts from the provided source for study and review. Confirm redistribution permissions for a public release.

## Updating the manual

Confirm the supplied file hash. Compare the revised manual with the previous edition, keeping stable concept IDs. Update page references and the source edition. Increase a concept’s revision only when its teaching meaning changes. Add new concepts and retain distinct, balanced exam forms. Rerun content validation and review every changed lesson, option, illustration, and scenario against the manual. The structural validator checks mapping and integrity. A release review checks accuracy and remaining coverage gaps against the manual section by section.

## Recall wording review (issue #31)

Reviewed all 113 recall prompts with their three reused practice options for wording and polarity, and verified the changed concepts against the supplied manual. Alcohol’s negative question reversed the yes/no meaning; the corrected prompt and all three shared options now state the impairment claim directly (p. 20). The winter cruise-control recall prompt now asks a direct yes/no question to match its options (p. 67). The other yes/no option sets—medications, motorcycle lane sharing, and shoulder passing—retain the same polarity in practice and recall. No other polarity reversals were found. These wording edits preserve the correct answer index and teaching meaning, so concept revisions and saved progress remain valid.
