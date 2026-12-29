// Which joint the panel, the arc and the handle belong to. Choosing one never changes the body or the camera.
import type { Figure } from './figure'
import type { Panel } from './panel'
import type { Session } from './session'
import { given, refuse, type Tool } from './webmcp'
import { jointName, type Row } from './words'

const FIRST_JOINT = 'Elbow.R'

export function makeSelection(list: HTMLSelectElement, rows: Row[], session: Session, figure: Figure, panel: Panel, redraw: () => void) {
  const joints = [...new Set(rows.filter(row => row.kind === 'motion').map(row => row.joint))]
  let selected = FIRST_JOINT
  const movement = () => rows.find(row => row.kind === 'motion' && row.joint === selected)!

  function select(joint: string) {
    session.finish()
    selected = joint
    list.value = joint
    panel.show(joint, rows.filter(row => row.joint === joint))
    figure.select(movement().index)
    redraw()
  }

  list.append(...joints.map(joint => new Option(jointName(joint), joint)))
  list.addEventListener('change', () => select(list.value))
  select(FIRST_JOINT)

  const tool: Tool = {
    name: 'select_joint',
    description: 'Selects a joint, so its controls and its handle show, and returns the selected joint.',
    inputSchema: { type: 'object', properties: { joint: { type: 'string', enum: joints } }, required: ['joint'] },
    execute: async input => {
      const { joint } = given(input)
      if (typeof joint !== 'string' || !joints.includes(joint)) return refuse('Unknown joint.', { joints })
      select(joint)
      return { ok: true, selected }
    },
  }
  return { joints, joint: () => selected, movement, tool }
}
