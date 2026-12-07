# Manual placement inventory (v0.9.0)

The pinned manual prints **147 image placements**: **141 instructional figures** and **six reference-only placements**. This inventory is the versioned map from each printed placement to the lesson that teaches it and the scored question that depends on it. A figure counts as covered when a learner can study it and answer a scored question that depends on interpreting it; the printed page or the reader alone is not coverage.

- Source: `public/manual/driver-license-manual-2025-english.pdf` · sha256 `bd7897cddb86a4956d579c1c3b38664437a8fe3c126815496eae4ab6abc440ea`
- Baseline: v0.8.1 (b6b87d9)
- Reconciliation: `node scripts/verify-manual-placements.mjs` counts the image draws in the PDF itself, page by page, and matches the 147 rows below. The same count is compared in CI.
- Coverage: every instructional row names a figure crop, the concept that teaches it, and the scored item that shows the crop before the answer. The six reference rows carry a page-specific educational reason.
- Catalog: 135 figures (81 new crops from the pinned PDF, 50 reused assets), 253 concepts.

## Reference-only placements

- **1.1** (p. 1) — Cover and publisher branding: state name, department logo, Mount Rushmore photo and office address. It carries no driving decision.
- **15.1** (p. 15) — Donor registry QR code. Joining the registry is not a driving decision.
- **15.2** (p. 15) — NMDP donor program logo. Branding, not a driving decision.
- **16.1** (p. 16) — Donate Life logo. Branding, not a driving decision.
- **16.2** (p. 16) — Dakota Lions Sight and Health logo. Branding, not a driving decision.
- **16.3** (p. 16) — LifeSource logo. Branding, not a driving decision.

## Full inventory

| Placement | Page | Figure | What it shows | Taught by | Scored item |
| --- | --- | --- | --- | --- | --- |
| 1.1 | 1 | — | Reference only | — | — |
| 2.1 | 2 | move-over-lane | Diagram of a two-lane highway with a car stopped on the shoulder beside a warning sign, as another car passes in the travel lane. | Move over for amber lights (Sharing the Road · Emergency Vehicles) | practice |
| 15.1 | 15 | — | Reference only | — | — |
| 15.2 | 15 | — | Reference only | — | — |
| 16.1 | 16 | — | Reference only | — | — |
| 16.2 | 16 | — | Reference only | — | — |
| 16.3 | 16 | — | Reference only | — | — |
| 19.1 | 19 | driver-phone | Photograph of a driver holding a phone to the ear with one hand while the other hand is on the wheel. | Phones take your attention (Be in Shape to Drive · Driver Distractions) | practice |
| 21.1 | 21 | drink-equivalents | Chart of four drinks in a row: a glass of beer, a glass of malt liquor, a glass of wine and a glass of distilled spirits, each labeled with its alcohol percentage. | Four drinks, one standard (Be in Shape to Drive · Alcohol, Other Drugs, and Driving) | practice |
| 21.2 | 21 | think-sign | Photograph of a white diamond-shaped sign on a post beside a rural highway with a red X symbol and the word THINK. | THINK memorial signs (Be in Shape to Drive · Alcohol, Other Drugs, and Driving) | practice |
| 23.1 | 23 | vehicle-check | Illustration of a family standing beside a car, with one person looking down at a wheel. | Check the vehicle before you drive (Before You Drive · Inspecting Your Vehicle) | practice |
| 23.2 | 23 | pressure-gauge | Illustration of a tire pressure gauge attached to a tire valve, with a dial showing the reading. | Two tire checks (Before You Drive · Inspecting Your Vehicle) | practice |
| 23.3 | 23 | tire-tread | Penny held at the tire tread for a depth check | Two tire checks (Before You Drive · Inspecting Your Vehicle) | practice |
| 25.1 | 25 | seat-position | A driver’s right foot on the brake pedal with the heel resting on the floor. | Sit for control (Before You Drive · Adjusting Your Seat) | practice |
| 25.2 | 25 | mirrors | Diagram titled Enhanced Mirror Settings showing the rear view area and the wider left and right mirror views, with blind spots marked. | Adjust mirrors first (Before You Drive · Adjusting Your Mirrors) | practice |
| 25.3 | 25 | seat-belt | Two photos of a driver wearing a seat belt: the shoulder harness crossing the chest and the lap belt. | Wear the belt correctly (Before You Drive · Using Seatbelts) | practice |
| 26.1 | 26 | occupant-motion | Drawing of a car in a collision, with the impact marked and an occupant shown moving forward inside the car. | Restraints hold you in place (Before You Drive · Air Bags) | practice |
| 27.1 | 27 | child-rear | An infant buckled into a rear-facing child passenger seat. | Restrain children in the rear seat (Before You Drive · Child Passenger Safety Laws) | practice |
| 29.1 | 29 | steering | A driver holding the steering wheel with hands at the nine and three o’clock positions. | Steady hand position (Basic Driving · Steering) | practice |
| 30.1 | 30 | back-up | A driver turned to look rearward through the back window while the vehicle reverses. | Look and back slowly (Basic Driving · Backing Up) | practice |
| 31.1 | 31 | pedestrian-beacon | Photograph of a pedestrian hybrid beacon over a crosswalk, with a red signal and a sign reading Crosswalk Stop on Red. | Pedestrian hybrid beacon (Rules of the Road · Traffic Control Devices) | practice |
| 31.2 | 31 | equal-arrival | Overhead four-way stop, with cars on the approaches and arrows marking the example movement | At the same time (Rules of the Road · Yielding Right-of-Way) | practice |
| 31.3 | 31 | four-way-vertical | Overhead view of a four-way stop with cars and arrows marking a vertical movement through the intersection. | At the same time (Rules of the Road · Yielding Right-of-Way) | variant |
| 32.1 | 32 | signal-heads | Three traffic signal heads side by side, each with one lens lit. | Signal lens order (Rules of the Road · Traffic Signals) | practice |
| 32.2 | 32 | steady-red | Traffic signal head with a round red lens lit. | Right on red (Rules of the Road · Traffic Signals) | practice |
| 32.3 | 32 | flash-red | Traffic signal with a flashing round red light | Flashing red (Rules of the Road · Traffic Signals) | practice |
| 32.4 | 32 | red-arrow | Traffic signal displaying a steady red arrow pointing right | Red arrow (Rules of the Road · Traffic Signals) | practice |
| 32.5 | 32 | steady-yellow | Three-light traffic signal with the middle yellow lens lit | Steady yellow (Rules of the Road · Traffic Signals) | practice |
| 32.6 | 32 | flash-yellow | Traffic signal with a flashing round yellow light | Flashing yellow (Rules of the Road · Traffic Signals) | practice |
| 32.7 | 32 | steady-yellow-arrow | Traffic signal head showing a steady yellow arrow pointing left. | When a protected turn is ending (Rules of the Road · Traffic Signals) | practice |
| 32.8 | 32 | yellow-turn | Traffic signal with a flashing yellow left arrow | Flashing yellow arrow (Rules of the Road · Traffic Signals) | practice |
| 32.9 | 32 | steady-green | Traffic signal head with a round green lens lit. | Wait for a clear intersection on green (Rules of the Road · Traffic Signals) | practice |
| 32.10 | 32 | green-arrow | Traffic signal displaying a steady green arrow pointing left | Follow a green arrow (Rules of the Road · Traffic Signals) | practice |
| 33.1 | 33 | warn-sign | Yellow diamond with a black cross | Cross road ahead (Rules of the Road · Traffic Signs) | practice |
| 33.2 | 33 | side-road-sign | Yellow diamond warning sign with a black vertical line and a branch line to the right. | Side road ahead (Rules of the Road · Traffic Signs) | practice |
| 33.3 | 33 | t-intersection-sign | Yellow diamond warning sign with a black letter T. | T-intersection ahead (Rules of the Road · Traffic Signs) | practice |
| 33.4 | 33 | y-intersection-sign | Yellow diamond warning sign with a black letter Y. | Y-intersection ahead (Rules of the Road · Traffic Signs) | practice |
| 33.5 | 33 | curvy-road-sign | Yellow diamond warning sign with a black S-shaped arrow. | Curvy road ahead (Rules of the Road · Traffic Signs) | practice |
| 33.6 | 33 | right-curve-sign | Yellow diamond warning sign with a black arrow bending to the right. | Right curve ahead (Rules of the Road · Traffic Signs) | practice |
| 33.7 | 33 | divided-highway-begins | Yellow diamond with two black arrows curving away from a black divider near the top of the sign | Divided highway begins (Rules of the Road · Traffic Signs) | practice |
| 33.8 | 33 | divided-highway-ends | Yellow diamond warning sign with two black arrows bending around a divider near the bottom. | Divided highway ends (Rules of the Road · Traffic Signs) | practice |
| 33.9 | 33 | lane-ends-sign | Yellow diamond warning sign with a straight left line and a right line bending toward it. | Lane ends ahead (Rules of the Road · Traffic Signs) | practice |
| 33.10 | 33 | merging-traffic-sign | Yellow diamond warning sign with a black vertical arrow and a curved arrow joining it from the left. | Merging traffic ahead (Rules of the Road · Traffic Signs) | practice |
| 33.11 | 33 | added-lane-sign | Yellow diamond warning sign with a black arrow curving in from the left to join a straight vertical arrow. | Added lane ahead (Rules of the Road · Traffic Signs) | practice |
| 33.12 | 33 | signal-ahead-sign | Yellow diamond warning sign with a black signal face showing three lenses. | Traffic signal ahead (Rules of the Road · Traffic Signs) | practice |
| 33.13 | 33 | stop-ahead-sign | Yellow diamond warning sign with a black upward arrow above a red octagon. | Stop sign ahead (Rules of the Road · Traffic Signs) | practice |
| 33.14 | 33 | sharp-curve-sign | Yellow rectangle with a single black chevron pointing right | Sharp curve warning (Rules of the Road · Traffic Signs) | practice |
| 33.15 | 33 | curve-advisory-sign | Yellow diamond warning sign for a curve with a smaller rectangular plate reading 35 MPH below it. | Advisory speed for a curve (Rules of the Road · Traffic Signs) | practice |
| 33.16 | 33 | school-crossing-sign | Fluorescent yellow-green diamond sign showing two walking children. | School crossing ahead (Rules of the Road · Traffic Signs) | practice |
| 33.17 | 33 | pedestrian-crossing-sign | Fluorescent yellow-green diamond sign showing a person walking. | Pedestrian crossing ahead (Rules of the Road · Traffic Signs) | practice |
| 33.18 | 33 | share-road-bicycles-sign | Yellow diamond warning sign showing a bicycle beside the words Share the Road. | Share the road with bicycles (Rules of the Road · Traffic Signs) | practice |
| 33.19 | 33 | bicycle-crossing-sign | Yellow diamond warning sign showing a bicycle. | Bicycle crossing ahead (Rules of the Road · Traffic Signs) | practice |
| 33.20 | 33 | slippery-when-wet-sign | Yellow diamond warning sign showing a car above wavy skid marks. | Slippery when wet (Rules of the Road · Traffic Signs) | practice |
| 33.21 | 33 | deer | Yellow diamond warning sign with the silhouette of a deer | Watch for more deer (Safe Driving Tips · Visual Search) | practice |
| 33.22 | 33 | steep-hill-sign | Yellow diamond warning sign showing a truck on a steep slope. | Steep hill ahead (Rules of the Road · Traffic Signs) | practice |
| 33.23 | 33 | roundabout-ahead-sign | Yellow diamond warning sign showing three arrows in a circle. | Roundabout ahead (Rules of the Road · Traffic Signs) | practice |
| 33.24 | 33 | low-clearance-sign | Yellow diamond sign reading 12 feet 6 inches above a downward arrow. | Low clearance ahead (Rules of the Road · Traffic Signs) | practice |
| 33.25 | 33 | advisory-speed-plate | Small yellow rectangular plate reading 35 M.P.H. | Advisory speed plate (Rules of the Road · Traffic Signs) | practice |
| 33.26 | 33 | rr-sign | Round yellow sign marked with an X and two Rs | Railroad warning (Rules of the Road · Traffic Signs) | practice |
| 33.27 | 33 | crossbuck-sign | White X-shaped sign with black lettering mounted on a post. | Crossbuck at the crossing (Rules of the Road · Traffic Signs) | practice |
| 34.1 | 34 | rail-emergency-sign | Blue rectangular sign with a phone number and a crossing identification code. | Rail emergency sign (Rules of the Road · Traffic Signs) | practice |
| 34.2 | 34 | work-zone-orange | Row of orange work-zone signs: Flagger Ahead, Workers Ahead, Road Construction 500 FT, One Lane Road 1000 FT and a Detour arrow. Panels: flagger ahead. | Orange means work zone (Rules of the Road · Traffic Signs) | practice |
| 34.3 | 34 | work-zone-orange | Row of orange work-zone signs: Flagger Ahead, Workers Ahead, Road Construction 500 FT, One Lane Road 1000 FT and a Detour arrow. Panels: workers ahead. | Orange means work zone (Rules of the Road · Traffic Signs) | practice |
| 34.4 | 34 | work-zone-orange | Row of orange work-zone signs: Flagger Ahead, Workers Ahead, Road Construction 500 FT, One Lane Road 1000 FT and a Detour arrow. Panels: road construction 500 ft. | Orange means work zone (Rules of the Road · Traffic Signs) | practice |
| 34.5 | 34 | work-zone-orange | Row of orange work-zone signs: Flagger Ahead, Workers Ahead, Road Construction 500 FT, One Lane Road 1000 FT and a Detour arrow. Panels: one lane road 1000 ft. | Orange means work zone (Rules of the Road · Traffic Signs) | practice |
| 34.6 | 34 | work-zone-orange | Row of orange work-zone signs: Flagger Ahead, Workers Ahead, Road Construction 500 FT, One Lane Road 1000 FT and a Detour arrow. Panels: detour arrow. | Orange means work zone (Rules of the Road · Traffic Signs) | practice |
| 34.7 | 34 | drum | Orange and white striped work-zone drum. | Channelizing devices (Rules of the Road · Traffic Signs) | practice |
| 34.8 | 34 | cone | Orange and white striped traffic cone. | Channelizing devices (Rules of the Road · Traffic Signs) | practice |
| 34.9 | 34 | tube | Orange and white striped flexible traffic tube on a base. | Channelizing devices (Rules of the Road · Traffic Signs) | practice |
| 34.10 | 34 | barricade | Orange and white striped barricade with a light on top. | Channelizing devices (Rules of the Road · Traffic Signs) | practice |
| 34.11 | 34 | road-closed-sign | White rectangular sign reading Road Closed above an orange and white striped barricade. | Road closed (Rules of the Road · Traffic Signs) | practice |
| 34.12 | 34 | rail-crossing-tracks | White crossbuck sign with a small panel below it showing a number. | How many tracks (Rules of the Road · Traffic Signs) | practice |
| 34.13 | 34 | active-crossing-lights | Railroad crossing signal with two round red lights below a crossbuck sign. | Active crossing lights (Rules of the Road · Traffic Signs) | practice |
| 34.14 | 34 | flagger-paddles | Two flaggers beside an intersection, one holding a round Stop paddle and one holding a round Slow paddle. | Flagger STOP and SLOW (Rules of the Road · Traffic Signs) | practice |
| 35.1 | 35 | regulatory-signs | White square with a black left arrow crossed out by a red circle and slash | Recognize a regulatory sign (Rules of the Road · Traffic Signs) | practice |
| 35.2 | 35 | no-right-turn-sign | White square sign with a black arrow turning right, covered by a red circle and slash. | No right turn (Rules of the Road · Traffic Signs) | practice |
| 35.3 | 35 | no-u-turn-sign | White square sign with a black U-shaped arrow, covered by a red circle and slash. | No U-turn (Rules of the Road · Traffic Signs) | practice |
| 35.4 | 35 | straight-only-sign | White square sign with a single black upward arrow. | Straight only (Rules of the Road · Traffic Signs) | practice |
| 35.5 | 35 | left-turn-only-sign | White square sign with a single black arrow pointing left. | Left turn only (Rules of the Road · Traffic Signs) | practice |
| 35.6 | 35 | straight-or-right-sign | White square sign with a black arrow that branches straight and to the right. | Straight or turn (Rules of the Road · Traffic Signs) | practice |
| 35.7 | 35 | no-parking-sign | White rectangular sign with a black letter P under a red circle and slash. | No parking (Rules of the Road · Traffic Signs) | practice |
| 35.8 | 35 | do-not-enter-sign | Red square sign with a white bar and the words Do Not Enter. | Do not enter (Rules of the Road · Traffic Signs) | practice |
| 35.9 | 35 | fines-double-sign | White rectangular sign with the words Fines Double in black letters. | Fines double in work zones (Rules of the Road · Traffic Signs) | practice |
| 35.10 | 35 | left-turn-yield-sign | White rectangular sign reading Left Turn Yield on Green with a green circle below. | Left turn yield on green (Rules of the Road · Traffic Signs) | practice |
| 35.11 | 35 | speed-limit-signs | Two black-and-white speed limit signs side by side, one with a minimum speed below the maximum and one showing a lower limit. | Maximum and minimum speeds (Rules of the Road · Traffic Signs) | practice |
| 35.12 | 35 | one-way | Horizontal black sign with a white arrow pointing left and the words One Way. | One-way signs (Rules of the Road · Traffic Signs) | practice |
| 35.13 | 35 | do-not-pass-sign | Vertical white sign with the black words Do Not Pass and a black border. | Do not pass (Rules of the Road · Traffic Signs) | practice |
| 35.14 | 35 | no-passing-pennant | Yellow pennant-shaped sign with black lettering, mounted on a post. | No passing zone pennant (Rules of the Road · Traffic Signs) | practice |
| 35.15 | 35 | stop-sign | Red octagon with white STOP lettering | STOP (Rules of the Road · Traffic Signs) | practice |
| 35.16 | 35 | yield-sign | Downward-pointing red-and-white triangle | YIELD (Rules of the Road · Traffic Signs) | practice |
| 36.1 | 36 | route-markers | Four route marker signs in a row: an interstate shield, a U.S. route shield, a state route marker and a county route marker. | Route markers (Rules of the Road · Traffic Signs) | practice |
| 36.2 | 36 | guide-signs | Green destination signs reading Spearfish 10 / Rapid City 59, 41st Street 1 Mile and Custer State Park 3 Miles. | Guide signs point the way (Rules of the Road · Traffic Signs) | practice |
| 36.3 | 36 | marking-purpose | Four road diagrams: a double yellow line with passing prohibited in both directions, a dashed yellow line with passing permitted on your side, a dashed yellow line with passing permitted for the other direction, and a one-way road with a dashed white line. Panels: double solid yellow. | What markings do (Rules of the Road · Pavement Markings) | practice |
| 36.4 | 36 | marking-purpose | Four road diagrams: a double yellow line with passing prohibited in both directions, a dashed yellow line with passing permitted on your side, a dashed yellow line with passing permitted for the other direction, and a one-way road with a dashed white line. Panels: solid and broken yellow. | What markings do (Rules of the Road · Pavement Markings) | practice |
| 36.5 | 36 | marking-purpose | Four road diagrams: a double yellow line with passing prohibited in both directions, a dashed yellow line with passing permitted on your side, a dashed yellow line with passing permitted for the other direction, and a one-way road with a dashed white line. Panels: broken yellow. | What markings do (Rules of the Road · Pavement Markings) | practice |
| 36.6 | 36 | white-lines | One white arrow points up in each lane, with a broken white line between the lanes. | White lane markings (Rules of the Road · Pavement Markings) | practice |
| 36.7 | 36 | rest-area-sign | Blue rectangular service sign with a white rest area symbol and an arrow. | Rest area ahead (Rules of the Road · Traffic Signs) | practice |
| 36.8 | 36 | slow-triangle | An orange triangle bordered in red on the back of a vehicle | Slow-moving vehicle emblem (Sharing the Road · Slow-Moving Vehicles) | practice |
| 37.1 | 37 | crosswalk | Overhead views of three marked crossings with stopped cars and a stop sign beside each crossing | People crossing (Sharing the Road · Pedestrians) | practice |
| 37.2 | 37 | center-lane-only-sign | Vertical white sign reading Center Lane and Only above and below two black arrows curving in opposite directions. | Center lane only (Rules of the Road · Other Lane Controls) | practice |
| 37.3 | 37 | center-turn | A shared center lane with opposing left-turn arrows and solid and broken yellow borders | Shared center lane (Rules of the Road · Other Lane Controls) | practice |
| 38.1 | 38 | two-point-turnabout | Overhead sequence of a car backing right from a road into a driveway | Use a driveway for a two-point turnabout (General Driving · Turning and Turnabouts) | practice |
| 38.2 | 38 | forward-two-point-turnabout | Overhead diagram of a car driving forward into a driveway and backing out to the opposite direction. | Forward two-point turnabout (General Driving · Turning and Turnabouts) | practice |
| 38.3 | 38 | multi-lane-turn | Overhead intersection with parallel dotted turn paths for cars in adjacent lanes | Stay in your lane through the turn (General Driving · Turning and Turnabouts) | practice |
| 38.4 | 38 | three-point-turnabout | Overhead sequence of four vehicle positions and curved paths across a two-lane road | Know when to use a three-point turn (General Driving · Turning and Turnabouts) | practice |
| 39.1 | 39 | roundabout | Overhead view of a roundabout with yield markings at the entries, counterclockwise circulating arrows, circulating and entering cars, and the truck apron labeled | Roundabout entries (General Driving · Intersections) | practice |
| 39.2 | 39 | u-turn-path | Overhead diagram of a two-lane road with a car following a U-shaped path across the center line to face the other way. | The U-turn path (General Driving · Turning and Turnabouts) | practice |
| 40.1 | 40 | roundabout-lane-choice | Two-lane roundabout with blue and red vehicle paths and a black-and-white lane diagram | Choose a roundabout lane before entry (General Driving · Intersections) | practice |
| 41.1 | 41 | cloverleaf-weaving | Aerial view of Interstate 90 and Interstate 29 crossing with four looping ramps | Watch for weaving at cloverleaf interchanges (General Driving · Intersections) | practice |
| 42.1 | 42 | ddi-path | Overhead diagram of a diverging diamond interchange with colored paths crossing between two signalized intersections. | A path through the diverging diamond (General Driving · Intersections) | practice |
| 43.1 | 43 | school-bus | Two views of a school bus on an undivided road, from behind and from the opposing approach | Stopped school bus (General Driving · Rules for School Buses) | practice |
| 43.2 | 43 | downhill-parking | Three cars showing how their front wheels face for uphill and downhill curb parking Panels: downhill, wheels turned. | Downhill parking (General Driving · Parking) | practice |
| 43.3 | 43 | parking-hill | Three cars showing how their front wheels face for uphill and downhill curb parking Panels: uphill with curb. | Uphill with a curb (General Driving · Parking) | practice |
| 43.4 | 43 | parking-hill | Three cars showing how their front wheels face for uphill and downhill curb parking Panels: uphill without curb. | Uphill without a curb (General Driving · Parking) | practice |
| 43.5 | 43 | no-parking-sign | White rectangular sign with a black letter P under a red circle and slash. | No parking (Rules of the Road · Traffic Signs) | practice |
| 44.1 | 44 | parallel-park-position | Four overhead stages showing a green car backing between two parked cars | Set up and finish a parallel park (General Driving · Parking) | practice |
| 44.2 | 44 | back-out-of-parking | Overhead view of cars in parking stalls and a car backing out at an angle | Back straight before turning out of a parking space (General Driving · Parking) | practice |
| 44.3 | 44 | back-out-angled | Overhead view of cars in angled parking stalls and one car backing out. | Backing out of an angled space (General Driving · Parking) | practice |
| 49.1 | 49 | arm-signals | Three drawings of a driver showing left-arm signals in three positions. | Left-arm turn signals (Safe Driving Tips · Communicating) | practice |
| 50.1 | 50 | curve-entry | Diagram of a curved road with a car on the curve and arrows marked in the roadway. | Slow before entering a curve (Safe Driving Tips · Speed Management) | practice |
| 50.2 | 50 | deer-scene | A deer warning sign beside a windshield view of a deer standing on the road shoulder ahead. | Watch for more deer (Safe Driving Tips · Visual Search) | practice |
| 51.1 | 51 | sight-distance | Diagram of a road with a car and four vehicles ahead of it, with a four second sight distance marked below. | Four-second following distance (Safe Driving Tips · Cushion of Space (Space Management)) | practice |
| 51.2 | 51 | space-cushion | Overhead diagram of a car with arrows pointing forward and outward on every side. | A cushion of space all around (Safe Driving Tips · Cushion of Space (Space Management)) | practice |
| 51.3 | 51 | following-gap | Driver view of a car ahead with the gap between the two vehicles marked as four seconds. | Four-second following distance (Safe Driving Tips · Cushion of Space (Space Management)) | practice |
| 52.1 | 52 | bicycle-gap | A car moving around a bicyclist with clear space left between them on a two-way road. | Know the minimum bicycle gap (Sharing the Road · Bicyclists) | practice |
| 52.2 | 52 | tailgater | A car holding a steady speed with another vehicle following behind it. | Manage a tailgater (Safe Driving Tips · Cushion of Space (Space Management)) | practice |
| 54.1 | 54 | headlight-500 | Diagram of two cars showing the distance headlights are visible from the front and the rear, marked at 500 feet. | Use headlights so other drivers can see you (Safe Driving Tips · Communicating) | practice |
| 55.1 | 55 | warning-triangle | Drawing of a stalled car on the shoulder with a warning triangle standing on the road behind it and a distance marked beneath. | Warn traffic behind your stalled vehicle (Emergency Situations and Avoiding Crashes · Vehicle Malfunctions) | practice |
| 56.1 | 56 | truck-blind | Diagram of the blind areas ahead of, beside and behind a large truck | Truck blind areas (Sharing the Road · Large Trucks and Buses) | practice |
| 56.2 | 56 | hand-right | Three drawings showing a driver holding their hand straight out, up and down | Hand signal for a right turn (Safe Driving Tips · Communicating) | practice |
| 57.1 | 57 | skid | Two illustrations of a car skidding and its steering-wheel direction | Recover traction (Emergency Situations and Avoiding Crashes · Emergencies and Avoiding Crashes) | practice |
| 59.1 | 59 | side-collision | Overhead drawing of a car being struck from the side with the impact marked. | If you are hit from the side (Emergency Situations and Avoiding Crashes · Crashes) | practice |
| 61.1 | 61 | school-speed-flashing | School zone sign reading School Speed 20 with the words when flashing at the bottom. | School speed when flashing (Sharing the Road · Pedestrians) | practice |
| 61.2 | 61 | yield-pedestrian-sign | Yellow and white sign with a yield symbol and a pedestrian figure, reading within crosswalk. | Yield within the crosswalk (Sharing the Road · Pedestrians) | practice |
| 61.3 | 61 | passing-bicyclist | A bicyclist riding on the road with a car approaching from the opposite direction. | Give cyclists room (Sharing the Road · Bicyclists) | practice |
| 62.1 | 62 | motorcycle-intersection | Overhead diagram of an intersection with a car and a motorcycle approaching from different directions. | Motorcycles at intersections (Sharing the Road · Motorcyclists) | practice |
| 62.2 | 62 | motorcycle-blindspot | Two mirror-view diagrams marking the areas beside a car, with a motorcycle shown in one of them. | Motorcycles in the blind spot (Sharing the Road · Motorcyclists) | practice |
| 62.3 | 62 | truck-bus-band | Three large vehicles in a row: a semi-truck, a motor coach and a school bus. | Truck blind areas (Sharing the Road · Large Trucks and Buses) | practice |
| 63.1 | 63 | truck-following | Driver view from close behind a truck, showing the back of the trailer ahead of the car dashboard. | Truck blind areas (Sharing the Road · Large Trucks and Buses) | practice |
| 63.2 | 63 | truck-turn | Overhead drawing of a truck swinging wide as it turns right at a corner. | Give trucks turning space (Sharing the Road · Large Trucks and Buses) | practice |
| 64.1 | 64 | emergency-moving | Illustrations of a fire vehicle, police vehicle and ambulance | Moving emergency vehicle (Sharing the Road · Emergency Vehicles) | practice |
| 65.1 | 65 | slow-tractor | An orange and red triangle emblem on a post above a yellow diamond sign showing a farm tractor. | Slow-moving vehicle emblem (Sharing the Road · Slow-Moving Vehicles) | practice |
| 65.2 | 65 | buggy-horse | Two yellow diamond warning signs, one showing a horse-drawn buggy and one showing a horseback rider. | Pass horses with care (Sharing the Road · Slow-Moving Vehicles) | practice |
| 66.1 | 66 | work-zone | Construction equipment used in work zones: an excavator, a dump truck and a backhoe. | Give work zones room (Special Driving Situations · Work Zones) | practice |
| 67.1 | 67 | snowplow | Driver’s view of a snowplow ahead on a snowy roadway | Snowplow space (Special Driving Situations · Winter Driving Safety Tips) | practice |
| 68.1 | 68 | review-divided-begins | Printed review figure: divided begins | Divided highway begins (Rules of the Road · Traffic Signs) | printed review, question 4 |
| 68.2 | 68 | review-chevron | Printed review figure: chevron | Sharp curve warning (Rules of the Road · Traffic Signs) | printed review, question 5 |

The inventory contains no unresolved rows: each instructional placement resolves to a real crop file, a live lesson and a scored item exercised by the unit and browser suites.
