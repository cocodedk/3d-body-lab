// The controls beside the selected joint: slider, number, reset and the reason for a stop.
import type { Applied } from './editor'
import type { Session } from './session'
import { jointName } from './names'
import { ADULT_LIMITS, hasSides, heightText, KEYS, LINK_HINT, LINK_SIDES, LOCKED, NEEDS_EXTENDED, RELEASE, rowLabel, SIZE, stopText, UNVERIFIED, type Row } from './words'

const STEP = 0.1
/** What an arrow key changes, in shown units; with Shift it is STEP. */
const KEY_STEP = 1
const KEYS_UP = ['ArrowUp', 'ArrowRight']
const KEYS_DOWN = ['ArrowDown', 'ArrowLeft']
const DECIMALS = 1
const GAP_PIXELS = 16
const UNITS: Record<string, string> = { '°': 'degrees', ' cm': 'centimetres', '%': 'percent' }

const round = (value: number) => Number(value.toFixed(DECIMALS))

function make<K extends keyof HTMLElementTagNameMap>(tag: K, properties: object, ...children: (Node | string)[]) {
  const element = Object.assign(document.createElement(tag), properties)
  element.append(...children)
  return element
}

export function makePanel(panel: HTMLElement, session: Session) {
  const { editor } = session
  const stop = make('p', { className: 'stop', role: 'status' })
  const go = make('button', { type: 'button' }, RELEASE)
  const leave = make('button', { type: 'button' }, 'Cancel')
  const offer = make('div', { className: 'row', hidden: true }, go, leave)
  const foot = make('div', { className: 'foot' }, stop, offer)
  /** Lets go of what is kept and tries again; gives the words for what came of it. */
  let again: (() => string) | null = null
  const notice = make('p', { className: 'hint' }, UNVERIFIED)
  const locked = make('p', { className: 'hint' }, NEEDS_EXTENDED)
  const adults = make('p', { className: 'hint' }, ADULT_LIMITS)
  const tall = make('p', { className: 'hint' })
  const link = make('input', { type: 'checkbox' })
  const linking = make('label', { className: 'link', title: LINK_HINT }, link, LINK_SIDES)
  /** After Escape the pointer may still hold the slider; its moves are ignored until the next press. */
  let ignoring = false
  /** The body as it was when the stop notice came up. Any other body, after Undo or an edit from elsewhere, ends the notice. */
  let stoppedAt = ''
  const snapshot = () => JSON.stringify([editor.values(), editor.extended(), editor.body(), editor.kept()])

  const textFor = (row: Row, applied: Applied | null) => (applied ? stopText(row, applied, round(applied.value * row.scale)) : '')

  function ask(row: Row, shown: number, via: 'set' | 'edit', linked = link.checked) {
    const value = shown / row.scale
    const applied = session[via](row.kind, row.index, value, linked)
    const text = textFor(row, applied)
    const kept = applied?.kept
    tell(text, kept && (() => textFor(row, session.release(kept, () => session.change(row.kind, row.index, value, linked)))))
    return { applied, text }
  }

  /** Changes the text only when it differs, so a screen reader hears a stop once. `retry` offers to release what is kept. */
  function say(text: string, retry?: () => string) {
    if (stop.textContent !== text) stop.textContent = text
    again = retry ?? null
    offer.hidden = !retry
  }

  /** Says something about the body as it is now. */
  function tell(text: string, retry?: () => string) {
    stoppedAt = snapshot()
    say(text, retry)
  }

  /** Takes up the offer. Null when there is none. */
  function release() {
    if (!again) return null
    const text = again()
    tell(text)
    return text
  }
  go.addEventListener('click', release)
  leave.addEventListener('click', () => say(''))

  function makeRow(row: Row, use: (row: Row) => void) {
    const label = rowLabel(row)
    const slider = make('input', { type: 'range', step: String(STEP), ariaLabel: `${label} slider`, title: KEYS })
    const number = make('input', { type: 'number', step: String(STEP), ariaLabel: `${label} in ${UNITS[row.unit]}` })
    const reset = make('button', { type: 'button', ariaLabel: `Reset ${label.toLowerCase()}` }, 'Reset')

    /** One key press is one step to undo, and stops where parts touch, as a drag does. */
    function stepBy(event: KeyboardEvent, keysUp: string[], keysDown: string[]) {
      const way = Number(keysUp.includes(event.key)) - Number(keysDown.includes(event.key))
      if (!way || !Number.isFinite(number.valueAsNumber)) return
      event.preventDefault()
      session.start()
      ask(row, number.valueAsNumber + way * (event.shiftKey ? STEP : KEY_STEP), 'set')
      session.finish()
      refresh()
    }
    slider.addEventListener('keydown', event => stepBy(event, KEYS_UP, KEYS_DOWN))
    // Left and right move between the digits there.
    number.addEventListener('keydown', event => stepBy(event, KEYS_UP.slice(0, 1), KEYS_DOWN.slice(0, 1)))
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

    const details = make('p', {})
    const group = make(
      'section',
      { className: 'movement' },
      make('div', { className: 'row' }, make('span', { className: 'name' }, label), number, make('span', {}, row.unit), reset),
      slider,
      make('details', {}, make('summary', {}, 'Range details'), details),
    )
    if (row.badge) group.prepend(make('span', { className: 'badge' }, row.badge))
    group.addEventListener('focusin', () => use(row))
    return { row, slider, number, reset, details, group }
  }
  let inputs: ReturnType<typeof makeRow>[] = []

  /** Fills the panel with the controls of one joint, `extras` under its name. `use` hears which one the artist works with. */
  function show(joint: string, rows: Row[], extras: HTMLElement[], use: (row: Row) => void) {
    say('')
    inputs = rows.map(row => makeRow(row, use))
    panel.replaceChildren(make('h2', {}, jointName(joint)), ...extras, ...inputs.map(({ group }) => group), linking, tall, make('p', { className: 'hint' }, LOCKED[joint] ?? ''), locked, notice, adults, foot)
    refresh()
  }

  function refresh() {
    const { angles, shape } = editor.values()
    notice.hidden = !inputs.some(({ row }) => row.kind === 'motion' && editor.unverified(row.index))
    adults.hidden = !editor.bodies[editor.body()]!.child || !inputs.some(({ row }) => row.kind === 'motion' && editor.motions[row.index]!.basis === 'Nasa')
    if (stop.textContent && stoppedAt !== snapshot()) say('')
    const extended = editor.extended()
    linking.hidden = !inputs.some(({ row }) => hasSides(row))
    tall.hidden = !inputs.some(({ row }) => row.id === SIZE)
    if (!tall.hidden) tall.textContent = heightText(editor.height())
    locked.hidden = extended || !inputs.some(({ row }) => row.badge)
    for (const { row, slider, number, reset, details } of inputs) {
      slider.disabled = number.disabled = reset.disabled = Boolean(row.badge) && !extended
      const value = round((row.kind === 'motion' ? angles : shape)[row.index]! * row.scale)
      slider.min = String(row.low)
      slider.max = String(row.high)
      details.textContent = row.details
      slider.value = String(value)
      number.value = String(value)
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
    tell,
    release,
    /** What the panel says besides its numbers. */
    notes: () => [...panel.querySelectorAll<HTMLElement>('p.hint:not([hidden]), p.stop')].map(note => note.textContent).filter(Boolean),
    /** Marks the movement whose handle shows in the view. */
    mark(row?: Row) {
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
