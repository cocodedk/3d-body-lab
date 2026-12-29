// Keeps the project text in this browser (IndexedDB).
const DATABASE = 'limb-studio'
const STORE = 'projects'
const CURRENT = 'current'
const UNREADABLE = 'unreadable'

function settle<T>(request: IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    request.addEventListener('success', () => resolve(request.result))
    request.addEventListener('error', () => reject(request.error))
  })
}

export async function openStore() {
  const opening = indexedDB.open(DATABASE, 1)
  opening.addEventListener('upgradeneeded', () => opening.result.createObjectStore(STORE))
  const database = await settle(opening)

  /** What this tab last read or wrote. Anything else in its place comes from another tab. */
  let known: string | undefined

  /** Resolves once the text is on disk, not when it is queued. With `over`, only when that is what it replaces; false when not. */
  const put = (key: string, text: string, over?: () => string | undefined) =>
    new Promise<boolean>((resolve, reject) => {
      const change = database.transaction(STORE, 'readwrite', { durability: 'strict' })
      const store = change.objectStore(STORE)
      let written = true
      if (over) {
        const there = store.get(key)
        there.addEventListener('success', () => {
          written = there.result === over()
          if (written) store.put(text, key)
        })
      } else store.put(text, key)
      change.addEventListener('complete', () => resolve(written))
      change.addEventListener('abort', () => reject(change.error))
    })

  return {
    async read() {
      known = await settle<string | undefined>(database.transaction(STORE).objectStore(STORE).get(CURRENT))
      return known
    },
    /** False when another tab has saved since; nothing is written then. */
    async write(text: string) {
      const written = await put(CURRENT, text, () => known)
      if (written) known = text
      return written
    },
    /** Sets aside a project this version cannot open, so the next save does not replace it. */
    keep: (text: string) => put(UNREADABLE, text),
  }
}

export type Store = Awaited<ReturnType<typeof openStore>>
