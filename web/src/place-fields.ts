// Three fields that hold a place in centimetres: left of the middle of the body, height and forward. For a hand, a foot and the eyes.
import { make } from './make'
import { PLACE_LABELS } from './words'

const CENTIMETRES = 100
const DECIMALS = 1
/** What an arrow key changes, in centimetres; with Shift it is FINE. */
const KEY_STEP = 1
const FINE = 0.1

/** A point an artist can drag or type. `at` is null while there is none; `alone` is an undo step of its own, not part of a drag. It comes
 * `first` when a handle shows in the same spot. */
export interface Point { at: () => number[] | null; first?: () => boolean; move: (to: number[], alone: boolean) => unknown }

const shown = (metres: number) => (metres * CENTIMETRES).toFixed(DECIMALS)
export const inCentimetres = (place: number[]) => place.map(metres => Number(shown(metres)))
/** A place from the numbers a page tool got, or null when one is missing. */
export function placeFrom({ left, height, forward }: Record<string, unknown>) {
  const place = [left, height, forward].map(value => (typeof value === 'number' ? value / CENTIMETRES : NaN))
  return place.every(Number.isFinite) ? place : null
}

export function makePlaceFields({ at, move }: Point) {
  const fields = PLACE_LABELS.map(label => make('input', { type: 'number', step: String(FINE), ariaLabel: `${label} in centimetres` }))
  const refresh = () => at()?.forEach((metres, i) => { fields[i]!.value = shown(metres) })
  const rows = fields.map((field, i) => {
    const typed = (step = 0) => {
      const to = at()
      if (!to || !Number.isFinite(field.valueAsNumber)) return refresh()
      to[i] = (field.valueAsNumber + step) / CENTIMETRES
      move(to, true)
    }
    field.addEventListener('change', () => typed())
    field.addEventListener('keydown', event => {
      const way = Number(event.key === 'ArrowUp') - Number(event.key === 'ArrowDown')
      if (!way) return
      event.preventDefault()
      typed(way * (event.shiftKey ? FINE : KEY_STEP))
    })
    return make('label', { className: 'row' }, make('span', { className: 'name' }, PLACE_LABELS[i]!), field, 'cm')
  })
  return { fields, rows, refresh }
}
