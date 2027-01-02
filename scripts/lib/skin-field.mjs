// The closed skin as a bone sees it: whether a place is inside, and how far and which way the nearest skin is. Places are vectors in metres.
import { Triangle, Vector3 } from 'three'

/** The triangles are sorted into boxes this large, so a place asks only those near it. */
const CELL_METRES = 0.02
/** And into columns along X this wide, for the ray that tells inside from outside. */
const COLUMN_METRES = 0.01
/** A place outside is never farther from the skin than this. */
const FARTHEST_METRES = 0.2
/** The ray is moved off the place by this little, so it does not run along an edge between two triangles. */
const OFF_EDGE = [1.3e-7, 2.9e-7]

const boxOf = (value, size) => Math.floor(value / size)
/** One number for a box. There are never this many of them along an axis. */
const MOST_BOXES = 1024
const keyOf = (...numbers) => numbers.reduce((key, number) => key * MOST_BOXES + number + MOST_BOXES / 2, 0)
const sorted = (sheets, size, axes) => {
  const boxes = new Map()
  for (const sheet of sheets) {
    const [a, b, c] = axes.map(axis => [sheet.a, sheet.b, sheet.c].map(corner => boxOf(corner[axis], size)))
      .map(places => [Math.min(...places), Math.max(...places)])
    for (let i = a[0]; i <= a[1]; i++) for (let j = b[0]; j <= b[1]; j++) for (let k = c?.[0] ?? 0; k <= (c?.[1] ?? 0); k++) {
      const key = keyOf(i, j, k)
      if (!boxes.has(key)) boxes.set(key, [])
      boxes.get(key).push(sheet)
    }
  }
  return boxes
}

/**
 * Gives, for a place, how far `out` of the skin it is, in metres, with a minus inside, and the direction `inward` from there: to the
 * nearest skin from outside, away from it from inside. A place deeper inside than a box has no direction, and the size of a box as its depth.
 * `inside` alone is much quicker.
 */
export function skinField({ points, triangles }) {
  const sheets = triangles.map(corners => {
    const sheet = new Triangle(...corners.map(i => points[i]))
    sheet.middle = sheet.getMidpoint(new Vector3())
    sheet.radius = Math.max(...corners.map(i => points[i].distanceTo(sheet.middle)))
    return sheet
  })
  const cells = sorted(sheets, CELL_METRES, ['x', 'y', 'z'])
  const columns = sorted(sheets, COLUMN_METRES, ['y', 'z'])
  const at = new Vector3()

  function inside({ x, y, z }) {
    const [py, pz] = [y + OFF_EDGE[0], z + OFF_EDGE[1]]
    let crossed = 0
    for (const { a, b, c } of columns.get(keyOf(boxOf(py, COLUMN_METRES), boxOf(pz, COLUMN_METRES), 0)) ?? []) {
      const whole = (b.y - a.y) * (c.z - a.z) - (c.y - a.y) * (b.z - a.z)
      const u = ((py - a.y) * (c.z - a.z) - (c.y - a.y) * (pz - a.z)) / whole
      const v = ((b.y - a.y) * (pz - a.z) - (py - a.y) * (b.z - a.z)) / whole
      if (u >= 0 && v >= 0 && u + v <= 1 && a.x + u * (b.x - a.x) + v * (c.x - a.x) > x) crossed++
    }
    return crossed % 2 === 1
  }

  function field(place) {
    const isIn = inside(place)
    const [i, j, k] = place.toArray().map(value => boxOf(value, CELL_METRES))
    const nearest = new Vector3()
    let least = Infinity
    for (let ring = 1; ring * CELL_METRES <= (isIn ? CELL_METRES : FARTHEST_METRES); ring++) {
      for (let di = -ring; di <= ring; di++) for (let dj = -ring; dj <= ring; dj++) for (let dk = -ring; dk <= ring; dk++) {
        // The boxes of a smaller ring were asked before.
        if (ring > 1 && Math.max(Math.abs(di), Math.abs(dj), Math.abs(dk)) < ring) continue
        for (const sheet of cells.get(keyOf(i + di, j + dj, k + dk)) ?? []) {
          if (sheet.middle.distanceTo(place) - sheet.radius > least) continue
          const distance = sheet.closestPointToPoint(place, at).distanceTo(place)
          if (distance < least) { least = distance; nearest.copy(at) }
        }
      }
      if (least <= ring * CELL_METRES) return { out: isIn ? -least : least, inward: (isIn ? place.clone().sub(nearest) : nearest.sub(place)).normalize() }
    }
    if (!isIn) throw Error(`${place.toArray()} is more than ${FARTHEST_METRES} m out of the skin`)
    return { out: -CELL_METRES }
  }
  return Object.assign(field, { inside })
}
