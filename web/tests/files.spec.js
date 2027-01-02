// Projects and files: names, a second project, project files, and poses that go out as GLB and come back in.
import { readFileSync, writeFileSync } from 'node:fs'
import { elbowRenamed, THEIR_ELBOW } from './agent.js'
import { choose, control, expect, give, press, reload, saved, select, skin, test, type } from './studio.js'

const DIALOG = '#projects-dialog'

/** Bends the elbow, and answers how that looks. */
async function posed(page, degrees = 80) {
  await select(page, 'Right elbow')
  await type(page, control(page, 'Bend').number, degrees)
  return skin(page)
}
/** Chooses a file the way an artist does; the browser's own window for it cannot be driven. */
async function openFile(page, ...files) {
  await press(page, 'Projects…')
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), press(page, 'Open a file…')])
  await chooser.setFiles(files.map(({ name, path }) => ({ name, mimeType: 'application/octet-stream', buffer: readFileSync(path) })))
}
const exported = (page, kind) => give(page, async () => {
  await press(page, 'Export…')
  await press(page, kind)
})

test('two projects are kept apart, and open again after a reload', async ({ studio }) => {
  const rest = await skin(studio)
  const bent = await posed(studio)
  await press(studio, 'Projects…')
  await type(studio, studio.getByLabel('Name of the open project'), 'Bent arm')
  await expect(studio.locator(`${DIALOG} li`)).toContainText(['Bent arm'])
  await press(studio, 'New project')
  await expect(studio.locator(DIALOG)).toBeHidden()
  expect(await skin(studio)).toEqual(rest)

  await select(studio, 'Left knee')
  await type(studio, control(studio, 'Bend').number, 50)
  const kneeling = await skin(studio)
  await saved(studio)
  await studio.reload()
  expect(await skin(studio)).toEqual(kneeling)
  await press(studio, 'Projects…')
  await press(studio, 'Open Bent arm')
  await expect(studio.locator(DIALOG)).toBeHidden()
  expect(await skin(studio)).toEqual(bent)
  await expect(studio).toHaveTitle('Bent arm · 3D Body Lab')
})

test('a downloaded project opens again as another one', async ({ studio }) => {
  const bent = await posed(studio)
  const file = await give(studio, () => press(studio, 'Download'))
  expect(file.name).toMatch(/\.limb$/)
  await press(studio, 'Reset pose')
  expect(await skin(studio)).not.toEqual(bent)
  await openFile(studio, file)
  await expect(studio.locator(DIALOG)).toBeHidden()
  expect(await skin(studio)).toEqual(bent)
  await press(studio, 'Projects…')
  await expect(studio.locator(`${DIALOG} li`)).toHaveCount(2)
})

test('a pose goes out as GLB and comes back in', async ({ studio }) => {
  const rest = await skin(studio)
  await posed(studio)
  const file = await exported(studio, 'With skeleton')
  expect(file.name).toMatch(/\.glb$/)
  await press(studio, 'Reset pose')
  await openFile(studio, file)
  await expect(studio.locator('#pose-dialog')).toBeVisible()
  expect(await skin(studio), 'nothing changes before the answer').toEqual(rest)
  await press(studio, 'Take this pose')
  await expect(studio.locator('#pose-dialog')).toBeHidden()
  await expect(control(studio, 'Bend').number).toHaveValue('80')
  expect(await skin(studio)).not.toEqual(rest)
  await press(studio, 'Undo')
  expect(await skin(studio)).toEqual(rest)
})

test('a joint that another program named its own way is chosen by hand', async ({ studio }, info) => {
  await posed(studio, 40)
  const file = await exported(studio, 'With skeleton')
  const renamed = { name: file.name, path: info.outputPath(file.name) }
  writeFileSync(renamed.path, elbowRenamed(readFileSync(file.path)))
  await press(studio, 'Reset pose')
  await openFile(studio, renamed)
  await studio.locator('#pose-dialog summary').click()
  await choose(studio, '#pose-dialog label:has-text("Right forearm") select', THEIR_ELBOW)
  await press(studio, 'Take this pose')
  await expect(control(studio, 'Bend').number).toHaveValue('40')
})

test('a still shape stands beside the body and can be taken away', async ({ studio }) => {
  await posed(studio)
  const file = await exported(studio, 'Without skeleton')
  await press(studio, 'Reset pose')
  await openFile(studio, file)
  await expect(studio.locator('#reference')).toBeVisible()
  await press(studio, 'Take the shape away')
  await expect(studio.locator('#reference')).toBeHidden()
})

test('a character is kept, gets the new pose, and can be let go', async ({ studio }) => {
  await posed(studio)
  const file = await exported(studio, 'With skeleton')
  await openFile(studio, file)
  await studio.getByLabel('Keep this character with the project').check()
  await press(studio, 'Take this pose')
  // The character is kept first. Then the dialog closes and gives the focus back to the button that opened it.
  await expect(studio.locator('#pose-dialog')).toBeHidden()
  await posed(studio, 40)
  await saved(studio)
  await reload(studio)
  const back = await give(studio, async () => {
    await press(studio, 'Export…')
    await studio.locator('#character button[value=character]').click()
  })
  expect(back.name).toMatch(/\.glb$/)
  await press(studio, 'Export…')
  await press(studio, 'Stop keeping this character')
  await expect(studio.locator('#character')).toBeHidden()
})

test('the project and its GLB file come back together', async ({ studio }) => {
  const bent = await posed(studio)
  const file = await exported(studio, 'With skeleton and project')
  expect(file.name).toMatch(/\.zip$/)
  await press(studio, 'Reset pose')
  await openFile(studio, file)
  await expect(studio.locator(DIALOG)).toBeHidden()
  expect(await skin(studio)).toEqual(bent)
})

test('a GLB file that was changed shows what differs, and its pose can be taken', async ({ studio }) => {
  await posed(studio, 40)
  const elsewhere = await exported(studio, 'With skeleton')
  const before = await posed(studio)
  const project = await give(studio, () => press(studio, 'Download'))
  await openFile(studio, project, elsewhere)
  await expect(studio.locator('#changed-dialog li').first()).toBeVisible()
  expect(await skin(studio)).toEqual(before)
  await press(studio, 'Open the project and choose this pose')
  await press(studio, 'Take this pose')
  await select(studio, 'Right elbow')
  await expect(control(studio, 'Bend').number).toHaveValue('40')
  expect(await skin(studio)).not.toEqual(before)
})

test('a file that is none of ours is refused in words, and nothing changes', async ({ studio }) => {
  const bent = await posed(studio)
  const file = await give(studio, () => press(studio, 'Download'))
  await openFile(studio, { ...file, path: 'package.json' })
  await expect(studio.locator(`${DIALOG} .stop`)).not.toBeEmpty()
  await studio.keyboard.press('Escape')
  expect(await skin(studio)).toEqual(bent)
})
