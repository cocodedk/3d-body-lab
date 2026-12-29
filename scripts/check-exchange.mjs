// P02: both files must put every marked point where fixtures/arm-landmarks.json, worked out by hand, puts it:
// at rest, and with the elbow and the finger bent.
import { Quaternion } from 'three'
import { compare, expected, jointsOf, marked, read, report } from './lib/arm-reader.mjs'

const { material, weights } = expected
/** The share each joint has in each marked point, and how the arm looks. */
function compareRecord(mesh) {
  const { color, roughness, metalness, name } = mesh.material
  const numbers = [...color.toArray(), roughness, metalness]
  report(name === material.name && [...material.colour, material.roughness, material.metalness].every((want, i) => Math.abs(want - numbers[i]) < 1e-6), 'material as recorded')
  const { skinIndex, skinWeight } = mesh.geometry.attributes
  const right = mesh.userData.landmarks.filter(({ name, vertex }) => {
    const found = {}
    for (let k = 0; k < 4; k++) if (skinWeight.getComponent(vertex, k)) found[mesh.skeleton.bones[skinIndex.getComponent(vertex, k)].name] = skinWeight.getComponent(vertex, k)
    return Object.keys(found).length === Object.keys(weights[name]).length && Object.entries(weights[name]).every(([joint, share]) => found[joint] === share)
  })
  report(right.length === Object.keys(weights).length, `weights as recorded: ${right.length} places`)
}

const still = await read('fixtures/arm-static.glb')
compare('still arm', marked(still.mesh), expected.landmarks, 'rest')

const { scene, mesh } = await read('fixtures/arm-skinned.glb')
report(mesh.isSkinnedMesh === true, 'the second arm has a skeleton')
compareRecord(mesh)
compare('skeleton at rest', jointsOf(scene), expected.joints, 'rest')
compare('skin at rest', marked(mesh), expected.landmarks, 'rest')
for (const [name, turn] of Object.entries(expected.bend)) scene.getObjectByName(name).quaternion.copy(new Quaternion(...turn))
scene.updateMatrixWorld(true)
compare('skeleton bent', jointsOf(scene), expected.joints, 'bent')
compare('skin bent', marked(mesh), expected.landmarks, 'bent')
