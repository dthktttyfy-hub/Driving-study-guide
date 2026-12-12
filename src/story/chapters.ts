export type StoryEvidence = { page: number; excerpt: string }
export type StoryInteraction = 'spot' | 'predict'
export type StoryLocationId =
  | 'maple-street' | 'second-main' | 'library-lot'
  | 'prairie-deer' | 'prairie-pass' | 'prairie-gravel'
  | 'badlands-storm' | 'badlands-fog' | 'badlands-wet' | 'badlands-night'
export type StoryScene = {
  id: string
  conceptId: string
  interaction: StoryInteraction
  location: { id: StoryLocationId; name: string; alt: string }
  passengerLine: string
  prompt: string
  choices: readonly [string, string, string]
  outcomes: readonly [string, string, string]
  clue: string
  evidence: readonly StoryEvidence[]
}
export type StoryReward = {
  id: string
  kind: 'patch' | 'tool'
  title: string
  description: string
}
export type StoryChapter = {
  id: 'library-trip' | 'prairie-highway' | 'badlands-weather'
  title: string
  destination: string
  duration: string
  passenger: { id: 'nora'; name: string; role: string; reason: string }
  summary: string
  reward: StoryReward | null
  scenes: readonly StoryScene[]
  debrief: { title: string; summary: string; passengerLine: string }
}

const nora = {
  id: 'nora' as const,
  name: 'Nora',
  role: 'Your neighbor',
  reason: 'Her library books are due today, and the branch closes at six.',
}

export const chapters: readonly StoryChapter[] = [
  {
    id: 'library-trip',
    title: 'Trip to the library',
    destination: 'Library',
    duration: 'About 4 minutes',
    passenger: nora,
    summary: 'Drive Nora the short neighborhood route to the library before it closes.',
    reward: {
      id: 'library-route-patch',
      kind: 'patch',
      title: 'Library route patch',
      description: 'A neighborhood route patch for spotting the crosswalk, yielding at the all-way stop and checking behind the car.',
    },
    scenes: [
      {
        id: 'library-crosswalk',
        conceptId: 'crosswalk',
        interaction: 'spot',
        location: {
          id: 'maple-street',
          name: 'Maple Street, two blocks from home',
          alt: 'Neighborhood perspective on Maple Street with a marked crosswalk, an empty parked car, a lawn and tree, and a person stepping out between parked cars.',
        },
        passengerLine: 'I thought I saw someone move between those parked cars.',
        prompt: 'Nora spots movement between the parked cars. What should you look at first?',
        choices: [
          'Person stepping out between the parked cars',
          'Empty parked car',
          'Tree on the lawn',
        ],
        outcomes: [
          'You ease off the accelerator and cover the brake; the person steps into view and you stop with room to spare.',
          'You focus on the empty parked car and miss the person stepping out beside it, forcing a hard stop.',
          'You watch the tree on the lawn while the person steps into your path from between the cars.',
        ],
        clue: 'The person stepping off the curb between parked vehicles. When driving next to parked or stopped vehicles, pedestrians can walk out between these vehicles (p. 61).',
        evidence: [
          { page: 61, excerpt: 'When driving next to parked or stopped vehicles, pedestrians can walk out between these vehicles.' },
        ],
      },
      {
        id: 'library-junction',
        conceptId: 'equal-arrival',
        interaction: 'predict',
        location: {
          id: 'second-main',
          name: 'Second Avenue & Main Street',
          alt: 'Top-down four-way stop at Second Avenue and Main Street with your lime car and a violet car on your right stopped at the same time, and a third car across the intersection just now arriving.',
        },
        passengerLine: 'That violet car on the right stopped when we did. Who has to wait?',
        prompt: 'You and the violet car on your right stopped at the same time, and a third car across the intersection is just now arriving. Which car moves first?',
        choices: [
          'The car on your right',
          'Your car',
          'The car across the intersection',
        ],
        outcomes: [
          'The violet car on your right moves first, and you wait for it to clear the intersection.',
          'You move first and cut off the violet car on your right.',
          'You let the third car go first, but it arrived last and must wait for both of you.',
        ],
        clue: 'You and the violet car arrived together, so at an all-way stop you yield to the driver on your right (p. 31). The third car arrived last and waits for both of you.',
        evidence: [
          { page: 31, excerpt: 'The driver on your right at an all-way stop intersection if both of you arrive at the intersection at the same time' },
        ],
      },
      {
        id: 'library-backup',
        conceptId: 'back-up',
        interaction: 'spot',
        location: {
          id: 'library-lot',
          name: 'Library parking lot, at the driver door',
          alt: 'Library parking lot with parked cars and the library entrance. A child walks behind your parked car while you stand at the driver door before getting in.',
        },
        passengerLine: 'Before we get in—is anyone behind the car? I cannot see past the seats from here.',
        prompt: 'You are at the driver door before getting in. What do you check first?',
        choices: [
          'Look behind the vehicle before getting in',
          'Check the space beside the car',
          'Look at the library doors',
        ],
        outcomes: [
          'You walk to the back and see the child behind the car before getting in, then wait for them to clear.',
          'You check the space beside the car and get in, missing the child behind it.',
          'You watch the library doors and get in without looking behind the car.',
        ],
        clue: 'Children and small objects cannot be seen from the driver’s seat. Check behind the vehicle before getting in (p. 30).',
        evidence: [
          { page: 30, excerpt: "Check behind the vehicle before you get in. Children and small objects cannot be seen from the driver's seat." },
        ],
      },
    ],
    debrief: {
      title: 'Books returned, route learned',
      summary: 'You reached the library before closing and made the neighborhood trip a little safer on the way.',
      passengerLine: 'Thanks for the ride. I noticed more from the passenger seat than I expected.',
    },
  },
  {
    id: 'prairie-highway',
    title: 'Prairie highway',
    destination: 'the lake place',
    duration: 'About 4 minutes',
    passenger: {
      id: 'nora',
      name: 'Nora',
      role: 'Your neighbor',
      reason: 'She is picking up a shelf her sister left at the lake place before dark.',
    },
    summary: 'Cross the open prairie on a two-lane highway and a gravel road before the sun sets.',
    reward: {
      id: 'observation-notebook',
      kind: 'tool',
      title: 'Observation notebook',
      description: 'A field notebook for the clues you spot. Open it on a later trip to revisit a clue you discovered.',
    },
    scenes: [
      {
        id: 'prairie-deer',
        conceptId: 'deer',
        interaction: 'spot',
        location: {
          id: 'prairie-deer',
          name: 'Prairie highway, west of the river',
          alt: 'Dusk on a two-lane prairie highway with buttes on the horizon, a deer near the right shoulder, a reflector post and a distant farm sign.',
        },
        passengerLine: 'The sun is dropping and something moved by the shoulder—do you see it?',
        prompt: 'Nora catches movement at the edge of the headlights. What do you look for first?',
        choices: [
          'Deer stepping toward the road',
          'Reflector post beside the road',
          'Distant farm sign',
        ],
        outcomes: [
          'You ease off the accelerator and cover the brake. The deer steps to the edge and stops, and you pass slowly with room to spare.',
          'You watch the reflector post and miss the deer stepping into the road, forcing a hard stop.',
          'You read the farm sign while the deer moves into your lane from the shoulder.',
        ],
        clue: 'A deer near the shoulder at dusk. Deer are most active at dawn and dusk, so scan the roadside and watch for more than one (p. 50).',
        evidence: [
          { page: 50, excerpt: 'Deer are most active in the dusk and dawn hours, so be especially alert while driving during these times.' },
          { page: 50, excerpt: 'Scan the sides of the road to watch for the reflection of the vehicle headlights in the eyes of deer.' },
        ],
      },
      {
        id: 'prairie-pass',
        conceptId: 'pass-gap',
        interaction: 'predict',
        location: {
          id: 'prairie-pass',
          name: 'Two-lane highway near the grain elevator',
          alt: 'Two-lane prairie highway behind a slow grain truck with a passing gap ahead, rolling hills and a distant oncoming car.',
        },
        passengerLine: 'That grain truck is crawling. Can we get around it before the hills?',
        prompt: 'A slow truck ahead. When is it safe to pass on this two-lane highway?',
        choices: [
          'With a long, clear gap and no hill or curve ahead',
          'On the shoulder beside the truck',
          'Right after the curve at the hill',
        ],
        outcomes: [
          'You wait for a clear straight and a long gap, pass the truck, and return with room to spare.',
          'You try to pass on the shoulder; the truck drifts and you have to drop back sharply.',
          'You start the pass at the curve and meet oncoming traffic, forcing a hard brake.',
        ],
        clue: 'A pass at 55 mph needs about 10 seconds and over 1,600 feet—about one-third of a mile—of clear road. Wait for a gap you can see (p. 53).',
        evidence: [
          { page: 53, excerpt: 'At a speed of 55 mph, you need about 10 seconds to pass.' },
          { page: 53, excerpt: 'You must be able to see at least one-third of a mile or about 10 seconds ahead.' },
        ],
      },
      {
        id: 'prairie-gravel',
        conceptId: 'rural-gravel',
        interaction: 'spot',
        location: {
          id: 'prairie-gravel',
          name: 'Gravel road to the lake place',
          alt: 'Gravel road curving toward a lake with dust, a mailbox, and a cattle fence; the vehicle tires sit on loose stones.',
        },
        passengerLine: 'The pavement ends here. This road always feels slick when it is dry.',
        prompt: 'You turn onto the gravel road. What do you check first?',
        choices: [
          'Loose gravel and the road edge',
          'Mailbox beside the road',
          'Fence along the pasture',
        ],
        outcomes: [
          'You slow down and add following distance, keeping the vehicle centered on the gravel.',
          'You fix on the mailbox and drift toward the soft edge, where the tires dig in.',
          'You watch the fence line while the rear tires slip on the loose stones.',
        ],
        clue: 'Loose gravel reduces traction and the road edge may drop away. Reduce speed and increase following distance (p. 67).',
        evidence: [
          { page: 67, excerpt: 'Traction can be reduced on gravel or dirt roads. Reduce your speed and increase the following distance.' },
        ],
      },
    ],
    debrief: {
      title: 'Prairie miles, sharper eyes',
      summary: 'You crossed the open country and read the road where the pavement ends.',
      passengerLine: 'The prairie teaches you to look far ahead. I see why you watch the shoulders.',
    },
  },
  {
    id: 'badlands-weather',
    title: 'Badlands weather',
    destination: 'the Badlands',
    duration: 'About 5 minutes',
    passenger: {
      id: 'nora',
      name: 'Nora',
      role: 'Your neighbor',
      reason: 'She wants to see the storm light over the Badlands wall before the loop road closes.',
    },
    summary: 'Read the weather over the Badlands wall and bring the clues from earlier trips together.',
    reward: {
      id: 'badlands-weather-patch',
      kind: 'patch',
      title: 'Badlands weather patch',
      description: 'A storm-and-buttes patch for reading the road when the weather changes.',
    },
    scenes: [
      {
        id: 'badlands-storm',
        conceptId: 'rural-visibility',
        interaction: 'spot',
        location: {
          id: 'badlands-storm',
          name: 'Badlands overlook road',
          alt: 'Storm front over the Badlands buttes with rain darkening the highway ahead, a park sign and a wall of rock.',
        },
        passengerLine: 'That storm is moving fast. I can barely see where the road bends.',
        prompt: 'Rain is coming over the buttes. What do you look for first?',
        choices: [
          'Rain falling across the road ahead',
          'Park sign beside the road',
          'Layered rock in the buttes',
        ],
        outcomes: [
          'You spot the rain crossing the road and slow before the pavement turns slick.',
          'You read the park sign and hit the wet stretch at speed.',
          'You watch the buttes while the first rain sweeps across your lane.',
        ],
        clue: 'Hills and curves hide what is ahead. In areas of reduced vision, slow down and be ready to stop (p. 67).',
        evidence: [
          { page: 67, excerpt: 'In areas with reduced vision always reduce speed and be prepared to stop.' },
        ],
      },
      {
        id: 'badlands-fog',
        conceptId: 'fog',
        interaction: 'predict',
        location: {
          id: 'badlands-fog',
          name: 'Fog bank below the pass',
          alt: 'Fog bank over a two-lane road below the Badlands pass with your low beams glowing and a faint car ahead.',
        },
        passengerLine: 'The fog is swallowing the road. Which lights do we use?',
        prompt: 'The fog thickens below the pass. Which lights do you use?',
        choices: [
          'Low beams',
          'High beams',
          'Hazard lights',
        ],
        outcomes: [
          'You switch to low beams; the fog glows but the lane and shoulder stay readable.',
          'The high beams reflect off the fog and wash out the road ahead.',
          'The hazard lights blink while the lane markings disappear in the glare.',
        ],
        clue: 'In fog, rain or snow, use low beams. Light from high beams reflects off the moisture and makes it harder to see ahead (p. 66).',
        evidence: [
          { page: 66, excerpt: 'In fog, rain, or snow, use low beams.' },
          { page: 66, excerpt: 'Light from high beams may cause glare and make it more difficult to see ahead.' },
        ],
      },
      {
        id: 'badlands-wet',
        conceptId: 'hydroplaning',
        interaction: 'spot',
        location: {
          id: 'badlands-wet',
          name: 'Wet switchbacks below the wall',
          alt: 'Rain-slick road with a shallow puddle of standing water in your lane, wet rock walls, and a dry shoulder on the right.',
        },
        passengerLine: 'There is water sitting in the low spot up there, but it looks shallow.',
        prompt: 'Rain has left a shallow puddle in the low spot. What do you watch for first?',
        choices: [
          'Shallow water pooled in your lane',
          'Dry shoulder on the right',
          'Rock wall beside the road',
        ],
        outcomes: [
          'You slow before the shallow puddle so you lower the hydroplaning risk, and you know a deeper flooded roadway would call for another route.',
          'You aim at the dry shoulder and cross the puddle at speed, feeling the tires start to float.',
          'You watch the rock wall while the steering goes light over the water.',
        ],
        clue: 'A shallow puddle on wet pavement calls for slowing down before it (p. 50). A flooded roadway is different: do not drive through large standing water; find another route.',
        evidence: [
          { page: 50, excerpt: 'The best way to avoid traction loss from hydroplaning is to slow down in the rain or when the road is wet with pooled water or water puddles.' },
          { page: 50, excerpt: 'Flooded roadways--Do not drive through large bodies of standing water on a road. If you see a flooded roadway, find another route to get to your destination.' },
        ],
      },
      {
        id: 'badlands-finale',
        conceptId: 'night-glare',
        interaction: 'predict',
        location: {
          id: 'badlands-night',
          name: 'Badlands night road, past the wall',
          alt: 'Night road after the storm with oncoming headlights glaring on a wet windshield, a deer crossing sign, and the right edge of the lane marked by a white line.',
        },
        passengerLine: 'The storm is behind us, but these lights are blinding me.',
        prompt: 'Oncoming headlights glare across your wet windshield in deer country. What keeps your path safe?',
        choices: [
          'Slow down and look toward the right edge of your lane',
          'Stare into the oncoming lights to judge the lane',
          'Speed up to clear the glare before the next curve',
        ],
        outcomes: [
          'You slow, look to the right edge, and catch the deer shape at the shoulder with time to ease past.',
          'You stare into the lights; the glare hides the lane and the deer at the shoulder until the last moment.',
          'You speed up into the curve, and the wet road and the glare leave no room to react.',
        ],
        clue: 'Look toward the right side of the road to keep from being blinded, slow down, and keep scanning the shoulder for the deer clue from the prairie trip (p. 66).',
        evidence: [
          { page: 66, excerpt: 'If a vehicle comes toward you with their high beams on, look toward the right side of the road to keep from being distracted or momentarily blinded by their headlights.' },
        ],
      },
    ],
    debrief: {
      title: 'Storm read, road earned',
      summary: 'You read the weather over the Badlands and kept the trip steady when the road changed.',
      passengerLine: 'That storm changed everything, and you still found the safe line. Nice driving.',
    },
  },
]

export function nextChapter(chapterId: string): StoryChapter | undefined {
  const index = chapters.findIndex(chapter => chapter.id === chapterId)
  return index === -1 ? undefined : chapters[index + 1]
}
