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

  /** Resolves once the text is on disk, not when it is queued. */
  const put = (key: string, text: string) =>
    new Promise<void>((resolve, reject) => {
      const change = database.transaction(STORE, 'readwrite', { durability: 'strict' })
      change.objectStore(STORE).put(text, key)
      change.addEventListener('complete', () => resolve())
      change.addEventListener('abort', () => reject(change.error))
    })

  return {
    read: () => settle<string | undefined>(database.transaction(STORE).objectStore(STORE).get(CURRENT)),
    write: (text: string) => put(CURRENT, text),
    /** Sets aside a project this version cannot open, so the next save does not replace it. */
    keep: (text: string) => put(UNREADABLE, text),
  }
}

export type Store = Awaited<ReturnType<typeof openStore>>
