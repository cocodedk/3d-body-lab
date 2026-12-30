// The open project. Every rule (limits, history, saving) is in the Blood core.
import { NONE, projectCalls, type Moment } from './portable.ts'
import { OK, PLACE_VALUES, type Wasm } from './wasm.ts'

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
/** The range and the start belong to one body; the measurements are the same in all. Metres are those of the body before its
 * size is counted in. */
export interface Control { id: string; joint: string; unit: 'Metres' | 'Share'; low: number; high: number; start: number }
export interface BodyFacts { id: string; child: boolean; controls: Control[] }
/** How one part of every body looks, in the order of the parts. */
export interface Look { name: string; colour: number; roughness: number }
export type Touching = [string, string]
/** What held a request back. `rule` names what refused a whole pose; the joint then stays where it was. `touching` has the
 * bones of two parts that touch: a drag stops there, and any other change is blocked and changes nothing. `kept` has the ends
 * that are kept in place and would have to move. */
export interface Stop { stop: 'low' | 'free' | 'high' | 'pose' | 'locked' | 'touch' | 'blocked' | 'kept'; rule?: string; touching?: Touching; kept?: string[] }
export interface Applied extends Stop { value: number }
/** `short` is how far a hand or a foot stays from where it was asked to go, in metres. */
export interface Led extends Stop { short: number }
export interface Mirrored extends Stop { shortened: number[] }

const FRAME_VALUES = 7
const RAY_VALUES = 6
const STOP_VALUES = 3
const CAMERA_VALUES = 6
const APPLIED_VALUES = 1 + STOP_VALUES
/** The numbers the core gives for them, from -1 on. */
const STOPS = ['low', 'free', 'high', 'pose', 'locked', 'touch', 'blocked', 'kept'] as const
/** The joints a limb can be led by and kept at, in the core's order. */
export const ENDS = ['Wrist.L', 'Wrist.R', 'Ankle.L', 'Ankle.R']
const BODY_SIZES = 6

function stopped([code = 0, first = 0, second = 0]: number[], { rules, bones }: { rules: string[]; bones: Bone[] }): Stop {
  const stop = STOPS[code + 1]!
  if (stop === 'pose') return { stop, rule: rules[first] }
  if (stop === 'touch' || stop === 'blocked') return { stop, touching: [bones[first]!.joint, bones[second]!.joint] }
  if (stop === 'kept') return { stop, kept: ENDS.filter((_, i) => first & (1 << i)) }
  return { stop }
}

export function openEditor(wasm: Wasm) {
  const { core, lend, take, send, read, readText } = wasm
  const handle = core.studio_open()
  if (!handle) throw Error('No room for a project')
  const catalogue = JSON.parse(readText(core.studio_catalogue)) as { bodies: BodyFacts[]; bones: Bone[]; motions: Motion[]; rules: string[]; looks: Look[]; hair: { points: number; corners: number; looks: Look[] } }
  const boneCount = catalogue.bones.length
  /** How many points the skin of each body has. */
  const pointsOf: number[] = []
  const applied = (numbers: number[] | null): Applied | null => numbers && { value: numbers[0]!, ...stopped(numbers.slice(1), catalogue) }
  /** Lends lists of numbers to the core and reads the numbers it answers with; null when it refuses. */
  function ask(lists: number[][], count: number, use: (addresses: number[], out: number, count: number) => number, lent: number[] = []): number[] | null {
    const [list, ...rest] = lists
    if (!list) return read(count, (out, room) => use(lent, out, room))
    let answer: number[] | null = null
    lend(Float64Array, list.length, address => { answer = ask(rest, count, use, [...lent, address]) }, list)
    return answer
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
    /** With `linked` the other side takes the same change, here and in `reshape`. */
    bend: (motion: number, degrees: number, linked: boolean) =>
      applied(read(APPLIED_VALUES, (out, count) => core.studio_bend(handle, motion, degrees, Number(linked), out, count))),
    reshape: (control: number, value: number, linked: boolean) =>
      applied(read(APPLIED_VALUES, (out, count) => core.studio_reshape(handle, control, value, Number(linked), out, count))),
    /** From the crown to the lower sole in neutral, in metres. */
    height: () => core.studio_height(handle),
    /** Moves the whole character so its lower sole is on the floor. False when it stands there already. */
    placeOnFloor: () => core.studio_place_on_floor(handle) === OK,
    /** True when ranges from outside NASA are open. */
    extended: () => core.studio_extended(handle) === OK,
    /** Opens or locks them. Locking takes every movement that uses one back to zero. */
    chooseRanges: (extended: boolean) => stopped(read(STOP_VALUES, (out, count) => core.studio_choose_ranges(handle, Number(extended), out, count))!, catalogue),
    /** Takes the wrist or the ankle to a place in the world; the limb follows. */
    lead(joint: string, target: number[]): Led | null {
      const bone = catalogue.bones.findIndex(known => known.joint === joint)
      const numbers = ask([target], STOP_VALUES + 1, ([at = 0], out, count) => core.studio_lead(handle, bone, at, PLACE_VALUES, out, count))
      return numbers && { ...stopped(numbers, catalogue), short: numbers[STOP_VALUES]! }
    },
    /** Keeps the wrist or the ankle where it is, or lets go of it. */
    keep: (joint: string, on: boolean) => stopped(read(STOP_VALUES, (out, count) => core.studio_keep(handle, ENDS.indexOf(joint), Number(on), out, count))!, catalogue),
    kept: () => ENDS.filter((_, i) => core.studio_kept(handle, i) === OK),
    /** Where two parts met when that stopped the last change; null when nothing touched. */
    touched: () => read(PLACE_VALUES, (out, count) => core.studio_touched(handle, out, count)),
    /** Where a pointer takes the point it drags. */
    dragPoint: (ray: number[], through: number[]) =>
      ask([ray, through], PLACE_VALUES, ([from = 0, held = 0], out, count) => core.studio_drag_point(from, RAY_VALUES, held, PLACE_VALUES, out, count)),
    /** Takes every movement back to zero and lets go of what is kept. The measurements stay. */
    resetPose: () => stopped(read(STOP_VALUES, (out, count) => core.studio_reset_pose(handle, out, count))!, catalogue),
    /** Puts the body in a pose that `seePose` found no problem with; all or nothing. */
    openPose(file: bigint, { clip, seconds, fingers }: Moment) {
      const answer = read(STOP_VALUES, (out, count) => core.studio_open_pose(handle, file, clip ?? NONE, seconds, Number(fingers), out, count))
      if (!answer) throw Error('That file has no pose for this body')
      return stopped(answer, catalogue)
    },
    /** Lets each eye turn alone, or joins them: both then look the way eye 0, the left one, or 1 does. */
    joinEyes: (together: boolean, eye: number) => stopped(read(STOP_VALUES, (out, count) => core.studio_join_eyes(handle, Number(together), eye, out, count))!, catalogue),
    lookAhead: () => stopped(read(STOP_VALUES, (out, count) => core.studio_look_ahead(handle, out, count))!, catalogue),
    /** Aims both eyes at a place in the world. */
    lookAt: (place: number[]) => stopped(ask([place], STOP_VALUES, ([at = 0], out, count) => core.studio_look_at(handle, at, PLACE_VALUES, out, count))!, catalogue),
    /** The place both eyes look at, or one ahead of them while they are not aimed. */
    gazePoint: () => read(PLACE_VALUES, (out, count) => core.studio_gaze_point(handle, out, count))!,
    aimed: () => core.studio_aimed(handle) === OK,
    eyesTogether: () => core.studio_eyes_together(handle) === OK,
    /** Gives each side the pose of the other. `shortened` are the movements that go less far to the other side. */
    mirror() {
      const [code = 0, first = 0, second = 0, count = 0, ...motions] = read(STOP_VALUES + 1 + catalogue.motions.length, (out, room) => core.studio_mirror(handle, out, room))!
      return { ...stopped([code, first, second], catalogue), shortened: motions.slice(0, count) }
    },
    /** True for a movement that goes back to zero when they are locked. */
    needsExtended: (motion: number) => core.studio_needs_extended(handle, motion) === OK,
    /** The chosen body, by its place in `bodies`. */
    body: () => core.studio_body(handle),
    /** Gives the core the surface of a body and returns its triangles. The core refuses a file that does not fit its bones. */
    wear(kind: number, file: Uint8Array) {
      const taken = send(file, (at, length) => core.studio_wear(handle, kind, at, length)) === OK
      const sizes = taken && read(BODY_SIZES, (out, count) => core.studio_body_sizes(handle, kind, out, count))
      if (!sizes) throw Error('The core refused the body')
      const [points = 0, ...parts] = sizes
      pointsOf[kind] = points
      return {
        points,
        /** Three for each triangle, one part after the other. */
        corners: take(Uint32Array, parts.reduce((sum, corners) => sum + corners, 0), (at, count) => core.studio_body_corners(handle, kind, at, count)),
        /** How many corners the skin, the white, the iris and the pupil of the eyes, and the suit have. */
        parts,
      }
    },
    /** Puts another body in the same pose. Its surface has to be there. */
    chooseBody(kind: number) {
      const answer = read(STOP_VALUES, (out, count) => core.studio_choose_body(handle, kind, out, count))
      if (!answer) throw Error('That body is not there yet')
      return stopped(answer, catalogue)
    },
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
    surface: () => take(Float32Array, (pointsOf[core.studio_body(handle)] ?? 0) * PLACE_VALUES, (at, count) => core.studio_surface(handle, at, count)),
    /** The corners of the triangles of the hair, the same for every head. */
    hairCorners: () => take(Uint32Array, catalogue.hair.corners, core.studio_hair_corners),
    /** Where every point of the hair is, three numbers each; null for a bald head. */
    hairPoints() {
      const count = catalogue.hair.points * PLACE_VALUES
      let status = OK
      const points = lend(Float32Array, count, address => { status = core.studio_hair(handle, address, count) })
      return status === OK ? points : null
    },
    /** The colour of the hair, by its place in `hair.looks`. */
    hairColour: () => core.studio_hair_colour(handle),
    chooseHair: (colour: number) => core.studio_choose_hair(handle, colour) === OK,
    /** The joints whose skin shows along lines of sight, six numbers each; what the first line meets comes first. */
    pick(lines: number[]) {
      const [count = 0, ...bones] = ask([lines], 1 + lines.length / RAY_VALUES, ([at = 0], out, room) => core.studio_pick(handle, at, lines.length, out, room)) ?? []
      return bones.slice(0, count).map(bone => catalogue.bones[bone]!.joint)
    },
    /** The degrees a pointer ray asks for, going from `previous` along the arc of this radius. */
    point: (motion: number, radius: number, eye: number[], toward: number[], previous: number) =>
      ask([[...eye, ...toward]], 1, ([at = 0], out, count) => core.studio_point(handle, motion, radius, at, RAY_VALUES, previous, out, count))?.[0] ?? null,
    /** Points along the allowed range of a movement, then the point for its current angle. */
    arc(motion: number, radius: number, steps: number) {
      return read((steps + 2) * PLACE_VALUES, (out, count) => core.studio_arc(handle, motion, radius, out, count)) ?? []
    },
    /** Where the page looks from and at, for the saved project; null until the artist has moved it. */
    camera: () => read(CAMERA_VALUES, (out, count) => core.studio_camera(handle, out, count)),
    setCamera: (camera: number[]) => lend(Float64Array, camera.length, at => { core.studio_set_camera(handle, at, camera.length) }, camera),
    ...projectCalls(wasm, handle),
  }
}

export type Editor = ReturnType<typeof openEditor>
