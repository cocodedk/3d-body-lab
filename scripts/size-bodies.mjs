// Writes core/sizes.blood: our neutral skeleton sized to each of the other bodies. The first step of `npm run body`.
import { writeFileSync } from 'node:fs'
import { meshOf } from './lib/body-source.mjs'
import { bodyNames, neutralOffsets } from './lib/resting-joints.mjs'
import { sizedOffsets } from './lib/size-skeleton.mjs'
import { placed, scaleOf } from './lib/stand-body.mjs'

const DECIMALS = 4 // A tenth of a millimetre.

const ours = await neutralOffsets()
const neutralMesh = await meshOf('neutral')
const scale = scaleOf(neutralMesh)
const neutral = placed(neutralMesh, scale)
const [, ...others] = await bodyNames()

const rows = async name => Object.entries(sizedOffsets(ours, neutral, placed(await meshOf(name), scale)))
  .map(([part, offset]) => `            ("${part}", v3(${offset.toArray().map(value => (Number(value.toFixed(DECIMALS)) + 0).toFixed(DECIMALS)).join(', ')}))`)
const arms = await Promise.all(others.map(async (name, i) => `        // ${name}\n        ${i + 1} => [\n${(await rows(name)).join('\n')}\n        ],`))

writeFileSync('core/sizes.blood', `namespace limb

// Made by \`npm run body\` from the MakeHuman body shapes. Do not edit by hand. The rule is in docs/body.md.

priv fn sized_offsets(kind: u64) -> Vec<(str, Vec3)> {
    match kind {
${arms.join('\n')}
        _ => [],
    }
}
`)
