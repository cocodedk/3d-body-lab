# Gaze

[Open the standalone WebGL study](../prototypes/gaze/index.html) in a browser. Keep the adjacent JavaScript and CSS files with it. These controls operate two rigid eyes in a fixed head frame. Full head integration is tracked in [group M](slices.md#m-eye-movement).

## Artist controls

| Choose | Effect |
|---|---|
| Together | Default. Drag the eye preview or aiming point to turn both eyes in parallel. Slider values are horizontal and vertical angles |
| 3D target | Aim both eyes at a single point. Drag to move across the plane, Shift-drag vertically or use Depth to move along Z. The diagram shows convergence from above |
| Left only or Right only | Unlock the named eye, retaining both current orientations. Edit just that side. The character’s left appears on screen right in front view |
| Reset gaze | Return both eyes to neutral and Together, clearing active targeting. Undo restores the previous pair and target |
| Import or Export GLB | Exchange the two rotations with external tools. A rigid pair carries no live tracking or depth control |

Switching back to Together explicitly aligns the other eye with the selected eye. From target mode use the direction from the midpoint to the target. An imported asymmetric pair waits for an explicit mode choice with both incoming rotations intact. Together then uses their mean direction. No automatic camera tracking, blinking, lid adjustment or head movement. Keep gaze linking separate from limb symmetry.

## Geometry and bounds

For the study the globe radius is 12 mm. Left and right centres are (+32, 0, 0) and (−32, 0, 0) mm. In the full rig use each shaped socket’s calibrated pivot and neutral optical axis. Keep the pivot fixed relative to the socket throughout a gaze edit. Validate the bind offset once and transform head-local data to world space only for display and exchange.

For a target T, compute d = T − centre for each eye separately. With +Z forward and +Y up, yaw is atan2(dx, dz) and elevation is atan2(dy, hypot(dx, dz)). Compose local Y rotation by yaw followed by local X rotation by negative elevation. No independent roll or translation. The target is head-relative and moves with the head. For a centred point at depth z the inward angle per eye is atan2(half the eye spacing, z). Require both forward rays to hit the same point. Clamping eyes separately would break convergence.

[The observational eye-movement study](https://pmc.ncbi.nlm.nih.gov/articles/PMC6707237/) reports a smaller average upward range than downward and variation with age. The study does not prescribe universal stops. The following **studio settings** are conservative design choices for this fixture. They carry no NASA or clinical certification.

- Bound each eye with (yaw / 35°)² + (elevation / V)² ≤ 1, using V = 22° upward and 35° downward. This avoids stacking both extremes.
- Allow target depth 0.18–3 m in this study. Stop at the last shared feasible point and explain the stop. Invalid or displaced external eyes are rejected as a pair.
- The [NASA body profile](motion.md#coverage-and-release) remains unchanged. Keep supplemental gaze controls labelled separately, disabled in a strict NASA-only session until the artist explicitly selects the supplemental option. Opening the standalone study uses that option.
- In the complete head, enforce [contact prevention](contact.md) for each globe, eyelid, socket boundary and approaching finger. Model actual socket cavities and validate the neutral fit. Distinguish a seated globe in an empty cavity from penetration into solid tissue. Never waive all eye–head checks. Mesh contact can stop the motion earlier than the angular limits.

## In the studio

Each eye has two movements in its own panel, with the oval limit above. They are locked in **NASA only** and open in **Extended**, where they are marked as chosen by Limb Studio. The eyes turn about fixed centres and follow the head. They turn together, until the artist turns **Eyes together** off; turning it on again gives the other eye the direction of the selected one. **Look straight ahead** takes both to the middle and joins them. **Look at a point** aims both at one place, dragged or typed, which belongs to the head and moves along with it. Turning an eye, taking the eyes apart or looking straight ahead ends the aim. The contact check of the rest of the body holds for them too.

## Full project and exchange

Persist mode, selected side, both head-local orientations, pivot calibration version and the active target in the native project. Restore only after validating the result against the current head. Recompute target rays after a user-requested head reshape, preserving the shared point. Hold the edit if it would invalidate either eye. Never reposition a globe to force convergence.

Use distinct Eye.L and Eye.R transform nodes. Convert through the head and neutral frame for a complete character. Preserve both rotations in the current pose and its clip. Compare world-facing optical axes after a nonidentity head rotation so a doubled parent transform cannot pass. A pose-only GLB cannot establish whether the author used independent controls or tracking. Restore a target only from matching native data.

## Review evidence

The standalone GLB is a **rigid pose fixture** with two named root meshes, vertex colours and rotations. It is separate from the full skinned character. The importer reads the two transforms only. It accepts quaternion or rigid matrix representations, checks offsets and rejects animations, roll, shear and reparented eyes. It never loads arbitrary imported geometry.

- Tested the browser controls in Chrome, including synchronizing, independent input, reset, undo, redo, moving the target, keyboard depth and GLB transfers. Fixed a focus change that used to interrupt a drag.
- Verified Blender 5.3.1 and [Bloodshot e09f8ba](https://github.com/anomalyco/bloodshot/tree/e09f8ba64bf775b39b5f65c6cafebcb3e2997478) using a target at (70, 30, 350) mm. The returned horizontal angles matched 6.1964° left and 16.2476° right. Each tool also returned an independent edit to 12° left, zero elevation, without changing the right eye. Maximum angular component error was below 0.0001°.
- Bloodshot used its actual scene reader and writer with a small [test adapter](../prototypes/gaze/bloodshot_tests.blood). The temporary Linux build omitted graphics host linkage because WebGPU development headers were absent. This checks geometry I/O without rendering. The adapter labels the pair from their fixed positions.
- The Khronos validator reported zero errors and zero warnings for the original GLB, browser download and four external returns. Both Bloodshot outputs had one informational unused texture coordinate.
- No full character, socket mesh, eyelid collision, native project or performance result is implied. [Release verification](verification.md#gaze-checks) remains pending for the full rig.

## Repeat the fixture

Run from the repository root with Node and Blender available. Use a fresh temporary directory for the exchange files.

```sh
work=$(mktemp -d)
GAZE_FIXTURE="$work/gaze.glb" node prototypes/gaze/gaze.test.mjs
blender -b --factory-startup --disable-autoexec --python-exit-code 1 --python prototypes/gaze/blender_probe.py -- "$work/gaze.glb" "$work/blender.glb"
blender -b --factory-startup --disable-autoexec --python-exit-code 1 --python prototypes/gaze/blender_probe.py -- "$work/gaze.glb" "$work/blender-edit.glb" --edit
```

For Bloodshot use a disposable checkout of the linked commit with its pinned Blood 0.0.23 toolchain and native build dependencies. Copy the fixture to its root as `gaze.glb` and the test adapter into `src/geometry/io/`. Run `BLOOD_NO_VERDICT_CACHE=1 blood test src/geometry/io/bloodshot_tests.blood --engine native` from that checkout. The adapter writes `bloodshot-return.glb` and `bloodshot-edit.glb`. Copy the outputs to the same temporary directory. Back in the studio repository run `node prototypes/gaze/gaze.test.mjs "$work"/*.glb` to compare each result with the expected angles.
