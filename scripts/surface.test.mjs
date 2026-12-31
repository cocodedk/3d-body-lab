// The skin the page draws is read out of the core's memory, which only a run in JavaScript can check.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PLACE_VALUES } from '../web/src/wasm.ts'
import { BODY, openStudio } from './lib/studio.mjs'

const GIRL = 3

test('the skin is that of the open body, also after another body was refused', () => {
  const { editor, bodies } = openStudio([BODY, GIRL])
  // As large as it goes, the skin of the girl's chest would touch itself, so she is refused.
  editor.bodies[BODY].controls.forEach(({ high }, i) => editor.reshape(i, high, false))
  assert.equal(editor.chooseBody(GIRL).stop, 'blocked')
  assert.equal(editor.body(), BODY)
  const skin = editor.surface()
  assert.equal(skin.length, bodies[BODY].points * PLACE_VALUES)
  assert.ok(skin.every(Number.isFinite))
})
