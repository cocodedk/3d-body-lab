// What the two checks through Blender share: running it, and comparing what it shows with what it should show.
import { execFile, execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { Quaternion, Vector3 } from 'three'
import { report } from './arm-reader.mjs'
import { apart } from './nearest.mjs'

const JOINT_METRES = 0.002
const EYE_METRES = 0.00001
export const SKIN_METRES = 0.003
export const DEGREES = 0.5
/** The correction of a fold reaches less far than this from its joint. */
const FOLD_METRES = 0.35
const PLACE = 3

export const turnOf = frame => new Quaternion(...frame.slice(PLACE))
/** The degrees between the turns of two joints. */
export const between = (one, other) => turnOf(one).angleTo(turnOf(other)) * 180 / Math.PI
export const mm = (metres, digits = 4) => `${(metres * 1000).toFixed(digits)} mm`

/** Runs one of the probes in Blender. */
export const blender = (probe, ...files) =>
  execFileSync('blender', ['--background', '--factory-startup', '--python-exit-code', '1', '--python', `probes/${probe}.py`, '--', ...files], { stdio: ['ignore', 'ignore', 'inherit'] })

export const readJson = file => JSON.parse(readFileSync(file, 'utf8'))

/** Sends one file through Blender, where some joints are turned. `path` is where its files go, without an ending. */
export function throughBlender(path, glb, turns) {
  const [source, edits, out] = ['in.glb', 'edits.json', 'glb'].map(ending => `${path}.${ending}`)
  writeFileSync(source, glb)
  writeFileSync(edits, JSON.stringify(turns))
  blender('blender_body', source, edits, out)
  return { ...readJson(`${path}.json`), glb: new Uint8Array(readFileSync(out)) }
}

/** Compares what Blender shows with what it should. `movable` are the joints whose turns are judged. The folds of a joint that was turned there cannot be corrected for the new pose, so
 * near those the skin is measured and not judged. */
export function compare(title, { joints, points }, { frames, movable, surface }, turned = []) {
  let [place, eyes, degrees] = [0, 0, 0]
  for (const [joint, [x, y, z, ...turn]] of Object.entries(frames)) {
    const found = joints[joint]
    if (!found) return report(false, `${title}: ${joint} is missing`)
    const away = new Vector3(x, y, z).distanceTo(new Vector3(...found))
    if (joint.toLowerCase().startsWith('eye.')) eyes = Math.max(eyes, away)
    else place = Math.max(place, away)
    // A helper bone, such as the one that turns half as far as the shoulder, is not turned along in the other program.
    if (movable.has(joint)) degrees = Math.max(degrees, between(found, [x, y, z, ...turn]))
  }
  const skin = apart(points, surface, (...at) => turned.every(joint => new Vector3(...frames[joint]).distanceTo(new Vector3(...at)) > FOLD_METRES))
  report(place <= JOINT_METRES && eyes <= EYE_METRES && degrees <= DEGREES && skin <= SKIN_METRES,
    `${title}: joints within ${mm(place)}, eyes ${mm(eyes)}, ${degrees.toFixed(4)}°, skin ${mm(skin)}`)
}

/** Compares how far a fingertip is bent, between the last two joints of the finger. */
export function compareTip(title, found, wanted, tip) {
  const [bend, asked] = [found, wanted].map(joints => between(...tip.map(joint => joints[joint])))
  report(Math.abs(bend - asked) <= DEGREES, `${title}: the left index fingertip is bent by ${bend.toFixed(2)}°, by hand ${asked.toFixed(2)}°`)
}

/** Runs the case named on the command line, or each of them in a process of its own, all at the same time. */
export async function runCases(cases, folder, run) {
  mkdirSync(folder, { recursive: true })
  const [, script, chosen] = process.argv
  if (chosen) return run(cases.find(({ name }) => name === chosen))
  await Promise.all(cases.map(({ name }) => new Promise(done => execFile(process.execPath, [script, name], (error, out, problems) => {
    console.log(out + problems)
    if (error) process.exitCode = 1
    done()
  }))))
}
