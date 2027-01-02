// Reads an exchange arm with Khronos' validator and three.js and compares it with the positions worked out by hand.
import { readFileSync } from 'node:fs'
import { Vector3 } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import validator from 'gltf-validator'

const LARGEST_ERROR_METRES = 0.000001
const SAME_PLACE_METRES = 0.00001
/** The clip that holds the pose of the studio. */
export const CLIP = 'LimbPose'
export const expected = JSON.parse(readFileSync('fixtures/arm-landmarks.json', 'utf8'))

export function report(right, text) {
  if (!right) process.exitCode = 1
  console.log(`${right ? 'ok   ' : 'WRONG'} ${text}`)
}

/** Reports that a list of wrong things is empty, or names them. */
export function none(title, wrong) {
  report(wrong.length === 0, `${title}: ${wrong.length}${wrong.length ? ` (${wrong.join(', ')})` : ''}`)
}

/** The names that come more than once. */
export const repeated = names => names.filter((name, i) => name !== undefined && names.indexOf(name) !== i)

/** Compares every named place with the record and reports the largest error. */
export function compare(title, places, record, pose) {
  const errors = Object.entries(record).map(([name, place]) =>
    places[name] ? places[name].distanceTo(new Vector3(...place[pose])) : Infinity)
  const largest = Math.max(...errors)
  report(errors.length > 0 && largest <= LARGEST_ERROR_METRES,
    `${title}: ${errors.length} places, largest error ${(largest * 1000).toFixed(6)} mm`)
}

export async function read(file) {
  const bytes = readFileSync(file)
  const { issues } = await validator.validateBytes(new Uint8Array(bytes))
  report(issues.numErrors + issues.numWarnings === 0,
    `${file}: ${bytes.length} bytes, ${issues.numErrors} errors, ${issues.numWarnings} warnings, ${issues.numInfos} notes`)
  for (const { code, message, pointer } of issues.messages) console.log(`      ${code} ${pointer}: ${message}`)
  const { scene, animations } = await new GLTFLoader().parseAsync(new Uint8Array(bytes).buffer, '')
  scene.updateMatrixWorld(true)
  return { scene, animations, mesh: scene.getObjectByProperty('isMesh', true) }
}

const placeOf = (mesh, vertex) => mesh.localToWorld(mesh.getVertexPosition(vertex, new Vector3()))

/** Where the marked vertices are now, by the vertex numbers stored in the file. */
export const marked = mesh =>
  Object.fromEntries(mesh.userData.landmarks.map(({ name, vertex }) => [name, placeOf(mesh, vertex)]))

/** The same for a file whose vertices may be reordered: each mark is the vertex that rests in its place. */
export function markedByPlace(mesh) {
  const rest = mesh.geometry.attributes.position
  const numbers = Array.from({ length: rest.count }, (_, i) => i)
  return Object.fromEntries(Object.entries(expected.landmarks).flatMap(([name, place]) => {
    const want = new Vector3(...place.rest)
    const vertex = numbers.find(i => new Vector3().fromBufferAttribute(rest, i).distanceTo(want) <= SAME_PLACE_METRES)
    return vertex === undefined ? [] : [[name, placeOf(mesh, vertex)]]
  }))
}

export const jointsOf = scene => Object.fromEntries(Object.keys(expected.joints).map(name =>
  [name, scene.getObjectByName(name)?.getWorldPosition(new Vector3())]))
