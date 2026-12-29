// The list of bodies. The pose stays when another one is chosen.
import type { Bodies } from './body'
import type { Session } from './session'
import { given, refuse, type Tool } from './webmcp'
import { BODIES } from './words'

export function makeBodyChoice(list: HTMLSelectElement, bodies: Bodies, session: Session, failed: () => void) {
  const { editor } = session
  const names = editor.bodies.map(({ id }) => id)
  const chosen = () => names[editor.body()]!
  let wanted = editor.body()

  /** Fetches the body before anything changes. False when it did not load or a later choice came first. */
  async function choose(kind: number) {
    wanted = kind
    try {
      await bodies.load(kind)
    } catch (error) {
      console.error(error)
      show()
      failed()
      return false
    }
    if (wanted !== kind) return false
    session.chooseBody(kind)
    return true
  }

  const show = () => { list.value = chosen() }
  list.append(...names.map(name => new Option(BODIES[name] ?? name, name)))
  list.addEventListener('change', () => choose(list.selectedIndex))
  session.onChange(show)
  show()

  const tool: Tool = {
    name: 'choose_body',
    description: 'Puts another body in the same pose as one undoable edit, and returns the chosen body.',
    inputSchema: { type: 'object', properties: { body: { type: 'string', enum: names } }, required: ['body'] },
    execute: async input => {
      const { body } = given(input)
      if (typeof body !== 'string' || !names.includes(body)) return refuse('Unknown body.', { bodies: names })
      if (!(await choose(names.indexOf(body)))) return refuse('That body did not load.', { body: chosen() })
      return { ok: true, body: chosen() }
    },
  }
  return { chosen, tool }
}
