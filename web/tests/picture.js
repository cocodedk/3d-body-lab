// Where things of the world show in the picture, so that a real pointer can take hold of them.
import { PerspectiveCamera, Vector3 } from 'three'
import { call } from '../../scripts/lib/webmcp.mjs'
import { FOV_DEGREES } from '../src/viewport.ts'
import { arcOf, rangeOf, skin } from './studio.js'

/** The browser draws the thumb this wide, and it stays inside its slider. */
const THUMB_PIXELS = 16

/** Places in the world as places on the screen. */
export async function onScreen(page, places) {
  const { camera: { eye, target, aspect } } = await call(page, 'describe')
  const camera = new PerspectiveCamera(FOV_DEGREES, aspect, 0.01, 100)
  camera.position.fromArray(eye)
  camera.lookAt(new Vector3().fromArray(target))
  camera.updateMatrixWorld()
  const box = await page.locator('#view').boundingBox()
  return places.map(place => {
    const at = new Vector3().fromArray(place).project(camera)
    return [box.x + ((at.x + 1) / 2) * box.width, box.y + ((1 - at.y) / 2) * box.height]
  })
}

/** From the handle of a movement that stands at zero along `share` of its arc, in this many steps. */
export async function handlePath(page, { low, high, flipped }, share, steps) {
  await skin(page)
  const arc = await arcOf(page)
  const last = arc.length / 3 - 1
  // The arc goes from the lowest to the highest number of the core, which some movements show with the other sign.
  const at = along => {
    const place = (flipped ? 1 - along : along) * last
    const [i, part] = [Math.min(Math.floor(place), last - 1), place - Math.min(Math.floor(place), last - 1)]
    return [0, 1, 2].map(k => arc[i * 3 + k] * (1 - part) + arc[(i + 1) * 3 + k] * part)
  }
  const zero = -low / (high - low)
  return onScreen(page, Array.from({ length: steps + 1 }, (_, i) => at(zero + (share * i) / steps)))
}

/** Moves the mouse along places in the picture with the button down. */
export async function pull(page, path) {
  await page.mouse.move(...path[0])
  await page.mouse.down()
  for (const at of path.slice(1)) await page.mouse.move(...at)
  await page.mouse.up()
}

/** Where the thumb of a slider stands at each of these values. */
export async function thumbPath(slider, values) {
  await slider.scrollIntoViewIfNeeded()
  const { low, high } = await rangeOf(slider)
  const box = await slider.boundingBox()
  return values.map(value => [box.x + THUMB_PIXELS / 2 + ((value - low) / (high - low)) * (box.width - THUMB_PIXELS), box.y + box.height / 2])
}

export const travel = path => Math.hypot(path.at(-1)[0] - path[0][0], path.at(-1)[1] - path[0][1])
