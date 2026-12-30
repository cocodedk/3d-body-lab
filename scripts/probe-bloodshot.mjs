// J01 and P04: `scripts/probe-bloodshot.sh <Bloodshot checkout>` takes both arms through Bloodshot.
// The checkout needs its own compiler, installed by its scripts/install-toolchain.sh.
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { checkoutOf, runProbe } from './lib/bloodshot.mjs'

const RETURNED = 'build/bloodshot/arm-from-bloodshot.glb'

const checkout = checkoutOf(process.argv[2])
const files = {
  still: readFileSync('fixtures/arm-static.glb'),
  skinned: readFileSync('fixtures/arm-skinned.glb'),
}
const probe = readFileSync('probes/bloodshot_arm_tests.blood', 'utf8')
  .replaceAll(/\{\{(\w+)(\.length)?\}\}/g, (_, name, length) => length ? files[name].length : [...files[name]].join(','))

const output = runProbe(checkout, 'limb probe', probe)
for (const [line] of output.matchAll(/PROBE [^"\n]*/g)) console.log(line)
const [, hex] = output.match(/FILE ([0-9a-f]+)/)
mkdirSync('build/bloodshot', { recursive: true })
writeFileSync(RETURNED, Buffer.from(hex, 'hex'))
execFileSync('node', ['scripts/check-return.mjs', RETURNED, 'still'], { stdio: 'inherit' })
