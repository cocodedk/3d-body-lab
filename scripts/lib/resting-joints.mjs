// The studio's own bodies and their joints in neutral, asked from the built core so there is one source for them.
import { readFileSync } from 'node:fs'
import * as THREE from 'three'
import { openEditor } from '../../web/src/editor.ts'
import { loadWasm } from '../../web/src/wasm.ts'

const core = new Response(readFileSync('web/public/core.wasm'), { headers: { 'content-type': 'application/wasm' } })
const editor = openEditor(await loadWasm(core))

/** The bodies in the order the core numbers them; the neutral one is first. */
export const { bodies } = editor

export function restingJoints(kind) {
  editor.chooseBody(kind)
  const frames = editor.frames(true)
  return editor.bones.map(({ joint, parent }, i) => ({ joint, parent, place: frames[i].slice(0, 3) }))
}

/** How far each joint of the trunk and the left side is from the joint it hangs from, in the neutral body. */
export function neutralOffsets() {
  const joints = restingJoints(0)
  const place = i => new THREE.Vector3(...(i === null ? [0, 0, 0] : joints[i].place))
  return Object.fromEntries(joints.flatMap(({ joint, parent }, i) => (joint.endsWith('.R') ? [] : [[joint.replace('.L', ''), place(i).sub(place(parent))]])))
}
