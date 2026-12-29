// What an artist reads about the two eyes together.
import type { Stop } from './editor'
import { MARKED, meet, wouldTouch } from './words'

export const TOGETHER = 'Eyes together'
export const TOGETHER_HINT = 'While this is on, both eyes look the same way or at the same point. Turning it on again gives the other eye the direction of this one.'
export const LOOK_AHEAD = 'Look straight ahead'
export const LOOK_AT = 'Look at a point'
export const LOOK_AT_HINT = 'Drag the blue point in the picture, or type a place. Both eyes look at it, and it moves along with the head.'

/** Why the eyes stayed as they were; empty when they did not. */
export const gazeText = ({ touching }: Stop) => (touching ? `${wouldTouch(touching)} on the way, so nothing has changed.${MARKED}` : '')

/** Why the eyes do not look at the asked point; empty when they do. */
export function lookText({ stop, touching }: Stop, alone: boolean) {
  if (stop === 'touch') return `${meet(touching!, 'presses against itself', 'touch')}, so the eyes stop here.${MARKED}`
  if (stop !== 'pose') return gazeText({ stop, touching })
  if (alone) return 'The eyes cannot both turn to that point, so nothing has changed. Drag the blue point to see how far they go.'
  return 'The eyes stop here, because one of them cannot turn further.'
}
