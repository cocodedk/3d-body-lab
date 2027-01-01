// Switches what is drawn around the body. None of them touches the body, its history or its file.
import type { Core } from './core'
import type { Figure } from './figure'
import type { Viewport } from './viewport'
import { given, refuse, type Tool } from './webmcp'
import { speedText } from './words'

export const PARTS = ['floor', 'skeleton', 'bones', 'speed'] as const
type Part = (typeof PARTS)[number]

const RECENT_PICTURES = 60

const isPart = (value: unknown): value is Part => PARTS.some(part => part === value)

export function makeDisplay(viewport: Viewport, figure: Figure, core: Core, readout: HTMLElement) {
  const shown: Record<Part, boolean> = { floor: true, skeleton: true, bones: false, speed: false }
  const buttons = [...document.querySelectorAll<HTMLButtonElement>('[data-show]')]
  let gaps: number[] = []
  let last = 0
  let dragging = false

  function show(part: Part, on: boolean) {
    shown[part] = on
    viewport.floor.visible = shown.floor
    figure.skeleton.visible = shown.skeleton
    if (part === 'bones') figure.showBones(on)
    readout.hidden = !shown.speed
    for (const button of buttons) button.ariaPressed = String(shown[button.dataset.show as Part])
    viewport.draw()
  }

  viewport.onDraw(() => {
    const now = performance.now()
    if (dragging && last) gaps = [...gaps, now - last].slice(-RECENT_PICTURES)
    last = now
    if (!shown.speed || !dragging) return
    if (gaps.length) readout.textContent = speedText(core.timeFrames(gaps))
    // Keeps drawing while the drag lasts, so a long gap is always a slow picture and never a hand at rest.
    viewport.draw()
  })
  addEventListener('pointerdown', () => { dragging = true; last = 0; gaps = [] }, true)
  for (const end of ['pointerup', 'pointercancel']) addEventListener(end, () => { dragging = false }, true)
  for (const button of buttons) {
    button.addEventListener('click', () => isPart(button.dataset.show) && show(button.dataset.show, !shown[button.dataset.show]))
  }
  readout.textContent = speedText(null)
  show('floor', true)

  const tool: Tool = {
    name: 'set_display',
    description: 'Shows or hides the floor, the skeleton, the bones inside the arms and legs or the speed readout, and returns what is shown. The skin is see-through while the bones show.',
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
