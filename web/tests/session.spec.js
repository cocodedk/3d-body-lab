// What an artist does in one sitting: sides, undo, bodies, the buttons around the picture, and coming back later.
import { BODIES } from './parts.js'
import { thumbPath } from './picture.js'
import { choose, chooseBody, control, expect, press, saved, select, skin, test, type } from './studio.js'

const bend = page => control(page, 'Bend').number
/** The lengths, widths, girths and sizes at their most, by key, as far as the body lets them. A heavy body on top fits no other. */
async function growAll(page) {
  for (const part of await page.locator('#part option').allTextContents()) {
    await select(page, part)
    const sliders = page.locator('#panel .movement').filter({ hasNotText: /°|Body mass|Muscle|Hair/ }).locator('input[type=range]')
    for (const slider of await sliders.all()) await slider.press('End')
  }
}

test('Find selects the part whose name is typed', async ({ studio }) => {
  for (const [typed, part] of [['neck', 'Neck'], ['right middle finger', 'Right middle finger, base'], ['left toe', 'Left big toe, base'], ['knee', 'Left knee']]) {
    await studio.locator('#find').fill('')
    await studio.locator('#find').pressSequentially(typed)
    await studio.keyboard.press('Enter')
    await expect(studio.locator('#panel h2')).toHaveText(part)
  }
})

test('Link sides changes both sides by the same amount', async ({ studio }) => {
  await select(studio, 'Left elbow')
  const before = await skin(studio)
  await type(studio, bend(studio), 30)
  const alone = await skin(studio)
  expect(alone.left).not.toBe(before.left)
  expect(alone.right).toBe(before.right)

  await studio.getByLabel('Link sides').click()
  await type(studio, bend(studio), 50)
  expect((await skin(studio)).right).not.toBe(before.right)
  await select(studio, 'Right elbow')
  await expect(bend(studio)).toHaveValue('20')
  await expect(studio.getByLabel('Link sides')).toBeChecked()
})

test('undo and redo go through every step, by button and by key', async ({ studio }) => {
  const looks = [await skin(studio)]
  await select(studio, 'Left knee')
  for (const value of [20, 40, 60]) {
    await type(studio, bend(studio), value)
    looks.push(await skin(studio))
  }
  await studio.locator('h1').click()
  for (const [back, on] of [[() => press(studio, 'Undo'), () => press(studio, 'Redo')], [() => studio.keyboard.press('Control+z'), () => studio.keyboard.press('Control+Shift+Z')]]) {
    for (const look of looks.slice(0, -1).toReversed()) {
      await back()
      expect(await skin(studio)).toEqual(look)
    }
    await expect(studio.locator('#undo')).toBeDisabled()
    for (const look of looks.slice(1)) {
      await on()
      expect(await skin(studio)).toEqual(look)
    }
    await expect(studio.locator('#redo')).toBeDisabled()
  }
})

test('Escape takes back a drag of a slider that is not finished', async ({ studio }) => {
  await select(studio, 'Left elbow')
  const before = await skin(studio)
  const [start, bent] = await thumbPath(control(studio, 'Bend').slider, [0, 60])
  await studio.mouse.move(...start)
  await studio.mouse.down()
  await studio.mouse.move(...bent)
  expect(await skin(studio)).not.toEqual(before)
  await studio.keyboard.press('Escape')
  await studio.mouse.up()
  expect(await skin(studio)).toEqual(before)
  await expect(studio.locator('#undo')).toBeDisabled()
})

test('every body takes over the pose, there and back, in one session', async ({ studio }) => {
  await select(studio, 'Right elbow')
  await type(studio, bend(studio), 73)
  const order = [...BODIES, 'Neutral', 'Boy', 'Man', 'Woman', 'Girl', 'Neutral']
  const looks = new Map([[order[0], await skin(studio)]])
  for (const body of order.slice(1)) {
    const look = await chooseBody(studio, body)
    if (looks.has(body)) expect(look, body).toEqual(looks.get(body))
    else for (const [other, seen] of looks) expect(look, `${body} and ${other}`).not.toEqual(seen)
    looks.set(body, look)
    await expect(bend(studio), body).toHaveValue('73')
  }
  for (const body of order.slice(0, -1).toReversed()) {
    await press(studio, 'Undo')
    expect(await skin(studio), `back to ${body}`).toEqual(looks.get(body))
  }
})

test('a body that would touch itself is refused, and the open one stays whole', async ({ studio }) => {
  test.slow()
  await growAll(studio)
  const before = await skin(studio)
  await studio.locator('#body').press('G')
  await expect(studio.locator('#status')).toHaveText(/ in that body, so nothing has changed/)
  await expect(studio.locator('#body option:checked')).toHaveText('Neutral')
  expect(await skin(studio)).toEqual(before)
  for (const body of ['Woman', 'Boy', 'Neutral']) await chooseBody(studio, body)
})

for (const body of BODIES) test(`${body}: the buttons around the picture`, async ({ studio }) => {
  const rest = await chooseBody(studio, body)
  await select(studio, 'Left hip')
  await type(studio, control(studio, 'Forward / back').number, 60)
  const lifted = await skin(studio)

  await press(studio, 'Mirror pose')
  expect(await skin(studio)).not.toEqual(lifted)
  await expect(control(studio, 'Forward / back').number).toHaveValue('0')
  await press(studio, 'Mirror pose')
  expect(await skin(studio)).toEqual(lifted)

  await choose(studio, '#ranges', 'Extended')
  await select(studio, 'Left ankle')
  await press(studio, 'Reset pose')
  expect(await skin(studio)).toEqual(rest)

  // With both knees bent the body hangs in the air until it is put down.
  await select(studio, 'Left knee')
  await studio.getByLabel('Link sides').check()
  await type(studio, bend(studio), 60)
  const hanging = await skin(studio)
  await press(studio, 'Place on floor')
  expect(await skin(studio)).not.toEqual(hanging)
  await press(studio, 'Place on floor')
  await expect(studio.locator('#status')).toHaveText('The body already stands on the floor.')

  // Neither the camera nor what is shown changes the body.
  const standing = await skin(studio)
  for (const view of ['Front', 'Side', 'Back', 'Frame selected', 'Floor', 'Skeleton', 'Speed']) await press(studio, view)
  for (const part of ['Floor', 'Skeleton']) await expect(studio.getByRole('button', { name: part, exact: true })).toHaveAttribute('aria-pressed', 'false')
  await expect(studio.locator('#speed')).toBeVisible()
  expect(await skin(studio)).toEqual(standing)
})

test('both eyes look at a place, alone, together and ahead', async ({ studio }) => {
  await choose(studio, '#ranges', 'Extended')
  await select(studio, 'Left eye')
  const ahead = await skin(studio)
  await type(studio, studio.getByLabel('To the left in centimetres').filter({ visible: true }), 30)
  expect(await skin(studio)).not.toEqual(ahead)
  await press(studio, 'Look straight ahead')
  expect(await skin(studio)).toEqual(ahead)
  await studio.getByLabel('Eyes together').uncheck()
  await type(studio, control(studio, 'Out / in').number, 10)
  const one = await skin(studio)
  expect(one.left).not.toBe(ahead.left)
  expect(one.right).toBe(ahead.right)
})

test('going back to NASA only says what it takes back, and can be left', async ({ studio }) => {
  await choose(studio, '#ranges', 'Extended')
  const before = await skin(studio)
  await select(studio, 'Left index finger, tip')
  const tip = studio.locator('#panel .movement input[type=number]')
  await type(studio, tip, 30)
  const curled = await skin(studio)
  for (const [answer, look, chosen] of [['Keep Extended', curled, 'Extended'], ['Go back to NASA only', before, 'NASA only']]) {
    await studio.locator('#ranges').press('N')
    await expect(studio.locator('#ranges-dialog li')).toHaveText(/^Left index finger, tip, curl.*: 30°$/)
    await press(studio, answer)
    await expect(studio.locator('#ranges option:checked')).toHaveText(chosen)
    expect(await skin(studio)).toEqual(look)
  }
  await expect(tip).toBeDisabled()
})

test('the project is there again after a reload', async ({ studio }) => {
  await chooseBody(studio, 'Girl')
  await select(studio, 'Left shoulder')
  await type(studio, control(studio, 'Forward / back').number, 70)
  const before = await skin(studio)
  await saved(studio)
  await studio.reload()
  await skin(studio)
  await select(studio, 'Left shoulder')
  expect(await skin(studio)).toEqual(before)
  await expect(studio.locator('#body option:checked')).toHaveText('Girl')
  await expect(control(studio, 'Forward / back').number).toHaveValue('70')
})
