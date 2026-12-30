// Poses that move the limbs beside a movement out of its way, so that it can go as far as the body lets it.
import { dragged } from './studio.mjs'

const ARMS_OUT = { 'shoulder-side': -80 }
const FORWARD = { 'shoulder-lift': 90, 'elbow-bend': 90 }
const SITTING = { ...ARMS_OUT, 'hip-side': -15, 'hip-lift': 80, 'knee-bend': -80 }
const LEGS_APART = { ...ARMS_OUT, 'hip-side': -25 }
const FINGERS_APART = { ...ARMS_OUT, 'index-base-spread': 20, 'little-base-spread': 20, 'ring-base-spread': 20, 'thumb-base-spread': 40 }
const TOES = ['big-toe', 'toe2', 'toe3', 'toe4', 'toe5']
const TOE_DEGREES = 35

const both = pose => ({ own: pose, other: pose })
const toes = degrees => Object.fromEntries(TOES.map(toe => [`${toe}-base-bend`, degrees]))

const HAND = { 'arms out': both(ARMS_OUT), 'fingers apart': both(FINGERS_APART) }
const FOOT = {
  'toes up': both(toes(-TOE_DEGREES)),
  'toes down': both(toes(TOE_DEGREES)),
  ...Object.fromEntries(TOES.flatMap(toe => [-TOE_DEGREES, TOE_DEGREES].map(degrees => [`${toe} ${degrees}`, both({ [`${toe}-base-bend`]: degrees })]))),
}
const BODY = {
  'arms out': both(ARMS_OUT),
  'arms forward, elbows square': both(FORWARD),
  'arm forward, the other out': { own: FORWARD, other: ARMS_OUT },
  'arm straight forward, the other out': { own: { 'shoulder-lift': 90 }, other: ARMS_OUT },
  'arms out, legs apart': both(LEGS_APART),
  sitting: both(SITTING),
  'the other thigh lifted aside': { own: ARMS_OUT, other: { ...LEGS_APART, 'hip-lift': 80 } },
  'the other thigh half lifted aside': { own: ARMS_OUT, other: { ...LEGS_APART, 'hip-lift': 40 } },
}

/** The name of a movement without its side, and its side: L, R or none. */
export const partOf = id => id.replace(/\.[LR]$/, '')
export const sideOf = id => /\.([LR])$/.exec(id)?.[1]

/** The poses to try for a movement, by their names. The first is standing. */
export function startsFor(id) {
  const poses = /toe/.test(id) ? FOOT : /^(index|middle|ring|little|thumb)/.test(id) ? HAND : BODY
  return Object.entries({ standing: both({}), ...poses })
}

/** The same for movements that get the same pose from `stand`, so that it is made only once. */
export const poseKey = (from, { own, other }, id) => [from, sideOf(id) ?? 'L', partOf(id) in own || partOf(id) in other ? id : ''].join()

/** Takes the pose as far as the body lets it, but leaves the movement `id` alone. Its own side goes first, so that left and right
 * do the same. */
export function stand(editor, { own, other }, id) {
  const side = sideOf(id) ?? 'L'
  for (const [pose, at] of [[own, side], [other, side === 'L' ? 'R' : 'L']]) for (const [part, degrees] of Object.entries(pose)) {
    const motion = `${part}.${at}`
    if (motion === id) continue
    dragged(editor, () => editor.bend(editor.motions.findIndex(known => known.id === motion), degrees, false))
  }
}
