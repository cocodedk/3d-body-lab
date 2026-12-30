import { makeBodies, type Bodies } from './body'
import { makeBodyChoice } from './body-choice'
import { cameraTools, isView } from './camera-tools'
import { makeCharacter } from './character'
import { makeCore, VIEWS } from './core'
import { grab, handleGrip, pointGrip } from './drag'
import { editTools } from './edit-tools'
import { openEditor, type Editor } from './editor'
import { makeDisplay } from './display'
import { makeExport } from './export'
import { makeFigure } from './figure'
import { makeHairColour } from './hair'
import { makePanel } from './panel'
import { makeGaze } from './gaze'
import { clickBody } from './pick'
import { makePlace } from './place'
import type { Point } from './place-fields'
import { FIRST_NAME } from './file-words'
import { LOADED } from './portable'
import { makeProjects } from './projects'
import { makeRanges } from './ranges'
import { makeSession } from './session'
import { makeSelection } from './selection'
import { openStore, type Saved, type Store } from './store'
import { offerUndo } from './undo'
import { makeViewport } from './viewport'
import { loadWasm } from './wasm'
import { registerTools } from './webmcp'
import { allRows, mirrorText, ON_FLOOR, resetText, STATUS } from './words'

const NO_WEBGL =
  'This browser cannot show 3D right now. Please turn on graphics acceleration (some browsers call it hardware acceleration) in its settings and reload this page, or open 3D Body Lab in another browser.'
const NO_PICTURE = 'The browser has lost the 3D picture for a moment. Your changes are still here. If the picture does not come back, please reload this page once the top bar says “Saved in this browser”.'
const NOT_STARTED = '3D Body Lab could not start. Please reload the page to try again.'
const KEPT = 'Your last project could not be opened, so this is a new one. The old one is still under Projects.'
const KEPT_TOUCHING = 'In your last project, parts of the body pass through each other. That is no longer possible, so this is a new project. The old one is still under Projects.'
const SELECTED_RADIUS_METRES = 0.5

const element = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!

function say(text: string) {
  element('#message').textContent = text
  element('#message').hidden = false
}

/** Opens the saved project. Without working storage the studio still runs, and never writes over what it could not read. */
async function openSaved(editor: Editor, bodies: Bodies) {
  let store: Store
  let saved: Saved | undefined
  try {
    store = await openStore()
    saved = (await store.list())[0]
  } catch (error) {
    console.error(error)
    return { store: null }
  }
  if (!saved) {
    store.begin(FIRST_NAME)
    return { store }
  }
  await bodies.load(editor.savedBody(saved.text))
  const result = editor.load(saved.text)
  if (result === LOADED) {
    store.open(saved)
    return { store }
  }
  // It stays in the list as it is.
  return { store, problem: result === 'touching' ? KEPT_TOUCHING : KEPT }
}

async function start() {
  if (!document.createElement('canvas').getContext('webgl2')) return say(NO_WEBGL)
  const wasm = await loadWasm()
  const editor = openEditor(wasm)
  const core = makeCore(wasm)
  const bodies = makeBodies(editor)
  const blank = editor.save()
  const { store, problem } = await openSaved(editor, bodies)
  await bodies.load(editor.body())

  const viewport = makeViewport(element<HTMLCanvasElement>('#view'), core)
  const camera = editor.camera()
  if (camera) viewport.place(camera)
  const figure = makeFigure(editor, bodies)
  viewport.scene.add(figure.group)
  const session = makeSession(editor, figure, store, viewport.draw)
  viewport.onMoved(() => {
    editor.setCamera(viewport.standing())
    session.save()
  })
  viewport.onLost(lost => {
    say(NO_PICTURE)
    element('#message').hidden = !lost
  })
  const stage = element('#stage')
  const panel = makePanel(element('#panel'), session)
  const place = makePlace(session, panel.tell)
  const gaze = makeGaze(session, panel.tell)
  // Only one of the two has a point at a time: a wrist or an ankle is never an eye. Aimed eyes hold their handle right in
  // front of the point they look at.
  const point: Point = { at: () => place.at() ?? gaze.at(), first: () => !place.at() && editor.aimed(), move: (to, alone) => (place.at() ? place : gaze).move(to, alone) }
  figure.showPoint(point.at)
  const hairColour = makeHairColour(session)
  const rows = allRows(editor)
  const selection = makeSelection({ list: element<HTMLSelectElement>('#part'), find: element<HTMLInputElement>('#find'), nothing: element('#no-part') }, rows, session, figure, panel, [place, gaze, hairColour], viewport.draw)
  const note = (text: string, again?: () => string) => {
    if (again) panel.tell(text, again)
    else element('#status').textContent = text
  }
  const ranges = makeRanges(element<HTMLSelectElement>('#ranges'), element<HTMLDialogElement>('#ranges-dialog'), rows, session, note)
  const choice = makeBodyChoice(element<HTMLSelectElement>('#body'), bodies, session, note)
  const character = makeCharacter(editor, store, session.save, panel.tell)
  await character.find()
  const projects = makeProjects({ dialog: element('#projects-dialog'), unsaved: element('#unsaved-dialog'), pose: element('#pose-dialog'), changed: element('#changed-dialog'), beside: element('#reference'), choose: element('#file') }, blank, bodies, session, viewport, store, character)
  if (problem) store.begin(await projects.nextName())
  element('#projects').addEventListener('click', projects.open)
  element('#download').addEventListener('click', () => { const file = projects.save(); if (typeof file === 'string') panel.tell(file) })
  const exporting = makeExport(element('#export'), element('#export-dialog'), session, character, projects.nameNow, projects.pack, panel.tell)
  element('#panel').hidden = false
  grab(stage, viewport, session, [handleGrip(session, panel, selection.movement, () => figure.handle.position.toArray()), pointGrip(session, point)])
  const picking = clickBody(element('#view'), viewport, editor, selection.select)

  const placeOf = (bone: string, frames = editor.frames()) => frames[editor.bones.findIndex(({ joint }) => joint === bone)]!.slice(0, 3)
  const frameSelected = () => viewport.frame(placeOf(selection.joint()), SELECTED_RADIUS_METRES)
  const display = makeDisplay(viewport, figure, core, element('#speed'))
  viewport.draw()

  offerUndo(element('#undo'), element('#redo'), session)
  function showStatus() {
    element('#status').textContent = STATUS[session.status()]
    element('#status').dataset.save = session.status()
  }
  session.onChange(showStatus)
  showStatus()
  if (problem) note(problem)

  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-view]')) {
    button.addEventListener('click', () => isView(button.dataset.view) && viewport.look(button.dataset.view))
  }
  function mirror() {
    const done = session.mirror()
    const textFor = (result: typeof done) => mirrorText(rows, result, editor.values().angles)
    const { kept } = done
    const text = textFor(done)
    panel.tell(text, kept && (() => textFor(session.release(kept, editor.mirror))))
    return { ok: done.stop === 'free', note: text || null }
  }
  element('#mirror').addEventListener('click', mirror)
  function resetPose() {
    const done = session.resetPose()
    const text = resetText(done)
    panel.tell(text)
    return { ok: !text, note: text || null }
  }
  element('#reset').addEventListener('click', resetPose)
  element('#frame').addEventListener('click', frameSelected)
  element('#ground').addEventListener('click', () => { if (!session.placeOnFloor()) note(ON_FLOOR) })

  registerTools([
    {
      name: 'describe',
      description: 'Start here. Says what is on the page right now: the chosen body, the selected joint and the ones you can select, the camera, the views you can ask for, what is shown and whether a shape to compare with stands beside the body, and which character of another program the project keeps.',
      annotations: { readOnlyHint: true },
      execute: async () => ({ ok: true, page: '3D Body Lab', body: choice.chosen(), selected: selection.joint(), joints: selection.joints, kept_in_place: editor.kept(), eyes_together: editor.eyesTogether(), eyes_aimed: editor.aimed(), notes: panel.notes(), ranges: ranges.chosen(), camera: viewport.camera(), views: VIEWS, shown: display.shown, reference: !element('#reference').hidden, character: character.name() }),
    },
    ...projects.tools, ...exporting.tools,
    choice.tool,
    hairColour.tool,
    selection.tool,
    picking,
    ...place.tools(selection.select),
    ...gaze.tools,
    ranges.tool,
    ...editTools(session, panel, rows),
    {
      name: 'mirror_pose',
      description: 'Gives each side of the body the pose of the other side as one undoable edit, and says what could not be mirrored in full.',
      execute: async () => mirror(),
    },
    {
      name: 'reset_pose',
      description: 'Takes every movement back to zero and lets go of every kept hand and foot as one undoable edit; the measurements stay.',
      execute: async () => resetPose(),
    },
    ...cameraTools(viewport, core, frameSelected),
    display.tool,
  ])
}

start().catch(error => {
  console.error(error)
  say(NOT_STARTED)
})
