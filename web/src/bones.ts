// The solid bones inside the arms and the legs: their picture. The core says where each one is.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { BoneShape } from './bone-calls'
import type { Editor } from './editor'

const LOOK = { color: 0xe9dfc7, roughness: 0.6 }
const END_SEGMENTS = 6
const ROUND_SEGMENTS = 16
/** The way a capsule of three.js lies before it is turned. */
const UPRIGHT = new THREE.Vector3(0, 1, 0)

function solid({ from, to, radius }: BoneShape) {
  const start = new THREE.Vector3().fromArray(from)
  const along = new THREE.Vector3().fromArray(to).sub(start)
  const middle = start.addScaledVector(along, 0.5)
  return new THREE.CapsuleGeometry(radius, along.length(), END_SEGMENTS, ROUND_SEGMENTS)
    .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UPRIGHT, along.normalize()))
    .translate(middle.x, middle.y, middle.z)
}

export function makeBones(editor: Editor) {
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial(LOOK))
  mesh.visible = false

  /** Takes the bones along with the pose and the measurements while they show. */
  function bend() {
    if (!mesh.visible) return
    mesh.geometry.dispose()
    mesh.geometry = mergeGeometries(editor.boneShapes().map(solid))
  }
  function show(on: boolean) {
    mesh.visible = on
    bend()
  }
  return { mesh, bend, show }
}
