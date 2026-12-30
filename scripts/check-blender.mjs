// I02 to I04, I08 and I09: takes the studio's body through Blender three times for every case of docs/verification.md, and
// measures it at each stage. `node scripts/check-blender.mjs [case]`; the files stay in build/blender/.
import { report } from './lib/arm-reader.mjs'
import { compare, DEGREES, mm, runCases, SKIN_METRES, throughBlender } from './lib/blender.mjs'
import { cases } from './lib/cycles.mjs'
import { apart } from './lib/nearest.mjs'
import { openStudio, pose, surfaceFile } from './lib/studio.mjs'

const OUT = 'build/blender'
/** The body of the cases, by its place in the list of the studio. */
const BODY = 0
const FIRST_MOMENT = { clip: null, seconds: 0, fingers: true }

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
    const found = throughBlender(`${OUT}/${title.toLowerCase().replaceAll(' ', '-')}`, sent.file, turns)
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

await runCases(cases, OUT, run)
