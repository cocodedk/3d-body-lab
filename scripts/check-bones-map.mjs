// #159: does every bone of the source have its place? `node scripts/check-bones-map.mjs`, by hand: it needs build/bones-source/.
//
// assets/bones-map.json says which joint of ours each bone mesh follows, and by what it is fitted:
// - `parts`: the concepts of the source whose meshes are taken. Some meshes are bones without being a "bone organ" there.
// - `middle_x`: the plane that halves the trunk and the head of the source.
// - `rules`: why a bone follows its joint, where that is not plain.
// - `landmarks`: places in the source, in its own millimetres: X to the left, Y to the back, Z up. One with the name of a joint is
//   that joint. Only the left side and the middle are listed; a right one is the left one mirrored at `middle_x`.
// - `bones`: one line for each mesh. `follows` is its joint. A long bone has `ends`, the two places it spans, and `across`, a line
//   that fixes its turn about its own length: the line through the same two joints of ours, or our X axis for an elbow or a knee.
//   Any other bone has `points`. A bone that is not used has the one that stands for it instead, in `mirror_of` or `same_as`.
import { readFileSync } from 'node:fs'
import { report } from './lib/arm-reader.mjs'
import { readJson } from './lib/blender.mjs'
import { MESHES, SOURCE } from './lib/bone-source.mjs'
import { sideOf } from './lib/starts.mjs'
import { openStudio } from './lib/studio.mjs'

const MIDDLE = 'middle'
const ENDINGS = { left: '.L', right: '.R' }

const { parts, landmarks, bones } = readJson('assets/bones-map.json')
const joints = openStudio([]).editor.bones.map(({ joint }) => joint)
const byFile = new Map(bones.map(bone => [bone.file, bone]))

/** The meshes of the source that belong to a concept we take. */
const rows = readFileSync(`${SOURCE}/isa_element_parts.txt`, 'utf8').split('\n').map(row => row.trimEnd().split('\t'))
const wanted = new Set(rows.filter(([concept]) => concept in parts).map(([, , file]) => file))

const named = file => /^# English name : (.*?)\r?$/m.exec(readFileSync(`${MESHES}/${file}.obj`, 'utf8'))?.[1]
const sideIn = name => /\b(left|right)\b/i.exec(name)?.[1].toLowerCase() ?? MIDDLE
const mirrored = name => name.replace(/right/, 'left').replace(/Right/, 'Left')
const known = place => place.replace(/\.R$/, ENDINGS.left) in landmarks

/** Whether the joint is on the side of the bone. Both sides of the trunk and the head follow joints of the middle. */
const onItsSide = ({ side, follows }) => !sideOf(follows) || follows.endsWith(ENDINGS[side])

/** Whether a bone says what it is fitted by, or which used bone stands for it. */
function placed({ name, side, follows, ends, across, points, mirror_of, same_as }) {
  const other = byFile.get(mirror_of ?? same_as)
  if (side === 'right') return !same_as && other?.side === 'left' && other.name === mirrored(name) && other.follows === follows.replace(/\.R$/, ENDINGS.left)
  if (same_as) return other?.name === name && !other.same_as && other.follows === follows
  const places = points ?? [...(ends ?? []), ...(across ?? [])]
  return places.length > 0 && places.every(known) && !ends === !across
}

function none(title, wrong) {
  report(wrong.length === 0, `${title}: ${wrong.length}${wrong.length ? ` (${wrong.join(', ')})` : ''}`)
}

const filesOf = some => some.map(({ file }) => file)
const repeated = names => names.filter((name, i) => name !== undefined && names.indexOf(name) !== i)

report(wanted.size > 0, `${wanted.size} bone meshes in the source, ${bones.length} entries`)
none('concepts not in the source', Object.keys(parts).filter(concept => !rows.some(([id]) => id === concept)))
none('source bones without an entry', [...wanted].filter(file => !byFile.has(file)))
none('entries without a source bone', filesOf(bones).filter(file => !wanted.has(file)))
none('files entered twice', repeated(filesOf(bones)))
none('left bones mirrored twice', repeated(bones.map(({ mirror_of }) => mirror_of)))
none('joints our skeleton does not have', bones.filter(({ follows }) => !joints.includes(follows)).map(({ file, follows }) => `${file} ${follows}`))
none('names or sides unlike the source', filesOf(bones.filter(({ file, name, side }) => wanted.has(file) && (named(file) !== name || sideIn(name) !== side))))
none('bones that follow the other side', filesOf(bones.filter(bone => !onItsSide(bone))))
none('bones that nothing places', filesOf(bones.filter(bone => !placed(bone))))

for (const [which, some] of Object.entries(Object.groupBy(bones, ({ side }) => side))) console.log(`     ${which}: ${some.length}`)
const following = Object.groupBy(bones, ({ follows }) => follows)
for (const joint of joints) if (following[joint]) console.log(`     ${joint}: ${following[joint].length}`)
