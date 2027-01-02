// Places the bones of the source in one body in neutral. The mapping, assets/bones-map.json, says by which landmarks.
//
// All bones with the same joint and landmarks are one piece: it is moved, turned and scaled as a whole, and then taken under the skin.
// - The hips and the cage are not turned. The hips are as wide as our hip joints are apart, and the cage is as thick as the body is tall.
// - The skull is as high, deep and wide as the head of the skin, at the height of its eyes.
// - Every other piece spans from where the piece before it ended to our next joint, and is as thick as the body is tall. So the bones meet
//   each other, and a bone end lies off our joint where the skin has no room for it there.
// - The left side is fitted. The right one is the same, mirrored.
import { Vector3 } from 'three'
import { alongLine, carry, intoHead, levelAlong, onTriangle, upright } from './bone-place.mjs'
import { FLESH_METRES, settle } from './bone-settle.mjs'
import { skinField } from './skin-field.mjs'

const LEFTWARD = new Vector3(1, 0, 0)
const UPWARD = new Vector3(0, 1, 0)
/**
 * What the landmarks of a piece do not tell. `sets`: the landmarks it gives their place in the body, where that is not all after its
 * first. `by`: the landmarks it is placed by, where those are not its own. `place`: how, where that is not along a line or on a triangle.
 * - The hips stand upright. The bones of the lower back and of the neck stay level where their line leans. The skull goes into the head.
 * - The shoulder blade is put as the cage is, but as far out as our shoulders are, against those of the source.
 */
const PIECES = {
  'Hip.L,Hip.R,Spine': { sets: ['Hip.L', 'Hip.R', 'Spine'], along: UPWARD, place: 'upright' },
  'Chest,Neck': { sets: ['Chest', 'Neck', 'SternalEnd.L'] },
  'Spine,Chest': { sets: [], place: 'level' },
  'Shoulder.L': { by: ['Chest', 'Neck'], sets: ['Shoulder.L', 'AcromialEnd.L'], wide: 'Shoulder.L' },
  'SternalEnd.L,AcromialEnd.L': { sets: [], side: UPWARD },
  'Eye.L,Eye.R,Crown': { sets: ['Head'], place: 'head' },
  'Neck,Head': { sets: [], place: 'level' },
}
const EYES = ['Eye.L', 'Eye.R']
/** The skin of the hollow an eyeball lies in does not move the skull, so far around the middle of the eye. */
const EYE_SOCKET_METRES = 0.035
/** Nor does the skin of the mouth and the nose move the bones of the head around them. */
const IN_HOLLOWS = /tooth|mandible|maxilla|nasal bone|palatine|vomer|concha|ethmoid|sphenoid|lacrimal/i
const HAND_LINE = ['Index1.L', 'Little1.L']
const ELBOW = 'Elbow.L'

const placesOf = ({ ends, across, points }) => points ?? [...ends, ...across]
const pieceOf = ({ follows, ends, across, points }) => JSON.stringify([follows, ends, across, points])
const pick = (places, names) => names.map(name => places[name])
const difference = (places, [from, to]) => places[to].clone().sub(places[from])

/** The places of a body or of the source, with the right ones mirrored from the left. */
const bothSides = places => ({
  ...places,
  ...Object.fromEntries(Object.entries(places).filter(([name]) => name.endsWith('.L')).map(([name, place]) => [name.replace(/L$/, 'R'), mirror(place)])),
})
const mirror = ({ x, y, z }) => new Vector3(-x, y, z)
const boxed = matrix => point => point.clone().applyMatrix4(matrix)

/** The angle from the line of the elbow to that of the hand, seen along the forearm. */
function handAngle(elbow, hand, forearm) {
  const [from, to] = [elbow, hand].map(line => line.clone().projectOnPlane(forearm))
  return Math.atan2(new Vector3().crossVectors(from, to).dot(forearm), from.dot(to))
}

/**
 * The source stands with its palms forward, ours with the palms to the thighs. So the radius and the hand, all that takes its turn
 * from the line of the hand, are first turned about the forearm until the hand stands to the elbow as it does in the body.
 */
function turnHand(source, ours, bones) {
  const inHand = new Set(bones.filter(bone => placesOf(bone).includes(HAND_LINE[0])))
  const pivot = source['RadiusHead.L']
  const forearm = difference(source, ['RadiusHead.L', 'UlnaHead.L']).normalize()
  const wanted = handAngle(LEFTWARD, difference(ours, HAND_LINE), difference(ours, [ELBOW, 'Wrist.L']).normalize())
  const angle = wanted - handAngle(difference(source, ['ElbowInner.L', 'ElbowOuter.L']), difference(source, HAND_LINE), forearm)
  const turned = place => place.clone().sub(pivot).applyAxisAngle(forearm, angle).add(pivot)
  const moved = new Set([...inHand].flatMap(placesOf).filter(name => name !== ELBOW))
  return {
    source: Object.fromEntries(Object.entries(source).map(([name, place]) => [name, moved.has(name) ? turned(place) : place])),
    turnOf: bone => (inHand.has(bone) ? turned : place => place),
  }
}

/** The pieces in the order they are placed: each after all that give one of its landmarks its place. */
function inOrder(fitted) {
  const pending = [...Map.groupBy(fitted, pieceOf).values()].map(bones => {
    const names = bones[0].ends ?? bones[0].points
    const { sets = names.slice(1), by = names, ...rest } = PIECES[names] ?? {}
    return { bones, names, by, sets, needs: [by[0], ...by.filter(name => !sets.includes(name))], ...rest }
  })
  const ordered = []
  while (pending.length) {
    const next = pending.findIndex(piece => !pending.some(other => other !== piece && other.sets.some(name => piece.needs.includes(name))))
    if (next < 0) throw Error(`pieces wait for each other: ${pending.map(({ names }) => names)}`)
    ordered.push(...pending.splice(next, 1))
  }
  return ordered
}

/**
 * The fitted points of each used bone, in their order, `moves`: what takes a place at each left or middle bone of the source along with
 * it, by the file of the bone, how far `off` our joints the bone ends lie, and how much of its thickness each
 * piece `kept` that had to get thinner. `body` has the places of its `joints` and its closed `skin`, in metres.
 */
export function fitBones({ used, landmarks, meshes }, { joints, skin }) {
  const unknown = used.filter(({ follows }) => !(follows in joints)).map(({ file, follows }) => `${file} ${follows}`)
  if (unknown.length) throw Error(`no such joint in the body: ${unknown}`)
  const fitted = used.filter(({ file, from }) => file === from)
  const { source: left, turnOf } = turnHand(landmarks, joints, fitted)
  const source = bothSides(left)
  const targets = { ...joints }
  const field = skinField(skin)

  const top = skin.points.reduce((most, { y }) => Math.max(most, y), -Infinity) - FLESH_METRES
  const size = (top - joints['Ankle.L'].y) / difference(source, ['Ankle.L', 'Crown']).y
  targets.Crown = new Vector3(0, top, 0)

  const eyes = pick(joints, EYES)
  const out = place => (eyes.some(eye => eye.distanceTo(place) < EYE_SOCKET_METRES) ? { out: -FLESH_METRES } : field(place))
  /** What takes a point of a piece from the source to its place in the body, before it is taken under the skin. */
  function placing({ bones, by, wide, place, side = LEFTWARD }) {
    const [{ ends, across }] = bones
    if (place === 'head') {
      return intoHead(
        { points: bones.flatMap(({ file }) => meshes.get(file).points), eyes: pick(source, EYES), top: source.Crown.y, neck: source.Neck.y },
        { points: skin.points, eyes, top: top + FLESH_METRES, neck: joints.Neck.y }, FLESH_METRES)
    }
    if (place === 'upright') return boxed(upright(pick(source, by), pick(targets, by)))
    if (place === 'level') return boxed(carry(levelAlong(pick(source, by)), levelAlong(pick(targets, by), size)))
    if (ends) {
      const turn = across.every(name => name in joints) ? difference(joints, across) : LEFTWARD
      return boxed(carry(alongLine(pick(source, ends), difference(source, across)), alongLine(pick(targets, ends), turn, size)))
    }
    const thick = wide ? joints[wide].x / source[wide].x : size
    if (by.length === 2) return boxed(carry(alongLine(pick(source, by), side), alongLine(pick(targets, by), side, thick, size)))
    return boxed(carry(onTriangle(pick(source, by)), onTriangle(pick(targets, by), size)))
  }

  const moves = new Map()
  const kept = {}
  for (const piece of inOrder(fitted)) {
    const { bones, names, sets } = piece
    const placed = placing(piece)
    const pointsIn = bone => meshes.get(bone.file).points.map(turnOf(bone)).map(placed)
    const along = piece.along ?? (names.length === 2 ? difference(targets, names).normalize() : undefined)
    const counted = bones.filter(({ name }) => !IN_HOLLOWS.test(name)).flatMap(pointsIn)
    const under = settle(counted, out, { middle: bones.some(({ side }) => side === 'middle'), along })
    if (under.kept < 1) kept[`${bones[0].follows} ${names}`] = under.kept
    for (const name of sets) targets[name] = under.carried(placed(source[name]))
    for (const bone of bones) moves.set(bone.file, place => under.carried(placed(turnOf(bone)(place))))
  }
  const off = Object.fromEntries(Object.entries(joints).map(([name, place]) => [name, place.distanceTo(targets[name])]).filter(([, far]) => far > 0))
  const fittedPoints = new Map(fitted.map(({ file }) => [file, meshes.get(file).points.map(moves.get(file))]))
  const points = used.map(({ file, from }) => (file === from ? fittedPoints.get(file) : fittedPoints.get(from).map(mirror)))
  return { points, moves, size, off, kept }
}
