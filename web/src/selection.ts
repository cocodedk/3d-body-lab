// Which joint the panel belongs to, and which of its movements the arc and the handle show. Choosing one never changes the body or the camera.
import { NO_MOVEMENT, type Figure } from './figure'
import type { Panel } from './panel'
import type { Session } from './session'
import { given, refuse, type Tool } from './webmcp'
import { jointName, regionOf } from './names'
import type { Row } from './words'

const FIRST_JOINT = 'Elbow.R'
const WHOLE_BODY = 'Pelvis'

export function makeSelection(list: HTMLSelectElement, rows: Row[], session: Session, figure: Figure, panel: Panel, redraw: () => void) {
  const movements = rows.filter(row => row.kind === 'motion')
  const joints = [...new Set([WHOLE_BODY, ...rows.map(row => row.joint)])]
  let selected = FIRST_JOINT
  let movement: Row | undefined

  /** Gives the handle to one movement, or to none. */
  function give(row?: Row) {
    movement = row
    panel.mark(row)
    figure.select(row?.index ?? NO_MOVEMENT)
    redraw()
  }

  /** A measurement has no handle, so the last movement keeps it. */
  const use = (row: Row) => { if (row.kind === 'motion') give(row) }

  function select(joint: string) {
    session.finish()
    // A turn of the upper arm swings the bent forearm, so an artist looks for it at the elbow too.
    const swing = joint.replace('Elbow', 'shoulder-turn')
    selected = joint
    list.value = joint
    panel.show(joint, rows.filter(row => row.joint === joint || row.id === swing), use)
    give(movements.find(row => row.joint === joint))
  }

  for (const joint of joints) {
    const label = regionOf(joint)
    let region = [...list.querySelectorAll('optgroup')].find(group => group.label === label)
    if (!region) list.append((region = Object.assign(document.createElement('optgroup'), { label })))
    region.append(new Option(jointName(joint), joint))
  }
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
  return { joints, joint: () => selected, movement: () => movement, tool }
}
