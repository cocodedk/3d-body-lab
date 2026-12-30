// J04: `node scripts/install-bloodshot.mjs <Bloodshot checkout>` puts the core of the studio there as the package `limb`, so that
// a film scene can open a project file of the studio and turn its joints. Run it again after a change here.
import { checkoutOf, install } from './lib/bloodshot.mjs'

const checkout = checkoutOf(process.argv[2])
install(checkout)
console.log(`The package limb is in ${checkout}`)
