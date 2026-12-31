// The head turns as far as the source says on the finished bodies: the skin of the throat does not stop it before (#59).
import { test } from 'node:test'
import { openStudio, pose } from './lib/studio.mjs'

const TURN = 'neck-turn'

for (const [kind, { id }] of openStudio([]).editor.bodies.entries()) {
  test(`${id}: the head turns to both ends`, () => {
    const { editor } = openStudio([kind])
    editor.chooseBody(kind)
    const { low, high } = editor.motions.find(motion => motion.id === TURN)
    // It throws when the head does not get there.
    for (const end of [low, high]) pose(editor, { [TURN]: end.degrees })
  })
}
