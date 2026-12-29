// Moves the MakeHuman mesh from its own joints to ours. Each joint of ours gets one matrix that carries its piece of the
// mesh over, and every point is carried by the joints it follows, in the same shares as when the body is posed later.
import * as THREE from 'three'
import { fingers, SIDES, toes } from './body-names.mjs'

// Our hip joints stand closer together than the mesh's, so its hips and thighs are made narrower. The hanging hands then
// clear the thighs.
const WIDTHS = { Pelvis: 0.82, Spine: 0.88, Chest: 1, Neck: 1 }
const HIPS = ['Pelvis', 'Spine']
const THIGH_WIDTH = 0.83
// A body whose hips would still reach further out than this share of its shoulders gets them narrower yet.
const MOST_HIP_SHARE = 0.77
// The mesh lifts its shoulders along with its arms. Ours hang, so the outer end of each collarbone comes down this far.
const SHOULDER_DROP = new THREE.Vector3(0, -0.035, 0)
const UP = new THREE.Vector3(0, 1, 0)

export const from = (a, b) => b.clone().sub(a)
export const flat = v => v.clone().setY(0)
const cross = (a, b) => new THREE.Vector3().crossVectors(a, b)
const across = (v, along) => v.clone().projectOnPlane(along.clone().normalize()).normalize()
const shift = v => new THREE.Matrix4().makeTranslation(v)

/** Axes for a piece of the body: along it, toward `side`, and across both. */
function axes({ along, side }) {
  const x = along.clone().normalize()
  const y = across(side, along)
  return new THREE.Matrix4().makeBasis(x, y, cross(x, y))
}

/** Carries a piece from place, direction and side `a` to `b`, stretched along it, toward its side and across. */
function carry(a, b, toSide = 1, wide = b.span ? b.span / a.span : 1) {
  const stretch = new THREE.Matrix4().makeScale(b.along.length() / a.along.length(), toSide, wide)
  return shift(b.at).multiply(axes(b)).multiply(stretch).multiply(axes(a).invert()).multiply(shift(a.at.clone().negate()))
}

/** Every joint of these fingers or toes with the joint or tip after it. */
const links = digits => digits.flatMap(([name], i) => (name.endsWith('Tip') ? [] : [[name, digits[i + 1][0]]]))

/** The pieces of one arm and one leg in one set of joints. The same rule reads the mesh's joints and ours. */
function limbPieces(at, side) {
  const j = name => at[`${name}.${side}`]
  const piece = (name, next, toward) => ({ at: j(name), along: from(j(name), j(next)), side: toward })
  // Hands and feet are as wide as their knuckles stand apart, so neighbouring fingers and toes keep their gaps.
  const hand = { span: from(j('Index1'), j('Little1')).length() }
  const foot = { span: flat(from(j('BigToe1'), j('Toe51'))).length() }
  const palm = cross(from(j('Index1'), j('Little1')), from(j('Wrist'), j('Middle1')))
  const forward = flat(from(j('Ankle'), j('Toe21')))
  // Bending the elbow turns the forearm about this line. The wrist has turned away from it by the twist of the forearm.
  const hinge = at.hinge[side]
  const forearm = from(j('Elbow'), j('Wrist'))
  const halfTwisted = across(hinge, forearm).add(across(palm, forearm))
  const arms = {
    Shoulder: piece('Shoulder', 'Elbow', hinge), Elbow: piece('Elbow', 'Wrist', hinge),
    ForearmMiddle: piece('Elbow', 'Wrist', halfTwisted), ForearmEnd: piece('Elbow', 'Wrist', palm), Wrist: { ...piece('Wrist', 'Middle1', palm), ...hand },
  }
  const legs = { Hip: piece('Hip', 'Knee', forward), Knee: piece('Knee', 'Ankle', forward) }
  const feet = { Ankle: { at: j('Ankle'), along: forward, side: UP, ...foot } }
  for (const [name, next] of links(fingers)) arms[name] = { ...piece(name, next, palm), ...hand }
  for (const [name, next] of links(toes)) feet[name] = { at: j(name), along: flat(from(j(name), j(next))), side: UP, ...foot }
  return { straight: { ...arms, ...legs }, feet }
}

/** How much taller our head is than the mesh's above its joint, once the crowns are level. */
export const headStretch = (theirs, ours, crown) => (crown - ours.Head.y) / (crown - theirs.Head.y)

/** One matrix for every joint of ours that has skin, from the mesh's joints to ours. Both are `crown` metres tall. */
export function carriers(theirs, ours, crown) {
  const all = {}
  // The trunk stands the same way in both, so it does not turn.
  const room = Math.min(1, (MOST_HIP_SHARE * ours['Shoulder.L'].x) / (theirs.hipWidth * WIDTHS.Pelvis))
  for (const name in WIDTHS) {
    const width = WIDTHS[name] * (HIPS.includes(name) ? room : 1)
    all[name] = shift(from(theirs[name], ours[name])).multiply(new THREE.Matrix4().makeScale(width, 1, 1))
  }
  all.Head = shift(ours.Head).multiply(new THREE.Matrix4().makeScale(1, headStretch(theirs, ours, crown), 1)).multiply(shift(theirs.Head.clone().negate()))
  for (const side of SIDES) {
    all[`Eye.${side}`] = shift(from(theirs[`Eye.${side}`], ours[`Eye.${side}`]))
    const collar = { at: theirs[`Collar.${side}`], along: from(theirs[`Collar.${side}`], theirs[`Shoulder.${side}`]), side: UP }
    const lowered = collar.along.clone().add(SHOULDER_DROP).setLength(collar.along.length())
    all[`Collar.${side}`] = carry(collar, { at: collar.at.clone().applyMatrix4(all.Chest), along: lowered, side: UP })
    const [a, b] = [limbPieces(theirs, side), limbPieces(ours, side)]
    for (const name in a.straight) all[`${name}.${side}`] = carry(a.straight[name], b.straight[name], 1, name === 'Hip' ? THIGH_WIDTH * room : undefined)
    // A foot's height is scaled from the floor up, so its sole stays on the floor.
    for (const name in a.feet) all[`${name}.${side}`] = carry(a.feet[name], b.feet[name], b.feet[name].at.y / a.feet[name].at.y)
  }
  return all
}
