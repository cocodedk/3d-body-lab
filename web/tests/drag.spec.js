// Movements turned by their handle in the picture, and hands and feet by their point, with the mouse.
import { BODIES, isFlipped, TURNING } from './parts.js'
import { handlePath, onScreen, pull, travel } from './picture.js'
import { choose, chooseBody, control, expect, press, rangeOf, select, skin, SMALL, test, type } from './studio.js'

const VIEWS = ['Front', 'Side', 'Back']
/** The part of the arc a handle is pulled along, and how near to it the movement has to end. */
const SHARE = 0.12
const NEAR_DEGREES = 3
const STEPS = 4
/** Parts that are tried on every body; the neutral one gets them all. */
const MAIN = { 'main joints on the left, torso and neck': /^(Torso|Neck|Left (shoulder|elbow|hip|knee|index finger, base))$/, 'main joints on the right': /^Right (shoulder|elbow|hip|knee|index finger, base)$/ }

/** Looks at the arc from the side that shows it best, as an artist would turn the picture. */
async function bestView(page, movement, share) {
  async function lookFrom(view) {
    await press(page, view)
    await press(page, 'Frame selected')
    return handlePath(page, movement, share, STEPS)
  }
  const lengths = []
  for (const view of VIEWS) lengths.push(travel(await lookFrom(view)))
  return lookFrom(VIEWS[lengths.indexOf(Math.max(...lengths))])
}

async function tryHandle(page, part, label) {
  const where = `${part}, ${label}`
  const { number, slider } = control(page, label)
  await number.click()
  const { low, high } = await rangeOf(slider)
  const movement = { low, high, flipped: isFlipped(part, label) }
  const before = await skin(page)
  const way = high > -low ? 1 : -1
  const wanted = way * SHARE * (high - low)
  await pull(page, await bestView(page, movement, way * SHARE))
  const value = Number(await number.inputValue())
  const now = await skin(page)
  const stop = await page.locator('#panel .stop').textContent()
  if (value === 0) {
    // A hanging arm can touch the body at once; then the page says so.
    expect(stop, where).toMatch(/ (touch|presses against itself), so this stops at /)
    return 'stopped at once'
  }
  expect([now.left, now.right], where).not.toEqual([before.left, before.right])
  if (!stop) expect(Math.abs(value - wanted), `${where}: ${value} where the handle was pulled to ${wanted}`).toBeLessThan(NEAR_DEGREES)
  await page.locator('#undo').click()
  await expect(number, `${where}: one drag is one undo`).toHaveValue('0')
  expect(await skin(page), `${where}: back after Undo`).toEqual(before)
  return 'turned'
}

test.use(SMALL)

const CASES = [...TURNING.map(region => ({ body: 'Neutral', region })), ...BODIES.slice(1).flatMap(body => Object.keys(MAIN).map(region => ({ body, region })))]

for (const { body, region } of CASES) {
  test(`${body}, ${region}: movements turn by their handle`, async ({ studio }) => {
    await chooseBody(studio, body)
    await choose(studio, '#ranges', 'Extended')
    const parts = MAIN[region]
      ? (await studio.locator('#part option').allTextContents()).filter(part => MAIN[region].test(part))
      : await studio.locator(`#part optgroup[label="${region}"] option`).allTextContents()
    expect(parts.length).toBeGreaterThan(0)
    const results = []
    for (const part of parts) {
      await select(studio, part)
      // A measurement has no handle.
      const turns = studio.locator('#panel .movement').filter({ hasText: '°' }).locator('.name')
      for (const label of await turns.allTextContents()) results.push(await tryHandle(studio, part, label))
    }
    expect(results.filter(result => result === 'turned').length, 'movements that turned').toBeGreaterThan(results.length / 2)
  })
}

for (const part of ['Left wrist', 'Right ankle']) {
  test(`${part}: the limb follows its blue point, and keeps its place`, async ({ studio }) => {
    await select(studio, part)
    const fields = ['To the left', 'Height', 'Forward'].map(name => studio.getByLabel(`${name} in centimetres`).filter({ visible: true }))
    const place = async () => Promise.all(fields.map(async field => Number(await field.inputValue()) / 100))
    // From the front a handle stands before the point, and the one in front is taken.
    await press(studio, 'Side')
    const [from, before] = [await place(), await skin(studio)]
    const to = [from[0], from[1] + 0.1, from[2] + 0.1]
    const [start, end] = await onScreen(studio, [from, to])
    await pull(studio, [start, [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2], end])
    const moved = await place()
    expect(Math.hypot(...moved.map((at, i) => at - to[i])), 'it is where it was pulled to').toBeLessThan(0.03)
    expect(await skin(studio)).not.toEqual(before)

    // Kept in place, it stays there while the torso bends; what cannot be done that way is offered.
    await studio.getByLabel('Keep in place').check()
    await select(studio, 'Torso')
    await type(studio, control(studio, 'Turn left / turn right').number, 5)
    await select(studio, part)
    const after = await place()
    expect(Math.hypot(...after.map((at, i) => at - moved[i]))).toBeLessThan(0.006)
  })
}
