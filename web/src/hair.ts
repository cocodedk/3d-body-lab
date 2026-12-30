// The hair: its picture on the head, and the list of its colours. The core shapes it.
import * as THREE from 'three'
import type { Editor, Look } from './editor'
import { make } from './make'
import type { Session } from './session'
import { PLACE_VALUES } from './wasm'
import { given, refuse, type Tool } from './webmcp'
import { HAIR_COLOUR } from './words'

/** The part whose controls have the measurements of the hair. */
const HAIR_JOINT = 'Neck'

export const materialOf = ({ colour, roughness }: Look) => new THREE.MeshStandardMaterial({ color: colour, roughness })

export function makeHair(editor: Editor) {
  const materials = editor.hair.looks.map(materialOf)
  const points = new THREE.BufferAttribute(new Float32Array(editor.hair.points * PLACE_VALUES), PLACE_VALUES)
  const geometry = new THREE.BufferGeometry().setAttribute('position', points).setIndex(new THREE.BufferAttribute(editor.hairCorners(), 1))
  const mesh = new THREE.Mesh(geometry, materials[0])
  mesh.frustumCulled = false

  /** Takes the hair along with the head. */
  function bend() {
    const places = editor.hairPoints()
    mesh.visible = places !== null
    if (!places) return
    mesh.material = materials[editor.hairColour()]!
    points.copyArray(places).needsUpdate = true
    geometry.computeVertexNormals()
  }
  return { mesh, bend }
}

export function makeHairColour(session: Session) {
  const { editor } = session
  const names = editor.hair.looks.map(({ name }) => name)
  const chosen = () => names[editor.hairColour()]!
  const list = make('select', {}, ...names.map(name => new Option(name)))
  const element = make('label', { className: 'row', hidden: true }, make('span', { className: 'name' }, HAIR_COLOUR), list)
  list.addEventListener('change', () => session.chooseHair(list.selectedIndex))
  const refresh = () => { list.value = chosen() }
  session.onChange(refresh)
  refresh()

  const tool: Tool = {
    name: 'choose_hair_colour',
    description: 'Colours the hair as one undoable edit, and returns the colour and whether hair shows; the body is bald until `hair-length` is above 0.',
    inputSchema: { type: 'object', properties: { colour: { type: 'string', enum: names } }, required: ['colour'] },
    execute: async input => {
      const { colour } = given(input)
      if (typeof colour !== 'string' || !names.includes(colour)) return refuse('Unknown colour.', { colours: names })
      session.chooseHair(names.indexOf(colour))
      return { ok: chosen() === colour, colour: chosen(), shows: editor.hairPoints() !== null }
    },
  }
  return { element, show: (joint: string) => { element.hidden = joint !== HAIR_JOINT }, tool }
}
