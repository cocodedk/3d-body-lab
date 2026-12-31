// The text and the numbers of a GLB file, to read and to change.
/** The file starts with its own head, whose last number is its length, and the length and kind of its text. */
const TOTAL_AT = 8
const LENGTH_AT = 12
const TEXT_AT = 20
const CHUNK_HEAD_BYTES = 8
const LISTS = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }
const VALUES = { SCALAR: 1, VEC3: 3, VEC4: 4, MAT4: 16 }

const textEnd = glb => TEXT_AT + new DataView(glb.buffer, glb.byteOffset).getUint32(LENGTH_AT, true)
/** What the text of the file says. */
export const textOf = glb => JSON.parse(new TextDecoder().decode(glb.subarray(TEXT_AT, textEnd(glb))))

/** What the text says, and `read` for one of the lists, which shows a copy of the file: what is set there changes `file`. */
export function partsOf(glb) {
  const file = Uint8Array.from(glb)
  const [json, start] = [textOf(file), textEnd(file) + CHUNK_HEAD_BYTES]
  function read(accessor) {
    const { bufferView, byteOffset = 0, componentType, type, count } = json.accessors[accessor]
    return new LISTS[componentType](file.buffer, start + (json.bufferViews[bufferView].byteOffset ?? 0) + byteOffset, count * VALUES[type])
  }
  return { json, read, file }
}

/** The GLB file after `change` made another text of what its text says. */
export const withJson = (glb, change) => withText(glb, text => JSON.stringify(change(JSON.parse(text))))

/** The GLB file with another text. Its lengths are put right, so that a reader goes on to what the text says. */
export function withText(glb, change) {
  const file = Buffer.from(glb)
  const end = textEnd(file)
  const words = Buffer.from(change(file.toString('utf8', TEXT_AT, end)))
  const text = Buffer.concat([words, Buffer.alloc(-words.length & 3, ' ')])
  const made = Buffer.concat([file.subarray(0, TEXT_AT), text, file.subarray(end)])
  made.writeUInt32LE(made.length, TOTAL_AT)
  made.writeUInt32LE(text.length, LENGTH_AT)
  return new Uint8Array(made)
}
