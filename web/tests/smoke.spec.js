import { expect, test } from '@playwright/test'
import { call } from '../../scripts/lib/webmcp.mjs'

// The page starts, and its own tools reach the Blood core and answer. The hook runs this one before each commit.
// Rules and numbers are tested in core/*_tests.blood; the other files here use the page with mouse, finger and keys.

test('the studio starts and answers', async ({ page }) => {
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('/')

  const before = (await call(page, 'describe')).camera
  const { camera } = await call(page, 'set_view', { view: 'side' })
  expect(camera.target).toEqual(before.target)
  expect(camera.eye[0]).toBeGreaterThan(1)
  expect(camera.eye[2]).toBeCloseTo(before.target[2])

  expect(await call(page, 'set_value', { id: 'elbow-bend.R', value: 73 })).toMatchObject({ value: 73, can_undo: true })
  expect(await call(page, 'choose_body', { body: 'boy' })).toEqual({ ok: true, body: 'boy' })
  await expect(page.locator('#status')).toHaveText('Saved in this browser')
  await page.reload()
  const { values } = await call(page, 'describe_body')
  expect(values.find(({ id }) => id === 'elbow-bend.R').value).toBe(73)
  expect((await call(page, 'describe')).body).toBe('boy')
  expect(errors).toEqual([])
})
