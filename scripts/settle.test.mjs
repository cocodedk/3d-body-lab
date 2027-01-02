// A placed piece is taken under a closed skin, and the skin tells how far out a place is, on boxes where that is plain to see (#159).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { BoxGeometry, Vector3 } from 'three'
import { FLESH_METRES, settle } from './lib/bone-settle.mjs'
import { skinField } from './lib/skin-field.mjs'
import { listed } from './lib/studio.mjs'

/** 100 mm wide, 200 mm tall and 60 mm deep around the middle. */
const { attributes, index } = new BoxGeometry(0.1, 0.2, 0.06)
const out = skinField({ points: listed(attributes.position.array).map(place => new Vector3(...place)), triangles: listed(index.array) })
/** A place is as good as another within this. */
const NEAR = 0.0001
const UPWARD = new Vector3(0, 1, 0)
const vectors = places => places.map(place => new Vector3(...place))
const isAbout = (value, wanted) => assert.ok(Math.abs(value - wanted) < NEAR, `${value} instead of ${wanted}`)
const isUnder = places => assert.ok(places.every(place => out(place).out < NEAR - FLESH_METRES))

test('the skin tells how far out a place is, and the way in', () => {
  const [inside, outside, deep] = [0.04, 0.06, 0].map(x => out(new Vector3(x, 0, 0)))
  isAbout(inside.out, -0.01)
  isAbout(outside.out, 0.01)
  assert.deepEqual([inside, outside].map(({ inward }) => inward.toArray()), [[-1, 0, 0], [-1, 0, 0]])
  assert.ok(deep.out < inside.out && !deep.inward)
  assert.throws(() => out(new Vector3(0.3, 0, 0)), /out of the skin/)
})

test('a piece that comes out at the side is moved straight in, as thick as it was', () => {
  const piece = vectors([[0.058, 0, 0], [0.038, 0, 0], [0.048, 0.01, 0], [0.048, -0.01, 0], [0.048, 0, 0.01], [0.048, 0, -0.01]])
  const { carried, kept } = settle(piece, out, {})
  assert.equal(kept, 1)
  isUnder(piece.map(carried))
  for (const place of piece) assert.ok(carried(place).sub(place).distanceTo(new Vector3(-0.008 - FLESH_METRES, 0, 0)) < NEAR)
})

test('a piece of the middle does not go sideways: it gets smaller about the middle', () => {
  const piece = vectors([[0.055, 0, 0], [-0.03, 0, 0], [0, 0.01, 0], [0, -0.01, 0]])
  const { carried, kept } = settle(piece, out, { middle: true })
  isAbout(kept, (0.05 - FLESH_METRES) / 0.055)
  isUnder(piece.map(carried))
  isAbout(carried(piece[2]).x, 0)
})

test('a piece along a line gets thinner only where the skin is tight', () => {
  const piece = vectors([[0, 0.08, 0.035], [0, 0.08, -0.035], [0, -0.08, 0.01], [0, -0.08, -0.01]])
  const { carried, kept } = settle(piece, out, { along: UPWARD })
  isAbout(kept, (0.03 - FLESH_METRES) / 0.035)
  isUnder(piece.map(carried))
  assert.ok(piece.slice(2).every(place => carried(place).distanceTo(place) < NEAR))
})
