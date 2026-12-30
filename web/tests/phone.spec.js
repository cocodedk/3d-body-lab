// The studio on a narrow phone, with a finger.
import { BODIES } from './parts.js'
import { handlePath, onScreen, thumbPath } from './picture.js'
import { control, expect, rangeOf, saved, skin, test } from './studio.js'

const WIDTH = 390
const FINGER_PIXELS = 44

test.use({ viewport: { width: WIDTH, height: 844 }, hasTouch: true, isMobile: true })

const tap = (page, name) => page.getByRole('button', { name, exact: true }).tap()

/** Puts a finger down, moves it along the path and lifts it. */
async function swipe(page, path) {
  const finger = await page.context().newCDPSession(page)
  const send = (type, at) => finger.send('Input.dispatchTouchEvent', { type, touchPoints: at ? [{ x: at[0], y: at[1] }] : [] })
  await send('touchStart', path[0])
  for (const at of path.slice(1)) await send('touchMove', at)
  await send('touchEnd')
  await finger.detach()
}

/** Selects a part by its name, as the keyboard of a phone does. */
async function pick(page, name) {
  await page.locator('#find').tap()
  await page.locator('#find').fill(name)
  await page.keyboard.press('Enter')
  await expect(page.locator('#panel h2')).toHaveText(name)
}

test('nothing is cut off, and the panel never covers the body', async ({ studio }) => {
  const wide = () => studio.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  for (const part of ['Whole body', 'Left shoulder', 'Left wrist', 'Left thumb, base']) {
    await pick(studio, part)
    expect(await wide(), `${part}: no sideways scrolling`).toBeLessThanOrEqual(0)
    const [picture, panel] = [await studio.locator('#view').boundingBox(), await studio.locator('#panel').boundingBox()]
    expect(picture.width).toBeGreaterThan(300)
    expect(picture.height).toBeGreaterThan(300)
    expect(panel.y, 'the panel is below the picture').toBeGreaterThanOrEqual(picture.y + picture.height - 1)
  }
  for (const [button, dialog] of [['Projects…', '#projects-dialog'], ['Export…', '#export-dialog']]) {
    await tap(studio, button)
    await expect(studio.locator(dialog)).toBeVisible()
    const box = await studio.locator(dialog).boundingBox()
    expect(box.x, button).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width, button).toBeLessThanOrEqual(WIDTH)
    await studio.locator(dialog).getByRole('button', { name: /^(Close|Cancel)$/ }).tap()
  }
})

test('every button and field is large enough for a finger', async ({ studio }) => {
  await pick(studio, 'Left wrist')
  const small = await studio.locator('button, select, input:not([type=file]):not([type=checkbox]), label:has(input[type=checkbox])').evaluateAll((all, least) => all
    .map(element => [element.id || element.ariaLabel || element.textContent, element.getBoundingClientRect()])
    .filter(([, { width, height }]) => width && height && Math.round(Math.min(width, height)) < least)
    .map(([name, { width, height }]) => `${name}: ${Math.round(width)} × ${Math.round(height)}`), FINGER_PIXELS)
  expect(small).toEqual([])
})

test('a finger bends a joint by its handle, its slider and its number', async ({ studio }) => {
  await pick(studio, 'Right elbow')
  const { number, slider, reset } = control(studio, 'Bend')
  const rest = await skin(studio)

  await tap(studio, 'Side')
  await tap(studio, 'Frame selected')
  await studio.locator('#view').scrollIntoViewIfNeeded()
  const { low, high } = await rangeOf(slider)
  const share = 40 / (high - low)
  await swipe(studio, await handlePath(studio, { low, high }, share, 6))
  expect(Math.abs(Number(await number.inputValue()) - 40)).toBeLessThan(4)
  const bent = await skin(studio)
  expect(bent.right).not.toBe(rest.right)
  await tap(studio, 'Undo')
  expect(await skin(studio)).toEqual(rest)

  await swipe(studio, await thumbPath(slider, [0, 25, 50]))
  expect(Number(await number.inputValue())).toBeGreaterThan(20)
  expect(await skin(studio)).not.toEqual(rest)

  await number.tap()
  await number.fill('73')
  await studio.keyboard.press('Enter')
  await expect(slider).toHaveValue('73')
  await reset.tap()
  expect(await skin(studio)).toEqual(rest)
})

test('a tap on the body selects a part, and a swipe looks around', async ({ studio }) => {
  const rest = await skin(studio)
  await studio.locator('#view').scrollIntoViewIfNeeded()
  const [head] = await onScreen(studio, [[0, rest.height - 0.1, 0]])
  await studio.touchscreen.tap(...head)
  await expect(studio.locator('#panel h2')).toHaveText('Neck')
  const [before] = await onScreen(studio, [[0.5, 1, 0]])
  const box = await studio.locator('#view').boundingBox()
  await swipe(studio, [[box.x + 40, box.y + 40], [box.x + 90, box.y + 40], [box.x + 160, box.y + 40]])
  const [after] = await onScreen(studio, [[0.5, 1, 0]])
  expect(Math.hypot(after[0] - before[0], after[1] - before[1]), 'the picture turned').toBeGreaterThan(5)
  expect(await skin(studio)).toEqual(rest)
})

test('every body can be chosen, and the work is there after a reload', async ({ studio }) => {
  await pick(studio, 'Left knee')
  await control(studio, 'Bend').number.fill('45')
  await studio.keyboard.press('Enter')
  let look = await skin(studio)
  for (const body of [...BODIES.slice(1), BODIES[0], 'Girl']) {
    // A phone shows its own list there, which answers like this.
    await studio.locator('#body').selectOption(body)
    await expect.poll(async () => (await skin(studio)).left).not.toBe(look.left)
    look = await skin(studio)
    await expect(control(studio, 'Bend').number).toHaveValue('45')
  }
  await saved(studio)
  await studio.reload()
  expect(await skin(studio)).toEqual(look)
})
