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
  let written = editor.save()
  const listeners: (() => void)[] = []

  const tell = () => listeners.forEach(listener => listener())

  function show() {
    figure.bend()
    redraw()
    tell()
  }

  /** Writes the project when it differs from what was written last. A change made during a write is written right after it. */
  async function save() {
    if (!store || writing) return
    writing = true
    try {
      for (let text = editor.save(); text !== written && !active; text = editor.save()) {
        status = 'saving'
        tell()
        await store.write(text)
        written = text
      }
      status = 'saved'
    } catch (error) {
      console.error(error)
      status = 'failed'
    }
    writing = false
    tell()
  }

  /** Ends a change: draws it and saves it. */
  function ended<T>(result: T) {
    active = false
    show()
    save()
    return result
  }

  const change = (kind: Kind, index: number, value: number, linked: boolean) => (kind === 'motion' ? editor.bend(index, value) : editor.reshape(index, value, linked))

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
    /** With `linked` a measurement takes the other side along. */
    set(kind: Kind, index: number, value: number, linked: boolean): Applied | null {
      const applied = change(kind, index, value, linked)
      show()
      return applied
    },
    finish() {
      if (!active) return
      active = false
      editor.commit()
      tell()
      save()
    },
    abort() {
      if (!active) return
      editor.cancel()
      ended(null)
    },
    /** A typed or requested value: an edit of its own, all of it or nothing. */
    edit(kind: Kind, index: number, value: number, linked: boolean): Applied | null {
      session.finish()
      return ended(change(kind, index, value, linked))
    },
    /** Ends a drag first, so the choice is an undo step of its own. */
    chooseRanges(extended: boolean) {
      session.finish()
      return ended(editor.chooseRanges(extended))
    },
    /** Ends a drag first, like a choice of ranges. The body must be loaded. */
    chooseBody(kind: number) {
      session.finish()
      return ended(editor.chooseBody(kind))
    },
    placeOnFloor() {
      session.finish()
      return ended(editor.placeOnFloor())
    },
    undo: () => ended(editor.undo()),
    redo: () => ended(editor.redo()),
  }
  return session
}

export type Session = ReturnType<typeof makeSession>
