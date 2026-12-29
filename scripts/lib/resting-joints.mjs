// The studio's own joints in neutral, asked from the built core so there is one source for them.
import { readFileSync } from 'node:fs'
import { loadWasm } from '../../web/src/wasm.ts'

const FRAME_VALUES = 7

export async function restingJoints(file) {
  const { core, read, readText } = await loadWasm(new Response(readFileSync(file), { headers: { 'content-type': 'application/wasm' } }))
  const { bones } = JSON.parse(readText(core.studio_catalogue))
  const numbers = read(bones.length * FRAME_VALUES, (at, count) => core.studio_frames(core.studio_open(), 1, at, count))
  if (!numbers) throw Error('The core gave no joints')
  return bones.map(({ joint }, i) => ({ joint, place: numbers.slice(i * FRAME_VALUES, i * FRAME_VALUES + 3) }))
}
