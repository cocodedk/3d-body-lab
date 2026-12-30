// K03: hands damaged files of every kind to the core of the studio, `node scripts/check-broken.mjs ['kind, part']`.
//
// The core has to answer each time. What it refuses leaves the project as it was, and no body that passes through itself is ever
// opened. A file is damaged by lot from a number, which is printed when something is wrong.
import { isDeepStrictEqual } from 'node:util'
import { report } from './lib/arm-reader.mjs'
import { runCases } from './lib/blender.mjs'
import { damageBytes, damageGlb, damageText, drawn, pick } from './lib/damage.mjs'
import { BODY, openStudio, pose, surfaceFile } from './lib/studio.mjs'

/** Every kind gets this many files, in parts that run side by side. */
const EACH = 1000
const PARTS = 4
const OUT = 'build/broken'
const LONGEST_MS = 5000
/** How many movements of a project get another angle. */
const TURNED = 2
const MOMENT = { clip: null, seconds: 0, fingers: true }
const [OPENED, TOUCHING] = ['opened', 'touching']

const { editor } = openStudio([BODY])
/** A studio whose surface is a damaged one. */
const { editor: other } = openStudio([])
pose(editor, { 'elbow-bend.L': 73, 'knee-bend.R': -40 })
const surface = surfaceFile(editor.bodies[BODY].id)
const good = editor.save()
const [still, rigged] = [false, true].map(skeleton => editor.glb(skeleton).file)
const project = editor.pack(surface, new Uint8Array())
const bundle = editor.bundle(project, rigged)
const inside = editor.unpack(project)

/** The project with other angles, each within the range of its movement. Together they can be impossible. */
function otherPose(draw) {
  const whole = JSON.parse(good)
  for (let n = 0; n < TURNED; n++) {
    const { id, low, high } = pick(draw, editor.motions)
    whole.angles.find(angle => angle.id === id).value = low.degrees + draw() * (high.degrees - low.degrees)
  }
  return JSON.stringify(whole)
}

function takePose(glb) {
  const file = editor.poseFile(glb)
  try {
    const { problem } = editor.seePose(file, MOMENT)
    if (problem) return problem
    const { stop } = editor.openPose(file, MOMENT)
    if (editor.keepCharacter(file, glb, 'x', MOMENT)) editor.characterGlb(glb)
    return `taken, ${stop}`
  } finally {
    editor.closePoseFile(file)
  }
}

/** Gives a studio the surface and opens a good project on it. */
function wear(file) {
  try {
    other.wear(BODY, file)
  } catch (error) {
    if (error instanceof WebAssembly.RuntimeError) throw error
    return 'refused'
  }
  const answer = other.load(good)
  if (answer === OPENED && other.glb(false).verdict !== 'clear') throw Error('a body that passes through itself was opened')
  return answer
}

/** A file can still be read when only its dates or other marks that mean nothing here were changed. */
function same(found, whole) {
  if (!isDeepStrictEqual(found, whole)) throw Error('read with another content')
  return 'read'
}

/** What is damaged, how the core takes it, and an answer that has to be among those given. */
const kinds = [
  { name: 'project text', damage: draw => damageText(draw, good), take: text => editor.load(text), needs: 'unreadable' },
  { name: 'project with another pose', damage: otherPose, take: text => editor.load(text), needs: TOUCHING },
  { name: 'project file', damage: draw => damageBytes(draw, project), take: file => editor.unpack(file).problem ?? same(editor.unpack(file), inside), needs: 'damaged' },
  { name: 'project and GLB file', damage: draw => damageBytes(draw, bundle), take: file => (editor.unbundle(file) ? same(editor.unbundle(file), { project, glb: rigged }) : 'refused'), needs: 'refused' },
  { name: 'surface of a body', damage: draw => damageBytes(draw, surface), take: wear, needs: TOUCHING },
  { name: 'file with a skeleton', damage: draw => damageGlb(draw, rigged), take: takePose, needs: 'Damaged' },
  { name: 'file compared with its project', damage: draw => damageGlb(draw, rigged), take: glb => editor.changes({ text: good, surface }, glb).problem ?? 'compared', needs: 'Damaged' },
  { name: 'still shape', damage: draw => damageGlb(draw, still), take: glb => editor.still(glb).problem ?? 'shown', needs: 'Damaged' },
]

function run({ name, part, damage, take, needs }) {
  const [answers, wrong] = [{}, []]
  let slowest = 0
  for (let seed = part; seed < EACH; seed += PARTS) {
    const file = damage(drawn(seed))
    const began = performance.now()
    try {
      const answer = take(file)
      slowest = Math.max(slowest, performance.now() - began)
      answers[answer] = (answers[answer] ?? 0) + 1
      if (editor.save() === good) continue
      if (answer !== OPENED && !answer.startsWith('taken')) wrong.push(`${seed}: ${answer}, but the project changed`)
      if (editor.glb(false).verdict !== 'clear') wrong.push(`${seed}: ${answer}, but the body passes through itself`)
      if (editor.load(good) !== OPENED) wrong.push(`${seed}: the good project does not open any more`)
    } catch (error) {
      wrong.push(`${seed}: ${error.message}`)
      if (error instanceof WebAssembly.RuntimeError) break
    }
  }
  report(!wrong.length && answers[needs] && slowest < LONGEST_MS, `${name}: ${JSON.stringify(answers)}, slowest ${slowest.toFixed(0)} ms`)
  for (const text of wrong.slice(0, PARTS)) console.log(`      ${text}`)
}

await runCases(kinds.flatMap(kind => Array.from({ length: PARTS }, (_, part) => ({ ...kind, part, name: `${kind.name}, ${part + 1}` }))), OUT, run)
