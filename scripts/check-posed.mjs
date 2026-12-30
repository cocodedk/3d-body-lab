// H02 to H04 and H11: both exports of every body in a pose, read with Khronos' validator and three.js, against the surface
// the page draws.
import { readFileSync, writeFileSync } from 'node:fs'
import { AnimationMixer, Color, SRGBColorSpace, Vector3 } from 'three'
import { openEditor } from '../web/src/editor.ts'
import { loadWasm } from '../web/src/wasm.ts'
import { read, report } from './lib/arm-reader.mjs'

const FILE = 'build/posed.glb'
const COLOUR_ERROR = 0.5 / 255
const LARGEST_ERROR_METRES = 0.000005
const CLIP = 'LimbPose'
const CLIP_SECONDS = 1 / 30
const PLACE = 3
// The raised arm and the hips are where the studio corrects folds. The eyes look different ways under a turned head.
const POSE = { 'neck-turn': 15, 'eye-side.L': 12, 'eye-side.R': 8, 'eye-lift.R': 4, 'elbow-bend.L': 80, 'shoulder-lift.R': 145, 'shoulder-side.L': -120, 'hip-lift.L': 70, 'knee-bend.R': -60 }

globalThis.fetch = async () => new Response(readFileSync('web/public/core.wasm'), { headers: { 'content-type': 'application/wasm' } })
const editor = openEditor(await loadWasm())
const bodies = editor.bodies.map(({ id }, kind) => editor.wear(kind, readFileSync(`web/public/bodies/${id}.bin`)))

editor.chooseRanges(true)

function pose() {
  editor.joinEyes(false, 0)
  for (const [motion, degrees] of Object.entries(POSE)) {
    const at = editor.motions.findIndex(({ id }) => id === motion)
    const { value, stop } = editor.bend(at, degrees, false)
    if (value !== degrees) return `${motion} stopped at ${value}: ${stop}`
  }
  return ''
}

async function exported(skeleton) {
  writeFileSync(FILE, editor.glb(skeleton).file)
  const file = await read(FILE)
  const meshes = []
  file.scene.traverse(object => object.isMesh && meshes.push(object))
  return { ...file, meshes }
}

/** The largest distance between a point of the file, as three.js moves it, and the same point in `surface`. */
function farthest({ scene, meshes }, surface) {
  scene.updateMatrixWorld(true)
  let most = 0
  for (const mesh of meshes) {
    mesh.skeleton?.update()
    for (let i = 0; i < surface.length / PLACE; i++) {
      const at = mesh.localToWorld(mesh.getVertexPosition(i, new Vector3()))
      most = Math.max(most, at.distanceTo(new Vector3().fromArray(surface, i * PLACE)))
    }
  }
  return most
}
const near = (title, distance) => report(distance <= LARGEST_ERROR_METRES, `${title}: largest error ${(distance * 1000).toFixed(6)} mm`)

function compareLooks(id, meshes, { corners, parts }) {
  const triangles = meshes.flatMap(({ geometry }) => [...geometry.index.array])
  report(triangles.length === corners.length && triangles.every((corner, i) => corner === corners[i]), `${id}: the same ${corners.length / 3} triangles`)
  const looks = editor.looks.filter((_, i) => parts[i] > 0)
  const alike = meshes.length === looks.length && meshes.every(({ material }, i) => {
    const [found, want] = [material.color.getRGB({}, SRGBColorSpace), new Color(looks[i].colour).getRGB({}, SRGBColorSpace)]
    return material.name === looks[i].name && Math.abs(material.roughness - looks[i].roughness) < 1e-6
      && ['r', 'g', 'b'].every(k => Math.abs(found[k] - want[k]) < COLOUR_ERROR)
  })
  report(alike, `${id}: ${looks.map(({ name }) => name).join(', ')} look the same`)
}

for (const [kind, { id }] of editor.bodies.entries()) {
  editor.resetPose()
  editor.chooseBody(kind)
  const { points } = bodies[kind]
  const resting = editor.surface(points)
  const problem = pose()
  report(!problem, `${id}: posed ${problem}`)
  const shown = editor.surface(points)
  for (const skeleton of [false, true]) {
    const file = await exported(skeleton)
    compareLooks(id, file.meshes, bodies[kind])
    if (!skeleton) {
      near(`${id}, still`, farthest(file, shown))
      continue
    }
    near(`${id}, at rest`, farthest(file, resting))
    const [clip, ...others] = file.animations
    report(clip.name === CLIP && others.length === 0 && Math.abs(clip.duration - CLIP_SECONDS) < 1e-6, `${id}: one clip, ${CLIP}`)
    const mixer = new AnimationMixer(file.scene)
    mixer.clipAction(clip).play()
    for (const seconds of [0, CLIP_SECONDS * 0.999]) {
      mixer.setTime(seconds)
      near(`${id}, in the clip at ${seconds.toFixed(3)} s`, farthest(file, shown))
    }
    for (const mesh of file.meshes) mesh.morphTargetInfluences?.fill(0)
    console.log(`      without the shape key: ${(farthest(file, shown) * 1000).toFixed(1)} mm`)
  }
}
