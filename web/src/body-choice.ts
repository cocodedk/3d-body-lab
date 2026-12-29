// The list of bodies. The pose stays when another one is chosen.
import type { Bodies } from './body'
import type { Session } from './session'
import { given, refuse, type Tool } from './webmcp'
import { BODIES, bodyText, NO_BODY } from './words'

export function makeBodyChoice(list: HTMLSelectElement, bodies: Bodies, session: Session, say: (text: string, again?: () => string) => void) {
  const { editor } = session
  const names = editor.bodies.map(({ id }) => id)
  const chosen = () => names[editor.body()]!
  let wanted = editor.body()

  /** Fetches the body before anything changes. Says why when it stays the same; a later choice that came first says nothing. */
  async function choose(kind: number) {
    wanted = kind
    try {
      await bodies.load(kind)
    } catch (error) {
      console.error(error)
      show()
      say(NO_BODY)
      return NO_BODY
    }
    if (wanted !== kind) return ''
    const done = session.chooseBody(kind)
    if (done.stop === 'free') return ''
    const problem = bodyText(done)
    const { kept } = done
    say(problem, kept && (() => bodyText(session.release(kept, () => editor.chooseBody(kind)))))
    return problem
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
      const problem = await choose(names.indexOf(body))
      return problem ? refuse(problem, { body: chosen() }) : { ok: chosen() === body, body: chosen() }
    },
  }
  return { chosen, tool }
}
