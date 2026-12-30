// One open project on screen: gestures in, drawing, saving and status out.
import type { Applied, Editor, Led, Stop } from './editor'
import type { Figure } from './figure'
import { LOADED, type Moment } from './portable'
import type { Store } from './store'

export type Kind = 'motion' | 'control'
export type SaveStatus = 'saved' | 'saving' | 'failed' | 'elsewhere'
/** The answers after which the body did what was asked, as far as its ranges go. */
const DONE: Stop['stop'][] = ['free', 'low', 'high']

export function makeSession(editor: Editor, figure: Figure, store: Store | null, redraw: () => void) {
  let active = false
  let status: SaveStatus = store ? 'saved' : 'failed'
  let writing: Promise<void> | null = null
  let written = editor.save()
  const listeners: (() => void)[] = []

  const tell = () => listeners.forEach(listener => listener())

  function show() {
    figure.mark(editor.touched())
    figure.bend()
    redraw()
    tell()
  }

  /** Writes the project when it differs from what was written last. A change made during a write is written right after it. */
  function save() {
    return (writing ??= write().finally(() => { writing = null }))
  }

  async function write() {
    // What another tab saved is never replaced.
    if (!store || status === 'elsewhere') return
    try {
      for (let text = editor.save(); text !== written && !active; text = editor.save()) {
        status = 'saving'
        tell()
        if (!(await store.write(text))) {
          status = 'elsewhere'
          break
        }
        written = text
      }
      if (status !== 'elsewhere') status = 'saved'
    } catch (error) {
      console.error(error)
      status = 'failed'
    }
    tell()
  }

  /** Ends a change: draws it and saves it. */
  function ended<T>(result: T) {
    active = false
    show()
    save()
    return result
  }

  const change = (kind: Kind, index: number, value: number, linked: boolean) => (kind === 'motion' ? editor.bend(index, value, linked) : editor.reshape(index, value, linked))

  /** Ends a drag first, so the change is an undo step of its own. */
  function alone<T>(make: () => T) {
    session.finish()
    return ended(make())
  }

  const session = {
    editor,
    active: () => active,
    /** Goes to another project, whose body must be loaded. `take` makes the store follow, once it is open. */
    open: (text: string, take: () => void) =>
      alone(() => {
        const result = editor.load(text)
        if (result === LOADED) {
          take()
          written = ''
          if (store) status = 'saved'
        }
        return result
      }),
    save,
    status: () => status,
    onChange: (listener: () => void) => { listeners.push(listener) },
    /** Takes the mark of a touch out of the picture, when nothing on the page speaks of it any more. */
    unmark() {
      figure.mark(null)
      redraw()
    },
    /** Starts a drag; one drag is one undo step however many values it passes. */
    start() {
      active = true
      editor.begin()
    },
    /** With `linked` the other side comes along. */
    set(kind: Kind, index: number, value: number, linked: boolean): Applied | null {
      const applied = change(kind, index, value, linked)
      show()
      return applied
    },
    /** Takes a hand or a foot along in a drag. */
    lead(joint: string, target: number[]): Led | null {
      const led = editor.lead(joint, target)
      show()
      return led
    },
    /** The same for a typed place. */
    leadAlone: (joint: string, target: number[]) => alone(() => editor.lead(joint, target)),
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
      session.unmark()
    },
    /** A typed or requested value: all of it or nothing. */
    edit: (kind: Kind, index: number, value: number, linked: boolean) => alone(() => change(kind, index, value, linked)),
    chooseRanges: (extended: boolean) => alone(() => editor.chooseRanges(extended)),
    /** The body must be loaded. */
    chooseBody: (kind: number) => alone(() => editor.chooseBody(kind)),
    /** Lets go of the kept `joints` and makes a change of the editor, as one undo step. Changes nothing when it cannot be made. */
    release<T extends Stop | null>(joints: string[], make: () => T): T {
      session.finish()
      editor.begin()
      joints.forEach(joint => editor.keep(joint, false))
      const done = make()
      if (done && DONE.includes(done.stop)) editor.commit()
      else editor.cancel()
      // What a drag would have stopped at, this takes back.
      return ended(done?.stop === 'touch' ? { ...done, stop: 'blocked' } : done)
    },
    change,
    keep: (joint: string, on: boolean) => alone(() => editor.keep(joint, on)),
    resetPose: () => alone(editor.resetPose),
    openPose: (file: bigint, moment: Moment) => alone(() => editor.openPose(file, moment)),
    chooseHair: (colour: number) => alone(() => editor.chooseHair(colour)),
    joinEyes: (together: boolean, eye: number) => alone(() => editor.joinEyes(together, eye)),
    lookAhead: () => alone(editor.lookAhead),
    /** Both eyes at a place, in a drag or as a change of its own. */
    lookAt(place: number[], single: boolean) {
      if (single) return alone(() => editor.lookAt(place))
      const stop = editor.lookAt(place)
      show()
      return stop
    },
    mirror: () => alone(editor.mirror),
    placeOnFloor: () => alone(editor.placeOnFloor),
    undo: () => ended(editor.undo()),
    redo: () => ended(editor.redo()),
  }
  return session
}

export type Session = ReturnType<typeof makeSession>
