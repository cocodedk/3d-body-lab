// Turns the MakeHuman base mesh into web/public/body.bin: our skin, standing on our joints in neutral.
// Run by hand after a change to the skeleton: `npm run body`. The result is committed, so nobody else needs to.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { makeBody } from './lib/make-body.mjs'
import { readMesh } from './lib/mesh-reader.mjs'
import { restingJoints } from './lib/resting-joints.mjs'

const CACHE = 'build/body-source'
const OUT = 'web/public/body.bin'
const MAGIC = 0x59444f42 // BODY
const MICRONS_PER_METRE = 1e6
const HEADER_BYTES = 20
const POINT_BYTES = 20
const PLACE_BYTES = 12
const CORNER_BYTES = 2

async function source({ url, sha256 }) {
  mkdirSync(CACHE, { recursive: true })
  const file = `${CACHE}/${url.split('/').at(-1)}`
  if (!existsSync(file)) {
    const answer = await fetch(url)
    if (!answer.ok) throw Error(`${url}: ${answer.status}`)
    writeFileSync(file, Buffer.from(await answer.arrayBuffer()))
  }
  const bytes = readFileSync(file)
  const found = createHash('sha256').update(bytes).digest('hex')
  if (found !== sha256) throw Error(`${file} is not the file in assets/body-source.json: ${found}`)
  return bytes.toString()
}

/** Whole numbers only, little-endian: the core reads them back without rounding. The layout is in core/body.blood. */
function packed({ joints, points, skin, eyes }) {
  const corners = [...skin, ...eyes]
  const out = Buffer.alloc(HEADER_BYTES + joints.length * PLACE_BYTES + points.length * POINT_BYTES + corners.length * CORNER_BYTES)
  let at = 0
  const place = metres => { for (const value of metres) at = out.writeInt32LE(Math.round(value * MICRONS_PER_METRE), at) }
  for (const count of [MAGIC, joints.length, points.length, skin.length, eyes.length]) at = out.writeUInt32LE(count, at)
  joints.forEach(({ place: metres }) => place(metres))
  for (const { place: metres, bones, weights } of points) {
    place(metres)
    for (const value of [...bones, ...weights]) at = out.writeUInt8(value, at)
  }
  for (const corner of corners) at = out.writeUInt16LE(corner, at)
  return out
}

const { mesh, weights } = JSON.parse(readFileSync('assets/body-source.json', 'utf8')).files
const joints = await restingJoints('web/public/core.wasm')
const body = makeBody(readMesh(await source(mesh)), JSON.parse(await source(weights)).weights, joints)
const bytes = packed({ joints, ...body })
writeFileSync(OUT, bytes)
console.log(`${OUT}: ${body.points.length} points, ${body.skin.length / 3} skin and ${body.eyes.length / 3} eye triangles, ${bytes.length} bytes`)
