// I02 to I04, I08 and I09: takes the studio's body through Blender three times for every case of docs/verification.md, and
// measures it at each stage. `node scripts/check-blender.mjs [case]`; the files stay in build/blender/.
import { execFile, execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { Quaternion, Vector3 } from 'three'
import { report } from './lib/arm-reader.mjs'
import { cases } from './lib/cycles.mjs'
import { apart } from './lib/nearest.mjs'
import { openStudio, pose, surfaceFile } from './lib/studio.mjs'

const OUT = 'build/blender'
const JOINT_METRES = 0.002
const EYE_METRES = 0.00001
const SKIN_METRES = 0.003
const DEGREES = 0.5
/** The correction of a fold reaches less far than this from its joint. */
const FOLD_METRES = 0.35
const PLACE = 3
/** The body of the cases, by its place in the list of the studio. */
const BODY = 0
const FIRST_MOMENT = { clip: null, seconds: 0, fingers: true }

const mm = metres => `${(metres * 1000).toFixed(4)} mm`

/** Compares what Blender shows with the studio's own body. The folds of a joint that was turned there cannot be corrected for the
 * new pose, so near those the skin is measured and not judged. */
function compare(title, { joints, points }, { frames, movable, surface }, turned = []) {
  let [place, eyes, degrees] = [0, 0, 0]
  for (const [joint, [x, y, z, ...turn]] of Object.entries(frames)) {
    const found = joints[joint]
    if (!found) return report(false, `${title}: ${joint} is missing`)
    const away = new Vector3(x, y, z).distanceTo(new Vector3(...found))
    if (joint.startsWith('Eye')) eyes = Math.max(eyes, away)
    else place = Math.max(place, away)
    // A helper bone, such as the one that turns half as far as the shoulder, is not turned along in the other program.
    if (movable.has(joint)) degrees = Math.max(degrees, new Quaternion(...found.slice(PLACE)).angleTo(new Quaternion(...turn)) * 180 / Math.PI)
  }
  const skin = apart(points, surface, (...at) => turned.every(joint => new Vector3(...frames[joint]).distanceTo(new Vector3(...at)) > FOLD_METRES))
  report(place <= JOINT_METRES && eyes <= EYE_METRES && degrees <= DEGREES && skin <= SKIN_METRES,
    `${title}: joints within ${mm(place)}, eyes ${mm(eyes)}, ${degrees.toFixed(4)}°, skin ${mm(skin)}`)
}

/** Where the joints of a file and every point of the skin are in the studio. */
function shown({ editor, points }) {
  const frames = editor.frames()
  return {
    frames: Object.fromEntries(editor.bones.map(({ joint }, i) => [joint, frames[i]])),
    movable: new Set(editor.motions.map(({ joint }) => joint)),
    surface: editor.surface(points),
  }
}

/** A studio at the start of a case, and how it looked before it took the pose. */
function ready({ extended, shape = {}, start, look }) {
  const { editor, bodies } = openStudio([BODY])
  const studio = { editor, points: bodies[BODY].points }
  if (extended) editor.chooseRanges(true)
  for (const [id, value] of Object.entries(shape)) editor.reshape(editor.bodies[BODY].controls.findIndex(control => control.id === id), value, false)
  const resting = shown(studio)
  pose(editor, start)
  if (look) editor.lookAt(look(editor))
  return { ...studio, resting }
}

/** Sends one file through Blender, where some joints are turned. */
function throughBlender(name, glb, turns) {
  const [source, edits, out] = ['in.glb', 'edits.json', 'glb'].map(ending => `${OUT}/${name}.${ending}`)
  writeFileSync(source, glb)
  writeFileSync(edits, JSON.stringify(turns))
  execFileSync('blender', ['--background', '--factory-startup', '--python-exit-code', '1', '--python', 'probes/blender_body.py', '--', source, edits, out], { stdio: ['ignore', 'ignore', 'inherit'] })
  return { ...JSON.parse(readFileSync(`${OUT}/${name}.json`, 'utf8')), glb: new Uint8Array(readFileSync(out)) }
}

/** Opens the returned file in the studio; only the joints that were turned may be different. */
function takeBack(title, editor, glb, joints) {
  const { missing, added, moved, painted, keys, shape, turned } = editor.changes({ text: editor.save(), surface: surfaceFile(editor.bodies[BODY].id) }, glb).changes
  report(![missing, added, moved, keys].some(list => list.length) && !painted && shape === 'Same' && turned.every(({ joint }) => joints.includes(joint)),
    `${title}: back in the studio only ${turned.map(({ joint, degrees }) => `${joint} by ${degrees.toFixed(2)}°`).join(' and ')} is different`)
  const file = editor.poseFile(glb)
  const { off } = editor.seePose(file)
  const { stop } = editor.openPose(file, FIRST_MOMENT)
  editor.closePoseFile(file)
  report(!off.length && stop === 'free', `${title}: the pose is taken: ${stop}, ${off.length} joints off`)
}

function run(one) {
  // The second studio never opens a file: it says what each stage should look like.
  const [studio, wanted] = [ready(one), ready(one)]
  const { editor, points, resting } = studio
  let sent = editor.glb(true)
  for (const [i, { movements, turns }] of one.cycles.entries()) {
    const title = `${one.name} ${i + 1}`
    const found = throughBlender(title.toLowerCase().replaceAll(' ', '-'), sent.file, turns)
    compare(`${title}, at rest in Blender ${found.version}`, found.rest, resting)
    compare(`${title}, opened there`, found.opened, shown(studio))
    if (one.look) wanted.editor.joinEyes(false, 0)
    pose(wanted.editor, movements)
    const goal = shown(wanted)
    const turned = Object.keys(turns)
    compare(`${title}, turned, saved and opened again`, found.reopened, goal, turned)
    const folds = ['reopened', 'key off'].map(stage => mm(apart(found[stage].points, goal.surface)))
    console.log(`      the whole skin there: up to ${folds[0]} off, and ${folds[1]} with the shape key off`)
    takeBack(title, editor, found.glb, turned)
    const own = wanted.editor.values().angles
    const most = Math.max(...editor.values().angles.map((angle, k) => Math.abs(angle - own[k])))
    const skin = apart(editor.surface(points), goal.surface)
    sent = editor.glb(true)
    report(most <= DEGREES && skin <= SKIN_METRES && sent.verdict === 'clear', `${title}: every movement within ${most.toFixed(4)}°, skin ${mm(skin)}, its next file is ${sent.verdict}`)
  }
}

/** One case in a process of its own, so that all can run at the same time. */
const byItself = name => new Promise(done => execFile(process.execPath, [fileURLToPath(import.meta.url), name], (error, out, problems) => {
  console.log(out + problems)
  if (error) process.exitCode = 1
  done()
}))

mkdirSync(OUT, { recursive: true })
const [, , chosen] = process.argv
if (chosen) run(cases.find(({ name }) => name === chosen))
else await Promise.all(cases.map(({ name }) => byItself(name)))
