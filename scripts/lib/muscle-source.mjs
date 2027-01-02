// The meshes of all muscles in the space of the source: those it has, without loose specks and with fewer triangles, and those shaped by hand.
import { Triangle } from 'three'
import { readJson } from './blender.mjs'
import { evenly } from './bone-source.mjs'
import { readMeshes } from './fitted-bones.mjs'
import { volumeOf } from './muscle-move.mjs'
import { shapedByHand } from './muscles-by-hand.mjs'
import { pieces } from './stitch.mjs'

/** The edges of a muscle are about this long, so that it can bend, and none is longer than twice that. */
const EDGE_METRES = 0.012
/** A small muscle has at least this many triangles, or it is no longer round. */
const LEAST_TRIANGLES = 120
/** A piece of a mesh that holds less than this share of it is a speck. */
const SPECK = 0.01

/** A mesh without its specks. The muscles between the ribs and some of the hand are several pieces in one file, and keep them all. A piece that is inside out is a hollow in another one, and goes too. */
export function withoutSpecks({ points, triangles }) {
  const all = pieces(triangles).map(own => own.map(i => triangles[i]))
  const volumes = all.map(own => volumeOf(points, own))
  const whole = volumes.reduce((sum, one) => sum + Math.abs(one), 0)
  const kept = all.filter((_, i) => volumes[i] >= SPECK * whole).flat()
  const used = [...new Set(kept.flat())]
  const numberOf = new Map(used.map((point, i) => [point, i]))
  return { points: used.map(point => points[point]), triangles: kept.map(three => three.map(point => numberOf.get(point))) }
}

/** The mesh with every edge longer than `most` cut in two, as often as it takes. It keeps its shape and stays closed. A new point lies halfway `along` too, where that is known. */
export function finelyCut({ points, triangles, along }, most) {
  const all = [...points]
  const ways = along && [...along]
  const middles = new Map()
  /** The number of the point in the middle of a long edge, the same from both sides; undefined for a short one. */
  function middleOf(a, b) {
    if (all[a].distanceTo(all[b]) <= most) return undefined
    const key = `${Math.min(a, b)} ${Math.max(a, b)}`
    if (!middles.has(key)) {
      middles.set(key, all.push(all[a].clone().lerp(all[b], 0.5)) - 1)
      ways?.push((ways[a] + ways[b]) / 2)
    }
    return middles.get(key)
  }
  function cut([a, b, c]) {
    const [ab, bc, ca] = [middleOf(a, b), middleOf(b, c), middleOf(c, a)]
    const count = [ab, bc, ca].filter(one => one !== undefined).length
    if (!count) return [[a, b, c]]
    if (count === 3) return [[a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]].flatMap(cut)
    // Turned so that the first edge is long, and with two long ones the third is the short one.
    if (ab === undefined || (count === 2 && ca !== undefined)) return cut([b, c, a])
    return (count === 1 ? [[a, ab, c], [ab, b, c]] : [[ab, b, bc], [a, ab, bc], [a, bc, c]]).flatMap(cut)
  }
  const cutUp = triangles.flatMap(cut)
  return { points: all, triangles: cutUp, along: ways }
}

/** How many triangles with even sides cover a mesh. */
function countOf({ points, triangles }) {
  const area = triangles.reduce((sum, corners) => sum + new Triangle(...corners.map(i => points[i])).getArea(), 0)
  return Math.max(LEAST_TRIANGLES, Math.round(area / (Math.sqrt(3) / 4 * EDGE_METRES ** 2)))
}

/** Every head of every muscle with its `title`, its mesh and the `muscle` it is of. `source` are the bones. */
export async function muscleHeads({ fitted, meshes }) {
  const { muscles } = readJson('assets/muscles-map.json')
  const files = muscles.flatMap(({ heads }) => heads.flatMap(({ files: own }) => own))
  const clean = new Map([...readMeshes(files)].map(([file, mesh]) => [file, withoutSpecks(mesh)]))
  const small = await evenly(clean, countOf)
  const fileOf = new Map([...fitted.map(({ name, file }) => [name, file]), ...muscles.flatMap(({ muscle, heads }) => heads[0].files.slice(0, 1).map(file => [muscle, file]))])
  const byHand = shapedByHand(name => meshes.get(fileOf.get(name)) ?? small.get(fileOf.get(name)))
  return muscles.flatMap(muscle => muscle.heads.flatMap(({ name, files: own, from, to }) => {
    const shapes = own.length ? own.map(file => small.get(file)) : [byHand.get(muscle.muscle)]
    return shapes.map(mesh => ({ title: `${muscle.muscle}, ${name}`, muscle, from, to, mesh: finelyCut(mesh, 2 * EDGE_METRES) }))
  }))
}
