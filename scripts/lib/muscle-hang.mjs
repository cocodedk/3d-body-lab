// Hangs the muscles of assets/muscles-map.json on the fitted bones of a body.
import { bind } from './muscle-bind.mjs'
import { summed, weighted } from './muscle-move.mjs'

/** The bones a head can follow: those it starts and ends on, and those of the joints it crosses. Where it has no bone at an end, that end is where the other heads of the muscle have theirs. */
function bonesOf({ from, to, muscle }, fitted) {
  const namesOf = (own, side) => (own.length ? own : muscle.heads.flatMap(head => head[side])).map(({ bone }) => bone)
  const [starts, ends] = [namesOf(from, 'from'), namesOf(to, 'to')]
  const near = fitted.filter(({ name, follows }) => starts.includes(name) || ends.includes(name) || muscle.crosses.includes(follows))
  const placesOf = names => near.flatMap(({ name }, i) => (names.includes(name) ? [i] : []))
  return { near, starts: placesOf(starts), ends: placesOf(ends) }
}

/** A mesh of a head with the bones `near` it and how each of its points follows them. It is the same for all bodies. */
export function hang(head, mesh, { fitted, meshes }) {
  const { near, starts, ends } = bonesOf(head, fitted)
  return { ...mesh, near, bound: bind(mesh.points, near.map(({ file }) => meshes.get(file)), starts, ends, mesh.along) }
}

/** The head in a body at rest, for `muscle`. `moves` are those of its fitted bones, and `jointFor` gives the joint of a bone. */
export const inBody = ({ points, triangles, near, bound }, moves, jointFor) => ({
  triangles,
  along: bound.map(({ along }) => along),
  joints: bound.map(({ pulls }) => summed(pulls.map(([bone, share]) => [jointFor(near[bone]), share]))),
  points: points.map((point, i) => weighted(bound[i].pulls, bone => moves.get(near[bone].file)(point))),
})
