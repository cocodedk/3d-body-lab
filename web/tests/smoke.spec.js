import { expect, test } from '@playwright/test'

// The one browser test: the page starts, and its own tools reach the Blood core and answer.
// Rules and numbers are tested in core/*_tests.blood, not here.
async function call(page, name, input = {}) {
  const names = () => page.evaluate(async () => (await document.modelContext?.getTools())?.map(tool => tool.name))
  await expect.poll(names).toContain(name)
  return page.evaluate(async ([wanted, given]) => {
    const tools = await document.modelContext.getTools()
    const tool = tools.find(({ name: held }) => held === wanted)
    const run = value => document.modelContext.executeTool(tool, value)
    // Chrome 153 takes the input as text, later versions as an object.
    const answer = run(JSON.stringify(given)).catch(error => {
      if (error instanceof TypeError) return run(given)
      throw error
    })
    return JSON.parse(await answer)
  }, [name, input])
}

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
