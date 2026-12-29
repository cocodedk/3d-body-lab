// The body we use, made from the MakeHuman mesh: which joints each point follows, and where it stands on our joints.
import * as THREE from 'three'
import { follows, markers, SIDES } from './body-names.mjs'
import { carriers } from './fit-body.mjs'

const METRES_PER_UNIT = 0.1059 // The mesh is then as tall as our neutral body.
const MOST_JOINTS = 4
const WHOLE = 255 // The shares of a point are whole numbers that add up to exactly this.
const SKIN = 'body'
// Measured outward from the shoulder joint: where the upper arm starts to pull, and where it pulls in full.
const SHOULDER_BLEND_METRES = [-0.03, 0.08]

const vector = numbers => new THREE.Vector3(...numbers)

/** The mesh in metres, standing on the floor with its pelvis over the origin. */
function placed({ points, groups, middle }) {
  const used = groups[SKIN].flat()
  const heights = used.map(i => points[i][1])
  const [low, high] = [heights.reduce((a, b) => Math.min(a, b)), heights.reduce((a, b) => Math.max(a, b))]
  const start = new THREE.Vector3(0, low, middle(markers.Pelvis)[2])
  const metres = numbers => vector(numbers).sub(start).multiplyScalar(METRES_PER_UNIT)
  const joints = Object.fromEntries(Object.entries(markers).map(([ours, theirs]) => [ours, metres(middle(theirs))]))
  return { at: i => metres(points[i]), joints: { ...joints, crown: (high - low) * METRES_PER_UNIT } }
}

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

/** For every point, how much of it follows each joint of ours. */
function shares(weights, at, joints) {
  const all = new Map()
  const add = (point, joint, share) => {
    const own = all.get(point) ?? new Map()
    all.set(point, own.set(joint, (own.get(joint) ?? 0) + share))
  }
  for (const [name, list] of Object.entries(weights)) {
    const ours = follows(name)
    for (const [point, share] of list) for (const joint of ours) add(point, joint, share / ours.length)
  }
  // The mesh lets the upper arm pull as far in as the neck, which squares the shoulders once the arm hangs down.
  for (const [point, own] of all) for (const side of SIDES) {
    const share = own.get(`Shoulder.${side}`)
    if (!share) continue
    const outward = (at(point).x - joints[`Shoulder.${side}`].x) * Math.sign(joints[`Shoulder.${side}`].x)
    const kept = share * THREE.MathUtils.smoothstep(outward, ...SHOULDER_BLEND_METRES)
    own.set(`Shoulder.${side}`, kept)
    own.set(`Collar.${side}`, (own.get(`Collar.${side}`) ?? 0) + share - kept)
  }
  // The twist of the forearm grows evenly from elbow to wrist, over two helper bones.
  for (const [point, own] of all) for (const side of SIDES) {
    const share = own.get(`Elbow.${side}`)
    if (!share) continue
    const [elbow, wrist] = [joints[`Elbow.${side}`], joints[`Wrist.${side}`]]
    const down = 2 * new THREE.Line3(elbow, wrist).closestPointToPointParameter(at(point), true)
    own.delete(`Elbow.${side}`)
    if (down < 1) { own.set(`Elbow.${side}`, share * (1 - down)); own.set(`ForearmMiddle.${side}`, share * down) }
    else { own.set(`ForearmMiddle.${side}`, share * (2 - down)); own.set(`ForearmEnd.${side}`, share * (down - 1)) }
  }
  return all
}

/** What followed the collar while fitting follows the chest from then on. */
function withoutCollar(own) {
  const out = new Map()
  for (const [joint, share] of own) {
    const kept = joint.startsWith('Collar') ? 'Chest' : joint
    out.set(kept, (out.get(kept) ?? 0) + share)
  }
  return out
}

/** At most four joints, in whole shares that add up to WHOLE. What rounding leaves over goes to the largest. */
function rounded(own) {
  const top = [...withoutCollar(own)].filter(([, share]) => share > 0).toSorted((a, b) => b[1] - a[1]).slice(0, MOST_JOINTS)
  const sum = top.reduce((total, [, share]) => total + share, 0)
  const whole = top.map(([joint, share]) => [joint, Math.round((share / sum) * WHOLE)])
  whole[0][1] += WHOLE - whole.reduce((total, [, share]) => total + share, 0)
  return whole.filter(([, share]) => share > 0)
}

const fill = list => [...list, ...Array(MOST_JOINTS - list.length).fill(0)]
const split = faces => faces.flatMap(([a, b, c, d]) => [a, b, c, a, c, d])

export function makeBody(mesh, weights, joints) {
  const numbers = new Map(joints.map(({ joint }, i) => [joint, i]))
  const ours = Object.fromEntries(joints.map(({ joint, place }) => [joint, vector(place)]))
  const { at, joints: theirs } = placed(mesh)
  addTrunk(theirs, ours)
  theirs.hinge = Object.fromEntries(SIDES.map(side => [side, bentHinge(theirs, side)]))
  ours.hinge = Object.fromEntries(SIDES.map(side => [side, HINGE]))
  const carry = carriers(theirs, ours)
  const following = shares(weights, at, theirs)

  const points = []
  const places = new Map()
  const add = (point, own) => {
    const place = new THREE.Vector3()
    const total = [...own.values()].reduce((sum, share) => sum + share, 0)
    for (const [joint, share] of own) place.addScaledVector(at(point).applyMatrix4(carry[joint]), share / total)
    const pulls = rounded(own)
    places.set(point, points.push({
      place: place.toArray(), bones: fill(pulls.map(([joint]) => numbers.get(joint))), weights: fill(pulls.map(([, share]) => share)),
    }) - 1)
  }
  const skin = split(mesh.groups[SKIN])
  for (const point of [...new Set(skin)].toSorted((a, b) => a - b)) add(point, following.get(point))
  const eyes = SIDES.flatMap(side => {
    const corners = split(mesh.groups[`helper-${side.toLowerCase()}-eye`])
    for (const point of new Set(corners)) add(point, new Map([[`Eye.${side}`, 1]]))
    return corners
  })
  return { points, skin: skin.map(i => places.get(i)), eyes: eyes.map(i => places.get(i)) }
}
