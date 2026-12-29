// The surfaces of the bodies: a file each, fetched when its body is first needed and checked by the core.
import type { BodyFacts } from './editor'
import type { Wasm } from './wasm'

/** Numbers in a row of `points`: place, four bones, their four shares. */
export const BODY_ROW = 11
const SIZES = 6

function openBody({ core, lend, read }: Wasm, kind: number, file: Uint8Array) {
  let handle = 0n
  lend(Uint8Array, file.length, at => { handle = core.studio_open_body(kind, at, file.length) }, file)
  const sizes = handle && read(SIZES, (out, count) => core.studio_body_sizes(handle, out, count))
  if (!sizes) throw Error('The core refused the body')
  const [points = 0, ...parts] = sizes
  const corners = parts.reduce((sum, count) => sum + count, 0)
  const copied = {
    points: lend(Float32Array, points * BODY_ROW, at => { core.studio_body_points(handle, at, points * BODY_ROW) }),
    /** Three for each triangle, one part after the other. */
    corners: lend(Uint32Array, corners, at => { core.studio_body_corners(handle, at, corners) }),
    /** How many corners the skin, the white, the iris and the pupil of the eyes, and the suit have. */
    parts,
  }
  core.studio_close_body(handle)
  return copied
}

export function makeBodies(wasm: Wasm, all: BodyFacts[]) {
  const ready = new Map<number, ReturnType<typeof openBody>>()
  return {
    async load(kind: number) {
      if (ready.has(kind)) return
      const answer = await fetch(`/bodies/${all[kind]!.id}.bin`)
      if (!answer.ok) throw Error(`The body did not load: ${answer.status}`)
      ready.set(kind, openBody(wasm, kind, new Uint8Array(await answer.arrayBuffer())))
    },
    /** A body that was loaded before. */
    get(kind: number) {
      const body = ready.get(kind)
      if (!body) throw Error(`${all[kind]?.id} is not loaded`)
      return body
    },
  }
}

export type Bodies = ReturnType<typeof makeBodies>
