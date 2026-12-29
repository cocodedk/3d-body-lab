// The controls beside the selected joint: slider, number, reset and the reason for a stop.
import type { Session } from './session'
import { jointName } from './names'
import { LOCKED, NEEDS_EXTENDED, rowLabel, stopText, UNVERIFIED, type Row } from './words'

const STEP = 0.1
const DECIMALS = 1
const GAP_PIXELS = 16

const round = (value: number) => Number(value.toFixed(DECIMALS))

function make<K extends keyof HTMLElementTagNameMap>(tag: K, properties: object, ...children: (Node | string)[]) {
  const element = Object.assign(document.createElement(tag), properties)
  element.append(...children)
  return element
}

export function makePanel(panel: HTMLElement, session: Session) {
  const { editor } = session
  const stop = make('p', { className: 'stop', role: 'status' })
  const notice = make('p', { className: 'hint' }, UNVERIFIED)
  const locked = make('p', { className: 'hint' }, NEEDS_EXTENDED)
  /** After Escape the pointer may still hold the slider; its moves are ignored until the next press. */
  let ignoring = false
  let stopped: { row: Row; value: number } | null = null

  function ask(row: Row, shown: number, via: 'set' | 'edit') {
    const applied = session[via](row.kind, row.index, shown / row.scale)
    const value = applied && round(applied.value * row.scale)
    stopped = applied && value !== null && applied.stop !== 'free' ? { row, value } : null
    say(applied && value !== null ? stopText(row, applied, value) : '')
  }

  /** Changes the text only when it differs, so a screen reader hears a stop once. */
  function say(text: string) {
    if (stop.textContent !== text) stop.textContent = text
  }

  function makeRow(row: Row, use: (row: Row) => void) {
    const label = rowLabel(row)
    const range = { min: String(row.low), max: String(row.high), step: String(STEP) }
    const slider = make('input', { type: 'range', ...range, ariaLabel: `${label} slider` })
    const number = make('input', { type: 'number', step: range.step, ariaLabel: `${label} in ${row.unit === '°' ? 'degrees' : 'centimetres'}` })
    const reset = make('button', { type: 'button', ariaLabel: `Reset ${label.toLowerCase()}` }, 'Reset')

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

    const group = make(
      'section',
      { className: 'movement' },
      make('div', { className: 'row' }, make('span', { className: 'name' }, label), number, make('span', {}, row.unit), reset),
      slider,
      make('details', {}, make('summary', {}, 'Range details'), make('p', {}, row.details)),
    )
    if (row.badge) group.prepend(make('span', { className: 'badge' }, row.badge))
    group.addEventListener('focusin', () => use(row))
    return { row, slider, number, reset, group }
  }
  let inputs: ReturnType<typeof makeRow>[] = []

  /** Fills the panel with the controls of one joint. `use` hears which one the artist works with. */
  function show(joint: string, rows: Row[], use: (row: Row) => void) {
    stopped = null
    say('')
    inputs = rows.map(row => makeRow(row, use))
    panel.replaceChildren(make('h2', {}, jointName(joint)), ...inputs.map(({ group }) => group), make('p', { className: 'hint' }, LOCKED[joint] ?? ''), locked, notice, stop)
    refresh()
  }

  function refresh() {
    const { angles, shape } = editor.values()
    notice.hidden = !inputs.some(({ row }) => row.kind === 'motion' && editor.unverified(row.index))
    const extended = editor.extended()
    locked.hidden = extended || !inputs.some(({ row }) => row.badge)
    for (const { row, slider, number, reset } of inputs) {
      slider.disabled = number.disabled = reset.disabled = Boolean(row.badge) && !extended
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

  return {
    show,
    ask,
    /** What the panel says besides its numbers. */
    notes: () => [...panel.querySelectorAll<HTMLElement>('p.hint:not([hidden]), p.stop')].map(note => note.textContent).filter(Boolean),
    /** Marks the movement whose handle shows in the view. */
    mark(row: Row) {
      for (const input of inputs) input.group.classList.toggle('marked', input.row === row)
    },
    /** Puts the panel beside a joint, on the side away from its limb and the body when there is room, inside the stage. */
    place(at: number[], limb: number[], body: number[], width: number, height: number) {
      const [x = 0, y = 0] = at
      const [limbX = 0, limbY = 0] = limb
      const [bodyX = 0] = body
      const clearance = Math.hypot(limbX - x, limbY - y) + GAP_PIXELS
      const right = x + clearance
      const left = x - clearance - panel.offsetWidth
      const fits = { left: left >= GAP_PIXELS, right: right + panel.offsetWidth <= width - GAP_PIXELS }
      const awayIsLeft = limbX - x + bodyX - x > 0
      const wanted = (awayIsLeft ? fits.left || !fits.right : fits.left && !fits.right) ? left : right
      const within = (value: number, room: number) => Math.max(GAP_PIXELS, Math.min(value, room - GAP_PIXELS))
      panel.style.left = `${within(wanted, width - panel.offsetWidth)}px`
      panel.style.top = `${within(y - panel.offsetHeight / 2, height - panel.offsetHeight)}px`
    },
  }
}

export type Panel = ReturnType<typeof makePanel>
