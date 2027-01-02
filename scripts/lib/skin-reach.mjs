// How far a closed mesh reaches out of a closed skin of flat triangles, or how much room it has inside. Places are vectors in metres.
import { Triangle, Vector3 } from 'three'

/** The reach is found this exactly: the real one is at most so much larger. */
export const EXACT_METRES = 0.00005
/** A piece that is left out is first cut up until it is this small, so that a part of it that counts is not left out with it. */
const SMALL_METRES = 0.005

/** Whether closed skin goes around a place: its triangles then fill the whole view from there. Written out, as it is asked millions of times. */
export function inside({ x, y, z }, points, triangles) {
  let view = 0
  for (const [i, j, k] of triangles) {
    const [a, b, c] = [points[i], points[j], points[k]]
    const ax = a.x - x, ay = a.y - y, az = a.z - z
    const bx = b.x - x, by = b.y - y, bz = b.z - z
    const cx = c.x - x, cy = c.y - y, cz = c.z - z
    const la = Math.sqrt(ax * ax + ay * ay + az * az), lb = Math.sqrt(bx * bx + by * by + bz * bz), lc = Math.sqrt(cx * cx + cy * cy + cz * cz)
    view += 2 * Math.atan2(
      ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx),
      la * lb * lc + (ax * bx + ay * by + az * bz) * lc + (bx * cx + by * cy + bz * cz) * la + (cx * ax + cy * ay + cz * az) * lb)
  }
  return Math.abs(view) > 2 * Math.PI
}

/** A triangle with its middle and the distance from there to its farthest corner. */
function around(triangle) {
  const middle = triangle.getMidpoint(new Vector3())
  return { triangle, middle, radius: Math.max(...[triangle.a, triangle.b, triangle.c].map(corner => corner.distanceTo(middle))) }
}

const area = some => some.reduce((sum, { triangle }) => sum + triangle.getArea(), 0)

/** The four triangles between the corners of one and the middles of its sides. */
function quarters({ a, b, c }) {
  const [ab, bc, ca] = [[a, b], [b, c], [c, a]].map(([from, to]) => from.clone().lerp(to, 0.5))
  return [[a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]].map(corners => new Triangle(...corners))
}

/**
 * Gives, for a bone in this skin, its `reach`: how far its surface gets from the skin at most, in metres. Inside counts as less than
 * nothing, so a bone that stays inside has its room there, with a minus. With it come the `place` on the bone where that is, the
 * place `on` the skin nearest to it, and the `share` of the bone's surface that is outside. `counts` can leave out parts of the surface, by
 * the `middle` and the `reach` of a piece, which is then about 5 mm or smaller.
 */
export function reachIn(points, triangles) {
  const all = triangles.map(corners => around(new Triangle(...corners.map(i => points[i]))))
  const at = new Vector3()

  /** `before` are pieces already measured. When the way from one of them is shorter than its room, the skin is not between the two. `sheets`
   * are the triangles of the skin that can be nearest. */
  function measured(piece, before, sheets) {
    const { middle, radius } = piece
    const away = sheets.map(sheet => sheet.middle.distanceTo(middle))
    let least = away.reduce((some, one) => Math.min(some, one), Infinity)
    const on = new Vector3()
    sheets.forEach((sheet, i) => {
      if (away[i] - sheet.radius > least) return
      const distance = sheet.triangle.closestPointToPoint(middle, at).distanceTo(middle)
      if (distance <= least) { least = distance; on.copy(at) }
    })
    const beside = before.findLast(other => other.middle.distanceTo(middle) < Math.abs(other.reach))
    const isIn = beside ? beside.reach < 0 : inside(middle, points, triangles)
    // From no place on the piece is a farther one the nearest: each is up to `radius` from the middle.
    const near = () => sheets.filter((sheet, i) => away[i] - sheet.radius <= least + 2 * radius)
    return { ...piece, on, near, reach: isIn ? -least : least }
  }

  /** The four quarters of a piece, measured. */
  function cut(piece) {
    const sheets = piece.near()
    return quarters(piece.triangle).map(quarter => measured(around(quarter), [piece], sheets))
  }

  return (bone, corners, counts = () => true) => {
    const counted = piece => (counts(piece) ? piece : piece.radius > SMALL_METRES ? cut(piece).flatMap(counted) : [])
    let pieces = []
    for (const three of corners) pieces.push(measured(around(new Triangle(...three.map(i => bone[i]))), pieces, all))
    const whole = area(pieces)
    pieces = pieces.flatMap(counted)
    const share = area(pieces.filter(({ reach }) => reach > 0)) / whole
    let most = { reach: -Infinity }
    while (pieces.length) {
      most = pieces.reduce((best, piece) => (piece.reach > best.reach ? piece : best), most)
      // No point of a piece gets farther than its middle does by more than its radius. Only what can still win is cut up.
      pieces = pieces.filter(({ reach, radius }) => reach + radius > most.reach + EXACT_METRES).flatMap(cut).flatMap(piece => (piece.reach <= most.reach ? piece : counted(piece)))
    }
    return { reach: most.reach, place: most.middle, on: most.on, share }
  }
}
