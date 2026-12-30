import type { Panel } from './panel'
import type { Session } from './session'
import { given, refuse, type Tool } from './webmcp'
import type { Row } from './words'

export function editTools(session: Session, panel: Panel, rows: Row[]): Tool[] {
  const ids = rows.map(row => row.id)
  const current = () => {
    const { angles, shape } = session.editor.values()
    return rows.map(({ id, label, minus, kind, index, scale, low, high, unit }) => ({
      id, does: label, below_zero: minus, unit: unit.trim(), value: (kind === 'motion' ? angles : shape)[index]! * scale, low, high,
    }))
  }
  const history = () => ({ can_undo: session.editor.canUndo(), can_redo: session.editor.canRedo(), save: session.status() })
  const step = (name: 'undo' | 'redo', description: string): Tool => ({
    name,
    description,
    execute: async () => ({ ok: session[name](), values: current(), ...history() }),
  })

  return [
    {
      name: 'describe_body',
      description: 'Lists every movement and measurement you can change, with its current value, its range and its unit, and the height of the body in metres. A name that ends in .L or .R is for the left or right side of the body.',
      annotations: { readOnlyHint: true },
      execute: async () => ({ ok: true, values: current(), height: session.editor.height(), ...history() }),
    },
    {
      name: 'set_value',
      description: 'Bends a joint or changes a measurement as one undoable edit, and returns the value the body really took and why it stopped; a value that would push two parts of the body into each other changes nothing. With linked, the other side changes by the same amount. The eyes follow join_eyes instead.',
      inputSchema: {
        type: 'object',
        properties: { id: { type: 'string', enum: ids }, value: { type: 'number' }, linked: { type: 'boolean' } },
        required: ['id', 'value'],
      },
      execute: async input => {
        const { id, value, linked } = given(input)
        const row = rows.find(known => known.id === id)
        if (!row) return refuse('Unknown id.', { ids })
        if (typeof value !== 'number' || !Number.isFinite(value)) return refuse('Give a number.')
        const { applied, text } = panel.ask(row, value, 'edit', linked === true)
        if (!applied) return refuse('The studio could not use that value.')
        return { ok: true, asked: value, value: applied.value * row.scale, stopped: text || null, ...history() }
      },
    },
    {
      name: 'release_and_apply',
      description: 'After a change was refused because of a hand or a foot that is kept in place: lets go of it and makes that change, as one undoable edit. Changes nothing when the change still cannot be made.',
      execute: async () => {
        const before = session.editor.kept().length
        const text = panel.release()
        if (text === null) return refuse('No change is waiting for a hand or a foot to be released.')
        return { ok: session.editor.kept().length < before, note: text || null, kept_in_place: session.editor.kept(), ...history() }
      },
    },
    {
      name: 'place_on_floor',
      description: 'Moves the whole body up or down until its lower foot stands on the floor, as one undoable edit, and says whether it moved.',
      execute: async () => ({ ok: true, moved: session.placeOnFloor(), ...history() }),
    },
    step('undo', 'Takes back the last edit and returns the values after it.'),
    step('redo', 'Repeats the edit that was last taken back and returns the values after it.'),
  ]
}
