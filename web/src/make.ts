/** Makes an element with its properties and what is in it. */
export function make<K extends keyof HTMLElementTagNameMap>(tag: K, properties: object, ...children: (Node | string)[]) {
  const element = Object.assign(document.createElement(tag), properties)
  element.append(...children)
  return element
}
