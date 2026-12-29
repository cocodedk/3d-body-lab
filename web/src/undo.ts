// Undo and redo, by their buttons and by Ctrl+Z.
import type { Session } from './session'

export function offerUndo(undo: HTMLButtonElement, redo: HTMLButtonElement, session: Session) {
  undo.addEventListener('click', session.undo)
  redo.addEventListener('click', session.redo)
  addEventListener('keydown', event => {
    if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'z') return
    event.preventDefault()
    if (event.shiftKey) session.redo()
    else session.undo()
  })
  function show() {
    undo.disabled = !session.editor.canUndo()
    redo.disabled = !session.editor.canRedo()
  }
  session.onChange(show)
  show()
}
