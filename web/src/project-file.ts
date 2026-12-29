// A project as a file an artist can take along.
import type { Editor } from './editor'
import { FILE_TEXTS } from './file-words'
import { FILE_PROBLEMS } from './portable'

const ENDING = '.limb'
export const FILE_TYPE = 'application/zip'

/** `surface` is the surface file of the open body. */
export function download(editor: Editor, surface: Uint8Array, name: string) {
  const file = new Blob([editor.pack(surface)], { type: FILE_TYPE })
  // Letters and digits of any language; the rest can mean something to a file system.
  const safe = name.replace(/[^\p{L}\p{M}\p{N} _-]+/gu, '_')
  const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: safe + ENDING })
  link.click()
  URL.revokeObjectURL(link.href)
  return { name: link.download, bytes: file.size }
}

export const nameOf = (file: string) => (file.endsWith(ENDING) ? file.slice(0, -ENDING.length) : file)

/** What is in a file, or in words why it is refused. */
export async function readFile(editor: Editor, file: Blob) {
  if (file.size > editor.mostFileBytes) return FILE_TEXTS[FILE_PROBLEMS[1]]
  const found = editor.unpack(new Uint8Array(await file.arrayBuffer()))
  return 'problem' in found ? FILE_TEXTS[found.problem] : found
}
