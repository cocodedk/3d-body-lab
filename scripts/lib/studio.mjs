// The studio's core as the page has it, for a check that runs without a browser.
import { readFileSync } from 'node:fs'
import { openEditor } from '../../web/src/editor.ts'
import { loadWasm } from '../../web/src/wasm.ts'

const wasm = await loadWasm(new Response(readFileSync('web/public/core.wasm'), { headers: { 'content-type': 'application/wasm' } }))

export const surfaceFile = id => new Uint8Array(readFileSync(`web/public/bodies/${id}.bin`))

/** An editor that wears these bodies, by their places in its list; every one when none are named. */
export function openStudio(kinds) {
  const editor = openEditor(wasm)
  const bodies = editor.bodies.map(({ id }, kind) => (kinds?.includes(kind) ?? true) && editor.wear(kind, surfaceFile(id)))
  return { editor, bodies }
}

/** Sets movements by their names, one after the other. Throws when one stops before it is there. */
export function pose(editor, turns) {
  for (const [motion, degrees] of Object.entries(turns)) {
    const { value, stop } = editor.bend(editor.motions.findIndex(({ id }) => id === motion), degrees, false)
    if (value !== degrees) throw Error(`${motion} stopped at ${value}: ${JSON.stringify(stop)}`)
  }
}
