// The surfaces of the bodies: a file each, fetched when its body is first needed and given to the core.
import type { Editor } from './editor'

export type Body = ReturnType<Editor['wear']>

async function fetched(address: string) {
  const answer = await fetch(address)
  if (!answer.ok) throw Error(`The body did not load: ${answer.status}`)
  return new Uint8Array(await answer.arrayBuffer())
}

export function makeBodies(editor: Editor) {
  const ready = new Map<number, Body>()
  const files = new Map<number, Uint8Array>()
  return {
    /** `spare` is used when the site cannot give the file. */
    async load(kind: number, spare?: Uint8Array) {
      if (ready.has(kind)) return
      const file = await fetched(`/bodies/${editor.bodies[kind]!.id}.bin`).catch(error => {
        if (spare) return spare
        throw error
      })
      ready.set(kind, editor.wear(kind, file))
      files.set(kind, file)
    },
    /** The surface file of a body that was loaded before. */
    file: (kind: number) => files.get(kind)!,
    /** A body that was loaded before. */
    get(kind: number) {
      const body = ready.get(kind)
      if (!body) throw Error(`${editor.bodies[kind]?.id} is not loaded`)
      return body
    },
  }
}

export type Bodies = ReturnType<typeof makeBodies>
