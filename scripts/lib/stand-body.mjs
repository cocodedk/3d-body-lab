// Sets the MakeHuman mesh on the floor in metres, with the joints it marks.
import * as THREE from 'three'
import { markers } from './body-names.mjs'
import { meshOf } from './body-source.mjs'

export const SKIN = 'body'
const NEUTRAL_METRES = 1.76
// Which points count as hips: about as high as the hip joints, and nearer the middle than the raised arms.
const HIP_BAND_METRES = 0.06
const HIP_REACH_METRES = 0.3

export const vector = numbers => new THREE.Vector3(...numbers)
const box = ({ points, groups }) => new THREE.Box3().setFromPoints(groups[SKIN].flat().map(i => vector(points[i])))

/** The neutral mesh is made as tall as our neutral body. The other bodies keep that scale, and so their own height. */
const metresPerUnit = NEUTRAL_METRES / box(await meshOf('neutral')).getSize(new THREE.Vector3()).y

/** Where every point and joint is and how wide the hips are to one side, with the soles on the floor and the pelvis over the origin, and how tall it is. */
export function placed(mesh) {
  const { min, max } = box(mesh)
  const start = new THREE.Vector3(0, min.y, mesh.middle(markers.Pelvis)[2])
  const metres = numbers => vector(numbers).sub(start).multiplyScalar(metresPerUnit)
  const joints = Object.fromEntries(Object.entries(markers).map(([ours, theirs]) => [ours, metres(mesh.middle(theirs))]))
  const hips = mesh.points.map(metres).filter(({ x, y }) => Math.abs(y - joints['Hip.L'].y) < HIP_BAND_METRES && x < HIP_REACH_METRES)
  joints.hipWidth = Math.max(...hips.map(({ x }) => x))
  return { at: i => metres(mesh.points[i]), joints, crown: (max.y - min.y) * metresPerUnit }
}
