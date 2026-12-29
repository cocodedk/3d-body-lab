// What both eyes share: whether they turn together, the point they look at, and looking straight ahead. Shown with either eye.
import { gazeText, LOOK_AHEAD, LOOK_AT, LOOK_AT_HINT, lookText, TOGETHER, TOGETHER_HINT } from './gaze-words'
import { make } from './make'
import { inCentimetres, makePlaceFields, placeFrom } from './place-fields'
import type { Session } from './session'
import { given, refuse, type Tool } from './webmcp'
import { NEEDS_EXTENDED } from './words'

export const EYES = ['Eye.L', 'Eye.R']

export function makeGaze(session: Session, say: (text: string) => void) {
  const { editor } = session
  let eye = EYES[0]!
  /** The point shows with an eye, and only while the eyes can turn. */
  const at = () => (!element.hidden && editor.extended() ? editor.gazePoint() : null)
  const box = make('input', { type: 'checkbox' })
  const ahead = make('button', { type: 'button' }, LOOK_AHEAD)
  const fields = makePlaceFields({ at, move })
  const aiming = make('div', {}, make('h3', {}, LOOK_AT), make('p', { className: 'hint' }, LOOK_AT_HINT), ...fields.rows)
  const element = make('section', { className: 'place', hidden: true }, make('label', { className: 'link' }, box, TOGETHER), make('p', { className: 'hint' }, TOGETHER_HINT), ahead, aiming)

  function join(together: boolean, from: string) {
    const text = gazeText(session.joinEyes(together, EYES.indexOf(from)))
    say(text)
    return text
  }
  function lookAhead() {
    const text = gazeText(session.lookAhead())
    say(text)
    return text
  }
  /** `alone` is all or nothing, and one step to undo; a drag goes as far as both eyes can. */
  function move(to: number[], alone: boolean) {
    const text = lookText(session.lookAt(to, alone), alone)
    say(text)
    refresh()
    return text
  }
  box.addEventListener('change', () => join(box.checked, eye))
  ahead.addEventListener('click', lookAhead)

  function refresh() {
    box.checked = editor.eyesTogether()
    box.disabled = ahead.disabled = aiming.hidden = !editor.extended()
    fields.refresh()
  }
  session.onChange(refresh)

  function show(joint: string) {
    element.hidden = !EYES.includes(joint)
    if (!element.hidden) eye = joint
    refresh()
  }

  const answer = (text: string) => ({ ok: !text, note: text || null, eyes_together: editor.eyesTogether(), eyes_aimed: editor.aimed() })
  const number = { type: 'number' }
  const tools: Tool[] = [
    {
      name: 'look_at',
      description: 'Makes both eyes look at a place in centimetres (left of the middle of the body, height, forward) as one undoable edit; the place then moves along with the head. Returns the place they look at.',
      inputSchema: { type: 'object', properties: { left: number, height: number, forward: number }, required: ['left', 'height', 'forward'] },
      execute: async input => {
        const to = placeFrom(given(input))
        if (!to) return refuse('Give left, height and forward as numbers.')
        return editor.extended() ? { ...answer(move(to, true)), place: inCentimetres(editor.gazePoint()) } : refuse(NEEDS_EXTENDED)
      },
    },
    {
      name: 'join_eyes',
      description: 'Makes both eyes turn together, looking the way the named eye does, or lets each turn alone, as one undoable edit.',
      inputSchema: { type: 'object', properties: { together: { type: 'boolean' }, eye: { type: 'string', enum: EYES } }, required: ['together', 'eye'] },
      execute: async input => {
        const { together, eye: from } = given(input)
        if (typeof together !== 'boolean' || typeof from !== 'string' || !EYES.includes(from)) return refuse('Give together as true or false, and an eye.', { eyes: EYES })
        return editor.extended() ? answer(join(together, from)) : refuse(NEEDS_EXTENDED)
      },
    },
    {
      name: 'look_ahead',
      description: 'Makes both eyes look straight ahead and turn together again, as one undoable edit.',
      execute: async () => answer(lookAhead()),
    },
  ]
  return { element, at, move, show, tools }
}
