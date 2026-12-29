// Draws the body the core describes: skin on bones, the skeleton, and the arc and handle of the selected movement.
import * as THREE from 'three'
import type { Editor } from './editor'

const COLOURS = { skin: 0xd8c3b0, bone: 0x8fb7c9, arc: 0xa0f2cf, handle: 0xffcf82 }
const ARC_RADIUS_METRES = 0.2
const ARC_STEPS = 48
const HANDLE_RADIUS_METRES = 0.018
const ONE = new THREE.Vector3(1, 1, 1)

const matrixOf = (frame: number[], to = new THREE.Matrix4()) =>
  to.compose(new THREE.Vector3().fromArray(frame), new THREE.Quaternion().fromArray(frame, 3), ONE)

export function makeFigure(editor: Editor) {
  const group = new THREE.Group()
  const material = new THREE.MeshStandardMaterial({ color: COLOURS.skin, roughness: 0.75 })
  const bones = editor.frames().map(() => {
    const bone = new THREE.Bone()
    // The core gives world frames, so three.js must not work them out again.
    bone.matrixWorldAutoUpdate = false
    return bone
  })
  let body: THREE.SkinnedMesh | undefined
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

  /** Rebuilds the skin. Needed after a change of shape, not after a bend. */
  function reshape() {
    const { rows, rowLength, triangles } = editor.skin()
    const table = new THREE.InterleavedBuffer(rows, rowLength)
    const count = rows.length / rowLength
    const four = (fill: (row: number) => number[]) =>
      Array.from({ length: count }, (_, i) => [...fill(i * rowLength), 0, 0]).flat()
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.InterleavedBufferAttribute(table, 3, 0))
    geometry.setAttribute('normal', new THREE.InterleavedBufferAttribute(table, 3, 3))
    geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(four(at => [rows[at + 6]!, rows[at + 7]!]), 4))
    geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(four(at => [1 - rows[at + 8]!, rows[at + 8]!]), 4))
    geometry.setIndex(new THREE.BufferAttribute(triangles, 1))
    if (body) {
      group.remove(body)
      body.geometry.dispose()
      body.skeleton.dispose()
    }
    body = new THREE.SkinnedMesh(geometry, material)
    body.frustumCulled = false
    const inverses = editor.frames(true).map(frame => matrixOf(frame).invert())
    body.bind(new THREE.Skeleton(bones, inverses), new THREE.Matrix4())
    group.add(body)
    bend()
  }

  /** Moves the bones, the arc and the handle to the current pose. */
  function bend() {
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

  reshape()
  return { group, handle, skeleton, reshape, bend, select }
}

export type Figure = ReturnType<typeof makeFigure>
