// The choice between NASA's ranges alone and Extended. Going back shows what would change before anything moves.
import { jointName } from './names'
import type { Session } from './session'
import { given, refuse, type Tool } from './webmcp'
import { rangesText, rowLabel, type Row } from './words'

const NASA_ONLY = 'nasa'
const EXTENDED = 'extended'

export function makeRanges(list: HTMLSelectElement, dialog: HTMLDialogElement, rows: Row[], session: Session, say: (text: string, again?: () => string) => void) {
  const { editor } = session
  const chosen = () => (editor.extended() ? EXTENDED : NASA_ONLY)

  /** What going back to NASA only would take to zero, in words. */
  function losses() {
    const { angles } = editor.values()
    return rows
      .filter(row => row.kind === 'motion' && editor.needsExtended(row.index))
      .map(row => `${jointName(row.joint)}, ${rowLabel(row).toLowerCase()}: ${Number((angles[row.index]! * row.scale).toFixed(1))}°`)
  }

  /** Says what is in the way when a movement cannot go back to zero; empty when all went well. */
  function choose(extended: boolean) {
    const done = session.chooseRanges(extended)
    if (done.stop === 'free') return ''
    const problem = rangesText(done)
    const { kept } = done
    say(problem, kept && (() => rangesText(session.release(kept, () => editor.chooseRanges(extended)))))
    return problem
  }

  function change() {
    if (list.value === EXTENDED || !losses().length) return choose(list.value === EXTENDED)
    list.value = EXTENDED
    fill()
    dialog.returnValue = ''
    dialog.showModal()
  }

  const fill = () => dialog.querySelector('ul')!.replaceChildren(...losses().map(text => Object.assign(document.createElement('li'), { textContent: text })))

  list.addEventListener('change', change)
  dialog.addEventListener('close', () => { if (dialog.returnValue === NASA_ONLY) choose(false) })
  const show = () => {
    list.value = chosen()
    // Undo and outside edits still work behind the question, so its list has to follow, and a question about nothing goes away.
    if (!dialog.open) return
    if (losses().length) fill()
    else dialog.close(EXTENDED)
  }
  session.onChange(show)
  show()

  const tool: Tool = {
    name: 'choose_ranges',
    description: 'Chooses NASA ranges only or Extended; going back to NASA only lists what would reset and needs reset set to true.',
    inputSchema: {
      type: 'object',
      properties: { ranges: { type: 'string', enum: [NASA_ONLY, EXTENDED] }, reset: { type: 'boolean' } },
      required: ['ranges'],
    },
    execute: async input => {
      const { ranges, reset } = given(input)
      if (ranges !== NASA_ONLY && ranges !== EXTENDED) return refuse('Unknown ranges.', { ranges: [NASA_ONLY, EXTENDED] })
      const lost = ranges === NASA_ONLY ? losses() : []
      if (lost.length && reset !== true) return refuse('These movements would go back to 0°. Send reset as true to go on.', { would_reset: lost })
      const problem = choose(ranges === EXTENDED)
      if (problem) return refuse(problem, { ranges: chosen() })
      return { ok: true, ranges: chosen(), reset: lost }
    },
  }
  return { chosen, tool }
}
