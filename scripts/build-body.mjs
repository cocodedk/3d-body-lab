// Turns the MakeHuman mesh and its body shapes into web/public/bodies/: each body's skin, standing on its own joints.
// The last step of `npm run body`, run by hand after a change to the skeleton. The results are committed.
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { changedPoints, meshOf, readWeights } from './lib/body-source.mjs'
import { audit, auditChange } from './lib/audit-body.mjs'
import { makeBody } from './lib/make-body.mjs'
import { lining, shrinkMouth } from './lib/mouth.mjs'
import { bodies, restingJoints } from './lib/resting-joints.mjs'

const OUT = 'web/public/bodies'
const FROZEN = 'assets/body-order.json'
const PATTERNS = { adult: 'neutral', child: 'girl' } // The bodies the triangles of the others are cut on.
const MAGIC = 0x59444f42 // BODY
const MICRONS_PER_METRE = 1e6
const HEADER_BYTES = 32
const POINT_BYTES = 20
const PLACE_BYTES = 12
const CORNER_BYTES = 2
const CHANGE_BYTES = 6
const CHANGE_STEPS_PER_METRE = 1e5

/** Whole numbers only, little-endian: the core reads them back without rounding. The layout is in core/body.blood. */
function packed({ joints, points, parts, changes }) {
  const corners = parts.flat(2)
  const out = Buffer.alloc(HEADER_BYTES + joints.length * PLACE_BYTES + points.length * POINT_BYTES + corners.length * CORNER_BYTES + changes.length * points.length * CHANGE_BYTES)
  let at = 0
  const place = metres => { for (const value of metres) at = out.writeInt32LE(Math.round(value * MICRONS_PER_METRE), at) }
  for (const count of [MAGIC, joints.length, points.length, ...parts.map(part => part.length * 3)]) at = out.writeUInt32LE(count, at)
  joints.forEach(({ place: metres }) => place(metres))
  for (const { place: metres, bones, weights } of points) {
    place(metres)
    for (const value of [...bones, ...weights]) at = out.writeUInt8(value, at)
  }
  for (const corner of corners) at = out.writeUInt16LE(corner, at)
  for (const value of changes.flat(2)) at = out.writeInt16LE(Math.round(value * CHANGE_STEPS_PER_METRE), at)
  return out
}

/** Shapes and corrections are stored by point number, so they stop fitting when the points or triangles come in another order. */
function checkOrder(id, { points, parts }) {
  const order = createHash('sha256').update(JSON.stringify([points.length, parts])).digest('hex')
  if (order !== frozen[id]) throw Error(`${id}: the order of the points or triangles is no longer the one in ${FROZEN}, but ${order}`)
}

const frozen = JSON.parse(readFileSync(FROZEN, 'utf8'))
const weights = await readWeights()
const adult = await meshOf(PATTERNS.adult)
const suit = await meshOf(PATTERNS.child)
const mouth = lining(adult)
mkdirSync(OUT, { recursive: true })
for (const [kind, { id, child }] of bodies.entries()) {
  const joints = restingJoints(kind)
  const mesh = await meshOf(id)
  shrinkMouth(mesh, mouth)
  const body = makeBody({ mesh, changedPoints: await changedPoints(id, mesh), weights, joints, suited: child, pattern: child ? suit : adult })
  audit(id, body)
  for (const [i, change] of body.changes.entries()) auditChange(`${id}, change ${i + 1}`, body, change)
  checkOrder(id, body)
  const bytes = packed({ joints, ...body })
  writeFileSync(`${OUT}/${id}.bin`, bytes)
  console.log(`${id}: ${body.points.length} points, ${body.parts.map(part => part.length)} triangles of skin, white, iris, pupil and suit, ${bytes.length} bytes`)
}
