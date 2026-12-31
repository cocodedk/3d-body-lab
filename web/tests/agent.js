// What the tests share that call the tools of the page the way an agent does.
import { readFileSync } from 'node:fs'
import { withText } from '../../scripts/lib/glb.mjs'
import { call } from '../../scripts/lib/webmcp.mjs'
import { give } from './studio.js'

export { call }
export const REFUSED = { ok: false }
/** A file the way an agent sends it. */
export const sent = bytes => Buffer.from(bytes).toString('base64')
/** The name another program could give the right elbow, and a GLB file that calls it so. */
export const THEIR_ELBOW = 'Bone007'
export const elbowRenamed = glb => withText(glb, text => text.replaceAll('"Elbow.R"', `"${THEIR_ELBOW}"`))

export const set = (page, id, value) => call(page, 'set_value', { id, value })
/** One movement or measurement, with its value and its range. */
export const row = async (page, id) => (await call(page, 'describe_body')).values.find(known => known.id === id)
/** What a tool answers, and the file it hands to the browser. */
export async function given(page, name, input) {
  let answer
  const { name: called, path } = await give(page, async () => { answer = await call(page, name, input) })
  return { answer, name: called, bytes: readFileSync(path) }
}
