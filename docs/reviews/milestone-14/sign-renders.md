# Sign render comparisons — crop versus print (issues #137, #139)

Each composite in `renders/` places the app's crop (left) beside the same
region of the printed page (right), rendered from the pinned PDF by
`scripts/extract-manual-text.py`'s companion review pass (PyMuPDF). The table
records what the print actually shows and the content correction applied.

| Crop | Page | Composite | The print shows | Correction |
| --- | ---: | --- | --- | --- |
| `added-lane-sign` | 33 | [renders/added-lane-sign.png](renders/added-lane-sign.png) | Extra lane enters from the left, a dashed lane line separates it, and it continues as its own lane beside the straight arrow. | Alt text no longer says the arrows join; lesson says neither lane has to merge; practice forbids the "from the right" answer. |
| `merging-traffic-sign` | 33 | [renders/merging-traffic-sign.png](renders/merging-traffic-sign.png) | A shorter arrow joins the vertical arrow from the right. | Alt text corrected from "from the left" to "from the right" (lesson already keyed right). |
| `one-way` | 35 | [renders/one-way.png](renders/one-way.png) | Arrow points right. | Alt and recall say right; the recall no longer describes a left arrow. |
| `no-parking-sign` | 35 | [renders/no-parking-sign.png](renders/no-parking-sign.png) | White rectangle with the words NO PARKING. | Alt, lesson and recall describe the words, not a slashed P. |
| `no-parking-slashed` | 43 | [renders/no-parking-slashed.png](renders/no-parking-slashed.png) | A separate p. 43 artwork: black P under a red circle and slash. | Own crop and placement 43.5; the two artworks share an equivalence note. |
| `rest-area-sign` | 36 | [renders/rest-area-sign.png](renders/rest-area-sign.png) | Blue sign reading REST AREA 1 MILE. | Recall no longer invents a picnic table and tree; alt describes the printed words. |
| `speed-limit-signs` | 35 | [renders/speed-limit-signs.png](renders/speed-limit-signs.png) | One post carries maximum 65 and minimum 55; the other a single SPEED LIMIT 50. | Recall distinguishes combined from single limits instead of calling one a minimum-only sign. |
| `flagger-paddles` | 34 | [renders/flagger-paddles.png](renders/flagger-paddles.png) | Two octagonal paddles; left SLOW, right STOP. | Alt says octagonal with SLOW left and STOP right. |
| `fines-double-sign` | 35 (printed also 66) | [renders/fines-double-sign.png](renders/fines-double-sign.png) | White sign reading Fines Double; the manual chapter keys speeding fines where workers are present. | Lesson, recall and arcade key the applicable speeding fine and worker presence (SDCL 32-25-19.1), not every penalty. |
| `sight-distance` | 51 | [renders/sight-distance.png](renders/sight-distance.png) | Four-second diagram beside a following-distance exercise; the visual-search chapter teaches the longer look-ahead. | The item keys following distance; the 20-to-30-second look-ahead stays separate. |
| `straight-only-sign` | 35 | [renders/straight-only-sign.png](renders/straight-only-sign.png) | White sign with a single black arrow straight up (symbol only). | Evidence now includes the sign-specific transcription tied to placement 35.4. |
| `left-turn-only-sign` | 35 | [renders/left-turn-only-sign.png](renders/left-turn-only-sign.png) | White sign with a single black arrow pointing left (symbol only). | Transcription tied to placement 35.5. |
| `straight-or-right-sign` | 35 | [renders/straight-or-right-sign.png](renders/straight-or-right-sign.png) | White sign with one arrow branching straight up and to the right (symbol only). | Transcription tied to placement 35.6. |
| `do-not-pass-sign` | 35 | [renders/do-not-pass-sign.png](renders/do-not-pass-sign.png) | White sign, black border, the words DO NOT PASS stacked. | Quotation changed to a labelled transcription; it had matched only other pages (10, 53, 61). |
| `left-turn-yield-sign` | 35 | [renders/left-turn-yield-sign.png](renders/left-turn-yield-sign.png) | Image-only lettering "Left Turn Yield on Green" with a green circle. | Labelled transcription tied to placement 35.10. |
| `no-passing-pennant` | 35 | [renders/no-passing-pennant.png](renders/no-passing-pennant.png) | Pennant with the words No Passing Zone. | Labelled transcription. |

Every other catalog entry was re-checked for the same class of error (wrong
direction, invented symbol, generalized sign meaning); none remained. An
example unrelated to the depicted direction keeps its own explicit context in
the item prompt, as the merging and added-lane items now do.
