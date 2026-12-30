// The last look at a finished body in neutral. A flaw stops the build, so none can reach the studio.
import * as THREE from 'three'
import { movedBy } from './change-body.mjs'
import { crossings, triangleOf } from './crossings.mjs'
import { edgesOf } from './stitch.mjs'
import { folds } from './unfold.mjs'

const LEAST_AREA = 1e-12 // Square metres, twice the area of a triangle.
const LEAST_LID_GAP_METRES = 0.0003
/** A body that is changed as far as it goes may have this many sharp folds. They cross early when a joint nearby moves, and the core stops there. */
const MOST_FOLDS_CHANGED = 6

/** The edges that are not shared by exactly two triangles that run along it opposite ways. */
function openEdges(triangles) {
  const edges = edgesOf(triangles)
  const known = new Set(edges.map(String))
  return edges.length - known.size + edges.filter(([start, end]) => !known.has(String([end, start]))).length
}

/** The least gap between the skin and one eye: a ball around the middle of its own points. */
function lidGap(places, skin, ball) {
  const { center, radius } = new THREE.Sphere().setFromPoints(ball.map(i => new THREE.Vector3(...places[i])))
  const near = skin.map(triangle => triangleOf(places, triangle)).filter(({ a }) => a.distanceTo(center) < 3 * radius)
  return Math.min(...near.map(triangle => triangle.closestPointToPoint(center, new THREE.Vector3()).distanceTo(center))) - radius
}

/** The same look at a body that has one change in full. */
export function auditChange(id, { points, parts }, change) {
  const places = movedBy(points.map(({ place }) => place), change)
  audit(id, { points: points.map((point, i) => ({ ...point, place: places[i] })), parts }, MOST_FOLDS_CHANGED)
}

export function audit(id, { points, parts }, mostFolds = 0) {
  const [skin, white, iris, pupil, suit] = parts
  const [outside, eyes] = [[...skin, ...suit], [...white, ...iris, ...pupil]]
  const places = points.map(({ place }) => place)
  const balls = Object.values(Object.groupBy([...new Set(eyes.flat())], i => points[i].bones[0]))
  const gaps = balls.map(ball => lidGap(places, outside, ball))
  const flaws = {
    'open edges': openEdges(outside) + openEdges(eyes),
    'flat triangles': [...outside, ...eyes].filter(triangle => triangleOf(places, triangle).getArea() * 2 < LEAST_AREA).length,
    'folded edges': Math.max(0, folds(places, outside).length - mostFolds),
    'crossing triangles': crossings(places, outside).length,
    'eyes too near a lid': gaps.filter(gap => !(gap >= LEAST_LID_GAP_METRES)).length,
  }
  const found = Object.entries(flaws).filter(([, count]) => count)
  if (gaps.length !== 2 || found.length) throw Error(`${id}: ${gaps.length} eyes, ${found.map(([name, count]) => `${count} ${name}`).join(', ')}`)
}
