const GAP_PIXELS = 16

/** Puts the panel beside a joint, on the side away from its limb and the body when there is room, inside the stage. */
export function dock(panel: HTMLElement, at: number[], limb: number[], body: number[], width: number, height: number) {
  const [x = 0, y = 0] = at
  const [limbX = 0, limbY = 0] = limb
  const [bodyX = 0] = body
  const clearance = Math.hypot(limbX - x, limbY - y) + GAP_PIXELS
  const right = x + clearance
  const left = x - clearance - panel.offsetWidth
  const fits = { left: left >= GAP_PIXELS, right: right + panel.offsetWidth <= width - GAP_PIXELS }
  // With too little room on both sides, the wider one leaves the joint itself in sight.
  const awayIsLeft = fits.left || fits.right ? limbX - x + bodyX - x > 0 : x > width / 2
  const wanted = (awayIsLeft ? fits.left || !fits.right : fits.left && !fits.right) ? left : right
  const within = (value: number, room: number) => Math.max(GAP_PIXELS, Math.min(value, room - GAP_PIXELS))
  panel.style.left = `${within(wanted, width - panel.offsetWidth)}px`
  panel.style.top = `${within(y - panel.offsetHeight / 2, height - panel.offsetHeight)}px`
}
