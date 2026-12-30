// A measurement that brings two parts together leaves the joints free, and a fold of the pose leaves the measurements free, on
// the finished bodies.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { SIDES } from './lib/body-names.mjs'
import { dragged, openStudio, pose } from './lib/studio.mjs'

/** Both sides of a pose, in degrees. */
const both = turns => Object.fromEntries(Object.entries(turns).flatMap(([motion, degrees]) => SIDES.map(side => [`${motion}.${side}`, degrees])))
/** The hands off the hips. */
const ARMS = { 'shoulder-side': -40 }
const LEGS = { straight: 0, 'a little together': 2 }
const SEATED = both({ ...ARMS, 'hip-side': -10, 'hip-lift': 80, 'knee-bend': -80 })

for (const [kind, { id, controls }] of openStudio([]).editor.bodies.entries()) {
  const wearing = turns => {
    const { editor } = openStudio([kind])
    editor.chooseBody(kind)
    pose(editor, turns)
    return editor
  }
  /** Drags a measurement down as far as it goes. */
  function least(editor, name) {
    const at = controls.findIndex(control => control.id === name)
    return dragged(editor, () => editor.reshape(at, controls[at].low, false))
  }

  for (const [legs, degrees] of Object.entries(LEGS)) {
    // His legs touch before they are that near, so nothing makes his hips narrower there.
    if (id === 'man' && legs === 'a little together') continue
    test(`${id}, legs ${legs}: the hips move when they are as narrow as they go`, () => {
      const editor = wearing(both({ ...ARMS, 'hip-side': degrees }))
      const { start } = controls.find(control => control.id === 'hip-width')
      assert.ok(least(editor, 'hip-width').value < start)
      // It throws when a joint does not get there.
      pose(editor, { 'hip-lift.L': 60 })
      pose(editor, { 'hip-lift.L': 0, 'hip-side.L': -4 })
    })
  }

  test(`${id}: the size goes to its least while the body sits`, () => {
    assert.equal(least(wearing(SEATED), 'size').stop, 'free')
  })
}
