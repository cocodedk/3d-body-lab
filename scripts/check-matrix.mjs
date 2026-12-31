// K04: takes every movement to both ends on the finished bodies, `node scripts/check-matrix.mjs [body, shape]`.
//
// The turn is measured from the bones and not read from the answer, no other bone may move, and the skin of the left has to
// mirror the skin of the right. Where something touches before the limit of the source, both are listed, from the start pose
// that lets the movement go farthest.
import { writeFileSync } from 'node:fs'
import { report } from './lib/arm-reader.mjs'
import { readJson, runCases, turnOf } from './lib/blender.mjs'
import { partOf, poseKey, sideOf, stand, startsFor } from './lib/starts.mjs'
import { ROUNDING_METRES } from './lib/rounding.mjs'
import { dragged, listed, openStudio } from './lib/studio.mjs'
import { mirrorGap, twinsOf } from './lib/twins.mjs'

const OUT = 'build/matrix'
const MOST_WRONG_DEGREES = 0.01
const MOST_WRONG_METRES = 1e-9
/** Two points of a pair may each be rounded. */
const MOST_UNLIKE_METRES = 2 * ROUNDING_METRES
const BODIES = openStudio([]).editor.bodies.map(({ id }) => id)
/** The end of its range that every measurement goes to. */
const SHAPES = { 'as made': null, smallest: 'low', largest: 'high' }
/** The torso and the neck turn in two halves, so the whole turn shows in the bone after the joint. */
const HALVES = { Spine: 'Chest', Neck: 'Head' }
/** Bones that share the turn of another joint. */
const HELPER = /(Middle|End)\.[LR]$/

const numberOf = (bones, joint) => bones.findIndex(known => known.joint === joint)
const carried = (bones, bone, joint) => bone !== null && (bones[bone].joint === joint || carried(bones, bones[bone].parent, joint))

/** How a joint stands to the bone before it. */
function relative(bones, frames, joint) {
  const before = turnOf(frames[bones[numberOf(bones, joint)].parent])
  return before.invert().multiply(turnOf(frames[numberOf(bones, HALVES[joint] ?? joint)]))
}

/** Asks a movement for one degree beyond an end, and tells where it stops, why, and what went wrong on the way. */
function tryEnd(editor, m, end, outward) {
  const { bones, motions } = editor
  const { id, joint } = motions[m]
  const [old, before] = [editor.values().angles[m], editor.frames()]
  const { value, stop, touching, rule } = dragged(editor, () => editor.bend(m, end + outward, false))
  const after = editor.frames()
  const wrong = []
  const measured = relative(bones, before, joint).angleTo(relative(bones, after, joint)) * 180 / Math.PI
  if (Math.abs(measured - Math.abs(value - old)) > MOST_WRONG_DEGREES) wrong.push(`${id} from ${old} to ${value}: the bones turned ${measured}`)
  const moved = bones.find((known, i) => !HELPER.test(known.joint) && !carried(bones, i, joint) && before[i].some((at, k) => Math.abs(at - after[i][k]) > MOST_WRONG_METRES))
  if (moved) wrong.push(`${id} also moved ${moved.joint}`)
  if ((value - end) * outward > 0) wrong.push(`${id} went to ${value}, past ${end}`)
  return { value, why: touching?.join(' and ') ?? rule ?? stop, wrong }
}

/** What differs between the ends of the left and of the right. */
function unlike(ends, twins) {
  return ends.flatMap(left => {
    if (sideOf(left.id) !== 'L') return []
    const right = ends.find(({ id, end }) => id === `${partOf(left.id)}.R` && end === left.end)
    const [turn, skin] = [Math.abs(left.value - right.value), mirrorGap(left.skin, right.skin, twins)]
    if (turn <= MOST_WRONG_DEGREES && skin <= MOST_UNLIKE_METRES) return []
    return [`${partOf(left.id)} to ${left.end}: ${left.value} on the left and ${right.value} on the right, the skin ${(skin * 1000).toFixed(4)} mm apart`]
  })
}

function run({ name, body, shape }) {
  const kind = BODIES.indexOf(body)
  const { editor } = openStudio([kind])
  const skin = () => listed(editor.surface())
  editor.chooseBody(kind)
  editor.chooseRanges(true)
  editor.joinEyes(false, 0)
  if (SHAPES[shape]) {
    const short = editor.bodies[kind].controls.filter((control, i) => dragged(editor, () => editor.reshape(i, control[SHAPES[shape]], false)).stop !== 'free')
    console.log(`${name}: a touch stopped ${short.map(({ id }) => id).join(', ') || 'no measurement'}`)
  }
  const start = editor.save()
  const twins = twinsOf(skin())

  const [wrong, ends, posed] = [[], [], {}]
  for (const [m, { id, low, high }] of editor.motions.entries()) {
    for (const [end, outward] of [[low.degrees, -1], [high.degrees, 1]]) {
      let best = null
      for (const [from, pose] of startsFor(id)) {
        const key = poseKey(from, pose, id)
        editor.load(posed[key] ?? start)
        if (!posed[key]) {
          stand(editor, pose, id)
          posed[key] = editor.save()
        }
        const { value, why, wrong: found } = tryEnd(editor, m, end, outward)
        wrong.push(...found)
        if (!best || (value - best.value) * outward > 0) best = { id, end, value, why, from, body, skin: skin() }
        if (value === end) break
      }
      ends.push(best)
    }
  }
  for (const { id } of editor.motions) if (!ends.some(known => known.id === id && known.value)) wrong.push(`${id} does not move at all`)
  wrong.push(...unlike(ends, twins))
  const real = ends.filter(({ end }) => end !== 0)
  report(!wrong.length, `${name}: ${real.filter(({ value, end }) => value === end).length} of ${real.length} ends reached, ${ends.length - real.length} more are at rest; ${twins.filter(twin => twin === undefined).length} of ${twins.length} points have no mirrored partner`)
  for (const text of wrong.slice(0, 5)) console.log(`      ${text}`)
  writeFileSync(`${OUT}/${name}.json`, JSON.stringify(ends.map(end => ({ ...end, skin: undefined }))))
}

/** Where the movements stop that something touches before their limit: in each body, in whole degrees, the least of both sides. */
function printStops(ends) {
  console.log(`| Movement | Limit | ${BODIES.join(' | ')} | What touches |\n|---|---|${BODIES.map(() => '---|').join('')}---|`)
  const rows = Object.groupBy(ends, ({ id, end }) => `${partOf(id)} | ${end}`)
  for (const [row, all] of Object.entries(rows)) {
    const short = all.filter(({ value, end }) => value !== end)
    if (!short.length) continue
    const stops = BODIES.map(body => short.filter(known => known.body === body).map(({ value }) => Math.floor(Math.abs(value))))
    const why = new Set(short.map(known => known.why.replaceAll(/\.[LR]/g, '')))
    console.log(`| ${row} | ${stops.map(some => (some.length ? Math.min(...some) : 'all')).join(' | ')} | ${[...why].slice(0, 3).join(', ')} |`)
  }
}

const cases = BODIES.flatMap(body => Object.keys(SHAPES).map(shape => ({ name: `${body}, ${shape}`, body, shape })))
await runCases(cases, OUT, run)
if (!process.argv[2]) {
  // With the ranges of NASA only, a movement from outside them may not go anywhere.
  const { editor } = openStudio([0])
  const locked = [...editor.motions.entries()].filter(([, { basis }]) => basis !== 'Nasa')
  const before = editor.save()
  const held = locked.filter(([i, { low, high }]) => editor.bend(i, high.degrees || low.degrees, false).stop === 'locked')
  report(held.length === locked.length && editor.save() === before, `${held.length} of ${locked.length} movements from outside NASA are locked until the artist opens them`)

  for (const shape of Object.keys(SHAPES)) {
    console.log(`\n${shape}`)
    printStops(BODIES.flatMap(body => readJson(`${OUT}/${body}, ${shape}.json`)))
  }
}
