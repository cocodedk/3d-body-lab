// The studio's core as the page has it, for a check that runs without a browser.
import { readFileSync } from 'node:fs'
import { Vector3 } from 'three'
import { CLIP, report } from './arm-reader.mjs'
import { pieces } from './stitch.mjs'
import { openEditor } from '../../web/src/editor.ts'
import { loadWasm } from '../../web/src/wasm.ts'

/** The loaded core, for a check that has to change one of its calls. */
export const wasm = await loadWasm(new Response(readFileSync('web/public/core.wasm'), { headers: { 'content-type': 'application/wasm' } }))

const PLACE = 3
/** The points or triangles of a flat list, three numbers each. */
export const listed = numbers => Array.from({ length: numbers.length / PLACE }, (_, i) => [...numbers.subarray(i * PLACE, (i + 1) * PLACE)])

/** Makes a change the way a drag does: it goes as far as it can, where a typed one is refused as a whole. */
export function dragged(editor, change) {
  editor.begin()
  const answer = change()
  editor.commit()
  return answer
}

/** The skin of the open body as made: the largest piece of its surface, so without the eyeballs and their points. Its points are where they are now. */
export function skinOf(editor, corners) {
  const all = listed(corners)
  const largest = pieces(all).reduce((most, piece) => (piece.length > most.length ? piece : most)).map(i => all[i])
  const places = listed(editor.surface())
  const own = [...new Set(largest.flat())]
  const numberOf = new Map(own.map((point, i) => [point, i]))
  return { points: own.map(point => new Vector3(...places[point])), triangles: largest.map(three => three.map(point => numberOf.get(point))) }
}

export const surfaceFile = id => new Uint8Array(readFileSync(`web/public/bodies/${id}.bin`))

/** An editor that wears these bodies, by their places in its list; every one when none are named. */
export function openStudio(kinds) {
  const editor = openEditor(wasm)
  const bodies = editor.bodies.map(({ id }, kind) => (kinds?.includes(kind) ?? true) && editor.wear(kind, surfaceFile(id)))
  return { editor, bodies }
}

/** Sets movements by their names, one after the other. An eye that is named is turned
 * without the other. Throws when one stops before it is there. */
export function pose(editor, turns) {
  for (const [motion, degrees] of Object.entries(turns)) {
    if (motion.startsWith('eye-')) editor.joinEyes(false, 0)
    const { value, stop } = editor.bend(editor.motions.findIndex(({ id }) => id === motion), degrees, false)
    if (value !== degrees) throw Error(`${motion} stopped at ${value}: ${JSON.stringify(stop)}`)
  }
}

/** Sets a measurement of the open body by its name. Throws when it stops before it is there. */
export function measureTo(editor, id, value) {
  const { stop } = editor.reshape(editor.bodies[editor.body()].controls.findIndex(control => control.id === id), value, false)
  if (stop !== 'free') throw Error(`${id} did not reach ${value}: ${JSON.stringify(stop)}`)
}

/** The body of the cases, by its place in the list of the studio. */
export const BODY = 0

/** Where the joints of a file and every point of the skin and the hair are in the studio. */
export function shown(editor) {
  const frames = editor.frames()
  return {
    frames: Object.fromEntries(editor.bones.map(({ joint }, i) => [joint, frames[i]])),
    movable: new Set(editor.motions.map(({ joint }) => joint)),
    surface: Float32Array.of(...editor.surface(), ...(editor.hairPoints() ?? [])),
  }
}

/** A studio at the start of a case, and how it looked before it took the pose. */
export function ready({ extended, shape = {}, start, look }) {
  const { editor } = openStudio([BODY])
  if (extended) editor.chooseRanges(true)
  for (const [id, value] of Object.entries(shape)) measureTo(editor, id, value)
  const resting = shown(editor)
  pose(editor, start)
  if (look) editor.lookAt(look(editor))
  return { editor, resting }
}

/** Takes the pose of a character and keeps it. `match` can say which of its joints is which. */
export function takeIn(title, editor, glb, match = () => {}) {
  const file = editor.poseFile(glb)
  match(file)
  // A file that comes back from the other program can hold our clip beside its own.
  const moment = { clip: Math.max(0, editor.seePose(file).clips.findIndex(({ name }) => name === CLIP)), seconds: 0, fingers: true }
  const { off, problem } = editor.seePose(file, moment)
  const { stop } = editor.openPose(file, moment)
  const kept = editor.keepCharacter(file, glb, 'Character', moment)
  editor.closePoseFile(file)
  report(!problem && stop === 'free' && kept, `${title}: its pose is taken: ${stop}, ${off.length} joints up to ${Math.max(0, ...off.map(({ degrees }) => degrees)).toFixed(2)}° off`)
}
