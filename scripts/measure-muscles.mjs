// #163: how six muscles sit on the bones at rest and follow them in the five bodies, `nice -n 19 node scripts/measure-muscles.mjs [body]`.
// By hand, about half a minute. It needs build/bones-source/.
//
// For each muscle in each pose it tells the length and the cross-section against those at rest, how much of its volume it keeps, how
// far its surface is stretched, and how deep it goes into the bones it lies near. In the source some already lie a few millimetres in.
import { writeFileSync } from 'node:fs'
import { Box3, Vector3 } from 'three'
import { mm, readJson, runCases } from './lib/blender.mjs'
import { reduced } from './lib/bone-source.mjs'
import { fitTo, readMeshes, sourceBones } from './lib/fitted-bones.mjs'
import { hang, inBody } from './lib/muscle-hang.mjs'
import { movedBy, muscle } from './lib/muscle-move.mjs'
import { girdle, girdleOf } from './lib/shoulder-girdle.mjs'
import { skinField } from './lib/skin-field.mjs'
import { dragged, openStudio } from './lib/studio.mjs'

const OUT = 'build/muscles/moving'
const SIX = ['biceps brachii', 'deltoid', 'pectoralis major', 'trapezius', 'rectus femoris', 'sternocleidomastoid']
const MUSCLE_TRIANGLES = 9000
/** A movement, and the end of its range it goes to. */
const POSES = {
  rest: [], elbow: ['elbow-bend.L', 'high'], 'arm forward': ['shoulder-lift.L', 'high'], 'arm back': ['shoulder-lift.L', 'low'], 'arm aside': ['shoulder-side.L', 'low'],
  'thigh up': ['hip-lift.L', 'high'], 'thigh back': ['hip-lift.L', 'low'], knee: ['knee-bend.L', 'low'], 'head turned': ['neck-turn', 'high'], 'head aside': ['neck-side', 'high'],
}
/** The edges of a muscle are compared from this length on, and told without the most stretched ones. */
const LEAST_EDGE_METRES = 0.003
const MOST_EDGES = 0.98
const DIGITS = 1
const BODIES = openStudio([]).editor.bodies.map(({ id }, kind) => ({ name: id, kind }))

/** The heads of the six muscles, hung on the bones of the source, with fewer triangles. */
async function headsOn(source) {
  const heads = readJson('assets/muscles-map.json').muscles.filter(({ muscle: name }) => SIX.includes(name))
    .flatMap(one => one.heads.flatMap(head => head.files.map(file => ({ title: `${one.muscle}, ${head.name}`, file, from: head.from, to: head.to, muscle: one }))))
  const files = heads.map(({ file }) => file)
  const { meshes } = await reduced(files.map(file => ({ from: file })), readMeshes(files), MUSCLE_TRIANGLES)
  return heads.map(head => ({ title: head.title, ...hang(head, meshes.get(head.file), source) }))
}

async function run({ name: body, kind }) {
  const source = await sourceBones()
  const { meshes } = source
  const { editor, bodies: worn } = openStudio([kind])
  const fit = fitTo(source, editor, kind, worn[kind])
  const { moves } = fit
  const { setup, jointFor } = girdleOf(source, fit)
  const rest = Object.values(fit.joints)
  const withGirdle = girdle(setup)
  const muscles = (await headsOn(source)).map(({ title, near, ...hung }) => ({ title, near, ...inBody({ near, ...hung }, moves, jointFor) }))
  const follow = muscles.map(muscle)

  // A bone stays where it is at rest, and a place in a pose is brought back to it.
  const solid = new Map([...new Set(muscles.flatMap(({ near }) => near))].map(bone => {
    const points = meshes.get(bone.file).points.map(moves.get(bone.file))
    return [bone, { joint: jointFor(bone), box: new Box3().setFromPoints(points), field: skinField({ points, triangles: meshes.get(bone.file).triangles }) }]
  }))
  const depthIn = (bone, place, moved) => {
    const { joint, box, field } = solid.get(bone)
    const { turn, place: carry } = moved(joint)
    const back = place.clone().sub(carry(new Vector3())).applyQuaternion(turn.clone().invert())
    return box.containsPoint(back) ? -field(back).out : 0
  }

  const found = Object.entries(POSES).flatMap(([pose, [motion, end]]) => {
    const place = editor.motions.findIndex(({ id }) => id === motion)
    const degrees = motion ? dragged(editor, () => editor.bend(place, editor.motions[place][end].degrees, false)).value : 0
    const moved = withGirdle(movedBy(rest, editor.frames()))
    editor.resetPose()
    return muscles.map(({ title, near, points: before, triangles }, i) => {
      const { points, length, thick } = follow[i](moved)
      const edges = triangles.flatMap(([a, b, c]) => [[a, b], [b, c], [c, a]]).map(edge => [before, points].map(all => all[edge[0]].distanceTo(all[edge[1]])))
        .filter(([was]) => was >= LEAST_EDGE_METRES).map(([was, is]) => is / was).toSorted((a, b) => a - b)
      const inBone = Math.max(0, ...points.flatMap(point => near.map(bone => depthIn(bone, point, moved))))
      return { title, pose, degrees, length, thick, kept: length * thick, edge: edges[Math.floor(edges.length * MOST_EDGES)], inBone }
    })
  })
  writeFileSync(`${OUT}/${body}.json`, JSON.stringify({ setup, muscles: muscles.map(({ near: _near, ...one }) => one), found }))
  console.log(`- **${body}**`)
  for (const { title, pose, degrees, length, thick, kept, edge, inBone } of found) {
    if (pose === 'rest' || length.toFixed(2) !== '1.00') console.log(`  - ${title}, ${pose} ${Math.round(degrees)}°: length ${length.toFixed(2)}, cross-section ${thick.toFixed(2)}, volume ${kept.toFixed(2)}, edges up to ${edge.toFixed(2)}, ${mm(inBone, DIGITS)} in bone`)
  }
}

await runCases(BODIES, OUT, run)
