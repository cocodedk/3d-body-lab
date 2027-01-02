// #159: does every fitted bone lie inside the resting skin? `nice -n 19 node scripts/measure-fit.mjs [body]`, by hand. All five take about seven minutes.
//
// It takes the bones of web/public/bones.bin in the five bodies as made and asks two things about each, in two ways of their own:
// - Does one of its triangles go through one of the skin?
// - How far does its surface get out of the closed skin at most, in space to the nearest skin? Or how near does it come from inside?
// The eyeballs are no part of that skin. The lining of the mouth is, so a tooth in the mouth is outside. So a bone of the head is also
// measured without what is in a hollow: there the skin is in sight in all six directions, or in all but the one it opens to.
//
// The Markdown list at the end is for the issue. A bone and its mirrored twin are one line there, once both measured the same.
import { readFileSync, writeFileSync } from 'node:fs'
import { Ray, Triangle, Vector3 } from 'three'
import { report } from './lib/arm-reader.mjs'
import { mm, readJson, runCases } from './lib/blender.mjs'
import { unpackBones } from './lib/bone-pack.mjs'
import { crossings } from './lib/crossings.mjs'
import { ROUNDING_METRES } from './lib/rounding.mjs'
import { EXACT_METRES, reachIn } from './lib/skin-reach.mjs'
import { partOf } from './lib/starts.mjs'
import { openings } from './lib/stitch.mjs'
import { openStudio, skinOf } from './lib/studio.mjs'

const OUT = 'build/bone-fit'
const BODIES = openStudio([]).editor.bodies.map(({ id }, kind) => ({ name: id, kind }))
/** The joints whose bones belong to a part of the body, the first that fits. */
const PARTS = {
  Head: /^Head/,
  Trunk: /^(Neck|Chest|Spine|Pelvis)/,
  Arms: /^(Shoulder|Elbow)/,
  Hands: /^(Wrist|Thumb|Index|Middle|Ring|Little)/,
  Legs: /^(Hip|Knee)/,
  Feet: /^(Ankle|BigToe|Toe)/,
}
/** The ways out of the body, each below and above zero, seen on the left side. */
const WAYS = [['inner side', 'outer side'], ['bottom', 'top'], ['back', 'front']]

const DIRECTIONS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(way => new Vector3(...way))
const MOST_OPENINGS = 1

const PERCENT = 100
/** Distances are told to a tenth of a millimetre. */
const DIGITS = 1

/** The places in the list of the bones with a triangle that goes through one of the skin. */
function crossed(skin, bones, points) {
  const places = [...skin.points]
  const triangles = [...skin.triangles]
  const owners = []
  bones.forEach(({ triangles: corners }, bone) => {
    triangles.push(...corners.map(triangle => triangle.map(i => places.length + i)))
    owners.push(...corners.map(() => bone))
    places.push(...points[bone])
  })
  const pairs = crossings(places.map(place => place.toArray()), triangles).map(pair => pair.map(i => owners[i - skin.triangles.length]))
  return new Set(pairs.filter(pair => pair.includes(undefined)).flat())
}

/** Tells for a piece of a bone that it is not in the mouth, a nostril or an eye socket. */
function openIn({ points, triangles }) {
  const sheets = triangles.map(corners => new Triangle(...corners.map(i => points[i])))
  const hit = new Vector3()
  const free = (middle, way) => { const ray = new Ray(middle, way); return !sheets.some(({ a, b, c }) => ray.intersectTriangle(a, b, c, false, hit)) }
  return ({ middle, reach }) => reach <= 0 || DIRECTIONS.filter(way => free(middle, way)).length > MOST_OPENINGS
}

/** On which side of the body the skin is left or is nearest. */
function wayOf({ reach, place, on }) {
  const out = (reach > 0 ? place.clone().sub(on) : on.clone().sub(place)).toArray()
  const axis = out.reduce((most, value, i) => (Math.abs(value) > Math.abs(out[most]) ? i : most), 0)
  const sign = axis ? out[axis] : out[axis] * place.x
  return WAYS[axis][sign > 0 ? 1 : 0]
}

function run({ name, kind }) {
  const { editor, bodies: worn } = openStudio([kind])
  editor.chooseBody(kind)
  const { joints: names, bones, bodies } = unpackBones(readFileSync('web/public/bones.bin'))
  const { id, joints, points } = bodies[kind]
  const moved = Math.max(...editor.frames(true).map(([x, y, z], i) => joints[i].distanceTo(new Vector3(x, y, z))))
  report(id === name && moved <= ROUNDING_METRES && editor.bones.every(({ joint }, i) => joint === names[i]), `${name}: the bones were fitted to these joints`)
  const skin = skinOf(editor, worn[kind].corners)
  report(!openings(skin.triangles).length, `${name}: the skin is closed, ${skin.triangles.length} triangles`)

  const through = crossed(skin, bones, points)
  const reachOf = reachIn(skin.points, skin.triangles)
  const isOpen = openIn(skin)
  const found = bones.map(({ id: file, joint, triangles }, i) => {
    const most = reachOf(points[i], triangles)
    const near = joints.reduce((least, place, at) => (place.distanceTo(most.place) < joints[least].distanceTo(most.place) ? at : least), 0)
    const inHead = PARTS.Head.test(joint) && most.reach > 0
    const open = inHead ? reachOf(points[i], triangles, isOpen) : most
    return {
      file, joint, body: name, crosses: through.has(i), reach: most.reach, share: most.share, way: wayOf(most), near: names[near],
      open: (!inHead || open.reach > 0) && { reach: open.reach, share: open.share, way: wayOf(open) },
    }
  })
  const unlike = found.filter(({ crosses, reach, share }) => (crosses ? reach < -EXACT_METRES : reach > 0 && share < 1))
  report(!unlike.length, `${name}: ${found.length} bones, ${unlike.length} where the two ways disagree: ${JSON.stringify(unlike)}`)
  writeFileSync(`${OUT}/${name}.json`, JSON.stringify(found))
}

const isOut = ({ crosses, reach }) => crosses || reach > 0
const farthest = some => some.reduce((most, one) => (one.reach > most.reach ? one : most))

const amount = ({ reach, way, share }) => `**${mm(reach, DIGITS)}** ${way} (${(share * PERCENT).toFixed(0)}%)`
/** What a bone of the head does outside of the hollows, when it gets farther in one. */
const inOpen = ({ reach, open }) => (open.reach === reach ? '' : `, ${open ? `in the open ${amount(open)}` : 'only in a hollow'}`)

/** One line for a bone that comes out somewhere: how far, which way and how much of its surface in each body. */
function lineOf(title, all) {
  const places = all.map(one => (isOut(one) ? `${one.body} ${amount(one)}${inOpen(one)}` : `${one.body} inside, ${mm(-one.reach, DIGITS)} room`))
  return `  - **${title}**, farthest near ${partOf(farthest(all).near)}: ${places.join('; ')}`
}

function printFit(found) {
  const map = new Map(readJson('assets/bones-map.json').bones.map(bone => [bone.file, bone]))
  const at = new Map(found.map(one => [`${one.body} ${one.file}`, one]))
  const twins = found.flatMap(one => (map.get(one.file).mirror_of ? [[one, at.get(`${one.body} ${map.get(one.file).mirror_of}`)]] : []))
  const unlike = twins.filter(([one, other]) => isOut(one) !== isOut(other) || Math.abs(one.reach - other.reach) > EXACT_METRES)
  report(!unlike.length, `${twins.length} right bones, ${unlike.length} unlike the left ones: ${JSON.stringify(unlike)}`)

  for (const { name } of BODIES) {
    const own = found.filter(({ body }) => body === name)
    const most = farthest(own)
    console.log(`- **${name}**: ${own.filter(isOut).length} of ${own.length} bones come out, ${own.filter(one => isOut(one) && !one.open).length} of them only into the mouth, a nostril or an eye socket; the farthest ${mm(most.reach, DIGITS)} (${map.get(most.file).name.toLowerCase()})`)
  }
  const bones = Object.values(Object.groupBy(found.filter(({ file }) => !map.get(file).mirror_of), ({ file }) => file))
  for (const [part, joints] of Object.entries(PARTS)) {
    const here = bones.filter(([{ joint }]) => joints.test(joint)).map(all => ({ all, title: `${map.get(all[0].file).name.replace(/\bleft /i, '').toLowerCase()} (${all[0].file})` }))
      .toSorted((one, other) => farthest(other.all).reach - farthest(one.all).reach)
    const [out, kept] = [true, false].map(wanted => here.filter(({ all }) => all.some(isOut) === wanted))
    console.log(`- **${part}**: ${out.length} of ${here.length} come out in some body, left and right counted once`)
    for (const { all, title } of out) console.log(lineOf(title, all))
    if (kept.length) console.log(`  - **Inside in all bodies**, with the least room: ${kept.map(({ all, title }) => `${title} ${mm(-farthest(all).reach, DIGITS)} ${farthest(all).way}, ${farthest(all).body}`).join('; ')}`)
  }
}

await runCases(BODIES, OUT, run)
if (!process.argv[2]) printFit(BODIES.flatMap(({ name }) => readJson(`${OUT}/${name}.json`)))
