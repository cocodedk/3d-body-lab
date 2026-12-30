// Every word an artist reads about a joint, a movement or a measurement.
import type { Applied, Control, Editor, Led, Mirrored, Motion, Stop, Touching } from './editor'
import { baseOf, jointName, moveOf, partOf } from './names'
import type { Kind } from './session'

export const BODIES: Record<string, string> = { neutral: 'Neutral', woman: 'Woman', man: 'Man', girl: 'Girl', boy: 'Boy' }
export const ADULT_LIMITS = 'NASA measured these limits on adults. A child may move differently, so please use them only as a guide.'
const SHAPES: Record<string, string> = {
  'forearm-length': 'Forearm length', 'upper-arm-length': 'Upper arm length', 'thigh-length': 'Thigh length', 'shin-length': 'Lower leg length',
  'torso-length': 'Torso length', 'shoulder-width': 'Shoulder width', 'hip-width': 'Hip width', size: 'Size',
  'hand-size': 'Hand size', 'foot-size': 'Foot size', 'head-size': 'Head size', 'chest-girth': 'Chest', 'waist-girth': 'Waist', 'hip-girth': 'Hips', 'body-mass': 'Body mass', muscle: 'Muscle',
  'hair-length': 'Hair length', 'hair-thickness': 'Hair thickness',
}
export const HAIR_COLOUR = 'Hair colour'
export const KEYS = 'The arrow keys change this by 1, and with Shift by 0.1.'
export const ALSO_HERE = 'Also here:'
export const NO_PART = 'No body part has that name. Try “left hand” or “knee”.'
export const LINK_SIDES = 'Link sides'
export const LINK_HINT = 'While this is on, the left and the right side change by the same amount.'
export const ON_FLOOR = 'The body already stands on the floor.'
const RULES: Record<string, string> = {
  'level-arm': 'A level arm cannot swing that far, so it stays where it was.',
  'arm-turn': 'NASA measured the forearm swing only while the upper arm points straight forward, so nothing has changed. To swing the forearm in any position, please choose Extended under Ranges. With NASA only, set Forward to 90° before the swing, and set the swing back to 0° before you move the arm away.',
  'eye-oval': 'The eye cannot turn that far to the side and up or down at once, so it stays where it was.',
  'level-thigh': 'A level thigh cannot swing that far, so it stays where it was.',
}
const CHOSEN = '3D Body Lab chose this range. It is not a medical limit.'
const BADGES: Partial<Record<Motion['basis'], string>> = { Published: 'Not NASA: published table', Studio: 'Not NASA: chosen by 3D Body Lab' }
export const NEEDS_EXTENDED = 'Locked, because NASA gives no range for this. To use it, choose Extended under Ranges.'
export const UNVERIFIED = 'Each of these limits is checked on its own. How far they go together is not verified.'
/** What an artist should know about the controls of a part. */
export const ABOUT: Record<string, string> = {
  Pelvis: 'With less muscle the body gets softer and a little larger. For a thinner body, lower Body mass.',
  Neck: "Forward and back is locked, because NASA's table gives two ranges that contradict each other. To see hair, set Hair length above 0. Hair thickness and colour show only then.",
}
/** The measurement every length is multiplied by. */
export const SIZE = 'size'
const CENTIMETRES = 100
const PERCENT = 100

export interface Row {
  id: string
  joint: string
  kind: Kind
  index: number
  label: string
  /** Who stands behind a range that is not NASA's. */
  badge?: string
  /** What a number below zero does, when that is another direction. */
  minus?: string
  unit: string
  /** Shown value = stored value × scale. */
  scale: number
  low: number
  high: number
  start: number
  details: string
}

function motionRow({ id, joint, low, high, basis, source }: Motion, index: number): Row {
  const { plus, minus, flipped } = moveOf(id, low.degrees < 0)
  const [most, least] = flipped ? [low, high] : [high, low]
  const scale = flipped ? -1 : 1
  const other = minus ? ` ${minus}: up to ${Math.abs(least.degrees)}° (${least.name}), shown with a minus sign.` : ''
  const from = basis === 'Studio' ? CHOSEN : `Source: ${source.document}, table ${source.table}${source.page ? `, page ${source.page}` : ''}.`
  return {
    id, joint, kind: 'motion', index, badge: BADGES[basis], label: plus, minus, unit: '°', scale, low: least.degrees * scale, high: most.degrees * scale, start: 0,
    details: `${plus}: up to ${Math.abs(most.degrees)}° (${most.name}).${other} ${from}`,
  }
}

/** The range belongs to the chosen body, so it is looked up each time. A length is shown as it is, with the size counted in. */
function controlRow({ id, joint, unit }: Control, index: number, { bodies, body, values }: Editor): Row {
  const size = bodies[0]!.controls.findIndex(control => control.id === SIZE)
  const share = unit === 'Share'
  const scale = () => (share ? PERCENT : CENTIMETRES * values().shape[size]!)
  const shown = (end: 'low' | 'high' | 'start') => bodies[body()]!.controls[index]![end] * scale()
  const mark = share ? '%' : ' cm'
  return {
    id, joint, kind: 'control', index, label: SHAPES[baseOf(id)] ?? id, unit: mark,
    get scale() { return scale() },
    get low() { return shown('low') },
    get high() { return shown('high') },
    get start() { return shown('start') },
    get details() { return `From ${Math.round(shown('low'))} to ${Math.round(shown('high'))}${mark}. ${CHOSEN}` },
  }
}

/** Everything an artist can change, joint by joint. */
export const allRows = (editor: Editor) => [...editor.motions.map(motionRow), ...editor.bodies[0]!.controls.map((control, index) => controlRow(control, index, editor))]

/** True for what Link sides changes on both sides. The core leaves the eyes out. */
export const hasSides = ({ joint, id }: Row) => baseOf(id) !== id && !joint.startsWith('Eye')

export const heightText = (metres: number) =>
  `Height: ${(metres * CENTIMETRES).toFixed(1)} cm, from the top of the head to the lower sole when the body stands straight. The size and the lengths of the torso and the legs change it.`

export const rowLabel = ({ label, minus }: Row) => (minus ? `${label} / ${minus.toLowerCase()}` : label)

/** Two parts that touch, with the words for one part that folds onto itself and for two. */
export function meet([one, other]: Touching, itself: string, each: string) {
  const [first, second] = [partOf(one), partOf(other)]
  return first === second ? `The skin of the ${first} ${itself}` : `The ${first} and the ${second} ${each}`
}

export const MARKED = ' The red mark shows where.'
export const wouldTouch = (touching: Touching) => meet(touching, 'would press against itself', 'would touch')

function touchText(touching: Touching, value: string) {
  const hint = partOf(touching[0]) === partOf(touching[1]) ? '' : ' To go further, move one of them away first.'
  return `${meet(touching, 'presses against itself', 'touch')}, so this stops at ${value}.${MARKED}${hint}`
}

export const resetText = ({ touching }: Stop) => (touching ? `${wouldTouch(touching)} with every movement at 0°, so nothing has changed.${MARKED}` : '')

/** What mirroring did besides swapping the sides; empty when nothing went another way. */
export function mirrorText(rows: Row[], { touching, kept, shortened }: Mirrored, values: number[]) {
  if (kept) return keptText(kept)
  if (touching) return `${wouldTouch(touching)} in the mirrored pose, so nothing has changed.${MARKED}`
  const ends = shortened.map(index => {
    const row = rows.find(known => known.kind === 'motion' && known.index === index)!
    return `${jointName(row.joint)}: ${endText(row, Math.round(values[index]! * row.scale))}`
  })
  return ends.length ? `The pose is mirrored as far as the ranges allow. ${ends.join(' ')}` : ''
}

export const KEEP = 'Keep in place'
export const RELEASE = 'Release and apply'
export const keepHint = (joint: string) => `While this is on, the ${partOf(joint)} stays here when the rest of the body changes.`

/** Names the hands and feet that would have to leave their places. */
function keptText(kept: string[]) {
  const names = kept.map(joint => `the ${partOf(joint)}`).join(' and ')
  return `This would move ${names}, which you keep in place. “${RELEASE}” lets go of ${kept.length > 1 ? 'them' : 'it'} and makes the change.`
}

export const PLACE_LABELS = ['To the left', 'Height', 'Forward']
/** Names the joints that will turn, before anything moves. */
export const moveHint = (joint: string) =>
  `Drag the blue point in the picture, or type a place. The ${joint.startsWith('Wrist') ? 'shoulder and the elbow' : 'hip and the knee'} on this side turn to follow.`
export const moveTitle = (joint: string) => `Move the ${partOf(joint)}`
const NEAR_METRES = 0.005
const FURTHER = ' With Extended under Ranges the upper arm can also turn, which reaches more places.'

/** Why a hand or a foot is not where it was asked to go; empty when it is. */
export function leadText(joint: string, { stop, rule, touching, short }: Led, extended: boolean) {
  const part = partOf(joint)
  if (stop === 'blocked') return `${wouldTouch(touching!)} on the way there, so nothing has changed.${MARKED} Drag the blue point to see how far it goes.`
  if (stop === 'touch') return `${meet(touching!, 'presses against itself', 'touch')}, so the ${part} stops here.${MARKED}`
  if (stop === 'pose') return ruleText(rule)
  if (short < NEAR_METRES) return ''
  return `The ${part} stays ${(short * CENTIMETRES).toFixed(0)} cm from there, because the limb cannot reach it.${extended || !joint.startsWith('Wrist') ? '' : FURTHER}`
}

export const rangesText = ({ touching, kept }: Stop) =>
  kept ? keptText(kept) : !touching ? '' : `${wouldTouch(touching)} on the way back to 0°, so nothing has changed.${MARKED} Please change the pose there and try again.`
export const bodyText = ({ touching, kept }: Stop) =>
  kept ? keptText(kept) : !touching ? '' : `${meet(touching, 'would pass through itself', 'would pass through each other')} in that body, so nothing has changed. Please change the pose there and choose the body again.`

export const ruleText = (rule = '') => RULES[baseOf(rule)] ?? 'The body cannot take that pose, so it stays where it was.'

/** Why a request was not followed in full; empty when it was. `value` is the shown value the body kept. */
export function stopText(row: Row, { stop, rule, touching, kept }: Applied, value: number) {
  if (stop === 'free') return ''
  if (stop === 'kept') return keptText(kept!)
  if (stop === 'blocked') return `${wouldTouch(touching!)} on the way to this value, so nothing has changed.${MARKED} Drag the slider to see how far it goes.`
  if (stop === 'touch') return touchText(touching!, `${value}${row.unit}`)
  if (stop === 'locked') return NEEDS_EXTENDED
  if (stop === 'pose') return ruleText(rule)
  return endText(row, value)
}

const endText = (row: Row, value: number) =>
  value < 0 && row.minus ? `${row.minus} stops at ${-value}${row.unit}.` : `${row.label} stops at ${value}${row.unit}.`

const perSecond = (milliseconds: number) => Math.round(1000 / milliseconds)

export const speedText = (timing: { median: number; worst: number } | null) =>
  timing
    ? `${perSecond(timing.median)} pictures a second, ${perSecond(timing.worst)} at the slowest. 60 looks smooth.`
    : 'Drag the view to see how smoothly it moves.'

export const STATUS = {
  saved: 'Saved in this browser',
  saving: 'Saving…',
  failed: 'Not saved. This browser is not storing your work, so closing this page will lose it. To keep it, choose Download.',
  elsewhere: 'Not saved. Another tab has changed this project. To keep what you see here, choose Download. To go on with the other version, reload this page.',
} as const
export const NO_BODY = 'That body could not be loaded, so nothing has changed. Please check your internet connection and choose it again.'
