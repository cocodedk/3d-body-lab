// How a muscle hangs on its bones and follows them, on a bar between two boxes (#163).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { BoxGeometry, Quaternion, Vector3 } from 'three'
import { bind } from './lib/muscle-bind.mjs'
import { movedBy, muscle, volumeOf } from './lib/muscle-move.mjs'
import { girdle } from './lib/shoulder-girdle.mjs'
import { listed } from './lib/studio.mjs'

const NEAR = 0.0001
/** A muscle gets back to its volume within this share. */
const SAME_VOLUME = 0.01
const isAbout = (value, wanted, near = NEAR) => assert.ok(Math.abs(value - wanted) <= near, `${value} instead of ${wanted}`)

/** A box with its middle at a height, cut into `rows` along it. */
function box([wide, tall, deep], y, rows = 1) {
  const { attributes, index } = new BoxGeometry(wide, tall, deep, 1, rows, 1).translate(0, y, 0)
  const places = listed(attributes.position.array).map(place => place.map(value => Math.round(value * 1e6) / 1e6))
  const keys = [...new Set(places.map(String))]
  return { points: keys.map(key => new Vector3(...key.split(',').map(Number))), triangles: listed(index.array).map(three => three.map(i => keys.indexOf(String(places[i])))) }
}
/** The upper bone ends 10 mm over the muscle, the lower one 10 mm under it. The lower one turns about the middle. */
const BONES = [box([0.03, 0.1, 0.03], 0.21), box([0.03, 0.1, 0.03], -0.21)]
const BAR = box([0.02, 0.3, 0.02], 0, 30)
const REST = [new Vector3(0, 0.2, 0), new Vector3(0, 0, 0)]
const bound = bind(BAR.points, BONES, [0], [1])
const follow = muscle({ ...BAR, along: bound.map(({ along }) => along), joints: bound.map(({ pulls }) => pulls) })
/** A frame of a joint at a place, turned by so many degrees about an axis. */
const frame = (place, axis, degrees) => [...place.toArray(), ...new Quaternion().setFromAxisAngle(axis, degrees * Math.PI / 180).toArray()]
/** The pose with the lower bone turned by so many degrees about an axis, and taken along by `up`. */
const pose = (degrees, axis, up = 0) => movedBy(REST, [frame(REST[0], axis, 0), frame(new Vector3(0, up, 0), axis, degrees)])
/** A pose that takes both bones along together. */
const together = () => ({ turn: new Quaternion().setFromAxisAngle(X, 1), place: point => point.clone().applyAxisAngle(X, 1).add(at(0, 1, 0)) })
/** A pose no body can take: every place on the same level as all others of its joint. */
const pressed = joint => ({ turn: new Quaternion(), place: point => point.clone().setY(joint ? 0 : 0.01) })
const X = new Vector3(1, 0, 0)
const Y = new Vector3(0, 1, 0)
const at = (...place) => new Vector3(...place)
/** The degrees a joint is turned. */
const turnOf = (moved, joint) => moved(joint).turn.angleTo(new Quaternion()) * 180 / Math.PI

test('a muscle runs from the bone it starts on to the one it ends on, and each end follows its own', () => {
  const [top, bottom] = [0.15, -0.15].map(y => bound[BAR.points.findIndex(point => point.y === y)])
  isAbout(top.along, 0)
  isAbout(bottom.along, 1)
  assert.ok(top.pulls[0][0] === 0 && top.pulls[0][1] > 0.99)
  assert.ok(bottom.pulls.at(-1)[0] === 1 && bottom.pulls.at(-1)[1] > 0.99)
  for (const { pulls } of bound) isAbout(pulls.reduce((sum, [, share]) => sum + share, 0), 1)
})

test('an end on no bone is what lies farthest from the other end', () => {
  const free = bind(BAR.points, BONES, [0], [])
  BAR.points.forEach(({ y }, i) => { if (Math.abs(y) === 0.15) isAbout(free[i].along, y > 0 ? 0 : 1) })
})

test('at rest nothing changes', () => {
  const { points, length, thick } = follow(pose(0, X))
  points.forEach((point, i) => isAbout(point.distanceTo(BAR.points[i]), 0))
  isAbout(length, 1)
  isAbout(thick, 1)
})

test('a muscle that gets shorter gets thicker, a longer one thinner, and it holds as much as before', () => {
  for (const [up, isShorter] of [[0.06, true], [-0.06, false]]) {
    const { points, length, thick } = follow(pose(0, X, up))
    assert.ok(isShorter ? length < 0.9 && thick > 1.1 : length > 1.1 && thick < 0.9, `${length} ${thick}`)
    isAbout(volumeOf(points, BAR.triangles) / volumeOf(BAR.points, BAR.triangles), 1, SAME_VOLUME)
  }
})

test('a muscle is not wrung flat where its two ends turn far apart', () => {
  for (const [degrees, axis] of [[150, Y], [120, X]]) {
    const { points } = follow(pose(degrees, axis))
    isAbout(volumeOf(points, BAR.triangles) / volumeOf(BAR.points, BAR.triangles), 1, SAME_VOLUME)
  }
})

test('a muscle with points at its ends alone goes along with its bones in one piece', () => {
  const few = box([0.02, 0.3, 0.02], 0)
  const hung = bind(few.points, BONES, [0], [1])
  const { points, length } = muscle({ ...few, along: hung.map(({ along }) => along), joints: hung.map(({ pulls }) => pulls) })(together)
  isAbout(length, 1)
  few.points.forEach((point, i) => isAbout(points[i].distanceTo(together().place(point)), 0))
})

const isStart = ({ x, z }) => x * z > 0
test('a muscle that starts and ends at the same place has no length to change', () => {
  // Two opposite edges of the bar follow the one bone and two the other, so at rest both ends have the same middle. Then they part.
  const crossed = muscle({ ...BAR, along: BAR.points.map(point => (isStart(point) ? 0 : 1)), joints: BAR.points.map(point => [[isStart(point) ? 0 : 1, 1]]) })
  const { points, length, thick } = crossed(pose(0, X, 0.1))
  assert.equal(length, 1)
  assert.ok(thick > 0 && thick < 2, `${thick}`)
  assert.ok(points.every(point => point.length() < 0.3))
})

test('a muscle pressed flat still has places', () => {
  for (const point of follow(pressed).points) assert.ok(point.toArray().every(Number.isFinite), `${point.toArray()}`)
})

test('the ends of a bent muscle stay on their bones', () => {
  const moved = pose(90, X)
  const { points } = follow(moved)
  BAR.points.forEach((point, i) => { if (Math.abs(point.y) === 0.15) isAbout(points[i].distanceTo(moved(point.y > 0 ? 0 : 1).place(point)), 0, 0.001) })
})

test('the shoulder blade and the collarbone go along with a raised arm, but not with a hanging one or one that goes straight back', () => {
  const [chest, upperArm, blade, collar] = [0, 1, 2, 3]
  const shoulder = at(0.2, 1.4, 0)
  const rest = { shoulder, elbow: at(0.2, 1.1, 0), inner: at(0.02, 1.4, 0), outer: at(0.17, 1.43, 0), middle: at(0.1, 1.3, 0) }
  const bent = (axis, degrees) => girdle({ rest, chest, upperArm, blade, collar })(movedBy([at(0, 1.2, 0), shoulder], [frame(at(0, 1.2, 0), axis, 0), frame(shoulder, axis, degrees)]))
  const Z = at(0, 0, 1)
  isAbout(turnOf(bent(Z, 20), blade), 0)
  isAbout(turnOf(bent(X, 70), blade), 0)
  // Straight up, one degree to the back or to the front makes no jump.
  isAbout(turnOf(bent(X, 179), blade), turnOf(bent(X, -179), blade), 2)
  const up = bent(Z, 130)
  isAbout(turnOf(up, blade), 40)
  isAbout(up(blade).place(shoulder).distanceTo(shoulder), 0)
  assert.ok(up(blade).place(at(0.1, 1.2, 0)).x > 0.1, 'the lower tip goes outward')
  isAbout(up(collar).place(rest.inner).distanceTo(rest.inner), 0)
  const to = up(blade).place(rest.outer).sub(rest.inner).normalize()
  isAbout(up(collar).place(rest.outer).sub(rest.inner).normalize().distanceTo(to), 0)
})
