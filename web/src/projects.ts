// The projects this browser keeps: choose one, begin one, name it, or open a file as another one. None is ever replaced.
import type { Bodies } from './body'
import { FILE_TEXTS, FIRST_NAME, IN_USE, savedText, UNSAVED } from './file-words'
import { make } from './make'
import { LOADED } from './portable'
import { makePoseFile } from './pose-file'
import { download, exportPose, fileFrom, nameOf, POSE_ENDING, readFile } from './project-file'
import { makeReference } from './reference'
import type { Session } from './session'
import type { Store } from './store'
import type { Viewport } from './viewport'
import { given, refuse, type Tool } from './webmcp'

const LEAVE = 'leave'

interface Parts { dialog: HTMLDialogElement; unsaved: HTMLDialogElement; pose: HTMLDialogElement; beside: HTMLElement; choose: HTMLInputElement }

export function makeProjects({ dialog, unsaved, pose, beside, choose }: Parts, blank: string, bodies: Bodies, session: Session, viewport: Viewport, store: Store | null) {
  const { editor } = session
  const reference = makeReference(beside, editor, viewport)
  const poseFile = makePoseFile(pose, session, reference)
  const [list, name, problem] = [dialog.querySelector('ul')!, dialog.querySelector('input')!, dialog.querySelector<HTMLElement>('.stop')!]
  const nameNow = () => store?.name() ?? FIRST_NAME
  const showName = () => { document.title = `${nameNow()} · Limb Studio` }

  /** Asks before work that could not be saved is left. */
  function mayLeave() {
    unsaved.returnValue = ''
    unsaved.showModal()
    return new Promise<boolean>(resolve => unsaved.addEventListener('close', () => resolve(unsaved.returnValue === LEAVE), { once: true }))
  }

  /** Goes to another project once the open one is saved. In words why not; empty when it is open, null when the artist stays. */
  async function go(text: string, take: () => void, { surface, sure }: { surface?: Uint8Array; sure?: boolean } = {}) {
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
    viewport.place(editor.camera() ?? viewport.start)
    showName()
    return ''
  }

  const begin = (wanted: string, sure?: boolean) => go(blank, () => store?.begin(wanted), { sure })
  async function openFile(file: Blob, wanted: string, sure?: boolean) {
    const found = await readFile(editor, file)
    return typeof found === 'string' ? found : go(found.text, () => store?.begin(wanted), { surface: found.surface, sure })
  }
  async function openSaved(id: string, sure?: boolean) {
    const saved = (await store?.list())?.find(known => known.id === id)
    return saved ? go(saved.text, () => store!.open(saved), { sure }) : FILE_TEXTS.gone
  }
  async function rename(wanted: string) {
    if (wanted) await store?.rename(wanted)
    showName()
  }
  async function nextName() {
    const names = (await store?.list() ?? []).map(saved => saved.name)
    let number = names.length + 1
    while (names.includes(`Project ${number}`)) number++
    return `Project ${number}`
  }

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
  async function done(going: Promise<string | null>) {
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
  choose.addEventListener('change', () => {
    const file = choose.files?.[0]
    // So that the same file can be chosen again.
    choose.value = ''
    if (!file) return
    if (!file.name.toLowerCase().endsWith(POSE_ENDING)) return done(openFile(file, nameOf(file.name)))
    dialog.close()
    poseFile.open(file)
  })
  const save = () => {
    session.finish()
    return download(editor, bodies.file(editor.body()), nameNow())
  }
  const savePose = (skeleton: boolean) => {
    session.finish()
    return exportPose(editor, nameNow(), skeleton)
  }
  const open = async () => {
    session.finish()
    await session.save()
    await show()
    if (!dialog.open) dialog.showModal()
  }
  showName()

  const sure = { leave_unsaved: { type: 'boolean' } }
  /** A tool cannot answer the question about unsaved work, so it has to say beforehand that it may be left. */
  async function answer(input: Record<string, unknown>, act: (sure: true) => Promise<string | null>) {
    session.finish()
    await session.save()
    if (session.status() !== 'saved' && input.leave_unsaved !== true) return refuse(UNSAVED)
    const text = await act(true)
    return text ? refuse(text) : { ok: true, name: nameNow() }
  }
  const tools: Tool[] = [
    ...poseFile.tools,
    ...reference.tools,
    {
      name: 'list_projects',
      description: 'Lists the projects this browser keeps, with id, name, body and when each was saved, and says which one is open.',
      annotations: { readOnlyHint: true },
      execute: async () => ({ ok: true, open: store?.id() ?? null, projects: (await store?.list() ?? []).map(saved => ({ id: saved.id, name: saved.name, about: savedText(saved) })) }),
    },
    {
      name: 'open_project',
      description: 'Opens a kept project by its id, or a project file given as base64 as another project; the open one is saved and stays in the list.',
      inputSchema: { type: 'object', properties: { id: { type: 'string' }, file: { type: 'string' }, name: { type: 'string' }, ...sure } },
      execute: async input => {
        const { id, file, name: wanted } = given(input)
        if (typeof id === 'string') return answer(given(input), sure => openSaved(id, sure))
        if (typeof file !== 'string') return refuse('Give the id of a kept project, or a file as base64.')
        const bytes = await fileFrom(file)
        if (!bytes) return refuse('Give the file as base64.')
        const called = typeof wanted === 'string' && wanted.trim() ? wanted.trim() : await nextName()
        return answer(given(input), sure => openFile(bytes, called, sure))
      },
    },
    {
      name: 'new_project',
      description: 'Begins a new project with the neutral body; the open one is saved and stays in the list.',
      inputSchema: { type: 'object', properties: { ...sure } },
      execute: async input => answer(given(input), async sure => begin(await nextName(), sure)),
    },
    {
      name: 'rename_project',
      description: 'Gives the open project another name.',
      inputSchema: { type: 'object', properties: { name: { type: 'string' } }, required: ['name'] },
      execute: async input => {
        const { name: wanted } = given(input)
        if (typeof wanted !== 'string' || !wanted.trim()) return refuse('Give a name.')
        await rename(wanted.trim())
        return { ok: true, name: nameNow() }
      },
    },
    {
      name: 'download_project',
      description: 'Downloads the open project as one file that opens on any computer, and returns its name and size.',
      async execute() {
        const file = save()
        return typeof file === 'string' ? refuse(file) : { ok: true, ...file }
      },
    },
    {
      name: 'export_pose',
      description: 'Downloads the body as a GLB file for Blender and other 3D programs, and returns its name and size. With skeleton true it rests, has joints that can be bent there, and holds the pose as the clip LimbPose; otherwise it is a still shape.',
      inputSchema: { type: 'object', properties: { skeleton: { type: 'boolean' } } },
      execute: async input => ({ ok: true, ...savePose(given(input).skeleton === true) }),
    },
  ]
  return { tools, open, save, savePose, nextName }
}
