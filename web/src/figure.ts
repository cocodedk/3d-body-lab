// Draws the body the core describes: skin on bones, the skeleton, the solid bones, and the arc and handle of the selected movement.
import * as THREE from 'three'
import type { Bodies } from './body'
import { makeBones } from './bones'
import type { Editor } from './editor'
import { makeHair, materialOf } from './hair'
import { PLACE_VALUES } from './wasm'

const COLOURS = { bone: 0x8fb7c9, arc: 0xa0f2cf, handle: 0xffcf82, end: 0x6fb8ff, touch: 0xff5a4d }
export const ARC_RADIUS_METRES = 0.2
export const ARC_STEPS = 48
const HANDLE_RADIUS_METRES = 0.018
const END_RADIUS_METRES = 0.026
const TOUCH_SIZE_METRES = 0.036
/** How much of the skin is left while the bones inside it show. */
const SEE_THROUGH_OPACITY = 0.35
/** What `select` takes to show no arc and no handle. */
export const NO_MOVEMENT = -1

export function makeFigure(editor: Editor, bodies: Bodies) {
  const group = new THREE.Group()
  const materials = editor.looks.map(materialOf)
  let selected = NO_MOVEMENT

  const arc = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: COLOURS.arc, depthTest: false }))
  const handle = new THREE.Mesh(
    new THREE.SphereGeometry(HANDLE_RADIUS_METRES, 24, 16),
    new THREE.MeshBasicMaterial({ color: COLOURS.handle, depthTest: false }),
  )
  // Another shape than the handle, for eyes that do not tell the colours apart.
  const end = new THREE.Mesh(new THREE.OctahedronGeometry(END_RADIUS_METRES), new THREE.MeshBasicMaterial({ color: COLOURS.end, depthTest: false }))
  const touch = new THREE.Mesh(new THREE.BoxGeometry(TOUCH_SIZE_METRES, TOUCH_SIZE_METRES, TOUCH_SIZE_METRES), new THREE.MeshBasicMaterial({ color: COLOURS.touch, depthTest: false }))
  touch.visible = false
  let endAt = () => null as number[] | null
  arc.renderOrder = handle.renderOrder = end.renderOrder = touch.renderOrder = 1
  const links = editor.bones.flatMap(({ parent }, i) => (parent === null ? [] : [parent, i]))
  const places = new THREE.Float32BufferAttribute(new Float32Array(editor.bones.length * PLACE_VALUES), PLACE_VALUES)
  const skeleton = new THREE.LineSegments(
    new THREE.BufferGeometry().setAttribute('position', places).setIndex(links),
    new THREE.LineBasicMaterial({ color: COLOURS.bone, depthTest: false }),
  )
  skeleton.frustumCulled = false
  group.add(arc, handle, end, touch, skeleton)

  const skin = new THREE.Mesh(new THREE.BufferGeometry(), materials)
  skin.frustumCulled = false
  group.add(skin)
  const hair = makeHair(editor)
  const bones = makeBones(editor)
  group.add(hair.mesh, bones.mesh)
  let worn = -1

  /** Takes the triangles of one body. */
  function wear(kind: number) {
    const { corners, parts, points } = bodies.get(kind)
    const geometry = new THREE.BufferGeometry()
      .setAttribute('position', new THREE.BufferAttribute(new Float32Array(points * PLACE_VALUES), PLACE_VALUES))
      .setIndex(new THREE.BufferAttribute(corners, 1))
    parts.reduce((start, count, part) => (geometry.addGroup(start, count, part), start + count), 0)
    skin.geometry.dispose()
    skin.geometry = geometry
    worn = kind
  }

  /** Moves the skin, the skeleton, the bones, the arc and the handle to the current body and pose. */
  function bend() {
    if (editor.body() !== worn) wear(editor.body())
    const surface = skin.geometry.getAttribute('position') as THREE.BufferAttribute
    surface.copyArray(editor.surface()).needsUpdate = true
    skin.geometry.computeVertexNormals()
    hair.bend()
    bones.bend()
    editor.frames().forEach(([x = 0, y = 0, z = 0], i) => places.setXYZ(i, x, y, z))
    places.needsUpdate = true
    const held = endAt()
    end.visible = held !== null
    if (held) end.position.fromArray(held)
    const points = selected === NO_MOVEMENT ? [] : editor.arc(selected, ARC_RADIUS_METRES, ARC_STEPS)
    arc.visible = handle.visible = points.length > 0
    if (!arc.visible) return
    arc.geometry.dispose()
    arc.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(points.slice(0, -PLACE_VALUES), PLACE_VALUES))
    handle.position.fromArray(points, points.length - PLACE_VALUES)
  }

  /** Shows the arc and handle of one movement; -1 hides them. */
  function select(motion: number) {
    selected = motion
    bend()
  }

  /** Shows the solid bones through the skin, or hides them in it. */
  function showBones(on: boolean) {
    bones.show(on)
    for (const material of materials) {
      material.transparent = on
      material.opacity = on ? SEE_THROUGH_OPACITY : 1
      // See-through skin must not hide the skin behind it.
      material.depthWrite = !on
      material.needsUpdate = true
    }
  }

  /** Marks the spot where two parts touch; null takes the mark away. */
  function mark(at: number[] | null) {
    touch.visible = at !== null
    if (at) touch.position.fromArray(at)
  }

  /** Tells where the point an artist can drag shows; null for none. */
  const showPoint = (at: () => number[] | null) => { endAt = at }

  return { group, handle, skeleton, bend, select, showBones, showPoint, mark }
}

export type Figure = ReturnType<typeof makeFigure>
