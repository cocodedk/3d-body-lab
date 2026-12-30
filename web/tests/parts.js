// The bodies, regions and movements of the page, from its own words, so that a new one is tested without a change here.
import { BODIES as NAMES, allRows, rowLabel } from '../src/words.ts'
import { jointName, regionOf } from '../src/names.ts'
import { openStudio } from '../../scripts/lib/studio.mjs'

const { editor } = openStudio([])
const rows = allRows(editor)

export const BODIES = editor.bodies.map(({ id }) => NAMES[id])
/** How many points the hair of every body has. */
export const HAIR_POINTS = editor.hair.points
export const REGIONS = [...new Set(rows.map(({ joint }) => regionOf(joint)))]
/** The regions with something that turns, and so has a handle. */
export const TURNING = [...new Set(rows.filter(({ kind }) => kind === 'motion').map(({ joint }) => regionOf(joint)))]
/** True for a movement that the page shows with the other sign than the core. */
export const isFlipped = (part, label) => rows.some(row => jointName(row.joint) === part && rowLabel(row) === label && row.scale < 0)
