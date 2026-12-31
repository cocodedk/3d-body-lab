// The hair: its measurements and its colour, by hand and by the tool, on every body.
import { call } from '../../scripts/lib/webmcp.mjs'
import { BODIES } from './parts.js'
import { choose, chooseBody, control, expect, hairOf, press, reload, saved, select, skin, SMALL, test, type } from './studio.js'

const COLOURS = ['Black', 'Brown', 'Blond', 'Red', 'Grey']
const COLOUR = '#panel .row:has(> .name:text-is("Hair colour")) select'
const TURN = 'Turn left / turn right'
/** The head of the girl turns no farther than 23 degrees. */
const HEAD_DEGREES = 20

const lowest = points => Math.min(...points.filter((_, i) => i % 3 === 1))

test.use(SMALL)

for (const body of BODIES) test(`${body}: hair grows, gets thicker, turns with the head and leaves the skin alone`, async ({ studio }) => {
  const bald = await chooseBody(studio, body)
  expect(await hairOf(studio)).toBeNull()
  await select(studio, 'Neck')
  const length = control(studio, 'Hair length')
  await type(studio, length.number, 3)
  const short = await hairOf(studio)
  await length.slider.press('End')
  await expect(length.number).toHaveValue('15')
  const long = await hairOf(studio)
  expect(lowest(long)).toBeLessThan(lowest(short) - 0.01)
  await type(studio, control(studio, 'Hair thickness').number, 3)
  const thick = await hairOf(studio)
  expect(thick).not.toEqual(long)
  expect(await skin(studio)).toEqual(bald)

  await type(studio, control(studio, TURN).number, HEAD_DEGREES)
  await expect(control(studio, TURN).number).toHaveValue(String(HEAD_DEGREES))
  expect(await hairOf(studio)).not.toEqual(thick)
  await length.reset.click()
  await expect(length.number).toHaveValue('0')
  expect((await call(studio, 'choose_hair_colour', { colour: 'Brown' })).shows).toBe(false)
})

test('the colour of the hair is chosen from a list, undone in one step and kept', async ({ studio }) => {
  await select(studio, 'Neck')
  const list = studio.locator(COLOUR)
  await expect(list.locator('option')).toHaveText(COLOURS)
  await expect(list).toHaveValue('Brown')
  await type(studio, control(studio, 'Hair length').number, 5)
  await choose(studio, COLOUR, 'Red')
  await press(studio, 'Undo')
  await expect(list).toHaveValue('Brown')
  await press(studio, 'Redo')
  await expect(list).toHaveValue('Red')
  await saved(studio)
  await reload(studio)
  await select(studio, 'Neck')
  await expect(list).toHaveValue('Red')
  expect(await call(studio, 'choose_hair_colour', { colour: 'Grey' })).toEqual({ ok: true, colour: 'Grey', shows: true })
  await expect(list).toHaveValue('Grey')
  expect((await call(studio, 'choose_hair_colour', { colour: 'Green' })).ok).toBe(false)
  await select(studio, 'Left knee')
  await expect(list).toBeHidden()
})
