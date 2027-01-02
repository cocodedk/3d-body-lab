// The five muscles the source lacks, as sheets (#163). Their holding places follow assets/muscles-map.json. A place is written in
// millimetres of our axes in the source, near the bone it holds on to, and then taken to the nearest place on that bone. One with no
// bone stays where it is written.
import { Vector3 } from 'three'
import { aroundLine, sheet, straight } from './muscle-sheet.mjs'
import { solidOf } from './solid.mjs'

const METRES = 0.001
const HIP = 'Left hip bone'
const MANDIBLE = 'Mandible'
const TEMPORAL = 'Left temporal bone'
const HUMERUS = 'Left humerus'
const EXTERNAL = 'external oblique'
/** The trunk lies around a line up and down in its middle, this far forward. */
const aroundTrunk = aroundLine(0, 60 * METRES)
const ribs = (...numbers) => numbers.map(number => `Left ${number} rib`)

const SHEETS = {
  'latissimus dorsi': {
    from: [['Seventh thoracic vertebra', 0, 1187, -5], ['Tenth thoracic vertebra', 0, 1110, 0], ['First lumbar vertebra', 0, 1035, 10], ['Fourth lumbar vertebra', 0, 950, 15], ['Sacrum', 8, 890, 5], [HIP, 75, 940, 20], ['Left twelfth rib', 84, 1012, 59], ['Left tenth rib', 118, 1050, 90]],
    to: [[HUMERUS, 166, 1298, 92], [HUMERUS, 167, 1293, 92], [HUMERUS, 168, 1288, 92], [HUMERUS, 169, 1282, 92], [HUMERUS, 170, 1276, 92], [HUMERUS, 171, 1270, 92], [HUMERUS, 172, 1264, 92], [HUMERUS, 173, 1258, 92]],
    thick: 9, outward: aroundTrunk, laid: [0, 0.75],
    over: [...ribs('seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth'), 'Left scapula', 'serratus anterior', 'teres major', 'iliocostalis lumborum', 'longissimus thoracis', EXTERNAL],
  },
  'rectus abdominis': {
    from: [[HIP, 6, 785, 140], [HIP, 15, 790, 140], [HIP, 24, 793, 140]],
    to: [['Xiphoid process', 6, 1172, 215], ['Left seventh costal cartilage', 35, 1165, 215], ['Left sixth costal cartilage', 60, 1165, 215], ['Left fifth costal cartilage', 72, 1182, 210]],
    thick: 12, outward: straight(0, 0, 1), under: [EXTERNAL], laid: [0, 0.85],
  },
  'internal oblique': {
    from: [[HIP, 90, 955, 45], [HIP, 115, 955, 75], [HIP, 138, 930, 105], [HIP, 130, 895, 139]],
    to: [['Left twelfth rib', 80, 1014, 58], ['Left eleventh rib', 106, 1010, 94], ['Left tenth rib', 117, 1028, 117], [null, 75, 960, 195], [null, 60, 850, 175]],
    thick: 8, outward: aroundTrunk, under: [EXTERNAL],
  },
  masseter: {
    from: [[TEMPORAL, 64, 1500, 112], ['Left zygomatic bone', 62, 1496, 125], ['Left zygomatic bone', 50, 1481, 146]],
    to: [[MANDIBLE, 48, 1452, 95], [MANDIBLE, 46, 1440, 105], [MANDIBLE, 42, 1436, 122]],
    thick: 13, outward: straight(1, 0, 0), over: [MANDIBLE],
  },
  temporalis: {
    from: [[TEMPORAL, 72, 1530, 55], ['Left parietal bone', 74, 1560, 50], ['Left parietal bone', 70, 1585, 75], ['Left parietal bone', 62, 1590, 100], ['Frontal bone', 58, 1572, 125], ['Frontal bone', 55, 1545, 135]],
    to: [[MANDIBLE, 46, 1498, 112], [MANDIBLE, 46, 1500, 114], [MANDIBLE, 46, 1502, 116], [MANDIBLE, 46, 1502, 118], [MANDIBLE, 46, 1500, 120], [MANDIBLE, 46, 1496, 122]],
    thick: 9, outward: straight(1, 0, 0), over: [TEMPORAL, 'Left parietal bone', 'Frontal bone', 'Sphenoid bone'], laid: [0, 0.6],
  },
}

/** The meshes of the five, by the names of the muscles. `meshOf` gives the mesh of a bone or of a muscle of the source by its name. */
export const shapedByHand = meshOf => new Map(Object.entries(SHEETS).map(([name, { from, to, thick, over = [], under = [], ...rest }]) => {
  const [starts, ends] = [from, to].map(line => line.map(([bone, ...place]) => {
    const at = new Vector3(...place).multiplyScalar(METRES)
    return bone ? solidOf(meshOf(bone)).nearest(at).at : at
  }))
  return [name, sheet({ from: starts, to: ends, thick: thick * METRES, over: over.map(meshOf), under: under.map(meshOf), ...rest })]
}))
