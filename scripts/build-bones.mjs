// #159: fits the bones of the source to the five bodies and packs them, `nice -n 19 node scripts/build-bones.mjs`. Run by hand after a
// change to the mapping or to a skeleton. It needs build/bones-source/ and downloads nothing. The result is committed.
//
// How a bone is placed is written in lib/bone-fit.mjs, and the layout of the file in lib/bone-pack.mjs.
import { readFileSync, writeFileSync } from 'node:fs'
import { Vector3 } from 'three'
import { report } from './lib/arm-reader.mjs'
import { mm, readJson } from './lib/blender.mjs'
import { fitBones } from './lib/bone-fit.mjs'
import { bonesToPack, packBones } from './lib/bone-pack.mjs'
import { landmarksOf, MESHES, readBone, reduced, trianglesIn, usedBones } from './lib/bone-source.mjs'
import { openStudio, skinOf } from './lib/studio.mjs'

const OUT = 'web/public/bones.bin'
const MOST_TRIANGLES = 50_000
const MOST_BYTES = 10 * 1024 * 1024
/** So many of the joints that a bone end lies farthest off are named. */
const FARTHEST = 8

const map = readJson('assets/bones-map.json')
const used = usedBones(map)
const whole = new Map(used.filter(({ file, from }) => file === from).map(({ file }) => [file, readBone(readFileSync(`${MESHES}/${file}.obj`, 'utf8'), map.middle_x)]))
const { meshes, moved } = await reduced(used, whole, MOST_TRIANGLES)
const triangles = trianglesIn(used, meshes)
report(triangles <= MOST_TRIANGLES, `${used.length} bones, ${triangles} triangles in each body, of ${trianglesIn(used, whole)} in the source; surfaces may have moved about ${mm(moved)}, as the simplifier counts`)

const { editor, bodies: worn } = openStudio()
const names = editor.bones.map(({ joint }) => joint)
const landmarks = landmarksOf(map)
const vectors = places => places.map(([x, y, z]) => new Vector3(x, y, z))
const bodies = editor.bodies.map(({ id }, kind) => {
  editor.chooseBody(kind)
  const joints = vectors(editor.frames(true))
  const skin = skinOf(editor, worn[kind].corners)
  const { points, size, off, kept } = fitBones({ used, landmarks, meshes }, { joints: Object.fromEntries(names.map((name, i) => [name, joints[i]])), skin })
  const farthest = Object.entries(off).toSorted(([, a], [, b]) => b - a).slice(0, FARTHEST).map(([name, far]) => `${name} ${mm(far)}`)
  const thinner = Object.entries(kept).map(([piece, share]) => `${piece} ${share.toFixed(2)}`)
  console.log(`${id}: thickness ${size.toFixed(3)}; bone ends farthest off our joints: ${farthest.join(', ')}; thinner than that: ${thinner.join('; ') || 'none'}`)
  return { id, joints, points }
})

const bytes = packBones({ joints: names, bones: bonesToPack(used, meshes), bodies })
report(bytes.length <= MOST_BYTES, `${OUT}: ${bytes.length} bytes`)
writeFileSync(OUT, bytes)
