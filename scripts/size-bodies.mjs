// Writes core/sizes.blood: our neutral skeleton sized to each of the other bodies. The first step of `npm run body`.
import { writeFileSync } from 'node:fs'
import { meshOf } from './lib/body-source.mjs'
import { bodies, neutralOffsets } from './lib/resting-joints.mjs'
import { sizedOffsets } from './lib/size-skeleton.mjs'
import { placed } from './lib/stand-body.mjs'

const DECIMALS = 4 // A tenth of a millimetre.

const ours = neutralOffsets()
const neutral = placed(await meshOf('neutral'))
const [, ...others] = bodies

const rows = async id => Object.entries(sizedOffsets(ours, neutral, placed(await meshOf(id))))
  .map(([part, offset]) => `            ("${part}", v3(${offset.toArray().map(value => (Number(value.toFixed(DECIMALS)) + 0).toFixed(DECIMALS)).join(', ')}))`)
const arms = await Promise.all(others.map(async ({ id }, i) => `        // ${id}\n        ${i + 1} => [\n${(await rows(id)).join('\n')}\n        ],`))

writeFileSync('core/sizes.blood', `namespace limb

// Made by \`npm run body\` from the MakeHuman body shapes. Do not edit by hand. The rule is in docs/body.md.

priv fn sized_offsets(kind: u64) -> Vec<(str, Vec3)> {
    match kind {
${arms.join('\n')}
        _ => [],
    }
}
`)
