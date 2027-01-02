// Closes the gap between two pieces of skin with a band of triangles, so they become one closed surface.
export const distance = (a, b) => Math.hypot(...a.map((value, axis) => value - b[axis]))

export const mean = (list, axis) => list.reduce((sum, point) => sum + point[axis], 0) / list.length
export const middleOf = list => [0, 1, 2].map(axis => mean(list, axis))

/** Every edge of every face as [start, end], in the direction its face goes around. */
export const edgesOf = faces => faces.flatMap(face => face.map((start, i) => [start, face[(i + 1) % face.length]]))

/** Gives, for values by point number, the one halfway between a point's own and the middle of its neighbours'. */
export function towardNeighbours(triangles) {
  const beside = Map.groupBy(edgesOf(triangles), ([start]) => start)
  return (values, point) => middleOf([values[point], middleOf(beside.get(point).map(([, next]) => values[next]))])
}

/** The faces that hang together by their corners, piece by piece, as places in the list. */
export function pieces(faces) {
  const around = Map.groupBy(faces.flatMap((face, i) => face.map(corner => [corner, i])), ([corner]) => corner)
  const left = new Set(faces.keys())
  const found = []
  for (const first of faces.keys()) {
    if (!left.delete(first)) continue
    const piece = [first]
    for (const i of piece) for (const corner of faces[i]) for (const [, next] of around.get(corner)) if (left.delete(next)) piece.push(next)
    found.push(piece)
  }
  return found
}

/** The points around each opening, in the order of its faces: the edges that only one face uses. */
export function openings(faces) {
  const edges = edgesOf(faces)
  const known = new Set(edges.map(String))
  const next = new Map(edges.filter(([start, end]) => !known.has(String([end, start]))))
  const found = []
  while (next.size) {
    const ring = []
    for (let at = next.keys().next().value; next.has(at);) {
      ring.push(at)
      const to = next.get(at)
      next.delete(at)
      at = to
    }
    found.push(ring)
  }
  return found
}

/**
 * The bands for all seams, each a pair of openings. A seam on the right gets the mirror of the band on the left, because a
 * walk around it the other way would cut it into other triangles.
 */
export function bands(seams, placeOf) {
  const sideOf = ([edge]) => Math.sign(Math.round(mean(edge.map(placeOf), 0)))
  const right = seams.filter(seam => sideOf(seam) < 0).flat(2)
  const mirrored = point => {
    const [x, y, z] = placeOf(point)
    const off = other => distance(placeOf(other), [-x, y, z])
    return right.reduce((best, other) => (off(other) < off(best) ? other : best))
  }
  return seams.filter(seam => sideOf(seam) >= 0).flatMap(seam => {
    const band = stitch(...seam, placeOf)
    return sideOf(seam) ? [...band, ...band.map(triangle => triangle.map(mirrored).toReversed())] : band
  })
}

/** The band from one opening to the one across from it. Seen from outside they run opposite ways. */
function stitch(one, across, placeOf) {
  const gap = (a, b) => distance(placeOf(a), placeOf(b))
  const first = one[0]
  const start = across.reduce((best, point, i) => (gap(first, point) < gap(first, across[best]) ? i : best), 0)
  const other = across.map((_, i) => across[(start - i + across.length) % across.length])
  const band = []
  let [i, j] = [0, 0]
  while (i < one.length || j < other.length) {
    const [a, b] = [one[i % one.length], other[j % other.length]]
    const [nextA, nextB] = [one[(i + 1) % one.length], other[(j + 1) % other.length]]
    if (j === other.length || (i < one.length && gap(nextA, b) <= gap(a, nextB))) { band.push([nextA, a, b]); i++ }
    else { band.push([b, nextB, a]); j++ }
  }
  return band
}
