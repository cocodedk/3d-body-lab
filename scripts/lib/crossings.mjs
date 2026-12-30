// Finds where triangles go through each other. Points are lists of three metres, triangles lists of three point numbers.
import * as THREE from 'three'
import { vector } from './stand-body.mjs'

const CELL_METRES = 0.01
const TOUCH_METRES = 1e-7
const AXES = [0, 1, 2]
/** Along each axis: 20 metres. */
const MOST_CELLS = 2000

export const triangleOf = (points, triangle) => new THREE.Triangle(...triangle.map(i => vector(points[i])))
export const facing = (points, triangle) => triangleOf(points, triangle).getNormal(new THREE.Vector3())

/** The cells of a grid that a box reaches into, a number each. */
function* cells({ min, max }) {
  const [low, high] = [min, max].map(end => AXES.map(axis => Math.floor(end.getComponent(axis) / CELL_METRES) + MOST_CELLS / 2))
  for (let x = low[0]; x <= high[0]; x++) for (let y = low[1]; y <= high[1]; y++) for (let z = low[2]; z <= high[2]; z++) yield (x * MOST_CELLS + y) * MOST_CELLS + z
}

/** Whether an edge of `other` goes through the inside of a triangle with this normal. */
function pierces(corners, normal, other, touch) {
  const away = other.map(point => normal.dot(point) - normal.dot(corners[0]))
  return AXES.some(i => {
    const [above, below] = [away[i], away[(i + 1) % 3]]
    if (Math.abs(above) <= touch || Math.abs(below) <= touch || above > 0 === below > 0) return false
    const at = other[i].clone().lerp(other[(i + 1) % 3], above / (above - below))
    return AXES.every(k => normal.clone().cross(corners[(k + 1) % 3].clone().sub(corners[k])).normalize().dot(at.clone().sub(corners[k])) > touch)
  })
}

/** Every pair of triangles that cross, as two places in the list. Neighbours count too: an edge that only starts on a corner they share is no crossing.
 * What goes no deeper than `touch` metres only touches. */
export function crossings(points, triangles, touch = TOUCH_METRES) {
  const grid = new Map()
  const pairs = []
  const corners = triangles.map(triangle => triangle.map(i => vector(points[i])))
  const boxes = corners.map(places => new THREE.Box3().setFromPoints(places))
  const normals = corners.map(places => THREE.Triangle.getNormal(...places, new THREE.Vector3()))
  /** The last triangle that each one was compared with. */
  const seen = new Int32Array(triangles.length).fill(-1)
  triangles.forEach((_, i) => {
    for (const cell of cells(boxes[i])) {
      const here = grid.get(cell)
      if (!here) { grid.set(cell, [i]); continue }
      for (const j of here) {
        if (seen[j] === i) continue
        seen[j] = i
        if (boxes[i].intersectsBox(boxes[j]) && (pierces(corners[i], normals[i], corners[j], touch) || pierces(corners[j], normals[j], corners[i], touch))) pairs.push([i, j])
      }
      here.push(i)
    }
  })
  return pairs
}
