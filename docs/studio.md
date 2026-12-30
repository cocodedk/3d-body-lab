# Studio design

## Artist workflow

Open **New**, **Resume** or **Import**. Start in a front three-quarter view with a floor grid in metres, a neutral mannequin and visible hands. Frame the whole character after creation only. Keep the camera stable while editing.

| Area | Interaction | Feedback |
|---|---|---|
| Top bar | Project name, undo, redo, save, import, export | Dirty, saving, saved, recovery available or failed |
| Left panel | Shape, Pose and a searchable body tree with left/right branches | Selected part stays highlighted through mode changes |
| Viewport | Orbit on empty space, pan, zoom, frame selection, front/side/back views | Pivot, local axis arc, target and actual position |
| Selected-part controls | Labelled sliders and numeric fields with units, reset one or all, mirror | Applied value, allowed interval, source and reason for a stop |
| Bottom strip | Toggle skeleton, floor and performance readout. Show Link sides status | Active profile, warnings, frame time |

Use anatomical left and right from the character’s perspective. A pointer down on a handle captures the gesture. Escape restores its starting state. Validate each sample before showing it. Release commits the last verified value. Only a change adds a history entry. Keyboard users can reach the same controls through the tree, type an exact value, step with arrows and cancel. Pair colour with text and shapes. Confirm replacement of unsaved work.

## Controls within reach

Select a visible part in the viewport or use the searchable body tree for hidden and small parts. Both open the same compact controls in a column at the right of the picture, so they never cover the body. On a phone held upright the column stands below the picture. Keep the active control visible while dragging. Never move the camera to make room. Offer **Frame selected** explicitly.

| Artist wants to | First visible controls | Help at the point of use |
|---|---|---|
| Bend an elbow | **Bend**, arc, slider, degree field, reset | “Bend your left elbow.” Show the allowed range and actual angle |
| Pose a fingertip | **Left hand › Index › Tip**, bend, previous or next joint | Highlight the selected segment. Offer **Show in tree** if fingers overlap |
| Shape a limb | **Length**, value in cm, **Link sides** | List exactly which sides would change before the edit |
| Place a hand or foot | **Move target**, **Pin here**, **Release pin** when pinned | Explain which joints the target tool will move. Direct rotation stays available |
| Aim the eyes | [Together, 3D target, Left only, Right only and Reset gaze](gaze.md) | Show the character’s sides, both angles and the shared target depth |
| Understand a stop | Part names, contact marker, applied value and one short hint | Distinguish “Touches chest”, “At bend limit”, “Pinned” and “No verified range” |

Use everyday labels first. Put technical names, signed source values and citations behind **Range details**. Give locked controls a visible reason. Never switch profiles automatically. Explain what an artist-selected profile permits. Make selection, edit, undo, redo and reset reachable without opening settings. Keep the selected side and part visible when switching between Shape and Pose.

Provide visible keyboard focus, a logical tab order, labelled numeric fields with units, arrow stepping and Escape to cancel. Announce a new stop once in text accessible to a screen reader. Do not rely on hover, colour or an exact click on a tiny bone. Use at least 44 × 44 CSS pixel hit areas for primary buttons and handles. Where projected handles overlap, show a short chooser with side and part names. Test at narrow desktop widths and increased browser zoom.

## Proposed implementation

Put every calculation in Blood and nearly every test beside it. `core/` holds the rules and has no native links, so Blood reruns only the tests a change can reach. `bridge/` exports the core to WebAssembly and decides nothing. The screen in `web/` is TypeScript with Vite, Three.js on WebGL 2 and DOM controls. It draws and passes on input. The [browser tests](verification.md#browser-tests) use the built page as an artist does. The screen has no coverage target. Blood is pinned in `workspace.blood` and `scripts/toolchain.sh` and changes only on purpose. Keep the renderer replaceable. Pin dependencies and record the actual browser and GPU in benchmark results. Keep code, configuration and test files under 200 lines each.

| Module | Owns | Contract |
|---|---|---|
| model | Versioned project, stable IDs, units, commands | Pure edit returns next state and diagnostics |
| anatomy | Motion profile, axis frames and validation | Request in anatomical degrees returns applied value and reason |
| rig | Rest transforms, pose composition, inverse kinematics | Derive joints and skin matrices from shape and pose |
| contact | Surface and swept-motion checks | Return a verified sample or hold the last safe state with a reason |
| body | Authored base mesh, morph deltas, weights and correctives | Same vertex order for every native shape |
| viewport | Camera, picking, gizmos and GPU resources | Reads derived state, emits requests only |
| storage | Snapshots, history boundaries, migrations | Load into a candidate before replacing active state |
| exchange | GLB validation, mapping and target adapters | Produce candidate plus loss report |
| shell | Panels, keyboard, focus and status | Use the same commands as the viewport |

## Transform conventions

Use metres, a right-handed world, +Y up and a character facing +Z. Convert anatomical degrees to radians only at the math boundary. All modules, including both exchange adapters, share these rules.

- Use column vectors and column-major matrix arrays. Local transforms are `T · R · S`. Compute `world = parentWorld · local` in parent order. Transform points with homogeneous coordinate 1 and directions with 0.
- Store unit quaternions as `[x, y, z, w]` with identity `[0, 0, 0, 1]`. Use active right-handed rotations and Hamilton multiplication. The product `a · b` rotates a vector by b first, then a. Normalize products and treat q and −q as the same orientation. Reject zero-length or nonfinite inputs.
- Start from the local anatomical neutral rotation. Append each signed rotation about its current local axis by multiplying on the right, in the [recorded anatomical order](motion.md#combined-rotation-decisions). Map source signs into the calibrated frame once. Use a separate bind-to-neutral offset if needed.
- Apply shape to the rest mesh and pivots, refresh inverse binds, then reapply pose. Never bake the current pose into the next rest state. Convert external bases and units once at the adapter boundary. If C maps source coordinates into Studio, a transform between two frames converted by the same C becomes `C · M · inverse(C)`. Reverse the conversion on return.

## Shape model

Begin with an original segmented mannequin, then replace visible segments with a licensed or original continuous mesh. Keep its topology, neutral landmarks and redistribution rights in a versioned manifest. Partition controls into stature, shoulder and pelvis span, torso length, upper and lower limb lengths, hands, feet, chest, waist, hips, muscle volume and head proportions. Default to the selected side for limb edits. Gaze has its own Together setting. Link both sides only when the artist turns on **Link sides**. Apply the same signed anatomical change to each side from its own starting value. If either side stops, stop both at the same fraction of the drag. Turning linking on never copies the current pose or overwrites asymmetry. Maintain a single scale calculation so stature and segment lengths compose predictably. Display resulting height.

Derive permitted shape intervals from tested mesh extremes. Label these as artistic ranges. Use NASA Appendix E body measurements as reference landmarks where applicable. Independent population extremes do not define a coherent person. Preserve unpinned angles and solve the pinned chains again after reshaping.

## First shape and pose experiment

Before authoring the full mesh, skin a simple elbow sleeve with marked seams and a known forearm length. Set the elbow to 73°, lengthen the forearm by 10%, then restore the starting length. Measure pivot position, wrist distance, seam continuity and angle after each step. Undo and repeat 100 times to expose accumulated drift. Use this same sleeve for early frame timing.

Recompute from the immutable template on every edit. Apply segment ratios in rest space, then a single uniform stature factor relative to the template’s height. Show actual crown-to-floor neutral height separately from the scale control. Keep the root fixed during shape edits. Offer **Place on floor** to translate the whole character until the lower sole meets the floor. If a translation would move pinned pivots, request explicit release of the affected pins or cancel. Preserve all joint angles. Report residuals without silently stretching segments.

For a reproducible drag, cap each chain at 12 solver iterations per frame initially. Stop at 5 mm error. Keep the feasible candidate with the smallest residual, breaking ties by proximity to the previous pose. Measure the cost before increasing the cap. A missed performance budget must never bypass the motion limits.

## Pinned limbs

Direct rotation is the default. Solve a chain only when the artist uses **Move target** or has explicitly pinned its endpoint. A hand pin fixes the wrist centre and a foot pin fixes the ankle centre in world metres. Neither constrains orientation. Show both the requested target and the actual pivot. Store pole points in world metres. Joint limits apply even when a pin cannot be reached.

| Artist action | Result |
|---|---|
| Rotate a wrist or ankle, or move a digit | Keep the pin and allow the local edit |
| Directly bend a pinned chain, including via mirror, axis reset or pose transfer | Show the requested values. If they move a pinned pivot, list the affected pins and offer **Release and apply** or **Cancel**. Leave unrelated pins intact |
| Drag a pin handle | Move that target, keep the pin active and solve its chain |
| Move the root or torso, change proportions or adjust a pole | Preserve world targets and solve from the new geometry. Keep the requested root fixed during solving |
| Reset the whole pose | Clear all pins and restore neutral angles as one edit |

Validate the requested motion and [body contact](contact.md) before releasing any pins. If a retained pin would miss its target by more than 5 mm, hold the last reachable value and explain which target limits the edit. The artist may explicitly release it and try again. A rejected or cancelled request leaves pose, targets, poles, history and saved state unchanged. Undo and redo restore complete snapshots. A kept end is always within 5 mm of its place, so the project saves only which ends are kept. On reload restore the saved angles and take each place from them, without running a new solve.

## Reshape preview

Rebuild the candidate from the pre-drag snapshot. Reject blocked shape combinations, rebuild binds, reapply angles, solve explicit pins and recheck all active movement rules. Run [contact prevention](contact.md) on every visible change, including the swept motion between samples. Stop at contact even when all angles are within range. Only the artist can choose another direction.

## Real-time budget

Proposed desktop baseline is WebGL 2 at 1920 × 1080 drawing buffer, one 60k-triangle body, a 128-joint test rig, four influences per vertex and one 2K material set. Aim for 60 fps on both [hardware tiers](verification.md#hardware-tiers). These are benchmark targets pending measurement.

Coalesce pointer events per animation frame. Update affected chains only, reuse buffers and work out the skin in the core, so that the drawn surface is the one checked for contact. Render on demand when idle. Move file parsing and compression off the interaction path. Reduce shadows and pixel ratio before reducing interaction quality. Preserve movement limits and contact prevention at every quality level. Keep the project available for download if graphics context recovery fails.

## Editing behaviour

- **History** — store the before and after authoring values of one committed edit, including linked sides, pins and profile changes. A drag that changes the pose produces one entry. Undo and redo restore those snapshots through validation. A new accepted edit clears the redo branch. Cancelled, failed and unchanged requests leave it intact. Recompute the dirty indicator against the last saved revision’s content. Clear history on project switch. Camera and visibility changes stay outside pose history.
- **Navigation** — pan moves camera and target together. Front, side and back place the camera on +Z, +X and −Z relative to the target, with +Y up. Preserve distance, selected joint and framing centre. Camera shortcuts must leave text entry alone. Keep the one-metre grid fixed in world space when the camera moves.
- **Selection** — search by part and anatomical side. Clear the filter without losing selection. Reset one axis or the full pose through the same command path. A successful pose reset clears pins and retains body proportions. A blocked reset changes nothing. Ask before discarding unsaved edits on New, Open or Import.

## Base body workflow

1. After P05, prepare an original low-resolution adult mesh or acquire one with documented rights to modify and redistribute the mesh and derived project assets. Record author, source, terms, attribution and version. If rights are uncertain use the original-mesh path. Keep the segmented mannequin available for rig work.
2. Align the neutral body to the calibrated skeleton in metres. Document the transform from mesh bind pose to anatomical zero. Mark joint centres, bend loops, digit tips, crown and soles. Require separate deformable fingers and toes, continuous limb seams and identifiable thumb bases.
3. Check vertex indices, finite attributes, normals, UVs, unwanted holes, duplicate faces and degenerate triangles. Capture front, side, back and hand/foot close-ups. Record exceptions and fix failures before binding. Freeze vertex order and triangle indices for the template version. A topology change invalidates weights, deltas and comparisons until rebuilt.
4. Bind and test each side at neutral, midrange and the reviewed endpoints or earlier verified contact stops. For each shape control record units, default, minimum, maximum, landmarks affected and the tested extremes before exposing its slider. Combine short and long adjacent segments with width extremes. Keep failing combinations unavailable with an explanation until corrected.
