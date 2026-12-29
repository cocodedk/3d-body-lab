import { makeBodies } from './body'
import { makeBodyChoice } from './body-choice'
import { cameraTools, isView } from './camera-tools'
import { makeCore, VIEWS } from './core'
import { dragHandle } from './drag'
import { editTools } from './edit-tools'
import { openEditor, type Editor } from './editor'
import { makeDisplay } from './display'
import { makeFigure } from './figure'
import { makePanel } from './panel'
import { makeRanges } from './ranges'
import { makeSession } from './session'
import { makeSelection } from './selection'
import { openStore } from './store'
import { makeViewport } from './viewport'
import { loadWasm } from './wasm'
import { registerTools } from './webmcp'
import { allRows, NO_BODY, STATUS } from './words'

const NO_WEBGL =
  'This browser cannot show 3D right now. Please turn on graphics acceleration (some browsers call it hardware acceleration) in its settings and reload this page, or open Limb Studio in another browser.'
const NOT_STARTED = 'Limb Studio could not start. Please reload the page to try again.'
const KEPT = 'Your last project could not be opened, so this is a new one. A copy of the old one is kept in this browser.'
const SELECTED_RADIUS_METRES = 0.5

const element = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!

function say(text: string) {
  element('#message').textContent = text
  element('#message').hidden = false
}

/** Opens the saved project. Without working storage the studio still runs, and never writes over what it could not read. */
async function openSaved(opening: Promise<Editor>) {
  try {
    const store = await openStore()
    const saved = await store.read()
    const editor = await opening
    const unreadable = saved !== undefined && !editor.load(saved)
    if (unreadable) await store.keep(saved)
    return { store, unreadable }
  } catch (error) {
    console.error(error)
    return { store: null, unreadable: false }
  }
}

async function start() {
  if (!document.createElement('canvas').getContext('webgl2')) return say(NO_WEBGL)
  const loading = loadWasm()
  const opening = loading.then(openEditor)
  const [wasm, editor, { store, unreadable }] = await Promise.all([loading, opening, openSaved(opening)])
  const core = makeCore(wasm)
  const bodies = makeBodies(wasm, editor.bodies)
  await bodies.load(editor.body())

  const viewport = makeViewport(element<HTMLCanvasElement>('#view'), core)
  const figure = makeFigure(editor, bodies)
  viewport.scene.add(figure.group)
  const session = makeSession(editor, figure, store, viewport.draw)
  const stage = element('#stage')
  const panel = makePanel(element('#panel'), session)
  const rows = allRows(editor)
  const selection = makeSelection(element<HTMLSelectElement>('#part'), rows, session, figure, panel, viewport.draw)
  const ranges = makeRanges(element<HTMLSelectElement>('#ranges'), element<HTMLDialogElement>('#ranges-dialog'), rows, session)
  const choice = makeBodyChoice(element<HTMLSelectElement>('#body'), bodies, session, () => { element('#status').textContent = NO_BODY })
  element('#panel').hidden = false
  dragHandle(stage, viewport, session, panel, selection.movement, () => figure.handle.position.toArray())

  const selectedAt = () => editor.frames()[editor.bones.findIndex(({ joint }) => joint === selection.joint())]!.slice(0, 3)
  const frameSelected = () => viewport.frame(selectedAt(), SELECTED_RADIUS_METRES)
  function placePanel() {
    if (session.active()) return
    const body = editor.frames()[0]!.slice(0, 3)
    const [joint, limb, middle] = [selectedAt(), figure.handle.position.toArray(), body].map(viewport.toScreen)
    panel.place(joint!, limb!, middle!, stage.clientWidth, stage.clientHeight)
  }
  viewport.onDraw(placePanel)
  const display = makeDisplay(viewport, figure, core, element('#speed'))
  viewport.draw()

  const undo = element<HTMLButtonElement>('#undo')
  const redo = element<HTMLButtonElement>('#redo')
  undo.addEventListener('click', session.undo)
  redo.addEventListener('click', session.redo)
  addEventListener('keydown', event => {
    if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'z') return
    event.preventDefault()
    if (event.shiftKey) session.redo()
    else session.undo()
  })
  function showStatus() {
    undo.disabled = !editor.canUndo()
    redo.disabled = !editor.canRedo()
    element('#status').textContent = STATUS[session.status()]
  }
  session.onChange(showStatus)
  showStatus()
  if (unreadable) element('#status').textContent = KEPT

  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-view]')) {
    button.addEventListener('click', () => isView(button.dataset.view) && viewport.look(button.dataset.view))
  }
  element('#frame').addEventListener('click', frameSelected)

  registerTools([
    {
      name: 'describe',
      description: 'Says what is on the page right now: the chosen body, the selected joint and the ones you can select, the camera, the views you can ask for and what is shown.',
      annotations: { readOnlyHint: true },
      execute: async () => ({ ok: true, page: 'Limb Studio', body: choice.chosen(), selected: selection.joint(), joints: selection.joints, notes: panel.notes(), ranges: ranges.chosen(), camera: viewport.camera(), views: VIEWS, shown: display.shown }),
    },
    choice.tool,
    selection.tool,
    ranges.tool,
    ...editTools(session, rows),
    ...cameraTools(viewport, core, frameSelected),
    display.tool,
  ])
}

start().catch(error => {
  console.error(error)
  say(NOT_STARTED)
})
