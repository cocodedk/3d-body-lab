// J03 to J06, J10 and J11: takes the studio's body through a Bloodshot scene three times for every case of docs/verification.md.
// `node scripts/check-bloodshot.mjs <Bloodshot checkout>`; the files stay in build/bloodshot/.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { Vector3 } from 'three'
import { LOADED } from '../web/src/portable.ts'
import { read, report } from './lib/arm-reader.mjs'
import { DEGREES, mm, SKIN_METRES } from './lib/blender.mjs'
import { checkoutOf, install, runProbe } from './lib/bloodshot.mjs'
import { cases } from './lib/cycles.mjs'
import { apart } from './lib/nearest.mjs'
import { BODY, pose, ready, surfaceFile } from './lib/studio.mjs'

const OUT = 'build/bloodshot'
/** The core counts in the last digits a little differently as machine code than as WebAssembly. */
const ROUNDING = 1e-12
const NUMBER_BYTES = 4
/** From the GLB format: where the text starts and its length stands, the head of the numbers, and the mark of a fraction. */
const GLB_HEAD = 20
const LENGTH_AT = 12
const CHUNK_HEAD = 8
const FLOAT = 5126
/** The project keeps no character of another program. */
const NO_CHARACTER = new Uint8Array()

/** Every point of a still shape as Bloodshot wrote it, and how its parts look. */
async function shapeIn(path) {
  const { scene } = await read(path)
  const [points, looks, at] = [[], [], new Vector3()]
  scene.traverse(mesh => {
    if (!mesh.isMesh) return
    const { position } = mesh.geometry.attributes
    // Every part holds the points of the whole body, so only the ones it uses count.
    for (const i of new Set(mesh.geometry.index.array)) points.push(...at.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld))
    looks.push([...mesh.material.color.toArray(), mesh.material.roughness].map(n => n.toFixed(3)).join(' '))
  })
  return { points, looks: looks.toSorted().join(', ') }
}

const same = (one, other) => Buffer.compare(Buffer.from(one), Buffer.from(other)) === 0

function partsOf(glb) {
  const end = GLB_HEAD + glb.readUInt32LE(LENGTH_AT)
  return { text: glb.subarray(GLB_HEAD, end), numbers: glb.subarray(end + CHUNK_HEAD) }
}

/** Two GLB files of the studio with the same text, the same whole numbers, and the same other numbers but for rounding. */
function alike(one, other) {
  const [a, b] = [partsOf(one), partsOf(other)]
  if (!same(a.text, b.text)) return false
  const { accessors, bufferViews } = JSON.parse(a.text.toString())
  return accessors.every(({ bufferView, componentType }) => {
    const { byteOffset = 0, byteLength } = bufferViews[bufferView]
    const [x, y] = [a, b].map(({ numbers }) => numbers.subarray(byteOffset, byteOffset + byteLength))
    if (componentType !== FLOAT) return same(x, y)
    for (let at = 0; at < byteLength; at += NUMBER_BYTES) if (!(Math.abs(x.readFloatLE(at) - y.readFloatLE(at)) <= ROUNDING)) return false
    return true
  })
}

/** Compares a shape from Bloodshot with the still shape that the studio itself writes. */
async function compare(title, path, { editor }) {
  writeFileSync(`${path}.studio.glb`, editor.glb(false).file)
  const [found, own] = [await shapeIn(path), await shapeIn(`${path}.studio.glb`)]
  const skin = apart(found.points, own.points)
  report(skin <= SKIN_METRES && found.looks === own.looks, `${title}: the whole skin with its folds within ${mm(skin)}, ${found.looks === own.looks ? 'colours and roughness as they were' : `looks ${found.looks} instead of ${own.looks}`}`)
}

/** Opens the returned project in the studio, and compares it with the pose made there. */
function takeBack(title, { editor }, wanted, path) {
  const { text, surface: its } = editor.unpack(new Uint8Array(readFileSync(`${path}.limb`)))
  const answer = editor.load(text)
  report(answer === LOADED && same(its, surface), `${title}: the project opens in the studio: ${answer}, its surface and weights byte for byte`)
  const [now, goal] = [editor.values(), wanted.editor.values()]
  const most = Math.max(...now.angles.map((angle, k) => Math.abs(angle - goal.angles[k])))
  const sizes = Math.max(...now.shape.map((size, k) => Math.abs(size - goal.shape[k])))
  report(most <= DEGREES && sizes === 0, `${title}: every movement within ${most.toFixed(4)}°, measurements unchanged`)
  report(alike(readFileSync(`${path}.rigged.glb`), Buffer.from(wanted.editor.glb(true).file)), `${title}: the file with skeleton from Bloodshot is the one the studio writes`)
}

const checkout = checkoutOf(process.argv[2])
install(checkout)
mkdirSync(OUT, { recursive: true })
// The second studio never opens a file: it says what each stage should look like.
const all = cases.map(one => ({ one, path: `${OUT}/${one.name.toLowerCase().replaceAll(' ', '-')}`, studio: ready(one), wanted: ready(one) }))
const probe = readFileSync('probes/bloodshot_body_tests.blood', 'utf8').replace('{{paths}}', all.map(({ path }) => `"${resolve(path)}"`).join(', '))
const surface = surfaceFile(all[0].studio.editor.bodies[BODY].id)

for (let i = 0; i < cases[0].cycles.length; i++) {
  for (const { one, path, studio } of all) {
    writeFileSync(`${path}.in.limb`, studio.editor.pack(surface, NO_CHARACTER))
    writeFileSync(`${path}.edits.json`, JSON.stringify(Object.entries(one.cycles[i].movements).map(([id, degrees]) => ({ id, degrees }))))
  }
  runProbe(checkout, 'limb body', probe)
  for (const { one, path, studio, wanted } of all) {
    const title = `${one.name} ${i + 1}`
    await compare(`${title}, opened in Bloodshot`, `${path}.opened.glb`, studio)
    pose(wanted.editor, one.cycles[i].movements)
    await compare(`${title}, turned there`, `${path}.turned.glb`, wanted)
    takeBack(title, studio, wanted, path)
  }
}
