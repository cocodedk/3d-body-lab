// The studio's own joints in neutral, asked from the built core so there is one source for them.
import { readFileSync } from 'node:fs'

const FRAME_VALUES = 7
const ALIGN = 16

export function restingJoints(wasm) {
  const { exports: core } = new WebAssembly.Instance(new WebAssembly.Module(readFileSync(wasm)), {})
  core['__wasm_call_ctors']()
  const length = core.studio_catalogue(0, 0)
  const text = core.blood_alloc(length, ALIGN) >>> 0
  core.studio_catalogue(text, length)
  const { bones } = JSON.parse(new TextDecoder().decode(new Uint8Array(core.memory.buffer, text, length)))
  const count = bones.length * FRAME_VALUES
  const frames = core.blood_alloc(count * Float64Array.BYTES_PER_ELEMENT, ALIGN) >>> 0
  if (core.studio_frames(core.studio_open(), 1, frames, count) !== 0) throw Error('the core gave no joints')
  const numbers = new Float64Array(core.memory.buffer, frames, count)
  return bones.map(({ joint }, i) => ({ joint, place: Array.from(numbers.subarray(i * FRAME_VALUES, i * FRAME_VALUES + 3)) }))
}
