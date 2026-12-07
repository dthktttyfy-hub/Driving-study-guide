# Source-vs-app comparison (v0.9.0)

Every instructional placement was re-checked against the pinned manual. The app renders each crop from the placement's own source box with PyMuPDF (`scripts/regenerate-manual-placements.py`), and the catalog records the page, the crop box and the format. `scripts/verify-manual-placements.mjs` then recounts the image draws straight from the PDF bytes in CI, so a crop cannot silently point at the wrong picture or drop a printed image.

- 89 figures were newly cropped from the pinned PDF for this milestone (source pages rendered with PyMuPDF, boxes recorded in the catalog).
- 48 further figures reuse a crop that already matched the printed figure; the table below records each equivalence.
- The sign charts on pp. 33–35, the device and marking sheets on pp. 36–37, the parking and turnabout diagrams on pp. 38–44 and the driving diagrams on pp. 49–68 were rendered with the surrounding page and each embedded panel was inspected.
- Composite pages were audited by panel: the five work-zone sign panels (34.2–34.6), the three marking panels (36.3–36.5), the three parked-wheel panels (43.2–43.4) and the three printed review signs (68.1) each record their panel so a repeated crop is not mistaken for a new picture. The deer warning and the windshield scene (50.2) ship as one crop with both panels, and the slow-vehicle emblem crop (65.1) keeps the tractor warning beside it.
- The six reference-only placements (cover, four donor logos, donor-registry QR code) remain excluded with a page-specific reason in the inventory; no other printed image was excluded.
- Full-page reader images for pp. 1, 17, 33 and 68 still open, and the printed review key is unchanged (see `tests/manual.test.mjs`, `tests/knowledge-check.test.mjs`).

Side-by-side checks: the printed page (left) and the bundled crop (right) for every new figure.

| Sheet | Figures |
| --- | --- |
| [1](source-comparison-1.jpg) | move-over-lane - roundabout-ahead-sign |
| [2](source-comparison-2.jpg) | low-clearance-sign - u-turn-path |
| [3](source-comparison-3.jpg) | ddi-path - marking-broken-yellow |

## New crops

| Figure | Page | Source placement | Crop box (x, y, w, h) | File | Lesson |
| --- | --- | --- | --- | --- | --- |
| move-over-lane | 2 | 2.1 | 35, 35, 542, 383.9 | move-over-lane.png | Move over for amber lights |
| driver-phone | 19 | 19.1 | 386.8, 244.8, 131.6, 88.9 | driver-phone.jpg | Phones take your attention |
| drink-equivalents | 21 | 21.1 | 163.3, 169.8, 284.9, 160.2 | drink-equivalents.jpg | Four drinks, one standard |
| think-sign | 21 | 21.2 | 522.5, 360.8, 66.5, 99.2 | think-sign.jpg | THINK memorial signs |
| vehicle-check | 23 | 23.1 | 35, 166.8, 235.8, 100 | vehicle-check.jpg | Check the vehicle before you drive |
| pressure-gauge | 23 | 23.2 | 481.8, 329.2, 68.8, 68.8 | pressure-gauge.jpg | Two tire checks |
| occupant-motion | 26 | 26.1 | 142.3, 208.3, 327.5, 187.7 | occupant-motion.png | Restraints hold you in place |
| pedestrian-beacon | 31 | 31.1 | 165.5, 536.2, 280.3, 133.2 | pedestrian-beacon.jpg | Pedestrian hybrid beacon |
| four-way-vertical | 31 | 31.3 | 455, 229.3, 121.3, 125 | four-way-vertical.jpg | At the same time |
| signal-heads | 32 | 32.1 | 468.5, 61.1, 108.1, 65.8 | signal-heads.jpg | Signal lens order |
| steady-red | 32 | 32.2 | 35, 167.6, 31.7, 84 | steady-red.png | Right on red |
| steady-yellow-arrow | 32 | 32.7 | 35, 432.9, 36.5, 37.8 | steady-yellow-arrow.png | When a protected turn is ending |
| steady-green | 32 | 32.9 | 35, 537.8, 31.5, 87.5 | steady-green.png | Wait for a clear intersection on green |
| side-road-sign | 33 | 33.2 | 162.6, 172.9, 70.8, 60.5 | side-road-sign.png | Side road ahead |
| t-intersection-sign | 33 | 33.3 | 268.3, 172.9, 74.8, 59.8 | t-intersection-sign.png | T-intersection ahead |
| y-intersection-sign | 33 | 33.4 | 376.9, 172.9, 74, 60.5 | y-intersection-sign.png | Y-intersection ahead |
| curvy-road-sign | 33 | 33.5 | 484.8, 173.7, 74, 59.8 | curvy-road-sign.png | Curvy road ahead |
| right-curve-sign | 33 | 33.6 | 54.7, 244.2, 70.3, 57.5 | right-curve-sign.png | Right curve ahead |
| merging-traffic-sign | 33 | 33.10 | 484.1, 241.2, 74.8, 60.5 | merging-traffic-sign.png | Merging traffic ahead |
| added-lane-sign | 33 | 33.11 | 53.2, 309.5, 73.3, 59.8 | added-lane-sign.png | Added lane ahead |
| signal-ahead-sign | 33 | 33.12 | 160.3, 309.5, 74.8, 59.8 | signal-ahead-sign.png | Traffic signal ahead |
| stop-ahead-sign | 33 | 33.13 | 269, 309.5, 74, 60.5 | stop-ahead-sign.png | Stop sign ahead |
| curve-advisory-sign | 33 | 33.15 | 486.3, 314, 70.8, 56 | curve-advisory-sign.png | Advisory speed for a curve |
| school-crossing-sign | 33 | 33.16 | 53.2, 378.1, 73.3, 59 | school-crossing-sign.png | School crossing ahead |
| pedestrian-crossing-sign | 33 | 33.17 | 161.8, 378.1, 71.8, 58.3 | pedestrian-crossing-sign.png | Pedestrian crossing ahead |
| share-road-bicycles-sign | 33 | 33.18 | 264.9, 377.7, 82.1, 59.3 | share-road-bicycles-sign.png | Share the road with bicycles |
| bicycle-crossing-sign | 33 | 33.19 | 377.6, 378.1, 72.5, 58.3 | bicycle-crossing-sign.png | Bicycle crossing ahead |
| slippery-when-wet-sign | 33 | 33.20 | 486.3, 379.6, 71, 56.8 | slippery-when-wet-sign.png | Slippery when wet |
| steep-hill-sign | 33 | 33.22 | 167.8, 444.9, 60.2, 58.9 | steep-hill-sign.png | Steep hill ahead |
| roundabout-ahead-sign | 33 | 33.23 | 285.5, 444.9, 41, 58.8 | roundabout-ahead-sign.png | Roundabout ahead |
| low-clearance-sign | 33 | 33.24 | 385.1, 444.9, 57.5, 58.8 | low-clearance-sign.png | Low clearance ahead |
| advisory-speed-plate | 33 | 33.25 | 488.5, 444.9, 66.7, 58.9 | advisory-speed-plate.png | Advisory speed plate |
| crossbuck-sign | 33 | 33.27 | 35, 624.2, 69.6, 65 | crossbuck-sign.jpg | Crossbuck at the crossing |
| rail-emergency-sign | 34 | 34.1 | 261.1, 256.3, 89.7, 54.4 | rail-emergency-sign.jpg | Rail emergency sign |
| drum | 34 | 34.7 | 52.9, 502.9, 67.7, 74 | drum.png | Channelizing devices |
| cone | 34 | 34.8 | 166.7, 502.9, 43.3, 74 | cone.png | Channelizing devices |
| tube | 34 | 34.9 | 271.2, 502.9, 36.8, 74 | tube.png | Channelizing devices |
| barricade | 34 | 34.10 | 344.1, 502.9, 138.1, 74 | barricade.png | Channelizing devices |
| road-closed-sign | 34 | 34.11 | 483.4, 502.9, 82.8, 74 | road-closed-sign.png | Road closed |
| rail-crossing-tracks | 34 | 34.12 | 503, 35.7, 73.3, 86.7 | rail-crossing-tracks.png | How many tracks |
| active-crossing-lights | 34 | 34.13 | 35, 35.9, 67.2, 95 | active-crossing-lights.png | Active crossing lights |
| flagger-paddles | 34 | 34.14 | 418.5, 591.6, 158.5, 103.8 | flagger-paddles.jpg | Flagger STOP and SLOW |
| no-right-turn-sign | 35 | 35.2 | 179.4, 116.8, 73.3, 53.8 | no-right-turn-sign.png | No right turn |
| no-u-turn-sign | 35 | 35.3 | 269, 116.8, 73.3, 54.5 | no-u-turn-sign.png | No U-turn |
| straight-only-sign | 35 | 35.4 | 361.6, 116.8, 68.8, 53.8 | straight-only-sign.png | Straight only |
| left-turn-only-sign | 35 | 35.5 | 449.8, 118.3, 72.5, 53 | left-turn-only-sign.png | Left turn only |
| straight-or-right-sign | 35 | 35.6 | 89.8, 179.4, 72.5, 52.3 | straight-or-right-sign.png | Straight or turn |
| no-parking-sign | 35 | 35.7 | 196.2, 179.1, 39.6, 53.3 | no-parking-sign.png | No parking |
| do-not-enter-sign | 35 | 35.8 | 279.5, 179.4, 53, 53 | do-not-enter-sign.png | Do not enter |
| fines-double-sign | 35 | 35.9 | 361.7, 179.4, 68.7, 52.4 | fines-double-sign.png | Fines double in work zones |
| left-turn-yield-sign | 35 | 35.10 | 464, 179.4, 43.8, 52.6 | left-turn-yield-sign.png | Left turn yield on green |
| speed-limit-signs | 35 | 35.11 | 236, 334.2, 139.9, 110.1 | speed-limit-signs.jpg | Maximum and minimum speeds |
| do-not-pass-sign | 35 | 35.13 | 524, 635.6, 52.5, 75.8 | do-not-pass-sign.png | Do not pass |
| no-passing-pennant | 35 | 35.14 | 35, 635.5, 91.3, 64.3 | no-passing-pennant.png | No passing zone pennant |
| one-way | 35 | 35.12 | 474.5, 584.9, 70.2, 26.9 | one-way.png | One-way signs |
| route-markers | 36 | 36.1 | 131.8, 198.6, 348, 62 | route-markers.jpg | Route markers |
| rest-area-sign | 36 | 36.7 | 428.4, 271.9, 126.6, 63.5 | rest-area-sign.png | Rest area ahead |
| center-lane-only-sign | 37 | 37.2 | 35, 293.2, 50.8, 74.3 | center-lane-only-sign.png | Center lane only |
| forward-two-point-turnabout | 38 | 38.2 | 514.5, 409.2, 62.5, 116 | forward-two-point-turnabout.jpg | Forward two-point turnabout |
| u-turn-path | 39 | 39.2 | 374, 35.8, 202.3, 134.8 | u-turn-path.png | The U-turn path |
| ddi-path | 42 | 42.1 | 51.5, 110.7, 508.9, 354.5 | ddi-path.png | A path through the diverging diamond |
| back-out-angled | 44 | 44.3 | 443.4, 50.8, 133.4, 70.3 | back-out-angled.png | Backing out of an angled space |
| arm-signals | 49 | 49.1 | 179.8, 371.1, 252.3, 90.1 | arm-signals.jpg | Left-arm turn signals |
| curve-entry | 50 | 50.1 | 470, 330.3, 106.3, 135.5 | curve-entry.jpg | Slow before entering a curve |
| deer-scene | 50 | 50.2 | 372.5, 74.6, 204.5, 93.5 | deer-scene.png | Watch for more deer |
| sight-distance | 51 | 51.1 | 420.5, 315.5, 156.4, 87.8 | sight-distance.png | Four-second sight distance |
| space-cushion | 51 | 51.2 | 384.5, 35.5, 192.1, 109.7 | space-cushion.png | A cushion of space all around |
| following-gap | 51 | 51.3 | 431, 199, 145.3, 108.5 | following-gap.png | Four-second following distance |
| headlight-500 | 54 | 54.1 | 369.5, 516.7, 206.8, 80 | headlight-500.png | Dim high beams |
| warning-triangle | 55 | 55.1 | 375, 509.3, 200.3, 135 | warning-triangle.png | Warn traffic behind your stalled vehicle |
| side-collision | 59 | 59.1 | 391.6, 72.8, 184.9, 108.1 | side-collision.png | If you are hit from the side |
| school-speed-flashing | 61 | 61.1 | 531.5, 257.8, 45.4, 106 | school-speed-flashing.jpg | School speed when flashing |
| yield-pedestrian-sign | 61 | 61.2 | 530, 93.9, 46.5, 128 | yield-pedestrian-sign.jpg | Yield within the crosswalk |
| passing-bicyclist | 61 | 61.3 | 467, 597.8, 110, 104 | passing-bicyclist.jpg | Give cyclists room |
| motorcycle-intersection | 62 | 62.1 | 467, 375.4, 109.5, 112.9 | motorcycle-intersection.jpg | Motorcycles at intersections |
| motorcycle-blindspot | 62 | 62.2 | 442.4, 244.7, 134.6, 95.5 | motorcycle-blindspot.jpg | Motorcycles in the blind spot |
| truck-bus-band | 62 | 62.3 | 320.8, 555.6, 241.6, 44.3 | truck-bus-band.jpg | Room for large vehicles |
| truck-following | 63 | 63.1 | 462.5, 221.2, 113.8, 106.2 | truck-following.jpg | Directly behind a large vehicle |
| truck-turn | 63 | 63.2 | 464, 358, 112.4, 107.2 | truck-turn.jpg | Give trucks turning space |
| slow-tractor | 65 | 65.1 | 530.1, 142.3, 44.3, 88.4 | slow-tractor.jpg | Farm machinery warning |
| buggy-horse | 65 | 65.2 | 528.5, 240, 48.2, 100.5 | buggy-horse.jpg | Buggy and horseback warnings |
| flagger-ahead-sign | 34 | 34.2 | 40.4, 421.1, 102.8, 74 | flagger-ahead-sign.png | Flagger ahead |
| workers-ahead-sign | 34 | 34.3 | 142.3, 421.1, 102.4, 74 | workers-ahead-sign.png | Workers ahead |
| road-construction-sign | 34 | 34.4 | 243.8, 421.1, 100.5, 74 | road-construction-sign.png | Road construction distance |
| one-lane-road-sign | 34 | 34.5 | 354.7, 421.1, 103.8, 74 | one-lane-road-sign.png | One lane road distance |
| detour-sign | 34 | 34.6 | 478.1, 447.8, 103.2, 47.4 | detour-sign.png | Detour |
| marking-double-solid | 36 | 36.3 | 46.9, 546.2, 119.5, 74 | marking-double-solid.png | Double solid yellow line |
| marking-solid-broken | 36 | 36.4 | 187.8, 546.2, 119.9, 74 | marking-solid-broken.png | Solid and broken yellow line |
| marking-broken-yellow | 36 | 36.5 | 328.9, 546.2, 120, 74 | marking-broken-yellow.png | Broken yellow line |

## Reused equivalents

| Figure | Page | Placements | What it shows |
| --- | --- | --- | --- |
| tire-tread | 23 | 23.3 | Penny held at the tire tread for a depth check |
| seat-position | 25 | 25.1 | A driver’s right foot on the brake pedal with the heel resting on the floor. |
| mirrors | 25 | 25.2 | Diagram titled Enhanced Mirror Settings showing the rear view area and the wider left and right mirror views, with blind spots marked. |
| seat-belt | 25 | 25.3 | Two photos of a driver wearing a seat belt: the shoulder harness crossing the chest and the lap belt. |
| child-rear | 27 | 27.1 | An infant buckled into a rear-facing child passenger seat. |
| steering | 29 | 29.1 | A driver holding the steering wheel with hands at the nine and three o’clock positions. |
| back-up | 30 | 30.1 | A driver turned to look rearward through the back window while the vehicle reverses. |
| equal-arrival | 31 | 31.2 | Overhead four-way stop, with cars on the approaches and arrows marking the example movement |
| flash-red | 32 | 32.3 | Traffic signal with a flashing round red light |
| red-arrow | 32 | 32.4 | Traffic signal displaying a steady red arrow pointing right |
| steady-yellow | 32 | 32.5 | Three-light traffic signal with the middle yellow lens lit |
| flash-yellow | 32 | 32.6 | Traffic signal with a flashing round yellow light |
| yellow-turn | 32 | 32.8 | Traffic signal with a flashing yellow left arrow |
| green-arrow | 32 | 32.10 | Traffic signal displaying a steady green arrow pointing left |
| warn-sign | 33 | 33.1 | Yellow diamond with a black cross |
| divided-highway-begins | 33 | 33.7 | Yellow diamond with two black arrows curving away from a black divider near the top of the sign |
| divided-highway-ends | 33 | 33.8 | Yellow diamond warning sign with two black arrows bending around a divider near the bottom. |
| lane-ends-sign | 33 | 33.9 | Yellow diamond warning sign with a straight left line and a right line bending toward it. |
| sharp-curve-sign | 33 | 33.14 | Yellow rectangle with a single black chevron pointing right |
| deer | 50 | 33.21 | Yellow diamond warning sign with the silhouette of a deer |
| rr-sign | 33 | 33.26 | Round yellow sign marked with an X and two Rs |
| regulatory-signs | 35 | 35.1 | White square with a black left arrow crossed out by a red circle and slash |
| stop-sign | 35 | 35.15 | Red octagon with white STOP lettering |
| yield-sign | 35 | 35.16 | Downward-pointing red-and-white triangle |
| guide-signs | 36 | 36.2 | Green destination signs reading Spearfish 10 / Rapid City 59, 41st Street 1 Mile and Custer State Park 3 Miles. |
| white-lines | 36 | 36.6 | One white arrow points up in each lane, with a broken white line between the lanes. |
| slow-triangle | 65 | 36.8 | An orange triangle bordered in red on the back of a vehicle |
| crosswalk | 37 | 37.1 | Overhead views of three marked crossings with stopped cars and a stop sign beside each crossing |
| center-turn | 37 | 37.3 | A shared center lane with opposing left-turn arrows and solid and broken yellow borders |
| two-point-turnabout | 38 | 38.1 | Overhead sequence of a car backing right from a road into a driveway |
| multi-lane-turn | 38 | 38.3 | Overhead intersection with parallel dotted turn paths for cars in adjacent lanes |
| three-point-turnabout | 38 | 38.4 | Overhead sequence of four vehicle positions and curved paths across a two-lane road |
| roundabout | 39 | 39.1 | Overhead view of a roundabout with yield markings at the entries, counterclockwise circulating arrows, circulating and entering cars, and the truck apron labeled |
| roundabout-lane-choice | 40 | 40.1 | Two-lane roundabout with blue and red vehicle paths and a black-and-white lane diagram |
| cloverleaf-weaving | 41 | 41.1 | Aerial view of Interstate 90 and Interstate 29 crossing with four looping ramps |
| school-bus | 43 | 43.1 | Two views of a school bus on an undivided road, from behind and from the opposing approach |
| downhill-parking | 43 | 43.2 | Three cars showing how their front wheels face for uphill and downhill curb parking |
| parking-hill | 43 | 43.3, 43.4 | Three cars showing how their front wheels face for uphill and downhill curb parking |
| parallel-park-position | 44 | 44.1 | Four overhead stages showing a green car backing between two parked cars |
| back-out-of-parking | 44 | 44.2 | Overhead view of cars in parking stalls and a car backing out at an angle |
| bicycle-gap | 52 | 52.1 | A car moving around a bicyclist with clear space left between them on a two-way road. |
| tailgater | 52 | 52.2 | A car holding a steady speed with another vehicle following behind it. |
| truck-blind | 56 | 56.1 | Diagram of the blind areas ahead of, beside and behind a large truck |
| hand-right | 56 | 56.2 | Three drawings showing a driver holding their hand straight out, up and down |
| skid | 57 | 57.1 | Two illustrations of a car skidding and its steering-wheel direction |
| emergency-moving | 64 | 64.1 | Illustrations of a fire vehicle, police vehicle and ambulance |
| work-zone | 66 | 66.1 | Construction equipment used in work zones: an excavator, a dump truck and a backhoe. |
| snowplow | 67 | 67.1 | Driver’s view of a snowplow ahead on a snowy roadway |

## Printed forms used in the app

| Placement | Page | Review crop | Question |
| --- | --- | --- | --- |
| 68.1 | 68 | review-divided-begins | printed review crop, question 4 |
| 68.2 | 68 | review-chevron | printed review crop, question 5 |
