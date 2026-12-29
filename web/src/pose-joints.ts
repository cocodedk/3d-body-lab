// Which joint of a GLB file is which of ours, where its names are not ours.
import type { Editor } from './editor'
import { make } from './make'
import type { PoseSeen } from './portable'
import { JOINTS, JOINTS_HINT, NO_JOINT, pairName } from './pose-words'

/** Each of the asked joints with the name it has in the file; null when it has none. */
export const jointsOf = ({ names, pairs }: PoseSeen) => Object.fromEntries(pairs.map(({ joint, to }) => [joint, to === null ? null : names[to]!]))

/** A choice for each asked joint. */
export function pairRows({ names, pairs }: PoseSeen, change: (pair: number, to: number | null) => void) {
  const rows = pairs.map(({ joint, to }, pair) => {
    const select = make('select', {}, new Option(NO_JOINT, ''), ...names.map((name, i) => new Option(name, String(i))))
    select.value = String(to ?? '')
    select.addEventListener('change', () => change(pair, select.value ? Number(select.value) : null))
    return make('label', { className: 'row' }, make('span', { className: 'name' }, pairName(joint)), select)
  })
  return [make('summary', {}, JOINTS), make('p', { className: 'hint' }, JOINTS_HINT), ...rows]
}

/** Takes over the joints a tool names, ours to theirs. In words what is wrong with them; empty when nothing is. */
export function setPairs(editor: Editor, file: bigint, named: unknown) {
  if (!named) return ''
  const { names, pairs } = editor.seePose(file)
  for (const [ours, theirs] of Object.entries(named)) {
    const [pair, to] = [pairs.findIndex(({ joint }) => joint === ours), theirs === null ? null : names.indexOf(String(theirs))]
    if (pair < 0 || to === -1) return `Give joints as ours to theirs. Ours are ${pairs.map(({ joint }) => joint).join(', ')}; theirs are the names in the file, or null for none.`
    editor.pairJoint(file, pair, to)
  }
  return ''
}
