// J07: takes a character made in Bloodshot through the studio and back three times for every case of
// docs/verification.md. `node scripts/check-kite.mjs <Bloodshot checkout>`; the files stay in build/kite/.
//
// What Bloodshot should show comes from Bloodshot: the same character, posed there by hand, that never saw the studio.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { AnimationMixer, Quaternion, Vector3 } from 'three'
import { CLIP, read, report } from './lib/arm-reader.mjs'
import { between, compare, compareTip, mm } from './lib/blender.mjs'
import { checkoutOf, install, runProbe } from './lib/bloodshot.mjs'
import { kites, turnsOf } from './lib/kites.mjs'
import { apart } from './lib/nearest.mjs'
import { openStudio, pose, takeIn } from './lib/studio.mjs'

const OUT = resolve('build/kite')
const PLACE = 3
/** The name that Bloodshot gives its clip. */
const WRITTEN = 'Capture'
const isFinger = joint => /Hand./.test(joint)
const TIP = ['LeftHandIndex2', 'LeftHandIndex3']

const checkout = checkoutOf(process.argv[2])

/** Writes characters with Bloodshot. */
function make(jobs) {
  writeFileSync(`${OUT}/job.json`, JSON.stringify(jobs))
  runProbe(checkout, 'limb kite', readFileSync('probes/bloodshot_kite_tests.blood', 'utf8').replace('{{job}}', `${OUT}/job.json`))
}

/** Every joint and every point of the skin, at rest and in the clip, and what must stay as it was. */
async function shapeOf(path, clip) {
  const { scene, animations, mesh } = await read(path)
  const at = () => {
    scene.updateMatrixWorld(true)
    const points = Array.from({ length: mesh.geometry.attributes.position.count }, (_, i) => mesh.localToWorld(mesh.getVertexPosition(i, new Vector3())).toArray()).flat()
    const joints = Object.fromEntries(mesh.skeleton.bones.map(bone => [bone.name, [...bone.getWorldPosition(new Vector3()), ...bone.getWorldQuaternion(new Quaternion())]]))
    return { joints, points }
  }
  const rest = at()
  const mixer = new AnimationMixer(scene)
  mixer.clipAction(animations.find(({ name }) => name === clip)).play()
  mixer.setTime(0)
  const { attributes: { skinIndex, skinWeight, color } } = mesh.geometry
  const onFinger = Array.from({ length: skinIndex.count }, (_, i) => isFinger(mesh.skeleton.bones[skinIndex.getX(i)].name))
  const posed = at()
  // The studio cannot hold every finger exactly as it comes, and names those beforehand. They are measured on their own.
  const judged = { joints: Object.fromEntries(Object.entries(posed.joints).filter(([joint]) => !isFinger(joint))), points: posed.points.filter((_, i) => !onFinger[Math.floor(i / PLACE)]) }
  return { rest, posed, judged, kept: JSON.stringify([...[skinIndex, skinWeight, color].map(({ array }) => [...array]), mesh.material.name, mesh.material.color, mesh.material.roughness, mesh.material.metalness]) }
}

const goalOf = ({ joints, points }) => ({ frames: joints, movable: new Set(Object.keys(joints)), surface: points })

/** Fingers are measured, and only the bend that was asked for is judged. */
function compareFingers(title, found, wanted) {
  compareTip(title, found.joints, wanted.joints, TIP)
  for (const finger of ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky']) {
    const pairs = Object.keys(wanted.joints).filter(joint => joint.includes(finger)).map(joint => [found.joints[joint], wanted.joints[joint]])
    const far = pairs.map(pair => new Vector3(...pair[0]).distanceTo(new Vector3(...pair[1])))
    console.log(`      ${finger}: joints up to ${mm(Math.max(...far))} and ${Math.max(...pairs.map(pair => between(...pair))).toFixed(2)}° off`)
  }
  console.log(`      the whole skin up to ${mm(apart(found.points, wanted.points))} off`)
}

/** Takes the pose of the character in a new studio, turns a joint there and writes the character again. */
function throughStudio(title, glb, movements) {
  const { editor } = openStudio([0])
  editor.chooseRanges(true)
  takeIn(title, editor, glb)
  pose(editor, movements)
  const { file, verdict } = editor.characterGlb(glb)
  console.log(`      whether its parts pass through each other: ${verdict}`)
  return file
}

install(checkout)
mkdirSync(OUT, { recursive: true })
const all = kites.map(one => ({ ...one, path: `${OUT}/${one.name.toLowerCase()}` }))
make(all.flatMap(({ path, shape, stands, cycles }) => [
  { ...shape, out: `${path}-0.glb`, turns: turnsOf(stands) },
  ...cycles.map(({ native }, i) => ({ ...shape, out: `${path}-${i + 1}-wanted.glb`, turns: turnsOf({ ...stands, ...native }) })),
]))

for (const trip of [1, 2, 3]) {
  for (const { name, path, cycles } of all) {
    writeFileSync(`${path}-${trip}.studio.glb`, throughStudio(`${name} ${trip}`, new Uint8Array(readFileSync(`${path}-${trip - 1}.glb`)), cycles[trip - 1].movements))
  }
  make(all.map(({ path, shape }) => ({ ...shape, out: `${path}-${trip}.glb`, from: `${path}-${trip}.studio.glb`, turns: [] })))
  for (const { name, path, shape } of all) {
    const title = `${name} ${trip}`
    const wanted = await shapeOf(`${path}-${trip}-wanted.glb`, WRITTEN)
    const [returned, back] = [await shapeOf(`${path}-${trip}.studio.glb`, CLIP), await shapeOf(`${path}-${trip}.glb`, WRITTEN)]
    // Back in Bloodshot the shape is its own again, so only what the studio wrote can show a loss there.
    compare(`${title}, from the studio, at rest`, returned.rest, goalOf(wanted.rest))
    report(returned.kept === wanted.kept, `${title}, from the studio: weights, colours and material are as they were`)
    for (const [where, found] of [['from the studio', returned], ['back in Bloodshot', back]]) {
      compare(`${title}, ${where}`, found.judged, goalOf(wanted.judged))
      if (shape.fingers) compareFingers(`${title}, ${where}`, found.posed, wanted.posed)
    }
  }
}
