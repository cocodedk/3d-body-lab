// K09: makes long runs of edits by lot on all bodies, `node scripts/check-contact.mjs [run]`.
//
// After every edit, and on the way of every drag, a check that shares no code with the core looks for parts that pass through
// each other. What is refused may change nothing, a value that a touch stopped has to come back, and undo, redo and opening
// again have to give the same body.
import { writeFileSync } from 'node:fs'
import { report } from './lib/arm-reader.mjs'
import { readJson, runCases } from './lib/blender.mjs'
import { crossings } from './lib/crossings.mjs'
import { drawn } from './lib/damage.mjs'
import { EDITS, halfFist, nextEdit } from './lib/edits.mjs'
import { openStudio } from './lib/studio.mjs'

const RUNS = 20
const STEPS = 250
const OUT = 'build/contact'
/** The places on the way of a drag that are looked at. */
const LOOKS = 2
/** How far from its old place a value may stay that is pulled back, as a share of its range: a drag can begin nearer to something
 * than where a touch stops it. What does not come back in one pull is taken in this many small moves. */
const MOST_LEFT = 0.01
const SMALL_MOVES = 300
/** How far the fingers are curled at the start of a run. */
const FISTS_DEGREES = [60, 70, 80, 90]
const REFUSED = ['blocked', 'pose', 'locked', 'kept']
const PLACE = 3
/** The page gets the points as 32-bit numbers, which takes them up to 0.0001 mm from where the core has them, and the plane of a
 * small triangle a few times as far. */
const ROUNDING_METRES = 0.000001

const listed = numbers => Array.from({ length: numbers.length / PLACE }, (_, i) => [...numbers.subarray(i * PLACE, (i + 1) * PLACE)])
const resultOf = name => `${OUT}/${name}.json`

/** The project a share of the way between two: the core goes straight from one to the other. */
function partway(before, after, share) {
  const [from, to] = [before, after].map(text => JSON.parse(text))
  const toward = (a, b) => a + (b - a) * share
  const values = list => to[list].map(({ id, value }, i) => ({ id, value: toward(from[list][i].value, value) }))
  return JSON.stringify({ ...to, angles: values('angles'), shape: values('shape'), lift: toward(from.lift, to.lift), kept: [], kept_at: [], gaze: null, eyes_apart: true })
}

function run({ name, run: number }) {
  const { editor, bodies } = openStudio()
  const { editor: other } = openStudio()
  const [draw, rows, wrong] = [drawn(number), [], []]
  const corners = bodies.map(body => listed(body.corners))
  function judge(studio, what) {
    const kind = studio.body()
    const found = crossings(listed(studio.surface(bodies[kind].points)), corners[kind], ROUNDING_METRES)
    if (found.length) wrong.push(`${what}: ${found.length} crossings, ${studio.save()}`)
  }
  editor.chooseBody(number % bodies.length)
  editor.chooseRanges(true)
  halfFist(editor, FISTS_DEGREES[number % FISTS_DEGREES.length])
  for (let step = 0; step < STEPS; step++) {
    const edit = nextEdit(draw)
    const what = `step ${step}, ${edit}`
    const before = editor.save()
    const { stop, touching, dragged, back } = EDITS[edit](draw, editor)
    const after = editor.save()
    const row = { edit, changed: after !== before, touching: touching?.join(' '), looks: 0 }
    rows.push(row)
    if (!row.changed) continue
    if (!dragged && REFUSED.includes(stop)) wrong.push(`${what}: ${stop}, but something changed`)
    judge(editor, what)
    if (other.load(after) !== 'opened' || other.save() !== after) wrong.push(`${what}: does not open again as it was`)
    if (!editor.undo() || editor.save() !== before) wrong.push(`${what}: undo gives another body`)
    if (!editor.redo() || editor.save() !== after) wrong.push(`${what}: redo gives another body`)
    if (!dragged) continue
    for (let look = 0; look < LOOKS; look++) {
      const opened = other.load(partway(before, after, draw()))
      if (opened === 'touching') wrong.push(`${what}: passed through something on its way`)
      if (opened !== 'opened') continue
      row.looks++
      judge(other, `${what}, on its way`)
    }
    if (stop !== 'touch' || !back) continue
    editor.begin()
    row.pulled = back(1) <= MOST_LEFT
    const left = row.pulled ? 0 : back(SMALL_MOVES)
    editor.commit()
    if (left > MOST_LEFT) wrong.push(`${what}: comes back only to ${(left * 100).toFixed(1)}% of its range from where it was, ${JSON.stringify({ before, after })}`)
  }
  report(!wrong.length, `${name}: ${STEPS} edits`)
  for (const text of wrong.slice(0, 5)) console.log(`      ${text.slice(0, 300)}`)
  writeFileSync(resultOf(name), JSON.stringify({ rows, wrong }))
}

/** The pairs that docs/verification.md names, for a side and the other one. A joint stands for the skin it moves; the skin of the
 * palm goes on over the root of each finger. */
const FINGERS = ['Thumb', 'Index', 'Middle', 'Ring', 'Little']
const named = (side, across) => ({
  'forearm and torso': [`(Elbow|ForearmMiddle|ForearmEnd).${side}`, '(Chest|Spine|Pelvis)'],
  'thigh and abdomen': [`Hip.${side}`, '(Pelvis|Spine|Chest)'],
  'hand and head': [`(Wrist|(${FINGERS.join('|')})\\d).${side}`, '(Head|Neck|Eye..)'],
  'foot and other calf': [`(Ankle|(Big)?Toe\\d+).${side}`, `Knee.${across}`],
  'toes and other foot': [`(Big)?Toe\\d+.${side}`, `(Ankle|(Big)?Toe\\d+).${across}`],
  ...Object.fromEntries(FINGERS.map(finger => [`${finger} and palm or its own root`, [`${finger}\\d.${side}`, `(Wrist|${finger}1).${side}`]])),
  ...Object.fromEntries(FINGERS.slice(1).map((next, i) => [`${FINGERS[i]} and ${next}`, [`${FINGERS[i]}\\d.${side}`, `${next}\\d.${side}`]])),
})
const cases = Array.from({ length: RUNS }, (_, number) => ({ name: `run ${number + 1}`, run: number }))
await runCases(cases, OUT, run)
if (!process.argv[2]) {
  const rows = cases.flatMap(({ name }) => readJson(resultOf(name)).rows)
  const count = test => rows.filter(test).length
  for (const edit of Object.keys(EDITS)) {
    const [done, not] = [true, false].map(changed => count(row => row.edit === edit && row.changed === changed))
    report(done && not, `${edit}: ${done} times done, ${not} times not`)
  }
  for (const [side, across] of ['LR', 'RL']) for (const [pair, [one, next]] of Object.entries(named(side, across))) {
    const either = new RegExp(`^(${one} ${next}|${next} ${one})$`)
    const met = count(({ touching }) => either.test(touching))
    report(met, `${side}, ${pair}: stopped by a touch ${met} times`)
  }
  const looks = rows.reduce((sum, row) => sum + row.looks, 0)
  console.log(`${rows.length} edits, ${count(({ changed }) => changed) + looks} surfaces, ${looks} of them on the way of a drag; ${count(({ pulled }) => pulled)} values came back from a touch in one pull, ${count(({ pulled }) => pulled === false)} in small moves`)
}
