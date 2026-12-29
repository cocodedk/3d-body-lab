// Every word an artist reads about a joint, a movement or a measurement.
import type { Applied, Control, Editor, Motion } from './editor'
import type { Kind } from './session'

interface Move {
  /** What a positive and a negative number on screen do. */
  plus: string
  minus?: string
  /** The source prints the direction an artist thinks of first as a negative number. */
  flipped?: boolean
}

const MOVES: Record<string, Move> = {
  'shoulder-lift': { plus: 'Forward', minus: 'Back' },
  'shoulder-side': { plus: 'Out', minus: 'In', flipped: true },
  'shoulder-turn': { plus: 'Turn in', minus: 'Turn out' },
  'elbow-bend': { plus: 'Bend' },
  'forearm-turn': { plus: 'Palm down', minus: 'Palm up' },
  'wrist-bend': { plus: 'Bend in', minus: 'Bend back' },
  'wrist-side': { plus: 'To thumb', minus: 'To little finger' },
  'hip-lift': { plus: 'Forward', minus: 'Back' },
  'hip-side': { plus: 'Out', minus: 'In', flipped: true },
  'hip-turn': { plus: 'Turn in', minus: 'Turn out' },
  'knee-bend': { plus: 'Bend', flipped: true },
  'ankle-bend': { plus: 'Toes up', minus: 'Toes down' },
  'torso-bend': { plus: 'Forward', minus: 'Back', flipped: true },
  'torso-side': { plus: 'To the right', minus: 'To the left' },
  'torso-turn': { plus: 'Turn left', minus: 'Turn right' },
  'neck-side': { plus: 'To the right', minus: 'To the left', flipped: true },
  'neck-turn': { plus: 'Turn left', minus: 'Turn right' },
}
const SHAPES: Record<string, string> = { 'forearm-length': 'Forearm length' }
const RULES: Record<string, string> = {
  'level-arm': 'A level arm cannot swing that far, so it stays where it was.',
  'arm-turn': 'The upper arm can turn only while it points straight forward. Set Forward to 90° before you turn it. Set the turn back to 0° before you move the arm away.',
  'level-thigh': 'A level thigh cannot swing that far, so it stays where it was.',
}
export const UNVERIFIED = 'Each of these limits is checked on its own. How far they go together is not verified.'
/** What a joint cannot do yet, and why. */
export const LOCKED: Record<string, string> = {
  Neck: 'Forward and back is locked, because the source gives two ranges that contradict each other.',
}
const JOINTS: Record<string, string> = { Shoulder: 'shoulder', Elbow: 'elbow', Wrist: 'wrist', Hip: 'hip', Knee: 'knee', Ankle: 'ankle', Spine: 'Torso' }
const SIDES: Record<string, string> = { L: 'Left', R: 'Right' }
const CENTIMETRES = 100

const split = (id: string) => id.split('.') as [string, string?]

export function jointName(joint: string) {
  const [part, side] = split(joint)
  const name = JOINTS[part] ?? part
  return side ? `${SIDES[side]} ${name}` : name
}

export interface Row {
  id: string
  joint: string
  kind: Kind
  index: number
  label: string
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

function motionRow({ id, joint, low, high, source }: Motion, index: number): Row {
  const { plus, minus, flipped } = MOVES[split(id)[0]] ?? { plus: id }
  const [most, least] = flipped ? [low, high] : [high, low]
  const scale = flipped ? -1 : 1
  const other = minus ? ` ${minus}: up to ${Math.abs(least.degrees)}° (${least.name}), shown with a minus sign.` : ''
  return {
    id, joint, kind: 'motion', index, label: plus, minus, unit: '°', scale, low: least.degrees * scale, high: most.degrees * scale, start: 0,
    details: `${plus}: up to ${Math.abs(most.degrees)}° (${most.name}).${other} Source: ${source.document}, table ${source.table}, page ${source.page}.`,
  }
}

const controlRow = ({ id, joint, low, high, start }: Control, index: number): Row => ({
  id, joint, kind: 'control', index, label: SHAPES[split(id)[0]] ?? id, unit: ' cm', scale: CENTIMETRES,
  low: low * CENTIMETRES, high: high * CENTIMETRES, start: start * CENTIMETRES,
  details: `From ${Math.round(low * CENTIMETRES)} to ${Math.round(high * CENTIMETRES)} cm. Limb Studio chose this range. It is not a medical limit.`,
})

/** Everything an artist can change, joint by joint. */
export const allRows = ({ motions, controls }: Editor) => [...motions.map(motionRow), ...controls.map(controlRow)]

export const rowLabel = ({ label, minus }: Row) => (minus ? `${label} / ${minus.toLowerCase()}` : label)

/** Why a request was not followed in full; empty when it was. `value` is the shown value the body kept. */
export function stopText(row: Row, { stop, rule }: Applied, value: number) {
  if (stop === 'free') return ''
  if (stop === 'pose') return RULES[split(rule ?? '')[0]] ?? 'The body cannot take that pose, so it stays where it was.'
  return value < 0 && row.minus ? `${row.minus} stops at ${-value}${row.unit}.` : `${row.label} stops at ${value}${row.unit}.`
}

const perSecond = (milliseconds: number) => Math.round(1000 / milliseconds)

export const speedText = (timing: { median: number; worst: number } | null) =>
  timing
    ? `${perSecond(timing.median)} pictures a second, ${perSecond(timing.worst)} at the slowest. 60 looks smooth.`
    : 'Drag the view to see how smoothly it moves.'

export const STATUS = {
  saved: 'Saved in this browser',
  saving: 'Saving…',
  failed: 'Not saved. This browser is not storing your work, so closing this page will lose it.',
} as const
