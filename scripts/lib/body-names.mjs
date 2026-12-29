// Which marker and which weights of the MakeHuman mesh belong to which joint of ours. One side; `l`/`.L` becomes `r`/`.R`.
/** Pairs of our name and the mesh's, joint after joint along each finger or toe and then its tip. */
const digits = (names, part, joints) => names.flatMap((name, i) => {
  const count = joints(i)
  return Array.from({ length: count + 1 }, (_, k) => [k < count ? `${name}${k + 1}` : `${name}Tip`, `${part}-${i + 1}-${k + 1}`])
})
export const fingers = digits(['Thumb', 'Index', 'Middle', 'Ring', 'Little'], 'finger', () => 3)
export const toes = digits(['BigToe', 'Toe2', 'Toe3', 'Toe4', 'Toe5'], 'toe', i => (i === 0 ? 2 : 3))

const SIDED_MARKERS = {
  Eye: 'eye', Collar: 'clavicle', Shoulder: 'shoulder', Elbow: 'elbow', Wrist: 'hand', Hip: 'upper-leg', Knee: 'knee', Ankle: 'ankle',
  ...Object.fromEntries([...fingers, ...toes]),
}
const MARKERS = { Pelvis: 'pelvis', Neck: 'neck', Head: 'head' }

export const SIDES = ['L', 'R']

/** Our joint to the marker cube of the mesh. */
export const markers = {
  ...Object.fromEntries(Object.entries(MARKERS).map(([ours, theirs]) => [ours, `joint-${theirs}`])),
  ...Object.fromEntries(SIDES.flatMap(side =>
    Object.entries(SIDED_MARKERS).map(([ours, theirs]) => [`${ours}.${side}`, `joint-${side.toLowerCase()}-${theirs}`]))),
}

const TRUNK = {
  root: ['Pelvis'], pelvis: ['Pelvis'], spine05: ['Pelvis'], spine04: ['Pelvis', 'Spine'], spine03: ['Spine'],
  spine02: ['Spine', 'Chest'], spine01: ['Chest'], breast: ['Chest'], neck01: ['Neck'], neck02: ['Neck'],
}
const LIMBS = {
  clavicle: 'Collar', shoulder01: 'Collar',
  upperarm01: 'Shoulder', upperarm02: 'Shoulder', lowerarm01: 'Elbow', lowerarm02: 'Elbow', wrist: 'Wrist',
  metacarpal1: 'Wrist', metacarpal2: 'Wrist', metacarpal3: 'Wrist', metacarpal4: 'Wrist',
  upperleg01: 'Hip', upperleg02: 'Hip', lowerleg01: 'Knee', lowerleg02: 'Knee', foot: 'Ankle',
  ...Object.fromEntries([...fingers, ...toes].map(([ours, theirs]) => [theirs.replace('-', ''), ours])),
}

/**
 * Our joints that share one of the mesh's weight lists evenly. Its many face bones all move with our head. `Collar` is
 * not a joint of ours: it only helps to bring the shoulders down, and its points then follow the chest.
 */
export function follows(name) {
  const [part, side] = name.split('.')
  if (part in LIMBS) return [`${LIMBS[part]}.${side}`]
  return TRUNK[part] ?? ['Head']
}
