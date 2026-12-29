// Turns the MakeHuman mesh and its body shapes into web/public/bodies/: each body's skin, standing on its own joints.
// The last step of `npm run body`, run by hand after a change to the skeleton. The results are committed.
import { mkdirSync, writeFileSync } from 'node:fs'
import { meshOf, readWeights } from './lib/body-source.mjs'
import { makeBody } from './lib/make-body.mjs'
import { bodyNames, restingJoints } from './lib/resting-joints.mjs'
import { scaleOf } from './lib/stand-body.mjs'

const OUT = 'web/public/bodies'
/** Children wear a suit that is part of them. */
const SUITED = ['girl', 'boy']
const MAGIC = 0x59444f42 // BODY
const MICRONS_PER_METRE = 1e6
const HEADER_BYTES = 24
const POINT_BYTES = 20
const PLACE_BYTES = 12
const CORNER_BYTES = 2

/** Whole numbers only, little-endian: the core reads them back without rounding. The layout is in core/body.blood. */
function packed({ joints, points, parts }) {
  const corners = parts.flat()
  const out = Buffer.alloc(HEADER_BYTES + joints.length * PLACE_BYTES + points.length * POINT_BYTES + corners.length * CORNER_BYTES)
  let at = 0
  const place = metres => { for (const value of metres) at = out.writeInt32LE(Math.round(value * MICRONS_PER_METRE), at) }
  for (const count of [MAGIC, joints.length, points.length, ...parts.map(part => part.length)]) at = out.writeUInt32LE(count, at)
  joints.forEach(({ place: metres }) => place(metres))
  for (const { place: metres, bones, weights } of points) {
    place(metres)
    for (const value of [...bones, ...weights]) at = out.writeUInt8(value, at)
  }
  for (const corner of corners) at = out.writeUInt16LE(corner, at)
  return out
}

const weights = await readWeights()
const metresPerUnit = scaleOf(await meshOf('neutral'))
mkdirSync(OUT, { recursive: true })
for (const [kind, name] of (await bodyNames()).entries()) {
  const joints = await restingJoints(kind)
  const body = makeBody({ mesh: await meshOf(name), weights, joints, metresPerUnit, suited: SUITED.includes(name) })
  const bytes = packed({ joints, ...body })
  writeFileSync(`${OUT}/${name}.bin`, bytes)
  console.log(`${name}: ${body.points.length} points, ${body.parts.map(part => part.length / 3)} triangles of skin, eyes and suit, ${bytes.length} bytes`)
}
