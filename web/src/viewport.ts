import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import type { Core, View } from './core'

export const FOV_DEGREES = 35
const GRID_METRES = 10
const MAX_PIXEL_RATIO = 2
const START_EYE = [2.2, 1.7, 3.6] as const
const START_TARGET = [0, 0.9, 0] as const
const TURN_PER_MILLISECOND = 0.001
const COLOURS = { background: 0x111b22, gridCentre: 0x6f8b90, grid: 0x2b3b43, sky: 0xf2f7ff, ground: 0x3a4a50 }

export function makeViewport(canvas: HTMLCanvasElement, core: Core) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
  renderer.setPixelRatio(Math.min(MAX_PIXEL_RATIO, devicePixelRatio))
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(COLOURS.background)
  const floor = new THREE.Group()
  floor.add(new THREE.GridHelper(GRID_METRES, GRID_METRES, COLOURS.gridCentre, COLOURS.grid), new THREE.AxesHelper(1))
  scene.add(floor)
  scene.add(new THREE.HemisphereLight(COLOURS.sky, COLOURS.ground, 2))
  const sun = new THREE.DirectionalLight(COLOURS.sky, 2)
  sun.position.set(1, 3, 2)
  scene.add(sun)

  const camera = new THREE.PerspectiveCamera(FOV_DEGREES, 1, 0.01, 100)
  camera.position.set(...START_EYE)
  const controls = new OrbitControls(camera, canvas)
  controls.target.set(...START_TARGET)

  const drawn: (() => void)[] = []
  let queued = false
  function draw() {
    if (queued) return
    queued = true
    requestAnimationFrame(() => {
      queued = false
      renderer.render(scene, camera)
      drawn.forEach(listener => listener())
    })
  }

  const moved: (() => void)[] = []
  const tellMoved = () => moved.forEach(listener => listener())
  controls.addEventListener('end', tellMoved)

  function moveEye(eye: number[]) {
    camera.position.fromArray(eye)
    controls.update()
    // A click can come before the next picture is drawn.
    camera.updateMatrixWorld()
    draw()
    tellMoved()
  }

  function resize() {
    const { clientWidth, clientHeight } = canvas
    if (!clientWidth || !clientHeight) return
    renderer.setSize(clientWidth, clientHeight, false)
    camera.aspect = clientWidth / clientHeight
    camera.updateProjectionMatrix()
    draw()
  }

  controls.addEventListener('change', draw)
  new ResizeObserver(resize).observe(canvas)
  controls.update()
  resize()

  return {
    scene,
    floor,
    draw,
    /** Tells when the browser takes the graphics away, with true, and when it gives them back. */
    onLost(listener: (lost: boolean) => void) {
      canvas.addEventListener('webglcontextlost', () => listener(true))
      canvas.addEventListener('webglcontextrestored', () => {
        listener(false)
        draw()
      })
    },
    /** Tells when a movement of the camera has ended. */
    onMoved: (listener: () => void) => { moved.push(listener) },
    start: [...START_EYE, ...START_TARGET],
    /** Three numbers for where it stands, then three for what it looks at. */
    standing: () => [...camera.position.toArray(), ...controls.target.toArray()],
    place(standing: number[]) {
      controls.target.fromArray(standing, 3)
      moveEye(standing.slice(0, 3))
    },
    onDraw: (listener: () => void) => { drawn.push(listener) },
    /** Where a world point shows, in pixels from the top left of the view. */
    toScreen(point: number[]) {
      const p = new THREE.Vector3().fromArray(point).project(camera)
      return [((p.x + 1) / 2) * canvas.clientWidth, ((1 - p.y) / 2) * canvas.clientHeight]
    },
    /** The line of sight under a pointer. */
    ray(clientX: number, clientY: number) {
      const box = canvas.getBoundingClientRect()
      const at = new THREE.Vector2(((clientX - box.left) / box.width) * 2 - 1, 1 - ((clientY - box.top) / box.height) * 2)
      const caster = new THREE.Raycaster()
      caster.setFromCamera(at, camera)
      return { eye: caster.ray.origin.toArray(), toward: caster.ray.direction.toArray() }
    },
    look(view: View) {
      moveEye(core.viewEye(view, camera.position.toArray(), controls.target.toArray()))
    },
    frame(centre: number[], radius: number) {
      const away = camera.position.clone().sub(controls.target)
      away.setLength(core.frameDistance(radius, FOV_DEGREES, camera.aspect))
      controls.target.fromArray(centre)
      moveEye(controls.target.clone().add(away).toArray())
    },
    /** Turns the camera without a pause and returns the gaps between shown frames. */
    async recordFrames(milliseconds: number) {
      const eye = camera.position.clone()
      const away = eye.clone().sub(controls.target)
      const gaps: number[] = []
      const start = performance.now()
      let last = start
      while (last - start < milliseconds) {
        await new Promise(requestAnimationFrame)
        const now = performance.now()
        gaps.push(now - last)
        last = now
        const turned = away.clone().applyAxisAngle(camera.up, (now - start) * TURN_PER_MILLISECOND)
        camera.position.copy(controls.target).add(turned)
        camera.lookAt(controls.target)
        renderer.render(scene, camera)
      }
      moveEye(eye.toArray())
      return gaps
    },
    hardware() {
      const gl = renderer.getContext()
      const info = gl.getExtension('WEBGL_debug_renderer_info')
      return {
        graphics: String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)),
        drawingBuffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
        browser: navigator.userAgent,
      }
    },
    camera: () => ({ eye: camera.position.toArray(), target: controls.target.toArray(), aspect: camera.aspect }),
  }
}

export type Viewport = ReturnType<typeof makeViewport>
