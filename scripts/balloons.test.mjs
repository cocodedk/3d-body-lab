// The shapes of the muscles: cleaned, shaped by hand, filled for a body and taken under its skin (#163).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { BoxGeometry, SphereGeometry, Vector3 } from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { inflated, underSkin } from './lib/muscle-build.mjs'
import { volumeOf } from './lib/muscle-move.mjs'
import { sheet, straight } from './lib/muscle-sheet.mjs'
import { finelyCut, withoutSpecks } from './lib/muscle-source.mjs'
import { skinField } from './lib/skin-field.mjs'
import { solidOf } from './lib/solid.mjs'
import { openings } from './lib/stitch.mjs'
import { listed } from './lib/studio.mjs'

const isAbout = (value, wanted, near) => assert.ok(Math.abs(value - wanted) <= near, `${value} instead of ${wanted}`)
const at = (...place) => new Vector3(...place)
function meshOf(geometry) {
  for (const name of ['normal', 'uv']) geometry.deleteAttribute(name)
  const { attributes, index } = mergeVertices(geometry)
  return { points: listed(attributes.position.array).map(place => at(...place)), triangles: listed(index.array) }
}
const joined = (one, other) => ({ points: [...one.points, ...other.points], triangles: [...one.triangles, ...other.triangles.map(three => three.map(i => i + one.points.length))] })
const BALL = meshOf(new SphereGeometry(0.03, 24, 16))
/** A slab 200 mm wide and long and 20 mm deep. Its front lies at z = 10 mm. */
const SLAB = meshOf(new BoxGeometry(0.2, 0.2, 0.02))
const FLAT = { from: [at(-0.05, 0.05, 0), at(0.05, 0.05, 0)], to: [at(-0.05, -0.05, 0), at(0.05, -0.05, 0)], thick: 0.01, outward: straight(0, 0, 1) }

/** The depths of what lies around the middle of a sheet. */
const middle = ({ points }) => points.filter(({ x, y }) => Math.hypot(x, y) < 0.02).map(({ z }) => z)

test('a loose speck goes, and a second real part stays', () => {
  const speck = meshOf(new SphereGeometry(0.003, 8, 6).translate(0.1, 0, 0))
  const part = meshOf(new SphereGeometry(0.02, 12, 8).translate(0, 0.1, 0))
  const { points, triangles } = withoutSpecks(joined(joined(BALL, speck), part))
  assert.equal(triangles.length, BALL.triangles.length + part.triangles.length)
  assert.equal(points.length, BALL.points.length + part.points.length)
})

test('long edges are cut, and the mesh stays closed and holds the same', () => {
  const { points, triangles } = finelyCut(SLAB, 0.03)
  assert.equal(openings(triangles).length, 0)
  isAbout(volumeOf(points, triangles), 0.2 * 0.2 * 0.02, 1e-9)
  assert.ok(triangles.every(([a, b, c]) => [[a, b], [b, c], [c, a]].every(([one, other]) => points[one].distanceTo(points[other]) <= 0.03)))
  assert.equal(new Set(points.map(point => point.toArray().map(value => value.toFixed(6)).join())).size, points.length)
})

test('a sheet is closed, the right way round, and thickest in its middle', () => {
  const { points, triangles, along } = finelyCut(sheet(FLAT), 0.005)
  points.forEach(({ y }, i) => isAbout(along[i], (0.05 - y) / 0.1, 0.02))
  assert.equal(openings(triangles).length, 0)
  const volume = volumeOf(points, triangles)
  assert.ok(volume > 0.3 * 1e-4 && volume < 1e-4, `${volume}`)
  isAbout(Math.max(...points.map(({ z }) => z)), 0.005, 0.0001)
})

test('a sheet lies over one thing and under another, without touching it', () => {
  assert.ok(Math.min(...middle(sheet({ ...FLAT, over: [SLAB] }))) >= 0.0099)
  assert.ok(Math.max(...middle(sheet({ ...FLAT, under: [SLAB] }))) <= -0.0099)
})

test('a bone tells the nearest place on it, and how deep another is in it', () => {
  const { nearest, deep } = solidOf(SLAB)
  isAbout(nearest(at(0, 0, 0.05)).at.distanceTo(at(0, 0, 0.01)), 0, 1e-6)
  isAbout(nearest(at(0, 0, 0.05)).off, 0.04, 1e-6)
  isAbout(deep(at(0.01, 0.02, 0.004)), 0.006, 1e-6)
  assert.equal(deep(at(0.01, 0.02, 0.011)), 0)
})

test('a muscle is filled to the share a body has, and its ends stay as they are', () => {
  const along = BALL.points.map(({ y }) => (0.03 - y) / 0.06)
  for (const share of [0.75, 1.2]) {
    const points = inflated({ ...BALL, along }, share)
    isAbout(volumeOf(points, BALL.triangles) / volumeOf(BALL.points, BALL.triangles), share, 0.005)
    BALL.points.forEach((point, i) => { if (Math.abs(point.y) > 0.0299) isAbout(points[i].distanceTo(point), 0, 1e-4) })
  }
})

test('what is near the skin or out of it goes under it in the same order, and what is deep stays', () => {
  const field = skinField(meshOf(new BoxGeometry(0.2, 0.2, 0.2)))
  const heights = [0.05, 0.085, 0.095, 0.1001, 0.12]
  const moved = underSkin(heights.map(y => at(0.01, y, 0.013)), field).map(({ y }) => y)
  isAbout(moved[0], 0.05, 1e-9)
  isAbout(moved[1], 0.085, 1e-9)
  assert.ok(moved.every((y, i) => y < 0.1 && (!i || y > moved[i - 1])), `${moved}`)
})
