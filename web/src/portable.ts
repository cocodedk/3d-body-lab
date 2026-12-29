// The calls of the core about a whole project: its text and its file.
import { OK, type Wasm } from './wasm.ts'

/** Why the core refuses a project file: it answers -1, -2 or -3. */
export const FILE_PROBLEMS = ['other', 'large', 'damaged'] as const
export type FileProblem = (typeof FILE_PROBLEMS)[number]
/** One moment of a GLB file on the open body. `names` are the joints of the file, and `pairs` say which of them are ours. `off` are the joints that are not quite where the file has them; `problem` says
 * why it has no pose for this body; some name the joint or the extension that is about. */
export interface PoseSeen {
  clips: { name: string; seconds: number }[]
  names: string[]
  pairs: { joint: string; to: number | null }[]
  /** True for a file of this studio: then there is nothing to check about the joints. */
  ours: boolean
  off: { joint: string; degrees: number }[]
  problem: PoseProblem | Partial<Record<PoseProblem, { about: string }>> | null
}
export type PoseProblem = 'NotGlb' | 'TooLarge' | 'Damaged' | 'NotAlone' | 'NeedsMore' | 'NoSkeleton' | 'MissingJoint' | 'ChooseClip' | 'NoSuchClip' | 'BadTime'
/** Which moment of a file is meant. `clip` is null while none is chosen; without `fingers` ours stay as they are. */
export interface Moment { clip: number | null; seconds: number; fingers: boolean }
/** What the core takes for no clip and for no joint. */
export const NONE = -1
/** What `load` answers when the project is open. */
export const LOADED = 'opened'
/** What the core answers when a saved body passes through itself. */
const TOUCHING = 3

export function projectCalls(wasm: Wasm, handle: bigint) {
  const { core, send, readBytes, readText } = wasm
  const sendText = (text: string, ask: (address: number, length: number) => number) => send(new TextEncoder().encode(text), ask)
  return {
    mostFileBytes: core.studio_most_file_bytes() >>> 0,
    /** The open project as a file; `surface` is the surface file of its body. Null when it would be too large to open again. */
    pack(surface: Uint8Array) {
      const file = send(surface, (at, length) => readBytes((out, bytes) => core.studio_pack(handle, at, length, out, bytes)))
      return typeof file === 'number' ? null : file
    },
    /** The body as it stands, as a GLB file for other 3D programs; with `skeleton` it rests and the pose is a clip. */
    glb: (skeleton: boolean) => readBytes((out, bytes) => (skeleton ? core.studio_rigged_glb : core.studio_posed_glb)(handle, out, bytes)) as Uint8Array<ArrayBuffer>,
    /** Reads a GLB file; the core keeps what a pose needs until `closePoseFile`. */
    poseFile(file: Uint8Array) {
      const opened = send(file, core.studio_pose_file)
      if (!opened) throw Error('No room for that file')
      return opened
    },
    /** Gives one of `pairs` another joint of the file, or none. */
    pairJoint: (file: bigint, pair: number, to: number | null) => core.studio_pair_joint(file, pair, to ?? NONE) === OK,
    closePoseFile: core.studio_close_pose_file,
    /** Shows one moment of it and changes nothing. */
    seePose: (file: bigint, { clip, seconds, fingers }: Moment = { clip: null, seconds: 0, fingers: true }): PoseSeen =>
      JSON.parse(readText((out, bytes) => core.studio_see_pose(handle, file, clip ?? NONE, seconds, Number(fingers), out, bytes))),
    /** What is in a project file, or why it is refused. Nothing is opened. */
    unpack(file: Uint8Array): { text: string; surface: Uint8Array } | { problem: FileProblem } {
      const [text, surface] = send(file, (at, length) => [0, 1].map(which => readBytes((out, bytes) => core.studio_unpack(at, length, which, out, bytes))))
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
