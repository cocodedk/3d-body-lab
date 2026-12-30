# Movement coverage

One row for every movement an artist will be able to control, with its NASA page and its state. The measurements come from the [source ledger](motion.md#source-ledger). Update a row in the same change that calibrates or enables its control.

| Count | Movements |
|---|---|
| Requested, without the eyes | 102 |
| With a NASA range | 30 |
| Reviewed NASA range, in use | 29 |
| NASA range that contradicts itself, locked in both choices | 1 |
| No NASA range, open in Extended from a published table | 70 |
| No range found, open in Extended with one chosen by 3D Body Lab | 2 |
| Eyes, counted apart: open in Extended with ranges chosen by 3D Body Lab | 4 |

**Reviewed** means the printed diagram was compared with the control and its direction was tested. **Pending: frame not calibrated** means the numbers are known but the control’s direction and starting pose are not tested yet. Both kinds of pending stay locked in both profiles.

## Neck, forward and back

Table E.4-1 contains this movement twice, both times under “Neck 1979 Study”. The pages were compared as pictures on 29 December 2026.

| Page | Forward (flexion) | Back (extension) | Diagram |
|---|---|---|---|
| 342 | −34 | +65 | Prints the same two numbers beside the same two words |
| 343 | −65 | +34 | Prints the same two numbers beside the same two words |

Each page agrees with its own diagram, so neither is a slip between a table and its picture. The sizes are swapped between forward and back. The document gives no correction or preference, and the suited table E.4-2 has no neck row to compare with. **Decision: pending.** The control stays locked. It needs the 1979 study itself, or a published correction, to settle it. The other two neck movements are the same on both pages.

## Measurements taken in a set starting pose

These rows describe a movement the body already has, seen from another starting pose. They get no control and no allowance of their own. They become checks on the controls named here. The table does not describe the poses in words, so they are read from the diagrams.

| Page | Row | Starting pose in the diagram | Range | Checks | State |
|---|---|---|---|---|---|
| 342 | Shoulder, interior / exterior transverse, 1979 | Seen from above, arm level and pointing forward. The arm swings level across the chest or outward and back | −45 / +135 | shoulder-lift with shoulder-side | In use as the rule `level-arm` |
| 342 | Shoulder, lateral / medial, 1979 | Seen from the front, upper arm level and forward, elbow bent square, forearm pointing up. The forearm tips outward or across the chest | −46 / +91 | shoulder-turn, in this pose only | In use as the rule `arm-turn`, in NASA only |
| 344 | Hip, interior / exterior transverse, 1979 | Seen from above, thigh level and pointing forward. The thigh swings level inward or outward | −30 / +35 | hip-lift with hip-side | In use as the rule `level-thigh` |

The hip’s own turn on page 341 is a twist of a standing leg. It is a different movement from the level swing on page 344, even though both include 35°.

NASA gives no tolerance for these poses. The studio counts a limb as level, or as pointing straight forward, within 10°. That number is a choice of this studio.

## Extended ranges

NASA gives no range for 72 of these movements, nor for the four of the eyes. They are locked in **NASA only** and open in **Extended**, where each one names its source beside the control.

The numbers come from *Principles of Goniometry*, the companion page of a McGraw-Hill orthopaedics textbook, 2009, read on 29 December 2026: https://highered.mheducation.com/sites/0071474013/student_view0/chapter8/goniometry.html

- **What the source is.** A table for clinicians. It reports no study, people or spread. Only the toe table names older papers.
- **One row for many.** All four long fingers share one row, and so do the four small toes. No number is measured for one finger alone.
- **Spans.** Where the table prints a span, such as 85–90, the smaller number is used.
- **Middle finger spread.** The table gives 20–30 away from the middle finger. The middle finger itself may go 20° either way.
- **Foot roll.** The table says inversion 30 and eversion 20, and does not say whether it means the ankle or the whole foot.
- **Thumb opposition.** No page that could be opened gives a number. The 45° is a choice of 3D Body Lab, not a medical limit.
- **Eyes.** The ends come from [gaze](gaze.md#geometry-and-bounds). They are choices of 3D Body Lab, not medical limits.
- **Forearm swing.** With a bent elbow, shoulder-turn swings the forearm left and right. NASA measured it in one pose. In Extended it works in any position of the arm, within the same numbers. That is a choice of 3D Body Lab, so the page says there that the limits are not verified together. The control also shows at the elbow.
- **Not read.** Four other pages, among them a study of 390 hands, refused to open for an automated reader. They could replace these numbers later.

## On the finished bodies

The ranges in the [register](#register) are the limits of their sources. On a finished body the skin can touch something first, and then the movement stops there. On 2026-12-30 `node scripts/check-matrix.mjs` took all 105 movements to both ends and one degree beyond, on the five bodies, each as made, with all its measurements at their least and with all at their most, one after the other and as far as the skin lets them.

- That is 3,150 ends. At 570 of them the movement is at rest, because it goes one way only from 0°. The other 2,580 have to be travelled to.
- 2,251 of those were reached: 754 of 860 in the bodies as made, 751 at the least measurements and 746 at the most. At the other 329 two parts touch first.
- The turn, measured from the bones, was within 0.01° of what the studio answered. No bone moved that the joint does not carry, and nothing went past the limit of its source.
- Every movement can go at least one way in every body and shape. Left and right stopped at the same place, and the skin of one side mirrored the other within 0.002 mm.
- With the ranges of NASA only, all 76 movements from outside NASA stayed locked.
- A measurement that skin stops on the way stays there, and the check names it. At the least that is the width of the shoulders and the hips in every body. At the most it is body mass in the neutral body, the woman, the man and the girl, and muscle in all but the man. The man gets no heavier than he is made then, because the skin of his chest already touches itself with the other measurements.

These stop early in a body as made. Every other end is reached in all five. Each number is the farthest of the poses that were tried, which move the arms, legs, fingers or toes beside it out of the way. Another pose may let it go further.

| Movement | Limit | Neutral | Woman | Man | Girl | Boy | What touches |
|---|---|---|---|---|---|---|---|
| Arm across the body | 45 | 25 | 15 | 8 | 20 | 10 | Upper arm and chest |
| Thigh lifted | 165 | 144 | 143 | 141 | 143 | 129 | The skin of the thigh at the hip |
| Thigh across the other | 20 | all | 19 | 14 | 19 | 16 | The thighs, or thigh and hips |
| Knee bent | 125 | 107 | 98 | all | 111 | 105 | The skin behind the knee |
| Head turned right | 73 | 46 | all | all | 21 | 69 | The throat |
| Head turned left | 72 | 46 | all | all | 22 | 39 | The throat |
| Index finger, base bent | 85 | all | 51 | 52 | 54 | 52 | The palm |
| Middle finger, base bent | 85 | 70 | 51 | 52 | 51 | 52 | The palm |
| Ring finger, base bent | 85 | all | 69 | 68 | 65 | 69 | The palm |
| Little finger, base bent | 85 | all | 56 | 56 | 56 | 57 | The palm |
| Thumb, base bent | 45 | 18 | 14 | 14 | 14 | 13 | Thumb and palm |
| Thumb, knuckle bent | 50 | all | 38 | 42 | 44 | all | Thumb and palm |
| Big toe up | 70 | all | all | 33 | all | 32 | The second toe |
| Big toe down | 45 | all | all | all | 34 | 36 | The second toe, or the big toe itself |
| Big toe, tip down | 90 | all | 86 | all | all | all | The big toe itself |
| Second toe up | 40 | all | all | all | 38 | all | The big toe |
| Little toe down | 40 | all | 29 | all | all | all | The fourth toe |

Degrees, rounded down. At the ends of the measurements more stops come in. The hardest:

- With every measurement at its most, the arm of the neutral body, the woman and the boy cannot go across the body at all, and that of the man only 2 of 45°. The woman lifts an arm only to 59 of 145°. The girl's head turns 12 of 73° and tilts 14 of 35°.
- With every measurement at its least, the woman's arm goes across the body only 2 of 45°. The girl's big toe goes down only 5 of 45° and her second toe up only 6 of 40°, and the woman's little toe goes down only 12 of 40°.

Pictures of hands, feet and heads at their extremes were looked at on 2026-12-30 in all five bodies, and shoulders, elbows, hips and knees on 2026-12-29. Nothing collapsed or tore. The throat of the boy shows hard folds when the head turns. Claude looked at them, not an artist. The hips were not pictured again after the [turn of the thigh](body.md#skin-in-a-bend) was corrected on 2026-12-30. There only the skin was measured: in the turn of a thigh the edges of its triangles are 0.34 to 1.76 times as long as at rest in the three adult bodies, against 0.16 to 2.76 times when a thigh is lifted.

## Left out

| Movement | Reason |
|---|---|
| Shoulder blade and collarbone | The skeleton has no joint for them. Table E.4-1 measures the whole shoulder, so a separate control would add movement twice |
| Toe spread | No NASA row, and no planned pose needs it |
| Forearm twist bones | They share the range of forearm-turn and add none |

## Register

| Movement | What it does | Degrees in source order | Page | State |
|---|---|---|---|---|
| torso-bend | Torso forward / back | −45 / +15 | 341 | Reviewed |
| torso-side | Torso right / left | +40 / −40 | 341 | Reviewed |
| torso-turn | Torso counterclockwise / clockwise | +30 / −30 | 341 | Reviewed |
| neck-bend | Neck forward / back, 1979 | −34 / +65 and −65 / +34 | 342, 343 | Pending: sources conflict |
| neck-side | Neck right / left, 1979 | −35 / +29 | 342, 343 | Reviewed |
| neck-turn | Head turn right / left, 1979 | −73 / +72 | 342, 343 | Reviewed |
| shoulder-lift.L | Shoulder forward / back | +145 / −70 | 342 | Reviewed |
| shoulder-side.L | Shoulder out / in | −165 / +45 | 342 | Reviewed |
| shoulder-turn.L | Forearm swing out / in, by turning the upper arm, 1979 | −46 / +91 | 342 | Reviewed |
| elbow-bend.L | Elbow bend / straighten | +130 / 0 | 343 | Reviewed |
| forearm-turn.L | Palm up / down | −80 / +80 | 343 | Reviewed |
| wrist-bend.L | Wrist back / forward | −90 / +60 | 343 | Reviewed |
| wrist-side.L | Wrist to thumb / to little finger | +30 / −25 | 343 | Reviewed |
| hip-lift.L | Hip forward / back | +165 / −15 | 341 | Reviewed |
| hip-side.L | Hip out / in | −65 / +20 | 341 | Reviewed |
| hip-turn.L | Thigh turn in / out | +35 / −35 | 341 | Reviewed |
| knee-bend.L | Knee bend / straighten | −125 / 0 | 340 | Reviewed |
| ankle-bend.L | Foot up / down | +25 / −50 | 340 | Reviewed |
| shoulder-lift.R | Shoulder forward / back | +145 / −70 | 342 | Reviewed |
| shoulder-side.R | Shoulder out / in | −165 / +45 | 342 | Reviewed |
| shoulder-turn.R | Forearm swing out / in, by turning the upper arm, 1979 | −46 / +91 | 342 | Reviewed |
| elbow-bend.R | Elbow bend / straighten | +130 / 0 | 343 | Reviewed |
| forearm-turn.R | Palm up / down | −80 / +80 | 343 | Reviewed |
| wrist-bend.R | Wrist back / forward | −90 / +60 | 343 | Reviewed |
| wrist-side.R | Wrist to thumb / to little finger | +30 / −25 | 343 | Reviewed |
| hip-lift.R | Hip forward / back | +165 / −15 | 341 | Reviewed |
| hip-side.R | Hip out / in | −65 / +20 | 341 | Reviewed |
| hip-turn.R | Thigh turn in / out | +35 / −35 | 341 | Reviewed |
| knee-bend.R | Knee bend / straighten | −125 / 0 | 340 | Reviewed |
| ankle-bend.R | Foot up / down | +25 / −50 | 340 | Reviewed |
| foot-roll.L | Foot roll in / out | +30 / −20 | — | Extended: published |
| index-base-bend.L | Index finger, knuckle bend | +85 / −30 | — | Extended: published |
| index-base-spread.L | Index finger, spread | +20 / 0 | — | Extended: published |
| index-middle-bend.L | Index finger, middle joint | +100 / 0 | — | Extended: published |
| index-tip-bend.L | Index finger, tip joint | +80 / −20 | — | Extended: published |
| middle-base-bend.L | Middle finger, knuckle bend | +85 / −30 | — | Extended: published |
| middle-base-spread.L | Middle finger, spread | +20 / −20 | — | Extended: published |
| middle-middle-bend.L | Middle finger, middle joint | +100 / 0 | — | Extended: published |
| middle-tip-bend.L | Middle finger, tip joint | +80 / −20 | — | Extended: published |
| ring-base-bend.L | Ring finger, knuckle bend | +85 / −30 | — | Extended: published |
| ring-base-spread.L | Ring finger, spread | +20 / 0 | — | Extended: published |
| ring-middle-bend.L | Ring finger, middle joint | +100 / 0 | — | Extended: published |
| ring-tip-bend.L | Ring finger, tip joint | +80 / −20 | — | Extended: published |
| little-base-bend.L | Little finger, knuckle bend | +85 / −30 | — | Extended: published |
| little-base-spread.L | Little finger, spread | +20 / 0 | — | Extended: published |
| little-middle-bend.L | Little finger, middle joint | +100 / 0 | — | Extended: published |
| little-tip-bend.L | Little finger, tip joint | +80 / −20 | — | Extended: published |
| thumb-base-opposition.L | Thumb, base across the palm | +45 / 0 | — | Extended: chosen by 3D Body Lab |
| thumb-base-spread.L | Thumb, base spread | +60 / 0 | — | Extended: published |
| thumb-base-bend.L | Thumb, base bend | +45 / 0 | — | Extended: published |
| thumb-knuckle-bend.L | Thumb, knuckle | +50 / 0 | — | Extended: published |
| thumb-tip-bend.L | Thumb, tip | +85 / 0 | — | Extended: published |
| big-toe-base-bend.L | Big toe, base | +45 / −70 | — | Extended: published |
| big-toe-tip-bend.L | Big toe, its only other joint | +90 / 0 | — | Extended: published |
| toe2-base-bend.L | Second toe, base | +40 / −40 | — | Extended: published |
| toe2-middle-bend.L | Second toe, middle joint | +35 / 0 | — | Extended: published |
| toe2-tip-bend.L | Second toe, tip joint | +60 / −30 | — | Extended: published |
| toe3-base-bend.L | Third toe, base | +40 / −40 | — | Extended: published |
| toe3-middle-bend.L | Third toe, middle joint | +35 / 0 | — | Extended: published |
| toe3-tip-bend.L | Third toe, tip joint | +60 / −30 | — | Extended: published |
| toe4-base-bend.L | Fourth toe, base | +40 / −40 | — | Extended: published |
| toe4-middle-bend.L | Fourth toe, middle joint | +35 / 0 | — | Extended: published |
| toe4-tip-bend.L | Fourth toe, tip joint | +60 / −30 | — | Extended: published |
| toe5-base-bend.L | Little toe, base | +40 / −40 | — | Extended: published |
| toe5-middle-bend.L | Little toe, middle joint | +35 / 0 | — | Extended: published |
| toe5-tip-bend.L | Little toe, tip joint | +60 / −30 | — | Extended: published |
| foot-roll.R | Foot roll in / out | +30 / −20 | — | Extended: published |
| index-base-bend.R | Index finger, knuckle bend | +85 / −30 | — | Extended: published |
| index-base-spread.R | Index finger, spread | +20 / 0 | — | Extended: published |
| index-middle-bend.R | Index finger, middle joint | +100 / 0 | — | Extended: published |
| index-tip-bend.R | Index finger, tip joint | +80 / −20 | — | Extended: published |
| middle-base-bend.R | Middle finger, knuckle bend | +85 / −30 | — | Extended: published |
| middle-base-spread.R | Middle finger, spread | +20 / −20 | — | Extended: published |
| middle-middle-bend.R | Middle finger, middle joint | +100 / 0 | — | Extended: published |
| middle-tip-bend.R | Middle finger, tip joint | +80 / −20 | — | Extended: published |
| ring-base-bend.R | Ring finger, knuckle bend | +85 / −30 | — | Extended: published |
| ring-base-spread.R | Ring finger, spread | +20 / 0 | — | Extended: published |
| ring-middle-bend.R | Ring finger, middle joint | +100 / 0 | — | Extended: published |
| ring-tip-bend.R | Ring finger, tip joint | +80 / −20 | — | Extended: published |
| little-base-bend.R | Little finger, knuckle bend | +85 / −30 | — | Extended: published |
| little-base-spread.R | Little finger, spread | +20 / 0 | — | Extended: published |
| little-middle-bend.R | Little finger, middle joint | +100 / 0 | — | Extended: published |
| little-tip-bend.R | Little finger, tip joint | +80 / −20 | — | Extended: published |
| thumb-base-opposition.R | Thumb, base across the palm | +45 / 0 | — | Extended: chosen by 3D Body Lab |
| thumb-base-spread.R | Thumb, base spread | +60 / 0 | — | Extended: published |
| thumb-base-bend.R | Thumb, base bend | +45 / 0 | — | Extended: published |
| thumb-knuckle-bend.R | Thumb, knuckle | +50 / 0 | — | Extended: published |
| thumb-tip-bend.R | Thumb, tip | +85 / 0 | — | Extended: published |
| big-toe-base-bend.R | Big toe, base | +45 / −70 | — | Extended: published |
| big-toe-tip-bend.R | Big toe, its only other joint | +90 / 0 | — | Extended: published |
| toe2-base-bend.R | Second toe, base | +40 / −40 | — | Extended: published |
| toe2-middle-bend.R | Second toe, middle joint | +35 / 0 | — | Extended: published |
| toe2-tip-bend.R | Second toe, tip joint | +60 / −30 | — | Extended: published |
| toe3-base-bend.R | Third toe, base | +40 / −40 | — | Extended: published |
| toe3-middle-bend.R | Third toe, middle joint | +35 / 0 | — | Extended: published |
| toe3-tip-bend.R | Third toe, tip joint | +60 / −30 | — | Extended: published |
| toe4-base-bend.R | Fourth toe, base | +40 / −40 | — | Extended: published |
| toe4-middle-bend.R | Fourth toe, middle joint | +35 / 0 | — | Extended: published |
| toe4-tip-bend.R | Fourth toe, tip joint | +60 / −30 | — | Extended: published |
| toe5-base-bend.R | Little toe, base | +40 / −40 | — | Extended: published |
| toe5-middle-bend.R | Little toe, middle joint | +35 / 0 | — | Extended: published |
| toe5-tip-bend.R | Little toe, tip joint | +60 / −30 | — | Extended: published |
| eye-side.L | Left eye, out / in | +35 / −35 | — | Extended: chosen by 3D Body Lab |
| eye-lift.L | Left eye, up / down | +22 / −35 | — | Extended: chosen by 3D Body Lab |
| eye-side.R | Right eye, out / in | +35 / −35 | — | Extended: chosen by 3D Body Lab |
| eye-lift.R | Right eye, up / down | +22 / −35 | — | Extended: chosen by 3D Body Lab |
