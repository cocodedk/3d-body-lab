// Reads the parts of the MakeHuman OBJ file we use: the points, and the four-cornered faces of each named group.
// `textures` has the same faces, with the numbers of their places in the texture.
export function readMesh(text) {
  const points = []
  const [groups, textures] = [{}, {}]
  let name
  for (const line of text.split('\n')) {
    const [kind, ...rest] = line.trim().split(/\s+/)
    if (kind === 'v') points.push(rest.map(Number))
    else if (kind === 'g') { name = rest[0]; groups[name] ??= []; textures[name] ??= [] }
    else if (kind === 'f') {
      const corners = rest.map(corner => corner.split('/').map(number => number - 1))
      groups[name].push(corners.map(([point]) => point))
      textures[name].push(corners.map(([, texture]) => texture))
    }
  }
  /** The middle of a group. A joint is marked by a small cube around it. */
  const middle = marker => {
    const used = [...new Set(groups[marker].flat())]
    return [0, 1, 2].map(axis => used.reduce((sum, i) => sum + points[i][axis], 0) / used.length)
  }
  return { points, groups, textures, middle }
}

/** Moves the points by the average of some shape files. A line of one is a point's number and how far it moves. */
export function reshape({ points }, shapes) {
  for (const text of shapes) for (const line of text.split('\n')) {
    if (!line.trim() || line.startsWith('#')) continue
    const [point, ...move] = line.trim().split(/\s+/).map(Number)
    move.forEach((value, axis) => { points[point][axis] += value / shapes.length })
  }
}
