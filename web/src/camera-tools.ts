import { VIEWS, type Core, type View } from './core'
import type { Viewport } from './viewport'
import { given, refuse, type Tool } from './webmcp'

const MAX_SECONDS = 30

export const isView = (value: unknown): value is View => VIEWS.some(view => view === value)

export const cameraTools = (viewport: Viewport, core: Core, frameSelected: () => void): Tool[] => [
  {
    name: 'set_view',
    description: 'Turns the camera to the front, side or back, keeps its distance, and returns the new camera.',
    inputSchema: { type: 'object', properties: { view: { type: 'string', enum: VIEWS } }, required: ['view'] },
    execute: async input => {
      const { view } = given(input)
      if (!isView(view)) return refuse('Unknown view.', { views: VIEWS })
      viewport.look(view)
      return { ok: true, camera: viewport.camera() }
    },
  },
  {
    name: 'frame_selected',
    description: 'Moves the camera so the selected joint and its limb fit in the picture and returns the new camera.',
    execute: async () => {
      frameSelected()
      return { ok: true, camera: viewport.camera() }
    },
  },
  {
    name: 'measure_speed',
    description: 'Turns the camera for up to 30 seconds and returns the frame times in milliseconds with the graphics hardware.',
    inputSchema: { type: 'object', properties: { seconds: { type: 'number', maximum: MAX_SECONDS } }, required: ['seconds'] },
    execute: async input => {
      const seconds = Number(given(input).seconds)
      if (!(seconds > 0 && seconds <= MAX_SECONDS)) return refuse(`Give seconds from 0 to ${MAX_SECONDS}.`)
      const gaps = await viewport.recordFrames(seconds * 1000)
      return { ok: true, frames: gaps.length, timing: core.timeFrames(gaps), hardware: viewport.hardware() }
    },
  },
]
