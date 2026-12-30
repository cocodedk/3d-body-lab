// How far the skin weights of two files are from each other, when a program has split and reordered the points.
import { report } from './arm-reader.mjs'
import { partsOf } from './glb.mjs'
import { distance } from './stitch.mjs'
import { listed } from './studio.mjs'
import { MOST_JOINTS } from './weights.mjs'

/** Points this near at rest are the same point. The cells are as wide, so it is in the own one or in a neighbour. */
const SAME_METRES = 0.000004
const NEAR = [-1, 0, 1]
/** The most that a weight, and the weights of a point together, may be off. */
const [WEIGHT, SUM] = [0.001, 0.0001]

/** Every point of the skin at rest, with its weight for each joint by name. */
function pointsOf(glb) {
  const { json, read } = partsOf(glb)
  return json.nodes.filter(({ skin }) => skin !== undefined).flatMap(({ skin, mesh }) => {
    const names = json.skins[skin].joints.map(node => json.nodes[node].name)
    return json.meshes[mesh].primitives.flatMap(({ attributes: { POSITION, JOINTS_0, WEIGHTS_0 } }) => {
      const [joints, weights] = [read(JOINTS_0), read(WEIGHTS_0)]
      return listed(read(POSITION)).map((place, i) => {
        const own = {}
        for (let at = i * MOST_JOINTS; at < (i + 1) * MOST_JOINTS; at++) {
          const name = names[joints[at]]
          own[name] = (own[name] ?? 0) + weights[at]
        }
        return { place, own }
      })
    })
  })
}

const cellOf = place => place.map(value => Math.floor(value / SAME_METRES))
const between = (a, b) => Math.max(...Object.keys({ ...a, ...b }).map(joint => Math.abs((a[joint] ?? 0) - (b[joint] ?? 0))))

/** Compares the weights of a file that came back with those of the file that was sent. */
export function compareWeights(title, sent, back) {
  const cells = Map.groupBy(pointsOf(sent), ({ place }) => cellOf(place).join())
  let [most, sums] = [0, 0]
  const found = pointsOf(back)
  for (const { place, own } of found) {
    const [x, y, z] = cellOf(place)
    const near = NEAR.flatMap(i => NEAR.flatMap(j => NEAR.flatMap(k => cells.get([x + i, y + j, z + k].join()) ?? [])))
      .filter(point => distance(point.place, place) <= SAME_METRES)
    most = Math.max(most, Math.min(...near.map(point => between(point.own, own))))
    sums = Math.max(sums, Math.abs(Object.values(own).reduce((sum, weight) => sum + weight, 0) - 1))
  }
  report(found.length > 0 && most <= WEIGHT && sums <= SUM, `${title}: the skin weights of ${found.length} points within ${most.toFixed(6)}, each point's together within ${sums.toFixed(6)} of one`)
}
