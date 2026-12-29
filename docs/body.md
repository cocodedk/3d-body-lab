# Neutral body

The reference for the studio’s own mannequin. It stands with arms down, palms facing the thighs, thumbs forward and feet flat. Every number is in metres, with +Y up and the face toward +Z. The character’s left is +X. The proportions are a choice for this studio, not a measurement of a person.

The core stores each joint from its parent. These places are worked out from the floor instead, so a slip in either shows up in the test `every joint stands where the body reference puts it`.

## Landmarks

| Landmark | Place | Meaning |
|---|---|---|
| Crown | (0, 1.76, 0) | Top of the head. The neutral height is 1.76 m |
| Left sole | (0.09, 0, 0.05) | Middle of the left foot on the floor |
| Right sole | (−0.09, 0, 0.05) | Middle of the right foot on the floor |
| Left side marker | (0.19, 1.42, 0) | The left shoulder. A mirrored body puts it at −0.19 |
| Front marker | (0.032, 1.66, 0.085) | The left eye. A body turned around puts it at −0.085 |
| Metre scale | (0, 0, 0) to (0, 1, 0) | One metre from the floor. The top lies 0.04 m above the pelvis |

## Joints

The right side has the same Y and Z, with X negated.

| Joint | Place |
|---|---|
| Pelvis | (0, 0.96, 0) |
| Spine | (0, 1.07, −0.01) |
| Chest | (0, 1.24, −0.01) |
| Neck | (0, 1.49, −0.02) |
| Head | (0, 1.59, 0) |
| Eye.L | (0.032, 1.66, 0.085) |
| Shoulder.L | (0.19, 1.42, 0) |
| Elbow.L | (0.19, 1.12, 0) |
| Wrist.L | (0.19, 0.82, 0) |
| Thumb3.L | (0.161, 0.727, 0.059) |
| Index3.L | (0.19, 0.659, 0.032) |
| Middle3.L | (0.19, 0.648, 0.008) |
| Ring3.L | (0.19, 0.659, −0.015) |
| Little3.L | (0.19, 0.684, −0.036) |
| Hip.L | (0.09, 0.92, 0) |
| Knee.L | (0.09, 0.49, 0) |
| Ankle.L | (0.09, 0.08, −0.01) |
| BigToe2.L | (0.068, 0.015, 0.15) |
| Toe23.L | (0.086, 0.012, 0.16) |
| Toe33.L | (0.102, 0.013, 0.147) |
| Toe43.L | (0.116, 0.012, 0.132) |
| Toe53.L | (0.128, 0.013, 0.112) |

The last joint of each finger and toe stands for its whole chain: a slip in an earlier joint moves it too.

## Helper bones

Each forearm has two extra bones, `ForearmMiddle` halfway and `ForearmEnd` at the wrist. They take half and all of the forearm twist, so the skin turns evenly between elbow and hand. They add no movement of their own.

## Shared turns

The torso turns at `Spine` and `Chest`, the neck at `Neck` and `Head`. Each joint takes half of the whole turn, about the same line, so the chest and the head end up at exactly the angle the artist set.

## Finger, toe and eye ends

Each finger and toe ends in a point named after it, such as `IndexTip`. It lies beyond the last joint by 80% of the bone before it. That is a choice of this studio.

Each eye turns about the centre in the table above. `EyeFront` lies 12 mm straight ahead of it, so the skeleton shows where the eye looks.

## Where the surface comes from

The body starts from the MakeHuman base mesh, version hm08. Its owners released it as CC0 in September 2020, so it may be changed, shared and sold in any form without asking. The [manifest](../assets/body-source.json) records the exact file, its checksum, its owners and the terms.

- **Why this one.** It is a single closed skin, exactly mirrored, with separate fingers and toes, eyelids and eyes, and it marks where the joints sit. Contact checks need a closed skin.
- **What is not used.** MakeHuman's program code has another license (AGPL). None of it is copied, read or run here.
- **What still has to be done.** The mesh must be brought to our size and joints, and its eye sockets and eyelids checked against turning eyes.
