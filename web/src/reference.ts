// A still shape from a GLB file, shown beside the body to compare with. It belongs to no project and is never exported.
import * as THREE from 'three'
import type { Editor } from './editor'
import { TRIANGLE_CORNERS } from './portable'
import { problemText, REFERENCE_NOTE } from './pose-words'
import { GIVE_GLB, bytesFrom } from './project-file'
import type { Viewport } from './viewport'
import { PLACE_VALUES } from './wasm'
import { given, refuse, type Tool } from './webmcp'

const COLOUR = 0x9aa7ad

export function makeReference(bar: HTMLElement, editor: Editor, viewport: Viewport) {
  const shape = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: COLOUR, roughness: 0.9, side: THREE.DoubleSide }))
  bar.querySelector('.hint')!.textContent = REFERENCE_NOTE

  /** Takes it away and gives its memory back. */
  function remove() {
    viewport.scene.remove(shape)
    shape.geometry.dispose()
    shape.geometry = new THREE.BufferGeometry()
    bar.hidden = true
    viewport.draw()
  }
  bar.querySelector('button')!.addEventListener('click', remove)

  /** Shows the shape in a file in place of the one before. In words why not; empty when it shows. */
  function show(file: Uint8Array) {
    const still = editor.still(file)
    if ('problem' in still) return problemText(still)
    remove()
    shape.geometry.setAttribute('position', new THREE.BufferAttribute(still.places, PLACE_VALUES)).setIndex(new THREE.BufferAttribute(still.corners, 1))
    shape.geometry.computeVertexNormals()
    viewport.scene.add(shape)
    bar.hidden = false
    viewport.draw()
    return ''
  }

  const tools: Tool[] = [
    {
      name: 'show_reference',
      description: 'Shows a GLB file without a skeleton, given as base64, as a still shape beside the body to compare with, in place of the one before, and says what cannot be done with it.',
      inputSchema: { type: 'object', properties: { file: { type: 'string' } }, required: ['file'] },
      async execute(input) {
        const file = await bytesFrom(editor, given(input).file)
        if (!file) return refuse(GIVE_GLB)
        const text = show(file)
        return text ? refuse(text) : { ok: true, triangles: shape.geometry.index!.count / TRIANGLE_CORNERS, note: REFERENCE_NOTE }
      },
    },
    {
      name: 'remove_reference',
      description: 'Takes the still shape beside the body away; the body and the project stay as they are.',
      async execute() {
        if (bar.hidden) return refuse('No shape stands beside the body.')
        remove()
        return { ok: true }
      },
    },
  ]
  return { show, tools }
}
