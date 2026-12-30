// A project, or the pose in it, as a file an artist can take along.
import type { Editor } from './editor'
import { FILE_TEXTS } from './file-words'

export const ENDING = '.limb'
export const BUNDLE_ENDING = '.zip'
/** What the core calls the project in a bundle. It says nothing about the project. */
export const BUNDLED_PROJECT = 'project.limb'
export const POSE_ENDING = '.glb'
export const FILE_TYPE = 'application/zip'

/** Hands bytes to the browser as a download called after the project. */
export function give(bytes: Uint8Array<ArrayBuffer>, type: string, project: string, ending: string) {
  const file = new Blob([bytes], { type })
  // Letters and digits of any language; the rest can mean something to a file system.
  const safe = project.replace(/[^\p{L}\p{M}\p{N} _-]+/gu, '_')
  const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: safe + ending })
  link.click()
  URL.revokeObjectURL(link.href)
  // The MCP server waits for the file when it reads `download`.
  return { name: link.download, bytes: file.size, download: true }
}

/** A file an agent sends as base64; null when it is not. */
const fileFrom = (base64: string) => fetch(`data:${FILE_TYPE};base64,${base64}`).then(got => got.blob(), () => null)

/** The bytes of a file. Too large a file is not even read whole; the core says so about its first bytes. */
export const bytesOf = async (editor: Editor, file: Blob) => new Uint8Array(await file.slice(0, editor.mostFileBytes + 1).arrayBuffer())

/** The field of a tool that takes a file. The MCP server finds these fields by their encoding, and gives agents a file name instead. */
export const SENT_FILE = { type: 'string', contentEncoding: 'base64', description: 'The file as base64.' }
/** What a tool says when it was sent no file. */
export const GIVE_GLB = 'Give the GLB file in the way this tool describes.'
/** The bytes of a file an agent sends as base64; null when it is not. */
export async function bytesFrom(editor: Editor, sent: unknown) {
  const file = typeof sent === 'string' ? await fileFrom(sent) : null
  return file && bytesOf(editor, file)
}

export const nameOf = (file: string) => file.replace(/\.(limb|zip)$/i, '')

/** The files an artist chose, by what they are. The input forgets them, so that the same ones can be chosen again. */
export function chosen(input: HTMLInputElement) {
  const files = [...input.files ?? []]
  input.value = ''
  const [zip, project, glb] = [BUNDLE_ENDING, ENDING, POSE_ENDING].map(ending => files.find(file => file.name.toLowerCase().endsWith(ending)))
  // The core says what is wrong with a file of any other kind.
  return { zip, project: project ?? (glb ? undefined : files[0]), glb }
}

/** What is in a project file, or in words why it is refused. */
export function readFile(editor: Editor, bytes: Uint8Array) {
  const found = editor.unpack(bytes)
  return 'problem' in found ? FILE_TEXTS[found.problem] : found
}
