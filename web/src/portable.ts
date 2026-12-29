// The calls of the core about a whole project: its text and its file.
import { OK, type Wasm } from './wasm.ts'

/** Why the core refuses a project file: it answers -1, -2 or -3. */
export const FILE_PROBLEMS = ['other', 'large', 'damaged'] as const
export type FileProblem = (typeof FILE_PROBLEMS)[number]
/** What `load` answers when the project is open. */
export const LOADED = 'opened'
/** What the core answers when a saved body passes through itself. */
const TOUCHING = 3

/** Lends bytes to the core for one call and returns its answer. */
export function sendBytes({ lend }: Wasm, bytes: Uint8Array, ask: (address: number, length: number) => number) {
  let answer = 0
  lend(Uint8Array, bytes.length, address => { answer = ask(address, bytes.length) }, bytes)
  return answer
}

export function projectCalls(wasm: Wasm, handle: bigint) {
  const { core, lend, readBytes, readText } = wasm
  const sendText = (text: string, ask: (address: number, length: number) => number) => sendBytes(wasm, new TextEncoder().encode(text), ask)
  return {
    mostFileBytes: core.studio_most_file_bytes() >>> 0,
    /** The open project as a file; `surface` is the surface file of its body. */
    pack(surface: Uint8Array) {
      let file = new Uint8Array()
      lend(Uint8Array, surface.length, at => { file = readBytes((out, bytes) => core.studio_pack(handle, at, surface.length, out, bytes)) as Uint8Array<ArrayBuffer> }, surface)
      return file
    },
    /** The body as it stands, as a GLB file for other 3D programs; with `skeleton` it rests and the pose is a clip. */
    glb: (skeleton: boolean) => readBytes((out, bytes) => (skeleton ? core.studio_rigged_glb : core.studio_posed_glb)(handle, out, bytes)) as Uint8Array<ArrayBuffer>,
    /** What is in a project file, or why it is refused. Nothing is opened. */
    unpack(file: Uint8Array): { text: string; surface: Uint8Array } | { problem: FileProblem } {
      const parts: (Uint8Array | number)[] = []
      lend(Uint8Array, file.length, at => { for (const which of [0, 1]) parts.push(readBytes((out, bytes) => core.studio_unpack(at, file.length, which, out, bytes))) }, file)
      const [text, surface] = parts
      if (typeof text === 'number' || typeof surface === 'number') return { problem: FILE_PROBLEMS[-(text as number) - 1]! }
      return { text: new TextDecoder().decode(text), surface: surface! }
    },
    save: () => readText((out, bytes) => core.studio_save(handle, out, bytes)),
    /** The body a saved project is about, or the open one when the text cannot be read. Its surface has to be there first. */
    savedBody(text: string) {
      const kind = sendText(text, core.studio_saved_body)
      return kind < 0 ? core.studio_body(handle) : kind
    },
    /** Opens a saved project. When its body passes through itself or this version cannot read it, the open project stays. */
    load(text: string) {
      const status = sendText(text, (address, length) => core.studio_load(handle, address, length))
      return status === OK ? LOADED : status === TOUCHING ? 'touching' : 'unreadable'
    },
  }
}
