// The MakeHuman files we start from: downloaded once, and used only when they are exactly the ones in the manifest.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { readMesh, reshape } from './mesh-reader.mjs'

const CACHE = 'build/body-source'
const { files, shapes, changes } = JSON.parse(readFileSync('assets/body-source.json', 'utf8'))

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

/** The changes of a body, in the order core/measure.blood numbers them. */
const CHANGES = ['thin', 'heavy', 'slack', 'strong']
/** The neutral body changes by the average of the woman and the man. */
const CHANGED_LIKE = { neutral: ['woman', 'man'] }
/** Where the points of a mesh are with each change of the body at its most. */
export const changedPoints = (body, mesh) => Promise.all(CHANGES.map(async name => {
  const changed = { points: mesh.points.map(point => [...point]) }
  const targets = (CHANGED_LIKE[body] ?? [body]).flatMap(like => changes[like][name])
  reshape(changed, await Promise.all(targets.map(source)))
  return changed.points
}))

export const readWeights = async () => JSON.parse(await source(files.weights)).weights
