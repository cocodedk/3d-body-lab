// The solid bones inside the limbs: where the page draws them, by the button and by the tool, and nothing in the body changes.
import { Line3, Vector3 } from 'three'
import { openStudio } from '../../scripts/lib/studio.mjs'
import { call } from '../../scripts/lib/webmcp.mjs'
import { expect, press, test } from './studio.js'

const { editor } = openStudio([])
/** The joint at the other end of each bone, and its radius in metres. */
const BONES = { Shoulder: ['Elbow', 0.0085], Elbow: ['Wrist', 0.006], Hip: ['Knee', 0.013], Knee: ['Ankle', 0.0058] }
/** A bone begins and ends this share of the way in from its joints. */
const SHORT_OF_JOINT = 0.1
const SOLID_SKIN = { transparent: false, opacity: 1, depthWrite: true }
const SEE_THROUGH_SKIN = { transparent: true, opacity: 0.35, depthWrite: false }

/** The looks of the skin, the places of the joints in the drawn skeleton, and the points of every solid thing beside the skin. */
const picture = page => page.evaluate(joints => {
  const found = { skin: [], skeleton: [], solids: [] }
  window.studioWatch.scene.traverse(({ visible, material, geometry, isLineSegments }) => {
    const places = geometry?.getAttribute('position')
    const points = () => Array.from({ length: places.count }, (_, i) => [places.getX(i), places.getY(i), places.getZ(i)])
    if (Array.isArray(material)) found.skin = material.map(({ transparent, opacity, depthWrite }) => ({ transparent, opacity, depthWrite }))
    else if (isLineSegments && places.count === joints) found.skeleton = points()
    else if (visible && material?.isMeshStandardMaterial) found.solids.push(points())
  })
  return found
}, editor.bones.length)

/** Every point of a bone is its radius away from its line, the tips of its round ends too, so it is as long as it should be. */
function expectInPlace({ skeleton, solids }) {
  expect(solids).toHaveLength(1)
  const at = name => new Vector3(...skeleton[editor.bones.findIndex(({ joint }) => joint === name)])
  const each = solids[0].length / editor.bone_shapes.length
  for (const [i, name] of editor.bone_shapes.entries()) {
    const [part, side] = name.split('.')
    const [next, radius] = BONES[part]
    const limb = new Line3(at(name), at(`${next}.${side}`))
    const line = new Line3(...[SHORT_OF_JOINT, 1 - SHORT_OF_JOINT].map(share => limb.at(share, new Vector3())))
    const off = solids[0].slice(i * each, (i + 1) * each).map(point => {
      const place = new Vector3(...point)
      return Math.abs(line.closestPointToPoint(place, true, new Vector3()).distanceTo(place) - radius)
    })
    expect(Math.max(...off), name).toBeCloseTo(0, 5)
  }
}

test('the bones show through the skin where the core has them, and leave the body alone', async ({ studio }) => {
  const byTool = on => call(studio, 'set_display', { part: 'bones', on })
  const expectShown = async on => {
    await expect(studio.getByRole('button', { name: 'Bones', exact: true })).toHaveAttribute('aria-pressed', String(on))
    expect((await call(studio, 'describe')).shown.bones).toBe(on)
    const drawn = await picture(studio)
    expect(drawn.skin).toEqual(editor.looks.map(() => (on ? SEE_THROUGH_SKIN : SOLID_SKIN)))
    if (on) expectInPlace(drawn)
    else expect(drawn.solids).toEqual([])
  }
  const body = await call(studio, 'describe_body')
  await expectShown(false)
  await press(studio, 'Bones')
  await expectShown(true)
  expect(await call(studio, 'set_value', { id: 'shoulder-side.R', value: 60 })).toMatchObject({ value: 60 })
  await expectShown(true)
  await press(studio, 'Bones')
  await expectShown(false)
  // The one step to undo is the arm, and the bones follow what changed while they were hidden.
  await press(studio, 'Undo')
  await expect(studio.locator('#undo')).toBeDisabled()
  expect(await byTool(true)).toMatchObject({ ok: true, shown: { bones: true } })
  await expectShown(true)
  await byTool(false)
  await expectShown(false)
  expect(await call(studio, 'describe_body')).toEqual({ ...body, can_redo: true })
})
