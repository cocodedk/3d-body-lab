// Bending a joint by its handle in the 3D view. The core turns the pointer into degrees.
import type { Panel } from './panel'
import type { Session } from './session'
import type { Viewport } from './viewport'
import type { Row } from './words'

/** Half of a 44 pixel target, so the small handle is easy to catch. */
const REACH_PIXELS = 22

export function dragHandle(stage: HTMLElement, viewport: Viewport, session: Session, panel: Panel, selected: () => Row | undefined, handleAt: () => number[]) {
  let pointer: number | null = null
  let row = selected()
  let asked = 0

  function near(event: PointerEvent) {
    const [x = 0, y = 0] = viewport.toScreen(handleAt())
    const box = stage.getBoundingClientRect()
    return Math.hypot(event.clientX - box.left - x, event.clientY - box.top - y) <= REACH_PIXELS
  }

  // Capture, so a press on the handle never reaches the camera controls.
  stage.addEventListener('pointerdown', event => {
    row = selected()
    if (!row || event.button !== 0 || !(event.target instanceof HTMLCanvasElement) || !near(event)) return
    event.stopPropagation()
    pointer = event.pointerId
    stage.setPointerCapture(pointer)
    asked = session.editor.values().angles[row.index]!
    session.start()
  }, { capture: true })

  stage.addEventListener('pointermove', event => {
    if (!row || event.pointerId !== pointer || !session.active()) return
    const { eye, toward } = viewport.ray(event.clientX, event.clientY)
    const degrees = session.editor.point(row.index, eye, toward, asked)
    if (degrees === null) return
    asked = degrees
    panel.ask(row, degrees * row.scale, 'set')
  })

  for (const end of ['pointerup', 'pointercancel'] as const) {
    stage.addEventListener(end, event => {
      if (event.pointerId !== pointer) return
      pointer = null
      session.finish()
    })
  }
}
