// Every edit the studio offers, made by lot. Each takes what an artist would choose from `draw` and answers what the core said.
import { ENDS } from '../../web/src/editor.ts'
import { pick } from './damage.mjs'

const JITTER_METRES = 0.06
const GAZE_METRES = 0.4
const ELBOW_DEGREES = 90
/** How often a value is asked at an end of its range, the other side goes along, a hand or a foot is led to one of SOUGHT, it is
 * kept and not let go, and the ranges outside NASA are opened and not locked. */
const [AT_AN_END, LINKED, TO_SOUGHT, KEPT, EXTENDED] = [0.4, 0.3, 0.7, 0.4, 0.8]
/** Where hands and feet are led on purpose, since they rarely get there by chance. */
const SOUGHT = ['Head', 'Chest', 'Spine', 'Knee.L', 'Knee.R', 'Ankle.L', 'Ankle.R']
const FINGER = /^(index|middle|ring|little|thumb)-(base|middle|tip|knuckle)-(bend|opposition)/

const within = (draw, low, high) => (draw() < AT_AN_END ? pick(draw, [low, high]) : low + draw() * (high - low))
const near = (draw, place, metres) => place.map(at => at + (draw() - 0.5) * metres)

/** A place near one of these joints. */
function placeNear(draw, editor, joints) {
  const joint = pick(draw, joints)
  return near(draw, editor.frames()[editor.bones.findIndex(bone => bone.joint === joint)].slice(0, 3), JITTER_METRES)
}

/** Sets one value. `back` pulls it to the old one again, in one move or in many small ones, and answers how far from it the body
 * stays, as a share of the range. */
function set(change, i, old, wanted, linked, low, high) {
  const answer = change(i, wanted, linked)
  function back(moves) {
    let value = answer.value
    for (let move = 1; move <= moves; move++) ({ value } = change(i, answer.value + (old - answer.value) * move / moves, linked))
    return Math.abs(value - old) / (high - low)
  }
  return { ...answer, back }
}
function bend(draw, editor, among = [...editor.motions.keys()], wanted) {
  const i = pick(draw, among)
  const [low, high] = [editor.motions[i].low.degrees, editor.motions[i].high.degrees]
  return set(editor.bend, i, editor.values().angles[i], wanted ? high : within(draw, low, high), draw() < LINKED, low, high)
}
function reshape(draw, editor) {
  const { controls } = editor.bodies[editor.body()]
  const control = pick(draw, controls)
  const i = controls.indexOf(control)
  return set(editor.reshape, i, editor.values().shape[i], within(draw, control.low, control.high), draw() < LINKED, control.low, control.high)
}

const drag = make => (draw, editor) => {
  editor.begin()
  const answer = make(draw, editor)
  editor.commit()
  return { ...answer, dragged: true }
}

/** Those that make a pose come up most, then those that change the values. */
const POSING = {
  'drag a movement': drag(bend),
  'curl a finger': drag((draw, editor) => bend(draw, editor, [...editor.motions.keys()].filter(i => FINGER.test(editor.motions[i].id)), true)),
  'lead a hand or a foot': drag((draw, editor) => editor.lead(pick(draw, ENDS), placeNear(draw, editor, draw() < TO_SOUGHT ? SOUGHT : editor.bones.map(({ joint }) => joint)))),
}
const SETTING = {
  'drag a measurement': drag(reshape),
  'type a movement': (draw, editor) => bend(draw, editor),
  'type a measurement': reshape,
}
const OTHERS = {
  'keep a hand or a foot': (draw, editor) => editor.keep(pick(draw, ENDS), draw() < KEPT),
  'look at a place': (draw, editor) => editor.lookAt(near(draw, editor.gazePoint(), GAZE_METRES)),
  'join or part the eyes': (draw, editor) => editor.joinEyes(draw() < 0.5, Math.round(draw())),
  'look ahead': (_, editor) => editor.lookAhead(),
  'mirror': (_, editor) => editor.mirror(),
  'choose the ranges': (draw, editor) => editor.chooseRanges(draw() < EXTENDED),
  'choose a body': (draw, editor) => editor.chooseBody(pick(draw, [...editor.bodies.keys()])),
  'stand on the floor': (_, editor) => ({ moved: editor.placeOnFloor() }),
  'reset the pose': (_, editor) => editor.resetPose(),
}
export const EDITS = { ...POSING, ...SETTING, ...OTHERS }
const MIX = [POSING, POSING, POSING, POSING, SETTING, SETTING, OTHERS]
export const nextEdit = draw => pick(draw, Object.keys(pick(draw, MIX)))

/** Bends the elbows and curls the fingers of both hands. A finger only gets to the palm when all its joints are bent, and a hand
 * that hangs down has the hip in the way. */
export function halfFist(editor, degrees) {
  for (const [some, wanted] of [[/^elbow-bend/, ELBOW_DEGREES], [/^(index|middle|ring|little)-(base|middle)-bend/, degrees]]) {
    for (const [i, { id, high }] of editor.motions.entries()) if (some.test(id)) editor.bend(i, Math.min(wanted, high.degrees), false)
  }
}
