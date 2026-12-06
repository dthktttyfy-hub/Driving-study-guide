# Restricted permit and school bus: PDF to lesson comparison (#105)

Comparison of the pinned manual text (revised November 2024) with the updated curriculum. Quotations are the extracted text from the printed pages; the lesson and keyed answers live in `src/curriculum/content.json`, `recall.json` and `manual-evidence.json`.

## p. 8 — Restricted Minor's Permit

| Printed manual (p. 8) | Curriculum |
| --- | --- |
| "Entitles the holder, while having the permit in their immediate physical possession, to operate a motor vehicle during the hours of 6 a.m. to 10 p.m. if the motor vehicle is being operated with the permission of the minor's parent/legal guardian." | `restricted-hours` lesson: "A restricted minor's permit lets you drive from 6 a.m. to 10 p.m. with your parent's or legal guardian's permission, driving alone." Practice keyed answer: "Yes, the 6 a.m. to 10 p.m. permission covers the trip". |
| "During the hours of 10 p.m. to 6 a.m. the minor must be accompanied by a parent or legal guardian who is occupying the seat beside the driver." | `restricted-hours` lesson and recall keyed answer: "A parent or legal guardian must occupy the seat beside you, except on the listed direct routes". Variant keyed answer: "A parent or legal guardian in the seat beside you". |
| "You may drive alone after 10 p.m. if you are taking the most direct route and traveling to or from: School or school event; Church or church event; Work; Driving ag machinery (not subject to registration) or doing farm related work." | `restricted-direct-route` lesson lists the four destinations and the direct-route condition. Practice keyed answer: "Yes, on the most direct route home from work". Variant keyed answer: "Drive the most direct route home; the detour is not allowed". Recall keyed answer: "Only on the most direct route to or from school, church, work or farm-related driving". |
| "must hold the valid permit continuously for 275 days (180 days if successful completion [score of 80% or better on both written and driving portions of driver education] of an approved Department of Education driver education course)". | `permit-wait` lesson now states the 80% on both portions; practice keys 275 days, variant keys 180 days. |
| Instruction permit restriction: "The adult must be seated beside the Instruction Permit holder." | The instruction permit continues to be taught by `permit-adult`; the new scenarios name the restricted minor's permit so the two permits cannot be confused. |

## p. 43 — Rules for School Buses

| Printed manual (p. 43) | Curriculum |
| --- | --- |
| "You must always stop for a school bus that has its red lights flashing or its stop arm extended at all times unless the roadway is separated by a physical barrier." | `school-bus` practice now keys the red-light-only trigger ("Stop and wait" when the arm is not out); `school-bus-barrier` practice keys the barrier case and its variant keys the same-direction case ("Stop and wait for the red lights and stop arm to end"). |
| "After the school bus's red lights have stopped flashing and the stop arm is no longer visible, proceed slowly watching for children." | `school-bus` recall keys the proceed condition: "Proceed slowly, watching for children"; the lesson says "Wait until both warning conditions have ended". |
| The exception is tied to the roadway being "separated by a physical barrier", not to paint. | `school-bus` variant keys "Stop, because a painted line is not a physical barrier"; `school-bus-barrier` recall keys the physical barrier as the feature that excuses oncoming traffic. |
| The barrier qualifier does not release same-direction traffic. | `school-bus` and `school-bus-barrier` lessons both state that a bus ahead in your own direction still requires you to stop, and the `school-bus-barrier` variant scores it. |

Revisions bumped to 2 for `permit-wait`, `school-bus` and `school-bus-barrier` because their teaching meaning changed; the two new concepts start at revision 1. The saved-progress browser test seeds a paused run at the old school-bus revision and verifies Today offers the revised curriculum instead of resuming it.
