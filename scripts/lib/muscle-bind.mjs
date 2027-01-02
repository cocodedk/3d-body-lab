// How a muscle hangs on the bones: which bones each of its points follows, and how far along from its one end to the other it lies.
import { Triangle, Vector3 } from 'three'

/** Two bones this near pull alike. */
const SOFT_METRES = 0.005
/** How fast the pull of a bone gets less with the distance. */
const PULL = 3
/** The end of a muscle is what lies this little farther from its bones than the nearest point does. */
const END_METRES = 0.004
/** Where a muscle also lies along the bone it ends on, only what is this far from the other end is its end, as a share of the farthest. */
const FAR = 0.7
/** What pulls less than this is left out. */
const LEAST_PULL = 0.01

/** How far a place is from each of the bones: the nearest place on any of their triangles. */
function distancesTo(bones) {
  const at = new Vector3()
  const sheets = bones.map(({ points, triangles }) => triangles.map(corners => new Triangle(...corners.map(i => points[i]))))
  return place => sheets.map(own => own.reduce((least, sheet) => Math.min(least, sheet.closestPointToPoint(place, at).distanceTo(place)), Infinity))
}

const nearestOf = (place, others) => others.reduce((least, other) => Math.min(least, other.distanceTo(place)), Infinity)

/** What of one end is far enough from the other. */
function farFrom(end, other) {
  const away = end.map(place => nearestOf(place, other))
  return end.filter((_, i) => away[i] >= FAR * Math.max(...away))
}

/**
 * For each point of a muscle its `pulls`, pairs of a bone and its share, and `along`, from 0 where it starts to 1 where it ends. `bones`
 * are all it can follow, and `from` and `to` tell on which it starts and ends, by their places in that list. An end
 * on no bone is what lies farthest from the other end. All is in the source.
 */
export function bind(points, bones, from, to) {
  const far = points.map(distancesTo(bones))
  const nearTo = some => far.map(own => Math.min(...some.map(bone => own[bone])))
  const endOn = near => { const least = Math.min(...near); return points.filter((_, i) => near[i] <= least + END_METRES) }
  const [starts, ends] = [endOn(nearTo(from)), endOn(nearTo(to))]
  const [start, end] = [farFrom(starts, ends), farFrom(ends, starts)]
  return points.map((place, i) => {
    const pull = far[i].map(distance => (distance + SOFT_METRES) ** -PULL)
    const all = pull.reduce((sum, one) => sum + one)
    const kept = pull.map((one, bone) => [bone, one / all]).filter(([, share]) => share > LEAST_PULL)
    const whole = kept.reduce((sum, [, share]) => sum + share, 0)
    const [back, on] = [nearestOf(place, start), nearestOf(place, end)]
    return { pulls: kept.map(([bone, share]) => [bone, share / whole]), along: back / (back + on) }
  })
}
