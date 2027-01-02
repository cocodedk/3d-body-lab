// The bones of the source as we use them: which are packed, in our axes and metres, and with fewer triangles.
import { Vector3 } from 'three'
import { MeshoptSimplifier } from 'three/examples/jsm/libs/meshopt_simplifier.module.js'
import { readMesh } from './mesh-reader.mjs'

export const SOURCE = 'build/bones-source'
export const MESHES = `${SOURCE}/unpacked/isa_BP3D_4.0_obj_99`

const METRES_PER_MILLIMETRE = 0.001
const CORNERS = 3
/** A surface may move this far at most. Halved this often, the search is closer than any bone is exact. */
const MOST_MOVED_METRES = 0.01
const HALVINGS = 20

/** From the axes of the source, X left, Y back and Z up, to ours, with the plane that halves its body at zero. */
const toOurs = ([x, y, z], middle) => new Vector3(x - middle, z, -y).multiplyScalar(METRES_PER_MILLIMETRE)

/** Where the landmarks of the mapping are in our axes. */
export const landmarksOf = ({ landmarks, middle_x }) =>
  Object.fromEntries(Object.entries(landmarks).map(([name, { at }]) => [name, toOurs(at, middle_x)]))

/** The bones to pack. `from` is the mesh of each: its own, or the left one that is mirrored for it. */
export const usedBones = ({ bones }) => bones.filter(({ same_as }) => !same_as).map(bone => ({ ...bone, from: bone.mirror_of ?? bone.file }))

/** A mesh of the source, with one point for each place: the source repeats some along its edges. */
export function readBone(text, middle) {
  const { points, groups } = readMesh(text)
  const numbers = new Map()
  const numberOf = points.map(point => {
    const key = `${point}`
    if (!numbers.has(key)) numbers.set(key, numbers.size)
    return numbers.get(key)
  })
  return {
    points: [...numbers.keys()].map(key => toOurs(key.split(',').map(Number), middle)),
    triangles: Object.values(groups).flat().map(corners => corners.map(corner => numberOf[corner])),
  }
}

/** The mesh with as few triangles as it can have, but no fewer than `count`, while its surface moves about `metres` at most. */
function simpler({ points, triangles }, metres, { count = 0, flags = [] } = {}) {
  const places = new Float32Array(points.flatMap(point => point.toArray()))
  const [corners] = MeshoptSimplifier.simplify(new Uint32Array(triangles.flat()), places, CORNERS, count * CORNERS, metres, ['ErrorAbsolute', ...flags])
  const kept = [...new Set(corners)].toSorted((a, b) => a - b)
  const numberOf = new Map(kept.map((point, i) => [point, i]))
  return {
    points: kept.map(point => points[point]),
    triangles: Array.from({ length: corners.length / CORNERS }, (_, i) => [...corners.subarray(i * CORNERS, (i + 1) * CORNERS)].map(point => numberOf.get(point))),
  }
}

/** All meshes, each with about so many triangles of its own, as even in size as they can be: what has to bend needs them also where it is flat. */
export async function evenly(meshes, countOf) {
  await MeshoptSimplifier.ready
  return new Map([...meshes].map(([file, mesh]) => [file, simpler(mesh, Infinity, { count: countOf(mesh), flags: ['Regularize'] })]))
}

export const trianglesIn = (used, meshes) => used.reduce((sum, { from }) => sum + meshes.get(from).triangles.length, 0)

/**
 * All meshes with so few triangles that the used bones have `most` together. Every surface may move equally far, the least that is
 * enough: a flat or finely cut bone then loses more triangles than a small or round one. No bone may be lost on the way.
 */
export async function reduced(used, meshes, most) {
  if (trianglesIn(used, meshes) <= most) return { meshes, moved: 0 }
  await MeshoptSimplifier.ready
  const at = metres => new Map([...meshes].map(([file, mesh]) => [file, simpler(mesh, metres)]))
  let [low, high] = [0, MOST_MOVED_METRES]
  for (let i = 0; i < HALVINGS; i++) {
    const middle = (low + high) / 2
    if (trianglesIn(used, at(middle)) > most) low = middle
    else high = middle
  }
  const fewer = at(high)
  const lost = [...fewer].filter(([, { triangles }]) => !triangles.length).map(([file]) => file)
  if (lost.length || trianglesIn(used, fewer) > most) throw Error(`${most} triangles are too few for these bones: ${lost}`)
  return { meshes: fewer, moved: high }
}
