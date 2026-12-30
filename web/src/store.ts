// Keeps the projects in this browser (IndexedDB), and which of them this tab has open.
// The app had another name before. A new one here would hide every project that is already saved.
const DATABASE = 'limb-studio'
const STORE = 'projects'
/** Where one project lived before there was a list, and one that could not be opened. */
const FORMER = { current: 'Project 1', unreadable: 'Project that could not be opened' }
/** The key in the tab's own storage, so a reload shows the same project. */
const TAB = 'limb-project'

export interface Saved { id: string; name: string; text: string; saved: number }

export function settle<T>(request: IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    request.addEventListener('success', () => resolve(request.result))
    request.addEventListener('error', () => reject(request.error))
  })
}

/** One table of a database in this browser. */
export async function openTable(name: string, table: string) {
  const opening = indexedDB.open(name, 1)
  opening.addEventListener('upgradeneeded', () => opening.result.createObjectStore(table))
  const database = await settle(opening)
  return {
    read: () => database.transaction(table).objectStore(table),
    /** Makes changes together. Resolves once they are on disk, not when they are queued. */
    change: (make: (rows: IDBObjectStore) => void) =>
      new Promise<void>((resolve, reject) => {
        const all = database.transaction(table, 'readwrite', { durability: 'strict' })
        make(all.objectStore(table))
        all.addEventListener('complete', () => resolve())
        all.addEventListener('abort', () => reject(all.error))
      }),
  }
}

const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2)

export async function openStore() {
  const { read, change } = await openTable(DATABASE, STORE)
  await change(projects => {
    for (const [key, name] of Object.entries(FORMER)) {
      const there = projects.get(key)
      there.addEventListener('success', () => {
        if (typeof there.result !== 'string') return
        const id = newId()
        projects.put({ id, name, text: there.result, saved: Date.now() } satisfies Saved, id)
        projects.delete(key)
      })
    }
  })

  /** The project of this tab. `text` is what the tab last read or wrote; anything else in its place comes from another tab. */
  let mine: { id: string; name: string; text?: string } = { id: newId(), name: FORMER.current }

  function take(project: typeof mine) {
    mine = project
    sessionStorage.setItem(TAB, project.id)
  }

  return {
    /** The one this tab had open comes first, then the one saved last. */
    async list() {
      const all = await settle<Saved[]>(read().getAll())
      const tab = sessionStorage.getItem(TAB)
      return all.sort((a, b) => Number(b.id === tab) - Number(a.id === tab) || b.saved - a.saved)
    },
    open: ({ id, name, text }: Saved) => take({ id, name, text }),
    /** A project of its own, kept from its first save on. */
    begin: (name: string) => take({ id: newId(), name }),
    id: () => mine.id,
    name: () => mine.name,
    async rename(name: string) {
      mine.name = name
      const { id } = mine
      await change(projects => {
        const there = projects.get(id)
        there.addEventListener('success', () => { if (there.result) projects.put({ ...there.result, name }, id) })
      })
    },
    /** False when another tab has saved this project since; nothing is written then. */
    async write(text: string) {
      const project = mine
      let written = true
      await change(projects => {
        const there = projects.get(project.id)
        there.addEventListener('success', () => {
          written = there.result?.text === project.text
          if (written) projects.put({ id: project.id, name: there.result?.name ?? project.name, text, saved: Date.now() } satisfies Saved, project.id)
        })
      })
      if (written) project.text = text
      return written
    },
  }
}

export type Store = Awaited<ReturnType<typeof openStore>>

/** A name that no kept project has yet. */
export async function freeName(store: Store | null) {
  const names = (await store?.list() ?? []).map(saved => saved.name)
  let number = names.length + 1
  while (names.includes(`Project ${number}`)) number++
  return `Project ${number}`
}
