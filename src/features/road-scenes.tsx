import { Challenge } from '../study/Challenges'
import type { Scene } from '../study/Challenges'
import type { StudyFeature, Tools } from '../study/types'

const scenes: Scene[] = [
  {
    conceptId: 'equal-arrival',
    figure: 'equal-arrival',
    prompt: 'Your car and the car on your right stop together, as in the manual’s example. What must you do?',
    choices: ['Wait while the car on your right goes first', 'Go first because you are on the left', 'Both cars move at the same time'],
  },
  {
    conceptId: 'crosswalk',
    figure: 'crosswalk',
    prompt: 'A pedestrian enters the marked crossing in the manual’s figure. What must you do?',
    choices: ['Stop and let the pedestrian cross', 'Keep the same speed', 'Pass behind the pedestrian'],
  },
]

function RoadScenes(tools: Tools) {
  return <Challenge title="Road scene replay" scenes={scenes} tools={tools} />
}

export default {
  id: 'road-scenes',
  section: 'practice',
  title: 'Road scene replay',
  description: 'Decide at the manual’s junction and crosswalk scenes, with the printed figures.',
  symbol: '▶',
  View: RoadScenes,
} satisfies StudyFeature
