// Marks a still file of the studio: the left hand red and the right foot blue, so that a picture shows which side is which.
import { partsOf, withText } from './glb.mjs'
import { MOST_JOINTS } from './weights.mjs'

const LEFT_HAND = /^(Wrist|Thumb|Index|Middle|Ring|Little).*\.L$/
const RIGHT_FOOT = /^(Ankle|BigToe|Toe).*\.R$/
const NUMBER_BYTES = 4
const MARKS = [
  { name: 'Left hand', of: LEFT_HAND, colour: [0.8, 0.02, 0.02, 1] },
  { name: 'Right foot', of: RIGHT_FOOT, colour: [0.02, 0.05, 0.8, 1] },
]

/** `rigged` is the same body with its skeleton: its points and triangles come in the same order, and it says which joint moves each. */
export function marked(still, rigged) {
  const rig = partsOf(rigged)
  const { json, read, file } = partsOf(still)
  const names = rig.json.skins[0].joints.map(node => rig.json.nodes[node].name)
  const { JOINTS_0, WEIGHTS_0 } = rig.json.meshes[0].primitives[0].attributes
  const [joints, weights] = [rig.read(JOINTS_0), rig.read(WEIGHTS_0)]
  const nameOf = point => {
    const own = [...weights.subarray(point * MOST_JOINTS, (point + 1) * MOST_JOINTS)]
    return names[joints[point * MOST_JOINTS + own.indexOf(Math.max(...own))]]
  }
  const [skin] = json.meshes[0].primitives
  const corners = read(skin.indices)
  const groups = [[], ...MARKS.map(() => [])]
  for (let i = 0; i < corners.length; i += 3) {
    const triangle = corners.slice(i, i + 3)
    groups[1 + MARKS.findIndex(({ of }) => [...triangle].every(point => of.test(nameOf(point))))].push(...triangle)
  }
  // The triangles keep their place in the file and only change their order.
  corners.set(groups.flat())
  const accessor = json.accessors[skin.indices]
  let offset = 0
  groups.forEach((group, i) => {
    const part = { ...accessor, byteOffset: offset, count: group.length }
    offset += group.length * NUMBER_BYTES
    if (i === 0) return Object.assign(accessor, part)
    const { name, colour } = MARKS[i - 1]
    json.materials.push({ ...json.materials[skin.material], name, pbrMetallicRoughness: { ...json.materials[skin.material].pbrMetallicRoughness, baseColorFactor: colour } })
    json.accessors.push(part)
    json.meshes[0].primitives.push({ ...skin, indices: json.accessors.length - 1, material: json.materials.length - 1 })
  })
  return withText(file, () => JSON.stringify(json))
}
