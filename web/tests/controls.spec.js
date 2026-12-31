// Every movement and measurement of every part, on every body: typed, by key, by mouse, and reset.
import { BODIES, REGIONS } from './parts.js'
import { pull, thumbPath } from './picture.js'
import { choose, chooseBody, control, expect, rangeOf, select, skin, SMALL, test, type } from './studio.js'

/** How far along its range a control is typed to: far enough to see, then nearer, then the other way, until nothing touches. */
const SHARES = [0.25, 0.08, -0.25, 0.05]
const ASIDE_DEGREES = 40
/** These leave the skin as it is: hair.spec.js. */
const HAIR = /^Hair /

const rounded = value => Number(value.toFixed(1))

/** Lifts both arms aside, as the page advises when something would touch them. */
async function armsAside(page) {
  await select(page, 'Left shoulder')
  await page.getByLabel('Link sides').check()
  await type(page, control(page, 'Out / in').number, ASIDE_DEGREES)
  await expect(control(page, 'Out / in').number).toHaveValue(String(ASIDE_DEGREES))
  await page.getByLabel('Link sides').uncheck()
}

/** Tries one control from `before`, the skin at rest, and answers how the body stands afterwards: as it was, or with its arms aside. */
async function tryControl(page, part, label, before) {
  const where = `${part}, ${label}`
  const { number, slider, reset } = control(page, label)
  const stop = page.locator('#panel .stop')
  const { low, high, now: start } = await rangeOf(slider)
  const [end, other] = high - start > start - low ? [high, low] : [low, high]
  const at = share => rounded(start + ((share > 0 ? end : other) - start) * Math.abs(share))
  const differs = async (from, how) => {
    const now = await skin(page)
    expect([now.left, now.right], `${where}: the skin after ${how}`).not.toEqual([from.left, from.right])
    return now
  }
  /** Types the first number that the body can take. A refusal has to say why, and may not move anything. */
  async function firstFree() {
    for (const wanted of SHARES.map(at).filter(value => value !== rounded(start))) {
      await type(page, number, wanted)
      if (!(await stop.textContent())) return wanted
      await expect(stop).toHaveText(/ would (touch|press against itself)/)
      expect(await skin(page), `${where}: refused at ${wanted}, so nothing moved`).toEqual(before)
    }
    return null
  }

  let value = await firstFree()
  if (value === null) {
    await armsAside(page)
    await select(page, part)
    before = await skin(page)
    value = await firstFree()
  }
  await expect(number, `${where}: typed`).toHaveValue(String(value))
  const typed = await differs(before, 'a typed number')

  const way = Math.sign(value - start)
  await slider.press(way > 0 ? 'ArrowDown' : 'ArrowUp')
  await expect(number, `${where}: arrow key`).toHaveValue(String(rounded(value - way)))
  const stepped = await differs(typed, 'an arrow key')

  // Another place than the arrow key went to, also in a short range.
  const [far, near] = [0.75, 0.3].map(share => start + (value - start) * share)
  const pulled = Math.abs(far - (value - way)) > Math.abs(near - (value - way)) ? far : near
  await pull(page, await thumbPath(slider, [value - way, (value - way + pulled) / 2, pulled]))
  await differs(stepped, 'the slider')
  expect(Math.abs(Number(await number.inputValue()) - pulled), `${where}: the slider goes where it is pulled`).toBeLessThan((high - low) / 50)

  await reset.click()
  await expect(number, `${where}: reset`).toHaveValue(String(rounded(start)))
  expect(await skin(page), `${where}: back after Reset`).toEqual(before)
  return before
}

test.use(SMALL)

for (const body of BODIES) for (const region of REGIONS) {
  test(`${body}, ${region}: every control works`, async ({ studio }) => {
    await chooseBody(studio, body)
    await choose(studio, '#ranges', 'Extended')
    const parts = await studio.locator(`#part optgroup[label="${region}"] option`).allTextContents()
    expect(parts.length).toBeGreaterThan(0)
    let rest = await skin(studio)
    for (const part of parts) {
      await select(studio, part)
      const labels = (await studio.locator('#panel .movement .name').allTextContents()).filter(label => !HAIR.test(label))
      expect(labels.length, part).toBeGreaterThan(0)
      for (const label of labels) rest = await tryControl(studio, part, label, rest)
    }
  })
}

test('the arrow keys move a hand by a centimetre, and finer with Shift', async ({ studio }) => {
  await select(studio, 'Left wrist')
  const height = studio.getByLabel('Height in centimetres').filter({ visible: true })
  const start = Number(await height.inputValue())
  await height.press('ArrowUp')
  await expect(height).toHaveValue((start + 1).toFixed(1))
  await height.press('Shift+ArrowDown')
  await expect(height).toHaveValue((start + 0.9).toFixed(1))
})
