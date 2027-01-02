// #163: how six muscles sit on the bones at rest and follow them in the five bodies, `nice -n 19 node scripts/measure-muscles.mjs [body]`.
// By hand, about half a minute. It needs build/bones-source/.
//
// For each muscle in each pose it tells the length and the cross-section against those at rest, how much of its volume it keeps, how
// far its surface is stretched, and how deep it goes into the bones it lies near. In the source some already lie a few millimetres in.
import { writeFileSync } from 'node:fs'
import { Vector3 } from 'three'
import { mm, runCases } from './lib/blender.mjs'
import { fitTo, meshesIn, sourceBones } from './lib/fitted-bones.mjs'
import { atRest } from './lib/muscle-build.mjs'
import { hang } from './lib/muscle-hang.mjs'
import { movedBy, muscle } from './lib/muscle-move.mjs'
import { muscleHeads } from './lib/muscle-source.mjs'
import { girdle, girdleOf } from './lib/shoulder-girdle.mjs'
import { skinField } from './lib/skin-field.mjs'
import { solidOf } from './lib/solid.mjs'
import { dragged, openStudio, skinOf } from './lib/studio.mjs'

const OUT = 'build/muscles/moving'
const SIX = ['biceps brachii', 'deltoid', 'pectoralis major', 'trapezius', 'rectus femoris', 'sternocleidomastoid']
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

async function run({ name: body, kind }) {
  const source = await sourceBones()
  const { editor, bodies: worn } = openStudio([kind])
  const fit = fitTo(source, editor, kind, worn[kind])
  const { setup, jointFor } = girdleOf(source, fit)
  const rest = Object.values(fit.joints)
  const withGirdle = girdle(setup)
  const field = skinField(skinOf(editor, worn[kind].corners))
  const heads = (await muscleHeads(source)).filter(({ muscle: { muscle: name } }) => SIX.includes(name)).map(head => ({ ...head, ...hang(head, head.mesh, source) }))
  const muscles = heads.map(head => ({ ...atRest(head, body, { moves: fit.moves, jointFor, field }), near: head.near }))
  const follow = muscles.map(muscle)

  // A bone stays where it is at rest, and a place in a pose is brought back to it.
  const meshes = meshesIn(source, fit)
  function depthIn(bone, place, moved) {
    const { turn, place: carry } = moved(jointFor(bone))
    return solidOf(meshes.get(bone.file)).deep(place.clone().sub(carry(new Vector3())).applyQuaternion(turn.clone().invert()))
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
  writeFileSync(`${OUT}/${body}.json`, JSON.stringify({ setup, found }))
  console.log(`- **${body}**`)
  for (const { title, pose, degrees, length, thick, kept, edge, inBone } of found) {
    if (pose === 'rest' || length.toFixed(2) !== '1.00') console.log(`  - ${title}, ${pose} ${Math.round(degrees)}°: length ${length.toFixed(2)}, cross-section ${thick.toFixed(2)}, volume ${kept.toFixed(2)}, edges up to ${edge.toFixed(2)}, ${mm(inBone, DIGITS)} in bone`)
  }
}

await runCases(BODIES, OUT, run)
