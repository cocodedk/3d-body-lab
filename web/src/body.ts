// The surface of the body: a file the core checks before anything is drawn from it.
import type { Wasm } from './wasm'

/** Numbers in a row of `points`: place, four bones, their four shares. */
export const BODY_ROW = 11

export async function loadBody() {
  const answer = await fetch('/body.bin')
  if (!answer.ok) throw Error(`The body did not load: ${answer.status}`)
  return new Uint8Array(await answer.arrayBuffer())
}

export function openBody({ core, lend, read }: Wasm, file: Uint8Array) {
  let handle = 0n
  lend(Uint8Array, file.length, at => { handle = core.studio_open_body(at, file.length) }, file)
  const sizes = handle && read(3, (out, count) => core.studio_body_sizes(handle, out, count))
  if (!sizes) throw Error('The core refused the body')
  const [points = 0, skinCorners = 0, corners = 0] = sizes
  return {
    points: lend(Float32Array, points * BODY_ROW, at => { core.studio_body_points(handle, at, points * BODY_ROW) }),
    /** Three for each triangle: first the skin, then the eyes. */
    corners: lend(Uint32Array, corners, at => { core.studio_body_corners(handle, at, corners) }),
    skinCorners,
  }
}

export type Body = ReturnType<typeof openBody>
