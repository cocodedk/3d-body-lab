// Shapes a muscle the source does not have: a sheet between two lines of places, laid over or under what it touches, with a thickness.
// All is in the space of the source, in metres.
import { Ray, Vector3 } from 'three'
import { at, blend } from './muscle-move.mjs'

/** So many places across the sheet, and along it from its start to its end. */
const [ACROSS, LONG] = [13, 17]
/** The sheet is this thick at its ends and its sides, as a share of its middle. */
const RIM = 0.3
/** How often each place moves halfway to the middle of those around it, so that the sheet is smooth. */
const SMOOTH_ROUNDS = 6
/** A ray starts this far out. */
const FAR_METRES = 0.5

const upTo = count => Array.from({ length: count }, (_, i) => i)
const steps = count => Array.from({ length: count }, (_, i) => i / (count - 1))

/** How far out along a ray from a middle the meshes lie: the nearest and the farthest, or null where they are not. */
function reachOf(meshes) {
  const sheets = meshes.flatMap(({ points, triangles }) => triangles.map(corners => corners.map(i => points[i])))
  const hit = new Vector3()
  return (middle, way) => {
    const ray = new Ray(middle, way)
    const found = sheets.flatMap(([a, b, c]) => (ray.intersectTriangle(a, b, c, false, hit) ? [hit.distanceTo(middle)] : []))
    return found.length ? [Math.min(...found), Math.max(...found)] : null
  }
}

/**
 * The closed mesh of a sheet, and how far `along` from its start to its end each of its points lies, from 0 to 1. It goes `from` one line of places `to` another and is `thick` in its middle. `outward` gives for a place
 * the middle it lies around and the way out from there. It lies `over` some meshes and `under` others, in the part `laid` of the way.
 */
export function sheet({ from, to, thick, outward, over = [], under = [], laid = [0, 1] }) {
  const [overAt, underAt] = [over, under].map(reachOf)
  const rows = steps(ACROSS).map(u => steps(LONG).map(v => at(from, u, blend).lerp(at(to, u, blend), v)))
  const thickAt = (u, v) => thick * (RIM + (1 - RIM) * Math.sqrt(Math.sin(Math.PI * u) * Math.sin(Math.PI * v)))
  function lay(place, u, v) {
    if (v <= laid[0] || v >= laid[1]) return
    const { middle, way } = outward(place)
    const half = thickAt(u, v) / 2
    const [low, high] = [overAt(middle, way), underAt(middle, way)]
    let far = place.distanceTo(middle)
    if (low) far = Math.max(far, low[1] + half)
    if (high) far = Math.min(far, high[0] - half)
    place.copy(middle).addScaledVector(way, far)
  }
  const inside = visit => rows.forEach((row, i) => row.forEach((place, j) => { if (j > 0 && j < LONG - 1) visit(place, i, j) }))
  const layAll = () => inside((place, i, j) => lay(place, i / (ACROSS - 1), j / (LONG - 1)))
  layAll()
  for (let round = 0; round < SMOOTH_ROUNDS; round++) {
    const before = rows.map(row => row.map(place => place.clone()))
    inside((place, i, j) => {
      const around = [before[i][j - 1], before[i][j + 1], ...(i > 0 && i < ACROSS - 1 ? [before[i - 1][j], before[i + 1][j]] : [])]
      place.lerp(around.reduce((sum, one) => sum.add(one), new Vector3()).divideScalar(around.length), 0.5)
    })
  }
  layAll()
  return thickened(rows, thickAt)
}

/** Two layers on both sides of a grid of places, closed along its rim. */
function thickened(rows, thickAt) {
  const placeAt = (i, j) => rows[Math.min(Math.max(i, 0), ACROSS - 1)][Math.min(Math.max(j, 0), LONG - 1)]
  const layers = [1, -1].map(side => rows.flatMap((row, i) => row.map((place, j) => {
    const normal = placeAt(i + 1, j).clone().sub(placeAt(i - 1, j)).cross(placeAt(i, j + 1).clone().sub(placeAt(i, j - 1))).normalize()
    return place.clone().addScaledVector(normal, side * thickAt(i / (ACROSS - 1), j / (LONG - 1)) / 2)
  })))
  const size = ACROSS * LONG
  const numberOf = (i, j) => i * LONG + j
  const [across, long] = [ACROSS - 1, LONG - 1]
  const faces = []
  for (const i of upTo(across)) for (const j of upTo(long)) {
    const [a, b, c, d] = [numberOf(i, j), numberOf(i + 1, j), numberOf(i + 1, j + 1), numberOf(i, j + 1)]
    faces.push([a, b, c], [a, c, d])
  }
  const rim = [
    ...upTo(across).map(i => numberOf(i, 0)), ...upTo(long).map(j => numberOf(across, j)),
    ...upTo(across).map(i => numberOf(across - i, long)), ...upTo(long).map(j => numberOf(0, long - j)),
  ]
  const band = rim.flatMap((one, i) => { const next = rim[(i + 1) % rim.length]; return [[next, one, one + size], [next, one + size, next + size]] })
  return { points: layers.flat(), along: layers.flatMap(() => rows.flatMap(row => row.map((_, j) => j / long))), triangles: [...faces, ...faces.map(([a, b, c]) => [a + size, c + size, b + size]), ...band] }
}

/** The ways out for `sheet`: around a line up and down through a place, or straight along an axis from the other side of the body. */
export const aroundLine = (x, z) => place => {
  const middle = new Vector3(x, place.y, z)
  return { middle, way: place.clone().sub(middle).normalize() }
}
export const straight = (...axis) => place => {
  const way = new Vector3(...axis)
  return { middle: place.clone().addScaledVector(way, -FAR_METRES), way }
}
