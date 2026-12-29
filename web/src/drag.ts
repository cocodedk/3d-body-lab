// Dragging in the 3D view: a joint by its handle, a hand or a foot by its point. The core turns the pointer into degrees and places.
import type { Panel } from './panel'
import type { Place } from './place'
import type { Session } from './session'
import type { Viewport } from './viewport'
import type { Row } from './words'

/** Half of a 44 pixel target, so the small handle is easy to catch. */
const REACH_PIXELS = 22

type Ray = ReturnType<Viewport['ray']>

/** Something to take hold of. `at` is where it shows, null when it is not there; `hold` answers with what each move does. */
interface Grip { at: () => number[] | null; hold: () => (ray: Ray) => void }

function grab(stage: HTMLElement, viewport: Viewport, session: Session, { at, hold }: Grip) {
  let pointer: number | null = null
  let move: ((ray: Ray) => void) | null = null

  function near(event: PointerEvent) {
    const place = at()
    if (!place) return false
    const [x = 0, y = 0] = viewport.toScreen(place)
    const box = stage.getBoundingClientRect()
    return Math.hypot(event.clientX - box.left - x, event.clientY - box.top - y) <= REACH_PIXELS
  }

  // Capture, so a press on it never reaches the camera controls.
  stage.addEventListener('pointerdown', event => {
    if (session.active() || event.button !== 0 || !(event.target instanceof HTMLCanvasElement) || !near(event)) return
    event.stopPropagation()
    pointer = event.pointerId
    stage.setPointerCapture(pointer)
    move = hold()
    session.start()
  }, { capture: true })

  stage.addEventListener('pointermove', event => {
    if (event.pointerId === pointer && session.active()) move?.(viewport.ray(event.clientX, event.clientY))
  })

  for (const end of ['pointerup', 'pointercancel'] as const) {
    stage.addEventListener(end, event => {
      if (event.pointerId !== pointer) return
      pointer = null
      session.finish()
    })
  }
}

export function dragHandle(stage: HTMLElement, viewport: Viewport, session: Session, panel: Panel, selected: () => Row | undefined, handleAt: () => number[]) {
  grab(stage, viewport, session, {
    at: () => (selected() ? handleAt() : null),
    hold() {
      const row = selected()!
      let asked = session.editor.values().angles[row.index]!
      return ({ eye, toward }) => {
        const degrees = session.editor.point(row.index, eye, toward, asked)
        if (degrees === null) return
        asked = degrees
        panel.ask(row, degrees * row.scale, 'set')
      }
    },
  })
}

/** The hand or the foot follows the pointer in the plane that faces the eye. */
export function dragEnd(stage: HTMLElement, viewport: Viewport, session: Session, place: Place) {
  grab(stage, viewport, session, {
    at: place.at,
    hold() {
      const from = place.at()!
      return ({ eye, toward }) => {
        const to = session.editor.dragPoint([...eye, ...toward], from)
        if (to) place.move(to, 'lead')
      }
    },
  })
}
