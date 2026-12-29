// Opens places where the fit left the skin folded back on itself. They cross as soon as a joint nearby moves.
import { facing } from './crossings.mjs'
import { edgesOf, middleOf } from './stitch.mjs'

const SHARPEST = -0.5 // The least cosine between two neighbouring triangles: a turn of 120 degrees.
const MOST_ROUNDS = 300

/** The pairs of neighbours that are folded onto each other, each pair as two triangles. */
export function folds(points, triangles) {
  const facings = new Map(triangles.map(triangle => [triangle, facing(points, triangle)]))
  const faces = new Map(triangles.flatMap(triangle => edgesOf([triangle]).map(edge => [String(edge), triangle])))
  const pairs = edgesOf(triangles).filter(([start, end]) => start < end).map(([start, end]) => [faces.get(`${start},${end}`), faces.get(`${end},${start}`)])
  return pairs.filter(([one, other]) => facings.get(one).dot(facings.get(other)) < SHARPEST)
}

/** Changes `points` in place: the corners along each fold move halfway to the middle of their neighbours until none is left. */
export function unfold(points, triangles) {
  const beside = Map.groupBy(edgesOf(triangles), ([start]) => start)
  for (let round = 0; round < MOST_ROUNDS; round++) {
    const corners = [...new Set(folds(points, triangles).flat(2))]
    if (!corners.length) return
    const moved = corners.map(point => middleOf([points[point], middleOf(beside.get(point).map(([, next]) => points[next]))]))
    corners.forEach((point, i) => { Object.assign(points[point], moved[i]) })
  }
  throw Error('Skin is still folded')
}
