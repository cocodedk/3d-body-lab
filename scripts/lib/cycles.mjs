// The exchange cycles of docs/verification.md: what a case starts from, and what is turned in the other program each time.
//
// `turns` are worked out by hand from the way a body stands: arms and legs hang down, it faces +Z, its left is +X. They do not
// use the studio's own axes. `movements` is the same in the studio.
import { Quaternion, Vector3 } from 'three'

const about = (x, y, z) => degrees => new Quaternion().setFromAxisAngle(new Vector3(x, y, z), degrees * Math.PI / 180)
/** The way an arm or a leg swings forward, and the way an eye lifts. */
const FORWARD = about(-1, 0, 0)
const TO_THE_LEFT = about(0, 1, 0)
/** A left hand hangs with its palm toward the thigh, so its fingers bend toward the middle of the body. */
const INTO_THE_LEFT_PALM = about(0, 0, -1)

const bend = (motion, joint, turn) => degrees => ({ movements: { [motion]: degrees }, turns: { [joint]: turn(degrees).toArray() } })
const eye = (side, yaw, up) => ({
  movements: { [`eye-side${side}`]: side === '.L' ? yaw : -yaw, [`eye-lift${side}`]: up },
  turns: { [`Eye${side}`]: TO_THE_LEFT(yaw).multiply(FORWARD(up)).toArray() },
  native: { [`eye${side}`]: [yaw, up] },
})
const both = (one, other) => ({ movements: { ...one.movements, ...other.movements }, turns: { ...one.turns, ...other.turns }, native: { ...one.native, ...other.native } })

const BENT = { 'elbow-bend.R': 73, 'knee-bend.L': -60, 'wrist-side.L': 12, 'forearm-turn.R': 20 }
/** Halfway from the usual measurement to the largest, and hair of 10 cm. */
const SHAPED = { 'forearm-length.L': 0.33, 'hip-width': 0.198, 'foot-size.L': 1.1, 'foot-size.R': 1.1, 'body-mass': 0.9, muscle: 1.1, 'hair-length': 0.1 }

/** 7 cm to the left, 3 cm up and 35 cm ahead of the middle between the eyes, as the head is turned. */
function offCentre(editor) {
  const frames = editor.frames()
  const [head, left, right] = ['Head', 'Eye.L', 'Eye.R'].map(joint => frames[editor.bones.findIndex(bone => bone.joint === joint)])
  const middle = new Vector3(...left).add(new Vector3(...right)).multiplyScalar(0.5)
  return new Vector3(0.07, 0.03, 0.35).applyQuaternion(new Quaternion(...head.slice(3))).add(middle).toArray()
}

export const cases = [
  { name: 'Neutral', start: {}, cycles: [45, 0, 45].map(bend('elbow-bend.L', 'Elbow.L', FORWARD)) },
  { name: 'Bent', start: BENT, cycles: [95, 73, 95].map(bend('elbow-bend.R', 'Elbow.R', FORWARD)) },
  { name: 'Shaped', shape: SHAPED, start: BENT, cycles: [60, 0, 60].map(bend('elbow-bend.L', 'Elbow.L', FORWARD)) },
  { name: 'Digits', extended: true, start: { 'index-tip-bend.L': 40, 'big-toe-tip-bend.R': 45 }, cycles: [0, 40, 0].map(bend('index-tip-bend.L', 'Index3.L', INTO_THE_LEFT_PALM)) },
  { name: 'Raised arm', start: {}, cycles: [145, 0, 145].map(bend('shoulder-lift.R', 'Shoulder.R', FORWARD)) },
  { name: 'Raised thigh', start: {}, cycles: [90, 0, 90].map(bend('hip-lift.L', 'Hip.L', FORWARD)) },
  { name: 'Eyes', extended: true, start: { 'neck-turn': 40, 'neck-side': 10 }, look: offCentre, cycles: [eye('.L', 12, 0), eye('.R', -8, 4), both(eye('.L', 0, 0), eye('.R', 0, 0))] },
]

/** The same edits, made in the studio, for a character from Blender: `stands` and `native` say it in the words of
 * probes/blender_native.py, `movements` in those of the studio. */
const edit = (motion, name) => degrees => ({ movements: { [motion]: degrees }, native: { [name]: degrees } })
const LEGS = { 'knee.L': 5, 'knee.R': 5 }
const BENT_BY_HAND = { ...LEGS, 'elbow.R': 73, 'knee.L': 60, 'wrist.L': 12, 'forearm-turn.R': 20 }

export const natives = [
  { name: 'Neutral', stands: LEGS, cycles: [45, 0, 45].map(edit('elbow-bend.L', 'elbow.L')) },
  { name: 'Bent', stands: BENT_BY_HAND, cycles: [95, 73, 95].map(edit('elbow-bend.R', 'elbow.R')) },
  { name: 'Shaped', stands: { ...BENT_BY_HAND, longer: { 'forearm.L': 0.03, 'foot.L': 0.015, 'foot.R': 0.015 } }, cycles: [60, 0, 60].map(edit('elbow-bend.L', 'elbow.L')) },
  { name: 'Digits', stands: { ...LEGS, index: 40 }, cycles: [0, 40, 0].map(edit('index-tip-bend.L', 'index')) },
  { name: 'Eyes', stands: { ...LEGS, head: 40, 'eye.L': [6, 3], 'eye.R': [16, 3] }, cycles: [eye('.L', 12, 0), both(eye('.L', 12, 0), eye('.R', -8, 4)), both(eye('.L', 0, 0), eye('.R', 0, 0))] },
]
