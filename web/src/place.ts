// Moving a hand or a foot to a place; the limb follows. Shown with the wrist and the ankle.
import { ENDS } from './editor'
import type { Session } from './session'
import { given, refuse, type Tool } from './webmcp'
import { KEEP, keepHint, leadText, moveHint, moveTitle, PLACE_LABELS } from './words'

const CENTIMETRES = 100
const DECIMALS = 1
/** What an arrow key changes, in centimetres; with Shift it is FINE. */
const KEY_STEP = 1
const FINE = 0.1

export function makePlace(session: Session, say: (text: string) => void) {
  const { editor } = session
  let joint = ''
  const isEnd = (name: string) => ENDS.includes(name)
  const placeOf = (name: string) => editor.frames()[editor.bones.findIndex(bone => bone.joint === name)]!.slice(0, 3)
  const at = () => (isEnd(joint) ? placeOf(joint) : null)
  const shown = (metres: number) => (metres * CENTIMETRES).toFixed(DECIMALS)

  const title = document.createElement('h3')
  const fields = PLACE_LABELS.map(label => Object.assign(document.createElement('input'), { type: 'number', step: String(FINE), ariaLabel: `${label} in centimetres` }))
  const element = Object.assign(document.createElement('section'), { className: 'place' })
  const hint = Object.assign(document.createElement('p'), { className: 'hint' })
  element.append(title, hint)
  fields.forEach((field, i) => {
    const row = Object.assign(document.createElement('label'), { className: 'row' })
    row.append(Object.assign(document.createElement('span'), { className: 'name', textContent: PLACE_LABELS[i] }), field, 'cm')
    element.append(row)
    const typed = (step = 0) => {
      const to = at()
      if (!to || !Number.isFinite(field.valueAsNumber)) return refresh()
      to[i] = (field.valueAsNumber + step) / CENTIMETRES
      move(to, 'leadAlone')
    }
    field.addEventListener('change', () => typed())
    field.addEventListener('keydown', event => {
      const way = Number(event.key === 'ArrowUp') - Number(event.key === 'ArrowDown')
      if (!way) return
      event.preventDefault()
      typed(way * (event.shiftKey ? FINE : KEY_STEP))
    })
  })

  const box = Object.assign(document.createElement('input'), { type: 'checkbox' })
  const keeping = Object.assign(document.createElement('label'), { className: 'link' })
  keeping.append(box, KEEP)
  const why = Object.assign(document.createElement('p'), { className: 'hint' })
  element.append(keeping, why)
  box.addEventListener('change', () => session.keep(joint, box.checked))

  /** Goes there as far as the body allows. `leadAlone` is all or nothing where parts touch, and one step to undo. */
  function move(to: number[], via: 'lead' | 'leadAlone') {
    const led = session[via](joint, to)
    const text = led ? leadText(joint, led, editor.extended()) : ''
    say(text)
    refresh()
    return { place: placeOf(joint).map(metres => Number(shown(metres))), note: text || null }
  }

  function refresh() {
    const now = at()
    element.hidden = !now
    box.checked = editor.kept().includes(joint)
    now?.forEach((metres, i) => { fields[i]!.value = shown(metres) })
  }

  function show(selected: string) {
    joint = selected
    if (isEnd(joint)) {
      title.textContent = moveTitle(joint)
      hint.textContent = moveHint(joint)
      why.textContent = keepHint(joint)
    }
    refresh()
  }
  session.onChange(refresh)

  const number = { type: 'number' }
  const tools = (select: (joint: string) => void): Tool[] => [{
    name: 'move_to',
    description: 'Moves a hand or a foot to a place in centimetres (left of the middle of the body, height, forward) as one undoable edit; the limb follows. Returns where it ended and what stopped it.',
    inputSchema: { type: 'object', properties: { joint: { type: 'string', enum: ENDS }, left: number, height: number, forward: number }, required: ['joint', 'left', 'height', 'forward'] },
    execute: async input => {
      const { joint: wanted, left, height, forward } = given(input)
      if (typeof wanted !== 'string' || !isEnd(wanted)) return refuse('Unknown joint.', { joints: ENDS })
      const to = [left, height, forward].map(value => (typeof value === 'number' ? value / CENTIMETRES : NaN))
      if (!to.every(Number.isFinite)) return refuse('Give left, height and forward as numbers.')
      select(wanted)
      return { ok: true, ...move(to, 'leadAlone') }
    },
  }, {
    name: 'keep_in_place',
    description: 'Keeps a hand or a foot where it is while the rest of the body changes, or lets go of it, as one undoable edit; returns all that are kept.',
    inputSchema: { type: 'object', properties: { joint: { type: 'string', enum: ENDS }, on: { type: 'boolean' } }, required: ['joint', 'on'] },
    execute: async input => {
      const { joint: wanted, on } = given(input)
      if (typeof wanted !== 'string' || !isEnd(wanted) || typeof on !== 'boolean') return refuse('Give a joint, and on as true or false.', { joints: ENDS })
      select(wanted)
      session.keep(wanted, on)
      return { ok: true, kept_in_place: editor.kept() }
    },
  }]
  return { element, at, move, show, tools }
}

export type Place = ReturnType<typeof makePlace>
