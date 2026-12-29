// P02: both files must put every marked point where fixtures/arm-landmarks.json, worked out by hand, puts it:
// at rest, and with the elbow and the finger bent.
import { Quaternion } from 'three'
import { compare, expected, jointsOf, marked, read, report } from './lib/arm-reader.mjs'

const still = await read('fixtures/arm-static.glb')
compare('still arm', marked(still.mesh), expected.landmarks, 'rest')

const { scene, mesh } = await read('fixtures/arm-skinned.glb')
report(mesh.isSkinnedMesh === true, 'the second arm has a skeleton')
compare('skeleton at rest', jointsOf(scene), expected.joints, 'rest')
compare('skin at rest', marked(mesh), expected.landmarks, 'rest')
for (const [name, turn] of Object.entries(expected.bend)) scene.getObjectByName(name).quaternion.copy(new Quaternion(...turn))
scene.updateMatrixWorld(true)
compare('skeleton bent', jointsOf(scene), expected.joints, 'bent')
compare('skin bent', marked(mesh), expected.landmarks, 'bent')
