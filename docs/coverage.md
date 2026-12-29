# Movement coverage

One row for every movement an artist will be able to control, with its NASA page and its state. The measurements come from the [source ledger](motion.md#source-ledger). Update a row in the same change that calibrates or enables its control.

| Count | Movements |
|---|---|
| Requested | 102 |
| With a NASA range | 30 |
| Reviewed and in use | 1 |
| With a NASA range, still locked | 29 |
| Without a NASA range, locked in NASA only | 72 |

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
| 342 | Shoulder, interior / exterior transverse, 1979 | Seen from above, arm level and pointing forward. The arm swings level across the chest or outward and back | −45 / +135 | shoulder-lift with shoulder-side | Pending until C09 |
| 342 | Shoulder, lateral / medial, 1979 | Seen from the front, upper arm level and forward, elbow bent square, forearm pointing up. The forearm tips outward or across the chest | −46 / +91 | shoulder-turn, in this pose only | Pending until C09 |
| 344 | Hip, interior / exterior transverse, 1979 | Seen from above, thigh level and pointing forward. The thigh swings level inward or outward | −30 / +35 | hip-lift with hip-side | Pending until C13 |

The hip’s own turn on page 341 is a twist of a standing leg. It is a different movement from the level swing on page 344, even though both include 35°.

## Left out

| Movement | Reason |
|---|---|
| Shoulder blade and collarbone | The skeleton has no joint for them. Table E.4-1 measures the whole shoulder, so a separate control would add movement twice |
| Toe spread | No NASA row, and no planned pose needs it |
| Forearm twist bones | They share the range of forearm-turn and add none |
| Eyes | Counted on their own in [gaze](gaze.md#geometry-and-bounds) |

## Register

| Movement | What it does | Degrees in source order | Page | State |
|---|---|---|---|---|
| torso-bend | Torso forward / back | −45 / +15 | 341 | Pending: frame not calibrated |
| torso-side | Torso right / left | +40 / −40 | 341 | Pending: frame not calibrated |
| torso-turn | Torso counterclockwise / clockwise | +30 / −30 | 341 | Pending: frame not calibrated |
| neck-bend | Neck forward / back, 1979 | −34 / +65 and −65 / +34 | 342, 343 | Pending: sources conflict |
| neck-side | Neck right / left, 1979 | −35 / +29 | 342, 343 | Pending: frame not calibrated |
| neck-turn | Head turn right / left, 1979 | −73 / +72 | 342, 343 | Pending: frame not calibrated |
| shoulder-lift.L | Shoulder forward / back | +145 / −70 | 342 | Pending: frame not calibrated |
| shoulder-side.L | Shoulder out / in | −165 / +45 | 342 | Pending: frame not calibrated |
| shoulder-turn.L | Upper arm turn out / in, 1979 | −46 / +91 | 342 | Pending: frame not calibrated |
| elbow-bend.L | Elbow bend / straighten | +130 / 0 | 343 | Pending: frame not calibrated |
| forearm-turn.L | Palm up / down | −80 / +80 | 343 | Pending: frame not calibrated |
| wrist-bend.L | Wrist back / forward | −90 / +60 | 343 | Pending: frame not calibrated |
| wrist-side.L | Wrist to thumb / to little finger | +30 / −25 | 343 | Pending: frame not calibrated |
| hip-lift.L | Hip forward / back | +165 / −15 | 341 | Pending: frame not calibrated |
| hip-side.L | Hip out / in | −65 / +20 | 341 | Pending: frame not calibrated |
| hip-turn.L | Thigh turn in / out | +35 / −35 | 341 | Pending: frame not calibrated |
| knee-bend.L | Knee bend / straighten | −125 / 0 | 340 | Pending: frame not calibrated |
| ankle-bend.L | Foot up / down | +25 / −50 | 340 | Pending: frame not calibrated |
| shoulder-lift.R | Shoulder forward / back | +145 / −70 | 342 | Pending: frame not calibrated |
| shoulder-side.R | Shoulder out / in | −165 / +45 | 342 | Pending: frame not calibrated |
| shoulder-turn.R | Upper arm turn out / in, 1979 | −46 / +91 | 342 | Pending: frame not calibrated |
| elbow-bend.R | Elbow bend / straighten | +130 / 0 | 343 | Reviewed |
| forearm-turn.R | Palm up / down | −80 / +80 | 343 | Pending: frame not calibrated |
| wrist-bend.R | Wrist back / forward | −90 / +60 | 343 | Pending: frame not calibrated |
| wrist-side.R | Wrist to thumb / to little finger | +30 / −25 | 343 | Pending: frame not calibrated |
| hip-lift.R | Hip forward / back | +165 / −15 | 341 | Pending: frame not calibrated |
| hip-side.R | Hip out / in | −65 / +20 | 341 | Pending: frame not calibrated |
| hip-turn.R | Thigh turn in / out | +35 / −35 | 341 | Pending: frame not calibrated |
| knee-bend.R | Knee bend / straighten | −125 / 0 | 340 | Pending: frame not calibrated |
| ankle-bend.R | Foot up / down | +25 / −50 | 340 | Pending: frame not calibrated |
| foot-roll.L | Foot roll in / out | — | — | No NASA row |
| index-base-bend.L | Index finger, knuckle bend | — | — | No NASA row |
| index-base-spread.L | Index finger, spread | — | — | No NASA row |
| index-middle-bend.L | Index finger, middle joint | — | — | No NASA row |
| index-tip-bend.L | Index finger, tip joint | — | — | No NASA row |
| middle-base-bend.L | Middle finger, knuckle bend | — | — | No NASA row |
| middle-base-spread.L | Middle finger, spread | — | — | No NASA row |
| middle-middle-bend.L | Middle finger, middle joint | — | — | No NASA row |
| middle-tip-bend.L | Middle finger, tip joint | — | — | No NASA row |
| ring-base-bend.L | Ring finger, knuckle bend | — | — | No NASA row |
| ring-base-spread.L | Ring finger, spread | — | — | No NASA row |
| ring-middle-bend.L | Ring finger, middle joint | — | — | No NASA row |
| ring-tip-bend.L | Ring finger, tip joint | — | — | No NASA row |
| little-base-bend.L | Little finger, knuckle bend | — | — | No NASA row |
| little-base-spread.L | Little finger, spread | — | — | No NASA row |
| little-middle-bend.L | Little finger, middle joint | — | — | No NASA row |
| little-tip-bend.L | Little finger, tip joint | — | — | No NASA row |
| thumb-base-opposition.L | Thumb, base across the palm | — | — | No NASA row |
| thumb-base-spread.L | Thumb, base spread | — | — | No NASA row |
| thumb-base-bend.L | Thumb, base bend | — | — | No NASA row |
| thumb-knuckle-bend.L | Thumb, knuckle | — | — | No NASA row |
| thumb-tip-bend.L | Thumb, tip | — | — | No NASA row |
| big-toe-base-bend.L | Big toe, base | — | — | No NASA row |
| big-toe-tip-bend.L | Big toe, its only other joint | — | — | No NASA row |
| toe2-base-bend.L | Second toe, base | — | — | No NASA row |
| toe2-middle-bend.L | Second toe, middle joint | — | — | No NASA row |
| toe2-tip-bend.L | Second toe, tip joint | — | — | No NASA row |
| toe3-base-bend.L | Third toe, base | — | — | No NASA row |
| toe3-middle-bend.L | Third toe, middle joint | — | — | No NASA row |
| toe3-tip-bend.L | Third toe, tip joint | — | — | No NASA row |
| toe4-base-bend.L | Fourth toe, base | — | — | No NASA row |
| toe4-middle-bend.L | Fourth toe, middle joint | — | — | No NASA row |
| toe4-tip-bend.L | Fourth toe, tip joint | — | — | No NASA row |
| toe5-base-bend.L | Little toe, base | — | — | No NASA row |
| toe5-middle-bend.L | Little toe, middle joint | — | — | No NASA row |
| toe5-tip-bend.L | Little toe, tip joint | — | — | No NASA row |
| foot-roll.R | Foot roll in / out | — | — | No NASA row |
| index-base-bend.R | Index finger, knuckle bend | — | — | No NASA row |
| index-base-spread.R | Index finger, spread | — | — | No NASA row |
| index-middle-bend.R | Index finger, middle joint | — | — | No NASA row |
| index-tip-bend.R | Index finger, tip joint | — | — | No NASA row |
| middle-base-bend.R | Middle finger, knuckle bend | — | — | No NASA row |
| middle-base-spread.R | Middle finger, spread | — | — | No NASA row |
| middle-middle-bend.R | Middle finger, middle joint | — | — | No NASA row |
| middle-tip-bend.R | Middle finger, tip joint | — | — | No NASA row |
| ring-base-bend.R | Ring finger, knuckle bend | — | — | No NASA row |
| ring-base-spread.R | Ring finger, spread | — | — | No NASA row |
| ring-middle-bend.R | Ring finger, middle joint | — | — | No NASA row |
| ring-tip-bend.R | Ring finger, tip joint | — | — | No NASA row |
| little-base-bend.R | Little finger, knuckle bend | — | — | No NASA row |
| little-base-spread.R | Little finger, spread | — | — | No NASA row |
| little-middle-bend.R | Little finger, middle joint | — | — | No NASA row |
| little-tip-bend.R | Little finger, tip joint | — | — | No NASA row |
| thumb-base-opposition.R | Thumb, base across the palm | — | — | No NASA row |
| thumb-base-spread.R | Thumb, base spread | — | — | No NASA row |
| thumb-base-bend.R | Thumb, base bend | — | — | No NASA row |
| thumb-knuckle-bend.R | Thumb, knuckle | — | — | No NASA row |
| thumb-tip-bend.R | Thumb, tip | — | — | No NASA row |
| big-toe-base-bend.R | Big toe, base | — | — | No NASA row |
| big-toe-tip-bend.R | Big toe, its only other joint | — | — | No NASA row |
| toe2-base-bend.R | Second toe, base | — | — | No NASA row |
| toe2-middle-bend.R | Second toe, middle joint | — | — | No NASA row |
| toe2-tip-bend.R | Second toe, tip joint | — | — | No NASA row |
| toe3-base-bend.R | Third toe, base | — | — | No NASA row |
| toe3-middle-bend.R | Third toe, middle joint | — | — | No NASA row |
| toe3-tip-bend.R | Third toe, tip joint | — | — | No NASA row |
| toe4-base-bend.R | Fourth toe, base | — | — | No NASA row |
| toe4-middle-bend.R | Fourth toe, middle joint | — | — | No NASA row |
| toe4-tip-bend.R | Fourth toe, tip joint | — | — | No NASA row |
| toe5-base-bend.R | Little toe, base | — | — | No NASA row |
| toe5-middle-bend.R | Little toe, middle joint | — | — | No NASA row |
| toe5-tip-bend.R | Little toe, tip joint | — | — | No NASA row |
