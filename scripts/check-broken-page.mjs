// K03 in the page, after `npm run build`: `node scripts/check-broken-page.mjs`.
//
// Hands damaged files to the tools and the file button of the page, also while the project cannot be saved, and damages what the
// browser stored. The open project, its undo and its character have to stay, and nothing may be asked of another site.
import { chromium } from '@playwright/test'
import { preview } from 'vite'
import config from '../playwright.config.js'
import { report } from './lib/arm-reader.mjs'
import { damageBytes, damageGlb, damageText, drawn } from './lib/damage.mjs'
import { withText } from './lib/glb.mjs'
import { BODY, openStudio, pose, surfaceFile } from './lib/studio.mjs'
import { call } from './lib/webmcp.mjs'

const PORT = 4180
const HERE = `http://localhost:${PORT}/`
const EACH = 20
const ELBOW = 'elbow-bend.R'
const [GOOD, UNSAVED] = [73, 74]
const PROJECTS = ['limb-studio', 'projects']
const FILES = ['limb-studio-files', 'files']
const OUTSIDE = 'https://example.com/x.png'
/** The one error that this check makes itself. */
const NO_ROOM = 'No room'
const base64 = bytes => Buffer.from(bytes).toString('base64')

const { editor } = openStudio([BODY])
pose(editor, { [ELBOW]: 40 })
const [still, rigged] = [false, true].map(skeleton => editor.glb(skeleton).file)
const project = editor.pack(surfaceFile(editor.bodies[BODY].id), new Uint8Array())
const good = editor.save()

const server = await preview({ root: 'web', preview: { port: PORT, strictPort: true } })
const browser = await chromium.launch(config.use.launchOptions)
const context = await browser.newContext()
const [outside, errors] = [new Set(), []]
context.on('request', request => {
  const url = request.url()
  if (url.startsWith('http') && !url.startsWith(HERE)) outside.add(url)
})

async function open() {
  const page = await context.newPage()
  page.on('pageerror', ({ message }) => { if (message !== NO_ROOM) errors.push(message) })
  await page.goto(HERE)
  await page.locator('#panel:not([hidden])').waitFor({ state: 'attached' })
  return page
}
/** Reads a table of the browser's storage, after it was given these rows. */
const table = (page, [name, store], rows = []) => page.evaluate(([database, wanted, given]) => new Promise((resolve, reject) => {
  const opening = indexedDB.open(database)
  opening.addEventListener('error', () => reject(opening.error))
  opening.addEventListener('success', () => {
    const all = opening.result.transaction(wanted, 'readwrite')
    const there = all.objectStore(wanted)
    for (const [key, value] of given) there.put(value, key)
    const [keys, values] = [there.getAllKeys(), there.getAll()]
    all.addEventListener('complete', () => {
      opening.result.close()
      resolve(keys.result.map((key, i) => [key, values.result[i]]))
    })
  })
}), [name, store, rows])
const elbow = async page => (await call(page, 'describe_body')).values.find(({ id }) => id === ELBOW).value
const status = (page, wanted) => page.waitForFunction(is => document.querySelector('#status').dataset.save === is, wanted)
/** All that the page says about the project, but not what can be done again, which is there after an undo, nor the camera,
 * which steps back for a shape beside the body. */
async function whole(page) {
  const [about, body] = [await call(page, 'describe'), await call(page, 'describe_body')]
  return JSON.stringify([{ ...about, camera: null }, { ...body, can_redo: null }, (await call(page, 'list_projects')).projects.length])
}

const page = await open()
await call(page, 'open_pose', { file: base64(rigged), keep: true })
await call(page, 'set_value', { id: ELBOW, value: GOOD })
await status(page, 'saved')
const { open: mine } = await call(page, 'list_projects')
let start = await whole(page)

const sent = {
  open_project: draw => ({ file: base64(damageBytes(draw, project)) }),
  open_pose: draw => ({ file: base64(damageGlb(draw, rigged)) }),
  show_reference: draw => ({ file: base64(damageGlb(draw, still)) }),
}
async function hand(state, first) {
  for (const [tool, make] of Object.entries(sent)) {
    let [refused, wrong] = [0, []]
    for (let seed = first; seed < first + EACH; seed++) {
      const { ok } = await call(page, tool, make(drawn(seed)))
      if (!ok) refused++
      else await call(page, tool === 'open_pose' ? 'undo' : 'remove_reference')
      await status(page, state)
      if (await whole(page) !== start) wrong.push(seed)
    }
    report(!wrong.length && refused, `${state}, ${tool}: ${EACH} damaged files, ${refused} refused, the project as it was ${wrong}`)
  }
}
await hand('saved', 0)
// From here on the browser has no room for another save.
await page.evaluate(text => { IDBObjectStore.prototype.put = () => { throw new DOMException(text, 'QuotaExceededError') } }, NO_ROOM)
await call(page, 'set_value', { id: ELBOW, value: UNSAVED })
await status(page, 'failed')
start = await whole(page)
await hand('failed', EACH)

/** Chooses files as an artist does, and answers what the page then says in its dialog. */
async function choose(...files) {
  await page.evaluate(() => document.querySelector('#projects').click())
  await page.locator('#projects-dialog').waitFor()
  await page.locator('#file').setInputFiles(files.map(([name, bytes]) => ({ name, mimeType: '', buffer: Buffer.from(bytes) })))
  const text = await page.waitForFunction(() => {
    const [changed, taken] = ['#changed-dialog', '#pose-dialog'].map(id => document.querySelector(id))
    if (changed.open) return changed.querySelector('ul').textContent
    return (taken.open ? taken : document.querySelector('#projects-dialog')).querySelector('.stop').textContent
  }).then(said => said.jsonValue())
  await page.evaluate(() => { for (const dialog of document.querySelectorAll('dialog[open]')) dialog.close('') })
  return text
}
const cut = bytes => bytes.slice(0, bytes.length / 2)
for (const [what, files] of Object.entries({
  'a cut ZIP file': [['a.zip', cut(editor.bundle(project, rigged))]],
  'a cut project': [['a.limb', cut(project)]],
  'a project with a cut GLB file': [['a.limb', project], ['a.glb', cut(rigged)]],
  'a cut GLB file': [['a.glb', cut(rigged)]],
})) report(await choose(...files) && await whole(page) === start, `chosen with the button: ${what} is refused in words, the project as it was`)

/** Files that name something on another site, or a picture far larger than the memory. */
const naming = change => withText(rigged, text => JSON.stringify(change(JSON.parse(text))))
const PNG = Buffer.from('89504e470d0a1a0a0000000d49484452ffffffffffffffff08060000000000000000', 'hex')
for (const [what, file, fine] of [
  ['its numbers on another site', naming(all => ({ ...all, buffers: [{ ...all.buffers[0], uri: OUTSIDE }] })), false],
  ['a picture on another site', naming(all => ({ ...all, images: [{ uri: OUTSIDE }] })), true],
  ['a picture of four billion points a side', naming(all => ({ ...all, images: [{ uri: `data:image/png;base64,${base64(PNG)}` }] })), true],
]) {
  const { ok } = await call(page, 'open_pose', { file: base64(file) })
  if (ok) await call(page, 'undo')
  report(ok === fine && await whole(page) === start, `a file with ${what} is ${ok ? 'read without it' : 'refused'}`)
}
await call(page, 'undo')
report(await elbow(page) === GOOD, 'one step back is still the edit before')
await page.close()

// What the browser stored is damaged: the file of the kept character, and rows of the list. The row saved last is opened first.
const second = await open()
const [[hash, character]] = await table(second, FILES)
await table(second, FILES, [[hash, cut(character)]])
const texts = [...Array.from({ length: EACH }, (_, seed) => damageText(drawn(seed), good)), 'null', '{}', '', good.slice(0, 100)]
const rows = texts.map((text, n) => [`broken-${n}`, { id: `broken-${n}`, name: `Broken ${n}`, text, saved: Date.now() + n }])
const before = await table(second, PROJECTS, rows)
await second.close()
const last = await open()
const said = await last.locator('#status').textContent()
const kept = new Map(await table(last, PROJECTS))
report(said.startsWith('Your last project could not be opened') && before.every(([id, { text }]) => kept.get(id)?.text === text), `the page starts on a cut project, says so, and all ${before.length} projects are there as they were`)
let refused = 0
for (const [id] of rows) if (!(await call(last, 'open_project', { id })).ok) refused++
const { ok } = await call(last, 'open_project', { id: mine })
report(refused && ok && await elbow(last) === GOOD, `${refused} of ${rows.length} damaged ones are refused, and the good project opens after them`)
const unread = [await call(last, 'export_character'), await call(last, 'download_project')]
report(unread.every(({ error }) => error?.includes('could not read the character')), 'the stored file of its character was cut: nothing is written from it, and both say so')

report(!outside.size, `nothing was asked of another site ${[...outside]}`)
report(!errors.length, `no error in the page ${errors.slice(0, 3)}`)
await browser.close()
await server.close()
process.exit()
