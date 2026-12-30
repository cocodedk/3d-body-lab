# Body contact and artist control

**A part can touch another part. It cannot pass through it.** This rule applies in both motion profiles, including at the extremes of body shape. The artist decides where to move next. The studio never pushes a different limb aside, finds a route around an obstacle, changes proportions to fit a pose or offers an override.

## What happens at contact

| Input | Response |
|---|---|
| Drag a joint, target or shape slider | Follow only the requested path. Stop at the last verified position before penetration. Mark both surfaces and show the applied value |
| Continue dragging into the obstacle | Keep the body still. Show the requested point as a handle only. Rebase the drag at the stop so reversing immediately moves away |
| Move away or along a surface | Allow verified separating and sliding motion. A contact must not permanently lock a joint |
| Type a value, mirror, reset, change profile or transfer a pose | Check the complete path. If obstructed, leave all parts unchanged, explain why and offer the slider for a manual approach. Never apply half of a linked edit |
| Load a project, adopt a new rig or select an imported sample | Check each independent snapshot before showing it as a character. A failing input remains outside the scene. Retain the current project and offer another time or file |
| Undo or redo | Restore a previously verified snapshot atomically. Recheck if the mesh, mapping or rules changed. Never animate through unverified intermediate states |
| Save or export | Use the last committed safe revision. Validate the decoded output, including any rounding, remapping or dropped corrections, before offering it for download |

Example feedback beside the active control — **Left forearm touches chest.** Bend 68° of 85° requested. Drag back or move the shoulder. The two values are illustrative. No joint moves when the artist reads the hint.

## Geometry checks

1. **Start clear.** Validate the neutral mesh, rest transforms and visible starting pose. Check the entire surface for self-crossings, degenerate geometry and a separate solid trapped completely inside another solid. Record seam correspondence where a material or UV split duplicates a vertex. If exterior or seam membership is ambiguous, keep the asset outside the editable scene and explain what needs repair.
2. **Cover every part.** Use the actual deformed surface after shape, pose-driven corrections and skinning. Include head, torso, upper and lower limbs, palms, soles, every finger and toe, and other visible attached geometry. Test part against part and folds within one part. A shared mesh edge or vertex may meet along that feature only. Do not ignore whole neighbouring bones, adjacent fingers or all faces from the same region.
   For the [eyes](gaze.md#geometry-and-bounds) check each moving globe against the calibrated socket, lids and other surfaces. Legitimate cavity space must be distinguishable from solid tissue.
3. **Check the path.** For movement within a character, follow the proposed angle, target or shape change from the last safe state. Build swept bounds for moving triangles and query both moving and stationary geometry. Capsules and boxes can discard proven-clear pairs. Overlap of boxes alone never establishes a collision. Check candidate surfaces for vertex–face and edge–edge crossings, coplanar overlap and foldover. Include both moving surfaces in relative motion.
4. **Account for curved motion.** Endpoint checks miss a finger sweeping through the torso and emerging on the other side. Subdivide curved motion conservatively, bounding deviation from the linear sweep on each interval. Use continuous triangle tests with the deviation allowance. Where separation cannot be established, refine or stop. Fixed sample counts and a straight line between distant endpoints are insufficient. Split at changes in the solver branch or corrective rules. Discard discontinuous candidate jumps.
5. **Stop at first contact.** Process intervals in order. Never skip an uncertain interval to reach a clear endpoint. At the first blocked interval refine the stop position from the safe side. Aim for a gap no larger than 0.5 mm on the contact fixtures. This is a proposed precision target. No amount of penetration is an accepted tolerance. Test tangency, motion away and motion inward separately.
6. **Fail closed.** Missing geometry, ambiguous results, timeout or numerical failure leave the last verified body on screen. Show “Checking movement” while pending and “Movement could not be checked” on failure. Never label an unverified result as contact. Offer Retry or Cancel. If a browser cannot meet the interaction budget with these checks enabled, record a performance failure.

## How the core does it

- **One gate.** Every change goes through `Editor.go`, which checks the pose rules and the way there. Nothing else changes the open project, except undo and redo, which only bring back what was checked before.
- **One surface.** The core works out every point of the skin and the eyes, checks those points and hands the same ones to the page.
- **Small steps.** A movement is followed in steps in which no bone turns more than one degree and no measurement changes by more than 5 mm. Boxes around the triangles leave only the pairs that could meet.
- **Pieces.** Skin that moves or stretches evenly as one piece cannot run into itself and is skipped. A point belongs to a piece only when the way of that piece really takes it to where it went. Two different pieces are followed over the whole step, and stop 0.2 mm apart. Two that stand that near already may slide on, and may lose a tenth of their gap in a step but never go under 0.1 mm that way, because skin wrinkles a little on its way out too. A step that asks too much is tried in parts, down to a sixteenth. So a joint that a touch stopped can be taken back; now and then one needs small moves for it.
- **Folds.** Skin in a crease is pressed together, and some toes stand closer than a millimetre in neutral. There a movement stops before the first step in which they would cross. While a measurement changes, only what a pose can press together counts as a crease: two places that follow one bone, or two bones outside the trunk of which one hangs from the other, and are more than 5 mm apart while the body stands. So does skin that is nearer than 0.1 mm already. The rest stays 0.1 mm apart, so the joints can still move afterwards.
- **Kept hands and feet.** An edit that does not move a kept hand or foot leaves its limb alone, also when the hand stands a few millimetres off its place after a drag that was stopped.
- **No waiting.** The check runs before the answer to an edit comes back. So there is never a pose on screen, in the history or in a save that was not checked.
- **A drag** goes as far as it is clear, and never stops where the pose breaks a rule. **A single value** is all or nothing. **Another body** and **an opened project** are checked as they stand. A refusal names the two parts.

## One path through the editor

1. Capture the gesture start, active project, mesh revision and command sequence. Generate candidates outside the rendered scene from the immutable template and the artist’s input. Apply the [movement rules](motion.md#enforcement-contract) and [pin rules](studio.md#pinned-limbs).
2. Check the transition from the last displayed safe sample. With coalesced events validate the entire intervening motion. Publish only verified samples from the current request. A newer edit, cancellation, project switch or context loss invalidates old results.
3. Release commits the last verified drag value as one history entry. Escape restores the gesture start. No change means no history or autosave entry. A pending result can never move the character after release. For a pinned joint awaiting explicit release, keep the old pose until confirmation and recheck the complete command.
4. Refit a spatial hierarchy for the changed geometry. Include all vertices affected by skin weights, helper bones, morphs and pins. Reuse unchanged bounds only when their inputs match. Check the renderer and the collision evaluator against the same surface fixtures. Preserve these checks at every graphics setting.

This requirement covers the Studio body and the snapshots Studio produces. External editors can subsequently create intersections. Revalidate their output on return. See [contact tests](verification.md#contact-tests) for release evidence.
