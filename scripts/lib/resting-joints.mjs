// The studio's own bodies and their joints in neutral, asked from the built core so there is one source for them.
import { readFileSync } from 'node:fs'
import * as THREE from 'three'
import { loadWasm } from '../../web/src/wasm.ts'

const CORE = 'web/public/core.wasm'
const FRAME_VALUES = 7

const openCore = () => loadWasm(new Response(readFileSync(CORE), { headers: { 'content-type': 'application/wasm' } }))
const catalogue = ({ core, readText }) => JSON.parse(readText(core.studio_catalogue))

/** The bodies in the order the core numbers them; the neutral one is first. */
export const bodyNames = async () => catalogue(await openCore()).bodies

export async function restingJoints(kind) {
  const wasm = await openCore()
  const { core, read } = wasm
  const { bones } = catalogue(wasm)
  const project = core.studio_open()
  core.studio_choose_body(project, kind)
  const numbers = read(bones.length * FRAME_VALUES, (at, count) => core.studio_frames(project, 1, at, count))
  if (!numbers) throw Error('The core gave no joints')
  return bones.map(({ joint, parent }, i) => ({ joint, parent, place: numbers.slice(i * FRAME_VALUES, i * FRAME_VALUES + 3) }))
}

/** How far each joint of the trunk and the left side is from the joint it hangs from, in the neutral body. */
export async function neutralOffsets() {
  const joints = await restingJoints(0)
  const place = i => new THREE.Vector3(...(i === null ? [0, 0, 0] : joints[i].place))
  return Object.fromEntries(joints.flatMap(({ joint, parent }, i) => (joint.endsWith('.R') ? [] : [[joint.replace('.L', ''), place(i).sub(place(parent))]])))
}
