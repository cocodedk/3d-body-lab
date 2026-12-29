// J01 and P04: `scripts/probe-bloodshot.sh <Bloodshot checkout>` takes both arms through Bloodshot.
// The checkout must be at the pinned commit, with its own compiler installed by its scripts/install-toolchain.sh.
// Its GLB reader and writer are plain Blood, so the graphics C code is left out of the link; nothing else changes,
// and the checkout is put back afterwards.
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const PINNED = 'e09f8ba64bf775b39b5f65c6cafebcb3e2997478'
const RETURNED = 'build/bloodshot/arm-from-bloodshot.glb'
const LINUX_LINK = /^ {8}linux: Link \{\n[\s\S]*?^ {8}\}\n/m
const NO_LINK = '        linux: Link { libs: ["m"] }\n'

const checkout = resolve(process.argv[2] ?? '.')
const commit = execFileSync('git', ['-C', checkout, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim()
if (commit !== PINNED) throw new Error(`${checkout} must be a Bloodshot checkout at ${PINNED}`)
const [toolchain] = readdirSync(`${checkout}/.toolchain`).filter(name => name.startsWith('blood-'))
const compiler = `${checkout}/.toolchain/${toolchain}/bin`

const files = {
  still: readFileSync('fixtures/arm-static.glb'),
  skinned: readFileSync('fixtures/arm-skinned.glb'),
}
const probe = readFileSync('probes/bloodshot_arm_tests.blood', 'utf8')
  .replaceAll(/\{\{(\w+)(\.length)?\}\}/g, (_, name, length) => length ? files[name].length : [...files[name]].join(','))

const placed = `${checkout}/src/geometry/io/limb_probe_tests.blood`
const manifests = ['src/package.blood', 'pkg/ui/package.blood'].map(name => {
  const path = `${checkout}/${name}`
  return { path, text: readFileSync(path, 'utf8') }
})
let run
try {
  writeFileSync(placed, probe)
  for (const { path, text } of manifests) writeFileSync(path, text.replace(LINUX_LINK, NO_LINK))
  run = spawnSync(`${compiler}/blood`, ['test', '-k', 'limb probe', '--show-output'], {
    cwd: checkout, encoding: 'utf8', maxBuffer: 1e8, env: { ...process.env, BLOOD_STD_STORE: `${compiler}/std-store` },
  })
} finally {
  rmSync(placed)
  for (const { path, text } of manifests) writeFileSync(path, text)
}

const output = run.stdout + run.stderr
const hex = output.match(/FILE ([0-9a-f]+)/)?.[1]
if (run.status !== 0 || !hex) throw new Error(`the probe did not finish:\n${output.slice(0, 3000)}`)
console.log(`PROBE Bloodshot ${commit}, compiler ${toolchain}`)
for (const [line] of output.matchAll(/PROBE [^"\n]*/g)) console.log(line)
mkdirSync('build/bloodshot', { recursive: true })
writeFileSync(RETURNED, Buffer.from(hex, 'hex'))
execFileSync('node', ['scripts/check-return.mjs', RETURNED, 'still'], { stdio: 'inherit' })
