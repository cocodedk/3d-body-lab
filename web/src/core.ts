// Camera and timing sums from the Blood core.
import { OK, type Wasm } from './wasm'

export const VIEWS = ['front', 'side', 'back'] as const
export type View = (typeof VIEWS)[number]

const TIMING_VALUES = 4

export const makeCore = ({ core, lend, read }: Wasm) => ({
  viewEye(view: View, eye: number[], target: number[]) {
    const camera = [...eye, ...target]
    const moved = read(camera.length, (at, count) => core.studio_view_eye(VIEWS.indexOf(view), at, count), camera)
    if (!moved) throw Error(`No view ${view}`)
    return moved.slice(0, eye.length)
  },
  frameDistance: (radius: number, fovDegrees: number, aspect: number) =>
    core.studio_frame_distance(radius, fovDegrees, aspect),
  /** Median, 95th percentile and worst gap in milliseconds; null for an empty recording. */
  timeFrames(gaps: number[]) {
    let status = OK
    let numbers = new Float64Array()
    lend(Float64Array, gaps.length, from => {
      numbers = lend(Float64Array, TIMING_VALUES, to => {
        status = core.studio_time_frames(from, gaps.length, to, TIMING_VALUES)
      })
    }, gaps)
    if (status !== OK) return null
    const [median = 0, p95 = 0, worst = 0, within] = numbers
    return { median, p95, worst, withinBudget: within === 1 }
  },
})

export type Core = ReturnType<typeof makeCore>
