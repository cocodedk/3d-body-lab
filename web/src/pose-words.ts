// What an artist reads while opening a pose from another 3D program.
import type { Stop } from './editor'
import { isHand, jointName, partOf } from './names'
import type { PoseProblem, PoseSeen } from './portable'
import { ruleText, wouldTouch } from './words'

export const NO_CLIPS = 'No animation: the pose as the file shows it'
export const CHOOSE_CLIP = 'Choose one'
export const NOTHING_OFF = 'Every joint can take the pose from the file.'
export const SOME_OFF = 'These joints cannot turn as they do in the file, so they come as close as they can:'
export const LETS_GO = 'Hands and feet that you keep in place are let go.'

export const JOINTS = 'Check the joints'
export const JOINTS_HINT = 'The joints have other names in this file. If the pose looks wrong, please check here which joint is which.'
export const NO_JOINT = 'None'
export const pairName = (joint: string) => partOf(joint).replace(/^./, letter => letter.toUpperCase())

const PROBLEMS: Record<PoseProblem, (about: string) => string> = {
  NotGlb: () => 'This is not a GLB file. Please export your character as “glTF Binary (.glb)” in the other program and choose that file.',
  TooLarge: () => 'This file is larger than 100 MB. Please export only the character and choose the smaller file.',
  Damaged: () => 'This file is damaged or incomplete. Please export it again.',
  NotAlone: () => 'This file needs other files next to it. Please export as “glTF Binary (.glb)”, which keeps everything in one file.',
  NeedsMore: extension => `This file uses “${extension}”, which Limb Studio cannot read. Please export it again with compression turned off.`,
  NoSkeleton: () => 'This file has no skeleton, so there is no pose to take from it. Please export the character together with its skeleton (called an armature in Blender).',
  MissingJoint: joint => `No joint of this file has a name that Limb Studio knows for the ${partOf(joint)}. Please choose it under “${JOINTS}”.`,
  ChooseClip: () => 'This file has several animations. Please choose one.',
  NoSuchClip: () => 'This file has no animation with that number.',
  BadTime: () => 'The animation has no pose at this time. Please choose a time between 0 and its last key.',
}

export function problemText({ problem }: PoseSeen) {
  if (!problem) return ''
  const [name, { about }] = typeof problem === 'string' ? [problem, { about: '' }] : Object.entries(problem)[0]!
  return PROBLEMS[name as PoseProblem](about)
}
export const clipText = ({ name, seconds }: PoseSeen['clips'][number], index: number) => `${index + 1}. ${name} (${seconds.toFixed(2)} s)`
export const offText = ({ joint, degrees }: PoseSeen['off'][number]) => `${jointName(joint)}: ${degrees.toFixed(1)}° from the file`

/** Why the body did not take the pose; empty when it did. */
export function takenText({ stop, rule, touching }: Stop, fingers: boolean) {
  if (stop === 'free') return ''
  const why = touching ? `${wouldTouch(touching)} in this pose, so nothing has changed.` : ruleText(rule)
  if (fingers && touching?.some(isHand)) return `${why} Please turn off “Fingers too”, or choose another time.`
  return `${why} Please choose another time or another file.`
}
