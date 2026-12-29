// Switches what is drawn around the body. None of them touches the body, its history or its file.
import type { Core } from './core'
import type { Figure } from './figure'
import type { Viewport } from './viewport'
import { given, refuse, type Tool } from './webmcp'
import { speedText } from './words'

export const PARTS = ['floor', 'skeleton', 'speed'] as const
type Part = (typeof PARTS)[number]

const RECENT_PICTURES = 60
/** Pictures are drawn only when something moves; a longer gap in a drag is a hand at rest, not a slow picture. */
const REST_MILLISECONDS = 100

const isPart = (value: unknown): value is Part => PARTS.some(part => part === value)

export function makeDisplay(viewport: Viewport, figure: Figure, core: Core, readout: HTMLElement) {
  const shown: Record<Part, boolean> = { floor: true, skeleton: true, speed: false }
  const buttons = [...document.querySelectorAll<HTMLButtonElement>('[data-show]')]
  let gaps: number[] = []
  let last = 0
  let dragging = false

  function show(part: Part, on: boolean) {
    shown[part] = on
    viewport.floor.visible = shown.floor
    figure.skeleton.visible = shown.skeleton
    readout.hidden = !shown.speed
    for (const button of buttons) button.ariaPressed = String(shown[button.dataset.show as Part])
    viewport.draw()
  }

  viewport.onDraw(() => {
    const now = performance.now()
    if (dragging && now - last < REST_MILLISECONDS) gaps = [...gaps, now - last].slice(-RECENT_PICTURES)
    last = now
    if (shown.speed) readout.textContent = speedText(core.timeFrames(gaps))
  })
  addEventListener('pointerdown', () => { dragging = true; last = 0 }, true)
  for (const end of ['pointerup', 'pointercancel']) addEventListener(end, () => { dragging = false }, true)
  for (const button of buttons) {
    button.addEventListener('click', () => isPart(button.dataset.show) && show(button.dataset.show, !shown[button.dataset.show]))
  }
  show('floor', true)

  const tool: Tool = {
    name: 'set_display',
    description: 'Shows or hides the floor, the skeleton or the speed readout, and returns what is shown.',
    inputSchema: {
      type: 'object',
      properties: { part: { type: 'string', enum: PARTS }, on: { type: 'boolean' } },
      required: ['part', 'on'],
    },
    execute: async input => {
      const { part, on } = given(input)
      if (!isPart(part)) return refuse('Unknown part.', { parts: PARTS })
      if (typeof on !== 'boolean') return refuse('Give on as true or false.')
      show(part, on)
      return { ok: true, shown }
    },
  }
  return { shown, tool }
}
