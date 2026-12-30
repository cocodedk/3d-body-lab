// Which joint the panel belongs to, and which of its movements the arc and the handle show. Choosing one never changes the body or the camera.
import { NO_MOVEMENT, type Figure } from './figure'
import type { Panel } from './panel'
import type { Session } from './session'
import { given, refuse, type Tool } from './webmcp'
import { jointName, regionOf } from './names'
import { ALSO_HERE, NO_PART, type Row } from './words'

const FIRST_JOINT = 'Elbow.R'
const WHOLE_BODY = 'Pelvis'

/** A part of the panel that only some joints have. */
interface Section { element: HTMLElement; show: (joint: string) => void }

interface Parts { list: HTMLSelectElement; find: HTMLInputElement; nothing: HTMLElement }

export function makeSelection({ list, find, nothing }: Parts, rows: Row[], session: Session, figure: Figure, panel: Panel, sections: Section[], redraw: () => void) {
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

  /** A button for each of the parts that lie close together, except the selected one. */
  function alsoHere(together: string[]) {
    const also = Object.assign(document.createElement('div'), { className: 'also', hidden: together.length < 2 })
    const buttons = together.slice(1).map(joint => {
      const button = Object.assign(document.createElement('button'), { type: 'button', textContent: jointName(joint) })
      button.addEventListener('click', () => select(joint, together.filter(other => other !== joint)))
      return button
    })
    also.append(ALSO_HERE, ...buttons)
    return also
  }

  /** A measurement has no handle, so the last movement keeps it. */
  const use = (row: Row) => { if (row.kind === 'motion') give(row) }

  /** `others` are parts that lie beside the one an artist clicked. */
  function select(joint: string, others: string[] = []) {
    session.finish()
    // A turn of the upper arm swings the bent forearm, so an artist looks for it at the elbow too.
    const swing = joint.replace('Elbow', 'shoulder-turn')
    selected = joint
    sections.forEach(section => section.show(joint))
    list.value = joint
    panel.show(joint, [...rows.filter(row => row.joint === joint), ...rows.filter(row => row.id === swing)], [alsoHere([joint, ...others]), ...sections.map(({ element }) => element)], use)
    give(movements.find(row => row.joint === joint))
  }

  for (const joint of joints) {
    const label = regionOf(joint)
    let region = [...list.querySelectorAll('optgroup')].find(group => group.label === label)
    if (!region) list.append((region = Object.assign(document.createElement('optgroup'), { label })))
    region.append(new Option(jointName(joint), joint))
  }
  list.addEventListener('change', () => select(list.value))

  const shown = () => [...list.options].filter(option => !option.hidden)
  /** Hides the parts whose side and name do not hold every typed word. The selection stays. */
  function filter() {
    const words = find.value.toLowerCase().split(/\s+/)
    for (const region of list.querySelectorAll('optgroup')) {
      const options = [...region.querySelectorAll('option')]
      for (const option of options) {
        const name = `${region.label} ${option.text}`.toLowerCase()
        option.hidden = !words.every(word => name.includes(word))
      }
      region.hidden = options.every(option => option.hidden)
    }
    nothing.textContent = shown().length ? '' : NO_PART
  }
  find.addEventListener('input', filter)
  /** The first part whose own name holds what was typed; “neck” is also in the name of the region the torso is in. */
  const meant = () => shown().find(({ text }) => text.toLowerCase().includes(find.value.trim().toLowerCase())) ?? shown()[0]
  find.addEventListener('keydown', event => {
    const part = meant()
    if (event.key === 'Enter' && part) select(part.value)
  })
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
  return { joints, select, joint: () => selected, movement: () => movement, tool }
}
