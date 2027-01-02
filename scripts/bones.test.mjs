// The bones are mapped, fitted and packed (#159), on a made-up source of small boxes: the real one is not in the repository.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { BoxGeometry, SphereGeometry, Vector3 } from 'three'
import { fitBones } from './lib/bone-fit.mjs'
import { bonesToPack, packBones, unpackBones } from './lib/bone-pack.mjs'
import { FLESH_METRES } from './lib/bone-settle.mjs'
import { landmarksOf, readBone, reduced, trianglesIn, usedBones } from './lib/bone-source.mjs'
import { skinField } from './lib/skin-field.mjs'

const MIDDLE = 2
/** The layout of the file that the page reads. */
const VERSION = 1
const TINY = 1e-9
/** The turned hand leans a little, and a settled bone is this near to where it has to be. */
const NEAR = 0.001
/** The body is a box this tall under its flesh, 600 mm wide or narrower, and 300 mm deep. */
const TALL = 1.8
const [WIDE, NARROW, DEEP] = [0.6, 0.42, 0.3]
/** It is the source twice as large, but for its hand, whose palm looks to the thigh, and for its head, the top of the box with the eyes near its front. */
const TWICE = 2
/** The chin of the skull: 10 mm of flesh over the lowest row of the skin over the neck, 1502.5 mm up. */
const CHIN = 1.5125
/** With the shoulders half as far out, the shoulder blade and both ends of the collarbone are this far out. */
const HALF_OUT = 0.09
const JOINTS = {
  Spine: [0, 1, 0], Chest: [0, 1.2, 0], Neck: [0, 1.5, 0], Head: [0, 1.65, 0.1], 'Eye.L': [0.03, 1.65, 0.135], 'Hip.L': [0.08, 0.9, 0],
  'Shoulder.L': [0.2, 1.4, 0], 'Elbow.L': [0.2, 1.1, 0], 'Wrist.L': [0.2, 0.8, 0], 'Index1.L': [0.2, 0.7, 0.03], 'Little1.L': [0.2, 0.7, -0.03],
  'Ankle.L': [0.1, 0.1, 0],
}
/** In our axes. Its palm looks forward, and its forearm turns about the line from the outer side of the elbow to the wrist. */
const PLACES = {
  Spine: [0, 0.5, 0], Chest: [0, 0.6, 0], Neck: [0, 0.75, 0], Head: [0, 0.8, 0.05], Crown: [0, 0.9, 0], 'Eye.L': [0.02, 0.8, 0.05], 'Hip.L': [0.04, 0.45, 0],
  'SternalEnd.L': [0.045, 0.7, 0.05], 'AcromialEnd.L': [0.09, 0.71, 0], 'Shoulder.L': [0.1, 0.7, 0], 'Elbow.L': [0.1, 0.55, 0],
  'ElbowInner.L': [0.09, 0.55, 0], 'ElbowOuter.L': [0.11, 0.55, 0], 'RadiusHead.L': [0.11, 0.55, 0], 'UlnaHead.L': [0.1, 0.4, 0],
  'Wrist.L': [0.1, 0.4, 0], 'Index1.L': [0.115, 0.35, 0], 'Little1.L': [0.085, 0.35, 0], 'Ankle.L': [0.05, 0.05, 0],
}
const HAND = ['Index1.L', 'Little1.L']
const SKULL = ['Eye.L', 'Eye.R', 'Crown']
/** Two bones of the skull lie in the flesh: a tooth, and one that is no bone of a hollow but lies at an eye. */
const IN_FLESH = ['tooth', 'socket']
const LEFT = { side: 'left' }
/** Each bone is a small box at a place beside the line of its piece. The skull is a large one from the chin to the crown. */
const SMALL = [0.004, 0.004, 0.004]
const BONES = [
  { file: 'skull', follows: 'Head', points: SKULL, at: [0, 0.835, 0.005], box: [0.08, 0.13, 0.11, 2] },
  { file: 'tooth', follows: 'Head', points: SKULL, at: [0.03, 0.78, 0.059] },
  { file: 'socket', follows: 'Head', points: SKULL, at: [0.004, 0.7975, 0.059] },
  { file: 'hip', follows: 'Spine', points: ['Hip.L', 'Hip.R', 'Spine'], at: [0.03, 0.47, 0.01] },
  { file: 'rib', follows: 'Chest', points: ['Chest', 'Neck'], at: [0.08, 0.65, 0.05] },
  { file: 'loin', follows: 'Spine', points: ['Spine', 'Chest'], at: [0.105, 0.55, 0.01] },
  { file: 'blade', follows: 'Chest', points: ['Shoulder.L'], at: [0.09, 0.69, -0.02] },
  { file: 'collar', follows: 'Chest', points: ['SternalEnd.L', 'AcromialEnd.L'], at: [0.0675, 0.715, 0.025] },
  { ...LEFT, file: 'humerus', follows: 'Shoulder.L', ends: ['Shoulder.L', 'Elbow.L'], across: ['ElbowInner.L', 'ElbowOuter.L'], at: [0.11, 0.65, 0.005] },
  { ...LEFT, file: 'radius', follows: 'Elbow.L', ends: ['Elbow.L', 'Wrist.L'], across: HAND, at: PLACES['RadiusHead.L'] },
  { ...LEFT, file: 'palm', follows: 'Wrist.L', points: ['Wrist.L', ...HAND], at: [0.1, 0.4, 0.01] },
  { side: 'right', file: 'other humerus', follows: 'Shoulder.R', mirror_of: 'humerus' },
  { file: 'copy', follows: 'Neck', same_as: 'skull' },
].map(bone => ({ name: bone.file, side: 'middle', ...bone }))

const inSource = ([x, y, z]) => [x, -z, y].map((value, axis) => value * 1000 + (axis ? 0 : MIDDLE))
const map = { middle_x: MIDDLE, bones: BONES, landmarks: Object.fromEntries(Object.entries(PLACES).map(([name, place]) => [name, { at: inSource(place) }])) }
const used = usedBones(map)

/** The faces of a shape of three.js around a place, as the source writes them: its points are repeated along the edges. */
function written(shape, [x, y, z]) {
  const places = shape.translate(x, y, z).getAttribute('position')
  const points = Array.from({ length: places.count }, (_, i) => `v ${inSource(new Vector3().fromBufferAttribute(places, i).toArray()).map(value => value.toFixed(4)).join(' ')}`)
  const corners = Array.from(shape.index.array, corner => `${corner + 1}//${corner + 1}`)
  return ['g bone', ...points, ...Array.from({ length: corners.length / 3 }, (_, i) => `f ${corners.slice(i * 3, i * 3 + 3).join(' ')}`)].join('\n')
}
const meshes = new Map(BONES.filter(({ at }) => at).map(({ file, at, box = SMALL }) => [file, readBone(written(new BoxGeometry(...box), at), MIDDLE)]))

/** The skin of the body, so wide. It has a row of points every 100 mm up, and one down its middle. */
const skinOf = wide => readBone(written(new BoxGeometry(wide, TALL + FLESH_METRES, DEEP, 2, 18), [0, (TALL + FLESH_METRES) / 2, 0]), MIDDLE)
function jointsOf(places) {
  const left = Object.entries(places).map(([name, place]) => [name, new Vector3(...place)])
  return Object.fromEntries([...left, ...left.filter(([name]) => name.endsWith('.L')).map(([name, { x, y, z }]) => [name.replace('.L', '.R'), new Vector3(-x, y, z)])])
}
const joints = jointsOf(JOINTS)
const fit = (wide = WIDE, ours = joints) => fitBones({ used, landmarks: landmarksOf(map), meshes }, { joints: ours, skin: skinOf(wide) })
const { points, size, off, kept } = fit()
const pointsOf = (file, fitted = points) => fitted[used.findIndex(bone => bone.file === file)]
const centre = (file, fitted) => pointsOf(file, fitted).reduce((sum, point) => sum.add(point), new Vector3()).divideScalar(pointsOf(file, fitted).length)
const isAt = (file, place, near = TINY) => assert.ok(centre(file).distanceTo(place) < near, `${file} is at ${centre(file).toArray()}`)
const twice = file => new Vector3(...BONES.find(bone => bone.file === file).at).multiplyScalar(TWICE)

test('a mesh comes in our axes and metres, with each place once', () => {
  const { points: corners, triangles } = meshes.get('rib')
  assert.deepEqual([corners.length, triangles.length], [8, 12])
  assert.ok(corners.every(({ x, y, z }) => [x - 0.08, y - 0.65, z - 0.05].every(far => Math.abs(Math.abs(far) - 0.002) < TINY)))
})

test('every bone is used once and has all its points, and a right one is the left one mirrored', () => {
  assert.deepEqual(used.map(({ file }) => file), BONES.map(({ file }) => file).filter(file => file !== 'copy'))
  assert.deepEqual(points.map(({ length }) => length), [12, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8])
  assert.deepEqual(pointsOf('other humerus').map(({ x, y, z }) => [-x, y, z]), pointsOf('humerus').map(point => point.toArray()))
})

test('in a body twice as large each bone lies twice as far to the side, up and forward, and all ends but that of the skull are on our joints', () => {
  assert.ok(Math.abs(size - TWICE) < TINY)
  for (const file of ['hip', 'rib', 'loin', 'blade', 'collar', 'humerus']) isAt(file, twice(file))
  assert.ok(Object.entries(off).every(([name, far]) => name === 'Head' || far < TINY))
  assert.deepEqual(kept, {})
})

test('with the shoulders half as far out the shoulder blade is too, and the collarbone stays straight over the line between its ends', () => {
  const close = fit(WIDE, jointsOf({ ...JOINTS, 'Shoulder.L': [0.1, 1.4, 0] })).points
  for (const file of ['blade', 'collar']) assert.ok(Math.abs(centre(file, close).x - HALF_OUT) < TINY)
})

test('the hand is turned about the forearm: the head of the radius stays outside the elbow, and the palm looks to the thigh', () => {
  isAt('radius', twice('radius'), NEAR)
  isAt('palm', joints['Wrist.L'].clone().setX(twice('palm').x - twice('palm').z), TINY)
})

test('the skull fills the head of the skin down to the chin, with its face before the eyes, and what lies in a hollow does not move it', () => {
  const most = axis => Math.max(...pointsOf('skull').map(point => point[axis]))
  const under = [WIDE / 2, TALL + FLESH_METRES, DEEP / 2].map(far => far - FLESH_METRES)
  assert.ok(['x', 'y', 'z'].every((axis, i) => Math.abs(most(axis) - under[i]) < TINY))
  assert.ok(Math.abs(Math.min(...pointsOf('skull').map(({ y }) => y)) - CHIN) < NEAR)
  const [eye, ours] = [PLACES, JOINTS].map(places => places['Eye.L'][2])
  assert.ok(pointsOf('skull').every((point, i) => point.z > ours === meshes.get('skull').points[i].z > eye))
})

test('in a narrower body the arm is moved under the skin as thick as it was and hands its moved end on, and the loin, of the middle, gets narrower instead', () => {
  const narrow = fit(NARROW)
  const out = skinField(skinOf(NARROW))
  assert.ok(narrow.points.filter((_, i) => !IN_FLESH.includes(used[i].file)).flat().every(point => out(point).out < NEAR - FLESH_METRES))
  assert.ok(narrow.off['Elbow.L'] > NEAR)
  assert.deepEqual(Object.keys(narrow.kept), ['Spine Spine,Chest'])
})

test('a joint the body does not have is refused', () => {
  const lost = used.map(bone => (bone.file === 'loin' ? { ...bone, follows: 'Tail' } : bone))
  assert.throws(() => fitBones({ used: lost, landmarks: landmarksOf(map), meshes }, { joints, skin: skinOf(WIDE) }), /loin Tail/)
})

test('triangles are saved without losing a bone', async () => {
  const round = new Map([...meshes, ['humerus', readBone(written(new SphereGeometry(0.02, 32, 16), [0, 0, 0]), MIDDLE)]])
  const most = trianglesIn(used, meshes) + 400
  const { meshes: fewer, moved } = await reduced(used, round, most)
  assert.ok(moved > 0 && trianglesIn(used, fewer) <= most && trianglesIn(used, fewer) > most / 2)
  assert.ok([...fewer.values()].every(({ triangles }) => triangles.length))
  await assert.rejects(reduced(used, round, 10), /too few/)
})

const bones = bonesToPack(used, meshes)

test('the triangles of every fitted bone go counterclockwise seen from outside, those of a mirrored one too', () => {
  const insides = bones.map(({ triangles }, i) => triangles.reduce((sum, [a, b, c]) => sum + points[i][a].dot(new Vector3().crossVectors(points[i][b], points[i][c])), 0))
  assert.equal(insides.filter(inside => inside > 0).length, used.length)
})

test('the file says what it holds, and the same bones give the same bytes', () => {
  const names = Object.keys(joints)
  const pack = fitted => packBones({ joints: names, bones, bodies: [{ id: 'made-up', joints: Object.values(joints), points: fitted }] })
  const bytes = pack(points)
  assert.ok(bytes.equals(pack(fit().points)))
  assert.equal(bytes.toString('latin1', 0, 4), 'BONE')
  assert.deepEqual([4, 8, 12, 16].map(at => bytes.readUInt32LE(at)), [VERSION, names.length, used.length, 1])
  const first = 20 + names.reduce((sum, name) => sum + 1 + name.length, 0)
  assert.equal(bytes.toString('utf8', first + 1, first + 6), 'skull')
  assert.deepEqual([bytes.readUInt16LE(first + 12), bytes.readUInt32LE(first + 14), bytes.readUInt32LE(first + 18)], [names.indexOf('Head'), 12, 20])
  assert.deepEqual([12, 8, 4].map(back => bytes.readInt32LE(bytes.length - back)), pointsOf('other humerus').at(-1).toArray().map(metres => Math.round(metres * 1e6)))
  assert.throws(() => packBones({ joints: names, bones: [...bones, bones[0]], bodies: [] }), /twice: skull/)
  assert.deepEqual(unpackBones(bytes).bones, bones)
  assert.ok(pack(unpackBones(bytes).bodies[0].points).equals(bytes))
  assert.throws(() => unpackBones(Buffer.concat([bytes, bytes])), /too many/)
  assert.throws(() => unpackBones(bytes.subarray(1)), /not a file of bones/)
})
