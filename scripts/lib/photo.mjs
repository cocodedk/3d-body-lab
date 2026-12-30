// What a camera has to see: which material is at each pixel, worked out here and not by the program that made the picture. And
// a reader for that picture.
import { inflateSync } from 'node:zlib'
import { PerspectiveCamera, Vector3 } from 'three'

const COLOURS = 3
/** A PNG file has eight bytes of its own, then pieces: a length, a kind, that many bytes and a sum. The first piece is the head. */
const [FIRST_PIECE, NUMBER_BYTES, KIND_BYTES, SUM_BYTES] = [8, 4, 4, 4]
const [WIDTH_AT, HEIGHT_AT, COLOUR_KIND_AT] = [16, 20, 25]
const WITH_ALPHA = 6
const [LEFT, UP, MIDDLE, PAETH] = [1, 2, 3, 4]

/** The number of the material at each pixel, 0 where there is none. `parts` have points, triangles and a material from 1 on. */
export function seen({ eye, target, fov }, [width, height], parts) {
  const camera = new PerspectiveCamera(fov, width / height, 0.1, 100)
  camera.position.set(...eye)
  camera.lookAt(...target)
  camera.updateMatrixWorld()
  const nearest = new Float64Array(width * height).fill(Infinity)
  const materials = new Uint8Array(width * height)
  for (const { points, triangles, material } of parts) {
    const screen = []
    for (let i = 0; i < points.length; i += 3) {
      const { x, y, z } = new Vector3(points[i], points[i + 1], points[i + 2]).project(camera)
      screen.push([(x + 1) / 2 * width, (1 - y) / 2 * height, z])
    }
    for (let i = 0; i < triangles.length; i += 3) {
      const [a, b, c] = [screen[triangles[i]], screen[triangles[i + 1]], screen[triangles[i + 2]]]
      const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
      if (!area) continue
      const across = [a[0], b[0], c[0]], down = [a[1], b[1], c[1]]
      for (let y = Math.max(0, Math.ceil(Math.min(...down) - 0.5)); y < Math.min(height, Math.max(...down) + 0.5); y++) {
        for (let x = Math.max(0, Math.ceil(Math.min(...across) - 0.5)); x < Math.min(width, Math.max(...across) + 0.5); x++) {
          const [px, py] = [x + 0.5, y + 0.5]
          const v = ((px - a[0]) * (c[1] - a[1]) - (py - a[1]) * (c[0] - a[0])) / area
          const w = ((b[0] - a[0]) * (py - a[1]) - (b[1] - a[1]) * (px - a[0])) / area
          if (v < 0 || w < 0 || v + w > 1) continue
          const z = a[2] + v * (b[2] - a[2]) + w * (c[2] - a[2])
          const at = y * width + x
          if (z < nearest[at]) [nearest[at], materials[at]] = [z, material]
        }
      }
    }
  }
  return materials
}

const linear = value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4

/** What Paeth's rule guesses for a byte from the ones to its left, above it and between them. */
function paeth(left, up, corner) {
  const guess = left + up - corner
  const [l, u, c] = [Math.abs(guess - left), Math.abs(guess - up), Math.abs(guess - corner)]
  if (l <= u && l <= c) return left
  return u <= c ? up : corner
}

/** The pixels of a PNG file with 8 bits a colour: `key` is one number for the colour of a pixel, `light` its linear light. */
export function readPng(file) {
  const [width, height] = [file.readUInt32BE(WIDTH_AT), file.readUInt32BE(HEIGHT_AT)]
  const channels = file[COLOUR_KIND_AT] === WITH_ALPHA ? COLOURS + 1 : COLOURS
  const pieces = []
  for (let at = FIRST_PIECE; at < file.length;) {
    const [length, kindAt] = [file.readUInt32BE(at), at + NUMBER_BYTES]
    const from = kindAt + KIND_BYTES
    if (file.toString('latin1', kindAt, from) === 'IDAT') pieces.push(file.subarray(from, from + length))
    at = from + length + SUM_BYTES
  }
  const raw = inflateSync(Buffer.concat(pieces))
  const line = width * channels
  const bytes = new Uint8Array(line * height)
  for (let y = 0; y < height; y++) {
    const [start, from] = [y * line, y * (line + 1) + 1]
    const rule = raw[from - 1]
    for (let x = 0; x < line; x++) {
      const left = x < channels ? 0 : bytes[start + x - channels]
      const up = y ? bytes[start + x - line] : 0
      let guess = 0
      if (rule === LEFT) guess = left
      else if (rule === UP) guess = up
      else if (rule === MIDDLE) guess = (left + up) >> 1
      else if (rule === PAETH) guess = paeth(left, up, y && x >= channels ? bytes[start + x - line - channels] : 0)
      bytes[start + x] = raw[from + x] + guess
    }
  }
  const key = at => (bytes[at * channels] << 16) | (bytes[at * channels + 1] << 8) | bytes[at * channels + 2]
  const light = at => [0, 1, 2].map(k => linear(bytes[at * channels + k] / 255))
  return { width, height, key, light }
}
