// Sizes our neutral skeleton to another body: every bone keeps its direction and takes the length it has in that body's mesh.
import * as THREE from 'three'
import { fingers, toes } from './body-names.mjs'
import { headStretch } from './fit-body.mjs'

const vector = (x, y, z) => new THREE.Vector3(x, y, z)
const flat = v => vector(v.x, 0, v.z)
const TRUNK = ['Spine', 'Chest', 'Neck']

const joint = ({ joints }, name) => joints[name] ?? joints[`${name}.L`]

/** Each joint of a hand or foot with the joint before it. */
const chains = (digits, root) => digits.map(([name], i) => [name, name.endsWith('1') ? root : digits[i - 1][0]]).filter(([name]) => !name.endsWith('Tip'))

/**
 * `ours` holds the neutral offsets of the trunk and the left side. `neutral` and `body` are the two meshes, placed.
 * What our skeleton does its own way, such as hips that stand closer together, it then does in every body.
 */
export function sizedOffsets(ours, neutral, body) {
  const bone = (mesh, from, to) => joint(mesh, to).clone().sub(joint(mesh, from))
  const times = (from, to) => bone(body, from, to).length() / bone(neutral, from, to).length()
  const flatTimes = (from, to) => flat(bone(body, from, to)).length() / flat(bone(neutral, from, to)).length()
  const outward = name => joint(body, name).x / joint(neutral, name).x
  const trunk = times('Pelvis', 'Neck')
  const sole = joint(body, 'Ankle').y / joint(neutral, 'Ankle').y

  const scales = { Shoulder: vector(outward('Shoulder'), trunk, trunk), Hip: vector(outward('Hip'), trunk, trunk) }
  const even = (name, scale) => { scales[name] = vector(scale, scale, scale) }
  for (const name of TRUNK) even(name, trunk)
  for (const [name, before] of [['Head', 'Neck'], ['Elbow', 'Shoulder'], ['Wrist', 'Elbow'], ['Knee', 'Hip'], ['Ankle', 'Knee'], ...chains(fingers, 'Wrist')]) even(name, times(before, name))
  // Heights in the foot all follow the ankle's, so the sole stays on the floor.
  for (const [name, before] of chains(toes, 'Ankle')) scales[name] = vector(flatTimes(before, name), sole, flatTimes(before, name))

  const sized = Object.fromEntries(Object.entries(scales).map(([name, scale]) => [name, ours[name].clone().multiply(scale)]))
  const ankleHeight = ours.Pelvis.y + ours.Hip.y + ours.Knee.y + ours.Ankle.y
  sized.Pelvis = vector(0, ankleHeight * sole - sized.Hip.y - sized.Knee.y - sized.Ankle.y, 0)
  // The eyes sit where the head carries them.
  const head = [...TRUNK, 'Head'].reduce((place, name) => place.add(sized[name]), sized.Pelvis.clone())
  sized.Eye = bone(body, 'Head', 'Eye').multiply(vector(1, headStretch(body.joints, { Head: head }, body.crown), 1))
  return sized
}
