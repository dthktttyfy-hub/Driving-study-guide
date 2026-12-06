# Instructional scene inventory (#102)

Every instructional scene, activity image and lesson figure in the app was compared with the pinned South Dakota manual (revised November 2024). Printed pages were rendered with PyMuPDF and the embedded illustrations were inspected; the existing catalog was compared against the PDF's own images. Scenes whose maneuver the manual illustrates now show the printed crop on first presentation and in review. Scenes the manual does not depict stay app-drawn, with the pages checked recorded below.

## Scenes that use the manual's own figure

| Feature / module | Scene or concept | Printed page | Asset | Change |
| --- | --- | --- | --- | --- |
| Intersection decisions | Four-way stop (`equal-arrival`) | p. 31 | `public/manual/equal-arrival.png` | App-drawn SVG replaced by the printed figure. The annotated figure is shown before the decision and in review (`"question": true`), and the question was changed to an application of the rule so the example arrow does not answer it. |
| Intersection decisions | Roundabout entry (`roundabout`) | p. 39 | `public/manual/roundabout-entry.jpg` | New crop of the printed figure that excludes the printed rule boxes and legend, registered on the `roundabout` catalog entry. The app-drawn roundabout SVG is gone from the activity. |
| Hazard hunt | School bus (`school-bus`) | p. 43 | `public/manual/school-bus.png` | App-drawn SVG replaced by the printed figure. The crop has none of the former distractor objects, so the hotspot layer was replaced by text choices, and the question now asks the proceed condition (p. 43) rather than naming the bus. |
| Hazard hunt | Crosswalk (`crosswalk`) | p. 37 | `public/manual/crosswalk.png` | App-drawn SVG replaced by the printed crossings figure. Text choices replaced the hotspots because the crop has no parked car or tree. |
| Road scene replay | Junction (`equal-arrival`) | p. 31 | `public/manual/equal-arrival.png` | The app-drawn animated junction was retired in favour of the printed figure, with a decision question. The activity title is unchanged so saved activities still validate. |
| Road scene replay | Hazard (`crosswalk`) | p. 37 | `public/manual/crosswalk.png` | Same replacement as the junction scene. |
| Lesson and quiz checks (`SessionView`) | `equal-arrival`, `crosswalk` | pp. 31, 37 | the same two crops | The check card now shows the printed figure beside the question instead of the retired animated scene. |
| Sign recognition and sign matching (`signs.tsx`) | stop, yield, warning, railroad, slow-moving triangle | pp. 33-36, 65 | existing catalog crops | Already the manual's own sign images; no change. |

## App-drawn scenes kept, with the pages checked

| Feature / module | Scene or concept | Pages checked | Why no usable printed original exists |
| --- | --- | --- | --- |
| Intersection decisions | Left turn against oncoming traffic (`turn-left`) | pp. 32, 38 | p. 32 shows signal-lens photographs and arrow-signal images; p. 38 shows the multi-lane turning diagram and the two- and three-point turnabouts. None depicts yielding to oncoming traffic on a green left turn, so the app-drawn approach scene remains. The decision matches the p. 32 and p. 38 text. |
| Hazard hunt | Standing water and hydroplaning (`hydroplaning`) | pp. 50, 51 | p. 50 carries the deer warning sign, the deer-collision photograph and a curve/merge diagram; p. 51 carries the space-management and four-second following diagrams. The manual does not illustrate pooled water or a hydroplaning tire, so the app-drawn water scene and its hotspots remain. |
| Story Mode scenes (`StoryArt.tsx`) | `maple-street`, `second-main`, `library-lot`, `prairie-deer`, `prairie-pass`, `prairie-gravel`, `badlands-storm`, `badlands-fog`, `badlands-wet`, `badlands-night` | pp. 31, 37, 43, 50, 53, 57, 66, 67 | These are named narrative locations with the passenger, route and weather of the trip; the manual has no depiction of that trip, and each scene combines several clues. The decision text is checked against the printed passages: p. 31 right-of-way, p. 37 crosswalks and stop lines, p. 43 school buses, p. 50 deer at dusk, p. 53 passing sight distance, p. 57 skid recovery, p. 66 night and weather beams, p. 67 gravel and rural visibility. Hazard Scan and Replay Coach overlay these same scenes. |
| Lesson teaching cards | Concepts with a `manual-figures.json` entry | their recorded page | Already printed crops. |
| Decorative UI | Today/Progress hero art, route map, patches, icons | — | Decorative only; outside issue #102. |

## Additional printed illustrations found, not required by a scene

- **p. 31 pedestrian hybrid beacon photograph** (head-end with the call button). No scene depicts it today; a candidate catalog entry for the pedestrian-hybrid-beacon lesson.
- **p. 50 deer-collision photograph** (windshield view). The deer concept already uses the warning-sign crop; the photograph is an alternative.
- **p. 51 space-cushion and four-second following diagrams**. No scene draws following distance; candidates for the following/space concepts.

The checks above cover every image the app renders in a practice activity, a lesson check or a story decision. Remaining app-drawn images are the two scenes listed as having no usable original and the narrative story art.
