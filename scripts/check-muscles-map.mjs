// #163: does every muscle say where it holds on? `node scripts/check-muscles-map.mjs`, by hand: it needs build/bones-source/.
//
// assets/muscles-map.json is written by hand, after an anatomy book where `source` names one:
// - `muscles`: one entry for each muscle of the left side or the middle; a right one is the left one mirrored.
//   - `heads`: its parts. `files` are the meshes of the source, none for a muscle that is shaped by hand. `from` and `to` are the bones
//     it starts and ends on, by their names in assets/bones-map.json, each with the `place` on that bone in words. `onto` is what it
//     holds on to that is no bone, where there is such a thing.
//   - `crosses`: the joints of ours it passes, so whose bend changes its length.
//   - Where a mesh stops short of where the muscle ends in the body, the end of the mesh counts, in `from`, `to` and `crosses`, and
//     `note` says so.
//   - `broad`: it is a flat sheet, not a belly between two ends.
// - `left_out`: the muscle meshes of the left side and the middle that are not used, by the reason.
import { existsSync } from 'node:fs'
import { none, repeated, report } from './lib/arm-reader.mjs'
import { readJson } from './lib/blender.mjs'
import { MESHES } from './lib/bone-source.mjs'
import { openStudio } from './lib/studio.mjs'

const { muscles, left_out: leftOut } = readJson('assets/muscles-map.json')
const bones = new Set(readJson('assets/bones-map.json').bones.filter(({ side, same_as }) => side !== 'right' && !same_as).map(({ name }) => name))
const joints = new Set(openStudio([]).editor.bones.map(({ joint }) => joint))

const heads = muscles.flatMap(({ muscle, heads: parts }) => parts.map(head => ({ ...head, ends: [...head.from, ...head.to], title: `${muscle}, ${head.name}` })))
const used = heads.flatMap(({ files }) => files)
const unused = Object.values(leftOut).flat()
const meshes = [...used, ...unused]
const titles = some => some.map(({ title }) => title)

report(muscles.length > 0, `${muscles.length} muscles with ${heads.length} heads, ${used.length} meshes used and ${unused.length} left out`)
none('muscles without a head', muscles.filter(({ heads: parts }) => !parts.length).map(({ muscle }) => muscle))
none('muscles entered twice', repeated(muscles.map(({ muscle }) => muscle)))
none('meshes entered twice', repeated(meshes))
none('meshes the source does not have', meshes.filter(file => !existsSync(`${MESHES}/${file}.obj`)))
none('bones the skeleton does not have', [...new Set(heads.flatMap(({ ends }) => ends).map(({ bone }) => bone).filter(bone => !bones.has(bone)))])
none('ends without a place on the bone', titles(heads.filter(({ ends }) => ends.some(({ place }) => !place))))
none('heads that hold on to nothing at one end', titles(heads.filter(({ from, to, onto = [] }) => (!from.length || !to.length) && !onto.length)))
none('joints our skeleton does not have', [...new Set(muscles.flatMap(({ crosses }) => crosses).filter(joint => !joints.has(joint)))])
none('muscles without a source for their ends', muscles.filter(({ source }) => !source).map(({ muscle }) => muscle))
