// Draws the body the core describes: skin on bones, the skeleton, and the arc and handle of the selected movement.
import * as THREE from 'three'
import { BODY_ROW, type Bodies } from './body'
import type { Editor } from './editor'

const COLOURS = { bone: 0x8fb7c9, arc: 0xa0f2cf, handle: 0xffcf82 }
// In the order of the parts of a body: skin, white, iris, pupil, suit.
const PARTS = [
  { color: 0xd8c3b0, roughness: 0.75 },
  { color: 0xf4f2ec, roughness: 0.3 },
  { color: 0x5b7f95, roughness: 0.3 },
  { color: 0x0c0f12, roughness: 0.2 },
  { color: 0x4d6b78, roughness: 0.85 },
]
const ARC_RADIUS_METRES = 0.2
const ARC_STEPS = 48
const HANDLE_RADIUS_METRES = 0.018
const ONE = new THREE.Vector3(1, 1, 1)

const matrixOf = (frame: number[], to = new THREE.Matrix4()) =>
  to.compose(new THREE.Vector3().fromArray(frame), new THREE.Quaternion().fromArray(frame, 3), ONE)

export function makeFigure(editor: Editor, bodies: Bodies) {
  const group = new THREE.Group()
  const materials = PARTS.map(look => new THREE.MeshStandardMaterial(look))
  const bones = editor.frames().map(() => {
    const bone = new THREE.Bone()
    // The core gives world frames, so three.js must not work them out again.
    bone.matrixWorldAutoUpdate = false
    return bone
  })
  let selected = -1

  const arc = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: COLOURS.arc, depthTest: false }))
  const handle = new THREE.Mesh(
    new THREE.SphereGeometry(HANDLE_RADIUS_METRES, 24, 16),
    new THREE.MeshBasicMaterial({ color: COLOURS.handle, depthTest: false }),
  )
  arc.renderOrder = handle.renderOrder = 1
  const links = editor.bones.flatMap(({ parent }, i) => (parent === null ? [] : [parent, i]))
  const places = new THREE.Float32BufferAttribute(new Float32Array(editor.bones.length * 3), 3)
  const skeleton = new THREE.LineSegments(
    new THREE.BufferGeometry().setAttribute('position', places).setIndex(links),
    new THREE.LineBasicMaterial({ color: COLOURS.bone, depthTest: false }),
  )
  skeleton.frustumCulled = false
  group.add(arc, handle, skeleton)

  const skin = new THREE.SkinnedMesh(new THREE.BufferGeometry(), materials)
  skin.frustumCulled = false
  group.add(skin)
  let worn = -1

  /** Puts the surface of one body on the bones, where they rest in that body. */
  function wear(kind: number) {
    const { points, corners, parts } = bodies.get(kind)
    const table = new THREE.InterleavedBuffer(points, BODY_ROW)
    const column = (size: number, start: number) => new THREE.InterleavedBufferAttribute(table, size, start)
    const geometry = new THREE.BufferGeometry()
      .setAttribute('position', column(3, 0))
      .setAttribute('skinIndex', column(4, 3))
      .setAttribute('skinWeight', column(4, 7))
      .setIndex(new THREE.BufferAttribute(corners, 1))
    parts.reduce((start, count, part) => (geometry.addGroup(start, count, part), start + count), 0)
    geometry.computeVertexNormals()
    skin.geometry.dispose()
    skin.geometry = geometry
    skin.skeleton?.dispose()
    skin.bind(new THREE.Skeleton(bones, editor.frames(true).map(frame => matrixOf(frame).invert())), new THREE.Matrix4())
    worn = kind
  }

  /** Moves the bones, the arc and the handle to the current body and pose. The skin follows its bones. */
  function bend() {
    if (editor.body() !== worn) wear(editor.body())
    const frames = editor.frames()
    frames.forEach((frame, i) => {
      matrixOf(frame, bones[i]!.matrixWorld)
      places.setXYZ(i, frame[0]!, frame[1]!, frame[2]!)
    })
    places.needsUpdate = true
    const points = selected < 0 ? [] : editor.arc(selected, ARC_RADIUS_METRES, ARC_STEPS)
    arc.visible = handle.visible = points.length > 0
    if (!arc.visible) return
    arc.geometry.dispose()
    arc.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(points.slice(0, -3), 3))
    handle.position.fromArray(points, points.length - 3)
  }

  /** Shows the arc and handle of one movement; -1 hides them. */
  function select(motion: number) {
    selected = motion
    bend()
  }

  bend()
  return { group, handle, skeleton, bend, select }
}

export type Figure = ReturnType<typeof makeFigure>
