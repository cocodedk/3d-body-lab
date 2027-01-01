// Where the bones of the open project are, as the core works it out.
import { PLACE_VALUES, type Wasm } from './wasm.ts'

/** A solid bone with round ends, in metres: everything within `radius` of the line between two places.
 * `joint` is the one it hangs from. */
export interface BoneShape { joint: string; from: number[]; to: number[]; radius: number }

/** A place and a turn. */
const FRAME_VALUES = PLACE_VALUES + 4
/** Two ends and a radius. */
const SHAPE_VALUES = 2 * PLACE_VALUES + 1

export function boneCalls({ core, read }: Wasm, handle: bigint, { bones, bone_shapes }: { bones: unknown[]; bone_shapes: string[] }) {
  function rows(many: number, width: number, ask: (out: number, count: number) => number) {
    const all = read(many * width, ask)
    if (!all) throw Error('No bones')
    return Array.from({ length: many }, (_, i) => all.slice(i * width, (i + 1) * width))
  }
  return {
    /** Place and turn of every bone, seven numbers each; resting, where the skin was fitted to it. */
    frames: (resting = false) => rows(bones.length, FRAME_VALUES, (out, count) => core.studio_frames(handle, Number(resting), out, count)),
    /** The solid bones in the current pose. */
    boneShapes: () => rows(bone_shapes.length, SHAPE_VALUES, (out, count) => core.studio_bones(handle, out, count)).map((row, i): BoneShape =>
      ({ joint: bone_shapes[i]!, from: row.slice(0, PLACE_VALUES), to: row.slice(PLACE_VALUES, 2 * PLACE_VALUES), radius: row[2 * PLACE_VALUES]! })),
  }
}
