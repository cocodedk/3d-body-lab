// The build of a body: how thick its muscles are, and how they fit under its skin. Places are vectors in metres, at rest.
import { Vector3 } from 'three'
import { inBody } from './muscle-hang.mjs'
import { volumeOf } from './muscle-move.mjs'

const UPPER = ['shoulder and upper arm', 'forearm and hand', 'chest']
/** How much each muscle holds against those of the source, a strong man, once it has the size of the bones. It is made to look right, not measured. */
const BUILD = { neutral: { upper: 0.9, rest: 0.9 }, woman: { upper: 0.8, rest: 0.9 }, man: { upper: 1, rest: 1 }, girl: { upper: 0.75, rest: 0.75 }, boy: { upper: 0.75, rest: 0.75 } }
const buildOf = (body, region) => BUILD[body][UPPER.includes(region) ? 'upper' : 'rest']

const ROUNDS = 5
/** So much is left between a muscle and the skin. */
const FLESH_METRES = 0.0015
/** What is deeper than this stays where it is. What is less deep, or out of the skin, is pressed together in between, and keeps its order. */
const PRESSED_METRES = 0.01

/** Lets air into a muscle or out of it, until it holds this share of what it holds now. Its two ends keep their thickness. */
export function inflated({ points, triangles, along }, share) {
  const normals = points.map(() => new Vector3())
  let area = 0
  for (const corners of triangles) {
    const [a, b, c] = corners.map(i => points[i])
    const normal = b.clone().sub(a).cross(c.clone().sub(a))
    area += normal.length() / 2
    for (const i of corners) normals[i].add(normal)
  }
  for (const [i, normal] of normals.entries()) normal.normalize().multiplyScalar(Math.sqrt(Math.sin(Math.PI * along[i])))
  const volume = volumeOf(points, triangles)
  let [out, moved] = [0, points]
  for (let round = 0; round < ROUNDS; round++) {
    out += (share * volume - volumeOf(moved, triangles)) / area
    moved = points.map((point, i) => point.clone().addScaledVector(normals[i], out))
  }
  return moved
}

/** Takes the places of a muscle under the skin. `field` tells how far out of it a place is, and the way in. */
export function underSkin(points, field) {
  const room = PRESSED_METRES - FLESH_METRES
  return points.map(point => {
    const { out, inward } = field(point)
    if (-out >= PRESSED_METRES) return point
    const place = point.clone().addScaledVector(inward, FLESH_METRES + room * Math.exp((-out - PRESSED_METRES) / room) + out)
    // In a fold another part of the skin can be nearer there than the one it went under.
    for (let round = 0; round < ROUNDS; round++) {
      const left = field(place)
      if (left.out < -FLESH_METRES / 2) break
      place.addScaledVector(left.inward, left.out + FLESH_METRES)
    }
    return place
  })
}

/**
 * A head that hangs on the bones of the source as it is in a body at rest, and the volume it `had` before it went under the skin.
 * `moves` and `jointFor` are those of the bones in that body, and `field` is that of its skin.
 */
export function atRest(head, body, { moves, jointFor, field }) {
  const placed = inBody(head, moves, jointFor)
  const full = inflated(placed, buildOf(body, head.muscle.region))
  return { ...placed, title: head.title, region: head.muscle.region, points: underSkin(full, field), had: volumeOf(full, placed.triangles) }
}
