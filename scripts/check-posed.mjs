// H02: the exported pose of every body, read with Khronos' validator and three.js, against the surface the page draws.
import { readFileSync, writeFileSync } from 'node:fs'
import { Color, SRGBColorSpace } from 'three'
import { openEditor } from '../web/src/editor.ts'
import { loadWasm } from '../web/src/wasm.ts'
import { read, report } from './lib/arm-reader.mjs'

const FILE = 'build/posed.glb'
const COLOUR_ERROR = 0.5 / 255
const POSE = { 'elbow-bend.L': 80, 'shoulder-lift.R': 40, 'knee-bend.R': -60 }

globalThis.fetch = async () => new Response(readFileSync('web/public/core.wasm'), { headers: { 'content-type': 'application/wasm' } })
const editor = openEditor(await loadWasm())
editor.bodies.forEach(({ id }, kind) => {
  editor.wear(kind, readFileSync(`web/public/bodies/${id}.bin`))
})
for (const [kind, { id }] of editor.bodies.entries()) {
  editor.chooseBody(kind)
  const bent = Object.entries(POSE).filter(([motion, degrees]) => {
    const at = editor.motions.findIndex(({ id }) => id === motion)
    editor.bend(at, degrees, false)
    return editor.values().angles[at] === degrees
  })
  report(bent.length === Object.keys(POSE).length, `${id}: posed`)
  const { corners, parts, points } = editor.wear(kind, readFileSync(`web/public/bodies/${id}.bin`))
  const shown = editor.surface(points)
  writeFileSync(FILE, editor.posedGlb())
  const { scene } = await read(FILE)
  const meshes = []
  scene.traverse(object => object.isMesh && meshes.push(object))
  const looks = editor.looks.filter((_, i) => parts[i] > 0)
  const places = meshes.every(({ geometry }) => geometry.attributes.position.array.every((value, i) => value === shown[i]))
  report(places && meshes[0].geometry.attributes.position.count === points, `${id}: ${points} points in the same places`)
  const triangles = meshes.flatMap(({ geometry }) => [...geometry.index.array])
  report(triangles.length === corners.length && triangles.every((corner, i) => corner === corners[i]), `${id}: the same ${corners.length / 3} triangles`)
  const alike = meshes.length === looks.length && meshes.every(({ material }, i) => {
    const want = new Color(looks[i].colour)
    return material.name === looks[i].name && Math.abs(material.roughness - looks[i].roughness) < 1e-6
      && ['r', 'g', 'b'].every(k => Math.abs(material.color.getRGB({}, SRGBColorSpace)[k] - want.getRGB({}, SRGBColorSpace)[k]) < COLOUR_ERROR)
  })
  report(alike, `${id}: ${looks.map(({ name }) => name).join(', ')} look the same`)
}
