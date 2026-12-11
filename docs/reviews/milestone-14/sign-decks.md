# Sign decks, matching, flashcards and memory pairs

Generated from `src/features/signs.tsx`, `manual-figures.json`,
`manual-evidence.json`, `content.json` and `recall.json`. The recognition
decks show the manual crop and ask for the action; each scene offers the keyed
meaning first plus the other two options of the same sign's practice item
(shuffled on screen). Every crop was re-verified against its printed page in
`sign-renders.md`; the answer must match the depicted direction and meaning.

## Road sign recognition decks (47 signs)

Original deck (first seven, used by Matching): `stop-sign`, `yield-sign`, `warn-sign`, `rr-sign`, `slow-triangle`, `divided-highway-begins`, `sharp-curve-sign`.
Expanded deck: the remaining 40.

| Sign | Printed page | Expected action (keyed) | Alternate meanings offered (both wrong for this crop) | Evidence section |
| --- | ---: | --- | --- | --- |
| `stop-sign` | 35 | Make a complete stop | Roll through if nobody is visible · Stop only if vehicles are approaching | Stop Sign |
| `yield-sign` | 35 | Let conflicting traffic go first | Proceed because traffic must stop for you · Always stop for exactly three seconds | Yield Sign |
| `warn-sign` | 33 | Crossroad ahead | A road closed to all traffic · A hospital entrance only | Warning Signs |
| `rr-sign` | 33 | Railroad crossing ahead | No vehicles allowed · Four-way stop ahead | Railroad Crossing Warning Signs |
| `slow-triangle` | 65 | Vehicle traveling below 25 mph | A vehicle with priority over emergency vehicles · A closed road ahead | Slow-Moving Vehicles |
| `divided-highway-begins` | 33 | A divided highway begins | A divided highway ends · A railway crosses the road | Warning Signs |
| `sharp-curve-sign` | 33 | A sharp curve | A series of curves · An added travel lane | Warning Signs |
| `side-road-sign` | 33 | A side road enters from the right | A side road enters from the left · A crossroad ahead | Warning Signs |
| `t-intersection-sign` | 33 | The road ends at another road | A road that splits into a Y · A side road joining from the right | Warning Signs |
| `y-intersection-sign` | 33 | The road splits ahead | A road that ends at another road · A crossroad where a road passes straight through | Warning Signs |
| `curvy-road-sign` | 33 | A series of curves | It has one sharp right turn · It is being repaved | Warning Signs |
| `right-curve-sign` | 33 | A curve to the right | A right turn lane · A side road entering from the right | Warning Signs |
| `divided-highway-ends` | 33 | The divided highway ends | A divided highway begins · The right lane ends | Warning Signs |
| `lane-ends-sign` | 33 | The right lane ends ahead | The left lane ends · A new lane is added | Warning Signs |
| `merging-traffic-sign` | 33 | Traffic merges into your lane | Traffic leaves to the right · The road divides | Warning Signs |
| `added-lane-sign` | 33 | A new lane joins from the left without a merge | A new lane that joins from the right without a merge · A lane that merges into yours | Warning Signs |
| `signal-ahead-sign` | 33 | A traffic signal controls the intersection | A stop sign · A railroad crossing | Warning Signs |
| `stop-ahead-sign` | 33 | A stop sign is ahead | Turn left · Yield to cross traffic | Warning Signs |
| `school-crossing-sign` | 33 | Children may be crossing | A school bus parked on the road · A playground entrance | Warning Signs |
| `pedestrian-crossing-sign` | 33 | Pedestrians may cross here | A pedestrian-only street · A hiking trail crossing | Warning Signs |
| `share-road-bicycles-sign` | 33 | Bicycles use this road | A bicycle race ahead · Bicycles parked along the road | Warning Signs |
| `bicycle-crossing-sign` | 33 | Bicycles cross the road here | A bicycle lane begins · Bicycles must leave the road | Warning Signs |
| `slippery-when-wet-sign` | 33 | The road is slippery when wet | A flooded road ahead · A car wash ahead | Warning Signs |
| `steep-hill-sign` | 33 | A steep hill ahead | A narrow bridge · A tunnel | Warning Signs |
| `roundabout-ahead-sign` | 33 | A roundabout is ahead | A detour · A divided highway | Warning Signs |
| `low-clearance-sign` | 33 | The clearance height of the structure | The weight limit of the road · The distance to the bridge | Warning Signs |
| `advisory-speed-plate` | 33 | A recommended speed for the hazard | The legal speed limit · The minimum speed | Warning Signs |
| `crossbuck-sign` | 33 | The place where the tracks cross | A crossing gate · A train station | Railroad Crossing Warning Signs |
| `rail-emergency-sign` | 34 | Report an emergency at the crossing | The train schedule · The speed of the trains | Railroad Emergency Notification System (ENS) |
| `road-closed-sign` | 34 | The road is closed | The road is open for local traffic · The road is closed only at night | Work Zone Signs |
| `rail-crossing-tracks` | 34 | How many tracks there are | The speed of the trains · The crossing mile marker | Railroad Crossing Warning Signs |
| `active-crossing-lights` | 34 | A train is coming | Cross before the train arrives · Drive around the closed gate | Railroad Crossing Warning Signs |
| `no-right-turn-sign` | 35 | No right turn | A left turn · A U-turn | Regulatory Signs |
| `no-u-turn-sign` | 35 | No U-turn | A right turn · A lane change | Regulatory Signs |
| `straight-only-sign` | 35 | Continue straight | Turn right only · Turn left only | Regulatory Signs |
| `left-turn-only-sign` | 35 | Turn left | A right turn · A lane change | Regulatory Signs |
| `straight-or-right-sign` | 35 | Go straight or turn right | Left or a right turn · Straight or a left turn | Regulatory Signs |
| `no-parking-sign` | 35 | No parking | Pass another vehicle · Make a U-turn | Regulatory Signs |
| `do-not-enter-sign` | 35 | Do not enter this road | Stop and wait · No trucks allowed | Regulatory Signs |
| `fines-double-sign` | 35 | Speeding fines are doubled in a work zone | The speed limit doubles · Two lanes are closed | Regulatory Signs |
| `left-turn-yield-sign` | 35 | Yield before turning left on green | Go ahead with the right-of-way · Wait for a left-turn arrow | Regulatory Signs |
| `speed-limit-signs` | 35 | A maximum and a minimum speed | The maximum speed for both directions · The work-zone speed | Speed Limit Signs |
| `do-not-pass-sign` | 35 | Passing is prohibited | Make a U-turn · Turn left | Regulatory Signs |
| `no-passing-pennant` | 35 | A no-passing zone begins | The end of a divided highway · A passing lane begins | No Passing Signs |
| `one-way` | 35 | Travel only in the direction shown | In either direction with caution · In the opposite direction if the road is empty | One-Way Street |
| `regulatory-signs` | 35 | A rule you must obey | Services such as fuel or lodging · Roadside scenery and recreation areas | Regulatory Signs |
| `center-lane-only-sign` | 37 | Left turns from either direction | Passing slower traffic · Fast through traffic | Shared Center Lane |

## Matching board

The match drill pairs the first seven crops with their keyed meanings (stop,
yield, crossroad, railroad, slow-moving vehicle, divided highway begins, sharp
curve). Each pair uses the same crop and meaning as the recognition scene, so a
match can only be earned with the correct sign reading.

## Flashcard deck (6 cards)

| Card | Item used | Keyed answer |
| --- | --- | --- |
| `following` | recall | At least four seconds |
| `fog` | practice | Low beams |
| `lane-change` | practice | A shoulder check toward that lane |
| `abs` | practice | Press firmly and keep pressure on |
| `parking-hill` | recall | Left, away from the curb |
| `tire-blowout` | practice | Hold the wheel firmly and ease off the accelerator |

## Memory pairs (3 cue/answer pairs)

| Pair | Cue | Answer |
| --- | --- | --- |
| `following` | Dry-road following gap | At least four seconds |
| `fog` | Headlights in fog | Low beams |
| `lane-change` | Check beside your car | Look over your shoulder |

All four activities resolve through the same concept data used by the scored
items, and each matched pair shows its manual source passage.
