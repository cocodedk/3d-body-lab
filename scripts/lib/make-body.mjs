// The body we use, made from the MakeHuman mesh: which joints each point follows, and where it stands on our joints.
import * as THREE from 'three'
import { SIDES } from './body-names.mjs'
import { carriers } from './fit-body.mjs'
import { EYE_PARTS, globe } from './globe.mjs'
import { placed, SKIN, vector } from './stand-body.mjs'
import { bands, distance } from './stitch.mjs'
import { dress, plain } from './suit.mjs'
import { unfold } from './unfold.mjs'
import { untangle } from './untangle.mjs'
import { evened, MOST_JOINTS, rounded, shares, WHOLE } from './weights.mjs'

/** Spine and chest sit at other heights in the mesh, so their places there are found between its pelvis and neck. */
function addTrunk(theirs, ours) {
  for (const name of ['Spine', 'Chest']) {
    const share = (ours[name].y - ours.Pelvis.y) / (ours.Neck.y - ours.Pelvis.y)
    theirs[name] = theirs.Pelvis.clone().lerp(theirs.Neck, share)
  }
}

/** The line each elbow turns about: seen in the mesh from its bent arm, and from left to right in ours. */
const bentHinge = (joints, side) => new THREE.Vector3().crossVectors(
  joints[`Elbow.${side}`].clone().sub(joints[`Shoulder.${side}`]), joints[`Wrist.${side}`].clone().sub(joints[`Elbow.${side}`]))
const HINGE = new THREE.Vector3(-1, 0, 0)

const LEG_METRES = 0.012 // Skin of a leg nearer to the middle than this moves outward, but never nearer than the gap.
const LEG_GAP_METRES = 0.004

const fill = list => [...list, ...Array(MOST_JOINTS - list.length).fill(0)]

/** Leaves some air between the legs below the hips. Thighs that touch in neutral would block every movement of a leg. */
function legsApart(points, placeOf, before, hips) {
  const room = LEG_METRES - LEG_GAP_METRES
  for (const point of points) {
    const side = Math.sign(before[point][0])
    const place = placeOf(point)
    const out = place[0] * side
    if (!side || place[1] > hips || out > LEG_METRES) continue
    place[0] = side * (LEG_GAP_METRES + room * Math.exp((out - LEG_METRES) / room))
  }
}

/** Two triangles for each face, along its shorter diagonal: a long one would stretch across the crease of a bend. */
const split = (faces, points) => faces.flatMap(([a, b, c, d]) =>
  (distance(points[b], points[d]) < distance(points[a], points[c]) ? [[a, b, d], [b, c, d]] : [[a, b, c], [a, c, d]]))

/**
 * The surface of one body on its own joints. With `suited`, it wears the suit and has no skin under it. The pattern is the
 * mesh the triangles are cut on: bodies that share one also share the order of their triangles.
 */
export function makeBody({ mesh, weights, joints, suited, pattern }) {
  const numbers = new Map(joints.map(({ joint }, i) => [joint, i]))
  const ours = Object.fromEntries(joints.map(({ joint, place }) => [joint, vector(place)]))
  const { at, joints: theirs, crown } = placed(mesh)
  addTrunk(theirs, ours)
  theirs.hinge = Object.fromEntries(SIDES.map(side => [side, bentHinge(theirs, side)]))
  ours.hinge = Object.fromEntries(SIDES.map(side => [side, HINGE]))
  const carry = carriers(theirs, ours, crown)
  const following = shares(weights, at, theirs)

  const points = []
  const places = new Map()
  const add = (point, own) => {
    const place = new THREE.Vector3()
    const total = [...own.values()].reduce((sum, share) => sum + share, 0)
    for (const [joint, share] of own) place.addScaledVector(at(point).applyMatrix4(carry[joint]), share / total)
    places.set(point, points.push({ place: place.toArray(), own }) - 1)
  }
  const cover = suited ? dress(pattern) : { skin: mesh.groups[SKIN], suit: [], seams: [] }
  const triangles = [cover.skin, cover.suit].map(faces => split(faces, pattern.points))
  for (const point of [...new Set(triangles.flat(2))].toSorted((a, b) => a - b)) add(point, following.get(point))
  const placeOf = point => points[places.get(point)].place
  legsApart(places.keys(), placeOf, mesh.points, ours['Hip.L'].y)
  if (suited) plain(cover.suit, placeOf, point => following.get(point))
  triangles[0].push(...bands(cover.seams, point => pattern.points[point]))
  const [skin, suit] = triangles.map(part => part.map(triangle => triangle.map(point => places.get(point))))
  const standing = points.map(({ place }) => place)
  const before = [...places.keys()].map(point => mesh.points[point])
  const outside = [...skin, ...suit]
  untangle(standing, outside, before)
  unfold(standing, outside)
  // Smoothing can press skin together again. The audit makes sure that this leaves no new fold.
  untangle(standing, outside, before)
  evened(points.map(({ own }) => own), outside).forEach((own, i) => {
    const pulls = rounded(own)
    points[i] = { place: points[i].place, bones: fill(pulls.map(([joint]) => numbers.get(joint))), weights: fill(pulls.map(([, share]) => share)) }
  })

  const eyes = Object.fromEntries(EYE_PARTS.map(part => [part, []]))
  for (const side of SIDES) {
    const eye = ours[`Eye.${side}`]
    const { points: ball, parts } = globe(eye.toArray(), ours[`EyeFront.${side}`].distanceTo(eye))
    const first = points.length
    for (const place of ball) points.push({ place, bones: fill([numbers.get(`Eye.${side}`)]), weights: fill([WHOLE]) })
    for (const part of EYE_PARTS) eyes[part].push(...parts[part].map(triangle => triangle.map(point => first + point)))
  }
  return { points, parts: [skin, ...EYE_PARTS.map(part => eyes[part]), suit] }
}
