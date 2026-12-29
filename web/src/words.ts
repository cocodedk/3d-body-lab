// Every word an artist reads about a joint, a movement or a measurement.
import type { Control, Editor, Motion } from './editor'
import type { Kind } from './session'

const LABELS: Record<string, string> = { 'elbow-bend': 'Bend', 'forearm-length': 'Forearm length' }
const JOINTS: Record<string, string> = { Shoulder: 'shoulder', Elbow: 'elbow', Wrist: 'wrist' }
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
  unit: string
  /** Shown value = stored value × scale. */
  scale: number
  low: number
  high: number
  start: number
  details: string
}

const label = (id: string) => LABELS[split(id)[0]] ?? id

const motionRow = ({ id, joint, low, high, source }: Motion, index: number): Row => ({
  id, joint, kind: 'motion', index, label: label(id), unit: '°', scale: 1, low: low.degrees, high: high.degrees, start: 0,
  details: `From ${low.degrees}° (${low.name}) to ${high.degrees}° (${high.name}). Source: ${source.document}, table ${source.table}, page ${source.page}.`,
})

const controlRow = ({ id, joint, low, high, start }: Control, index: number): Row => ({
  id, joint, kind: 'control', index, label: label(id), unit: ' cm', scale: CENTIMETRES,
  low: low * CENTIMETRES, high: high * CENTIMETRES, start: start * CENTIMETRES,
  details: `From ${Math.round(low * CENTIMETRES)} to ${Math.round(high * CENTIMETRES)} cm. Limb Studio chose this range. It is not a medical limit.`,
})

/** Everything an artist can change, joint by joint. */
export const allRows = ({ motions, controls }: Editor) => [...motions.map(motionRow), ...controls.map(controlRow)]

export const stopText = (row: Row, value: number) => `${row.label} stops at ${value}${row.unit}.`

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
