// Dresses a body in the suit that comes with the MakeHuman mesh. It runs from the neck to the wrists and over the feet.
import { SIDES } from './body-names.mjs'
import { SKIN } from './stand-body.mjs'

const SUIT = 'helper-tights'
const OVERLAP = 0.2 // How far the skin goes on under the collar and the cuffs, in the mesh's own units of a decimetre.
const MIDDLE_METRES = 0.005 // How far from the middle a point still counts as on it.
const SLICE_METRES = 0.03 // Points this close in height are measured together for the width.
const EVENED_METRES = 0.12 // The middle line is evened out over this much height up and down.
const ROUND = 2 // An ellipse; a higher number gives a flatter front with harder edges.
/** Each point on the trunk moves to the middle of its neighbours this many times. */
const SMOOTHINGS = 3
const TRUNK = /^(Pelvis|Spine|Chest)/
const ABOVE_WAIST = /^(Spine|Chest)/
const HAND = /^(Forearm|Wrist|Thumb|Index|Middle|Ring|Little)/

const mean = (list, axis) => list.reduce((sum, point) => sum + point[axis], 0) / list.length
const near = (list, height, reach) => list.filter(([, other]) => Math.abs(other - height) < reach)
const middleOf = list => [0, 1, 2].map(axis => mean(list, axis))

/** Whether a point follows the wanted joints more than all others. What it follows does not always add up to one. */
const mostly = (joints, wanted) => [...joints].reduce((sum, [joint, value]) => sum + (wanted.test(joint) ? value : -value), 0) > 0

/** The points around each opening: a line of edges that only one face uses. */
function openings(faces, points) {
  const edges = new Map(faces.flatMap(face => face.map((from, i) => [`${from},${face[(i + 1) % face.length]}`, [from, face[(i + 1) % face.length]]])))
  const next = new Map([...edges.values()].filter(([from, to]) => !edges.has(`${to},${from}`)))
  const found = []
  while (next.size) {
    const ring = []
    for (let at = next.keys().next().value; next.has(at);) {
      ring.push(points[at])
      const to = next.get(at)
      next.delete(at)
      at = to
    }
    found.push(ring)
  }
  return found
}

/**
 * Smooths the trunk of the suit and gives it, above the waist, the front of a tailor's dummy: at every height one even
 * curve from side to side, as deep as the middle of the body is around there. No shape of a body shows through.
 * `placeOf` gives a point of the standing body, which is changed in place.
 */
export function plain(faces, placeOf, followed) {
  const beside = new Map()
  for (const face of faces) face.forEach((point, i) => {
    if (!beside.has(point)) beside.set(point, new Set())
    beside.get(point).add(face[(i + 1) % face.length]).add(face.at(i - 1))
  })
  const trunk = [...beside].filter(([point]) => mostly(followed(point), TRUNK))
  const places = trunk.map(([point]) => [...placeOf(point)])
  const depth = mean(places, 2)
  const line = places.filter(([x, , z]) => Math.abs(x) < MIDDLE_METRES && z > depth)
  trunk.forEach(([point], i) => {
    const [x, height, z] = places[i]
    if (z <= depth || !mostly(followed(point), ABOVE_WAIST)) return
    const width = Math.max(...near(places, height, SLICE_METRES).map(([side]) => Math.abs(side)))
    placeOf(point)[2] = depth + (mean(near(line, height, EVENED_METRES), 2) - depth) * (1 - (Math.abs(x) / width) ** ROUND) ** (1 / ROUND)
  })
  for (let round = 0; round < SMOOTHINGS; round++) {
    const moved = trunk.map(([, around]) => middleOf([...around].map(placeOf)))
    trunk.forEach(([point], i) => { Object.assign(placeOf(point), moved[i]) })
  }
}

/** The faces of the suit, and the skin of the head and hands. `followed` gives the joints a point follows. */
export function dress({ points, groups, middle }, followed) {
  const rings = openings(groups[SUIT], points).toSorted((a, b) => mean(a, 0) - mean(b, 0))
  if (rings.length !== 3) throw Error(`The suit has ${rings.length} openings, not a collar and two cuffs`)
  const [right, collar, left] = rings
  const collarEdge = Math.min(...collar.map(([, height]) => height)) - OVERLAP
  const cuffs = SIDES.map(side => {
    const cuff = middleOf(side === 'L' ? left : right)
    const [elbow, wrist] = ['elbow', 'hand'].map(name => middle(`joint-${side.toLowerCase()}-${name}`))
    const down = wrist.map((value, axis) => value - elbow[axis])
    const length = Math.hypot(...down)
    return point => point.reduce((sum, value, axis) => sum + ((value - cuff[axis]) * down[axis]) / length, 0) > -OVERLAP
  })
  const bare = i => points[i][1] > collarEdge || cuffs.some(beyond => beyond(points[i]) && mostly(followed(i), HAND))
  return { skin: groups[SKIN].filter(face => face.every(bare)), suit: groups[SUIT] }
}
