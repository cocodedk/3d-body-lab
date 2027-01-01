// Loads the Blood core and moves numbers and text across. Nothing is calculated here.
export interface Exports extends WebAssembly.Exports {
  memory: WebAssembly.Memory
  __wasm_call_ctors(): void
  blood_alloc(bytes: number, align: number): number
  blood_free(address: number, bytes: number): void
  studio_hair(handle: bigint, out: number, count: number): number
  studio_hair_colour(handle: bigint): number
  studio_choose_hair(handle: bigint, colour: number): number
  studio_hair_corners(out: number, count: number): number
  studio_view_eye(view: number, camera: number, count: number): number
  studio_frame_distance(radius: number, fovDegrees: number, aspect: number): number
  studio_time_frames(gaps: number, count: number, out: number, outCount: number): number
  studio_open(): bigint
  studio_begin(handle: bigint): number
  studio_cancel(handle: bigint): number
  studio_commit(handle: bigint): number
  studio_undo(handle: bigint): number
  studio_redo(handle: bigint): number
  studio_can_undo(handle: bigint): number
  studio_can_redo(handle: bigint): number
  studio_extended(handle: bigint): number
  studio_choose_ranges(handle: bigint, extended: number, out: number, count: number): number
  studio_lead(handle: bigint, bone: number, target: number, targetCount: number, out: number, count: number): number
  studio_touched(handle: bigint, out: number, count: number): number
  studio_keep(handle: bigint, end: number, on: number, out: number, count: number): number
  studio_kept(handle: bigint, end: number): number
  studio_drag_point(ray: number, rayCount: number, through: number, throughCount: number, out: number, count: number): number
  studio_reset_pose(handle: bigint, out: number, count: number): number
  studio_join_eyes(handle: bigint, together: number, eye: number, out: number, count: number): number
  studio_look_ahead(handle: bigint, out: number, count: number): number
  studio_set_camera(handle: bigint, camera: number, cameraCount: number): number
  studio_camera(handle: bigint, out: number, count: number): number
  studio_pack(handle: bigint, surface: number, surfaceBytes: number, character: number, characterBytes: number, out: number, bytes: number): number
  studio_posed_glb(handle: bigint, out: number, bytes: number): number
  studio_rigged_glb(handle: bigint, out: number, bytes: number): number
  studio_pose_file(file: number, fileBytes: number): bigint
  studio_pair_joint(file: bigint, asked: number, joint: number): number
  studio_close_pose_file(file: bigint): void
  studio_see_pose(handle: bigint, file: bigint, clip: number, seconds: number, fingers: number, out: number, bytes: number): number
  studio_open_pose(handle: bigint, file: bigint, clip: number, seconds: number, fingers: number, out: number, count: number): number
  studio_keep_character(handle: bigint, file: bigint, content: number, contentBytes: number, name: number, nameBytes: number, clip: number, seconds: number, fingers: number): number
  studio_drop_character(handle: bigint): number
  studio_character(handle: bigint, out: number, bytes: number): number
  studio_character_glb(handle: bigint, file: number, fileBytes: number, out: number, bytes: number): number
  studio_inspect(file: number, fileBytes: number): number
  studio_still(handle: bigint, file: number, fileBytes: number): bigint
  studio_close_still(still: bigint): void
  studio_see_still(still: bigint, out: number, bytes: number): number
  studio_still_places(still: bigint, places: number, count: number): number
  studio_still_corners(still: bigint, corners: number, count: number): number
  studio_bundle(project: number, projectBytes: number, glb: number, glbBytes: number, out: number, bytes: number): number
  studio_unbundle(file: number, fileBytes: number, which: number, out: number, bytes: number): number
  studio_changes(text: number, textBytes: number, surface: number, surfaceBytes: number, glb: number, glbBytes: number, out: number, bytes: number): number
  studio_unpack(file: number, fileBytes: number, which: number, out: number, bytes: number): number
  studio_most_file_bytes(): number
  studio_look_at(handle: bigint, place: number, placeCount: number, out: number, count: number): number
  studio_gaze_point(handle: bigint, out: number, count: number): number
  studio_aimed(handle: bigint): number
  studio_eyes_together(handle: bigint): number
  studio_mirror(handle: bigint, out: number, count: number): number
  studio_needs_extended(handle: bigint, motion: number): number
  studio_body(handle: bigint): number
  studio_choose_body(handle: bigint, kind: number, out: number, count: number): number
  studio_unverified(handle: bigint, motion: number): number
  studio_bend(handle: bigint, motion: number, degrees: number, linked: number, out: number, count: number): number
  studio_reshape(handle: bigint, control: number, value: number, linked: number, out: number, count: number): number
  studio_values(handle: bigint, out: number, count: number): number
  studio_frames(handle: bigint, resting: number, out: number, count: number): number
  studio_bones(handle: bigint, out: number, count: number): number
  studio_point(handle: bigint, motion: number, radius: number, ray: number, rayCount: number, previous: number, out: number, count: number): number
  studio_arc(handle: bigint, motion: number, radius: number, out: number, count: number): number
  studio_catalogue(out: number, bytes: number): number
  studio_save(handle: bigint, out: number, bytes: number): number
  studio_load(handle: bigint, text: number, bytes: number): number
  studio_saved_body(text: number, bytes: number): number
  studio_wear(handle: bigint, kind: number, file: number, bytes: number): number
  studio_body_sizes(handle: bigint, kind: number, out: number, count: number): number
  studio_body_corners(handle: bigint, kind: number, corners: number, count: number): number
  studio_height(handle: bigint): number
  studio_pick(handle: bigint, lines: number, lineCount: number, out: number, count: number): number
  studio_place_on_floor(handle: bigint): number
  studio_surface(handle: bigint, places: number, count: number): number
}

export const OK = 0
/** The numbers of a place: across, up and forward. */
export const PLACE_VALUES = 3
const ALIGN = 16

type Numbers = Float64Array | Float32Array | Uint32Array | Uint8Array
type NumbersClass<T extends Numbers> = {
  new (buffer: ArrayBufferLike, address: number, count: number): T
  BYTES_PER_ELEMENT: number
}

export async function loadWasm(file: Response | Promise<Response> = fetch('/core.wasm')) {
  const { instance } = await WebAssembly.instantiateStreaming(file)
  const core = instance.exports as Exports
  core['__wasm_call_ctors']()

  /** Gives the core room for one call and returns the answer of that call. */
  function room<R>(bytes: number, use: (address: number) => R) {
    const address = core.blood_alloc(bytes, ALIGN) >>> 0
    if (!address) throw Error('Out of memory')
    try {
      return use(address)
    } finally {
      core.blood_free(address, bytes)
    }
  }

  /** Lends the core room for `count` numbers and returns a copy of what is there afterwards. */
  const lend = <T extends Numbers>(Kind: NumbersClass<T>, count: number, use: (address: number) => void, fill?: ArrayLike<number>) =>
    room(Math.max(1, count * Kind.BYTES_PER_ELEMENT), address => {
      if (fill) new Kind(core.memory.buffer, address, count).set(fill)
      use(address)
      // Looked up after the call: the memory can grow and leave an older view empty.
      return new Kind(core.memory.buffer, address, count).slice() as T
    })

  /** Reads a list the core fills. A refusal is an error: what is in the room then is whatever was there before. */
  const take = <T extends Numbers>(Kind: NumbersClass<T>, count: number, ask: (address: number, count: number) => number) =>
    lend(Kind, count, address => { if (ask(address, count) !== OK) throw Error('The core did not fill a list') })

  /** Lends the bytes of a file for one call and returns the answer of that call. Nothing is copied back. */
  const send = <R>(content: Uint8Array, use: (address: number, length: number) => R) =>
    room(Math.max(1, content.length), address => {
      new Uint8Array(core.memory.buffer, address, content.length).set(content)
      return use(address, content.length)
    })

  /** Reads numbers the core writes; null when it refuses. */
  function read(count: number, ask: (address: number, count: number) => number, fill?: ArrayLike<number>) {
    let status = OK
    const numbers = lend(Float64Array, count, address => { status = ask(address, count) }, fill)
    return status === OK ? [...numbers] : null
  }

  /** Reads bytes from a call that writes when they fit and always answers with how many it needs; that number when it is below
   * zero. With room for `likely` bytes a call that does much work is made only one time. */
  function readBytes(ask: (address: number, bytes: number) => number, likely = 0) {
    const attempt = (space: number) =>
      room(Math.max(1, space), address => {
        const needs = ask(address, space)
        return needs < 0 || needs > space ? needs : new Uint8Array(core.memory.buffer, address, needs).slice()
      })
    const first = attempt(likely)
    return typeof first === 'number' && first > 0 ? attempt(first) : first
  }
  const readText = (ask: (address: number, bytes: number) => number) => new TextDecoder().decode(readBytes(ask) as Uint8Array)

  return { core, lend, take, send, read, readBytes, readText }
}

export type Wasm = Awaited<ReturnType<typeof loadWasm>>
