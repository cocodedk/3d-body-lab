// I05 to I07 and I10: takes a character made in Blender through the studio and back three times for every case of
// docs/verification.md. `node scripts/check-native.mjs [case]`; the files stay in build/native/.
//
// What Blender should show comes from Blender: the same character, posed there by hand, that never saw the studio.
import { readFileSync, writeFileSync } from 'node:fs'
import { CLIP, report } from './lib/arm-reader.mjs'
import { between, blender, compare, DEGREES, mm, readJson, runCases, throughBlender } from './lib/blender.mjs'
import { natives } from './lib/cycles.mjs'
import { apart } from './lib/nearest.mjs'
import { openStudio, pose } from './lib/studio.mjs'

const OUT = 'build/native'
/** Where a GLB file says how long its text is, and where that begins. */
const TEXT_LENGTH_AT = 12
const TEXT_AT = 20
/** The renamed bones in the order of RENAMED in probes/blender_native.py, by the names of the studio. */
const MATCHED = ['Neck', 'Head', ...['.L', '.R'].flatMap(side => ['Shoulder', 'Elbow', 'Wrist', 'Hip', 'Knee', 'Ankle'].map(joint => joint + side))]
const renamed = joint => `part_${String(MATCHED.indexOf(joint)).padStart(2, '0')}x`

/** The studio cannot hold every finger exactly as it comes, and names those beforehand; they are measured and not judged. */
const isFinger = bone => /^(f_|thumb)/.test(bone)
const TIP = ['f_index.02.L', 'f_index.03.L']

/** The character posed by hand in Blender. */
function made(path, stands) {
  writeFileSync(`${path}.pose.json`, JSON.stringify(stands))
  blender('blender_native', `${path}.pose.json`, `${path}.glb`)
  return readJson(`${path}.json`)
}

/** The colours and the like of a GLB file, as its text has them. */
const materialsIn = glb => {
  const { materials } = JSON.parse(new TextDecoder().decode(glb.subarray(TEXT_AT, TEXT_AT + new DataView(glb.buffer, glb.byteOffset).getUint32(TEXT_LENGTH_AT, true))))
  return JSON.stringify(materials)
}

/** Takes the pose of the character and keeps it. Says how far off each of its joints will be, as the artist is told. */
function takeIn(title, editor, glb) {
  const file = editor.poseFile(glb)
  const { names, pairs, clips, problem: unmatched } = editor.seePose(file)
  for (const joint of MATCHED) editor.pairJoint(file, pairs.findIndex(pair => pair.joint === joint), names.indexOf(renamed(joint)))
  const moment = { clip: Math.max(0, clips.findIndex(({ name }) => name === CLIP)), seconds: 0, fingers: true }
  const { off, problem } = editor.seePose(file, moment)
  const { stop } = editor.openPose(file, moment)
  const kept = editor.keepCharacter(file, glb, 'Native')
  editor.closePoseFile(file)
  report(unmatched && !problem && stop === 'free' && kept, `${title}: refused until matched by hand, then its pose is taken: ${stop}, ${off.length} joints up to ${Math.max(0, ...off.map(({ degrees }) => degrees)).toFixed(2)}° off`)
  return off
}

function run({ name, stands, cycles }) {
  const path = `${OUT}/${name.toLowerCase().replaceAll(' ', '-')}`
  made(path, stands)
  let glb = new Uint8Array(readFileSync(`${path}.glb`))
  const materials = materialsIn(glb)
  for (const [i, { movements, native }] of cycles.entries()) {
    const title = `${name} ${i + 1}`
    // A new studio each time, so that the pose can only come from the file.
    const { editor } = openStudio([0])
    editor.chooseRanges(true)
    const off = takeIn(title, editor, glb)
    if (i > 0) report(!off.length, `${title}: nothing more is off`)
    pose(editor, movements)
    const { file, verdict } = editor.characterGlb(glb)
    const wanted = made(`${path}-${i + 1}-wanted`, { ...stands, ...native })
    const goal = at => ({ frames: wanted[at].joints, movable: new Set(Object.keys(wanted[at].joints).filter(bone => !isFinger(bone))), surface: wanted[at].points })
    const back = throughBlender(`${path}-${i + 1}`, file, {})
    compare(`${title}, at rest`, back.rest, goal('rest'))
    compare(`${title}, back in Blender, ${verdict}, its own correction off`, back['key off'], goal('key off'))
    const [found, hand] = [back.reopened.joints, wanted.stands.joints]
    const [bend, asked] = [found, hand].map(joints => between(...TIP.map(bone => joints[bone])))
    report(Math.abs(bend - asked) <= DEGREES, `${title}: the left index fingertip is bent by ${bend.toFixed(2)}°, by hand ${asked.toFixed(2)}°`)
    console.log(`      its fingers: up to ${Math.max(...Object.keys(hand).filter(isFinger).map(bone => between(found[bone], hand[bone]))).toFixed(2)}° from where they stand by hand`)
    console.log(`      its own correction, as the file has it: skin up to ${mm(apart(back.reopened.points, wanted.stands.points))} off`)
    blender('blender_onto', `${path}.blend`, `${path}-${i + 1}.in.glb`, `${path}-${i + 1}-onto.json`)
    compare(`${title}, put onto the first project`, readJson(`${path}-${i + 1}-onto.json`), goal('stands'))
    report(materialsIn(back.glb) === materials, `${title}: its materials are as they were`)
    glb = back.glb
  }
}

await runCases(natives, OUT, run)
