// Dresses a body in the suit that comes with the MakeHuman mesh. It runs from the neck to the wrists and over the feet.
import * as THREE from 'three'
import { markers } from './body-names.mjs'
import { from } from './fit-body.mjs'
import { SKIN, vector } from './stand-body.mjs'
import { openings } from './stitch.mjs'

const SUIT = 'helper-tights'
const SEAM = 0.05 // How far beyond the collar and the cuffs the skin starts, in the mesh's own units of a decimetre.
const MIDDLE_METRES = 0.005 // How far from the middle a point still counts as on it.
const SLICE_METRES = 0.03 // Points this close in height are measured together for the width.
const EVENED_METRES = 0.12 // The middle line is evened out over this much height up and down.
/** Each point on the trunk and the thighs moves to the middle of its neighbours this many times. */
const SMOOTHINGS = 3
const TRUNK = /^(Pelvis|Spine|Chest)/
const TRUNK_AND_THIGHS = /^(Pelvis|Spine|Chest|Hip)/
const ABOVE_WAIST = /^(Spine|Chest)/
const ARM = /^(Shoulder|Elbow|Forearm|Wrist|Thumb|Index|Middle|Ring|Little)/
const HAND = /^(Forearm|Wrist|Thumb|Index|Middle|Ring|Little)/

const mean = (list, axis) => list.reduce((sum, point) => sum + point[axis], 0) / list.length
const near = (list, height, reach) => list.filter(([, other]) => Math.abs(other - height) < reach)
const middleOf = list => [0, 1, 2].map(axis => mean(list, axis))

/** Whether a point follows the wanted joints more than all others. What it follows does not always add up to one. */
const mostly = (joints, wanted) => [...joints].reduce((sum, [joint, value]) => sum + (wanted.test(joint) ? value : -value), 0) > 0

/**
 * Smooths the trunk and the thighs of the suit. Above the waist it gets the front of a tailor's dummy: at
 * every height half an ellipse from side to side, as deep as the middle of the body is around there. No shape of a body
 * shows through.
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
    placeOf(point)[2] = depth + (mean(near(line, height, EVENED_METRES), 2) - depth) * Math.sqrt(1 - (x / width) ** 2)
  })
  const smoothed = [...beside].filter(([point]) => mostly(followed(point), TRUNK_AND_THIGHS))
  for (let round = 0; round < SMOOTHINGS; round++) {
    const moved = smoothed.map(([, around]) => middleOf([...around].map(placeOf)))
    smoothed.forEach(([point], i) => { Object.assign(placeOf(point), moved[i]) })
  }
}

/** A plane through an opening of the suit, facing `toward`, moved out until the whole edge lies behind it. */
function edgePlane(places, toward) {
  const middle = vector(middleOf(places))
  const facing = places.reduce((sum, place, i) => sum.add(vector(place).sub(middle).cross(vector(places[(i + 1) % places.length]).sub(middle))), new THREE.Vector3()).normalize()
  const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(facing.multiplyScalar(Math.sign(facing.dot(toward))), middle)
  plane.constant -= Math.max(...places.map(place => plane.distanceToPoint(vector(place)))) + SEAM
  return plane
}

/** The faces that hang together with the lowest one. The floor of the mouth is below a collar too, but is no part of the trunk. */
function trunkOf(faces, placeOf) {
  const around = Map.groupBy(faces.flatMap(face => face.map(point => ({ point, face }))), ({ point }) => point)
  const waiting = [faces.reduce((low, face) => (placeOf(face[0])[1] < placeOf(low[0])[1] ? face : low))]
  const found = new Set(waiting)
  while (waiting.length) for (const point of waiting.pop()) for (const { face } of around.get(point)) if (!found.has(face)) {
    found.add(face)
    waiting.push(face)
  }
  return found
}

const fromRight = placeOf => (a, b) => mean(a.map(placeOf), 0) - mean(b.map(placeOf), 0)

/**
 * The faces of the suit and the skin of the head and hands, and the seams between them as pairs of openings that lie
 * across from each other. `followed` gives the joints a point follows.
 */
export function dress({ points, groups, middle }, followed) {
  const placeOf = i => points[i]
  const edges = openings(groups[SUIT]).toSorted(fromRight(placeOf))
  const arm = side => from(...['Elbow', 'Wrist'].map(name => vector(middle(markers[`${name}.${side}`]))))
  const [right, collar, left] = [arm('R'), new THREE.Vector3(0, 1, 0), arm('L')].map((toward, i) => edgePlane(edges[i].map(placeOf), toward))
  const past = (plane, i) => plane.distanceToPoint(vector(points[i])) > 0
  const bare = i => (mostly(followed(i), ARM) ? mostly(followed(i), HAND) && [left, right].some(cuff => past(cuff, i)) : past(collar, i))
  const covered = trunkOf(groups[SKIN].filter(face => !face.every(bare)), placeOf)
  const skin = groups[SKIN].filter(face => !covered.has(face))
  const cuts = openings(skin).toSorted(fromRight(placeOf))
  if (edges.length !== 3 || cuts.length !== 3) throw Error(`A suit has a collar and two cuffs, not ${edges.length} openings to ${cuts.length} of the skin`)
  return { skin, suit: groups[SUIT], seams: edges.map((edge, i) => [edge, cuts[i]]) }
}
