// The open project. Every rule (limits, history, saving) is in the Blood core.
import { OK, type Wasm } from './wasm.ts'

export interface Motion {
  id: string
  joint: string
  low: { name: string; degrees: number }
  high: { name: string; degrees: number }
  basis: 'Nasa' | 'Published' | 'Studio'
  source: { document: string; table: string; page: number; study: string }
}
/** `parent` is a place in the list of bones; the root has none. */
export interface Bone { joint: string; parent: number | null }
/** The range and the start belong to one body; the measurements are the same in all. */
export interface Control { id: string; joint: string; low: number; high: number; start: number }
export interface BodyFacts { id: string; child: boolean; controls: Control[] }
/** `rule` names what refused a whole pose; the joint then stays where it was. `touching` has the bones of
 * two parts that touch: a drag stops there, and a single value is blocked and changes nothing. */
export interface Applied { value: number; stop: 'low' | 'free' | 'high' | 'pose' | 'locked' | 'touch' | 'blocked'; rule?: string; touching?: [string, string] }

const FRAME_VALUES = 7
export const PLACE_VALUES = 3
const APPLIED_VALUES = 4
const POSE_STOP = 2
const LOCKED_STOP = 3
const TOUCH_STOP = 4
const BODY_SIZES = 6

function applied(numbers: number[] | null, { rules, bones }: { rules: string[]; bones: Bone[] }): Applied | null {
  if (!numbers) return null
  const [value = 0, stop = 0, first = 0, second = 0] = numbers
  if (stop === POSE_STOP) return { value, stop: 'pose', rule: rules[first] }
  if (stop === TOUCH_STOP) return { value, stop: 'touch', touching: [bones[first]!.joint, bones[second]!.joint] }
  if (stop === LOCKED_STOP) return { value, stop: 'locked' }
  return { value, stop: stop < 0 ? 'low' : stop > 0 ? 'high' : 'free' }
}

export function openEditor({ core, lend, read, readText }: Wasm) {
  const handle = core.studio_open()
  if (!handle) throw Error('No room for a project')
  const catalogue = JSON.parse(readText(core.studio_catalogue)) as { bodies: BodyFacts[]; bones: Bone[]; motions: Motion[]; rules: string[] }
  const boneCount = catalogue.bones.length
  const withText = (text: string, use: (address: number, length: number) => void) => {
    const bytes = new TextEncoder().encode(text)
    lend(Uint8Array, bytes.length, address => use(address, bytes.length), bytes)
  }

  return {
    ...catalogue,
    begin: () => core.studio_begin(handle),
    cancel: () => core.studio_cancel(handle),
    /** True when the drag changed something and became an undo step. */
    commit: () => core.studio_commit(handle) === OK,
    undo: () => core.studio_undo(handle) === OK,
    redo: () => core.studio_redo(handle) === OK,
    canUndo: () => core.studio_can_undo(handle) === OK,
    canRedo: () => core.studio_can_redo(handle) === OK,
    bend: (motion: number, degrees: number) =>
      applied(read(APPLIED_VALUES, (out, count) => core.studio_bend(handle, motion, degrees, out, count)), catalogue),
    reshape: (control: number, metres: number) =>
      applied(read(APPLIED_VALUES, (out, count) => core.studio_reshape(handle, control, metres, out, count)), catalogue),
    /** True when ranges from outside NASA are open. */
    extended: () => core.studio_extended(handle) === OK,
    /** Opens or locks them as one undo step. Locking takes every movement that uses one back to zero. */
    chooseRanges: (extended: boolean) => core.studio_choose_ranges(handle, Number(extended)) === OK,
    /** The chosen body, by its place in `bodies`. */
    body: () => core.studio_body(handle),
    /** Gives the core the surface of a body and returns its triangles. The core refuses a file that does not fit its bones. */
    wear(kind: number, file: Uint8Array) {
      let status = 0
      lend(Uint8Array, file.length, at => { status = core.studio_wear(handle, kind, at, file.length) }, file)
      const sizes = status === OK && read(BODY_SIZES, (out, count) => core.studio_body_sizes(handle, kind, out, count))
      if (!sizes) throw Error('The core refused the body')
      const [points = 0, ...parts] = sizes
      const count = parts.reduce((sum, corners) => sum + corners, 0)
      return {
        points,
        /** Three for each triangle, one part after the other. */
        corners: lend(Uint32Array, count, at => { core.studio_body_corners(handle, kind, at, count) }),
        /** How many corners the skin, the white, the iris and the pupil of the eyes, and the suit have. */
        parts,
      }
    },
    /** Puts another body in the same pose as one undo step. False when it would pass through itself. */
    chooseBody: (kind: number) => core.studio_choose_body(handle, kind) === OK,
    /** True when the joint of a movement uses movements together that were only measured one at a time. */
    unverified: (motion: number) => core.studio_unverified(handle, motion) === OK,
    values() {
      const all = read(catalogue.motions.length + catalogue.bodies[0]!.controls.length, (out, count) => core.studio_values(handle, out, count)) ?? []
      return { angles: all.slice(0, catalogue.motions.length), shape: all.slice(catalogue.motions.length) }
    },
    /** Place and turn of every bone, seven numbers each; resting, where the skin was fitted to it. */
    frames(resting = false) {
      const all = read(boneCount * FRAME_VALUES, (out, count) => core.studio_frames(handle, Number(resting), out, count))
      if (!all) throw Error('No bones')
      return Array.from({ length: boneCount }, (_, i) => all.slice(i * FRAME_VALUES, (i + 1) * FRAME_VALUES))
    },
    /** Where every one of the points of the open body is, three numbers each. */
    surface: (points: number) => lend(Float32Array, points * PLACE_VALUES, at => { core.studio_surface(handle, at, points * PLACE_VALUES) }),
    /** The degrees a pointer ray asks for, or null when it runs along the plane the joint turns in. */
    point(motion: number, eye: number[], toward: number[], previous: number) {
      let degrees: number[] | null = null
      const ray = [...eye, ...toward]
      lend(Float64Array, ray.length, address => {
        degrees = read(1, (out, count) => core.studio_point(handle, motion, address, ray.length, previous, out, count))
      }, ray)
      return (degrees as number[] | null)?.[0] ?? null
    },
    /** Points along the allowed range of a movement, then the point for its current angle. */
    arc(motion: number, radius: number, steps: number) {
      return read((steps + 2) * PLACE_VALUES, (out, count) => core.studio_arc(handle, motion, radius, out, count)) ?? []
    },
    save: () => readText((out, bytes) => core.studio_save(handle, out, bytes)),
    /** The body a saved project is about, or the open one when the text cannot be read. Its surface has to be there first. */
    savedBody(text: string) {
      let kind = -1
      withText(text, (address, length) => { kind = core.studio_saved_body(address, length) })
      return kind < 0 ? core.studio_body(handle) : kind
    },
    /** False when the text is not a project this version can open, or its body passes through itself; the open project then stays. */
    load(text: string) {
      let status = OK
      withText(text, (address, length) => { status = core.studio_load(handle, address, length) })
      return status === OK
    },
  }
}

export type Editor = ReturnType<typeof openEditor>
