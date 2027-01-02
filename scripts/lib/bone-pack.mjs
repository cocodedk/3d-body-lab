// The file with the bones of all bodies, web/public/bones.bin.
//
// Whole numbers only, little-endian, without padding. A text is its length in bytes (u8) and then UTF-8. A place is x, y and z in
// millionths of a metre (i32 each), in neutral, with the axes of the studio. In this order:
//
//   u32    MAGIC, "BONE"
//   u32    VERSION. Another one is another layout.
//   u32 x3 number of joints, of bones and of bodies
//   joints, in the order of the core's skeleton:
//     text   name
//   bones:
//     text   id, the file of the source. No two are the same.
//     text   name in the source. Two can be the same.
//     u16    its joint, by its place in the list above
//     u32    number of points
//     u32    number of triangles
//   triangles, bone after bone. All bodies share them:
//     u16 x3 corners, by their places in the bone's own points, counterclockwise seen from outside
//   bodies, in the order of the core's list:
//     text   id
//     places of all joints. The bones were fitted to these, so they fit no other skeleton.
//     places of all points, bone after bone
import { Vector3 } from 'three'

const MAGIC = 0x454e4f42
const VERSION = 1
const MICRONS_PER_METRE = 1e6

const u8 = value => { const out = Buffer.alloc(1); out.writeUInt8(value); return out }
/** Numbers of so many bytes each, written one after the other. */
const packed = (size, write) => values => { const out = Buffer.alloc(values.length * size); values.forEach((value, i) => write.call(out, value, i * size)); return out }
const u16s = packed(2, Buffer.prototype.writeUInt16LE)
const u32s = packed(4, Buffer.prototype.writeUInt32LE)
const i32s = packed(4, Buffer.prototype.writeInt32LE)
const text = value => { const bytes = Buffer.from(value); return Buffer.concat([u8(bytes.length), bytes]) }
const list = (length, next) => Array.from({ length }, next)
const places = points => i32s(points.flatMap(({ x, y, z }) => [x, y, z].map(metres => Math.round(metres * MICRONS_PER_METRE))))

/** The bones as the file lists them. The left ones are mirrored for the right, so their triangles go around the other way. */
export const bonesToPack = (used, meshes) => used.map(({ file, from, name, follows }) => {
  const { triangles } = meshes.get(from)
  return { id: file, name, joint: follows, triangles: file === from ? triangles : triangles.map(corners => corners.toReversed()) }
})

/**
 * The bytes of the file. `joints` are names, a bone has its `id`, `name`, `joint` and `triangles`, and a body its `id`, the places of its
 * `joints`, and `points`, a list for each bone.
 */
export function packBones({ joints, bones, bodies }) {
  const twice = bones.map(({ id }) => id).filter((id, i, ids) => ids.indexOf(id) !== i)
  if (twice.length) throw Error(`bones packed twice: ${twice}`)
  return Buffer.concat([
    u32s([MAGIC, VERSION, joints.length, bones.length, bodies.length]),
    ...joints.map(text),
    ...bones.flatMap(({ id, name, joint, triangles }, i) => [text(id), text(name), u16s([joints.indexOf(joint)]), u32s([bodies[0].points[i].length, triangles.length])]),
    ...bones.map(({ triangles }) => u16s(triangles.flat())),
    ...bodies.flatMap(body => [text(body.id), places(body.joints), ...body.points.map(places)]),
  ])
}

/** What `packBones` was given, out of the bytes of the file. */
export function unpackBones(bytes) {
  let at = 0
  const read = (size, take) => { const value = take.call(bytes, at); at += size; return value }
  const u16 = () => read(2, bytes.readUInt16LE)
  const u32 = () => read(4, bytes.readUInt32LE)
  const metres = () => read(4, bytes.readInt32LE) / MICRONS_PER_METRE
  const word = () => { const size = read(1, bytes.readUInt8); return bytes.toString('utf8', at, at += size) }
  const placeList = length => list(length, () => new Vector3(metres(), metres(), metres()))

  if (u32() !== MAGIC || u32() !== VERSION) throw Error(`not a file of bones of version ${VERSION}`)
  const [jointCount, boneCount, bodyCount] = [u32(), u32(), u32()]
  const joints = list(jointCount, word)
  const heads = list(boneCount, () => ({ id: word(), name: word(), joint: joints[u16()], points: u32(), triangles: u32() }))
  const bones = heads.map(({ id, name, joint, triangles }) => ({ id, name, joint, triangles: list(triangles, () => [u16(), u16(), u16()]) }))
  const bodies = list(bodyCount, () => ({ id: word(), joints: placeList(jointCount), points: heads.map(({ points }) => placeList(points)) }))
  if (at !== bytes.length) throw Error(`${bytes.length - at} bytes too many`)
  return { joints, bones, bodies }
}
