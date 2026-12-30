// How far two clouds of points are from each other, when nothing says which point belongs to which.
const PLACE = 3
const CELL_METRES = 0.004
/** The own cell first: it mostly holds the nearest point. */
const NEAR = [0, -1, 1]

const key = (x, y, z) => `${x},${y},${z}`
const cellOf = (points, i) => [0, 1, 2].map(axis => Math.floor(points[i + axis] / CELL_METRES))

function cells(points) {
  const all = new Map()
  for (let i = 0; i < points.length; i += PLACE) {
    const at = key(...cellOf(points, i))
    if (all.has(at)) all.get(at).push(i)
    else all.set(at, [i])
  }
  return all
}

function* around([x, y, z]) {
  for (const dx of NEAR) for (const dy of NEAR) for (const dz of NEAR) yield key(x + dx, y + dy, z + dz)
}

function oneWay(from, to, grid, counts) {
  let most = 0
  for (let i = 0; i < from.length; i += PLACE) {
    if (!counts(from[i], from[i + 1], from[i + 2])) continue
    const distance = j => Math.hypot(from[i] - to[j], from[i + 1] - to[j + 1], from[i + 2] - to[j + 2])
    let least = Infinity
    for (const cell of around(cellOf(from, i))) {
      for (const j of grid.get(cell) ?? []) least = Math.min(least, distance(j))
      if (least <= most) break
    }
    // Nothing within a cell: only then look at every point.
    if (least > CELL_METRES) for (let j = 0; j < to.length; j += PLACE) least = Math.min(least, distance(j))
    most = Math.max(most, least)
  }
  return most
}

/** The largest distance from a point of either to the nearest one of the other. `counts` tells which points are asked about. */
export const apart = (a, b, counts = () => true) => Math.max(oneWay(a, b, cells(b), counts), oneWay(b, a, cells(a), counts))
