// The open project. Every rule (limits, history, saving) is in the Blood core.
import { OK, type Wasm } from './wasm'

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
export interface Control { id: string; joint: string; low: number; high: number; start: number }
/** `rule` names what refused a whole pose; the joint then stays where it was. */
export interface Applied { value: number; stop: 'low' | 'free' | 'high' | 'pose' | 'locked'; rule?: string }

const FRAME_VALUES = 7
const APPLIED_VALUES = 3
const POSE_STOP = 2
const LOCKED_STOP = 3
export const BODY_ROW = 11

function applied(numbers: number[] | null, rules: string[]): Applied | null {
  if (!numbers) return null
  const [value = 0, stop = 0, rule = 0] = numbers
  if (stop === POSE_STOP) return { value, stop: 'pose', rule: rules[rule] }
  if (stop === LOCKED_STOP) return { value, stop: 'locked' }
  return { value, stop: stop < 0 ? 'low' : stop > 0 ? 'high' : 'free' }
}

/** Hands the body's surface to the core, which checks it. */
export function openBody({ core, lend, read }: Wasm, file: Uint8Array) {
  let handle = 0n
  lend(Uint8Array, file.length, at => { handle = core.studio_open_body(at, file.length) }, file)
  const sizes = handle && read(3, (out, count) => core.studio_body_sizes(handle, out, count))
  if (!sizes) throw Error('The core refused the body')
  const [points = 0, skinCorners = 0, eyeCorners = 0] = sizes
  const count = skinCorners + eyeCorners
  return { handle, points, skinCorners, corners: lend(Uint32Array, count, at => { core.studio_body_corners(handle, at, count) }) }
}

export function openEditor({ core, lend, read, readText }: Wasm, body: ReturnType<typeof openBody>) {
  const handle = core.studio_open()
  if (!handle) throw Error('No room for a project')
  const catalogue = JSON.parse(readText(core.studio_catalogue)) as { bones: Bone[]; motions: Motion[]; controls: Control[]; rules: string[] }
  const boneCount = catalogue.bones.length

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
      applied(read(APPLIED_VALUES, (out, count) => core.studio_bend(handle, motion, degrees, out, count)), catalogue.rules),
    reshape: (control: number, metres: number) =>
      applied(read(APPLIED_VALUES, (out, count) => core.studio_reshape(handle, control, metres, out, count)), catalogue.rules),
    /** True when ranges from outside NASA are open. */
    extended: () => core.studio_extended(handle) === OK,
    /** Opens or locks them as one undo step. Locking takes every movement that uses one back to zero. */
    chooseRanges: (extended: boolean) => core.studio_choose_ranges(handle, Number(extended)) === OK,
    /** True when the joint of a movement uses movements together that were only measured one at a time. */
    unverified: (motion: number) => core.studio_unverified(handle, motion) === OK,
    values() {
      const all = read(catalogue.motions.length + catalogue.controls.length, (out, count) => core.studio_values(handle, out, count)) ?? []
      return { angles: all.slice(0, catalogue.motions.length), shape: all.slice(catalogue.motions.length) }
    },
    /** Place and turn of every bone, seven numbers each. */
    frames(resting = false) {
      const all = read(boneCount * FRAME_VALUES, (out, count) => core.studio_frames(handle, Number(resting), out, count))
      if (!all) throw Error('No bones')
      return Array.from({ length: boneCount }, (_, i) => all.slice(i * FRAME_VALUES, (i + 1) * FRAME_VALUES))
    },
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
      return read((steps + 2) * 3, (out, count) => core.studio_arc(handle, motion, radius, out, count)) ?? []
    },
    /** The skin's points for the current shape: place, four bones and their shares, `BODY_ROW` numbers each. */
    bodyPoints: () => lend(Float32Array, body.points * BODY_ROW, at => { core.studio_body_points(handle, body.handle, at, body.points * BODY_ROW) }),
    corners: body.corners,
    skinCorners: body.skinCorners,
    save: () => readText((out, bytes) => core.studio_save(handle, out, bytes)),
    /** False when the text is not a project this version can open; the open project then stays. */
    load(text: string) {
      const bytes = new TextEncoder().encode(text)
      let status = OK
      lend(Uint8Array, bytes.length, address => { status = core.studio_load(handle, address, bytes.length) }, bytes)
      return status === OK
    },
  }
}

export type Editor = ReturnType<typeof openEditor>
