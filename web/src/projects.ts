// The projects this browser keeps: choose one, begin one, name it, or open a file as another one. None is ever replaced.
import type { Bodies } from './body'
import type { KeptCharacter } from './character'
import { askAbout, changesOf } from './changes'
import { CHARACTER_UNREAD, FILE_TEXTS, FIRST_NAME, IN_USE, NO_BUNDLE, savedText } from './file-words'
import { ask, make } from './make'
import { LOADED, type ProjectFile } from './portable'
import { makePoseFile } from './pose-file'
import { BUNDLED_PROJECT, bytesOf, chosen, ENDING, FILE_TYPE, give, nameOf, POSE_ENDING, readFile } from './project-file'
import { projectTools } from './project-tools'
import { makeReference } from './reference'
import type { Session } from './session'
import { freeName, type Store } from './store'
import type { Viewport } from './viewport'

const LEAVE = 'leave'

interface Parts { dialog: HTMLDialogElement; unsaved: HTMLDialogElement; pose: HTMLDialogElement; changed: HTMLDialogElement; beside: HTMLElement; choose: HTMLInputElement }

export function makeProjects({ dialog, unsaved, pose, changed, beside, choose }: Parts, blank: string, bodies: Bodies, session: Session, viewport: Viewport, store: Store | null, character: KeptCharacter) {
  const { editor } = session
  const reference = makeReference(beside, editor, viewport)
  const poseFile = makePoseFile(pose, session, reference, character)
  const [list, name, problem] = [dialog.querySelector('ul')!, dialog.querySelector('input')!, dialog.querySelector<HTMLElement>('.stop')!]
  const nameNow = () => store?.name() ?? FIRST_NAME
  const showName = () => { document.title = `${nameNow()} · Limb Studio` }

  /** Asks before work that could not be saved is left. */
  const mayLeave = async () => (await ask(unsaved)) === LEAVE

  /** Goes to another project once the open one is saved. In words why not; empty when it is open, null when the artist stays. */
  async function go(text: string, take: () => void, { surface, sent, sure }: { surface?: Uint8Array; sent?: Uint8Array; sure?: boolean } = {}) {
    try {
      await bodies.load(editor.savedBody(text), surface)
    } catch (error) {
      console.error(error)
      return surface ? FILE_TEXTS.damaged : FILE_TEXTS.body
    }
    session.finish()
    await session.save()
    if (session.status() !== 'saved' && !sure && !(await mayLeave())) return null
    const result = session.open(text, take)
    if (result !== LOADED) return FILE_TEXTS[result]
    await character.find(sent)
    viewport.place(editor.camera() ?? viewport.start)
    showName()
    return ''
  }

  const begin = (wanted: string, sure?: boolean) => go(blank, () => store?.begin(wanted), { sure })
  const openRead = ({ text, surface, character: sent }: ProjectFile, wanted: string, sure?: boolean) => go(text, () => store?.begin(wanted), { surface, sent, sure })
  /** Opens the bytes of a project file. */
  const openFile = async (file: Uint8Array, wanted: string) => {
    const project = readFile(editor, file)
    return typeof project === 'string' ? project : openRead(project, wanted)
  }
  /** Opens a project that comes with a GLB file. When the two differ, the artist hears how before anything is opened. */
  async function openBoth(file: Uint8Array, glb: Uint8Array<ArrayBuffer>, wanted: string) {
    const project = readFile(editor, file)
    if (typeof project === 'string') return project
    const found = changesOf(editor, project, glb)
    const choice = found ? await askAbout(changed, found) : 'project'
    if (!choice) return null
    const text = await openRead(project, wanted)
    if (text === '' && choice === 'pose') {
      dialog.close()
      poseFile.open(wanted + POSE_ENDING, glb, found?.at ?? 0)
    }
    return text
  }
  async function openSaved(id: string, sure?: boolean) {
    const saved = (await store?.list())?.find(known => known.id === id)
    return saved ? go(saved.text, () => store!.open(saved), { sure }) : FILE_TEXTS.gone
  }
  async function rename(wanted: string) {
    if (wanted) await store?.rename(wanted)
    showName()
  }
  const nextName = () => freeName(store)

  async function show() {
    name.value = nameNow()
    name.disabled = !store
    problem.textContent = ''
    const rows = (await store?.list() ?? []).map(saved => {
      const open = make('button', { type: 'button', ariaLabel: `Open ${saved.name}` }, 'Open')
      open.addEventListener('click', () => done(openSaved(saved.id)))
      const what = make('span', { className: 'name' }, saved.name, make('span', { className: 'hint' }, savedText(saved)))
      return make('li', { className: 'row' }, what, saved.id === store!.id() ? IN_USE : open)
    })
    list.replaceChildren(...rows)
  }
  /** Closes the list when the project is open, or says there why it is not. */
  async function done(going: Promise<string | null> | string) {
    const text = await going
    if (text) problem.textContent = text
    else if (text === '') dialog.close()
  }

  dialog.querySelector('#new')!.addEventListener('click', async () => done(begin(await nextName())))
  dialog.querySelector('#open')!.addEventListener('click', () => choose.click())
  name.addEventListener('change', async () => {
    await rename(name.value.trim())
    await show()
  })
  choose.addEventListener('change', async () => {
    const { zip, project, glb } = chosen(choose)
    if (zip) {
      const both = editor.unbundle(await bytesOf(editor, zip))
      return done(both ? openBoth(both.project, both.glb, nameOf(zip.name)) : NO_BUNDLE)
    }
    const written = glb && await bytesOf(editor, glb)
    if (project) {
      const [bytes, wanted] = [await bytesOf(editor, project), project.name === BUNDLED_PROJECT ? await nextName() : nameOf(project.name)]
      return done(written ? openBoth(bytes, written, wanted) : openFile(bytes, wanted))
    }
    if (!written) return
    dialog.close()
    poseFile.open(glb.name, written)
  })
  /** The open project as a file, or in words why not. */
  function pack() {
    session.finish()
    const file = editor.pack(bodies.file(editor.body()), character.bytes())
    return typeof file !== 'string' ? file : file === 'large' ? FILE_TEXTS.full : CHARACTER_UNREAD
  }
  const save = () => {
    const file = pack()
    return typeof file === 'string' ? file : give(file, FILE_TYPE, nameNow(), ENDING)
  }
  const open = async () => {
    session.finish()
    await session.save()
    await show()
    if (!dialog.open) dialog.showModal()
  }
  showName()

  const tools = [...poseFile.tools, ...reference.tools, ...projectTools({ begin, openRead, openSaved, rename, save, nameNow, nextName }, session, store)]
  return { tools, open, save, pack, nameNow, nextName }
}
