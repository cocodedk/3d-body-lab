// The project as a file an artist can take along: download it, and open one in place of the open project.
import type { Bodies } from './body'
import { FILE_PROBLEMS, LOADED } from './portable'
import type { Session } from './session'
import type { Viewport } from './viewport'
import { given, refuse, type Tool } from './webmcp'
import { FILE_TEXTS } from './file-words'

const ENDING = '.limb'
const FILE_TYPE = 'application/zip'
const REPLACE = 'open'

interface Parts { download: HTMLButtonElement; open: HTMLButtonElement; choose: HTMLInputElement; dialog: HTMLDialogElement }
type Unpacked = Extract<ReturnType<Session['editor']['unpack']>, { text: string }>

export function makeProjectFile({ download, open, choose, dialog }: Parts, bodies: Bodies, session: Session, viewport: Viewport, say: (text: string) => void) {
  const { editor } = session
  let waiting: Unpacked | null = null

  function save() {
    session.finish()
    const file = new Blob([editor.pack(bodies.file(editor.body()))], { type: FILE_TYPE })
    const now = new Date()
    const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(part => String(part).padStart(2, '0')).join('-')
    const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: `limb-studio-${day}${ENDING}` })
    link.click()
    URL.revokeObjectURL(link.href)
    return { name: link.download, bytes: file.size }
  }

  /** What is in a file, or in words why it is refused. */
  async function read(file: Blob) {
    if (file.size > editor.mostFileBytes) return FILE_TEXTS[FILE_PROBLEMS[1]]
    const found = editor.unpack(new Uint8Array(await file.arrayBuffer()))
    return 'problem' in found ? FILE_TEXTS[found.problem] : found
  }

  /** Opens it in place of the open project. In words why not; empty when it is open. */
  async function replace({ text, surface }: Unpacked) {
    try {
      await bodies.load(editor.savedBody(text), surface)
    } catch (error) {
      console.error(error)
      return FILE_TEXTS.damaged
    }
    const result = session.open(text)
    if (result !== LOADED) return FILE_TEXTS[result]
    viewport.place(editor.camera() ?? viewport.start)
    return ''
  }

  download.addEventListener('click', save)
  open.addEventListener('click', () => choose.click())
  choose.addEventListener('change', async () => {
    const file = choose.files?.[0]
    // So that the same file can be chosen again.
    choose.value = ''
    if (!file) return
    const found = await read(file)
    if (typeof found === 'string') return say(found)
    waiting = found
    dialog.querySelector('strong')!.textContent = file.name
    dialog.returnValue = ''
    dialog.showModal()
  })
  dialog.addEventListener('close', async () => {
    const chosen = waiting
    waiting = null
    if (!chosen || dialog.returnValue !== REPLACE) return
    const problem = await replace(chosen)
    if (problem) say(problem)
  })

  const tools: Tool[] = [
    {
      name: 'download_project',
      description: 'Downloads the open project as one file that opens on any computer, and returns its name and size.',
      execute: async () => ({ ok: true, ...save() }),
    },
    {
      name: 'open_project',
      description: 'Opens a project file, given as base64, in place of the open project; this cannot be undone, so it needs replace set to true.',
      inputSchema: { type: 'object', properties: { file: { type: 'string' }, replace: { type: 'boolean' } }, required: ['file', 'replace'] },
      execute: async input => {
        const { file, replace: sure } = given(input)
        if (typeof file !== 'string') return refuse('Give the file as base64.')
        if (sure !== true) return refuse('This replaces the open project and cannot be undone. Send replace as true to go on.')
        const bytes = await fetch(`data:${FILE_TYPE};base64,${file}`).then(answer => answer.blob(), () => null)
        if (!bytes) return refuse('Give the file as base64.')
        const found = await read(bytes)
        const problem = typeof found === 'string' ? found : await replace(found)
        return problem ? refuse(problem) : { ok: true }
      },
    },
  ]
  return { tools }
}
