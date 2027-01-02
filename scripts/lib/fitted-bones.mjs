// The bones of the source with as few triangles as we use, and where they lie in one of our bodies.
import { readFileSync } from 'node:fs'
import { Vector3 } from 'three'
import { readJson } from './blender.mjs'
import { fitBones } from './bone-fit.mjs'
import { landmarksOf, MESHES, readBone, reduced, usedBones } from './bone-source.mjs'
import { skinOf } from './studio.mjs'

/** All bones of a body together have no more than this. */
export const BONE_TRIANGLES = 50_000

const map = readJson('assets/bones-map.json')

/** Meshes of the source, by their files. */
export const readMeshes = files => new Map(files.map(file => [file, readBone(readFileSync(`${MESHES}/${file}.obj`, 'utf8'), map.middle_x)]))

/** The `used` bones and those of them that are `fitted`, the left ones and the middle, with their `whole` meshes and the smaller ones, `meshes`. */
export async function sourceBones() {
  const used = usedBones(map)
  const fitted = used.filter(({ file, from }) => file === from)
  const whole = readMeshes(fitted.map(({ file }) => file))
  return { used, fitted, whole, landmarks: landmarksOf(map), ...await reduced(used, whole, BONE_TRIANGLES) }
}

/** Fits the bones to a body. `joints` are its places at rest by their names, and `worn` is what the studio said when it put the body on. */
export function fitTo(source, editor, kind, worn) {
  editor.chooseBody(kind)
  const places = editor.frames(true).map(([x, y, z]) => new Vector3(x, y, z))
  const joints = Object.fromEntries(editor.bones.map(({ joint }, i) => [joint, places[i]]))
  return { joints, ...fitBones(source, { joints, skin: skinOf(editor, worn.corners) }) }
}

/** The fitted bones of a body as meshes, by their files. */
export const meshesIn = ({ fitted, meshes }, { moves }) => new Map(fitted.map(({ file }) => {
  const { points, triangles } = meshes.get(file)
  return [file, { points: points.map(moves.get(file)), triangles }]
}))
