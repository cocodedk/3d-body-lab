// The room between a stretch of a line and a closed skin of flat triangles.
import { Line3, Ray, Triangle, Vector3 } from 'three'

/** Whether a stretch of a line passes through a flat triangle. */
function crosses(stretch, { a, b, c }) {
  const hit = new Ray(stretch.start, stretch.delta(new Vector3()).normalize()).intersectTriangle(a, b, c, false, new Vector3())
  return hit !== null && hit.distanceTo(stretch.start) <= stretch.distance()
}

/** The distance in space between a stretch of a line and a flat triangle: nearest at an end of the stretch or at a side of the triangle. */
function distance(stretch, triangle) {
  if (crosses(stretch, triangle)) return 0
  const { a, b, c } = triangle
  const ends = [stretch.start, stretch.end].map(end => end.distanceTo(triangle.closestPointToPoint(end, new Vector3())))
  const sides = [[a, b], [b, c], [c, a]].map(side => Math.sqrt(stretch.distanceSqToLine3(new Line3(...side))))
  return Math.min(...ends, ...sides)
}

/** Whether closed skin goes around a place: its triangles then fill the whole view from there. */
export function inside(place, skin, triangles) {
  const seen = skin.map(point => point.clone().sub(place))
  const view = triangles.reduce((sum, corners) => {
    const [a, b, c] = corners.map(i => seen[i])
    const [x, y, z] = [a.length(), b.length(), c.length()]
    return sum + 2 * Math.atan2(a.dot(b.clone().cross(c)), x * y * z + a.dot(b) * z + b.dot(c) * x + c.dot(a) * y)
  }, 0)
  return Math.abs(view) > 2 * Math.PI
}

/** The least distance between a stretch of a line and some triangles of a skin; 0 when it passes through one. */
export const roomTo = (stretch, skin, triangles) =>
  triangles.reduce((least, corners) => Math.min(least, distance(stretch, new Triangle(...corners.map(i => skin[i])))), Infinity)
