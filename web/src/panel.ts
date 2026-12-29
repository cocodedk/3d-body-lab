// The controls beside the selected joint: slider, number, reset and the reason for a stop.
import type { Session } from './session'
import { controlRow, jointName, motionRow, stopText, type Row } from './words'

const STEP = 0.1
const DECIMALS = 1
const GAP_PIXELS = 16

const round = (value: number) => Number(value.toFixed(DECIMALS))

function make<K extends keyof HTMLElementTagNameMap>(tag: K, properties: object, ...children: (Node | string)[]) {
  const element = Object.assign(document.createElement(tag), properties)
  element.append(...children)
  return element
}

export function makePanel(panel: HTMLElement, session: Session, joint: string) {
  const { editor } = session
  const rows: Row[] = [
    ...editor.motions.map(motionRow).filter(row => editor.motions[row.index]!.joint === joint),
    ...editor.controls.map(controlRow).filter(row => editor.controls[row.index]!.joint === joint),
  ]
  const stop = make('p', { className: 'stop', role: 'status' })
  /** After Escape the pointer may still hold the slider; its moves are ignored until the next press. */
  let ignoring = false
  let stopped: { row: Row; value: number } | null = null

  function ask(row: Row, shown: number, via: 'set' | 'edit') {
    const applied = session[via](row.kind, row.index, shown / row.scale)
    stopped = applied && applied.stop !== 'free' ? { row, value: round(applied.value * row.scale) } : null
    say(stopped ? stopText(row, stopped.value) : '')
  }

  /** Changes the text only when it differs, so a screen reader hears a stop once. */
  function say(text: string) {
    if (stop.textContent !== text) stop.textContent = text
  }

  const inputs = rows.map(row => {
    const range = { min: String(row.low), max: String(row.high), step: String(STEP) }
    const slider = make('input', { type: 'range', ...range, ariaLabel: `${row.label} slider` })
    const number = make('input', { type: 'number', step: range.step, ariaLabel: `${row.label} in ${row.unit === '°' ? 'degrees' : 'centimetres'}` })
    const reset = make('button', { type: 'button', ariaLabel: `Reset ${row.label.toLowerCase()}` }, 'Reset')

    slider.addEventListener('pointerdown', () => { ignoring = false })
    slider.addEventListener('keydown', event => { if (event.key !== 'Escape') ignoring = false })
    slider.addEventListener('input', () => {
      if (ignoring) return
      if (!session.active()) session.start()
      ask(row, slider.valueAsNumber, 'set')
    })
    slider.addEventListener('change', () => {
      session.finish()
      // After Escape the thumb may have moved on without the body.
      refresh()
    })
    number.addEventListener('change', () => {
      if (Number.isFinite(number.valueAsNumber)) ask(row, number.valueAsNumber, 'edit')
      refresh()
    })
    number.addEventListener('keydown', event => { if (event.key === 'Escape') refresh() })
    reset.addEventListener('click', () => ask(row, row.start, 'edit'))

    panel.append(
      make('div', { className: 'row' }, make('span', { className: 'name' }, row.label), number, make('span', {}, row.unit), reset),
      slider,
      make('details', {}, make('summary', {}, 'Range details'), make('p', {}, row.details)),
    )
    return { row, slider, number }
  })
  panel.prepend(make('h2', {}, jointName(joint)))
  panel.append(stop)

  function refresh() {
    const { angles, shape } = editor.values()
    for (const { row, slider, number } of inputs) {
      const value = round((row.kind === 'motion' ? angles : shape)[row.index]! * row.scale)
      slider.value = String(value)
      number.value = String(value)
      // Undo, or any edit from elsewhere, can leave the limit; the notice must go with it.
      if (stopped?.row === row && stopped.value !== value) {
        stopped = null
        say('')
      }
    }
  }

  addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !session.active()) return
    ignoring = true
    session.abort()
    say('')
  })
  session.onChange(refresh)
  refresh()

  return {
    rows,
    ask,
    /** Puts the panel beside a joint and inside the stage; when neither side has room, on the side away from the limb. */
    place(x: number, y: number, limbX: number, limbY: number, width: number, height: number) {
      const clearance = Math.hypot(limbX - x, limbY - y)
      const right = x + clearance + GAP_PIXELS
      const left = x - clearance - GAP_PIXELS - panel.offsetWidth
      const fitsRight = right + panel.offsetWidth <= width - GAP_PIXELS
      const wanted = fitsRight || (left < GAP_PIXELS && limbX < x) ? right : left
      const within = (value: number, room: number) => Math.max(GAP_PIXELS, Math.min(value, room - GAP_PIXELS))
      panel.style.left = `${within(wanted, width - panel.offsetWidth)}px`
      panel.style.top = `${within(y - panel.offsetHeight / 2, height - panel.offsetHeight)}px`
    },
  }
}

export type Panel = ReturnType<typeof makePanel>
