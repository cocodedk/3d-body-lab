// #159: the room for a bone inside each limb, finger and toe, `nice -n 19 node scripts/measure-bones.mjs [body, shape]`.
//
// It looks at the resting skin of every body as made, and with all measurements at their least and at their most. A file with a
// skeleton holds that skin in neutral whatever the pose is. So the measurements are changed with the arms and the legs apart, where
// the skin of two parts meets least.
//
// The room of a bone is the distance in space from its line, between two joints, to the flat triangles of any skin at rest. A distance has
// no sign, so places along the line are also asked whether they are inside the closed skin. A line that leaves it has no room at all.
//
// Then it takes the solid bones from the core and looks whether each lies whole in that skin, its round ends included.
import { writeFileSync } from 'node:fs'
import { Line3, Vector3 } from 'three'
import { openEditor } from '../web/src/editor.ts'
import { report } from './lib/arm-reader.mjs'
import { readJson, runCases } from './lib/blender.mjs'
import { partsOf } from './lib/glb.mjs'
import { ROUNDING_METRES } from './lib/rounding.mjs'
import { inside, roomTo } from './lib/skin-room.mjs'
import { partOf, sideOf, stand } from './lib/starts.mjs'
import { dragged, listed, openStudio, surfaceFile, wasm } from './lib/studio.mjs'
import { MOST_JOINTS } from './lib/weights.mjs'

const OUT = 'build/bones'
const BODIES = openStudio([]).editor.bodies.map(({ id }) => id)
/** The end of its range that every measurement goes to. */
const SHAPES = { 'as made': null, least: 'low', most: 'high' }
const APART = { 'shoulder-side': -45, 'hip-side': -25 }
/** They go last: narrow hips press the thighs together and then stop the others, and they change the limbs least. */
const LAST = ['hip-girth', 'hip-width']
/** The next bone takes over in the first and the last tenth, but none does at a tip. */
const [FROM, TO, TIP] = [0.1, 0.9, 1]
/** Where along the line it is asked whether the skin is around it. A last bone is also asked at its tip. */
const PLACES = [FROM, 0.3, 0.5, 0.7, TO]
/** The line passes through the skin. */
const CROSSING = 'passes through'
/** The skin of the chest lies against a hanging arm, so the upper arm also gets the room to its own skin. */
const ARM = 'Shoulder'
/** The skin of a part of a limb is what follows it by this share. */
const OWN_SHARE = 0.55
/** Each of the two distances compared may be rounded. */
const MOST_UNLIKE_METRES = 2 * ROUNDING_METRES
/** The core's word for a surface that does not pass through itself. */
const CLEAR = 0
/** Helper bones share the skin of the limb they lie in. */
const HELPERS = { ShoulderMiddle: ARM, ForearmMiddle: 'Elbow', ForearmEnd: 'Elbow' }
/** No single bone goes from these to the next joint. */
const NO_SHAFT = ['Wrist', 'Ankle', 'Eye']

const PERCENT = 100
const MILLIMETRES = 1000
const mm = metres => `${(metres * MILLIMETRES).toFixed(2)} mm`

/** The bones of one side, each by the joints at its two ends, and whether it is the last one of a finger or a toe. */
function shafts(bones, side) {
  return bones.flatMap(({ joint, parent }, i) => {
    const [to, above] = [partOf(joint), bones[parent]?.joint ?? '']
    const from = partOf(above)
    return sideOf(joint) === side && sideOf(above) === side && !NO_SHAFT.includes(from) && !(to in HELPERS) ? [{ from, to, last: !bones.some(next => next.parent === i) }] : []
  })
}

/** Whether each point of the skin follows one part of a limb, named by its joint, enough to be the skin of that part itself. */
function onPart(joints, weights, bones, name) {
  return Array.from({ length: weights.length / MOST_JOINTS }, (_, point) => {
    let share = 0
    for (let i = point * MOST_JOINTS; i < (point + 1) * MOST_JOINTS; i++) {
      const { joint } = bones[joints[i]]
      if (sideOf(joint) === sideOf(name) && (HELPERS[partOf(joint)] ?? partOf(joint)) === partOf(name)) share += weights[i]
    }
    return share >= OWN_SHARE
  })
}

/** The room around the line from one joint to the next, in metres, and where the line is outside the skin. */
function roomOf({ from, to, last }, side, { place, skin, triangles, own }) {
  const line = new Line3(...[from, to].map(part => place[`${part}.${side}`]))
  const at = share => line.at(share, new Vector3())
  const stretch = new Line3(at(FROM), at(last ? TIP : TO))
  const room = roomTo(stretch, skin, triangles)
  const outside = [...PLACES, ...(last ? [TIP] : [])].filter(share => !inside(at(share), skin, triangles)).map(share => (share === TIP ? 'tip' : `${share * PERCENT}%`))
  return {
    length: line.distance(),
    room,
    leaves: outside.length || room > 0 ? outside : [CROSSING],
    ...(from === ARM && { arm: roomTo(stretch, skin, own[`${ARM}.${side}`]) }),
  }
}

/** How far each solid bone stays from any skin and from the skin of its own part of the limb, below zero where that skin runs through it. */
function solidOf(shapes, { skin, triangles, own }) {
  return shapes.map(({ joint, from, to, radius }) => {
    const line = new Line3(new Vector3(...from), new Vector3(...to))
    const room = roomTo(line, skin, triangles) - radius
    return { part: joint, room, own: roomTo(line, skin, own[joint]) - radius, whole: room >= 0 && inside(line.start, skin, triangles) }
  })
}

/** The solid bones at rest with the measurements of an editor. An editor that wears nothing has no touch to stop it. */
function restingShapes(editor, kind) {
  const bare = openEditor(wasm)
  bare.chooseBody(kind)
  editor.values().shape.forEach((value, i) => bare.reshape(i, value, false))
  return bare.boneShapes()
}

/** Takes every measurement to one end, and tells which a touch stopped on the way. */
function reshape(editor, controls, end) {
  stand(editor, { own: APART, other: APART }, '')
  const order = controls.map((control, i) => ({ ...control, i })).toSorted((a, b) => LAST.includes(a.id) - LAST.includes(b.id))
  return order.flatMap(({ id, i, [end]: wanted }) => {
    const { value, touching } = dragged(editor, () => editor.reshape(i, wanted, false))
    return value === wanted ? [] : [`${id} at ${value.toFixed(3)} instead of ${wanted.toFixed(3)} (${touching?.join(' and ')})`]
  })
}

/** An editor that gives its file also when the resting skin crosses, as a hanging hand does in a wide hip: only the limbs are asked about. */
function openUnjudged() {
  return openEditor({ ...wasm, core: { ...wasm.core, studio_inspect: () => CLEAR } })
}

async function run({ name, body, shape }) {
  const kind = BODIES.indexOf(body)
  const editor = openUnjudged()
  const { corners } = editor.wear(kind, surfaceFile(body))
  editor.chooseBody(kind)
  const short = SHAPES[shape] ? reshape(editor, editor.bodies[kind].controls, SHAPES[shape]) : []
  const { json, read } = partsOf(editor.glb(true).file)
  const { POSITION, JOINTS_0, WEIGHTS_0 } = json.meshes[0].primitives[0].attributes
  const [joints, weights] = [read(JOINTS_0), read(WEIGHTS_0)]
  const frames = editor.frames(true)
  const triangles = listed(corners)
  const ownSkin = part => {
    const on = onPart(joints, weights, editor.bones, part)
    return triangles.filter(points => points.every(i => on[i]))
  }
  const resting = {
    place: Object.fromEntries(editor.bones.map(({ joint }, i) => [joint, new Vector3(...frames[i])])),
    skin: listed(read(POSITION)).map(point => new Vector3(...point)),
    own: Object.fromEntries(editor.bone_shapes.map(part => [part, ownSkin(part)])),
    triangles,
  }
  const rooms = shafts(editor.bones, 'L').map(shaft => ({ ...shaft, name, left: roomOf(shaft, 'L', resting), right: roomOf(shaft, 'R', resting) }))
  const unlike = rooms.filter(({ left, right }) => `${left.leaves}` !== `${right.leaves}` || ['length', 'room', 'arm'].some(key => Math.abs(left[key] - right[key]) > MOST_UNLIKE_METRES))
  report(rooms.length && !unlike.length, `${name}: ${rooms.length} bones, ${unlike.length} differ between left and right; a touch stopped ${short.join(', ') || 'no measurement'}`)
  for (const { from, to, left, right } of unlike) console.log(`      ${from}-${to}: ${JSON.stringify({ left, right })}`)
  writeFileSync(`${OUT}/${name}.json`, JSON.stringify({ rooms, shapes: solidOf(restingShapes(editor, kind), resting).map(solid => ({ ...solid, name })) }))
}

/** The least room of a bone, and the body and the shape that have it. */
function worst(rooms, key) {
  const { name, left } = rooms.reduce((least, next) => (next.left[key] < least.left[key] ? next : least))
  return `**${mm(left[key])}** (${name})`
}

/** One line for each bone: the worst room where the line stays in the skin, and the bodies and shapes where it leaves. */
function printRooms(rooms) {
  for (const [bone, all] of Object.entries(Object.groupBy(rooms, ({ from, to }) => `${from}-${to}`))) {
    const out = all.filter(({ left }) => left.leaves.length)
    const kept = all.filter(({ left }) => !left.leaves.length)
    const parts = [
      ...(out.length ? [`**leaves the skin** in ${out.length} of ${all.length}: ${out.map(({ name, left }) => `${name} (${left.leaves.join(', ')})`).join('; ')}`] : []),
      ...(kept.length ? [`${out.length ? 'elsewhere the ' : ''}worst room ${worst(kept, 'room')}`] : []),
      ...(all[0].from === ARM ? [`the arm itself, skin that follows it by ${OWN_SHARE} or more, ${worst(all, 'arm')}`] : []),
    ]
    console.log(`- **${bone}**: ${parts.join('; ')}`)
  }
}

/** One line for each solid bone: whether it lies whole in the skin, and the least room around it. */
function printSolid(shapes) {
  for (const [part, all] of Object.entries(Object.groupBy(shapes, shape => shape.part))) {
    const least = key => {
      const { name, [key]: room } = all.reduce((one, next) => (next[key] < one[key] ? next : one))
      return `${mm(room)} (${name})`
    }
    const out = all.filter(({ whole }) => !whole).map(({ name, room }) => `${name} (${mm(room)})`)
    console.log(`- **solid ${part}**: whole in the skin in ${all.length - out.length} of ${all.length}${out.length ? `, not in ${out.join('; ')}` : ''}; least room to any skin ${least('room')}, to the skin of its own part ${least('own')}`)
  }
}

const cases = BODIES.flatMap(body => Object.keys(SHAPES).map(shape => ({ name: `${body}, ${shape}`, body, shape })))
await runCases(cases, OUT, run)
if (!process.argv[2]) {
  const found = cases.map(({ name }) => readJson(`${OUT}/${name}.json`))
  printRooms(found.flatMap(({ rooms }) => rooms))
  printSolid(found.flatMap(({ shapes }) => shapes))
}
