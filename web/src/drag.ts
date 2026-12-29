// Dragging in the 3D view: a joint by its handle, a hand, a foot or the gaze by its point. The core turns the pointer into degrees and places.
import { ARC_RADIUS_METRES } from './figure'
import type { Panel } from './panel'
import type { Point } from './place-fields'
import type { Session } from './session'
import type { Viewport } from './viewport'
import type { Row } from './words'

/** Half of a 44 pixel target, so the small handle is easy to catch. */
const REACH_PIXELS = 22
/** Two grips that show this close together look like one; the one in front is meant. */
const SAME_PIXELS = 6

type Ray = ReturnType<Viewport['ray']>

/** Something to take hold of. `at` is where it shows, null when it is not there; `hold` answers with what each move does. */
interface Grip { at: () => number[] | null; first?: () => boolean; hold: () => (ray: Ray) => void }

/** Of two grips in reach the one nearest to the pointer is taken, or the one in front when they overlap, unless one of them comes `first`. */
export function grab(stage: HTMLElement, viewport: Viewport, session: Session, grips: Grip[]) {
  let pointer: number | null = null
  let move: ((ray: Ray) => void) | null = null

  function nearest(event: PointerEvent) {
    const box = stage.getBoundingClientRect()
    const { eye } = viewport.ray(event.clientX, event.clientY)
    let found: { grip: Grip; away: number; deep: number } | undefined
    for (const grip of grips) {
      const place = grip.at()
      if (!place) continue
      const [x = 0, y = 0] = viewport.toScreen(place)
      const away = Math.hypot(event.clientX - box.left - x, event.clientY - box.top - y)
      if (away > REACH_PIXELS) continue
      const deep = grip.first?.() ? 0 : Math.hypot(...place.map((value, i) => value - eye[i]!))
      const better = !found || (Math.abs(away - found.away) < SAME_PIXELS ? deep < found.deep : away < found.away)
      if (better) found = { grip, away, deep }
    }
    return found?.grip
  }

  // Capture, so a press on it never reaches the camera controls.
  stage.addEventListener('pointerdown', event => {
    if (session.active() || event.button !== 0 || !(event.target instanceof HTMLCanvasElement)) return
    const grip = nearest(event)
    if (!grip) return
    event.stopPropagation()
    pointer = event.pointerId
    stage.setPointerCapture(pointer)
    move = grip.hold()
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

/** The handle turns the selected movement. */
export function handleGrip(session: Session, panel: Panel, selected: () => Row | undefined, handleAt: () => number[]): Grip {
  return {
    at: () => (selected() ? handleAt() : null),
    hold() {
      const row = selected()!
      let asked = session.editor.values().angles[row.index]!
      return ({ eye, toward }) => {
        const degrees = session.editor.point(row.index, ARC_RADIUS_METRES, eye, toward, asked)
        if (degrees === null) return
        asked = degrees
        panel.ask(row, degrees * row.scale, 'set')
      }
    },
  }
}

/** The point follows the pointer in the plane that faces the camera. */
export function pointGrip(session: Session, point: Point): Grip {
  return {
    at: point.at,
    first: point.first,
    hold() {
      const from = point.at()!
      return ({ eye, toward }) => {
        const to = session.editor.dragPoint([...eye, ...toward], from)
        if (to) point.move(to, false)
      }
    },
  }
}
