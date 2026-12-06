# Exam coverage map for the printed review (#106)

Study-design decision: the three 25-item practice forms are rebalanced so every objective the manual tests in its printed review (p. 68) is exercised in exam conditions. The mapping below names the exam item that assesses each objective, the printed page it rests on, and the keyed answer. The mapping is enforced by `scripts/validate-content.mjs` (every p. 68 question must name a concept that appears in a form) and by `tests/exam-coverage.test.mjs` (pages, keys, form sizes, chapter balance, and answer-revealing labels).

| Printed question | Objective | Concept | Page | Form | Exam scenario | Keyed answer |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Impairment below 0.08% | `alcohol` | 20 | B | A friend says they can drive because they are below 0.08% | Choose a sober ride |
| 2 | Read the yellow center marking | `center-lines` | 36 | B | Dashed line on your side, solid on the other | Yes, when it is safe and the way is clear |
| 3 | All-way stop ties yield right | `equal-arrival` | 31 | A | You and a car on your right arrive together | The car on your right |
| 4 | Divided-highway-begins sign | `divided-highway-begins` | 33 | A | Yellow diamond with arrows curving away from a divider near the top | A divided highway begins |
| 5 | Sharp-curve chevron | `sharp-curve-sign` | 33 | C | Yellow rectangle with a single black chevron pointing right | A sharp curve |
| 6 | Regulatory signs are white | `regulatory-signs` | 35 | A | White sign with a black symbol and red circle-and-slash | A regulatory sign |
| 7 | Yield to a midblock pedestrian | `midblock-pedestrian` | 61 | B | A person steps off the curb midblock, outside a crosswalk | Stop and let the person cross safely |
| 8 | Motorcycle lane rights | `motorcycle` | 62 | C | A motorcycle shifts within its lane to avoid a defect | Give it space and treat the whole lane as occupied |
| 9 | Passing a bicyclist | `bicycle` | 61-62 | B | A bicycle ahead and a car in the opposite lane | Wait until you can pass with adequate space |
| 10 | High beams and following | `night-beams` | 66 | A | You catch up with another car at night | Low beams |

## How the forms were rebalanced

Each form keeps 25 unique items, the three forms share no concept IDs, and each form still covers all ten printed sections with at least two items per section. To make room for the five objectives that were absent from every form, these five concepts left the exam set (they remain taught, practised and reviewed in their lessons, practice and recall items):

| Removed from form | Concept | Still taught and practised |
| --- | --- | --- |
| A | `flash-yellow` | Flashing-yellow signal lesson and practice |
| A | `warn-sign` | Crossroad warning-sign lesson and practice |
| B | `red-turn` | Right turn on red lesson and practice |
| B | `truck-turn` | Truck-turn danger lesson and practice |
| C | `yellow-turn` | Flashing-yellow-arrow lesson and practice |

## Study-design notes

- The five added exam items use newly written scenario variants that require the same decision as the printed question on a new example, not a copy of the printed wording.
- The visual items keep the manual's own crop: the exam renderer supplies each concept's catalog figure before submission, and the post-submit review repeats the figure with the lesson and the cited passage.
- The forms use concepts whose variants are reserved for exams; no practice or recall prompt is reused.
- The actual state exam's question frequencies are unknown; the supplied manual and its printed review are the only basis for this mapping. If the state publishes a blueprint, revisit the removed concepts first.
