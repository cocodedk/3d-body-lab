// One open project on screen: gestures in, drawing, saving and status out.
import type { Applied, Editor } from './editor'
import type { Figure } from './figure'
import type { Store } from './store'

export type Kind = 'motion' | 'control'
export type SaveStatus = 'saved' | 'saving' | 'failed'

export function makeSession(editor: Editor, figure: Figure, store: Store | null, redraw: () => void) {
  let active = false
  let status: SaveStatus = store ? 'saved' : 'failed'
  let writing = false
  let waiting = false
  const listeners: (() => void)[] = []

  const tell = () => listeners.forEach(listener => listener())

  function show() {
    figure.bend()
    redraw()
    tell()
  }

  /** Writes the newest project. An edit made during a write is written right after it. */
  async function save() {
    if (!store) return
    waiting = true
    if (writing) return
    writing = true
    status = 'saving'
    tell()
    try {
      while (waiting) {
        waiting = false
        await store.write(editor.save())
      }
      status = 'saved'
    } catch (error) {
      console.error(error)
      status = 'failed'
    }
    writing = false
    tell()
  }

  function step(moved: boolean) {
    active = false
    show()
    if (moved) save()
    return moved
  }

  const session = {
    editor,
    active: () => active,
    status: () => status,
    onChange: (listener: () => void) => { listeners.push(listener) },
    /** Starts a drag; one drag is one undo step however many values it passes. */
    start() {
      active = true
      editor.begin()
    },
    set(kind: Kind, index: number, value: number): Applied | null {
      const applied = kind === 'motion' ? editor.bend(index, value) : editor.reshape(index, value)
      show()
      return applied
    },
    finish() {
      if (!active) return
      active = false
      const changed = editor.commit()
      tell()
      if (changed) save()
    },
    abort() {
      if (!active) return
      active = false
      editor.cancel()
      show()
    },
    /** A typed or requested value: an edit of its own, all of it or nothing. */
    edit(kind: Kind, index: number, value: number): Applied | null {
      session.finish()
      const applied = session.set(kind, index, value)
      if (applied?.stop === 'touch') return { ...applied, stop: 'blocked' }
      save()
      return applied
    },
    /** Ends a drag first, so the choice is an undo step of its own. */
    chooseRanges(extended: boolean) {
      session.finish()
      return step(editor.chooseRanges(extended))
    },
    /** Ends a drag first, like a choice of ranges. The body must be loaded. */
    chooseBody(kind: number) {
      session.finish()
      return step(editor.chooseBody(kind))
    },
    undo: () => step(editor.undo()),
    redo: () => step(editor.redo()),
  }
  return session
}

export type Session = ReturnType<typeof makeSession>
