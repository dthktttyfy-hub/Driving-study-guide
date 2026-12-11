# Evidence types, quote checking and the 22 flagged entries (issue #139)

## How a claim is labelled

`manual-evidence.json` renders under every lesson, scored correction and answer
review through `src/study/ManualSource.tsx`. Each excerpt is one of:

| Kind | Wire shape | Meaning | Count |
| --- | --- | --- | ---: |
| Printed quotation | a plain string | must occur on the page its passage cites | 464 |
| Figure transcription | `{ "text", "kind": "transcription" }` | image-only lettering or symbol artwork, tied to the verified placement | 6 |
| App explanation | `{ "text", "kind": "explanation" }` | authored by the app, never presented as a quotation | 4 |

288 passages cover all 273 concepts. 10 passages carry a dated current source
(`source` + `updated`) beside the printed passage: school-bus (SDCL 32-32-6),
school-bus-barrier (SDCL 32-32-6), school-bus-amber (SDCL 32-32-6),
emergency-red and emergency-moving (SDCL 32-31-6 / 32-31-6.1), permit-adult
(SDCL 32-12-11), restricted-passengers (SDCL 32-12-12.5),
renewal-five-year-term (SDCL 32-12-42), revocation-reinstatement-tests (DPS fee
schedule).

## The checked text derivative and its anchors

- `manual-source.txt` is regenerated from the pinned PDF by
  `scripts/extract-manual-text.py` (PyMuPDF, the same tool the review skill
  used). It carries one `===== PAGE n =====` marker per printed page (72
  markers), then that page's extracted text.
- The pinned PDF ships with the app. `scripts/validate-content.mjs` and
  `tests/evidence.test.mjs` both assert its SHA-256 equals
  `content.json#source.sha256` and that a PDF with a different byte sequence
  fails before any quotation is trusted.
- Both also assert the derivative's SHA-256 equals
  `content.json#source.textSha256`. To refresh after a manual rescrape:
  `python scripts/extract-manual-text.py`, then update the recorded hash.
- A quotation is checked against **the page its own passage cites**, not the
  whole manual. Marker text is stripped before normalization (ligatures,
  spacing, punctuation and line wraps are normalized; image-only lettering is
  never matched as text).
- A negative fixture (`tests/evidence.test.mjs`) fails a changed number
  (`15 points` → `25 points`) and a negation (`is subject to` → `is not subject
  to`) on the cited page; a legitimate image-only case asserts the transcription
  path instead.

## The 22 flagged entries and their disposition

The pre-fix scan of the v0.11.0 bank (base `59fd829`) against the cited pages of
the pinned PDF reproduced exactly the 22 entries across 16 concepts reported in
issue #139; all 22 are now resolved, and the strict page-scoped check reports
0 failures for the 464 remaining quotations.

| Concept | Cited page | Old excerpt (paraphrase or image-only) | Disposition |
| --- | ---: | --- | --- |
| `occupant-motion` | 26 | "Air bags are supplemental restraints that must be used with safety belts." | Replaced with the printed p. 26 Air Bags sentences (2 quotations). |
| `occupant-motion` | 26 | "The safety belt helps keep you in the proper position for the air bag to work." | Same replacement; the pair is quoted together. |
| `rail-emergency-sign` | 34 | "A blue sign with a 1-800 number and a crossing number is located at the crossing." | Replaced with the printed ENS sentences (2 quotations). |
| `channelizing-devices` | 34 | "Channelizing devices such as drums, cones, tubes and barricades guide traffic through or around the work area." | Replaced with the printed Work Zone Signs sentences (2 quotations). |
| `road-closed-sign` | 34 | "A road closed sign means the road is closed to traffic." | Replaced with the printed barriers/closed-roads sentence. |
| `road-closed-sign` | 34 | "Follow the detour or choose another route." | Removed; the printed sentence above carries the rule without app wording. |
| `rail-crossing-tracks` | 34 | "The number of tracks is shown below the crossbuck sign." | Replaced with the printed multi-track sentences (2 quotations). |
| `rail-crossing-tracks` | 34 | "Wait for the train to clear and check for a second train." | Removed; the printed passage keeps the check-for-more-than-one caution. |
| `active-crossing-lights` | 34 | "Flashing red lights and a bell at a crossing warn of an approaching train." | Replaced with the printed side-by-side lights sentence. |
| `active-crossing-lights` | 34 | "Stop behind the stop line or before the tracks." | Removed; stopping is keyed by the printed "you must stop" sentence. |
| `flagger-paddles` | 34 | "A flagger uses a STOP and a SLOW paddle to control traffic through the work zone." | Replaced with the printed flagger-instruction sentence; the paddles stay in the figure description. |
| `straight-only-sign` | 35 | "Regulatory signs direct traffic to keep the flow of traffic moving in the proper direction." | Replaced with the printed regulatory-signs paragraph plus a sign-specific transcription tied to placement 35.4. |
| `left-turn-only-sign` | 35 | Same invented regulatory line. | Printed paragraph plus transcription tied to placement 35.5. |
| `straight-or-right-sign` | 35 | Same invented regulatory line. | Printed paragraph plus transcription tied to placement 35.6. |
| `left-turn-yield-sign` | 35 | "Left Turn Yield on Green" as a quotation | Labelled `transcription` (image-only lettering, placement 35.10). |
| `do-not-pass-sign` | 35 | "Do Not Pass" as a quotation | Labelled `transcription` ("DO NOT PASS"); the phrase only matched other pages as a quotation (10, 53, 61). |
| `no-passing-pennant` | 35 | "No Passing Zone" as a quotation | Labelled `transcription` (placement 35.12). |
| `route-markers` | 36 | "Route marker signs identify the road you are on." | Replaced with the printed route-number sentence. |
| `rest-area-sign` | 36 | "Green, brown or blue rectangular signs give directions, service information…" | Replaced with the printed Service Signs sentence; the sign itself reads REST AREA 1 MILE. |
| `back-out-angled` | 44 | "When backing out of an angled or perpendicular space, check for traffic in all directions." | Replaced with the printed three-step backing instructions (3 quotations). |
| `back-out-angled` | 44 | "Continue scanning and back straight until your front bumper clears the vehicle next to you." | Same replacement. |
| `back-out-angled` | 44 | "Then turn the wheel in the direction the rear of your car needs to move." | Same replacement. |

Disposition totals: 19 paraphrases replaced by printed quotations on the cited
page; 3 image-only lettering excerpts converted to labelled transcriptions.

## Where the evidence surfaces

Lesson, scored correction, quiz and exam answer review, matching results and
Story clues all render `ManualSource`, so the reader always sees who wrote each
claim ("Figure transcription:" / "App explanation:" labels, or the plain
quotation) and the page link plus any dated current source.
