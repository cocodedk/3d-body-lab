// Checks an arm that another program exported: at rest as stored, and at both samples of its pose clip.
// `node scripts/check-return.mjs <file> [still]`; a still arm has no skeleton and no clip.
import { AnimationMixer } from 'three'
import { compare, expected, jointsOf, markedByPlace, read, report } from './lib/arm-reader.mjs'

const CLIP = 'LimbPose'
const SAMPLES_SECONDS = [0, 1 / 30]

const [, , file, kind] = process.argv
const { scene, mesh, animations } = await read(file)
compare('skin at rest', markedByPlace(mesh), expected.landmarks, 'rest')
if (kind !== 'still') checkPose()

function checkPose() {
  report(mesh.isSkinnedMesh === true, 'it has a skeleton')
  compare('skeleton at rest', jointsOf(scene), expected.joints, 'rest')
  const clip = animations.find(({ name }) => name === CLIP)
  report(clip !== undefined, `it has the clip ${CLIP} (found: ${animations.map(({ name }) => name).join(', ') || 'none'})`)
  if (!clip) return
  const mixer = new AnimationMixer(scene)
  mixer.clipAction(clip).play()
  for (const time of SAMPLES_SECONDS) {
    mixer.setTime(time)
    scene.updateMatrixWorld(true)
    compare(`skeleton at ${time.toFixed(3)} s`, jointsOf(scene), expected.joints, 'bent')
    compare(`skin at ${time.toFixed(3)} s`, markedByPlace(mesh), expected.landmarks, 'bent')
  }
}
