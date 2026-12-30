// The studio's core as the page has it, for a check that runs without a browser.
import { readFileSync } from 'node:fs'
import { CLIP, report } from './arm-reader.mjs'
import { openEditor } from '../../web/src/editor.ts'
import { loadWasm } from '../../web/src/wasm.ts'

const wasm = await loadWasm(new Response(readFileSync('web/public/core.wasm'), { headers: { 'content-type': 'application/wasm' } }))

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

/** The body of the cases, by its place in the list of the studio. */
export const BODY = 0

/** Where the joints of a file and every point of the skin are in the studio. */
export function shown({ editor, points }) {
  const frames = editor.frames()
  return {
    frames: Object.fromEntries(editor.bones.map(({ joint }, i) => [joint, frames[i]])),
    movable: new Set(editor.motions.map(({ joint }) => joint)),
    surface: editor.surface(points),
  }
}

/** A studio at the start of a case, and how it looked before it took the pose. */
export function ready({ extended, shape = {}, start, look }) {
  const { editor, bodies } = openStudio([BODY])
  const studio = { editor, points: bodies[BODY].points }
  if (extended) editor.chooseRanges(true)
  for (const [id, value] of Object.entries(shape)) editor.reshape(editor.bodies[BODY].controls.findIndex(control => control.id === id), value, false)
  const resting = shown(studio)
  pose(editor, start)
  if (look) editor.lookAt(look(editor))
  return { ...studio, resting }
}

/** Takes the pose of a character and keeps it. `match` can say which of its joints is which. Says how far off each joint will
 * be, as the artist is told. */
export function takeIn(title, editor, glb, match = () => {}) {
  const file = editor.poseFile(glb)
  match(file)
  // A file that comes back from the other program can hold our clip beside its own.
  const moment = { clip: Math.max(0, editor.seePose(file).clips.findIndex(({ name }) => name === CLIP)), seconds: 0, fingers: true }
  const { off, problem } = editor.seePose(file, moment)
  const { stop } = editor.openPose(file, moment)
  const kept = editor.keepCharacter(file, glb, 'Character')
  editor.closePoseFile(file)
  report(!problem && stop === 'free' && kept, `${title}: its pose is taken: ${stop}, ${off.length} joints up to ${Math.max(0, ...off.map(({ degrees }) => degrees)).toFixed(2)}° off`)
  return off
}
