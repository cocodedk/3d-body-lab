// How a muscle follows its bones in a pose: they pull it along, it slides along its own length, and it gets thicker where it gets shorter,
// so that it holds as much as at rest. Places are vectors in metres.
import { Quaternion, Vector3 } from 'three'

/** The line through the middle of a muscle has so many places. */
const PLACES = 17
/** A point counts for the places of the line this near, in shares of its length. */
const NEAR = 1.5 / (PLACES - 1)
/** But it reaches twice as far as the nearest so many points. */
const LEAST_POINTS = 6
/** A muscle gets this much thinner and thicker at most. */
const [THINNEST, THICKEST] = [0.4, 1.8]
const ROUNDS = 4
/** A muscle that is no longer than this has no length. */
const NO_LENGTH_METRES = 1e-6
/** A muscle that is pressed flat or turned inside out counts as having this share of its volume left. */
const LEAST_VOLUME = 0.01
const STEP = 1 / (PLACES - 1)

export const blend = (one, other, share) => one.clone().lerp(other, share)
const places = Array.from({ length: PLACES }, (_, i) => i * STEP)

/** What a list of things along a line has at a share of the way. */
export const at = (list, share, mix) => {
  const place = share * (list.length - 1)
  const below = Math.min(Math.floor(place), list.length - 2)
  return mix(list[below], list[below + 1], place - below)
}
const number = (one, other, share) => one + (other - one) * share
const turned = (one, other, share) => one.clone().slerp(other, share)

/** How long the line is up to each place, as a share of all of it, and its whole length. */
function lengthsOf(line) {
  const sums = [0]
  for (let i = 1; i < PLACES; i++) sums.push(sums[i - 1] + line[i].distanceTo(line[i - 1]))
  const length = sums.at(-1)
  return { length, shares: length ? sums.map(sum => sum / length) : places }
}
/** Where on the line a share of its length is. */
function placeOf(shares, wanted) {
  const above = Math.max(1, shares.findIndex(share => share >= wanted))
  const step = shares[above] - shares[above - 1]
  return (above - 1 + (step ? (wanted - shares[above - 1]) / step : 0)) * STEP
}

/** The shares of each key together, in the order they first come. */
export function summed(pairs) {
  const sums = new Map()
  for (const [key, share] of pairs) sums.set(key, (sums.get(key) ?? 0) + share)
  return [...sums]
}
/** The place between those of several keys, each by its share. */
export const weighted = (pairs, place) => pairs.reduce((sum, [key, share]) => sum.addScaledVector(place(key), share), new Vector3())

/** Which way the line goes at each place. */
const waysOf = line => line.map((_, i) => line[Math.min(i + 1, PLACES - 1)].clone().sub(line[Math.max(i - 1, 0)]).normalize())
/** How much a place belongs to the belly, 0 at both ends and 1 in the middle. */
const bellyAt = share => Math.sin(Math.PI * share)

/** The turn between those of several joints, each by its share. */
function turnBy(pulls, moved) {
  let sum = 0
  const turn = new Quaternion()
  for (const [joint, share] of pulls.toSorted(([, a], [, b]) => b - a)) { sum += share; turn.slerp(moved(joint).turn, share / sum) }
  return turn
}

export function volumeOf(points, triangles) {
  const middle = points[0]
  const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()]
  return triangles.reduce((sum, [i, j, k]) => sum + a.subVectors(points[i], middle).dot(b.subVectors(points[j], middle).cross(c.subVectors(points[k], middle))), 0) / 6
}

/** The points that count for a place of the line, the nearer the more, each with its share. A slim muscle can have none near, so it looks as far as it has to. */
function nearOn(place, along) {
  const away = along.map(one => Math.abs(one - place))
  const reach = Math.max(NEAR, 2 * away.toSorted((a, b) => a - b).slice(0, LEAST_POINTS).at(-1))
  const shares = away.flatMap((one, i) => (one < reach ? [[i, 1 - one / reach]] : []))
  const sum = shares.reduce((all, [, share]) => all + share, 0)
  return shares.map(([i, share]) => [i, share / sum])
}

/**
 * Makes a muscle ready for poses. `points` is where it is at rest in the body, `along` and `joints` (pairs of a joint and its share) are
 * those of each point. Gives what answers a pose, `moved`: for a joint, what takes a place at rest along with it, and its turn. The answer has
 * the `points`, and the `length` and the cross-section, `thick`, against those at rest.
 */
export function muscle({ points, triangles, along, joints }) {
  const near = places.map(place => nearOn(place, along))
  const middleOf = all => near.map(own => weighted(own, i => all[i]))
  const pullOf = near.map(own => summed(own.flatMap(([i, share]) => joints[i].map(([joint, pull]) => [joint, share * pull]))))
  const middle = middleOf(points)
  const rest = lengthsOf(middle)
  const restWays = waysOf(middle)
  const middles = along.map(share => at(middle, share, blend))
  const volume = volumeOf(points, triangles)

  return moved => {
    // The middle of the muscle goes where its joints pull it. A point stands off it turned by its share of their turns: pulled there by
    // itself it would come too near to the middle where the two ends turn far apart, and the muscle would be wrung flat.
    const carried = points.map((point, i) => {
      const off = point.clone().sub(middles[i]).applyQuaternion(turnBy(joints[i], moved))
      return weighted(joints[i], joint => moved(joint).place(middles[i])).add(off)
    })
    const line = middleOf(carried)
    const { length, shares } = lengthsOf(line)
    const turns = pullOf.map(pulls => turnBy(pulls, moved))
    // In the belly the muscle stays across its line as it was at rest. Only its ends turn with the bones alone.
    const ways = waysOf(line)
    const across = turns.map((turn, i) => {
      const toLine = new Quaternion().setFromUnitVectors(restWays[i].clone().applyQuaternion(turn), ways[i])
      return new Quaternion().slerp(toLine, bellyAt(i * STEP)).multiply(turn)
    })
    // Each point with the place on the line it slides to, and how it stands off the line there.
    const slid = carried.map((place, i) => {
      const to = placeOf(shares, at(rest.shares, along[i], number))
      const turn = at(across, to, turned).multiply(at(turns, along[i], turned).invert())
      const on = at(line, to, blend)
      const way = at(ways, to, blend).normalize()
      const off = place.clone().sub(at(line, along[i], blend)).applyQuaternion(turn)
      const ahead = way.clone().multiplyScalar(off.dot(way))
      return { on: on.add(ahead), off: off.sub(ahead), belly: bellyAt(along[i]) }
    })
    const as = thick => slid.map(({ on, off, belly }) => on.clone().addScaledVector(off, 1 + (thick - 1) * belly))
    let thick = 1
    for (let i = 0; i < ROUNDS; i++) thick = Math.min(THICKEST, Math.max(THINNEST, thick / Math.sqrt(Math.max(LEAST_VOLUME, volumeOf(as(thick), triangles) / volume))))
    const answer = as(thick)
    // A muscle that starts and ends at the same place has no length, and is not pulled longer either.
    const stretch = Math.min(length, rest.length) > NO_LENGTH_METRES ? length / rest.length : 1
    return { points: answer, length: stretch, thick: volumeOf(answer, triangles) / volume / stretch }
  }
}

/** What a pose does to the joints, by their places at rest and their frames: a place and a turn as x, y, z, w. */
export function movedBy(rest, frames) {
  const all = rest.map((from, i) => {
    const [x, y, z, ...turn] = frames[i]
    const [to, way] = [new Vector3(x, y, z), new Quaternion(...turn)]
    return { turn: way, place: point => point.clone().sub(from).applyQuaternion(way).add(to) }
  })
  return joint => all[joint]
}
