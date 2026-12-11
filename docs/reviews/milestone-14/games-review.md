# Game and scene review (issue #141)

Per-scene comparison of every shipped game decision: the printed page, the cue,
the keyed action and all three outcomes. The three corrected Story scenes are
shown first; every scene then appears in its own activity table. Sign decks,
matching, flashcards and memory pairs are in `sign-decks.md`.

## Corrected Story scenes

| Scene | Concept | Page | Cue | Expected action (keyed) | Outcomes (correct · misses) | Clue after a miss |
| --- | --- | ---: | --- | --- | --- | --- |
| `library-backup` | `back-up` | 30 | "You are at the driver door before getting in. What do you check first?" | Look behind the vehicle before getting in | Walk to the back and see the child behind the car, then wait for them to clear · checking beside the car misses the child behind it · watching the library doors gets in without looking behind | Children and small objects cannot be seen from the driver's seat; check behind the vehicle before getting in (p. 30). |
| `library-junction` | `equal-arrival` | 31 | "You and the violet car on your right stopped at the same time, and a third car across the intersection is just now arriving. Which car moves first?" | The car on your right | The violet car on your right moves first and you wait · moving first cuts it off · letting the third car go gives priority to the car that arrived last | You and the violet car arrived together, so at an all-way stop you yield to the driver on your right; the third car waits for both (p. 31). |
| `badlands-wet` | `hydroplaning` | 50 | "Rain has left a shallow puddle in the low spot. What do you watch for first?" | Shallow water pooled in your lane | Slow before the shallow puddle to lower the hydroplaning risk, and know that a deeper flooded roadway calls for another route · aiming at the dry shoulder at speed floats the tires · watching the rock wall loses the steering feel | A shallow puddle on wet pavement calls for slowing down before it; a flooded roadway requires another route (p. 50). |

The `library-junction` cue now establishes all three cars' arrival (you and the
violet car together; the third car arriving last) and the `library-backup` cue
places the player at the driver door **before** getting in, so the rewarded
check is the pre-entry look behind the vehicle, not a seated maneuver.

## Story trip scenes (10)

| Scene | Concept | Page | Keyed action | Outcomes (correct · two misses follow the wrong fixes) |
| --- | --- | --- | --- | --- |
| `library-crosswalk` | `crosswalk` | 61 | Person stepping out between the parked cars | Ease off and stop with room to spare · fix on the empty parked car and hard-stop · watch the lawn as the person steps into your path. |
| `prairie-deer` | `deer` | 50 | Deer stepping toward the road | Ease off and cover the brake as the deer stops at the edge · watch the reflector post and miss the deer · read the farm sign as the deer enters your lane. |
| `prairie-pass` | `pass-gap` | 53 | With a long, clear gap and no hill or curve ahead | Wait for a clear straight and a long gap, then return with room · pass on the shoulder and drop back sharply · start at the curve and meet oncoming traffic. |
| `prairie-gravel` | `rural-gravel` | 67 | Loose gravel and the road edge | Slow down, add following distance, stay centered · fix on the mailbox and drift to the soft edge · watch the fence as the rear tires slip. |
| `badlands-storm` | `rural-visibility` | 67 | Rain falling across the road ahead | Spot the rain crossing the road and slow before it turns slick · read the park sign and hit the wet stretch at speed · watch the buttes as the first rain sweeps the lane. |
| `badlands-fog` | `fog` | 66 | Low beams | Switch to low beams and keep the lane and shoulder readable · high beams reflect and wash out the road · hazard lights blink while the lane markings disappear. |
| `badlands-finale` | `night-glare` | 66 | Slow down and look toward the right edge of your lane | Slow, look right, and catch the deer shape with time to ease past · staring into the lights hides the lane until the last moment · speeding into the curve leaves no room to react. |

(`library-junction` and `library-backup` appear above; `badlands-wet` likewise.)

## Hazard Hunt (3 scenes)

| Scene | Figure | Page | Prompt | Keyed hotspot/choice | Feedback |
| --- | --- | ---: | --- | --- | --- |
| crosswalk | `crosswalk` crop | 31,61 | The figure shows marked and unmarked crossings; a pedestrian is entering ahead. | Stop and let the pedestrian cross | Manual citation pp. 31,61. |
| wet road | app-drawn water scene | 50 | "What could make your tires lose traction on this wet road?" | Water pooled across your lane | The hotspots are the three scene details; a dry shoulder or clear opposing lane is not the traction hazard. |
| school bus | `school-bus` crop | 43 | The bus ahead is on an undivided road with red lights flashing and stop arm out. When may you proceed? | After the red lights stop flashing and the stop arm is no longer visible | Manual citation p. 43; the note-only answers are retries, not credit. |

The wet-road scene is a shallow-puddle decision; the flooded-road decision has
its own taught item (`flooded-road`) and the `badlands-wet` Story outcome above.
Puddle and flooded road never share one answer.

## Intersection Decisions (3 scenes)

| Scene | Figure | Page | Prompt | Keyed answer | Misses |
| --- | --- | ---: | --- | --- | --- |
| four-way stop | `equal-arrival` crop | 31 | "You and another car reach a four-way stop at the same time, and the other car is on your right. Which car moves first?" | The car on your right | the car on the left · the car that arrived first. |
| left turn on green | app-drawn turn scene | 32,38 | You want to turn left on steady green. | Let the oncoming car clear, then turn when safe | turning in front of the oncoming car · stopping in the oncoming lane. |
| roundabout entry | `roundabout-entry` crop | 39-40 | A car is already circulating as you wait at the entry. When may your car enter? | After the circulating car passes and there is a safe gap | entering immediately because the other car is on your left · entering when the other car stops for you. |

The four-way-stop option now says whose right, so the rule itself is the
decision; the stem no longer states the answer.

## Remediation, shuffle and assist coverage

- A wrong game answer stays on the same scene, marks the choice, shows the clue
  with its page citation and offers **Try again**; the corrected choice can then
  be earned (`tests/browser/campaign.spec.ts`).
- Options shuffle per attempt while the keyed answer earns credit at every seed
  (`tests/browser/practice-variation.spec.ts`, `tests/shuffle.test.mjs`).
- Story assistance (Hazard Scan, Replay Coach) never writes attempt credit or
  exam mastery (`tests/activity.test.mjs`, `tests/story-skills.test.mjs`).
- A saved game resumes with the same scene state on desktop and iPhone-profile
  WebKit (`tests/browser/activity-resume.spec.ts`, `tests/browser/campaign.spec.ts`).
- Sign decks, matching, flashcards and memory pairs: see `sign-decks.md`.
