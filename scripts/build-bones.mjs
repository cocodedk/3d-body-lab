// #159: fits the bones of the source to the five bodies and packs them, `nice -n 19 node scripts/build-bones.mjs`. Run by hand after a
// change to the mapping or to a skeleton. It needs build/bones-source/ and downloads nothing. The result is committed.
//
// How a bone is placed is written in lib/bone-fit.mjs, and the layout of the file in lib/bone-pack.mjs.
import { writeFileSync } from 'node:fs'
import { report } from './lib/arm-reader.mjs'
import { mm } from './lib/blender.mjs'
import { bonesToPack, packBones } from './lib/bone-pack.mjs'
import { trianglesIn } from './lib/bone-source.mjs'
import { BONE_TRIANGLES, fitTo, sourceBones } from './lib/fitted-bones.mjs'
import { openStudio } from './lib/studio.mjs'

const OUT = 'web/public/bones.bin'
const MOST_BYTES = 10 * 1024 * 1024
/** So many of the joints that a bone end lies farthest off are named. */
const FARTHEST = 8

const source = await sourceBones()
const { used, whole, meshes, moved } = source
const triangles = trianglesIn(used, meshes)
report(triangles <= BONE_TRIANGLES, `${used.length} bones, ${triangles} triangles in each body, of ${trianglesIn(used, whole)} in the source; surfaces may have moved about ${mm(moved)}, as the simplifier counts`)

const { editor, bodies: worn } = openStudio()
const bodies = editor.bodies.map(({ id }, kind) => {
  const { joints, points, size, off, kept } = fitTo(source, editor, kind, worn[kind])
  const farthest = Object.entries(off).toSorted(([, a], [, b]) => b - a).slice(0, FARTHEST).map(([name, far]) => `${name} ${mm(far)}`)
  const thinner = Object.entries(kept).map(([piece, share]) => `${piece} ${share.toFixed(2)}`)
  console.log(`${id}: thickness ${size.toFixed(3)}; bone ends farthest off our joints: ${farthest.join(', ')}; thinner than that: ${thinner.join('; ') || 'none'}`)
  return { id, joints: Object.values(joints), points }
})

const bytes = packBones({ joints: editor.bones.map(({ joint }) => joint), bones: bonesToPack(used, meshes), bodies })
report(bytes.length <= MOST_BYTES, `${OUT}: ${bytes.length} bytes`)
writeFileSync(OUT, bytes)
