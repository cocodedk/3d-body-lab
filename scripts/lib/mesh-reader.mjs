// Reads the parts of the MakeHuman OBJ file we use: the points, and the four-cornered faces of each named group.
export function readMesh(text) {
  const points = []
  const groups = {}
  let group
  for (const line of text.split('\n')) {
    const [kind, ...rest] = line.trim().split(/\s+/)
    if (kind === 'v') points.push(rest.map(Number))
    else if (kind === 'g') group = groups[rest[0]] ??= []
    else if (kind === 'f') group.push(rest.map(corner => parseInt(corner) - 1))
  }
  /** The middle of a group. A joint is marked by a small cube around it. */
  const middle = name => {
    const used = [...new Set(groups[name].flat())]
    return [0, 1, 2].map(axis => used.reduce((sum, i) => sum + points[i][axis], 0) / used.length)
  }
  return { points, groups, middle }
}
