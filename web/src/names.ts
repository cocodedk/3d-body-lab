// What an artist calls each joint and each movement.

/** An id without its side: `elbow-bend.R` is `elbow-bend`. */
export const baseOf = (id: string) => id.split('.')[0]!

const SIDES: Record<string, string> = { L: 'Left', R: 'Right' }
const JOINTS: Record<string, string> = {
  Shoulder: 'shoulder', Elbow: 'elbow', Wrist: 'wrist', Hip: 'hip', Knee: 'knee', Ankle: 'ankle', Spine: 'Torso', Eye: 'eye', Pelvis: 'Whole body',
  Thumb1: 'thumb, base', Thumb2: 'thumb, knuckle', Thumb3: 'thumb, tip', BigToe1: 'big toe, base', BigToe2: 'big toe, tip',
}
const DIGITS: Record<string, string> = {
  Index: 'index finger', Middle: 'middle finger', Ring: 'ring finger', Little: 'little finger',
  Toe2: 'second toe', Toe3: 'third toe', Toe4: 'fourth toe', Toe5: 'little toe',
}
const PLACES = ['', 'base', 'middle joint', 'tip']
const REGIONS: [RegExp, string][] = [[/^(Shoulder|Elbow|Wrist)/, 'arm'], [/^(Hip|Knee|Ankle)/, 'leg'], [/Toe/, 'toes'], [/^(Thumb|Index|Middle|Ring|Little)/, 'hand']]
const BOTH_SIDES = [[/^Pelvis/, 'Body'], [/^Eye/, 'Eyes'], [/./, 'Torso and neck']] as const

function partName(part: string) {
  const digit = DIGITS[part.slice(0, -1)]
  return JOINTS[part] ?? (digit ? `${digit}, ${PLACES[Number(part.at(-1))]}` : part)
}

const sideOf = (joint: string) => SIDES[joint.split('.')[1] ?? '']

export function jointName(joint: string) {
  const side = sideOf(joint)
  const name = partName(baseOf(joint))
  return side ? `${side} ${name}` : name
}

const PARTS: Record<string, string> = {
  Pelvis: 'hips', Spine: 'waist', Chest: 'chest', Neck: 'neck', Head: 'head', Eye: 'eye', Hip: 'thigh', Knee: 'lower leg', Ankle: 'foot',
  Shoulder: 'upper arm', ShoulderMiddle: 'shoulder', Elbow: 'forearm', ForearmMiddle: 'forearm', ForearmEnd: 'forearm', Wrist: 'hand', Thumb: 'thumb', BigToe: 'big toe',
}

/** The part of the body that hangs from a bone, for use in a sentence. */
export function partOf(bone: string) {
  const base = baseOf(bone)
  const name = PARTS[base] ?? PARTS[base.slice(0, -1)] ?? DIGITS[base.slice(0, -1)] ?? base
  const side = sideOf(bone)
  return side ? `${side.toLowerCase()} ${name}` : name
}

/** The part of the body a joint is listed under. */
export function regionOf(joint: string) {
  const region = REGIONS.find(([pattern]) => pattern.test(joint))?.[1]
  return region ? `${sideOf(joint)} ${region}` : BOTH_SIDES.find(([pattern]) => pattern.test(joint))![1]
}

/** True for the palm, the fingers and the thumb. */
export const isHand = (joint: string) => /^Wrist/.test(joint) || REGIONS[3]![0].test(joint)

interface Move {
  /** What a positive and a negative number on screen do. */
  plus: string
  minus?: string
  /** The source prints the direction an artist thinks of first as a negative number. */
  flipped?: boolean
}

const MOVES: Record<string, Move> = {
  'shoulder-lift': { plus: 'Forward', minus: 'Back' },
  'shoulder-side': { plus: 'Out', minus: 'In', flipped: true },
  'shoulder-turn': { plus: 'Forearm in', minus: 'Forearm out' },
  'elbow-bend': { plus: 'Bend' },
  'forearm-turn': { plus: 'Palm down', minus: 'Palm up' },
  'wrist-bend': { plus: 'Bend in', minus: 'Bend back' },
  'wrist-side': { plus: 'To thumb', minus: 'To little finger' },
  'hip-lift': { plus: 'Forward', minus: 'Back' },
  'hip-side': { plus: 'Out', minus: 'In', flipped: true },
  'hip-turn': { plus: 'Turn in', minus: 'Turn out' },
  'knee-bend': { plus: 'Bend', flipped: true },
  'ankle-bend': { plus: 'Toes up', minus: 'Toes down' },
  'torso-bend': { plus: 'Forward', minus: 'Back', flipped: true },
  'torso-side': { plus: 'To the right', minus: 'To the left' },
  'torso-turn': { plus: 'Turn left', minus: 'Turn right' },
  'foot-roll': { plus: 'Roll in', minus: 'Roll out' },
  'middle-base-spread': { plus: 'To thumb', minus: 'To little finger' },
  'thumb-base-spread': { plus: 'Away from palm' },
  'thumb-base-opposition': { plus: 'Turn to face the fingers' },
  'eye-side': { plus: 'Out', minus: 'In' },
  'eye-lift': { plus: 'Up', minus: 'Down' },
  'neck-side': { plus: 'To the right', minus: 'To the left', flipped: true },
  'neck-turn': { plus: 'Turn left', minus: 'Turn right' },
}

/** Fingers and toes all curl and spread the same way, so their words are worked out. */
export const moveOf = (id: string, bothWays: boolean): Move =>
  MOVES[baseOf(id)] ?? (id.includes('-spread') ? { plus: 'Spread' } : { plus: 'Curl', minus: bothWays ? 'Bend back' : undefined })

const MOST_NAMES = 5
/** The first names of a list, and how many more there are. */
export const listed = (names: string[]) => names.slice(0, MOST_NAMES).join(', ') + (names.length > MOST_NAMES ? ` and ${names.length - MOST_NAMES} more` : '')
