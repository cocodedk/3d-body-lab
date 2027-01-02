// How far a bone gets out of a closed skin, or how much room it has in it, on boxes where that is plain to see (#159).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { BoxGeometry, OctahedronGeometry, Vector3 } from 'three'
import { EXACT_METRES, inside, reachIn } from './lib/skin-reach.mjs'
import { listed } from './lib/studio.mjs'

/** A box as tall as given, its middle at a place. */
function box([wide, tall, deep], place) {
  const { attributes, index } = new BoxGeometry(wide, tall, deep).translate(...place)
  return [listed(attributes.position.array).map(point => new Vector3(...point)), listed(index.array)]
}
/** 100 mm wide, 200 mm tall and 60 mm deep around the middle. */
const SKIN = box([0.1, 0.2, 0.06], [0, 0, 0])
const reachOf = reachIn(...SKIN)
/** A bone with six tips, each 10 mm from its middle. */
function bone(x) {
  const points = listed(new OctahedronGeometry(0.01).translate(x, 0, 0).attributes.position.array).map(point => new Vector3(...point))
  return [points, listed(Uint32Array.from(points.keys()))]
}
const isAbout = (metres, wanted) => assert.ok(Math.abs(metres - wanted) <= EXACT_METRES, `${metres} instead of ${wanted}`)

test('a bone inside has the room to the nearest skin', () => {
  const { reach, share, on } = reachOf(...bone(0.03))
  isAbout(reach, -0.01)
  isAbout(on.x, 0.05)
  assert.equal(share, 0)
})

test('a bone that comes out is measured where it is farthest from the skin', () => {
  const { reach, share, place } = reachOf(...bone(0.048))
  isAbout(reach, 0.008)
  isAbout(place.x, 0.058)
  assert.ok(share > 0 && share < 1)
})

test('a bone that lies beside the body is wholly outside', () => {
  const { reach, share } = reachOf(...bone(0.07))
  isAbout(reach, 0.03)
  assert.equal(share, 1)
})

test('a bone from leg to leg comes out in between, though its ends are inside', () => {
  const [left, right] = [0.05, -0.05].map(x => box([0.06, 0.2, 0.06], [x, 0, 0]))
  const legs = reachIn([...left[0], ...right[0]], [...left[1], ...right[1].map(corners => corners.map(i => i + left[0].length))])
  const { reach, place } = legs(...box([0.1, 0.01, 0.01], [0, 0, 0]))
  isAbout(reach, 0.02)
  isAbout(place.x, 0)
})

test('a part of the bone can be left out', () => {
  const { reach, share } = reachOf(...bone(0.048), ({ middle }) => middle.x < 0.05)
  assert.ok(reach <= 0)
  assert.equal(share, 0)
})

test('a tip that counts is measured though the middle of its face is left out', () => {
  isAbout(reachOf(...bone(0.045), ({ middle }) => middle.x > 0.051).reach, 0.005)
})

test('a place is inside or outside the closed skin', () => {
  assert.ok(inside(new Vector3(0.049, 0, 0), ...SKIN))
  assert.ok(!inside(new Vector3(0.051, 0, 0), ...SKIN))
})
