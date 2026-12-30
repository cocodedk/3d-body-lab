// A measurement that brings two parts together leaves the joints free, on the finished bodies.
import { test } from 'node:test'
import { dragged, openStudio, pose } from './lib/studio.mjs'

for (const [kind, { id, controls }] of openStudio([]).editor.bodies.entries()) test(`${id}: the hips move when they are as narrow as they go`, () => {
  const { editor } = openStudio([kind])
  editor.chooseBody(kind)
  const width = controls.findIndex(control => control.id === 'hip-width')
  dragged(editor, () => editor.reshape(width, controls[width].low, false))
  // It throws when a joint does not get there.
  pose(editor, { 'hip-lift.L': 60 })
  pose(editor, { 'hip-lift.L': 0, 'hip-side.L': -5 })
})
