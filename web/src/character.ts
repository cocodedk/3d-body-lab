// The character of another program that the open project keeps. The project names it; the bytes of its file are held here and
// stored beside the projects, one time for each file.
import type { Editor } from './editor'
import { characterGone, CHARACTER_NOT_STORED, CHARACTER_UNREAD } from './file-words'
import type { Moment } from './portable'
import { openTable, settle, type Store } from './store'

// Named as in store.ts, and kept for the same reason.
const DATABASE = 'limb-studio-files'
const STORE = 'files'

export function makeCharacter(editor: Editor, store: Store | null, save: () => Promise<void>, say: (text: string) => void) {
  /** Its file; empty when the project keeps none, or when it could not be read. */
  let bytes: Uint8Array = new Uint8Array()
  const files = openTable(DATABASE, STORE)
  // Whoever needs them says so then.
  files.catch(() => {})

  /** Stores the file of the kept character, or says that it lasts only as long as the page. */
  async function put() {
    const { hash } = editor.character()!
    try {
      await (await files).change(all => {
        const there = all.count(hash)
        there.addEventListener('success', () => { if (!there.result) all.put(bytes, hash) })
      })
    } catch (error) {
      console.error(error)
      say(CHARACTER_NOT_STORED)
    }
  }

  /** Makes a change, saves the project and takes the file away that no kept project names any more. */
  async function changing(make: () => Promise<void> | void) {
    const before = editor.character()?.hash
    await make()
    await save()
    if (!before || (await store?.list())?.some(({ text }) => text.includes(before))) return
    await files.then(({ change }) => change(all => all.delete(before))).catch(console.error)
  }

  return {
    name: () => editor.character()?.name ?? null,
    bytes: () => bytes,
    /** Finds the file for the project that has just been opened; `sent` came along with it. */
    async find(sent: Uint8Array = new Uint8Array()) {
      bytes = sent
      const kept = editor.character()
      if (!kept) return
      if (sent.length) return put()
      try {
        const { read } = await files
        const found = await settle<Uint8Array | undefined>(read().get(kept.hash))
        // Another project can have been opened in the meantime.
        if (editor.character()?.hash !== kept.hash) return
        if (found) bytes = found
        else {
          editor.dropCharacter()
          say(characterGone(kept.name))
        }
      } catch (error) {
        console.error(error)
        say(CHARACTER_UNREAD)
      }
    },
    /** Keeps the character of an open pose file with the moment that was opened; `content` are its bytes. */
    keep: (file: bigint, name: string, content: Uint8Array, moment: Moment) =>
      changing(() => {
        editor.keepCharacter(file, content, name, moment)
        bytes = content
        return put()
      }),
    drop: () =>
      changing(() => {
        editor.dropCharacter()
        bytes = new Uint8Array()
      }),
  }
}

export type KeptCharacter = ReturnType<typeof makeCharacter>
