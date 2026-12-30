// The cases of docs/verification.md for a character made in Bloodshot, posed there by hand: arms out to the sides, palms down,
// it faces +Z and its left is +X. First each joint bends about its own line, and last the arms go down.
import { natives } from './cycles.mjs'

const turn = (joint, ...axis) => degrees => ({ joint, axis, degrees })
const ARMS_DOWN = 75
const HAND = {
  'wrist.L': turn('LeftHand', 0, 1, 0), 'forearm-turn.R': turn('RightHand', -1, 0, 0), index: turn('LeftHandIndex3', 0, 0, -1),
  'elbow.L': turn('LeftForeArm', 0, -1, 0), 'elbow.R': turn('RightForeArm', 0, 1, 0),
  'knee.L': turn('LeftLeg', 1, 0, 0), 'knee.R': turn('RightLeg', 1, 0, 0),
  'arm.L': turn('LeftArm', 0, 0, -1), 'arm.R': turn('RightArm', 0, 0, 1),
}

/** The turns that make a pose, in their order. */
export const turnsOf = stands => Object.entries(HAND).flatMap(([name, by]) => name in stands ? [by(stands[name])] : [])

const LONGER = Object.entries({ LeftHand: [0.03, 0, 0], LeftUpLeg: [0.02, 0, 0], RightUpLeg: [-0.02, 0, 0], LeftToeBase: [0, 0, 0.015], RightToeBase: [0, 0, 0.015] }).map(([joint, by]) => ({ joint, by }))

/** The cases of the character from Blender, without the eyes, which Kite does not have. */
export const kites = natives.filter(({ name }) => name !== 'Eyes').map(({ name, stands, cycles }) => ({
  name, stands: { ...stands, 'arm.L': ARMS_DOWN, 'arm.R': ARMS_DOWN }, cycles, shape: { longer: name === 'Shaped' ? LONGER : [], fingers: name === 'Digits' },
}))
