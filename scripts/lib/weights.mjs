// Which joints each point of the skin follows, and in what shares.
import * as THREE from 'three'
import { follows, SIDES } from './body-names.mjs'
import { edgesOf } from './stitch.mjs'

export const MOST_JOINTS = 4
export const WHOLE = 255 // The shares of a point are whole numbers that add up to exactly this.
/** Each point takes half of its shares from its neighbours this many times. More would round off the joints. */
const EVENINGS = 3
/** How often the skin of the neck then evens out how it follows the chest, the neck and the head. A turn of the head takes each
 * point around the neck by its share of it, so a point with more than the next one at its height overtakes it (#59). In the girl
 * 100 times leave the head short of the full turn, and 250 press the skin of her chest together. */
const NECK_EVENINGS = 175
const NECK = 'Neck'
const NECK_CHAIN = ['Chest', NECK, 'Head']
// Measured outward from the shoulder joint: where the upper arm starts to pull, and where it pulls in full.
const SHOULDER_BLEND_METRES = [-0.03, 0.08]
const HALFWAY_SHARE = 0.4 // Chosen by eye, with an arm raised to 90 and to 130 degrees.

const addTo = (map, key, value) => map.set(key, (map.get(key) ?? 0) + value)

/** For every point, how much of it follows each joint of ours. */
export function shares(weights, at, joints) {
  const all = new Map()
  const add = (point, joint, share) => {
    if (!all.has(point)) all.set(point, new Map())
    addTo(all.get(point), joint, share)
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
    addTo(own, `Collar.${side}`, share - kept)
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
  for (const [joint, share] of own) addTo(out, joint.startsWith('Collar') ? 'Chest' : joint, share)
  return out
}

/**
 * Part of what chest and upper arm hold in common follows a bone that takes half the turn. The average of two places that
 * far apart lies close to the joint, so a raised arm would be thin there. With all of it, the armpit would hang down.
 */
function halfway(own) {
  for (const side of SIDES) {
    const [chest = 0, arm = 0] = [own.get('Chest'), own.get(`Shoulder.${side}`)]
    const common = Math.min(chest, arm) * HALFWAY_SHARE
    if (!common) continue
    own.set('Chest', chest - common)
    own.set(`Shoulder.${side}`, arm - common)
    own.set(`ShoulderMiddle.${side}`, common * 2)
  }
  return own
}

/** At most four joints, in whole shares that add up to WHOLE. What rounding leaves over goes to the largest. */
export function rounded(own) {
  const top = [...halfway(withoutCollar(own))].filter(([, share]) => share > 0).toSorted((a, b) => b[1] - a[1]).slice(0, MOST_JOINTS)
  const sum = top.reduce((total, [, share]) => total + share, 0)
  const whole = top.map(([joint, share]) => [joint, Math.round((share / sum) * WHOLE)])
  whole[0][1] += WHOLE - whole.reduce((total, [, share]) => total + share, 0)
  return whole.filter(([, share]) => share > 0)
}

/**
 * Evens out shares that jump from one point to the next: skin whose points follow different bones crosses itself in a bend.
 * `twins` has the mirrored partner of each point, or undefined.
 */
export function evened(owns, triangles, twins) {
  const beside = Map.groupBy(edgesOf(triangles), ([start]) => start)
  /** A point's own shares and the middle of its neighbours', half each. */
  const withNeighbours = (own, point, now) => {
    const out = new Map([...own].map(([joint, share]) => [joint, share / 2]))
    const around = beside.get(point)
    for (const [, next] of around) for (const [joint, share] of now[next]) addTo(out, joint, share / around.length / 2)
    return out
  }
  let now = owns
  for (let round = 0; round < EVENINGS; round++) now = now.map((own, point) => withNeighbours(own, point, now))
  return neckEvened(now, withNeighbours, twins)
}

/** What a point follows of the chest, the neck and the head together. */
const chainOf = own => NECK_CHAIN.reduce((sum, joint) => sum + (own.get(joint) ?? 0), 0)

/** The same point with the three in the shares of `like`. What it follows beside them stays as it is. */
function withChain(own, like) {
  const [had, got] = [chainOf(own), chainOf(like)]
  const out = new Map(own)
  for (const joint of NECK_CHAIN) out.set(joint, (like.get(joint) ?? 0) * had / got)
  return out
}

/** Only a share that the file keeps makes a point skin of the neck. */
function neckEvened(owns, withNeighbours, twins) {
  const onNeck = owns.map(own => rounded(own).some(([joint]) => joint === NECK))
  let now = owns
  for (let round = 0; round < NECK_EVENINGS; round++) now = now.map((own, point) => (onNeck[point] ? withChain(own, withNeighbours(own, point, now)) : own))
  // The collar of a suit is not the same on both sides, and that would reach the shoulders: left and right get the same,
  // but for the few points at the collar that have no partner.
  return now.map((own, point) => {
    const twin = now[twins[point]]
    if (!onNeck[point] || !onNeck[twins[point]]) return own
    return withChain(own, new Map(NECK_CHAIN.map(joint => [joint, (own.get(joint) ?? 0) + (twin.get(joint) ?? 0)])))
  })
}
