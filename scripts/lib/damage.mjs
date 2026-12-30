// Damages files in ways that come back the same for the same seed.
import { withText } from './glb.mjs'

const VALUES = [-1, 0, 1, 0.5, 2 ** 31, 2 ** 53, 1e300, null, '', [], {}, true, [[[]]], 'a'.repeat(70000)]
/** How often bytes are damaged and not the text, and how often the way through a text goes on. */
const BYTES = 0.3
const DEEPER = 0.85

/** Numbers below 1 that look drawn by lot (mulberry32). */
export function drawn(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32
  }
}

const below = (draw, count) => Math.floor(draw() * count)
export const pick = (draw, list) => list[below(draw, list.length)]

/** Cuts the bytes somewhere, or changes, removes or adds a few. */
export function damageBytes(draw, bytes) {
  const [at, some] = [below(draw, bytes.length), 1 + below(draw, 8)]
  const other = Uint8Array.from({ length: some }, () => below(draw, 256))
  const [added, taken] = pick(draw, [[[], bytes.length], [other, some], [[], some], [other, 0]])
  return new Uint8Array(Buffer.concat([bytes.subarray(0, at), Uint8Array.from(added), bytes.subarray(at + taken)]))
}

/** A place somewhere in a JSON value: what holds it, and its key there. */
function spot(draw, part) {
  const key = pick(draw, Object.keys(part))
  const inner = part[key]
  return inner && typeof inner === 'object' && Object.keys(inner).length && draw() < DEEPER ? spot(draw, inner) : [part, key]
}

/** Changes one to three things anywhere in a JSON text: another value, or something that is gone or there twice. A number can
 * also become another that is as likely. */
export function damageText(draw, text) {
  const whole = JSON.parse(text)
  for (let n = 1 + below(draw, 3); n > 0; n--) {
    const [part, key] = spot(draw, whole)
    const how = draw()
    if (how < 0.2 && Array.isArray(part)) part.splice(key, 1)
    else if (how < 0.2) delete part[key]
    else if (how < 0.3 && Array.isArray(part)) part.push(part[key])
    else if (how < 0.6 && typeof part[key] === 'number') part[key] *= 2 * draw()
    else part[key] = pick(draw, VALUES)
  }
  return JSON.stringify(whole)
}

export const damageGlb = (draw, glb) => (draw() < BYTES ? damageBytes(draw, glb) : withText(glb, text => damageText(draw, text)))
