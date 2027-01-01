// What every browser test shares: the built page, the skin it really draws, and nothing wrong at the end.
import { mkdirSync } from 'node:fs'
import { expect, test as base } from './base.js'
import { ARC_STEPS } from '../src/figure.ts'
import { PLACE_VALUES } from '../src/wasm.ts'
import { HAIR_POINTS } from './parts.js'

export { expect }

/** The skin is by far the longest list of points, and only the arc of a movement has as many numbers as an arc. */
const SKIN_NUMBERS = 30000
const ARC_NUMBERS = (ARC_STEPS + 1) * PLACE_VALUES
const HAIR_NUMBERS = HAIR_POINTS * PLACE_VALUES
/** Enough of a list to tell places from directions. */
const SOME_NUMBERS = 300
const PICTURES = 'test-results/pictures'

/** Runs in the page before its own code, and keeps what goes to the graphics card. */
function watch({ least, arc, hair, some }) {
  const card = WebGL2RenderingContext.prototype
  const held = new Map()
  const seen = { bad: 0, uploads: 0, arc: null, skin: null, hair: null }
  let bound = null
  const wrap = (name, before) => {
    const real = card[name]
    card[name] = function (...given) {
      before(...given)
      return real.apply(this, given)
    }
  }
  /** The other list of the same length holds directions, and those are one long. */
  const holdsDirections = list => {
    let directions = 0
    for (let i = 0; i < some; i += 3) if (Math.abs(Math.hypot(list[i], list[i + 1], list[i + 2]) - 1) < 1e-3) directions++
    return directions >= some / 6
  }
  const keep = (target, ...rest) => {
    const list = rest.find(value => value instanceof Float32Array)
    if (target !== WebGL2RenderingContext.ARRAY_BUFFER || !list) return
    if (list.length === arc) seen.arc = list.slice()
    if (list.length === hair && !holdsDirections(list)) seen.hair = list.slice()
    if (list.length < least) return
    seen.uploads++
    for (const value of list) if (!Number.isFinite(value)) seen.bad++
    held.set(bound, list.slice())
    if (!holdsDirections(list)) seen.skin = bound
  }
  wrap('bindBuffer', (target, buffer) => { if (target === WebGL2RenderingContext.ARRAY_BUFFER) bound = buffer })
  wrap('bufferData', keep)
  wrap('bufferSubData', keep)
  wrap('deleteBuffer', buffer => held.delete(buffer))
  /** A number that differs when any point of one side does, and how high and how wide the body is. */
  const look = () => {
    const points = held.get(seen.skin)
    if (!points) return null
    const bits = new Uint32Array(points.buffer)
    const marks = [0, 0]
    let [low, high] = [Infinity, -Infinity]
    for (let i = 0; i < points.length; i += 3) {
      const side = points[i] > 0 ? 0 : 1
      for (let k = 0; k < 3; k++) marks[side] = Math.imul(marks[side] ^ bits[i + k], 16777619) >>> 0
      low = Math.min(low, points[i + 1])
      high = Math.max(high, points[i + 1])
    }
    return { points: points.length / 3, left: marks[0], right: marks[1], height: high - low }
  }
  window.studioWatch = { seen, look, scene: null }
  // three.js tells its developer tools about every scene it makes.
  window.__THREE_DEVTOOLS__ = new EventTarget()
  window.__THREE_DEVTOOLS__.addEventListener('observe', ({ detail }) => { if (detail.isScene) window.studioWatch.scene = detail })
}

/** The skin as it was drawn last. */
export async function skin(page) {
  return page.evaluate(async () => {
    // The page asked for its next picture before this does. Between two bodies there is no skin for a moment.
    let found = null
    while (!found) {
      await new Promise(requestAnimationFrame)
      found = window.studioWatch.look()
    }
    return found
  })
}
/** The points of the hair as they were drawn last, or null when it never was. */
export const hairOf = page => page.evaluate(async () => {
  await new Promise(requestAnimationFrame)
  await new Promise(requestAnimationFrame)
  return window.studioWatch.seen.hair && [...window.studioWatch.seen.hair]
})
/** The arc of the selected movement, as places in the world. */
export const arcOf = page => page.evaluate(() => [...window.studioWatch.seen.arc])

/** Opens the page and waits until the body stands there. */
async function enter(page) {
  await page.addInitScript(watch, { least: SKIN_NUMBERS, arc: ARC_NUMBERS, hair: HAIR_NUMBERS, some: SOME_NUMBERS })
  await page.goto('/')
  await expect(page.locator('#panel h2')).toBeVisible()
  await skin(page)
}

export const test = base.extend({
  /** What went wrong on any page of the test. */
  troubles: [async ({ context }, use) => {
    const found = []
    const watched = page => {
      page.on('pageerror', error => found.push(error.message))
      page.on('console', message => { if (message.type() === 'error') found.push(message.text()) })
    }
    // A page can be there already: the recording of base.js opens it.
    context.pages().forEach(watched)
    context.on('page', watched)
    await use(found)
  }, { auto: true }],
  studio: async ({ page, troubles }, use, info) => {
    await enter(page)
    await use(page)
    if (info.status !== info.expectedStatus) {
      // The body itself is never in a picture.
      await page.evaluate(() => { document.querySelector('#view').style.visibility = 'hidden' })
      mkdirSync(PICTURES, { recursive: true })
      await page.screenshot({ path: `${PICTURES}/${info.title.replaceAll(/\W+/g, '-')}.png` })
    }
    const { bad, uploads } = await page.evaluate(() => window.studioWatch.seen)
    expect(uploads, 'the skin was drawn').toBeGreaterThan(0)
    expect(bad, 'numbers of the skin that are not numbers').toBe(0)
    expect(troubles).toEqual([])
  },
})

/** For tests with many steps. Drawing without a graphics card takes the most time, and a smaller picture shows the same. */
export const SMALL = { viewport: { width: 1000, height: 620 } }

export const press = (page, name) => page.getByRole('button', { name, exact: true }).click()

/** Opens a list and chooses from it with the arrow keys and Enter. */
export async function choose(page, list, name) {
  const [now, wanted] = await page.locator(list).evaluate((element, text) => [element.selectedIndex, [...element.options].findIndex(option => option.text === text)], name)
  await page.locator(list).press('Alt+ArrowDown')
  await expect(page.locator(`${list}:open`)).toBeVisible()
  for (let i = now; i !== wanted; i += Math.sign(wanted - now)) await page.keyboard.press(wanted > now ? 'ArrowDown' : 'ArrowUp')
  await page.keyboard.press('Enter')
  await expect(page.locator(`${list} option:checked`)).toHaveText(name)
}

export async function chooseBody(page, name) {
  if ((await page.locator('#body option:checked').textContent()) === name) return skin(page)
  const { left } = await skin(page)
  await choose(page, '#body', name)
  await expect.poll(async () => (await skin(page)).left).not.toBe(left)
  return skin(page)
}

/** Finds a part by its name and selects it with Enter. */
export async function select(page, name) {
  await page.locator('#find').fill(name)
  await page.locator('#find').press('Enter')
  await expect(page.locator('#panel h2')).toHaveText(name)
}

/** The controls of one movement or measurement of the selected part. */
export function control(page, label) {
  const group = page.locator('#panel .movement').filter({ has: page.locator('.name', { hasText: new RegExp(`^${label}$`) }) })
  return { number: group.locator('input[type=number]'), slider: group.locator('input[type=range]'), reset: group.getByRole('button', { name: /^Reset/ }) }
}

/** The ends of a slider and where it stands. */
export const rangeOf = slider => slider.evaluate(({ min, max, value }) => ({ low: Number(min), high: Number(max), now: Number(value) }))

/** Types a number the way an artist does. */
export async function type(page, field, value) {
  await field.click({ clickCount: 3 })
  await page.keyboard.type(String(value))
  await page.keyboard.press('Enter')
}

export const saved = page => expect(page.locator('#status')).toHaveText('Saved in this browser')

/** The file that the page hands to the browser while `action` runs. */
export async function give(page, action) {
  const [file] = await Promise.all([page.waitForEvent('download'), action()])
  return { name: file.suggestedFilename(), path: await file.path() }
}

/** Loads the page again and waits until the body stands there. */
export async function reload(page) {
  await page.reload()
  await skin(page)
}
