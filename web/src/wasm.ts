// Loads the Blood core and moves numbers and text across. Nothing is calculated here.
export interface Exports extends WebAssembly.Exports {
  memory: WebAssembly.Memory
  __wasm_call_ctors(): void
  blood_alloc(bytes: number, align: number): number
  blood_free(address: number, bytes: number): void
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
  studio_pack(handle: bigint, surface: number, surfaceBytes: number, out: number, bytes: number): number
  studio_posed_glb(handle: bigint, out: number, bytes: number): number
  studio_rigged_glb(handle: bigint, out: number, bytes: number): number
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

  /** Lends the core room for `count` numbers and returns a copy of what is there afterwards. */
  function lend<T extends Numbers>(Kind: NumbersClass<T>, count: number, use: (address: number) => void, fill?: ArrayLike<number>) {
    const bytes = Math.max(1, count * Kind.BYTES_PER_ELEMENT)
    const address = core.blood_alloc(bytes, ALIGN) >>> 0
    if (!address) throw Error('Out of memory')
    try {
      if (fill) new Kind(core.memory.buffer, address, count).set(fill)
      use(address)
      // Looked up after the call: the memory can grow and leave an older view empty.
      return new Kind(core.memory.buffer, address, count).slice() as T
    } finally {
      core.blood_free(address, bytes)
    }
  }

  /** Reads numbers the core writes; null when it refuses. */
  function read(count: number, ask: (address: number, count: number) => number, fill?: ArrayLike<number>) {
    let status = OK
    const numbers = lend(Float64Array, count, address => { status = ask(address, count) }, fill)
    return status === OK ? [...numbers] : null
  }

  /** Reads bytes from a call that writes when they fit and always answers with how many it needs; that number when it is below zero. */
  function readBytes(ask: (address: number, bytes: number) => number) {
    const bytes = ask(0, 0)
    return bytes < 0 ? bytes : lend(Uint8Array, bytes, address => ask(address, bytes))
  }
  const readText = (ask: (address: number, bytes: number) => number) => new TextDecoder().decode(readBytes(ask) as Uint8Array)

  return { core, lend, read, readBytes, readText }
}

export type Wasm = Awaited<ReturnType<typeof loadWasm>>
