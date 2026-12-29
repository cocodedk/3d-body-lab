// Pushes skin apart where it goes through itself after the fit, such as a small toe pressed into the next one.
import * as THREE from 'three'
import { crossings, triangleOf } from './crossings.mjs'
import { distance } from './stitch.mjs'

const MOST_ROUNDS = 200
const PUSH_METRES = 0.0002
/** Skin this near to a crossing moves along with it, less with every round of neighbours. */
const SPREADS = 4
const REACH_METRES = 0.03

const facing = (points, triangle) => triangleOf(points, triangle).getNormal(new THREE.Vector3())
const middle = (points, triangle) => triangleOf(points, triangle).getMidpoint(new THREE.Vector3())

/**
 * Changes `points` in place until nothing crosses. `before` holds the same points as they were before the fit, when next
 * to nothing crossed: it tells on which side of each other two pieces belong.
 */
export function untangle(points, triangles, before) {
  let near = triangles
  for (let round = 0; round < MOST_ROUNDS; round++) {
    const pairs = crossings(points, near)
    if (!pairs.length) {
      if (near === triangles) return
      near = triangles
      continue
    }
    const pushes = new Map()
    for (const [i, j] of pairs) for (const [one, other] of [[near[i], near[j]], [near[j], near[i]]]) {
      const side = Math.sign(middle(before, one).sub(middle(before, other)).dot(facing(before, other)))
      const push = facing(points, other).multiplyScalar(side)
      for (const point of one) pushes.set(point, (pushes.get(point) ?? new THREE.Vector3()).add(push))
    }
    const crossed = [...pushes.keys()].map(point => points[point])
    const reached = new Set(points.keys().filter(point => crossed.some(place => distance(place, points[point]) < REACH_METRES)))
    near = triangles.filter(triangle => triangle.some(point => reached.has(point)))
    move(points, near, pushes)
  }
  throw Error(`Skin still crosses itself in ${crossings(points, triangles).length} places`)
}

function move(points, near, pushes) {
  const moves = new Map([...pushes].map(([point, push]) => [point, push.normalize()]))
  for (let spread = 0; spread < SPREADS; spread++) {
    const sums = new Map()
    for (const triangle of near) for (const point of triangle) for (const other of triangle) {
      const sum = sums.get(point) ?? sums.set(point, { total: new THREE.Vector3(), count: 0 }).get(point)
      sum.total.add(moves.get(other) ?? new THREE.Vector3())
      sum.count++
    }
    for (const [point, { total, count }] of sums) if (!pushes.has(point)) moves.set(point, total.divideScalar(count))
  }
  for (const [point, way] of moves) way.toArray().forEach((value, axis) => { points[point][axis] += value * PUSH_METRES })
}
