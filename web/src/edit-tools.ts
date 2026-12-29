import type { Session } from './session'
import { given, refuse, type Tool } from './webmcp'
import { stopText, type Row } from './words'

export function editTools(session: Session, rows: Row[]): Tool[] {
  const ids = rows.map(row => row.id)
  const current = () => {
    const { angles, shape } = session.editor.values()
    return rows.map(({ id, label, minus, kind, index, scale, low, high, unit }) => ({
      id, does: label, below_zero: minus, unit: unit.trim(), value: (kind === 'motion' ? angles : shape)[index]! * scale, low, high,
    }))
  }
  const height = () => session.editor.height()
  const history = () => ({ can_undo: session.editor.canUndo(), can_redo: session.editor.canRedo(), save: session.status() })
  const step = (name: 'undo' | 'redo', description: string): Tool => ({
    name,
    description,
    execute: async () => ({ ok: session[name](), values: current(), ...history() }),
  })

  return [
    {
      name: 'describe_body',
      description: 'Lists every movement and measurement you can change, with its current value, its range and its unit, and the height of the body in metres.',
      annotations: { readOnlyHint: true },
      execute: async () => ({ ok: true, values: current(), height: height(), ...history() }),
    },
    {
      name: 'set_value',
      description: 'Bends a joint or changes a measurement as one undoable edit, and returns the value the body really took and why it stopped; a value that would push two parts of the body into each other changes nothing. With linked, a measurement changes the other side by the same amount.',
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
        const applied = session.edit(row.kind, row.index, value / row.scale, linked === true)
        if (!applied) return refuse('The studio could not use that value.')
        const kept = applied.value * row.scale
        return { ok: true, asked: value, value: kept, stopped: stopText(row, applied, kept) || null, ...history() }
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
