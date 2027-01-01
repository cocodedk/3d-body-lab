// The core writes the solid bones only into a list of exactly their length; where they are is proved on the page.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { openEditor } from '../web/src/editor.ts'
import { wasm } from './lib/studio.mjs'

test('a list for the solid bones that is too short or too long is refused', () => {
  const { core, read } = wasm
  const handle = core.studio_open()
  const bones = length => read(length, (out, count) => core.studio_bones(handle, out, count))
  const length = openEditor(wasm).boneShapes().flatMap(({ from, to, radius }) => [...from, ...to, radius]).length
  assert.equal(bones(length)?.length, length)
  for (const wrong of [length - 1, length + 1]) assert.equal(bones(wrong), null)
})
