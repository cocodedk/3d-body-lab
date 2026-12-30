// The calls of the core about a whole project: its text and its file.
import { OK, PLACE_VALUES, type Wasm } from './wasm.ts'

/** Why the core refuses a project file: it answers -1, -2 or -3. */
const FILE_PROBLEMS = ['other', 'large', 'damaged'] as const
export type FileProblem = (typeof FILE_PROBLEMS)[number]
const problemOf = (answer: number) => FILE_PROBLEMS[-answer - 1]!
/** One moment of a GLB file on the open body. `names` are the joints of the file, and `pairs` say which of them are ours. `off` are the joints that are not quite where the file has them; `problem` says
 * why it has no pose for this body; some name the joint or the extension that is about. */
export interface PoseSeen {
  clips: { name: string; seconds: number }[]
  names: string[]
  pairs: { joint: string; to: number | null }[]
  /** True for a file of this studio: then there is nothing to check about the joints. */
  ours: boolean
  off: { joint: string; degrees: number }[]
  /** The names of what is in the file besides a pose. */
  behind: Behind
  problem: GlbProblem | Partial<Record<GlbProblem, { about: string }>> | null
}
export interface Behind { materials: string[]; keys: string[]; extensions: string[] }
/** What is in a project file: the text of the project, the surface of its body and the character it keeps, if any. */
export interface ProjectFile { text: string; surface: Uint8Array; character: Uint8Array }
/** How a GLB file differs from the one a project would be written to; every length is in millimetres. */
export interface Changes {
  /** The core decides; the rest says in which way it is not. */
  same: boolean
  missing: string[]
  added: string[]
  moved: { joint: string; millimetres: number }[]
  turned: PoseSeen['off']
  /** The moment in seconds at which the pose differs. */
  at: number
  /** True when it holds other animations than our pose, or one that moves. */
  animated: boolean
  /** True when its colours or materials are others. */
  painted: boolean
  /** Shape keys that ours does not have. */
  keys: string[]
  shape: ShapeChange
  /** The same in the pose; only said while no joint turns otherwise. */
  posed: ShapeChange
}
export type ShapeChange = 'Same' | 'Rebuilt' | { Moved: { millimetres: number } }
/** A shape beside the body: the places of its points and the corners of its triangles. */
export interface Still { places: Float32Array; corners: Uint32Array }
export type GlbProblem = 'NotGlb' | 'TooLarge' | 'Damaged' | 'NotAlone' | 'NeedsMore' | 'NoSkeleton' | 'MissingJoint' | 'ChooseClip' | 'NoSuchClip' | 'BadTime' | 'HasSkeleton' | 'NoSurface' | 'TooMany' | 'Crossing'
/** Which moment of a file is meant. `clip` is null while none is chosen; without `fingers` ours stay as they are. */
export interface Moment { clip: number | null; seconds: number; fingers: boolean }
export const TRIANGLE_CORNERS = 3
/** Bytes that are more than the core adds to a file: the text of a project, a clip and the lists of both. */
const ROOM = 1 << 16
/** More than a GLB file of one of our bodies has. */
const ROOM_FOR_A_BODY = 1 << 21
/** What the core says about the surface of a file, by its number. */
const VERDICTS = ['clear', 'crossing', 'crossing at rest', 'unknown'] as const
type Verdict = (typeof VERDICTS)[number]
/** What the core takes for no clip and for no joint. */
export const NONE = -1
/** What `load` answers when the project is open. */
export const LOADED = 'opened'
/** What the core answers when a saved body passes through itself. */
const TOUCHING = 3

export function projectCalls(wasm: Wasm, handle: bigint) {
  const { core, lend, send, readBytes, readText } = wasm
  const sendText = (text: string, ask: (address: number, length: number) => number) => send(new TextEncoder().encode(text), ask)
  const sendBoth = <R>(one: Uint8Array, other: Uint8Array, ask: (at: number, length: number, its: number, size: number) => R) =>
    send(one, (at, length) => send(other, (its, size) => ask(at, length, its, size)))
  /** Looks at the surface of a written file. It comes back only when what was found is one of `fine`. */
  function inspected(made: Uint8Array<ArrayBuffer>, fine: readonly Verdict[]) {
    const verdict = VERDICTS[send(made, core.studio_inspect)]!
    return { verdict, file: fine.includes(verdict) ? made : null }
  }
  return {
    mostFileBytes: core.studio_most_file_bytes() >>> 0,
    /** The open project as a file; `surface` is the surface file of its body, and `character` the file of the one it keeps. Or
     * why not: too large to open again, or that is not the kept character. */
    pack(surface: Uint8Array, character: Uint8Array) {
      const file = sendBoth(surface, character, (at, length, its, size) => readBytes((out, bytes) => core.studio_pack(handle, at, length, its, size, out, bytes), length + size + ROOM))
      return typeof file === 'number' ? problemOf(file) : file
    },
    /** The body as it stands, as a GLB file for other 3D programs; with `skeleton` it rests and the pose is a clip. There is
     * no file when its surface is not clear. */
    glb(skeleton: boolean) {
      const made = readBytes((out, bytes) => (skeleton ? core.studio_rigged_glb : core.studio_posed_glb)(handle, out, bytes), ROOM_FOR_A_BODY) as Uint8Array<ArrayBuffer>
      return inspected(made, ['clear'])
    },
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
    /** Keeps the character of an open pose file with the project, with the moment that was opened; `content` are the bytes of
     * that file. */
    keepCharacter: (file: bigint, content: Uint8Array, name: string, { clip, seconds, fingers }: Moment) =>
      send(content, (at, length) => sendText(name, (its, size) => core.studio_keep_character(handle, file, at, length, its, size, clip ?? NONE, seconds, Number(fingers)))) === OK,
    dropCharacter: () => core.studio_drop_character(handle),
    character: (): { name: string; hash: string } | null => JSON.parse(readText((out, bytes) => core.studio_character(handle, out, bytes))),
    /** The kept character in the pose of the body, and what can be said about its surface; `file` is its own file. Null when that
     * is not the kept one. Most characters cross themselves already as they come, so only our pose can withhold the file. */
    characterGlb(file: Uint8Array) {
      const made = send(file, (at, length) => readBytes((out, bytes) => core.studio_character_glb(handle, at, length, out, bytes), length + ROOM)) as Uint8Array<ArrayBuffer>
      return made.length ? inspected(made, ['clear', 'crossing at rest', 'unknown']) : null
    },
    /** Reads a GLB file without a skeleton as a shape beside the body, or says why there is none. The core keeps nothing of it. */
    still(file: Uint8Array): Still | Pick<PoseSeen, 'problem'> {
      const still = send(file, (at, length) => core.studio_still(handle, at, length))
      if (!still) throw Error('No room for that file')
      try {
        const { points, triangles, problem } = JSON.parse(readText((out, bytes) => core.studio_see_still(still, out, bytes))) as { points: number; triangles: number } & Pick<PoseSeen, 'problem'>
        if (problem) return { problem }
        return {
          places: lend(Float32Array, points * PLACE_VALUES, at => core.studio_still_places(still, at, points * PLACE_VALUES)),
          corners: lend(Uint32Array, triangles * TRIANGLE_CORNERS, at => core.studio_still_corners(still, at, triangles * TRIANGLE_CORNERS)),
        }
      } finally {
        core.studio_close_still(still)
      }
    },
    /** What is in a project file, or why it is refused. Nothing is opened. */
    unpack(file: Uint8Array): ProjectFile | { problem: FileProblem } {
      const [text, surface, character] = send(file, (at, length) => [0, 1, 2].map(which => readBytes((out, bytes) => core.studio_unpack(at, length, which, out, bytes), length)))
      if (typeof text === 'number' || typeof surface === 'number' || typeof character === 'number') return { problem: problemOf(text as number) }
      return { text: new TextDecoder().decode(text), surface: surface!, character: character! }
    },
    /** A project file and the GLB file written from it as one file; null when that is too large to open again. */
    bundle(project: Uint8Array, glb: Uint8Array) {
      const file = sendBoth(project, glb, (at, length, its, size) => readBytes((out, bytes) => core.studio_bundle(at, length, its, size, out, bytes), length + size + ROOM)) as Uint8Array<ArrayBuffer>
      return file.length ? file : null
    },
    /** The two files of a bundle; null when it is none. */
    unbundle(file: Uint8Array) {
      const [project, glb] = send(file, (at, length) => [0, 1].map(which => readBytes((out, bytes) => core.studio_unbundle(at, length, which, out, bytes), length))) as Uint8Array<ArrayBuffer>[]
      return project!.length ? { project: project!, glb: glb! } : null
    },
    /** How a GLB file differs from the one this project would be written to, or why that cannot be read; null when the project itself cannot be opened. */
    changes({ text, surface }: ProjectFile, glb: Uint8Array): { changes: Changes; problem: null } | ({ changes: null } & Pick<PoseSeen, 'problem'>) | null {
      return JSON.parse(send(new TextEncoder().encode(text), (from, count) => sendBoth(surface, glb, (at, length, its, size) => readText((out, bytes) => core.studio_changes(from, count, at, length, its, size, out, bytes)))) || 'null')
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
