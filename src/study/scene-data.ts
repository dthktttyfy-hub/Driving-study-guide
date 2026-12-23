/** Road scene questions that Practice games and the Practice Arcade share. Choice 0 is correct. */
export const schoolBusScene = {
  conceptId: 'school-bus',
  figure: 'school-bus',
  prompt: 'The bus ahead is on an undivided road with its red lights flashing and stop arm out. When may you proceed?',
  choices: ['After the red lights stop flashing and the stop arm is no longer visible', 'As soon as the children step off the bus', 'When the bus starts moving'],
} as const

export const turnLeftScene = {
  conceptId: 'turn-left',
  prompt: 'You want to turn left on steady green. What do you do?',
  choices: ['Let the oncoming car clear, then turn when safe', 'Turn in front of the oncoming car', 'Stop in the oncoming lane'],
} as const

export const roundaboutScene = {
  conceptId: 'roundabout',
  figure: 'roundabout',
  prompt: 'A car is already circulating as you wait at the roundabout entry. When may your car enter?',
  choices: ['After the circulating car passes and there is a safe gap', 'Immediately because the other car is on your left', 'When the other car stops to let you enter'],
} as const
