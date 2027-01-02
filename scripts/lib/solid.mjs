// A closed mesh as a thing in the way: how far a place is from it, and how deep inside. Places are vectors in metres.
import { Box3, Triangle, Vector3 } from 'three'
import { skinField } from './skin-field.mjs'

/** Gives, for a place, the nearest one `at` the surface of a mesh, and how far off it is. */
export function nearestOn({ points, triangles }) {
  const sheets = triangles.map(corners => {
    const triangle = new Triangle(...corners.map(i => points[i]))
    const middle = triangle.getMidpoint(new Vector3())
    return { triangle, middle, radius: Math.max(...corners.map(i => points[i].distanceTo(middle))) }
  })
  const near = new Vector3()
  return place => {
    const best = { off: Infinity, at: new Vector3() }
    for (const { triangle, middle, radius } of sheets) {
      if (middle.distanceTo(place) - radius > best.off) continue
      const off = triangle.closestPointToPoint(place, near).distanceTo(place)
      if (off < best.off) { best.off = off; best.at.copy(near) }
    }
    return best
  }
}

const known = new WeakMap()
/** A mesh made ready once: `nearest`, as above, and how `deep` in it a place is, nothing outside. */
export function solidOf(mesh) {
  if (!known.has(mesh)) {
    const box = new Box3().setFromPoints(mesh.points)
    const field = skinField(mesh)
    known.set(mesh, { nearest: nearestOn(mesh), deep: place => (box.containsPoint(place) && field.inside(place) ? -field(place).out : 0) })
  }
  return known.get(mesh)
}
