// The surfaces of the bodies: a file each, fetched when its body is first needed and given to the core.
import type { Editor } from './editor'

export type Body = ReturnType<Editor['wear']>

export function makeBodies(editor: Editor) {
  const ready = new Map<number, Body>()
  return {
    async load(kind: number) {
      if (ready.has(kind)) return
      const answer = await fetch(`/bodies/${editor.bodies[kind]!.id}.bin`)
      if (!answer.ok) throw Error(`The body did not load: ${answer.status}`)
      ready.set(kind, editor.wear(kind, new Uint8Array(await answer.arrayBuffer())))
    },
    /** A body that was loaded before. */
    get(kind: number) {
      const body = ready.get(kind)
      if (!body) throw Error(`${editor.bodies[kind]?.id} is not loaded`)
      return body
    },
  }
}

export type Bodies = ReturnType<typeof makeBodies>
