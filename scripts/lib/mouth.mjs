// The mesh has a mouth to open: a bag behind the lips whose floor lies right behind the skin of the neck. Nobody sees it,
// and a turned head would push it through the neck, so it is made smaller.
import * as THREE from 'three'
import { SKIN } from './stand-body.mjs'
import { pieces } from './stitch.mjs'

const LIPS = 0.27 // The first part behind the lips keeps its shape, in the mesh's own units of a decimetre.
const KEPT = 0.3 // What is left of the rest, in depth, height and width.

/** The numbers of the points inside the mouth. Its texture is a piece of its own, the smallest one on both sides of the body. */
export function lining({ points, groups, textures }) {
  return pieces(textures[SKIN]).map(piece => [...new Set(piece.flatMap(face => groups[SKIN][face]))])
    .filter(piece => piece.some(i => points[i][0] < 0) && piece.some(i => points[i][0] > 0))
    .reduce((least, piece) => (piece.length < least.length ? piece : least))
}

/** Pulls the inside of the mouth toward the lips, more the deeper it lies. */
export function shrinkMouth({ points }, inside) {
  const front = Math.max(...inside.map(i => points[i][2]))
  const lips = inside.filter(i => points[i][2] > front - LIPS)
  const height = lips.reduce((sum, i) => sum + points[i][1], 0) / lips.length
  for (const i of inside) {
    const [x, y, z] = points[i]
    const depth = front - z
    const kept = THREE.MathUtils.lerp(1, KEPT, THREE.MathUtils.smoothstep(depth, LIPS, 2 * LIPS))
    points[i] = [x * kept, height + (y - height) * kept, front - Math.min(depth, LIPS) - Math.max(depth - LIPS, 0) * KEPT]
  }
}
