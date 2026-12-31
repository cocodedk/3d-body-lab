// The mirrored partner of each point of a skin: the body build gives both the same shares, and a check sees that left and right bend alike.
import { ROUNDING_METRES } from './rounding.mjs'

const CELL_METRES = 2 * ROUNDING_METRES
const NEAR = [0, -1, 1]

const cell = point => point.map(value => Math.round(value / CELL_METRES))
const gap = ([x, y, z], [p, q, r]) => Math.hypot(x + p, y - q, z - r)

/** For each point of a resting skin the number of the point that mirrors it, or undefined when it has none. A few points at the seams of the suits have none. */
export function twinsOf(skin) {
  const places = new Map(skin.map((point, i) => [cell(point).join(), i]))
  return skin.map(point => {
    const [a, b, c] = cell([-point[0], point[1], point[2]])
    const found = NEAR.flatMap(i => NEAR.flatMap(j => NEAR.map(k => places.get([a + i, b + j, c + k].join()))))
    return found.find(twin => twin !== undefined && gap(skin[twin], point) <= ROUNDING_METRES)
  })
}

/** The most that one skin differs from the mirror of the other, in metres. Points without a partner do not count. */
export const mirrorGap = (left, right, twins) => twins.reduce((most, twin, i) => (twin === undefined ? most : Math.max(most, gap(left[twin], right[i]))), 0)
