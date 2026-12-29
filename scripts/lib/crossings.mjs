// Finds where triangles go through each other. Points are lists of three metres, triangles lists of three point numbers.
import * as THREE from 'three'
import { vector } from './stand-body.mjs'

const CELL_METRES = 0.01
const TOUCH_METRES = 1e-7
const AXES = [0, 1, 2]

export const triangleOf = (points, triangle) => new THREE.Triangle(...triangle.map(i => vector(points[i])))
export const facing = (points, triangle) => triangleOf(points, triangle).getNormal(new THREE.Vector3())

/** The cells of a grid that the box around a triangle reaches into. */
function cells(places) {
  const [low, high] = [Math.min, Math.max].map(end => AXES.map(axis => Math.floor(end(...places.map(place => place[axis])) / CELL_METRES)))
  const found = []
  for (let x = low[0]; x <= high[0]; x++) for (let y = low[1]; y <= high[1]; y++) for (let z = low[2]; z <= high[2]; z++) found.push(`${x},${y},${z}`)
  return found
}

/** Whether the line piece from p to q goes through the inside of a triangle. */
function pierced([a, b, c], p, q) {
  const facing = THREE.Triangle.getNormal(a, b, c, new THREE.Vector3())
  const [above, below] = [p, q].map(end => facing.dot(end.clone().sub(a)))
  if (Math.abs(above) <= TOUCH_METRES || Math.abs(below) <= TOUCH_METRES || above > 0 === below > 0) return false
  const at = p.clone().lerp(q, above / (above - below))
  return [[a, b], [b, c], [c, a]].every(([start, end]) => facing.clone().cross(end.clone().sub(start)).normalize().dot(at.clone().sub(start)) > TOUCH_METRES)
}

const pierces = (one, other) => AXES.some(i => pierced(one, other[i], other[(i + 1) % 3]))

/** Every pair of triangles that cross, as two places in the list. Neighbours count too: an edge that only starts on a corner they share is no crossing. */
export function crossings(points, triangles) {
  const grid = new Map()
  const pairs = []
  const corners = triangles.map(triangle => triangle.map(i => vector(points[i])))
  const boxes = corners.map(places => new THREE.Box3().setFromPoints(places))
  triangles.forEach((triangle, i) => {
    const seen = new Set()
    for (const cell of cells(triangle.map(point => points[point]))) {
      const here = grid.get(cell) ?? []
      for (const j of here) {
        if (seen.has(j)) continue
        seen.add(j)
        if (boxes[i].intersectsBox(boxes[j]) && (pierces(corners[i], corners[j]) || pierces(corners[j], corners[i]))) pairs.push([i, j])
      }
      here.push(i)
      grid.set(cell, here)
    }
  })
  return pairs
}
