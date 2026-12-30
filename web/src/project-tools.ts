// What an agent can do with the projects this browser keeps.
import { changesOf } from './changes'
import { CHANGED, savedText, UNSAVED } from './file-words'
import type { ProjectFile } from './portable'
import { bytesFrom, GIVE_GLB, readFile, SENT_FILE } from './project-file'
import type { Session } from './session'
import type { Store } from './store'
import { given, refuse, textIn, type Tool } from './webmcp'

/** What the page does itself; opening answers in words why not. */
interface Acts {
  begin(name: string, sure?: boolean): Promise<string | null>
  openRead(project: ProjectFile, name: string, sure?: boolean): Promise<string | null>
  openSaved(id: string, sure?: boolean): Promise<string | null>
  rename(name: string): Promise<void>
  save(): string | { name: string; bytes: number }
  nameNow(): string
  nextName(): Promise<string>
}

export function projectTools({ begin, openRead, openSaved, rename, save, nameNow, nextName }: Acts, session: Session, store: Store | null): Tool[] {
  const { editor } = session
  const sure = { leave_unsaved: { type: 'boolean' } }
  /** A tool cannot answer the question about unsaved work, so it has to say beforehand that it may be left. */
  async function answer(input: Record<string, unknown>, act: (sure: true) => Promise<string | null>) {
    session.finish()
    await session.save()
    if (session.status() !== 'saved' && input.leave_unsaved !== true) return refuse(UNSAVED)
    const text = await act(true)
    return text ? refuse(text) : { ok: true, name: nameNow() }
  }
  return [
    {
      name: 'list_projects',
      description: 'Lists the projects this browser keeps, with id, name, body and when each was saved, and says which one is open.',
      annotations: { readOnlyHint: true },
      execute: async () => ({ ok: true, open: store?.id() ?? null, projects: (await store?.list() ?? []).map(saved => ({ id: saved.id, name: saved.name, about: savedText(saved) })) }),
    },
    {
      name: 'open_project',
      description: 'Opens a kept project by its id, or a project file as another project; the open one is saved and stays in the list. With a GLB file in glb it first says how that differs from what the project would export (pose, joints, animations, shape and colours), and opens only with despite_changes true; open_pose then takes the pose of that file.',
      inputSchema: { type: 'object', properties: { id: { type: 'string' }, file: SENT_FILE, name: { type: 'string' }, glb: SENT_FILE, despite_changes: { type: 'boolean' }, ...sure } },
      execute: async input => {
        const { id, file, name: wanted, glb, despite_changes: despite } = given(input)
        if (typeof id === 'string') return answer(given(input), sure => openSaved(id, sure))
        if (typeof file !== 'string') return refuse('Give the id of a kept project, or a file in the way this tool describes.')
        const bytes = await bytesFrom(editor, file)
        if (!bytes) return refuse('Give the file in the way this tool describes.')
        const project = readFile(editor, bytes)
        if (typeof project === 'string') return refuse(project)
        if (glb !== undefined && despite !== true) {
          const written = await bytesFrom(editor, glb)
          if (!written) return refuse(GIVE_GLB)
          const found = changesOf(editor, project, written)
          if (found) return refuse(CHANGED, { changes: found.texts })
        }
        const called = textIn(wanted) || await nextName()
        return answer(given(input), sure => openRead(project, called, sure))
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
        if (!textIn(wanted)) return refuse('Give a name.')
        await rename(textIn(wanted))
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
  ]
}
