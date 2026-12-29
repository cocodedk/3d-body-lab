// A round eye: a ball whose front carries the pupil and the iris. A ball keeps its distance to the lids however it turns.
const AROUND = 24
/** Degrees from the line of sight to each ring of points, and the part of the eye that ends there. */
const RINGS = [[10, 'pupil'], [19, 'iris'], [29, 'iris'], [42, 'white'], [56, 'white'], [72, 'white'], [90, 'white'], [108, 'white'], [126, 'white'], [144, 'white'], [162, 'white']]
export const EYE_PARTS = ['white', 'iris', 'pupil']

/** Points of a ball of this radius around `centre`, looking along +Z, and the triangles of each part, front side out. */
export function globe(centre, radius) {
  const on = (down, around) => {
    const [tilt, turn] = [down, around].map(degrees => (degrees * Math.PI) / 180)
    return [centre[0] + radius * Math.sin(tilt) * Math.cos(turn), centre[1] + radius * Math.sin(tilt) * Math.sin(turn), centre[2] + radius * Math.cos(tilt)]
  }
  const points = [on(0, 0), ...RINGS.flatMap(([down]) => Array.from({ length: AROUND }, (_, i) => on(down, (i * 360) / AROUND))), on(180, 0)]
  const at = (ring, i) => 1 + ring * AROUND + (i % AROUND)
  const parts = Object.fromEntries(EYE_PARTS.map(part => [part, []]))
  for (let i = 0; i < AROUND; i++) {
    parts.pupil.push([0, at(0, i), at(0, i + 1)])
    RINGS.slice(1).forEach(([, part], ring) => parts[part].push([at(ring, i), at(ring + 1, i), at(ring + 1, i + 1)], [at(ring, i), at(ring + 1, i + 1), at(ring, i + 1)]))
    parts.white.push([at(RINGS.length - 1, i), points.length - 1, at(RINGS.length - 1, i + 1)])
  }
  return { points, parts }
}
