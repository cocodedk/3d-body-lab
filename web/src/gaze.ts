// What both eyes share: whether they turn together, and looking straight ahead. Shown with either eye.
import { make } from './make'
import type { Session } from './session'
import { given, refuse, type Tool } from './webmcp'
import { gazeText, LOOK_AHEAD, NEEDS_EXTENDED, TOGETHER, TOGETHER_HINT } from './words'

export const EYES = ['Eye.L', 'Eye.R']

export function makeGaze(session: Session, say: (text: string) => void) {
  const { editor } = session
  let eye = EYES[0]!
  const box = make('input', { type: 'checkbox' })
  const ahead = make('button', { type: 'button' }, LOOK_AHEAD)
  const element = make('section', { className: 'place' }, make('label', { className: 'link' }, box, TOGETHER), make('p', { className: 'hint' }, TOGETHER_HINT), ahead)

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
  box.addEventListener('change', () => join(box.checked, eye))
  ahead.addEventListener('click', lookAhead)

  function refresh() {
    box.checked = editor.eyesTogether()
    box.disabled = ahead.disabled = !editor.extended()
  }
  session.onChange(refresh)

  function show(joint: string) {
    element.hidden = !EYES.includes(joint)
    if (!element.hidden) eye = joint
    refresh()
  }

  const answer = (text: string) => ({ ok: !text, note: text || null, eyes_together: editor.eyesTogether() })
  const tools: Tool[] = [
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
  return { element, show, tools }
}
