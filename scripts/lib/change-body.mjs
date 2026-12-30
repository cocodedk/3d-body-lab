// What a body with more or less mass or muscle looks like: how far each point goes from where it stands in the body as made.
import { towardNeighbours } from './stitch.mjs'
import { untangle } from './untangle.mjs'

/** Neighbours share a sharp change this many times, so that it leaves next to no folds. More would take the shape out of it. */
const EVENINGS = 4

/** Where the points are once each has gone its way. */
export const movedBy = (places, moves) => places.map((place, i) => place.map((value, axis) => value + moves[i][axis]))
/** How far each point goes from one list of places to the other. */
export const movesBetween = (from, to) => to.map((place, i) => place.map((value, axis) => value - from[i][axis]))

/** Evens out a change of the body and keeps its skin from crossing at the end. `places` are the points as they stand. */
export function settled(places, triangles, moves) {
  const smoothed = towardNeighbours(triangles)
  let evened = moves
  for (let round = 0; round < EVENINGS; round++) evened = evened.map((_move, i) => smoothed(evened, i))
  const there = movedBy(places, evened)
  untangle(there, triangles, places)
  return movesBetween(places, there)
}
