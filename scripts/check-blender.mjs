// I02 to I04, I08 and I09: takes the studio's body through Blender three times for every case of docs/verification.md, and
// measures it at each stage. `node scripts/check-blender.mjs [case]`; the files stay in build/blender/.
import { report } from './lib/arm-reader.mjs'
import { compare, DEGREES, mm, runCases, SKIN_METRES, throughBlender } from './lib/blender.mjs'
import { cases } from './lib/cycles.mjs'
import { apart } from './lib/nearest.mjs'
import { BODY, pose, ready, shown, surfaceFile } from './lib/studio.mjs'
import { compareWeights } from './lib/weights-apart.mjs'

const OUT = 'build/blender'
const FIRST_MOMENT = { clip: null, seconds: 0, fingers: true }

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
  const { editor, resting } = studio
  let sent = editor.glb(true)
  for (const [i, { movements, turns }] of one.cycles.entries()) {
    const title = `${one.name} ${i + 1}`
    const found = throughBlender(`${OUT}/${title.toLowerCase().replaceAll(' ', '-')}`, sent.file, turns)
    compare(`${title}, at rest in Blender ${found.version}`, found.rest, resting)
    compareWeights(`${title}, back from Blender`, sent.file, found.glb)
    compare(`${title}, opened there`, found.opened, shown(editor))
    pose(wanted.editor, movements)
    const goal = shown(wanted.editor)
    const turned = Object.keys(turns)
    compare(`${title}, turned, saved and opened again`, found.reopened, goal, turned)
    const folds = ['reopened', 'key off'].map(stage => mm(apart(found[stage].points, goal.surface)))
    console.log(`      the whole skin there: up to ${folds[0]} off, and ${folds[1]} with the shape key off`)
    takeBack(title, editor, found.glb, turned)
    const own = wanted.editor.values().angles
    const most = Math.max(...editor.values().angles.map((angle, k) => Math.abs(angle - own[k])))
    const skin = apart(shown(editor).surface, goal.surface)
    sent = editor.glb(true)
    report(most <= DEGREES && skin <= SKIN_METRES && sent.verdict === 'clear', `${title}: every movement within ${most.toFixed(4)}°, skin ${mm(skin)}, its next file is ${sent.verdict}`)
  }
}

await runCases(cases, OUT, run)
