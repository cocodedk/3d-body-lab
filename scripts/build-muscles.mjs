// #163: hangs all muscles on the bones of the five bodies at rest, `nice -n 19 node scripts/build-muscles.mjs [body]`. By hand, about half a minute. It
// needs build/bones-source/. The result goes to build/muscles/rest/ and is not committed yet: the app does not read it.
//
// It tells how well they sit: whether each is closed, how much of its volume is left once it is under the skin, how far its ends are
// from their bones, against the source, and how deep it goes into bones.
import { writeFileSync } from 'node:fs'
import { report } from './lib/arm-reader.mjs'
import { mm, runCases } from './lib/blender.mjs'
import { fitTo, meshesIn, sourceBones } from './lib/fitted-bones.mjs'
import { atRest } from './lib/muscle-build.mjs'
import { hang } from './lib/muscle-hang.mjs'
import { volumeOf } from './lib/muscle-move.mjs'
import { muscleHeads } from './lib/muscle-source.mjs'
import { girdleOf } from './lib/shoulder-girdle.mjs'
import { skinField } from './lib/skin-field.mjs'
import { solidOf } from './lib/solid.mjs'
import { openings } from './lib/stitch.mjs'
import { openStudio, skinOf } from './lib/studio.mjs'

const OUT = 'build/muscles/rest'
const DIGITS = 1
/** A point belongs to an end of its muscle when it is this near to it, as a share of the way. */
const END = 0.03
/** An end may come this much farther from its bone than it is in the source, and a muscle go this deep into a bone. */
const MOST_OFF_METRES = 0.002
const CUBIC_CENTIMETRES = 1e6

const WORST = 5
const BODIES = openStudio([]).editor.bodies.map(({ id }, kind) => ({ name: id, kind }))

const isEnd = ({ along }) => Math.min(along, 1 - along) <= END

/** How far the ends of a head are `off` its bones, and how `deep` each of its points is in one of them. */
function measured({ near, bound }, points, meshes) {
  const solids = near.map(({ file }) => solidOf(meshes.get(file)))
  return {
    off: points.map((point, i) => (isEnd(bound[i]) ? Math.min(...solids.map(({ nearest }) => nearest(point).off)) : 0)),
    deep: points.map(point => Math.max(...solids.map(({ deep }) => deep(point)))),
  }
}

async function run({ name: body, kind }) {
  const source = await sourceBones()
  const hung = (await muscleHeads(source)).map(head => ({ ...head, ...hang(head, head.mesh, source) }))
  const wrong = hung.filter(({ points, triangles }) => openings(triangles).length || volumeOf(points, triangles) <= 0).map(({ title }) => title)
  report(!wrong.length, `${body}: ${hung.length} heads, ${hung.reduce((sum, { triangles }) => sum + triangles.length, 0)} triangles a side; open or inside out: ${wrong.join(', ') || 'none'}`)

  const { editor, bodies: worn } = openStudio([kind])
  const fit = fitTo(source, editor, kind, worn[kind])
  const { setup, jointFor } = girdleOf(source, fit)
  const field = skinField(skinOf(editor, worn[kind].corners))
  const muscles = hung.map(head => atRest(head, body, { moves: fit.moves, jointFor, field }))
  const fitted = meshesIn(source, fit)
  const rows = muscles.map(({ title, points, triangles, had }, i) => {
    const [now, before] = [measured(hung[i], points, fitted), measured(hung[i], hung[i].points, source.meshes)]
    const more = key => Math.max(...now[key].map((value, point) => value - before[key][point]))
    const volume = volumeOf(points, triangles)
    return { title, volume, kept: volume / had, off: more('off'), deep: more('deep'), isUnder: points.every(point => field(point).out < 0) }
  })
  report(rows.every(({ isUnder, volume }) => isUnder && volume > 0), `${body}: all muscles under the skin, ${(rows.reduce((sum, { volume }) => sum + volume, 0) * CUBIC_CENTIMETRES).toFixed(0)} cm³ a side`)
  const least = rows.toSorted((a, b) => a.kept - b.kept).slice(0, WORST)
  console.log(`      least volume left under the skin: ${least.map(({ title, kept }) => `${title} ${kept.toFixed(2)}`).join('; ')}`)
  const against = (key, words) => {
    const most = rows.toSorted((a, b) => b[key] - a[key]).slice(0, WORST)
    console.log(`      ${words} than in the source, ${rows.filter(row => row[key] > MOST_OFF_METRES).length} by over ${mm(MOST_OFF_METRES, DIGITS)}: ${most.map(row => `${row.title} ${mm(row[key], DIGITS)}`).join('; ')}`)
  }
  against('off', 'ends farther from their bones')
  against('deep', 'deeper in bone')
  writeFileSync(`${OUT}/${body}.json`, JSON.stringify({ setup, muscles: muscles.map(({ had: _had, ...one }) => one) }))
}

await runCases(BODIES, OUT, run)
