// Every word an artist reads about a joint, a movement or a measurement.
import type { Applied, Control, Editor, Motion } from './editor'
import { baseOf, moveOf } from './names'
import type { Kind } from './session'

export const BODIES: Record<string, string> = { neutral: 'Neutral', woman: 'Woman', man: 'Man', girl: 'Girl', boy: 'Boy' }
export const CHILDREN = ['girl', 'boy']
export const ADULT_LIMITS = 'NASA measured these limits on adults. A child may move differently, so please use them only as a guide.'
const SHAPES: Record<string, string> = { 'forearm-length': 'Forearm length' }
const RULES: Record<string, string> = {
  'level-arm': 'A level arm cannot swing that far, so it stays where it was.',
  'arm-turn': 'The upper arm can turn only while it points straight forward. Set Forward to 90° before you turn it. Set the turn back to 0° before you move the arm away.',
  'eye-oval': 'The eye cannot turn that far to the side and up or down at once, so it stays where it was.',
  'level-thigh': 'A level thigh cannot swing that far, so it stays where it was.',
}
const CHOSEN = 'Limb Studio chose this range. It is not a medical limit.'
const BADGES: Partial<Record<Motion['basis'], string>> = { Published: 'Not NASA: published table', Studio: 'Not NASA: chosen by Limb Studio' }
export const NEEDS_EXTENDED = 'Locked, because NASA gives no range for this. To use it, choose Extended under Ranges.'
export const UNVERIFIED = 'Each of these limits is checked on its own. How far they go together is not verified.'
/** What a joint cannot do yet, and why. */
export const LOCKED: Record<string, string> = {
  Neck: "Forward and back is locked, because NASA's table gives two ranges that contradict each other.",
}
const CENTIMETRES = 100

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

/** The range belongs to the chosen body, so it is asked for each time. */
function controlRow({ id, joint }: Control, index: number, { range }: Editor): Row {
  const shown = (end: 'low' | 'high' | 'start') => range(index)[end] * CENTIMETRES
  return {
    id, joint, kind: 'control', index, label: SHAPES[baseOf(id)] ?? id, unit: ' cm', scale: CENTIMETRES,
    get low() { return shown('low') },
    get high() { return shown('high') },
    get start() { return shown('start') },
    get details() { return `From ${Math.round(shown('low'))} to ${Math.round(shown('high'))} cm. ${CHOSEN}` },
  }
}

/** Everything an artist can change, joint by joint. */
export const allRows = (editor: Editor) => [...editor.motions.map(motionRow), ...editor.controls.map((control, index) => controlRow(control, index, editor))]

export const rowLabel = ({ label, minus }: Row) => (minus ? `${label} / ${minus.toLowerCase()}` : label)

/** Why a request was not followed in full; empty when it was. `value` is the shown value the body kept. */
export function stopText(row: Row, { stop, rule }: Applied, value: number) {
  if (stop === 'free') return ''
  if (stop === 'locked') return NEEDS_EXTENDED
  if (stop === 'pose') return RULES[baseOf(rule ?? '')] ?? 'The body cannot take that pose, so it stays where it was.'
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
export const NO_BODY = 'That body could not be loaded, so nothing has changed. Please check your internet connection and choose it again.'
