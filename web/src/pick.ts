// Selecting a part by clicking the body. The core finds what shows under the pointer.
import type { Editor } from './editor'
import type { Viewport } from './viewport'
import { given, refuse, type Tool } from './webmcp'

/** A press that moves further than this turns the camera. */
const STILL_PIXELS = 5
/** Parts this close to the pointer count as under it, so a thin finger needs no exact click. */
const NEAR_PIXELS = 11
const DIRECTIONS = 8

export function clickBody(canvas: HTMLElement, viewport: Viewport, editor: Editor, select: (joint: string, others: string[]) => void): Tool {
  const around = Array.from({ length: DIRECTIONS }, (_, i) => (i * 2 * Math.PI) / DIRECTIONS)
  const places = [[0, 0], ...around.map(angle => [NEAR_PIXELS * Math.cos(angle), NEAR_PIXELS * Math.sin(angle)])]

  function pick(clientX: number, clientY: number) {
    const lines = places.flatMap(([x = 0, y = 0]) => {
      const { eye, toward } = viewport.ray(clientX + x, clientY + y)
      return [...eye, ...toward]
    })
    const [joint, ...others] = editor.pick(lines)
    if (joint) select(joint, others)
    return { selected: joint ?? null, also_here: others }
  }

  let pressed: PointerEvent | null = null
  canvas.addEventListener('pointerdown', event => { pressed = event })
  canvas.addEventListener('click', event => {
    if (pressed && Math.hypot(event.clientX - pressed.clientX, event.clientY - pressed.clientY) <= STILL_PIXELS) pick(event.clientX, event.clientY)
    pressed = null
  })

  const share = { type: 'number', minimum: 0, maximum: 1 }
  return {
    name: 'select_at',
    description: 'Selects the part of the body that shows at a place in the 3D view, given as shares of its width and height from the top left, and returns it with the other parts close to that place; null when nothing is there.',
    inputSchema: { type: 'object', properties: { across: share, down: share }, required: ['across', 'down'] },
    execute: async input => {
      const { across, down } = given(input)
      const isShare = (value: unknown): value is number => typeof value === 'number' && value >= 0 && value <= 1
      if (!isShare(across) || !isShare(down)) return refuse('Give across and down from 0 to 1.')
      const box = canvas.getBoundingClientRect()
      return { ok: true, ...pick(box.left + across * box.width, box.top + down * box.height) }
    },
  }
}
