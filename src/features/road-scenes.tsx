import { Challenge } from '../study/Challenges'
import type { Scene } from '../study/Challenges'
import type { StudyFeature, Tools } from '../study/types'

const scenes: Scene[] = [
  {
    conceptId: 'equal-arrival',
    scene: 'junction',
    prompt: 'You and the car on your right reach the stop together. Who goes first?',
    choices: ['The car on your right', 'Your car', 'Whoever rolls forward first'],
  },
  {
    conceptId: 'crosswalk',
    scene: 'hazard',
    prompt: 'A pedestrian steps off the curb into your crosswalk. What do you do?',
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
  description: 'Predict what happens at a junction and a hazard, then replay the sequence.',
  symbol: '▶',
  View: RoadScenes,
} satisfies StudyFeature
