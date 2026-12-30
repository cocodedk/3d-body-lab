/** Makes an element with its properties and what is in it. */
export function make<K extends keyof HTMLElementTagNameMap>(tag: K, properties: object, ...children: (Node | string)[]) {
  const element = Object.assign(document.createElement(tag), properties)
  element.append(...children)
  return element
}

/** Asks in a dialog; the answer is the value of the button, and empty when it was closed without one. */
export function ask(dialog: HTMLDialogElement) {
  dialog.returnValue = ''
  dialog.showModal()
  return new Promise<string>(resolve => dialog.addEventListener('close', () => resolve(dialog.returnValue), { once: true }))
}
