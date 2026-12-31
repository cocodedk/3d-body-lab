// What the page says when something outside it fails: the site, the graphics card, the storage of the browser.
import { call, given, sent } from './agent.js'
import { expect, test } from './studio.js'

const MESSAGE = '#message'
/** Runs in the page: the storage of the browser takes no file of a character any more. */
function refuseFiles() {
  const transaction = IDBDatabase.prototype.transaction
  IDBDatabase.prototype.transaction = function (table, mode, ...rest) {
    if (table === 'files' && mode === 'readwrite') throw Error('No room')
    return transaction.call(this, table, mode, ...rest)
  }
}

test('the page says so when it cannot start', async ({ page }) => {
  await page.route('**/core.wasm', route => route.abort())
  await page.goto('/')
  await expect(page.locator(MESSAGE)).toHaveText('3D Body Lab could not start. Please reload the page to try again.')
})

test('a lost picture is told, and comes back', async ({ studio }) => {
  const drawn = () => studio.evaluate(() => window.studioWatch.seen.uploads)
  const before = await drawn()
  await studio.evaluate(() => {
    window.picture = document.querySelector('#view').getContext('webgl2').getExtension('WEBGL_lose_context')
    window.picture.loseContext()
  })
  await expect(studio.locator(MESSAGE)).toContainText('The browser has lost the 3D picture for a moment.')
  await studio.evaluate(() => window.picture.restoreContext())
  await expect(studio.locator(MESSAGE)).toBeHidden()
  await expect.poll(drawn, 'the skin goes to the graphics card again').toBeGreaterThan(before)
})

test('a body that cannot be fetched leaves the one before', async ({ studio, troubles }) => {
  await studio.route('**/bodies/woman.bin', route => route.abort())
  expect(await call(studio, 'choose_body', { body: 'woman' })).toEqual({ ok: false, error: expect.stringContaining('That body could not be loaded'), body: 'neutral' })
  await expect(studio.locator('#body')).toHaveValue('neutral')
  await expect(studio.locator('#status')).toContainText('That body could not be loaded')
  expect(troubles.splice(0), 'the page notes the failure for whoever looks into it').not.toEqual([])
})

test('a character that the browser cannot store is kept until the page closes', async ({ studio, troubles }) => {
  const file = sent((await given(studio, 'export_pose', { skeleton: true })).bytes)
  await studio.evaluate(refuseFiles)
  expect(await call(studio, 'open_pose', { file, keep: true, name: 'Ada' })).toMatchObject({ ok: true, keeps: 'Ada' })
  await expect(studio.locator('#panel .stop')).toContainText('This browser could not store the character')
  expect((await given(studio, 'export_character')).answer).toMatchObject({ ok: true })
  expect(troubles.splice(0), 'the page notes the failure for whoever looks into it').not.toEqual([])
})
