// What an artist reads and is asked when a 3D file is not the one its project would be written to.
import type { Editor } from './editor'
import { ask, make } from './make'
import { jointName } from './names'
import type { Changes, ProjectFile, ShapeChange } from './portable'
import { problemText } from './pose-words'

const MOST_NAMES = 5
const more = (joints: string[]) => (joints.length > MOST_NAMES ? ` and ${joints.length - MOST_NAMES} more` : '')
const named = (joints: string[]) => joints.slice(0, MOST_NAMES).map(jointName).join(', ') + more(joints)
const most = (sizes: number[]) => Math.max(...sizes).toFixed(1)

const howFar = (what: string, change: ShapeChange) =>
  change === 'Same' ? '' : change === 'Rebuilt' ? `${what} was built anew.` : `${what} is different, by up to ${most([change.Moved.millimetres])} mm.`

const changeTexts = ({ missing, added, moved, turned, at, animated, shape, posed }: Changes) => [
  turned.length ? `The pose${at ? ' at the end of the animation' : ''} is different, by up to ${most(turned.map(joint => joint.degrees))}°: ${named(turned.map(({ joint }) => joint))}.` : '',
  animated ? 'It has other animations, or one that moves.' : '',
  missing.length ? `These joints are missing: ${named(missing)}.` : '',
  added.length ? `These joints are new: ${added.slice(0, MOST_NAMES).join(', ')}${more(added)}.` : '',
  moved.length ? `These joints rest in another place, by up to ${most(moved.map(joint => joint.millimetres))} mm: ${named(moved.map(({ joint }) => joint))}.` : '',
  howFar('The shape', shape),
  // At rest it is the same already, so it comes from the skin weights or the place of the body.
  shape === 'Same' ? howFar('The place of the body or the way its skin follows the joints', posed) : '',
].filter(Boolean)

/** Compares a project with a GLB file. Null when there is nothing to ask: the file is what the project would be written to, or
 * the project cannot be opened, which is said when it is tried. */
export function changesOf(editor: Editor, project: ProjectFile, glb: Uint8Array) {
  const { changes, problem } = editor.changes(project, glb) ?? { changes: null, problem: null }
  if (changes) return changes.same ? null : { texts: changeTexts(changes), at: changes.at }
  return problem && { texts: [problemText({ problem })], at: null }
}

/** `pose` to choose the pose of the file, `project` to open the project alone, empty to open nothing. */
export function askAbout(dialog: HTMLDialogElement, { texts, at }: NonNullable<ReturnType<typeof changesOf>>) {
  dialog.querySelector('ul')!.replaceChildren(...texts.map(text => make('li', {}, text)))
  dialog.querySelector<HTMLElement>('[value=pose]')!.hidden = at === null
  return ask(dialog)
}
