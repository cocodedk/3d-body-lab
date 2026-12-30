// J02: Bloodshot photographs the studio's still body, with the left hand red, the right foot blue and a metre of its own beside it.
// `node scripts/check-views.mjs <Bloodshot checkout> [program that runs it, such as a sandbox]`; the pictures stay in build/views/.
// Each picture is compared with what that camera has to see, worked out here from the file alone.
import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { BoxGeometry } from 'three'
import { report } from './lib/arm-reader.mjs'
import { checkoutOf } from './lib/bloodshot.mjs'
import { marked } from './lib/marked.mjs'
import { partsOf } from './lib/glb.mjs'
import { readPng, seen } from './lib/photo.mjs'
import { BODY, openStudio, pose } from './lib/studio.mjs'

const FOLDER = 'build/views'
const FILM = 'limb_views'
const pictureOf = name => `${FOLDER}/${name.replaceAll(' ', '-')}.png`
/** The left arm out to the side, so that head and hand are in one picture. */
const POSE = { 'shoulder-side.L': -90 }
/** The film shows them in this order, each for a second. */
const VIEWS = {
  'head and left arm': { eye: [0.4, 1.715, 4], target: [0.4, 1.715, 0], fov: 10.14 },
  'left hand': { eye: [0.9, 1.9, 1], target: [0.9, 1.41, 0.02], fov: 16 },
  feet: { eye: [0, 1.2, 3], target: [0, 0.06, 0.12], fov: 6 },
}
const FRAMES_A_SECOND = 60
const frameOf = view => (view + 0.5) * FRAMES_A_SECOND
const [METRE, ARROW] = [{ from: [0, 1.85, -0.005], to: [1, 1.86, 0.005] }, { from: [-0.01, 0, 0.22], to: [0.01, 0.01, 0.3] }]
const GREEN = [0.02, 0.6, 0.05]
/** Light comes from everywhere, so a colour is only darker in a fold. Red and blue light from beside it changes it a little. */
const SAME_COLOUR = 0.99
const EDGE_PIXELS = 2
const MOST_WRONG = 0.0005
/** What has less colour than this shows only the light on it, and has to be dark. */
const [BLACK, DARK] = [0.01, 0.1]
const LARGEST_ERROR = 0.000001

const rounded = value => Number.isInteger(value) ? `${value}.0` : `${value}`
const v = place => `at(${place.map(rounded).join(', ')})`

function fixture() {
  const { editor } = openStudio([BODY])
  pose(editor, POSE)
  return marked(editor.glb(false).file, editor.glb(true).file)
}

/** Runs the film in the checkout, and gives what it printed. */
function photograph(checkout, runner, file) {
  const film = `${checkout}/src/examples/studies/${FILM}.blood`
  const run = (program, ...given) => execFileSync(...(runner ? [runner, [program, ...given]] : [program, given]), { cwd: checkout, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
  const text = readFileSync('probes/bloodshot_views.blood', 'utf8')
    .replace('{{views}}', Object.values(VIEWS).map(({ eye, target, fov }) => `View { eye: ${v(eye)}, target: ${v(target)}, fov: ${rounded(fov)} }`).join(', '))
    .replace('{{metre}}', `${v(METRE.from)}, ${v(METRE.to)}`).replace('{{green}}', v(GREEN)).replace('{{arrow}}', `${v(ARROW.from)}, ${v(ARROW.to)}`)
  mkdirSync(`${checkout}/src/examples/studies`, { recursive: true })
  writeFileSync(film, text)
  writeFileSync(`${checkout}/target/limb-views.glb`, file)
  try {
    run('./scripts/bloodshot', 'build', FILM)
    const printed = run(`./target/${FILM}`, '--stills', 'target/limb-views', '--at', Object.keys(VIEWS).map((_, i) => `f${frameOf(i)}`).join())
    Object.keys(VIEWS).forEach((name, i) => copyFileSync(`${checkout}/target/limb-views/f${frameOf(i)}.png`, pictureOf(name)))
    return printed
  } finally {
    rmSync(film, { force: true })
  }
}

function boxOf({ from, to }, material) {
  const box = new BoxGeometry(...to.map((far, axis) => far - from[axis])).translate(...to.map((far, axis) => (far + from[axis]) / 2))
  return { points: box.attributes.position.array, triangles: box.index.array, material }
}

const alike = (a, b) => a.reduce((sum, value, i) => sum + value * b[i], 0) / (Math.hypot(...a) * Math.hypot(...b))
/** The outermost two pixels of a colour are mixed with their neighbours. */
const inside = (materials, at, width) => {
  for (let step = -EDGE_PIXELS; step <= EDGE_PIXELS; step++) if (materials[at + step] !== materials[at] || materials[at + step * width] !== materials[at]) return false
  return true
}

/** True when light of this colour can come from this material and from none that looks different. */
function isLike(found, own, looks) {
  if (Math.max(...own) < BLACK) return Math.max(...found) <= DARK
  if (alike(found, own) >= SAME_COLOUR) return true
  const nearest = looks.reduce((best, { colour }) => alike(found, colour) > alike(found, best) ? colour : best, own)
  return alike(nearest, own) >= SAME_COLOUR
}

/** Compares a picture with what is at each of its pixels. */
function compare(name, { width, key, light }, materials, looks) {
  const counts = looks.map(() => ({ all: 0, wrong: 0, known: new Map() }))
  for (let at = EDGE_PIXELS * width; at < materials.length - EDGE_PIXELS * width; at++) {
    if (!inside(materials, at, width)) continue
    const [count, colour] = [counts[materials[at]], key(at)]
    count.all++
    if (!count.known.has(colour)) count.known.set(colour, isLike(light(at), looks[materials[at]].colour, looks))
    if (!count.known.get(colour)) count.wrong++
  }
  counts.forEach(({ all, wrong }, i) => { if (all) report(wrong <= all * MOST_WRONG, `${name}: ${looks[i].name}, ${wrong} of ${all} pixels are another colour`) })
}

const checkout = checkoutOf(process.argv[2])
mkdirSync(FOLDER, { recursive: true })
const file = fixture()
writeFileSync(`${FOLDER}/fixture.glb`, file)
const printed = photograph(checkout, process.argv[3], file)

const { json, read } = partsOf(file)
const [{ primitives }] = json.meshes
const materials = primitives.map(({ material }) => json.materials[material])
const values = materials.map(({ pbrMetallicRoughness: { baseColorFactor, roughnessFactor, metallicFactor } }) => [...baseColorFactor.slice(0, 3), roughnessFactor, metallicFactor])
const opened = [...printed.matchAll(/^PART (.*)$/gm)].map(([, line]) => line.split(' ').map(Number))
report(opened.length === values.length && opened.every((part, i) => part.every((value, k) => Math.abs(value - values[i][k]) <= LARGEST_ERROR)),
  `Bloodshot opens ${opened.length} materials with their colour, roughness and metal`)

const looks = [{ name: 'background', colour: [1, 1, 1] }, ...materials.map(({ name }, i) => ({ name, colour: values[i].slice(0, 3) })), { name: 'metre and arrow', colour: GREEN }]
const parts = [
  ...primitives.map(({ attributes, indices }, i) => ({ points: read(attributes.POSITION), triangles: read(indices), material: i + 1 })),
  boxOf(METRE, looks.length - 1), boxOf(ARROW, looks.length - 1),
]
for (const [name, view] of Object.entries(VIEWS)) {
  const picture = readPng(readFileSync(pictureOf(name)))
  compare(name, picture, seen(view, [picture.width, picture.height], parts), looks)
}
