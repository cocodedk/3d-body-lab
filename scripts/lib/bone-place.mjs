// How a piece of the source skeleton is taken to its place in a body: by a box around it in the source and the same box in the body.
import { Matrix4, Vector3 } from 'three'

const box = (origin, edges) => new Matrix4().makeBasis(...edges).setPosition(origin)
const between = (from, to) => to.clone().sub(from)
const across = (one, other) => new Vector3().crossVectors(one, other).normalize()

/** A box along a line, turned about it as `side` points. It is so thick that way, and so deep across it. */
export function alongLine([from, to], side, thick = 1, deep = thick) {
  const along = between(from, to)
  const third = across(along, side)
  return box(from, [across(third, along).multiplyScalar(thick), along, third.multiplyScalar(deep)])
}

/** A box along a line that stays level: what is in it is not turned with the line but pushed over, each height as far as the line is there. */
export function levelAlong([from, to], thick = 1) {
  return box(from, [new Vector3(thick, 0, 0), between(from, to), new Vector3(0, 0, thick)])
}

/** A box on the triangle of three places, this thick. */
export function onTriangle([a, b, c], thick = 1) {
  const edges = [between(a, b), between(a, c)]
  return box(a, [...edges, across(...edges).multiplyScalar(thick)])
}

/** What takes the one box to the other, and all that is in it along. */
export const carry = (from, to) => to.clone().multiply(from.clone().invert())

/** What takes a piece that stands upright between two mirrored places to the same two in the body. It is not turned. It gets its width
 * and depth from the way between the two, and its height from that of a third place over them. */
export function upright([a, b, c], [toA, toB, toC]) {
  const [middle, toMiddle] = [a.clone().lerp(b, 0.5), toA.clone().lerp(toB, 0.5)]
  const wide = toA.distanceTo(toB) / a.distanceTo(b)
  const size = new Vector3(wide, (toC.y - toMiddle.y) / (c.y - middle.y), wide)
  return new Matrix4().makeScale(...size).setPosition(toMiddle.sub(middle.multiply(size)))
}

/** The chin is the lowest place in front: this near to the middle, and not farther behind the eyes than this. Under it is this much flesh. */
const CHIN = { beside: 0.015, behind: 0.02, flesh: 0.01 }
/** A head is as wide as it is above its ears: over this share of the way from the eyes to its top. */
const ABOVE_EARS = 0.35

/** How far a head reaches from the middle between its eyes: to the side, down to the chin over the `neck`, up to its `top`, and where
 * its back and the front of its forehead are from there. */
function reaches(points, eye, top, neck) {
  const above = points.filter(({ y }) => y > eye.y)
  const front = points.filter(({ x, y, z }) => Math.abs(x) < CHIN.beside && z > eye.z - CHIN.behind && y < eye.y && y > neck)
  const depths = above.map(({ z }) => z - eye.z)
  return {
    side: Math.max(...above.filter(({ y }) => y > eye.y + ABOVE_EARS * (top - eye.y)).map(({ x }) => Math.abs(x))),
    down: eye.y - Math.min(...front.map(({ y }) => y)),
    back: Math.min(...depths),
    up: top - eye.y,
    front: Math.max(...depths),
  }
}

/**
 * Gives what takes a point of the skull into a head: as high over the eyes, as long down to the chin, as deep from the forehead to the back
 * and as wide as the head is, less the `flesh` around it. So it is not turned, but it does not keep its shape, and the eyes of the head
 * lie before or behind its hollows. Both the skull and the head are their points, the two eyes, the top and the height of the neck.
 */
export function intoHead(skull, head, flesh) {
  const [from, to] = [skull, head].map(({ points, eyes: [left, right], top, neck }) => {
    const eye = left.clone().lerp(right, 0.5)
    return { eye, reach: reaches(points, eye, top, neck) }
  })
  const wide = (to.reach.side - flesh) / from.reach.side
  const down = (to.reach.down - CHIN.flesh) / from.reach.down
  const up = (to.reach.up - flesh) / from.reach.up
  const [skullBack, headBack] = [from.reach.back, to.reach.back]
  const deep = (to.reach.front - headBack - 2 * flesh) / (from.reach.front - skullBack)
  return point => {
    const { x, y, z } = point.clone().sub(from.eye)
    return new Vector3(x * wide, y * (y > 0 ? up : down), headBack + flesh + (z - skullBack) * deep).add(to.eye)
  }
}
