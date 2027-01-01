// The tools of the page as an agent calls them: what each answers, and what it says when it is refused.
import { call, REFUSED, row, set } from './agent.js'
import { onScreen, pull } from './picture.js'
import { expect, test } from './studio.js'

const [ELBOW, HAND, NECK_TURN] = ['elbow-bend.R', 'Wrist.R', 'neck-turn']
const KEPT = 'which you keep in place'
const NEEDS_EXTENDED = 'choose Extended under Ranges'
/** Where the eyes are sent, in centimetres: ahead of the face, behind the head, and far to the side in metres for the mouse. */
const [AHEAD, BEHIND, ASIDE_METRES] = [{ left: 0, height: 160, forward: 100 }, { left: 0, height: 160, forward: -100 }, [1.5, 1.6, 1]]
const CENTIMETRES = 100

const extended = page => call(page, 'choose_ranges', { ranges: 'extended' })

test('the camera frames the selected part and measures its speed', async ({ studio }) => {
  expect(await call(studio, 'set_view', { view: 'above' })).toMatchObject(REFUSED)
  expect(await call(studio, 'select_joint', { joint: 'Nose' })).toMatchObject(REFUSED)
  expect(await call(studio, 'select_joint', { joint: 'Ankle.L' })).toEqual({ ok: true, selected: 'Ankle.L' })
  const { camera: before } = await call(studio, 'describe')
  const { camera } = await call(studio, 'frame_selected')
  expect(camera.target[1]).toBeLessThan(before.target[1])
  expect(await call(studio, 'measure_speed', { seconds: 0 })).toMatchObject(REFUSED)
  const speed = await call(studio, 'measure_speed', { seconds: 0.2 })
  expect(speed.frames).toBeGreaterThan(0)
  expect(speed.timing.worst).toBeGreaterThanOrEqual(speed.timing.median)
  expect(speed.hardware.graphics).not.toBe('')
  const { eye } = (await call(studio, 'describe')).camera
  for (const [axis, at] of eye.entries()) expect(at, 'the camera is back where it was').toBeCloseTo(camera.eye[axis])
})

test('parts of the picture are shown, hidden and picked', async ({ studio }) => {
  expect(await call(studio, 'set_display', { part: 'skin', on: false })).toMatchObject(REFUSED)
  expect(await call(studio, 'set_display', { part: 'floor', on: 'no' })).toMatchObject(REFUSED)
  expect(await call(studio, 'set_display', { part: 'skeleton', on: true })).toEqual({ ok: true, shown: { floor: true, skeleton: true, bones: false, speed: false } })
  expect(await call(studio, 'select_at', { across: 2, down: 0 })).toMatchObject(REFUSED)
  expect(await call(studio, 'select_at', { across: 0.02, down: 0.02 })).toEqual({ ok: true, selected: null, also_here: [] })
  const { selected, also_here: [other] } = await call(studio, 'select_at', { across: 0.5, down: 0.3 })
  expect(other, 'another part lies close to the picked one').toBeTruthy()
  await studio.locator('#panel .also button').first().click()
  expect(await call(studio, 'describe')).toMatchObject({ selected: other })
  await expect(studio.locator('#panel .also button')).toHaveCount(1)
  expect(selected).not.toBe(other)
})

test('a kept hand stops a change until it is let go', async ({ studio }) => {
  expect(await call(studio, 'keep_in_place', { joint: HAND })).toMatchObject(REFUSED)
  expect(await call(studio, 'keep_in_place', { joint: HAND, on: true })).toEqual({ ok: true, kept_in_place: [HAND] })
  expect(await call(studio, 'release_and_apply')).toMatchObject(REFUSED)
  // Let go, the hand still cannot follow a turn that NASA's ranges do not allow, so it stays kept.
  await set(studio, 'elbow-bend.L', 70)
  await call(studio, 'keep_in_place', { joint: 'Wrist.L', on: true })
  expect(await set(studio, 'shoulder-turn.L', 5)).toMatchObject({ value: 0, stopped: expect.stringContaining(KEPT) })
  expect(await call(studio, 'release_and_apply')).toMatchObject({ ok: false, note: expect.stringContaining('NASA measured'), kept_in_place: ['Wrist.L', HAND] })
  await call(studio, 'keep_in_place', { joint: 'Wrist.L', on: false })
  expect(await set(studio, ELBOW, 70)).toMatchObject({ value: 0, stopped: expect.stringContaining(KEPT) })
  expect(await call(studio, 'release_and_apply')).toMatchObject({ ok: true, kept_in_place: [] })
  expect((await row(studio, ELBOW)).value).toBe(70)

  // Going back to NASA's ranges takes the turned upper arm to zero, and the hand with it.
  await extended(studio)
  await set(studio, 'shoulder-side.R', 60)
  expect(await set(studio, 'shoulder-turn.R', 30)).toMatchObject({ value: 30 })
  await call(studio, 'keep_in_place', { joint: HAND, on: true })
  expect(await call(studio, 'choose_ranges', { ranges: 'nasa' })).toMatchObject({ ok: false, would_reset: [expect.stringContaining('Right shoulder')] })
  expect(await call(studio, 'choose_ranges', { ranges: 'nasa', reset: true })).toMatchObject({ ok: false, error: expect.stringContaining(KEPT), ranges: 'extended' })
  expect(await call(studio, 'release_and_apply')).toMatchObject({ ok: true, kept_in_place: [] })
  expect(await call(studio, 'describe')).toMatchObject({ ranges: 'nasa' })
})

test('a change that stops says why', async ({ studio }) => {
  expect(await set(studio, 'tail-wag', 5)).toMatchObject(REFUSED)
  expect(await set(studio, ELBOW, 'far')).toMatchObject(REFUSED)
  const [elbow, neck] = [await row(studio, ELBOW), await row(studio, NECK_TURN)]
  expect(await set(studio, ELBOW, elbow.high + 1)).toMatchObject({ value: elbow.high, stopped: `Bend stops at ${elbow.high}°.` })
  expect(await set(studio, NECK_TURN, neck.low - 1)).toMatchObject({ value: neck.low, stopped: `Turn right stops at ${-neck.low}°.` })
  expect(-neck.low, 'the head turns further to one side, so a mirrored turn is cut short').toBeGreaterThan(neck.high)
  expect(await call(studio, 'mirror_pose')).toEqual({ ok: true, note: expect.stringContaining(`Neck: Turn left stops at ${neck.high}°.`) })
  expect(await set(studio, 'foot-roll.R', 5)).toMatchObject({ value: 0, stopped: expect.stringContaining(NEEDS_EXTENDED) })
  expect(await set(studio, 'shoulder-turn.L', 5)).toMatchObject({ value: 0, stopped: expect.stringContaining('NASA measured the forearm swing') })

  expect(await call(studio, 'move_to', { joint: 'Nose', left: 0, height: 0, forward: 0 })).toMatchObject(REFUSED)
  expect(await call(studio, 'move_to', { joint: HAND, left: 'far' })).toMatchObject(REFUSED)
  expect(await call(studio, 'move_to', { joint: HAND, left: -200, height: 100, forward: 0 })).toMatchObject({ ok: true, note: expect.stringMatching(/stays \d+ cm from there/) })
})

test('the eyes look at a point, and stop where they cannot turn further', async ({ studio }) => {
  expect(await call(studio, 'look_at', AHEAD)).toMatchObject({ ok: false, error: expect.stringContaining(NEEDS_EXTENDED) })
  expect(await call(studio, 'join_eyes', { together: false, eye: 'Eye.L' })).toMatchObject({ ok: false, error: expect.stringContaining(NEEDS_EXTENDED) })
  expect(await call(studio, 'choose_ranges', { ranges: 'all' })).toMatchObject(REFUSED)
  expect(await extended(studio)).toMatchObject({ ok: true, ranges: 'extended' })
  expect(await call(studio, 'look_at', { left: 'far' })).toMatchObject(REFUSED)
  expect(await call(studio, 'join_eyes', { together: 'yes' })).toMatchObject(REFUSED)

  const place = Object.values(AHEAD)
  expect(await call(studio, 'look_at', AHEAD)).toMatchObject({ ok: true, eyes_aimed: true, place })
  expect(await call(studio, 'look_at', BEHIND)).toMatchObject({ ok: false, note: expect.stringContaining('cannot both turn to that point'), place })
  await call(studio, 'select_joint', { joint: 'Eye.L' })
  const [from, to] = await onScreen(studio, [place.map(centimetres => centimetres / CENTIMETRES), ASIDE_METRES])
  await pull(studio, [from, [(from[0] + to[0]) / 2, from[1]], to])
  await expect(studio.locator('#panel .stop')).toHaveText('The eyes stop here, because one of them cannot turn further.')

  expect(await call(studio, 'join_eyes', { together: false, eye: 'Eye.L' })).toMatchObject({ ok: true, eyes_together: false, eyes_aimed: false })
  expect(await call(studio, 'choose_ranges', { ranges: 'nasa' })).toMatchObject({ ok: false, would_reset: expect.any(Array) })
})
