// A project, or the pose in it, as a file an artist can take along.
import type { Editor } from './editor'
import { FILE_TEXTS } from './file-words'
import { FILE_PROBLEMS } from './portable'

const ENDING = '.limb'
export const POSE_ENDING = '.glb'
const FILE_TYPE = 'application/zip'

/** Hands bytes to the browser as a download called after the project. */
function give(bytes: Uint8Array<ArrayBuffer>, type: string, project: string, ending: string) {
  const file = new Blob([bytes], { type })
  // Letters and digits of any language; the rest can mean something to a file system.
  const safe = project.replace(/[^\p{L}\p{M}\p{N} _-]+/gu, '_')
  const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: safe + ending })
  link.click()
  URL.revokeObjectURL(link.href)
  return { name: link.download, bytes: file.size }
}

/** `surface` is the surface file of the open body. In words why not, when the file would be too large to open again. */
export function download(editor: Editor, surface: Uint8Array, name: string) {
  const file = editor.pack(surface)
  return file ? give(file, FILE_TYPE, name, ENDING) : FILE_TEXTS.full
}
export const exportPose = (editor: Editor, name: string, skeleton: boolean) => give(editor.glb(skeleton), 'model/gltf-binary', name, POSE_ENDING)

const SKELETON = 'skeleton'

/** Asks which export is wanted. Cancel and Escape save nothing. */
export function offerExport(button: HTMLElement, dialog: HTMLDialogElement, save: (skeleton: boolean) => void) {
  button.addEventListener('click', () => {
    dialog.returnValue = ''
    dialog.showModal()
  })
  dialog.addEventListener('close', () => { if (dialog.returnValue) save(dialog.returnValue === SKELETON) })
}

/** A file an agent sends as base64; null when it is not. */
export const fileFrom = (base64: string) => fetch(`data:${FILE_TYPE};base64,${base64}`).then(got => got.blob(), () => null)

/** The bytes of a file. Too large a file is not even read whole; the core says so about its first bytes. */
export const bytesOf = async (editor: Editor, file: Blob) => new Uint8Array(await file.slice(0, editor.mostFileBytes + 1).arrayBuffer())

/** What a tool says when it was sent no file. */
export const GIVE_GLB = 'Give the GLB file as base64.'
/** The bytes of a GLB file an agent sends as base64; null when it is not. */
export async function glbFrom(editor: Editor, sent: unknown) {
  const file = typeof sent === 'string' ? await fileFrom(sent) : null
  return file && bytesOf(editor, file)
}

export const nameOf = (file: string) => (file.endsWith(ENDING) ? file.slice(0, -ENDING.length) : file)

/** What is in a file, or in words why it is refused. */
export async function readFile(editor: Editor, file: Blob) {
  if (file.size > editor.mostFileBytes) return FILE_TEXTS[FILE_PROBLEMS[1]]
  const found = editor.unpack(new Uint8Array(await file.arrayBuffer()))
  return 'problem' in found ? FILE_TEXTS[found.problem] : found
}
