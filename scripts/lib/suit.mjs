// Dresses a body in the suit that comes with the MakeHuman mesh. It runs from the neck to the wrists and the ankles.
import * as THREE from 'three'
import { markers } from './body-names.mjs'
import { from } from './fit-body.mjs'
import { SKIN, vector } from './stand-body.mjs'
import { openings, pieces } from './stitch.mjs'

const SUIT = 'helper-tights'
// In the mesh's own units of a decimetre: how far beyond an edge the skin starts, and how far above the ankle
// joints the suit is cut off.
const SEAM = 0.05
const ANKLE_HEM = 0.35
const OPENINGS = 5
const INNER = ['Pelvis', 'Knee.L', 'Knee.R']
const MIDDLE_METRES = 0.005 // How far from the middle a point still counts as on it.
const SLICE_METRES = 0.03 // Points this close in height are measured together for the width.
const EVENED_METRES = 0.12 // The middle line is evened out over this much height up and down.
/** Each point on the trunk and the thighs moves to the middle of its neighbours this many times. */
const SMOOTHINGS = 3
const TRUNK = /^(Pelvis|Spine|Chest)/
const TRUNK_AND_THIGHS = /^(Pelvis|Spine|Chest|Hip)/
const ABOVE_WAIST = /^(Spine|Chest)/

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

/** The middle of an opening of the suit, and a plane across it that faces away from the suit, with the whole edge behind it. */
function hemOf(edge, placeOf) {
  const places = edge.map(i => vector(placeOf(i)))
  const middle = vector(middleOf(edge.map(placeOf)))
  const spokes = places.map(place => from(middle, place))
  // The edge runs around the opening as seen from inside.
  const away = spokes.reduce((sum, spoke, i) => sum.sub(spoke.clone().cross(spokes[(i + 1) % spokes.length])), new THREE.Vector3()).normalize()
  const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(away, middle)
  plane.constant -= Math.max(...places.map(place => plane.distanceToPoint(place))) + SEAM
  return { middle, plane }
}

/** The piece that holds the lowest face. The floor of the mouth is below a collar too, but is no part of the trunk. */
function trunkOf(faces, placeOf) {
  const height = i => placeOf(faces[i][0])[1]
  const lowest = [...faces.keys()].reduce((low, i) => (height(i) < height(low) ? i : low))
  return new Set(pieces(faces).find(piece => piece.includes(lowest)).map(i => faces[i]))
}

const nearest = (list, place) => list.reduce((best, one) => (one.middle.distanceTo(place) < best.middle.distanceTo(place) ? one : best))

/**
 * The faces of the suit and the skin of the head, hands and feet, and the seams between them as pairs of openings that lie
 * across from each other. The suit of the mesh covers the feet too; it is cut off above them.
 */
export function dress({ points, groups, middle }) {
  const placeOf = i => points[i]
  const bottom = middle(markers['Ankle.L'])[1] + ANKLE_HEM
  const suit = groups[SUIT].filter(face => face.every(i => points[i][1] > bottom))
  const hems = openings(suit).map(edge => ({ edge, ...hemOf(edge, placeOf) }))
  // Each point of the skin belongs to the nearest opening, and is bare when it lies beyond it. What is nearer to a part in
  // the middle of the suit is covered.
  const inner = INNER.map(name => ({ middle: vector(middle(markers[name])) }))
  const bare = i => {
    const place = vector(points[i])
    return nearest([...hems, ...inner], place).plane?.distanceToPoint(place) > 0
  }
  const covered = trunkOf(groups[SKIN].filter(face => !face.every(bare)), placeOf)
  const skin = groups[SKIN].filter(face => !covered.has(face))
  const cuts = openings(skin).map(edge => ({ edge, middle: vector(middleOf(edge.map(placeOf))) }))
  if (hems.length !== OPENINGS || cuts.length !== OPENINGS) throw Error(`A suit has a collar, two cuffs and two hems, not ${hems.length} openings to ${cuts.length} of the skin`)
  return { skin, suit, seams: hems.map(hem => [hem.edge, nearest(cuts, hem.middle).edge]) }
}
