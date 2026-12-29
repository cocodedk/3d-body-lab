// Opens places where the fit left the skin folded back on itself. They cross as soon as a joint nearby moves.
import * as THREE from 'three'
import { triangleOf } from './crossings.mjs'
import { edgesOf } from './stitch.mjs'

const SHARPEST = -0.5 // The least cosine between two neighbouring triangles: a turn of 120 degrees.
const MOST_ROUNDS = 300

/** Changes `points` in place: the corners along each sharp fold move halfway to the middle of their neighbours until none is left. */
export function unfold(points, triangles) {
  const edges = edgesOf(triangles)
  const beside = Map.groupBy(edges, ([start]) => start)
  const faces = new Map(edges.map((edge, i) => [String(edge), triangles[Math.floor(i / 3)]]))
  const facing = triangle => triangleOf(points, triangle).getNormal(new THREE.Vector3())
  const pairs = edges.filter(([start, end]) => start < end).map(([start, end]) => [faces.get(`${start},${end}`), faces.get(`${end},${start}`)])
  let sharp = []
  for (let round = 0; round < MOST_ROUNDS; round++) {
    sharp = pairs.filter(([one, other]) => facing(one).dot(facing(other)) < SHARPEST)
    if (!sharp.length) return
    const corners = [...new Set(sharp.flat(2))]
    const moved = corners.map(point => {
      const around = beside.get(point).map(([, next]) => points[next])
      return points[point].map((value, axis) => (value + around.reduce((sum, place) => sum + place[axis], 0) / around.length) / 2)
    })
    corners.forEach((point, i) => { Object.assign(points[point], moved[i]) })
  }
  throw Error(`Skin is still folded in ${sharp.length} places`)
}
