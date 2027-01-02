// How the shoulder blade and the collarbone go along with a raised arm. The joints of our bodies have none for them.
import { Quaternion, Vector3 } from 'three'

/** The arm goes up so far alone. Above that the blade turns along by this share of the way. */
const ALONE = Math.PI / 6
const SHARE = 0.4
/** An arm that goes less far out from the line up and down than this, as a share of its length, goes less far back too. */
const LEVEL = 0.9
const DOWN = new Vector3(0, -1, 0)
/** The bones that go along. In assets/bones-map.json they follow the chest, by which they are fitted. */
const [BLADE, COLLAR] = ['Left scapula', 'Left clavicle']

const about = (centre, turn) => place => place.clone().sub(centre).applyQuaternion(turn).add(centre)

/**
 * Gives, for a pose, `moved` with two more joints, `blade` and `collar`. The blade turns about the shoulder, its lower tip outward, and
 * the collarbone points to where that takes its outer end. `rest` has the places at rest of the `shoulder`, the `elbow`, the two ends
 * of the collarbone, `inner` and `outer`, and the `middle` of the blade. The arm stays where it is.
 */
export function girdle({ rest: { shoulder, elbow, inner, outer, middle }, chest, upperArm, blade, collar }) {
  const hanging = elbow.clone().sub(shoulder).normalize()
  const axis = new Vector3().crossVectors(DOWN, shoulder.clone().sub(middle).setY(0)).normalize()
  return moved => {
    const trunk = moved(chest)
    const way = hanging.clone().applyQuaternion(trunk.turn.clone().invert().multiply(moved(upperArm).turn))
    // An arm that goes straight back takes no blade along. One that points up hardly goes back, however it is tipped.
    const ahead = 1 + Math.min(0, way.z / Math.max(LEVEL, Math.hypot(way.x, way.z)))
    const turn = new Quaternion().setFromAxisAngle(axis, Math.max(0, way.angleTo(hanging) - ALONE) * SHARE * ahead)
    const toOuter = [outer, about(shoulder, turn)(outer)].map(end => end.clone().sub(inner).normalize())
    const within = (centre, own) => ({ turn: trunk.turn.clone().multiply(own), place: point => trunk.place(about(centre, own)(point)) })
    const more = new Map([[blade, within(shoulder, turn)], [collar, within(inner, new Quaternion().setFromUnitVectors(...toOuter))]])
    return joint => more.get(joint) ?? moved(joint)
  }
}

/**
 * What `girdle` needs of a body, `setup`, with the two joints after all of ours, and `jointFor`, the joint a fitted bone follows in a
 * pose. `joints` are the places at rest by their names, in the order of the skeleton, and `moves` those of the fitted bones.
 */
export function girdleOf({ fitted, meshes, landmarks }, { joints, moves }) {
  const names = Object.keys(joints)
  const own = { [BLADE]: names.length, [COLLAR]: names.length + 1 }
  const fileOf = wanted => fitted.find(({ name }) => name === wanted).file
  const [onBlade, onCollar] = [BLADE, COLLAR].map(name => moves.get(fileOf(name)))
  const blade = meshes.get(fileOf(BLADE)).points.map(onBlade)
  return {
    jointFor: ({ name, follows }) => own[name] ?? names.indexOf(follows),
    setup: {
      rest: {
        shoulder: joints['Shoulder.L'], elbow: joints['Elbow.L'], inner: onCollar(landmarks['SternalEnd.L']), outer: onCollar(landmarks['AcromialEnd.L']),
        middle: blade.reduce((sum, point) => sum.add(point), new Vector3()).divideScalar(blade.length),
      },
      chest: names.indexOf('Chest'), upperArm: names.indexOf('Shoulder.L'), blade: own[BLADE], collar: own[COLLAR],
    },
  }
}
