// Takes a placed piece of the skeleton under the skin: it is moved the shortest way in, and made thinner only where moving is not enough.
import { Vector3 } from 'three'

/** So much is left between a bone and the skin. */
export const FLESH_METRES = 0.003
/** A bone that is this near to its place is there. */
const NEAR_METRES = 0.00002
const ROUNDS = 400
/** A piece is squeezed when what pushes on it from all sides adds up to less than this share of it, or when the way in for the place
 * that is farthest out is this much shorter than it has to be because the piece may not go sideways. Then no push is a way in. */
const SQUEEZED = 0.5
const TOO_SHORT = 0.3
/** No piece gets thinner than this: what then still comes out of the skin stays out. */
const THINNEST = 0.35
/** The skin asks a piece to get narrower, not less deep, when the way in points this much sideways. */
const SIDEWAYS = 0.7
/** A piece gets thinner by this much at a time at least, and at most. */
const THINNER = [0.98, 0.9]
/** A piece along a line has its own thickness at so many places along it, and what lies between two of them has a share of both. */
const SLICES = 9

/**
 * Gives what takes a point of the piece under the skin, and `kept`: how much of its thickness it has where it is thinnest. `out` tells
 * how far out of the skin a place is. A piece of the `middle` does not go sideways. A piece `along` a line gets thinner around that line
 * through its middle, and only where along it the skin is too near. Another piece gets smaller as a whole.
 */
export function settle(points, out, { middle, along = new Vector3() }) {
  const centre = points.reduce((sum, point) => sum.add(point), new Vector3()).divideScalar(points.length)
  if (middle) centre.x = 0
  const heights = points.map(point => point.clone().sub(centre).dot(along))
  const [low, high] = [Math.min(...heights), Math.max(...heights)]
  const isSplit = middle && high > low
  /** How wide and how deep each slice still is. They are the same but for a piece of the middle along a line. */
  const thick = Array.from({ length: high > low ? SLICES : 1 }, () => [1, 1])
  const shift = new Vector3()

  /** Where a point is along the line: the slice below it, and how much it has of the next one. */
  function sliceOf(height) {
    const at = high > low ? Math.min(Math.max((height - low) / (high - low), 0), 1) * (SLICES - 1) : 0
    const below = Math.min(Math.floor(at), thick.length - 1)
    return { below, above: Math.min(below + 1, thick.length - 1), share: at - below }
  }
  function carried(point) {
    const from = point.clone().sub(centre)
    const height = from.dot(along)
    const { below, above, share } = sliceOf(height)
    const [wide, deep] = [0, 1].map(way => thick[below][way] * (1 - share) + thick[above][way] * share)
    const around = from.addScaledVector(along, -height)
    const x = around.x
    around.multiplyScalar(deep).setX(x * wide)
    return around.addScaledVector(along, height).add(centre).add(shift)
  }

  const room = points.map(() => 0)
  let before = null
  for (let round = 0; round < ROUNDS; round++) {
    let worst = { need: NEAR_METRES }
    const [all, sum] = [new Vector3(), { need: 0 }]
    points.forEach((point, i) => {
      if (room[i] > 0) return
      const place = carried(point)
      const found = out(place)
      const need = found.out + FLESH_METRES
      room[i] = -need
      if (need <= NEAR_METRES) return
      const inward = middle ? found.inward.clone().setX(0) : found.inward
      all.addScaledVector(inward, need)
      sum.need += need * inward.length()
      if (need > worst.need) worst = { need, place, inward, sideways: Math.abs(found.inward.x), height: heights[i] }
    })
    if (!worst.place) break
    const push = all.clone().setLength(worst.need)
    const isStuck = worst.inward.length() < TOO_SHORT || all.length() < sum.need * SQUEEZED || (before && push.dot(before) < 0)
    if (isStuck) {
      const around = worst.place.clone().sub(centre).sub(shift).projectOnPlane(along)
      // Narrower helps only a place that is farther from the middle than it has to go.
      const ways = isSplit ? [worst.sideways > SIDEWAYS && Math.abs(around.x) > worst.need ? 0 : 1] : [0, 1]
      const reach = isSplit ? (ways[0] ? around.setX(0).length() : Math.abs(around.x)) : around.length()
      const less = Math.min(THINNER[0], Math.max(THINNER[1], 1 - worst.need / reach))
      const { below, above } = sliceOf(worst.height)
      const slices = [...new Set([below, above])].filter(slice => thick[slice][ways[0]] > THINNEST)
      if (!slices.length) break
      for (const slice of slices) for (const way of ways) thick[slice][way] = Math.max(THINNEST, thick[slice][way] * less)
    } else shift.add(push)
    before = isStuck ? null : push
    room.forEach((left, i) => { room[i] = isStuck ? 0 : left - push.length() })
  }
  return { carried, kept: Math.min(...thick.flat()) }
}
