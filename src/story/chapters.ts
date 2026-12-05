export type StoryEvidence = { page: number; excerpt: string }
export type StoryInteraction = 'spot' | 'predict'
export type StoryScene = {
  id: string
  conceptId: string
  interaction: StoryInteraction
  location: { id: 'maple-street' | 'second-main' | 'library-lot'; name: string; alt: string }
  passengerLine: string
  prompt: string
  choices: readonly [string, string, string]
  outcomes: readonly [string, string, string]
  clue: string
  evidence: readonly StoryEvidence[]
}
export type StoryChapter = {
  id: 'library-trip' | 'prairie-highway'
  title: string
  destination: string
  duration: string
  passenger: { id: 'nora'; name: string; role: string; reason: string }
  summary: string
  reward: { id: string; title: string; description: string } | null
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
          alt: 'Top-down four-way stop at Second Avenue and Main Street with your lime car, a violet car on your right, and a third car across the intersection.',
        },
        passengerLine: 'That violet car on the right stopped when we did—does it go first?',
        prompt: 'You and the violet car stopped at the same time. Which vehicle moves first?',
        choices: [
          'The car on the right',
          'Your car',
          'The car across the intersection',
        ],
        outcomes: [
          'The violet car on your right moves first, and you wait for it to clear the intersection.',
          'You move first and cut off the violet car on your right.',
          'You wait for the car across the intersection while the violet car on your right drives through.',
        ],
        clue: 'Both of you arrived together. At an all-way stop, yield to the driver on your right (p. 31).',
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
          name: 'Library parking lot',
          alt: 'Library parking lot with parked cars, the library entrance, a child walking behind your car, and reverse lights.',
        },
        passengerLine: 'Wait—is there a child behind us? I cannot see past the seats.',
        prompt: 'You are about to back out. What do you check first?',
        choices: [
          'Child walking behind the car',
          'Empty space beside the car',
          'Library doors',
        ],
        outcomes: [
          'You catch sight of the child behind the car before shifting into reverse and wait for them to clear.',
          'You check the empty space beside the car and miss the child walking behind it.',
          'You watch the library doors while the child remains out of view behind your car.',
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
    destination: 'Prairie highway',
    duration: 'Coming later',
    passenger: nora,
    summary: 'A longer open-road route is planned for a later chapter.',
    reward: null,
    scenes: [],
    debrief: {
      title: 'Route coming later',
      summary: 'This route is still being prepared.',
      passengerLine: 'We can take the prairie route when it is ready.',
    },
  },
]

export function nextChapter(chapterId: string): StoryChapter | undefined {
  const index = chapters.findIndex(chapter => chapter.id === chapterId)
  return index === -1 ? undefined : chapters[index + 1]
}
