// The MakeHuman files we start from: downloaded once, and used only when they are exactly the ones in the manifest.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { readMesh, reshape } from './mesh-reader.mjs'

const CACHE = 'build/body-source'
const { files, shapes } = JSON.parse(readFileSync('assets/body-source.json', 'utf8'))

async function source({ url, sha256 }) {
  mkdirSync(CACHE, { recursive: true })
  const file = `${CACHE}/${url.split('/').at(-1)}`
  if (!existsSync(file)) {
    const answer = await fetch(url)
    if (!answer.ok) throw Error(`${url}: ${answer.status}`)
    writeFileSync(file, Buffer.from(await answer.arrayBuffer()))
  }
  const bytes = readFileSync(file)
  const found = createHash('sha256').update(bytes).digest('hex')
  if (found !== sha256) throw Error(`${file} is not the file in assets/body-source.json: ${found}`)
  return bytes.toString()
}

/** The mesh of one body. The neutral one has no shape files: it is the mesh as it comes. */
export async function meshOf(body) {
  const mesh = readMesh(await source(files.mesh))
  reshape(mesh, await Promise.all(shapes[body].map(source)))
  return mesh
}

export const readWeights = async () => JSON.parse(await source(files.weights)).weights
