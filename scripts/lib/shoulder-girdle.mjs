// How the shoulder blade goes along with a raised arm. The joints of our bodies have none for it.
import { Quaternion, Vector3 } from 'three'

/** The arm goes up so far alone. Above that the blade turns along by this share of the way. */
const ALONE = Math.PI / 6
const SHARE = 0.4
/** An arm that goes less far out from the line up and down than this, as a share of its length, goes less far back too. */
const LEVEL = 0.9
const DOWN = new Vector3(0, -1, 0)
/** The bone that goes along. In assets/bones-map.json it follows the chest, by which it is fitted. */
const BLADE = 'Left scapula'

/**
 * Gives, for a pose, `moved` with one more joint, `blade`. The blade turns about its `hinge`, where it meets the outer end of the
 * collarbone, with its lower tip outward. In a real body the whole shoulder rises with the arm. Our shoulder joint stays where it is,
 * and so does the collarbone. `rest` has the places at rest of the `hinge`, the `shoulder`, the `elbow` and the `middle` of the blade.
 */
export function girdle({ rest: { shoulder, elbow, hinge, middle }, chest, upperArm, blade }) {
  const hanging = elbow.clone().sub(shoulder).normalize()
  const axis = new Vector3().crossVectors(DOWN, shoulder.clone().sub(middle).setY(0)).normalize()
  return moved => {
    const trunk = moved(chest)
    const way = hanging.clone().applyQuaternion(trunk.turn.clone().invert().multiply(moved(upperArm).turn))
    // An arm that goes straight back takes no blade along. One that points up hardly goes back, however it is tipped.
    const ahead = 1 + Math.min(0, way.z / Math.max(LEVEL, Math.hypot(way.x, way.z)))
    const own = new Quaternion().setFromAxisAngle(axis, Math.max(0, way.angleTo(hanging) - ALONE) * SHARE * ahead)
    const onBlade = { turn: trunk.turn.clone().multiply(own), place: point => trunk.place(point.clone().sub(hinge).applyQuaternion(own).add(hinge)) }
    return joint => (joint === blade ? onBlade : moved(joint))
  }
}

/**
 * What `girdle` needs of a body, `setup`, with its joint after all of ours, and `jointFor`, the joint a fitted bone follows in a pose.
 * `joints` are the places at rest by their names, in the order of the skeleton, and `moves` those of the fitted bones.
 */
export function girdleOf({ fitted, meshes, landmarks }, { joints, moves }) {
  const names = Object.keys(joints)
  const blade = names.length
  const { file } = fitted.find(({ name }) => name === BLADE)
  const points = meshes.get(file).points.map(moves.get(file))
  return {
    jointFor: ({ name, follows }) => (name === BLADE ? blade : names.indexOf(follows)),
    setup: {
      rest: {
        shoulder: joints['Shoulder.L'], elbow: joints['Elbow.L'], hinge: moves.get(file)(landmarks['AcromialEnd.L']),
        middle: points.reduce((sum, point) => sum.add(point), new Vector3()).divideScalar(points.length),
      },
      chest: names.indexOf('Chest'), upperArm: names.indexOf('Shoulder.L'), blade,
    },
  }
}
