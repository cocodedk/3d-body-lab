// Moving a hand or a foot to a place; the limb follows. Shown with the wrist and the ankle.
import { ENDS } from './editor'
import { inCentimetres, makePlaceFields, placeFrom } from './place-fields'
import type { Session } from './session'
import { given, refuse, type Tool } from './webmcp'
import { KEEP, keepHint, leadText, moveHint, moveTitle } from './words'

export function makePlace(session: Session, say: (text: string) => void) {
  const { editor } = session
  let joint = ''
  const isEnd = (name: string) => ENDS.includes(name)
  const placeOf = (name: string) => editor.frames()[editor.bones.findIndex(bone => bone.joint === name)]!.slice(0, 3)
  const at = () => (isEnd(joint) ? placeOf(joint) : null)

  const title = document.createElement('h3')
  const fields = makePlaceFields({ at, move })
  const element = Object.assign(document.createElement('section'), { className: 'place' })
  const hint = Object.assign(document.createElement('p'), { className: 'hint' })
  element.append(title, hint)
  element.append(...fields.rows)

  const box = Object.assign(document.createElement('input'), { type: 'checkbox' })
  const keeping = Object.assign(document.createElement('label'), { className: 'link' })
  keeping.append(box, KEEP)
  const why = Object.assign(document.createElement('p'), { className: 'hint' })
  element.append(keeping, why)
  box.addEventListener('change', () => session.keep(joint, box.checked))

  /** Goes there as far as the body allows. `alone` is all or nothing where parts touch, and one step to undo. */
  function move(to: number[], alone: boolean) {
    const led = session[alone ? 'leadAlone' : 'lead'](joint, to)
    const text = led ? leadText(joint, led, editor.extended()) : ''
    say(text)
    refresh()
    return { place: inCentimetres(placeOf(joint)), note: text || null }
  }

  function refresh() {
    element.hidden = !at()
    box.checked = editor.kept().includes(joint)
    fields.refresh()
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
      const { joint: wanted, ...numbers } = given(input)
      if (typeof wanted !== 'string' || !isEnd(wanted)) return refuse('Unknown joint.', { joints: ENDS })
      const to = placeFrom(numbers)
      if (!to) return refuse('Give left, height and forward as numbers.')
      select(wanted)
      return { ok: true, ...move(to, true) }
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
